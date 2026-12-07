import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Bot, CalendarPlus, ExternalLink, Copy, Link2, MessageSquareHeart, Plus, Send, Star, UserCheck, UserPlus, X } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { useUI, type BotState } from '@/store/ui';
import { ESP, ETAPA, LINHA, ORIG } from '@/data/constants';
import type { Conversa, Etapa, Lead } from '@/data/types';
import { byId, can, linkUrl, log, now, pac, srv, usr, vendaComSaldo } from '@/domain/core';
import { brl, fd, fdt, fdw } from '@/domain/dates';
import { criarAg, slots } from '@/domain/agenda';
import { convertLead } from '@/domain/vendas';
import { Alert, Avatar, Badge, Button, Card, CardBody, CardHeader, DataTable, EmptyState, Field, Input, Kanban, LinkButton, Select, StatCard, StatusBadge, Textarea, UrlTabs, confirmAction, toast, cn } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { openModal } from '../modals';
import { copyText, need } from '../shared/actions';
import { abrirNovoAg } from '../agenda/agendaModals';
import { abrirNovoLink } from '../shared/LinksTable';
import './captacaoModals';

const INI = (n: string) =>
  n
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('');

export function CaptacaoPage() {
  const s = useS();
  return (
    <>
      <PageHeader
        title="Captação e WhatsApp demo"
        description="Mensagens simuladas localmente — nada é enviado a contatos reais."
        actions={
          can(s, 'captacao', 'e') && (
            <Button variant="primary" icon={<UserPlus />} onClick={() => need('captacao') && openModal('lead', {})}>
              Novo lead
            </Button>
          )
        }
      />
      <UrlTabs
        label="Seções de captação"
        tabs={[
          { value: 'conv', label: 'Conversas · WhatsApp demo', count: s.conversas.length, content: <Conversas /> },
          { value: 'funil', label: 'Funil de captação', count: s.leads.filter((l) => !['convertido', 'encerrado'].includes(l.etapa)).length, content: <Funil /> },
          { value: 'pesq', label: 'Pesquisas de satisfação', content: <Pesquisas /> },
        ]}
      />
    </>
  );
}

