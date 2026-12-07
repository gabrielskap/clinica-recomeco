import { useState } from 'react';
import { CheckSquare, FileCheck2, Mic, Save } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { ESP } from '@/data/constants';
import type { Evolucao, LinkPre, Paciente } from '@/data/types';
import { byId, can, fmtAns, linkSt, log, me, mVersao, now, pac, usr } from '@/domain/core';
import { fd, fdt } from '@/domain/dates';
import { DITADO, evoFor, evoModelFor, evoQuestions, revisarPre } from '@/domain/clinico';
import { Alert, Badge, Button, Card, Checkbox, DescriptionList, EmptyState, EspBadge, Field, StatusBadge, Textarea, confirmAction, toast, cn } from '@/components/ui';
import { need } from '../shared/actions';

/** Visualização de uma evolução (finalizada ou rascunho), com adendos. */
export function EvoView({ e }: { e: Evolucao }) {
  const s = useS();
  const qs = evoQuestions(s, e);
  const u = usr(s, e.autor);
  const canAd = e.status === 'finalizada' && e.autor === me(s).id;
  const [ad, setAd] = useState('');
  return (
    <Card as="article" className="bg-surface/60" aria-label={`Evolução ${e.id} de ${ESP[e.esp]}`}>
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <EspBadge esp={e.esp} />
            <b>{u.nome}</b>
          </div>
          <p className="mt-1 text-[13px] text-muted">
            {byId(s.perfis, u.perfil)?.nome} · origem: {e.ag ? 'atendimento ' + e.ag : 'registro avulso'} · {e.assinatura || 'não assinada'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
          <StatusBadge status={e.status} />
          <span>
            {e.id}
            {e.status === 'finalizada' ? ` · v${e.versao} · ${fdt(e.finalizadaEm)}` : ''}
          </span>
        </div>
      </div>
      <div className="space-y-3 px-4 py-3">
        <DescriptionList cols={1} items={qs.map((q) => [q.texto, e.campos[q.id] || '—'])} />
        {e.adendos.map((x, i) => (
          <Alert key={i} tone="info" title={`Adendo · ${usr(s, x.autor).nome} · ${fdt(x.em)}`}>
            {x.texto}
          </Alert>
        ))}
        {canAd && (
          <div className="border-t border-line pt-3">
            <Field label="Adendo" hint="O registro original é preservado; o adendo fica com autoria e data.">
              <Textarea rows={2} value={ad} onChange={(ev) => setAd(ev.target.value)} />
            </Field>
            <Button
              size="sm"
              className="mt-2"
              onClick={() => {
                if (!ad.trim()) return toast('Escreva o texto do adendo.', 'warning');
                act((x) => {
                  const E = byId(x.evolucoes, e.id)!;
                  E.adendos.push({ autor: x.ui.user, em: now(x), texto: ad.trim() });
                  log(x, 'Adendo registrado', `${E.id} · ${pac(x, E.paciente).nome}`);
                });
                setAd('');
                toast('Adendo registrado com autoria e data.');
              }}
            >
              Adicionar adendo
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

/** Editor da evolução do usuário atual (rascunho salvo automaticamente). */
export function EvoEditor({ pid, agId, agEsp }: { pid: string; agId: string | null; agEsp?: string }) {
  const s = useS();
  const u = me(s);
  const [missing, setMissing] = useState<string[]>([]);
  const others = s.evolucoes.filter((e) => e.paciente === pid && (agId ? e.ag === agId : false) && e.autor !== u.id);
  if (!u.esp)
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">Seu perfil lê as evoluções, sem autoria.</p>
        {others.length ? others.map((e) => <EvoView key={e.id} e={e} />) : <EmptyState title="Sem evoluções deste atendimento." />}
      </div>
    );
  if (agEsp && agEsp !== u.esp)
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">Atendimento de {ESP[agEsp as keyof typeof ESP]}. Você pode ler as evoluções compartilhadas.</p>
        {others.length ? others.map((e) => <EvoView key={e.id} e={e} />) : <EmptyState title="Sem evolução registrada ainda." />}
      </div>
    );
  const e = s.evolucoes.find((x) => x.paciente === pid && (agId ? x.ag === agId : !x.ag) && x.esp === u.esp && x.autor === u.id && (x.status === 'rascunho' || !!agId));
  if (e && e.status === 'finalizada')
    return (
      <div className="space-y-3">
        <EvoView e={e} />
        {others.map((o) => (
          <EvoView key={o.id} e={o} />
        ))}
      </div>
    );
  const f = e ? byId(s.formularios, e.modelo) : evoModelFor(s, u.esp);
  if (!f) return <Alert tone="warning">Nenhum modelo de evolução ativo para {ESP[u.esp]}.</Alert>;
  const mv = e ? mVersao(s, e.modelo, e.mv)! : f.versoes[f.versoes.length - 1];
  const qs = evoQuestions(s, { modelo: f.id, mv: mv.v });

  const setCampo = (q: string, v: string) =>
    act((x) => {
      const E = evoFor(x, pid, agId, true);
      if (E && E.status === 'rascunho') E.campos[q] = v;
    });
  const finalizar = () => {
    if (!need('clinico')) return;
    // Guarda só o ID: o objeto do immer deixa de ser válido ao fim da transação.
    let eid = '';
    act((x) => {
      eid = evoFor(x, pid, agId, true)?.id ?? '';
    });
    const E = byId(getS().evolucoes, eid);
    if (!E) return;
    const miss = qs.filter((q) => q.obrig && !(E!.campos[q.id] || '').trim());
    if (miss.length) {
      setMissing(miss.map((q) => q.id));
      document.getElementById(`evo-${miss[0].id}`)?.focus();
      return toast('Preencha antes de finalizar: ' + miss.map((q) => q.texto).join(', ') + '.', 'warning');
    }
    setMissing([]);
    const id = E.id;
    confirmAction({
      title: 'Finalizar e assinar evolução?',
      message: 'A versão será registrada com assinatura simulada. Depois disso, alterações só por adendo.',
      confirmLabel: 'Finalizar e assinar',
      onConfirm: () => {
        act((x) => {
          const Z = byId(x.evolucoes, id)!;
          Z.status = 'finalizada';
          Z.versao = 1;
          Z.finalizadaEm = now(x);
          Z.assinatura = 'Assinatura simulada · modo demo';
          log(x, 'Evolução finalizada', `${Z.id} · ${pac(x, Z.paciente).nome} · ${ESP[Z.esp]}`);
        });
        toast('Evolução finalizada e assinada (simulado).');
      },
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-muted">
        Modelo {f.nome} · v{mv.v} · {e ? `rascunho ${e.id} salvo automaticamente` : 'o rascunho é criado ao digitar'}
      </p>
      {qs.map((q) => (
        <div key={q.id}>
          <div className="mb-1.5 flex flex-wrap items-end justify-between gap-2">
            <label htmlFor={`evo-${q.id}`} className="text-sm font-bold">
              {q.texto}
              {q.obrig && (
                <span className="ml-1 font-normal text-muted">
                  <span aria-hidden="true" className="text-danger">*</span> (obrigatório)
                </span>
              )}
            </label>
            <Button
              size="sm"
              variant="ghost"
              icon={<Mic />}
              aria-label={`Simular ditado para ${q.texto}`}
              onClick={() => {
                act((x) => {
                  const E = evoFor(x, pid, agId, true);
                  if (!E || E.status !== 'rascunho') return;
                  E.campos[q.id] = ((E.campos[q.id] || '') + (E.campos[q.id] ? ' ' : '') + (DITADO[q.id] || 'Texto ditado fictício para demonstração.')).trim();
                });
                toast('Ditado simulado inserido — revise e edite o texto.', 'info');
              }}
            >
              Simular ditado
            </Button>
          </div>
          <Textarea
            id={`evo-${q.id}`}
            rows={3}
            value={e?.campos[q.id] || ''}
            aria-invalid={missing.includes(q.id) || undefined}
            aria-describedby={missing.includes(q.id) ? `evo-${q.id}-err` : undefined}
            onChange={(ev) => setCampo(q.id, ev.target.value)}
          />
          {missing.includes(q.id) && (
            <p id={`evo-${q.id}-err`} className="mt-1 text-sm font-bold text-danger">
              Campo obrigatório para finalizar.
            </p>
          )}
        </div>
      ))}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          icon={<Save />}
          onClick={() => {
            let id = '';
            act((x) => {
              id = evoFor(x, pid, agId, true)?.id ?? '';
            });
            toast(`Rascunho ${id} salvo.`);
          }}
        >
          Salvar rascunho
        </Button>
        <Button variant="primary" icon={<FileCheck2 />} onClick={finalizar}>
          Finalizar e assinar (demo)
        </Button>
      </div>
      {others.length > 0 && (
        <div className="space-y-3 border-t border-line pt-4">
          <h3 className="text-base">Outras evoluções deste atendimento</h3>
          {others.map((o) => (
            <EvoView key={o.id} e={o} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Resposta original da pré-consulta com fluxo de revisão e incorporação. */
export function RespostaCard({ l }: { l: LinkPre }) {
  const s = useS();
  const [rev, setRev] = useState<string[] | null>(null);
  const mv = mVersao(s, l.modelo, l.versao);
  const p = pac(s, l.paciente);
  if (!mv || !l.respostas) return null;
  const blocos = mv.blocos.filter((b) => !b.linha || b.linha === p.linha);
  const aguard = l.revisao?.status === 'aguardando';
  const has = (k: string) => {
    const v = l.respostas![k];
    return !(v == null || v === '' || (Array.isArray(v) && !v.length));
  };
  const ok = () => {
    if (!need('clinico') || !rev) return;
    if (!rev.length) return toast('Selecione ao menos um campo para incorporar.', 'warning');
    act((x) => revisarPre(x, l.id, rev));
    toast(`${rev.length} campo(s) incorporado(s). Resposta original preservada.`);
    setRev(null);
  };
  return (
    <Card as="article" aria-labelledby={`resp-${l.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h3 id={`resp-${l.id}`} className="text-base">
            Resposta original · {l.id}
          </h3>
          <p className="mt-0.5 text-[13px] text-muted">
            Modelo {byId(s.formularios, l.modelo)?.nome} · versão {l.versao} (usada no envio) · respondente: {l.respondente?.nome} (
            {l.respondente?.tipo === 'paciente' ? 'próprio paciente' : l.respondente?.vinculo || 'familiar'}) · {fdt(l.respondidoEm)}
          </p>
        </div>
        {aguard ? <StatusBadge status="aguardandoRev" label="Aguardando revisão" /> : <Badge tone="success">Revisada por {usr(s, l.revisao?.por).nome} em {fdt(l.revisao?.em)}</Badge>}
      </div>
      <div className="px-5 py-4">
        {aguard && can(s, 'clinico', 'e') && !rev && (
          <Button variant="primary" icon={<CheckSquare />} onClick={() => setRev([])} className="mb-4">
            Revisar e incorporar campos
          </Button>
        )}
        {rev && (
          <Alert
            tone="info"
            className="sticky top-20 z-10 mb-4 shadow-[var(--shadow-card)]"
            title="Selecione os campos que serão incorporados ao prontuário"
            action={
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setRev(Object.keys(l.respostas!).filter(has))}>
                  Selecionar respondidos
                </Button>
                <Button size="sm" variant="primary" onClick={ok}>
                  Incorporar {rev.length ? `(${rev.length})` : ''}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setRev(null)}>
                  Cancelar
                </Button>
              </div>
            }
          >
            A resposta original continua preservada.
          </Alert>
        )}
        <div className="space-y-6">
          {blocos.map((b) => (
            <section key={b.id} aria-label={b.titulo}>
              <h4 className="mb-3 text-[15px] font-bold text-primary">{b.titulo}</h4>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {b.perguntas.map((q) => {
                  const v = l.respostas![q.id];
                  const inc = l.revisao?.incorporados?.includes(q.id);
                  return (
                    <div key={q.id} className={cn('min-w-0 rounded-lg', rev && has(q.id) && 'border border-line p-2.5', rev?.includes(q.id) && 'border-primary bg-primary-soft')}>
                      <dt className="text-[13px] font-bold text-muted">
                        {rev && has(q.id) ? (
                          <Checkbox
                            label={<span className="text-ink">{q.texto}</span>}
                            checked={rev.includes(q.id)}
                            onChange={(e) => setRev(e.target.checked ? [...rev, q.id] : rev.filter((x) => x !== q.id))}
                          />
                        ) : (
                          q.texto
                        )}
                        {inc && (
                          <Badge tone="success" className="ml-2 align-middle">
                            incorporado
                          </Badge>
                        )}
                      </dt>
                      <dd className="mt-0.5 whitespace-pre-wrap">{fmtAns(q, v)}</dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </Card>
  );
}

/** Resumo de anamnese + última pré-consulta (usado na sala). */
export function PreResumo({ p }: { p: Paciente }) {
  const s = useS();
  const ls = s.links.filter((l) => l.paciente === p.id && l.status === 'respondido').sort((a, b) => (b.respondidoEm || '').localeCompare(a.respondidoEm || ''));
  const pend = s.links.filter((l) => l.paciente === p.id && linkSt(s, l) === 'ativo');
  const an = Object.entries(p.anamnese || {});
  return (
    <div className="space-y-4">
      {an.length > 0 && <AnamneseList p={p} />}
      {ls.length ? (
        <RespostaCard l={ls[0]} />
      ) : pend.length ? (
        <Alert tone="info">
          Pré-consulta {pend[0].id} enviada · aguardando resposta da família (expira em {fd(pend[0].expira)}).
        </Alert>
      ) : (
        <EmptyState title="Nenhuma pré-consulta respondida." />
      )}
    </div>
  );
}

export function AnamneseList({ p }: { p: Paciente }) {
  const s = useS();
  const an = Object.entries(p.anamnese || {});
  if (!an.length) return <p className="text-sm text-muted">Nenhum campo incorporado ainda. Revise uma pré-consulta para incorporar.</p>;
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {an.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-[13px] font-bold text-muted">{v.texto || k}</dt>
          <dd className="mt-0.5">
            {v.valor}
            <span className="block text-[12px] text-muted">
              {v.origem} · {usr(s, v.por).nome} · {fdt(v.em)}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
