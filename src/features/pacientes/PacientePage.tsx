import { useParams } from 'react-router';
import { CalendarPlus, Link2, Pencil, Plus, Stethoscope, UserX } from 'lucide-react';
import { useS } from '@/store';
import { ATIVOS, LINHA, ORIG } from '@/data/constants';
import { byId, can, seesPac, today, usr } from '@/domain/core';
import { diffDays, fd, fdt } from '@/domain/dates';
import { Alert, Badge, Button, Card, CardBody, CardHeader, DescriptionList, EmptyState, LinkButton, StatusBadge, UrlTabs } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { AgLine } from '../shared/AgLine';
import { LinksTable, abrirNovoLink } from '../shared/LinksTable';
import { CobTable } from '../shared/CobTable';
import { DocList } from '../shared/DocList';
import { abrirNovoAg } from '../agenda/agendaModals';
import { abrirPac, abrirVenda } from './pacModals';
import { VendaCard } from './VendaCard';

export function PacientePage() {
  const { id = '' } = useParams();
  const s = useS();
  const p = byId(s.pacientes, id);
  if (!p)
    return (
      <>
        <PageHeader title="Paciente não encontrado" crumbs={[['Pacientes', '/pacientes'], [id]]} />
        <EmptyState icon={<UserX />} title={`O paciente ${id} não existe nesta demonstração.`} action={<LinkButton to="/pacientes">Voltar para pacientes</LinkButton>} />
      </>
    );
  if (!seesPac(s, id))
    return (
      <>
        <PageHeader title="Sem acesso a este paciente" crumbs={[['Pacientes', '/pacientes'], [id]]} />
        <EmptyState icon={<UserX />} title="Este paciente não está vinculado ao seu usuário." />
      </>
    );
  const clin = can(s, 'clinico');
  const nx = s.agenda.filter((a) => a.paciente === p.id && ATIVOS.includes(a.status)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  const ags = s.agenda.filter((a) => a.paciente === p.id).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
  const links = s.links.filter((l) => l.paciente === p.id);
  const vendas = s.vendas.filter((v) => v.paciente === p.id);

  const resumo = (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader title="Cadastro e contatos" level={2} />
        <CardBody>
          <DescriptionList
            cols={1}
            items={[
              ['Contato do paciente', `${p.contato?.tel || '—'} · ${p.contato?.email || '—'}`],
              ['Responsável / familiar', p.resp ? `${p.resp.nome} (${p.resp.vinculo}) · ${p.resp.tel} · ${p.resp.email}` : '—'],
              ['Origem', `${ORIG[p.origem]}${p.origemDet ? ' — ' + p.origemDet : ''}`],
              ['Equipe vinculada', p.equipe.map((u) => usr(s, u).nome).join(', ')],
              [
                'Alta',
                `${p.alta?.hospital || '—'} · internação ${fd(p.alta?.internacao)} · alta ${fd(p.alta?.data)}${p.alta?.data ? ` (há ${diffDays(p.alta.data, today(s))} dias)` : ''}`,
              ],
              ...(clin ? [['Motivo da alta', p.alta?.motivo || '—'] as [string, string]] : []),
            ]}
          />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Plano de acompanhamento" level={2} />
        <CardBody className="space-y-5">
          {clin ? (
            <DescriptionList
              cols={1}
              items={[
                ['Objetivo informado pela família', p.objetivo.informado || '—'],
                [
                  'Objetivo revisado pela equipe',
                  p.objetivo.revisado ? (
                    <>
                      {p.objetivo.revisado}
                      <span className="block text-[13px] text-muted">
                        por {usr(s, p.objetivo.por).nome} em {fdt(p.objetivo.em)}
                      </span>
                    </>
                  ) : (
                    <StatusBadge status="aguardandoRev" label="Aguardando revisão da equipe" />
                  ),
                ],
              ]}
            />
          ) : (
            <Alert tone="info">Objetivo clínico oculto para este perfil.</Alert>
          )}
          <div>
            <h3 className="mb-2 text-base">Pendências</h3>
            {p.pendencias.length ? (
              <ul className="list-disc space-y-1 pl-5 text-[15px]">
                {p.pendencias.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Sem pendências.</p>
            )}
          </div>
          <div>
            <h3 className="mb-2 text-base">Próximos retornos</h3>
            {nx.length ? (
              <ul className="divide-y divide-line">
                {nx.map((a) => (
                  <AgLine key={a.id} a={a} showDate />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Nenhum retorno agendado.</p>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );

  const tabs = [
    { value: 'resumo', label: 'Resumo', content: resumo },
    {
      value: 'pacotes',
      label: 'Pacotes e saldo',
      count: vendas.length,
      content: (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">A venda guarda a composição e o valor contratados, mesmo após edições no catálogo.</p>
            {can(s, 'pacotes', 'e') && (
              <Button variant="primary" icon={<Plus />} onClick={() => abrirVenda(p.id)}>
                Nova venda
              </Button>
            )}
          </div>
          {vendas.length ? vendas.map((v) => <VendaCard key={v.id} v={v} />) : <EmptyState title="Nenhum pacote vendido." />}
        </div>
      ),
    },
    {
      value: 'agenda',
      label: 'Agenda',
      count: ags.length,
      content: (
        <Card>
          {ags.length ? (
            <ul className="divide-y divide-line px-2">
              {ags.map((a) => (
                <AgLine key={a.id} a={a} showDate />
              ))}
            </ul>
          ) : (
            <EmptyState title="Sem agendamentos." className="m-5" />
          )}
        </Card>
      ),
    },
    {
      value: 'pre',
      label: 'Pré-consultas',
      count: links.length,
      content: (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">Gere links individuais de pré-consulta a partir do paciente ou do agendamento.</p>
            {(can(s, 'pacientes', 'e') || can(s, 'clinico', 'e')) && (
              <Button variant="primary" icon={<Link2 />} onClick={() => abrirNovoLink(p.id)}>
                Gerar link de pré-consulta
              </Button>
            )}
          </div>
          <Card>{links.length ? <LinksTable links={links} caption={`Links de pré-consulta de ${p.nome}`} /> : <EmptyState title="Nenhum link gerado." className="m-5" />}</Card>
        </div>
      ),
    },
    ...(can(s, 'financeiro')
      ? [
          {
            value: 'fin',
            label: 'Financeiro',
            content: (() => {
              const cs = s.cobrancas.filter((c) => c.paciente === p.id);
              return <Card>{cs.length ? <CobTable rows={cs} caption={`Cobranças de ${p.nome}`} /> : <EmptyState title="Sem cobranças." className="m-5" />}</Card>;
            })(),
          },
        ]
      : []),
    ...(clin
      ? [
          {
            value: 'docs',
            label: 'Documentos',
            content: (
              <Card>
                <DocList docs={s.documentos.filter((d) => d.paciente === p.id)} caption={`Documentos de ${p.nome}`} showPac={false} />
              </Card>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title={
          <>
            {p.nome} <span className="text-lg font-normal text-muted">{p.id}</span>
          </>
        }
        docTitle={p.nome}
        crumbs={[['Pacientes', '/pacientes'], [p.nome]]}
        meta={
          <>
            {p.idade && <span className="text-sm text-muted">{p.idade} anos</span>}
            <Badge tone="neutral">{LINHA[p.linha]}</Badge>
            <Badge tone="info">Origem: {ORIG[p.origem]}</Badge>
            {p.lead && <Badge tone="neutral">Lead {p.lead}</Badge>}
          </>
        }
        actions={
          <>
            {clin && (
              <LinkButton variant="primary" to={`/prontuarios/${p.id}`} icon={<Stethoscope />}>
                Abrir prontuário
              </LinkButton>
            )}
            {can(s, 'agenda', 'e') && (
              <Button icon={<CalendarPlus />} onClick={() => abrirNovoAg({ p: p.id })}>
                Agendar
              </Button>
            )}
            {can(s, 'pacientes', 'e') && (
              <Button icon={<Pencil />} onClick={() => abrirPac(p.id)}>
                Editar cadastro
              </Button>
            )}
          </>
        }
      />
      <UrlTabs label={`Seções do cadastro de ${p.nome}`} tabs={tabs} />
    </>
  );
}
