import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, CheckCircle2, Download, LogIn, LogOut, Send, ShieldAlert, Smartphone, Video, VideoOff } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { DOCT } from '@/data/constants';
import type { Agendamento, Answers, Documento, DocLink, LinkPre, Pergunta, Pesquisa, Respondente } from '@/data/types';
import { allQ, byId, convPac, fmtAns, linkSt, me, mVersao, now, pac, srv, usr } from '@/domain/core';
import { fd, fdt, fdw } from '@/domain/dates';
import { useDocumentTitle } from '@/components/layout/PageHeader';
import { LogoMark } from '@/components/layout/Logo';
import { Alert, Button, Card, ChoiceGroup, Field, FormErrorSummary, Input, Progress, Select, cn } from '@/components/ui';
import { openModal } from '../modals';
import { QuestionField, isEmptyAnswer } from './QuestionField';

function ExitBar() {
  const s = useS();
  const nav = useNavigate();
  const u = me(s);
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-info/25 bg-info-soft px-4 py-3 text-[15px]">
      <span className="flex items-center gap-2 text-info">
        <Smartphone className="size-5" aria-hidden="true" />
        Visão externa por link individual · como a família verá no celular
      </span>
      {s.ui.logged && (
        <Button size="sm" onClick={() => nav(u.perfil === 'familiar' ? '/portal' : u.perfil === 'saas' ? '/saas' : '/painel')}>
          Voltar ao sistema
        </Button>
      )}
    </div>
  );
}

function ExtHead({ title, sub }: { title: string; sub: ReactNode }) {
  useDocumentTitle(title);
  return (
    <header className="mb-6 text-center">
      <div className="mx-auto mb-3 w-fit">
        <LogoMark size={44} />
      </div>
      <h1 id="page-title" tabIndex={-1} className="text-[28px] tracking-tight">
        {title}
      </h1>
      <p className="mt-1 text-muted">{sub}</p>
    </header>
  );
}

function Status({ icon, tone, title, children }: { icon?: ReactNode; tone: 'danger' | 'success' | 'warning'; title: string; children: ReactNode }) {
  return (
    <Card className="p-6 text-center">
      <div
        className={cn(
          'mx-auto mb-3 grid size-14 place-items-center rounded-full [&_svg]:size-7',
          tone === 'danger' && 'bg-danger-soft text-danger',
          tone === 'success' && 'bg-success-soft text-success',
          tone === 'warning' && 'bg-warning-soft text-warning',
        )}
        aria-hidden="true"
      >
        {icon ?? (tone === 'success' ? <CheckCircle2 /> : <ShieldAlert />)}
      </div>
      <h2 className="text-xl">{title}</h2>
      <div className="mt-2 space-y-2 text-[18px] text-ink">{children}</div>
    </Card>
  );
}

export function ExternoPage() {
  const { token = '' } = useParams();
  const s = useS();
  const l = s.links.find((x) => x.token === token);
  const doc = s.documentos.find((d) => d.links.some((x) => x.token === token));
  const a = s.agenda.find((x) => x.sala.token === token);
  const q = s.pesquisas.find((x) => x.token === token);
  return (
    <div className="family mx-auto max-w-[720px]">
      <ExitBar />
      {l ? (
        <ExtPre l={l} />
      ) : doc ? (
        <ExtDoc doc={doc} lk={doc.links.find((x) => x.token === token)!} />
      ) : a ? (
        <ExtSala a={a} />
      ) : q ? (
        <ExtPesq q={q} />
      ) : (
        <>
          <ExtHead title="Link não encontrado" sub="Clínica Recomeço" />
          <Status tone="warning" title="Este endereço não corresponde a nenhum link desta clínica.">
            <p>Confira se copiou o link completo ou peça um novo link à equipe.</p>
          </Status>
        </>
      )}
    </div>
  );
}

// ---------- Pré-consulta ----------
interface Page {
  titulo: string;
  qs: Pergunta[];
}
function exPages(s: ReturnType<typeof getS>, l: LinkPre): Page[] {
  const p = pac(s, l.paciente);
  const mv = mVersao(s, l.modelo, l.versao)!;
  const pages: Page[] = [];
  mv.blocos
    .filter((b) => !b.linha || b.linha === p.linha)
    .forEach((b) => {
      for (let i = 0; i < b.perguntas.length; i += 8)
        pages.push({ titulo: b.titulo + (b.perguntas.length > 8 ? ` (${Math.floor(i / 8) + 1}/${Math.ceil(b.perguntas.length / 8)})` : ''), qs: b.perguntas.slice(i, i + 8) });
    });
  return pages;
}
const emptyDraft = (): NonNullable<LinkPre['rascunho']> => ({ step: 0, respondente: { tipo: '', nome: '', vinculo: '' } as Respondente, resp: {} as Answers });

