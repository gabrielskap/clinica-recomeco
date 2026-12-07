import type { ReactNode } from 'react';
import { CalendarDays, CalendarPlus, CheckCircle2, ChevronRight, ClipboardList, HandCoins, Package, Receipt, Wallet } from 'lucide-react';
import { useS } from '@/store';
import { ESP, ORIG } from '@/data/constants';
import { can, cobSt, firstName, isProf, linkSt, me, pac, seesPac, today, usr, vendaSt } from '@/domain/core';
import { brl, fd, fdLong, fdt } from '@/domain/dates';
import { Button, Card, CardHeader, EmptyState, LinkButton, StatCard } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { AgLine } from '../shared/AgLine';
import { abrirNovoAg } from '../agenda/agendaModals';

type Tarefa = { titulo: string; sub: string; to: string; cta: string };

export function PainelPage() {
  const s = useS();
  const u = me(s);
  const prof = isProf(s);
  const hj = today(s);
  const agHoje = s.agenda
    .filter((a) => a.data === hj && a.status !== 'cancelado' && (!prof || a.prof === u.id) && seesPac(s, a.paciente))
    .sort((a, b) => a.hora.localeCompare(b.hora));
  const linksVis = s.links.filter((l) => seesPac(s, l.paciente));
  const preResp = linksVis.filter((l) => linkSt(s, l) === 'ativo').length;
  const preRev = linksVis.filter((l) => l.status === 'respondido' && l.revisao?.status === 'aguardando').length;
  const podeVerPacotes = can(s, 'pacotes');
  const pacAtivos = s.vendas.filter((v) => vendaSt(s, v) === 'ativo' && seesPac(s, v.paciente)).length;
  const cobPend = s.cobrancas.filter((c) => ['pendente', 'vencido'].includes(cobSt(s, c)));
  const repPend = s.repasses.filter((r) => r.status === 'apagar');
  const meusRep = s.repasses.filter((r) => r.prof === u.id && r.status === 'apagar');

  const cards: ReactNode[] = [];
  if (can(s, 'agenda')) {
    const concluidas = agHoje.filter((a) => a.status === 'concluido').length;
    cards.push(
      <StatCard
        key="ag"
        density="compact"
        label={prof ? 'Minhas consultas hoje' : 'Consultas de hoje'}
        value={agHoje.length}
        hint={`${concluidas} ${concluidas === 1 ? 'concluída' : 'concluídas'}`}
        to={`/agenda?data=${hj}&visao=dia${prof ? `&prof=${u.id}` : ''}`}
        icon={<CalendarDays />}
      />,
    );
  }
  if (can(s, 'pacientes') || can(s, 'clinico'))
    cards.push(
      <StatCard
        key="pre"
        density="compact"
        label="Pré-consultas pendentes"
        value={preResp + preRev}
        hint={`${preResp} sem resposta · ${preRev} para revisar`}
        to="/preconsultas?pre=pendentes"
        icon={<ClipboardList />}
        tone="warning"
      />,
    );
  if (podeVerPacotes || can(s, 'pacientes'))
    cards.push(
      <StatCard
        key="pk"
        density="compact"
        label="Pacotes ativos"
        value={pacAtivos}
        hint={podeVerPacotes ? 'Ver vendas ativas' : undefined}
        to={podeVerPacotes ? '/pacotes?aba=vendas&venda=ativo' : undefined}
        icon={<Package />}
        tone="success"
      />,
    );
  if (can(s, 'financeiro')) {
    cards.push(
      <StatCard
        key="rec"
        density="compact"
        label="Recebimentos pendentes"
        value={brl(cobPend.reduce((t, c) => t + c.valor, 0))}
        hint={`${cobPend.length} em aberto ou em atraso`}
        to="/financeiro?aba=rec&cob=aberto"
        icon={<Receipt />}
        tone="info"
      />,
    );
    cards.push(
      <StatCard
        key="rep"
        density="compact"
        label="Repasses pendentes"
        value={brl(repPend.reduce((t, r) => t + r.valor, 0))}
        hint={`${repPend.length} a pagar`}
        to="/financeiro?aba=rep&rep=apagar"
        icon={<HandCoins />}
        tone="warning"
      />,
    );
  } else if (u.repasse > 0)
    cards.push(
      <StatCard
        key="meu"
        density="compact"
        label="Meus repasses a receber"
        value={brl(meusRep.reduce((t, r) => t + r.valor, 0))}
        hint={`${meusRep.length} ${meusRep.length === 1 ? 'sessão concluída' : 'sessões concluídas'} · ${brl(u.repasse)} por sessão`}
        icon={<Wallet />}
        tone="success"
      />,
    );

  const t: Tarefa[] = [];
  if (can(s, 'clinico'))
    s.links
      .filter((l) => seesPac(s, l.paciente) && l.status === 'respondido' && l.revisao?.status === 'aguardando')
      .forEach((l) => t.push({ titulo: `Revisar pré-consulta de ${pac(s, l.paciente).nome}`, sub: `Enviada por ${l.respondente?.nome} em ${fdt(l.respondidoEm)}`, to: `/prontuarios/${l.paciente}?aba=pre`, cta: 'Revisar' }));
  if (can(s, 'clinico'))
    s.evolucoes
      .filter((e) => e.autor === u.id && e.status === 'rascunho')
      .forEach((e) => t.push({ titulo: `Finalizar evolução de ${pac(s, e.paciente).nome}`, sub: `Rascunho de ${ESP[e.esp]} criado em ${fdt(e.criadoEm)}`, to: e.ag ? `/agenda/sala/${e.ag}` : `/prontuarios/${e.paciente}?aba=evo`, cta: 'Abrir' }));
  if (can(s, 'clinico'))
    s.agenda
      .filter((a) => a.status === 'concluido' && a.prof === u.id && !s.evolucoes.some((e) => e.ag === a.id))
      .forEach((a) => t.push({ titulo: `Registrar evolução · ${pac(s, a.paciente).nome}`, sub: `Sessão concluída em ${fd(a.data)}`, to: `/agenda/sala/${a.id}`, cta: 'Registrar' }));
  if (can(s, 'pacientes', 'e'))
    s.links
      .filter((l) => linkSt(s, l) === 'ativo' && !l.enviadoWa)
      .forEach((l) => t.push({ titulo: `Enviar link de pré-consulta · ${pac(s, l.paciente).nome}`, sub: 'Link gerado e ainda não enviado', to: `/pacientes/${l.paciente}?aba=pre`, cta: 'Enviar' }));
  if (can(s, 'financeiro', 'e'))
    cobPend.forEach((c) => t.push({ titulo: `Acompanhar cobrança ${c.id} · ${pac(s, c.paciente).nome}`, sub: `${brl(c.valor)} · vence em ${fd(c.venc)} · ${cobSt(s, c)}`, to: '/financeiro?aba=rec', cta: 'Ver' }));
  if (can(s, 'financeiro', 'e'))
    repPend.forEach((r) => t.push({ titulo: `Quitar repasse ${r.id} · ${usr(s, r.prof).nome}`, sub: `${brl(r.valor)} · sessão ${r.ag}${r.conferido ? ' · conferido' : ''}`, to: '/financeiro?aba=rep', cta: 'Ver' }));
  if (can(s, 'captacao', 'e'))
    s.leads
      .filter((l) => ['novo', 'proposta'].includes(l.etapa))
      .forEach((l) => t.push({ titulo: `${l.etapa === 'novo' ? 'Responder novo contato' : 'Acompanhar proposta'} · ${l.nome}`, sub: `${ORIG[l.origem]} · ${l.interlocutor}`, to: `/captacao?aba=conv${l.conv ? '&conv=' + l.conv : ''}`, cta: 'Abrir' }));
  if (can(s, 'pacotes', 'e'))
    s.vendas
      .filter((v) => v.status === 'proposta')
      .forEach((v) => t.push({ titulo: `Registrar adesão · ${pac(s, v.paciente).nome}`, sub: `${v.nome} · ${brl(v.valor)}`, to: `/pacientes/${v.paciente}?aba=pacotes`, cta: 'Abrir' }));
  const tarefas = t.slice(0, 9);

  return (
    <>
      <PageHeader
        title={<span className="text-[30px] sm:text-[34px]">Olá, {firstName(u.nome)}</span>}
        docTitle="Painel"
        description={
          <time dateTime={hj} className="inline-flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
            {fdLong(hj)}
          </time>
        }
        actions={
          can(s, 'agenda', 'e') && (
            <Button variant="primary" icon={<CalendarPlus />} onClick={() => abrirNovoAg()}>
              Novo agendamento
            </Button>
          )
        }
      />
      {cards.length > 0 && (
        <section aria-label="Indicadores" className="mb-5 flex flex-wrap gap-3 sm:mb-6">
          {cards}
        </section>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2.1fr)_minmax(18rem,1fr)]">
        <Card className="@container" aria-labelledby="painel-agenda">
          <CardHeader
            id="painel-agenda"
            title="Agenda do dia"
            density="compact"
            actions={
              can(s, 'agenda') && (
                <LinkButton size="sm" variant="ghost" to="/agenda" className="max-sm:px-0">
                  Ver agenda completa
                  <ChevronRight className="max-sm:hidden" aria-hidden="true" />
                </LinkButton>
              )
            }
          />
          {agHoje.length ? (
            <ul className="divide-y divide-line">
              {agHoje.map((a) => (
                <AgLine key={a.id} a={a} variant="painel" />
              ))}
            </ul>
          ) : (
            <EmptyState className="m-5" icon={<CalendarDays />} title={`Nenhum atendimento hoje${prof ? ' para você' : ''}.`}>
              {can(s, 'agenda', 'e') && 'Use “Novo agendamento” para marcar.'}
            </EmptyState>
          )}
        </Card>
        <Card aria-labelledby="painel-tarefas">
          <CardHeader
            id="painel-tarefas"
            title="Tarefas"
            density="compact"
            actions={tarefas.length > 0 && (
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-bold text-muted">
                {t.length} {t.length === 1 ? 'pendência' : 'pendências'}
              </span>
            )}
          />
          {tarefas.length ? (
            <ul className="divide-y divide-line">
              {tarefas.map((x, i) => (
                <li key={i} className="flex items-start justify-between gap-2 px-4 py-4 sm:gap-3 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-snug wrap-anywhere">{x.titulo}</p>
                    <p className="mt-1 text-sm leading-5 text-muted wrap-anywhere">{x.sub}</p>
                  </div>
                  <LinkButton size="sm" variant="ghost" className="shrink-0" to={x.to} aria-label={`${x.cta}: ${x.titulo}`}>
                    {x.cta}
                  </LinkButton>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState className="m-5" icon={<CheckCircle2 />} title="Nenhuma tarefa pendente." />
          )}
        </Card>
      </div>
    </>
  );
}
