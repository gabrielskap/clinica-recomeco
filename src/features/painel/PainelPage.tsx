import type { ReactNode } from 'react';
import { CalendarDays, CalendarPlus, ClipboardList, HandCoins, Package, Receipt, Wallet, CheckCircle2 } from 'lucide-react';
import { useS } from '@/store';
import { ESP, ORIG } from '@/data/constants';
import { can, cobSt, firstName, isProf, linkSt, me, pac, perfil, seesPac, today, usr, vendaSt } from '@/domain/core';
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
  const pacAtivos = s.vendas.filter((v) => vendaSt(s, v) === 'ativo' && seesPac(s, v.paciente)).length;
  const cobPend = s.cobrancas.filter((c) => ['pendente', 'vencido'].includes(cobSt(s, c)));
  const repPend = s.repasses.filter((r) => r.status === 'apagar');
  const meusRep = s.repasses.filter((r) => r.prof === u.id && r.status === 'apagar');

  const cards: ReactNode[] = [];
  if (can(s, 'agenda'))
    cards.push(
      <StatCard
        key="ag"
        label={`Consultas de hoje${prof ? ' (minhas)' : ''}`}
        value={agHoje.length}
        hint={`${agHoje.filter((a) => a.status === 'concluido').length} concluída(s) · abrir agenda do dia`}
        to={`/agenda?data=${hj}&visao=dia${prof ? `&prof=${u.id}` : ''}`}
        icon={<CalendarDays />}
      />,
    );
  if (can(s, 'pacientes') || can(s, 'clinico'))
    cards.push(
      <StatCard key="pre" label="Pré-consultas pendentes" value={preResp + preRev} hint={`${preResp} aguardando resposta · ${preRev} aguardando revisão`} to="/preconsultas?pre=pendentes" icon={<ClipboardList />} tone="warning" />,
    );
  if (can(s, 'pacotes') || can(s, 'pacientes'))
    cards.push(<StatCard key="pk" label="Pacotes ativos" value={pacAtivos} hint="abrir vendas filtradas por “Ativo”" to={can(s, 'pacotes') ? '/pacotes?aba=vendas&venda=ativo' : undefined} icon={<Package />} tone="success" />);
  if (can(s, 'financeiro')) {
    cards.push(
      <StatCard key="rec" label="Recebimentos pendentes" value={brl(cobPend.reduce((t, c) => t + c.valor, 0))} hint={`${cobPend.length} cobrança(s) pendente(s) ou vencida(s)`} to="/financeiro?aba=rec&cob=aberto" icon={<Receipt />} tone="info" />,
    );
    cards.push(<StatCard key="rep" label="Repasses pendentes" value={brl(repPend.reduce((t, r) => t + r.valor, 0))} hint={`${repPend.length} repasse(s) a pagar`} to="/financeiro?aba=rep&rep=apagar" icon={<HandCoins />} tone="warning" />);
  } else if (u.repasse > 0)
    cards.push(
      <StatCard key="meu" label="Meus repasses a receber" value={brl(meusRep.reduce((t, r) => t + r.valor, 0))} hint={`${meusRep.length} sessão(ões) concluída(s) · ${brl(u.repasse)} por sessão`} icon={<Wallet />} tone="success" />,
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
        title={`Olá, ${firstName(u.nome)}`}
        docTitle="Painel"
        description={
          <>
            {perfil(s).nome} · {fdLong(hj)} · indicadores calculados sobre os registros atuais
          </>
        }
        actions={
          can(s, 'agenda', 'e') && (
            <Button variant="primary" icon={<CalendarPlus />} onClick={() => abrirNovoAg()}>
              Novo agendamento
            </Button>
          )
        }
      />
      <section aria-label="Indicadores" className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        {cards}
      </section>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Agenda do dia"
            description={fdLong(hj)}
            actions={
              can(s, 'agenda') && (
                <LinkButton size="sm" variant="ghost" to="/agenda">
                  Ver agenda completa
                </LinkButton>
              )
            }
          />
          {agHoje.length ? (
            <ul className="divide-y divide-line px-2">
              {agHoje.map((a) => (
                <AgLine key={a.id} a={a} />
              ))}
            </ul>
          ) : (
            <EmptyState className="m-5" icon={<CalendarDays />} title={`Nenhum atendimento hoje${prof ? ' para você' : ''}.`}>
              {can(s, 'agenda', 'e') && 'Use “Novo agendamento” para marcar.'}
            </EmptyState>
          )}
        </Card>
        <Card>
          <CardHeader title="Tarefas" description={tarefas.length ? `${t.length} pendente(s)` : undefined} />
          {tarefas.length ? (
            <ul className="divide-y divide-line">
              {tarefas.map((x, i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{x.titulo}</p>
                    <p className="text-[13px] text-muted">{x.sub}</p>
                  </div>
                  <LinkButton size="sm" to={x.to} aria-label={`${x.cta}: ${x.titulo}`}>
                    {x.cta}
                  </LinkButton>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState className="m-5" icon={<CheckCircle2 />} title="Nada pendente para este perfil. Bom trabalho!" />
          )}
        </Card>
      </div>
    </>
  );
}