function validar(s: ReturnType<typeof getS>, l: LinkPre, step: number) {
  const r = l.rascunho ?? emptyDraft();
  const err: Array<{ field: string; message: string }> = [];
  if (step === 0) {
    if (!r.respondente.tipo) err.push({ field: 'ex-tipo', message: 'Informe se é o próprio paciente ou familiar.' });
    if (!(r.respondente.nome || '').trim()) err.push({ field: 'ex-nome', message: 'Informe seu nome.' });
    if (r.respondente.tipo === 'familiar' && !r.respondente.vinculo) err.push({ field: 'ex-vinc', message: 'Informe o vínculo com o paciente.' });
  } else {
    const pg = exPages(s, l)[step - 1];
    pg?.qs.forEach((q) => {
      if (q.obrig && isEmptyAnswer(q, r.resp[q.id])) err.push({ field: `ex-${q.id}`, message: q.texto });
    });
  }
  return err;
}

function ExtPre({ l }: { l: LinkPre }) {
  const s = useS();
  const [errs, setErrs] = useState<Array<{ field: string; message: string }>>([]);
  const topRef = useRef<HTMLDivElement>(null);
  const p = pac(s, l.paciente);
  const st = linkSt(s, l);
  if (st === 'expirado')
    return (
      <>
        <ExtHead title="Link expirado" sub="Pré-consulta · Clínica Recomeço" />
        <Status tone="danger" title={`Este link de pré-consulta expirou em ${fd(l.expira)}.`}>
          <p>Por segurança, ele não abre mais o questionário.</p>
          <p>Peça um novo link à equipe da clínica pelo WhatsApp.</p>
        </Status>
      </>
    );
  if (st === 'revogado')
    return (
      <>
        <ExtHead title="Link cancelado" sub="Pré-consulta · Clínica Recomeço" />
        <Status tone="danger" title={`Este link foi cancelado pela clínica${l.revogadoEm ? ' em ' + fdt(l.revogadoEm) : ''}.`}>
          <p>Ele não pode mais ser usado. Se precisar responder, peça um novo link à equipe.</p>
        </Status>
      </>
    );
  if (st === 'respondido')
    return (
      <>
        <ExtHead title="Respostas recebidas" sub={`Pré-consulta de ${p.nome.split(' ')[0]}`} />
        <Status tone="success" title={`Obrigado, ${l.respondente?.nome || ''}!`}>
          <p>Recebemos as respostas em {fdt(l.respondidoEm)}. A equipe vai revisar antes da consulta.</p>
          <p className="text-[15px] text-muted">
            Protocolo {l.id} · versão {l.versao} do questionário.
          </p>
        </Status>
      </>
    );

  const r = l.rascunho ?? emptyDraft();
  const pages = exPages(s, l);
  const total = pages.length + 2;
  const step = r.step;
  const pct = Math.round((step / (total - 1)) * 100);
  const bad = new Set(errs.map((e) => e.field));

  const touch = (fn: (d: NonNullable<LinkPre['rascunho']>) => void) =>
    act((x) => {
      const L = byId(x.links, l.id)!;
      if (!L.rascunho) L.rascunho = emptyDraft();
      fn(L.rascunho);
      L.rascunho.salvoEm = now(x);
    });
  const go = (dir: number) => {
    if (dir > 0) {
      const e = validar(getS(), byId(getS().links, l.id)!, step);
      if (e.length) return setErrs(e);
    }
    setErrs([]);
    touch((d) => void (d.step = Math.max(0, d.step + dir)));
    window.scrollTo(0, 0);
    setTimeout(() => topRef.current?.focus(), 30);
  };
  const enviar = () => {
    const cur = byId(getS().links, l.id)!;
    for (let i = 0; i <= pages.length; i++) {
      const e = validar(getS(), cur, i);
      if (e.length) {
        touch((d) => void (d.step = i));
        return setErrs(e);
      }
    }
    if (linkSt(getS(), cur) !== 'ativo') return;
    act((x) => {
      const L = byId(x.links, l.id)!;
      const R = L.rascunho!;
      L.status = 'respondido';
      L.respostas = JSON.parse(JSON.stringify(R.resp));
      L.respondente = { ...R.respondente };
      L.respondidoEm = now(x);
      L.revisao = { status: 'aguardando', por: null, em: null, incorporados: [] };
      L.rascunho = null;
      const P = byId(x.pacientes, L.paciente)!;
      const c = convPac(x, P.id);
      if (c) {
        c.msgs.push({ de: 'contato', texto: `Respondi a pré-consulta de ${P.nome.split(' ')[0]}.`, em: now(x) });
        c.msgs.push({ de: 'sistema', texto: `Pré-consulta ${L.id} recebida · v${L.versao} · respondente ${L.respondente.nome}.`, em: now(x) });
      }
      if (!P.pendencias.includes('Revisar pré-consulta')) P.pendencias = P.pendencias.filter((y) => !/Receber pré-consulta/i.test(y)).concat('Revisar pré-consulta');
      x.audit.unshift({ id: Date.now(), em: now(x), por: x.ui.user, acao: 'Pré-consulta respondida', det: `${L.id} · ${P.nome} · por ${L.respondente.nome} (${L.respondente.tipo})` });
    });
    window.scrollTo(0, 0);
  };

  let body: ReactNode;
  if (step === 0)
    body = (
      <div className="space-y-5">
        <h2 className="text-xl">Quem está respondendo?</h2>
        <p>
          Este questionário é sobre <b>{p.nome}</b>. Leva cerca de 8 minutos. Você pode parar e voltar depois: o rascunho fica salvo neste aparelho.
        </p>
        <div id="ex-tipo" tabIndex={-1}>
          <ChoiceGroup
            legend="Eu sou"
            name="ex-tipo"
            type="radio"
            large
            required
            options={[
              ['paciente', 'O próprio paciente'],
              ['familiar', 'Familiar ou cuidador'],
            ]}
            value={r.respondente.tipo}
            onChange={(v) => touch((d) => void (d.respondente.tipo = v as string))}
            error={bad.has('ex-tipo') ? 'Escolha uma opção.' : null}
          />
        </div>
        <Field label="Seu nome" id="ex-nome" required error={bad.has('ex-nome') ? 'Informe seu nome.' : null}>
          <Input autoComplete="name" className="min-h-13 text-[18px]" value={r.respondente.nome} onChange={(e) => touch((d) => void (d.respondente.nome = e.target.value))} />
        </Field>
        {r.respondente.tipo === 'familiar' && (
          <Field label="Vínculo com o paciente" id="ex-vinc" required error={bad.has('ex-vinc') ? 'Escolha o vínculo.' : null}>
            <Select className="min-h-13 text-[18px]" value={r.respondente.vinculo} onChange={(e) => touch((d) => void (d.respondente.vinculo = e.target.value))}>
              <option value="">Escolha…</option>
              {['Filha', 'Filho', 'Cônjuge', 'Neta', 'Neto', 'Cuidador(a)', 'Outro'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
          </Field>
        )}
      </div>
    );
  else if (step <= pages.length) {
    const pg = pages[step - 1];
    body = (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl">{pg.titulo}</h2>
          <p className="mt-1 text-[15px] text-muted">Responda com o que foi informado à família. Se não souber, marque “Não sei”.</p>
        </div>
        {pg.qs.map((q) => (
          <QuestionField
            key={q.id}
            q={q}
            prefix="ex"
            large
            value={r.resp[q.id]}
            invalid={bad.has(`ex-${q.id}`)}
            onChange={(v) =>
              touch((d) => {
                d.resp[q.id] = v;
              })
            }
          />
        ))}
      </div>
    );
  } else {
    const qs = pages.flatMap((pg) => pg.qs);
    body = (
      <div className="space-y-4">
        <h2 className="text-xl">Revise e envie</h2>
        <p>
          Respondente: <b>{r.respondente.nome}</b> ({r.respondente.tipo === 'paciente' ? 'próprio paciente' : r.respondente.vinculo})
        </p>
        <dl className="divide-y divide-line rounded-xl border border-line">
          {qs.map((q) => (
            <div key={q.id} className="grid gap-1 px-4 py-3 sm:grid-cols-2">
              <dt className="text-[15px] font-bold text-muted">{q.texto}</dt>
              <dd className="whitespace-pre-wrap">{fmtAns(q, r.resp[q.id])}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[15px] text-muted">
          Ao enviar, as respostas vão para a equipe com a marcação “aguardando revisão”. As informações são relatos e não substituem a avaliação profissional.
        </p>
      </div>
    );
  }

  return (
    <>
      <ExtHead title="Pré-consulta" sub={`Clínica Recomeço · ${p.nome}`} />
      <div ref={topRef} tabIndex={-1} className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[15px] focus:outline-none">
        <span className="font-bold">
          Etapa {step + 1} de {total}
        </span>
        <span className="text-muted" aria-live="polite">
          {r.salvoEm ? 'Rascunho salvo às ' + r.salvoEm.slice(11, 16) : 'Rascunho ainda não salvo'}
        </span>
      </div>
      <Progress value={pct} label="Progresso do questionário" className="mb-5 h-3" />
      <FormErrorSummary errors={errs.map((e) => ({ field: e.field, message: step === 0 ? e.message : `Faltou responder: ${e.message}` }))} />
      <Card className="p-5 sm:p-7">{body}</Card>
      <div className="mt-5 flex items-center justify-between gap-3">
        {step > 0 ? (
          <Button size="lg" icon={<ArrowLeft />} onClick={() => go(-1)}>
            Voltar
          </Button>
        ) : (
          <span />
        )}
        {step < total - 1 ? (
          <Button size="lg" variant="primary" className="min-w-40" onClick={() => go(1)}>
            Continuar <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button size="lg" variant="primary" icon={<Send />} onClick={enviar}>
            Enviar respostas
          </Button>
        )}
      </div>
    </>
  );
}

// ---------- Documento ----------
const seen = new Set<string>();
function ExtDoc({ doc, lk }: { doc: Documento; lk: DocLink }) {
  const s = useS();
  const p = pac(s, doc.paciente);
  useEffect(() => {
    if (lk.status !== 'ativo' || seen.has(lk.token)) return;
    seen.add(lk.token);
    act((x) => {
      const D = byId(x.documentos, doc.id)!;
      const L = D.links.find((y) => y.token === lk.token)!;
      L.acessos = (L.acessos || 0) + 1;
      D.hist.push({ em: now(x), por: x.ui.user, txt: 'Aberto pelo link individual' });
    });
  }, [lk.token, lk.status, doc.id]);
  if (lk.status !== 'ativo')
    return (
      <>
        <ExtHead title="Acesso revogado" sub="Documento · Clínica Recomeço" />
        <Status tone="danger" title={`O acesso a este documento foi revogado pela clínica${lk.revogadoEm ? ' em ' + fdt(lk.revogadoEm) : ''}.`}>
          <p>Se precisar do documento, fale com a equipe.</p>
        </Status>
      </>
    );
  return (
    <>
      <ExtHead title={DOCT[doc.tipo]} sub={`${p.nome} · ${doc.titulo}`} />
      <div className="doc-paper text-[16px]">{doc.conteudo}</div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button
          size="lg"
          variant="primary"
          icon={<Download />}
          onClick={() => {
            act((x) => void byId(x.documentos, doc.id)!.hist.push({ em: now(x), por: x.ui.user, txt: 'Download simulado pelo link' }));
            openModal('docExp', { id: doc.id });
          }}
        >
          Baixar (simulado)
        </Button>
        <p className="text-[15px] text-muted">Documento fictício. {lk.acessos} acesso(s) registrados neste link.</p>
      </div>
    </>
  );
}

// ---------- Sala ----------
function ExtSala({ a }: { a: Agendamento }) {
  const s = useS();
  const p = pac(s, a.paciente);
  const sl = a.sala;
  if (a.status === 'cancelado' || a.status === 'falta')
    return (
      <>
        <ExtHead title="Consulta indisponível" sub="Clínica Recomeço" />
        <Status tone="warning" title={`Esta consulta foi ${a.status === 'cancelado' ? 'cancelada' : 'encerrada como falta'}.`}>
          <p>Fale com a equipe para reagendar.</p>
        </Status>
      </>
    );
  if (a.status === 'concluido')
    return (
      <>
        <ExtHead title="Consulta encerrada" sub="Obrigado por participar" />
        <Status tone="success" title={`A consulta de ${fd(a.data)} foi concluída.`}>
          <p>Em caso de dúvidas, fale com a equipe pelo WhatsApp.</p>
        </Status>
      </>
    );
  const setIn = (v: boolean) =>
    act((x) => {
      const A = byId(x.agenda, a.id)!;
      A.sala.pacIn = v;
      if (v) A.hist.push({ em: now(x), txt: 'Paciente/familiar entrou pela sala (link)', por: x.ui.user });
    });
  const tile = (on: boolean, nome: string, sub: string) => (
    <div className={cn('grid aspect-video place-items-center rounded-xl p-4 text-center', on ? 'bg-gradient-to-br from-[#1e3a8a] to-[#1d4ed8] text-white' : 'border border-dashed border-line-strong/50 bg-surface text-muted')}>
      <div>
        {on ? <Video className="mx-auto mb-2 size-8" aria-hidden="true" /> : <VideoOff className="mx-auto mb-2 size-8" aria-hidden="true" />}
        <p className="font-bold">{nome}</p>
        <p className={cn('text-[15px]', on ? 'text-white/80' : 'text-muted')}>{sub}</p>
      </div>
    </div>
  );
  return (
    <>
      <ExtHead title="Sala da consulta" sub={`${srv(s, a.servico).nome} · ${fdw(a.data)} às ${a.hora}`} />
      <Card className="space-y-5 p-5 sm:p-7">
        <p>
          Paciente: <b>{p.nome}</b>
          <br />
          Profissional: {usr(s, a.prof).nome}
        </p>
        <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Participantes">
          {tile(sl.profIn, usr(s, a.prof).nome, sl.profIn ? 'na sala' : 'ainda não entrou')}
          {tile(sl.pacIn, 'Você', sl.pacIn ? 'na sala' : 'fora da sala')}
        </div>
        {sl.grav.st === 'gravando' && <Alert tone="info">Esta consulta está sendo gravada (simulação), com autorização registrada.</Alert>}
        {!sl.pacIn ? (
          <Button size="lg" variant="primary" icon={<LogIn />} onClick={() => setIn(true)}>
            Entrar na consulta
          </Button>
        ) : (
          <Button size="lg" icon={<LogOut />} onClick={() => setIn(false)}>
            Sair da sala
          </Button>
        )}
        <p className="text-[15px] text-muted">Videochamada simulada; nenhuma câmera ou microfone é acessado.</p>
      </Card>
    </>
  );
}

// ---------- Pesquisa ----------
function ExtPesq({ q }: { q: Pesquisa }) {
  const s = useS();
  const p = pac(s, q.paciente);
  const mv = mVersao(s, q.modelo, q.versao)!;
  const qs = allQ(mv.blocos);
  const [nome, setNome] = useState(p.resp?.nome || '');
  const [resp, setResp] = useState<Answers>({});
  const [miss, setMiss] = useState<string[]>([]);
  if (q.status === 'respondida')
    return (
      <>
        <ExtHead title="Obrigado!" sub="Pesquisa de satisfação" />
        <Status tone="success" title={`Recebemos sua resposta em ${fdt(q.respondidaEm)}.`}>
          <p>Nota: {String(q.respostas?.s1 ?? '')}.</p>
        </Status>
      </>
    );
  const enviar = () => {
    const m = qs.filter((x) => x.obrig && isEmptyAnswer(x, resp[x.id])).map((x) => x.id);
    if (m.length) return setMiss(m);
    setMiss([]);
    act((x) => {
      const Q = byId(x.pesquisas, q.id)!;
      Q.status = 'respondida';
      Q.respondidaEm = now(x);
      Q.respondente = nome || 'Familiar';
      Q.respostas = resp;
      const c = convPac(x, Q.paciente);
      if (c) c.msgs.push({ de: 'sistema', texto: `Pesquisa ${Q.id} respondida · nota ${resp.s1}.`, em: now(x) });
      x.audit.unshift({ id: Date.now(), em: now(x), por: x.ui.user, acao: 'Pesquisa de satisfação respondida', det: `${Q.id} · ${pac(x, Q.paciente).nome} · nota ${resp.s1}` });
    });
    window.scrollTo(0, 0);
  };
  return (
    <>
      <ExtHead title="Como foi o acompanhamento?" sub={`Clínica Recomeço · ${p.nome}`} />
      <FormErrorSummary errors={miss.map((id) => ({ field: `pq-${id}`, message: 'Responda: ' + qs.find((x) => x.id === id)!.texto }))} />
      <Card className="space-y-6 p-5 sm:p-7">
        <Field label="Seu nome">
          <Input autoComplete="name" className="min-h-13 text-[18px]" value={nome} onChange={(e) => setNome(e.target.value)} />
        </Field>
        {qs.map((x) => (
          <QuestionField key={x.id} q={x} prefix="pq" large value={resp[x.id]} invalid={miss.includes(x.id)} onChange={(v) => setResp({ ...resp, [x.id]: v })} />
        ))}
        <Button size="lg" variant="primary" icon={<Send />} onClick={enviar}>
          Enviar resposta
        </Button>
      </Card>
    </>
  );
}