// ---------- Conversas ----------
function Conversas() {
  const s = useS();
  const [sp, setSp] = useSearchParams();
  const sel = byId(s.conversas, sp.get('conv')) ?? s.conversas[0];
  const bot = useUI((x) => x.bot);
  const [txt, setTxt] = useState('');
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [sel?.id, sel?.msgs.length]);
  if (!sel) return <EmptyState title="Nenhuma conversa." />;
  const lead = sel.lead ? byId(s.leads, sel.lead) : undefined;
  const p = sel.paciente ? pac(s, sel.paciente) : undefined;
  const choose = (id: string) => {
    const n = new URLSearchParams(sp);
    n.set('conv', id);
    setSp(n, { replace: true });
  };
  const sysMsg = (c: Conversa, t: string) => c.msgs.push({ de: 'sistema', texto: t, em: now(getS()) });
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const v = txt.trim();
    if (!v) return toast('Escreva uma mensagem antes de enviar.', 'warning');
    act((x) => {
      const c = byId(x.conversas, sel.id)!;
      if (c.modo === 'assistente') {
        c.modo = 'humano';
        c.msgs.push({ de: 'sistema', texto: `${usr(x, x.ui.user).nome} assumiu a conversa.`, em: now(x) });
      }
      c.msgs.push({ de: 'clinica', texto: v, em: now(x), por: x.ui.user });
    });
    setTxt('');
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)_320px]">
      <nav aria-label="Conversas">
        <ul className="space-y-1.5">
          {s.conversas.map((c) => {
            const last = c.msgs[c.msgs.length - 1];
            const l = c.lead ? byId(s.leads, c.lead) : undefined;
            const on = c.id === sel.id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={on ? 'true' : undefined}
                  onClick={() => choose(c.id)}
                  className={cn('flex w-full gap-3 rounded-xl border p-3 text-left transition-colors', on ? 'border-primary bg-primary-soft' : 'border-line bg-white hover:bg-surface')}
                >
                  <Avatar name={c.contato} initials={INI(c.contato)} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <b className="truncate">{c.contato}</b>
                      <span className="shrink-0 text-[12px] text-muted">{last ? fdt(last.em).slice(0, 5) : ''}</span>
                    </span>
                    <span className="block text-[12px] text-muted">
                      {c.paciente ? 'Paciente ' + c.paciente : l ? 'Lead · ' + ETAPA[l.etapa] : ''}
                      {c.modo === 'assistente' ? ' · assistente' : ''}
                    </span>
                    <span className="block truncate text-[13px]">{last?.texto}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <Card className="flex min-h-[560px] flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            <h2 className="text-base">{sel.contato}</h2>
            <p className="text-[13px] text-muted">{sel.tel}</p>
          </div>
          {sel.modo === 'assistente' ? (
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">Assistente respondendo</Badge>
              <Button
                size="sm"
                icon={<UserCheck />}
                onClick={() => {
                  if (!need('captacao')) return;
                  act((x) => {
                    const c = byId(x.conversas, sel.id)!;
                    c.modo = 'humano';
                    sysMsg(c, `${usr(x, x.ui.user).nome} assumiu a conversa.`);
                  });
                  if (bot?.conv === sel.id) useUI.getState().set({ bot: null });
                }}
              >
                Assumir conversa
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Equipe na conversa</Badge>
              <Button
                size="sm"
                icon={<Bot />}
                onClick={() => {
                  if (!need('captacao')) return;
                  act((x) => {
                    const c = byId(x.conversas, sel.id)!;
                    c.modo = 'assistente';
                    sysMsg(c, 'Conversa devolvida ao assistente de demonstração.');
                  });
                }}
              >
                Devolver ao assistente
              </Button>
            </div>
          )}
        </div>
        <div ref={thread} className="flex max-h-[460px] flex-1 flex-col gap-2 overflow-y-auto bg-[#f5f7fa] p-4" role="log" aria-label={`Mensagens com ${sel.contato}`} aria-live="polite" tabIndex={0}>
          {sel.msgs.map((m, i) =>
            m.de === 'sistema' ? (
              <p key={i} className="mx-auto max-w-[85%] rounded-full bg-white/70 px-3 py-1 text-center text-[12px] text-muted">
                {m.texto}
              </p>
            ) : (
              <div
                key={i}
                className={cn(
                  'max-w-[82%] rounded-2xl px-3.5 py-2 text-[15px] whitespace-pre-wrap shadow-[var(--shadow-card)]',
                  m.de === 'contato' && 'self-start rounded-bl-md bg-white',
                  m.de === 'clinica' && 'self-end rounded-br-md bg-[#dcfce7]',
                  m.de === 'bot' && 'self-end rounded-br-md bg-primary-soft',
                )}
              >
                <span className="sr-only">{m.de === 'contato' ? sel.contato : m.de === 'bot' ? 'Assistente' : usr(s, m.por).nome}: </span>
                {m.texto}
                <span className="mt-0.5 block text-[11px] text-muted">
                  {m.de === 'bot' ? 'Assistente demo · ' : m.de === 'clinica' ? usr(s, m.por).nome + ' · ' : ''}
                  {fdt(m.em)}
                </span>
              </div>
            ),
          )}
        </div>
        {bot && bot.conv === sel.id && <BotPanel b={bot} c={sel} />}
        <form onSubmit={enviar} className="flex gap-2 border-t border-line p-3">
          <label htmlFor="wa-txt" className="sr-only">
            Mensagem
          </label>
          <Input id="wa-txt" placeholder="Escreva uma mensagem (simulada)" value={txt} onChange={(e) => setTxt(e.target.value)} />
          <Button type="submit" variant="primary" icon={<Send />}>
            Enviar
          </Button>
        </form>
        <div className="flex flex-wrap gap-2 border-t border-line px-3 py-3">
          {(can(s, 'agenda', 'e') || can(s, 'captacao', 'e')) && (
            <Button
              size="sm"
              variant="soft"
              icon={<Bot />}
              onClick={() => {
                act((x) => {
                  const c = byId(x.conversas, sel.id)!;
                  c.modo = 'assistente';
                  c.msgs.push({ de: 'bot', texto: 'Olá! Vou ajudar a agendar. Qual o nome da pessoa que será atendida?', em: now(x) });
                });
                useUI.getState().set({ bot: { conv: sel.id, step: 1, d: {} } });
              }}
            >
              Iniciar assistente de agendamento
            </Button>
          )}
          {p && can(s, 'agenda', 'e') && (
            <Button size="sm" icon={<CalendarPlus />} onClick={() => abrirNovoAg({ p: p.id })}>
              Agendar manualmente
            </Button>
          )}
          {p && can(s, 'pacientes', 'e') && (
            <Button size="sm" icon={<Link2 />} onClick={() => abrirNovoLink(p.id)}>
              Enviar pré-consulta
            </Button>
          )}
          {p && can(s, 'captacao', 'e') && (
            <Button size="sm" icon={<MessageSquareHeart />} onClick={() => openModal('pesq', { paciente: p.id })}>
              Enviar pesquisa
            </Button>
          )}
        </div>
      </Card>

      <aside aria-label="Contato" className="grid gap-4 lg:col-span-2 lg:grid-cols-2 2xl:col-span-1 2xl:grid-cols-1 2xl:content-start">
        {lead && <LeadPanel l={lead} />}
        {p && (
          <Card>
            <CardHeader title="Paciente vinculado" level={3} />
            <CardBody>
              <p>
                <b>{p.nome}</b> ({p.id})
              </p>
              <p className="text-sm text-muted">
                {LINHA[p.linha]} · origem: {ORIG[p.origem]}
              </p>
              <LinkButton size="sm" className="mt-3" to={`/pacientes/${p.id}`}>
                Abrir ficha
              </LinkButton>
            </CardBody>
          </Card>
        )}
        {!lead && !p && <EmptyState title="Contato sem lead vinculado." />}
      </aside>
    </div>
  );
}

function LeadPanel({ l }: { l: Lead }) {
  const s = useS();
  const ex = can(s, 'captacao', 'e');
  const [notas, setNotas] = useState(l.notas);
  useEffect(() => setNotas(l.notas), [l.id, l.notas]);
  const k = l.proposta ? byId(s.catalogo, l.proposta.catalogo) : undefined;
  return (
    <Card>
      <CardHeader title={`Lead ${l.id}`} level={3} />
      <CardBody className="space-y-4">
        <div className="text-[15px]">
          <b>{l.nome}</b>
          {l.idade ? `, ${l.idade} anos` : ''}
          <p className="text-sm text-muted">
            Interlocutor: {l.interlocutor} ({l.papel})
          </p>
          <p className="mt-1.5">
            <Badge tone="info">{ORIG[l.origem]}</Badge>
          </p>
          {l.origemDet && <p className="mt-1 text-[13px] text-muted">{l.origemDet}</p>}
        </div>
        <Field label="Etapa do funil">
          <Select
            value={l.etapa}
            disabled={!ex || !!l.paciente}
            onChange={(e) => {
              if (!need('captacao')) return;
              act((x) => {
                const L = byId(x.leads, l.id)!;
                const old = L.etapa;
                L.etapa = e.target.value as Etapa;
                log(x, 'Lead movido no funil', `${L.id} · ${ETAPA[old]} → ${ETAPA[L.etapa]}`);
              });
            }}
          >
            {Object.entries(ETAPA)
              .filter(([k2]) => k2 !== 'convertido' || l.paciente)
              .map(([k2, v]) => (
                <option key={k2} value={k2}>
                  {v}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Responsável">
          <Select
            value={l.resp}
            disabled={!ex}
            onChange={(e) => {
              act((x) => void (byId(x.leads, l.id)!.resp = e.target.value));
              toast('Responsável atualizado.');
            }}
            options={s.usuarios.filter((u) => ['operacoes', 'gestora'].includes(u.perfil)).map((u) => [u.id, u.nome])}
          />
        </Field>
        <Field label="Notas operacionais">
          <Textarea rows={3} disabled={!ex} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </Field>
        {ex && (
          <Button
            size="sm"
            onClick={() => {
              act((x) => void (byId(x.leads, l.id)!.notas = notas));
              toast('Notas salvas.');
            }}
          >
            Salvar notas
          </Button>
        )}
        <div className="border-t border-line pt-4">
          <h4 className="mb-1 text-sm font-bold">Proposta</h4>
          {l.proposta ? (
            <p className="text-[15px]">
              {k?.nome} · <b>{brl(l.proposta.valor)}</b>
              <span className="block text-[13px] text-muted">
                Enviada em {fdt(l.proposta.enviadaEm)} · Pagador: {l.proposta.pagador}
              </span>
            </p>
          ) : (
            <p className="text-[13px] text-muted">Nenhuma proposta enviada.</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {ex && !l.paciente && (
            <>
              <Button size="sm" onClick={() => need('captacao') && openModal('proposta', { lead: l.id, catalogo: l.proposta?.catalogo || 'K02', pagador: l.origem === 'convenio' ? 'convenio' : 'particular', opc: [] })}>
                {l.proposta ? 'Reenviar proposta' : 'Enviar proposta'}
              </Button>
              <Button size="sm" variant="primary" onClick={() => abrirConverter(l.id)}>
                Converter em paciente
              </Button>
            </>
          )}
          {l.paciente && (
            <Badge tone="success">
              Convertido em <Link to={`/pacientes/${l.paciente}`}>{l.paciente}</Link>
            </Badge>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

export function abrirConverter(id: string) {
  if (!need('captacao')) return;
  const s = getS();
  const l = byId(s.leads, id)!;
  if (l.paciente) return toast(`Este lead já foi convertido em ${l.paciente}. Nenhum cadastro duplicado foi criado.`, 'warning');
  const linha = l.proposta ? byId(s.catalogo, l.proposta.catalogo)?.linha : 'ic';
  openModal('converter', {
    lead: l.id,
    nome: l.nome,
    idade: String(l.idade || ''),
    linha,
    respNome: l.papel === 'Paciente' ? '' : l.interlocutor,
    respVinc: l.papel === 'Paciente' ? '' : l.papel,
    tel: l.tel,
    equipe: ['U01', 'U02', 'U03'],
  });
}

// ---------- Assistente guiado ----------
function BotPanel({ b, c }: { b: BotState; c: Conversa }) {
  const s = useS();
  const lead = c.lead ? byId(s.leads, c.lead) : undefined;
  const p = c.paciente ? pac(s, c.paciente) : undefined;
  const setBot = (nb: BotState | null) => useUI.getState().set({ bot: nb });
  const say = (de: 'bot' | 'contato' | 'sistema', t: string) =>
    act((x) => {
      byId(x.conversas, c.id)!.msgs.push({ de, texto: t, em: now(x) });
    });
  const answer = (v: string, label?: string) => {
    const d = { ...b.d };
    if (b.step === 1) {
      d.nome = v;
      say('contato', v);
      say('bot', 'Você é o próprio paciente, familiar ou cuidador?');
      return setBot({ ...b, step: 2, d });
    }
    if (b.step === 2) {
      d.papel = v;
      say('contato', v);
      say('bot', 'Qual serviço deseja agendar?');
      return setBot({ ...b, step: 3, d });
    }
    if (b.step === 3) {
      const sv = srv(getS(), v);
      say('contato', sv.nome);
      if (sv.id !== 'SV4') {
        const vv = c.paciente ? vendaComSaldo(getS(), c.paciente, sv.esp) : undefined;
        if (!vv) {
          say('bot', `Não encontrei pacote ativo com saldo de ${ESP[sv.esp]} para ${d.nome}. Posso agendar uma “Avaliação inicial (avulsa)” ou a equipe pode assumir a conversa.`);
          return;
        }
        d.venda = vv.id;
      } else d.venda = null;
      d.servico = sv.id;
      say('bot', 'Com qual profissional?');
      return setBot({ ...b, step: 4, d });
    }
    if (b.step === 4) {
      d.prof = v;
      say('contato', usr(getS(), v).nome);
      say('bot', 'Estes são os próximos horários livres:');
      return setBot({ ...b, step: 5, d });
    }
    if (b.step === 5) {
      const [dt, h] = v.split('|');
      d.data = dt;
      d.hora = h;
      say('contato', label || `${fdw(dt)} às ${h}`);
      say(
        'bot',
        `Confirma ${srv(getS(), d.servico).nome} para ${d.nome} com ${usr(getS(), d.prof).nome} em ${fd(dt)} às ${h}?${!c.paciente && lead ? ' Para concluir, o cadastro será criado a partir do lead, preservando a origem.' : ''}`,
      );
      return setBot({ ...b, step: 6, d });
    }
    if (b.step === 6) {
      if (v !== 'ok') {
        say('contato', 'Cancelar');
        say('bot', 'Tudo bem, agendamento não realizado.');
        return setBot(null);
      }
      say('contato', 'Confirmo');
      let msg = '';
      let okId = '';
      act((x) => {
        const C = byId(x.conversas, c.id)!;
        let pid = C.paciente;
        if (!pid) {
          const L = byId(x.leads, C.lead);
          if (!L) return void (msg = 'Não foi possível identificar o cadastro.');
          const r = convertLead(x, L, {
            nome: L.nome,
            idade: L.idade,
            linha: L.proposta ? byId(x.catalogo, L.proposta.catalogo)!.linha : 'ic',
            respNome: L.papel === 'Paciente' ? '' : L.interlocutor,
            respVinc: L.papel,
            tel: L.tel,
            equipe: ['U01', 'U02', 'U03'],
          });
          if ('dup' in r) return void (msg = `Já existe cadastro ${r.dup.id}; a equipe vai assumir.`);
          pid = r.id;
        }
        const res = criarAg(x, { paciente: pid, prof: d.prof!, servico: d.servico!, venda: d.venda, data: d.data!, hora: d.hora!, via: true });
        if (!res.ok) return void (msg = 'Não consegui reservar: ' + res.err.join(' '));
        okId = res.ag.id;
        C.msgs.push({ de: 'bot', texto: `Agendamento confirmado! ${srv(x, d.servico).nome} em ${fd(d.data)} às ${d.hora} com ${usr(x, d.prof).nome}. Código ${res.ag.id}.`, em: now(x) });
        log(x, 'Agendamento pelo assistente', `${res.ag.id} · ${pac(x, pid).nome}`);
      });
      if (msg) say('bot', msg);
      if (okId) toast(`Agendamento ${okId} criado pelo assistente e registrado na conversa.`);
      setBot(null);
    }
  };

  let opts: Array<[string, string]> = [];
  if (b.step === 1) opts = [[p ? p.nome : lead ? lead.nome : c.contato, p ? p.nome : lead ? lead.nome : c.contato]];
  if (b.step === 2) opts = ['Paciente', 'Familiar', 'Cuidador'].map((x) => [x, x]);
  if (b.step === 3) opts = s.servicos.filter((x) => x.ativo).map((x) => [x.id, x.nome]);
  if (b.step === 4) opts = s.usuarios.filter((u) => u.esp === srv(s, b.d.servico).esp && u.status === 'ativo').map((u) => [u.id, u.nome]);
  if (b.step === 5) opts = slots(s, b.d.prof!, srv(s, b.d.servico).duracao, p?.id ?? null, 4).map((x) => [`${x.data}|${x.hora}`, `${fdw(x.data)} · ${x.hora}`]);
  return (
    <div className="border-t border-line bg-primary-soft/40 px-4 py-3" role="group" aria-label={`Assistente guiado, passo ${b.step} de 6`}>
      <p className="mb-2 text-[13px] text-muted">Assistente guiado · passo {b.step} de 6 · respostas rápidas do contato (simulado)</p>
      <div className="flex flex-wrap gap-2">
        {b.step === 6 ? (
          <>
            <Button size="sm" variant="primary" onClick={() => answer('ok')}>
              Confirmar agendamento
            </Button>
            <Button size="sm" onClick={() => answer('no')}>
              Cancelar
            </Button>
          </>
        ) : opts.length ? (
          opts.map(([v, l]) => (
            <Button key={v} size="sm" onClick={() => answer(v, l)}>
              {l}
            </Button>
          ))
        ) : (
          <span className="text-sm">Sem horários livres nos próximos dias.</span>
        )}
        <Button
          size="sm"
          variant="ghost"
          icon={<X />}
          onClick={() => {
            say('sistema', 'Assistente encerrado sem agendamento.');
            setBot(null);
          }}
        >
          Encerrar assistente
        </Button>
      </div>
    </div>
  );
}

// ---------- Funil ----------
function Funil() {
  const s = useS();
  const ex = can(s, 'captacao', 'e');
  const cols = Object.entries(ETAPA) as Array<[Etapa, string]>;
  return (
    <Kanban
      label="Funil de captação"
      columns={cols}
      items={s.leads}
      colOf={(l) => l.etapa}
      keyOf={(l) => l.id}
      titleOf={(l) => l.nome}
      targets={(l) => (ex && !l.paciente ? (['novo', 'conversa', 'proposta', 'encerrado'] as Etapa[]).filter((e) => e !== l.etapa) : [])}
      onMove={(l, to) => {
        if (to === 'encerrado')
          return confirmAction({
            title: 'Encerrar lead?',
            message: `${l.nome} irá para “Encerrado”. O histórico é mantido.`,
            confirmLabel: 'Encerrar',
            onConfirm: () =>
              act((x) => {
                byId(x.leads, l.id)!.etapa = 'encerrado';
                log(x, 'Lead encerrado', l.id);
              }),
          });
        act((x) => {
          const L = byId(x.leads, l.id)!;
          log(x, 'Lead movido no funil', `${L.id} · ${ETAPA[L.etapa]} → ${ETAPA[to as Etapa]}`);
          L.etapa = to as Etapa;
        });
      }}
      render={(l) => (
        <>
          <p className="font-bold">{l.nome}</p>
          <p className="text-[13px] text-muted">
            {l.interlocutor} ({l.papel})
          </p>
          <p className="my-1.5">
            <Badge tone="info">{ORIG[l.origem]}</Badge>
          </p>
          <p className="text-[13px]">Resp.: {usr(s, l.resp).nome}</p>
          {l.paciente && (
            <p className="text-[13px]">
              Paciente <Link to={`/pacientes/${l.paciente}`}>{l.paciente}</Link>
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {l.conv && (
              <LinkButton size="sm" to={`/captacao?aba=conv&conv=${l.conv}`}>
                Conversa
              </LinkButton>
            )}
            {ex && !l.paciente && l.etapa !== 'encerrado' && (
              <Button size="sm" variant="soft" onClick={() => abrirConverter(l.id)}>
                Converter
              </Button>
            )}
          </div>
        </>
      )}
    />
  );
}

// ---------- Pesquisas ----------
function Pesquisas() {
  const s = useS();
  const ls = s.pesquisas;
  const resp = ls.filter((q) => q.status === 'respondida');
  const media = resp.length ? (resp.reduce((t, q) => t + Number(q.respostas?.s1 ?? 0), 0) / resp.length).toFixed(1).replace('.', ',') : '—';
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="grid flex-1 gap-4 sm:grid-cols-3">
          <StatCard label="Enviadas" value={ls.length} icon={<Send />} />
          <StatCard label="Respondidas" value={resp.length} icon={<MessageSquareHeart />} tone="success" />
          <StatCard label="Nota média" value={media} icon={<Star />} tone="warning" />
        </div>
        {can(s, 'captacao', 'e') && (
          <Button variant="primary" icon={<Plus />} onClick={() => need('captacao') && openModal('pesq', { paciente: s.pacientes[0].id })}>
            Gerar pesquisa
          </Button>
        )}
      </div>
      <Card>
        <DataTable
          caption="Pesquisas de satisfação"
          rows={ls}
          rowKey={(q) => q.id}
          columns={[
            {
              header: 'Pesquisa',
              cell: (q) => (
                <>
                  <b>{q.id}</b>
                  <div className="text-[13px] text-muted">
                    <code>{q.token}</code>
                  </div>
                </>
              ),
            },
            { header: 'Paciente', cell: (q) => pac(s, q.paciente).nome },
            { header: 'Envio', cell: (q) => fdt(q.enviadaEm), sort: (q) => q.enviadaEm },
            {
              header: 'Resposta',
              cell: (q) =>
                q.status === 'respondida' ? (
                  <>
                    {fdt(q.respondidaEm)}
                    <div className="text-[13px] text-muted">{q.respondente}</div>
                  </>
                ) : (
                  <StatusBadge status="enviada" />
                ),
            },
            { header: 'Nota', num: true, cell: (q) => String(q.respostas?.s1 ?? '—') },
            { header: 'Comentário', cell: (q) => String(q.respostas?.s3 ?? '') },
            {
              header: '',
              noLabel: true,
              cell: (q) => (
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" icon={<Copy />} onClick={() => copyText(linkUrl(q.token))}>
                    Copiar
                  </Button>
                  <LinkButton size="sm" variant="ghost" to={`/l/${q.token}`} icon={<ExternalLink />}>
                    Abrir link
                  </LinkButton>
                </div>
              ),
            },
          ]}
        />
      </Card>
      {!resp.length && (
        <Alert tone="info" className="mt-4">
          Nenhuma resposta ainda.
        </Alert>
      )}
    </>
  );
}
