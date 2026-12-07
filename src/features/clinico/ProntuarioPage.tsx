import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Check, FilePlus2, FileText, IdCard, Link2, Paperclip, Pencil, Plus } from 'lucide-react';
import { useS, act } from '@/store';
import { ATIVOS, DOCT, ESP, ESPS, LINHA } from '@/data/constants';
import type { DocTipo } from '@/data/types';
import { byId, can, log, me, nid, now, pac, seesPac, today, usr } from '@/domain/core';
import { diffDays, fd, fdt } from '@/domain/dates';
import { timeline } from '@/domain/clinico';
import { docTxt } from '@/data/seed';
import { Badge, Button, Card, CardBody, CardHeader, DescriptionList, EmptyState, EspBadge, Field, FormErrorSummary, Input, LinkButton, Modal, Select, StatusBadge, Textarea, UrlTabs, toast, cn, espDot } from '@/components/ui';
import { PageHeader, Toolbar } from '@/components/layout/PageHeader';
import { registerModal, openModal, type ModalProps } from '../modals';
import { need } from '../shared/actions';
import { AgLine } from '../shared/AgLine';
import { LinksTable, abrirNovoLink } from '../shared/LinksTable';
import { DocList } from '../shared/DocList';
import { AnamneseList, EvoEditor, EvoView, RespostaCard } from './clinicoComponents';

const TL_TIPOS: Array<[string, string]> = [
  ['evolucao', 'Evoluções'],
  ['atendimento', 'Atendimentos'],
  ['pre', 'Pré-consultas'],
  ['documento', 'Documentos'],
  ['pacote', 'Pacote'],
  ['alta', 'Alta'],
];

export function novoDoc(pid: string, tipo: DocTipo, nav: (to: string) => void) {
  if (!need('clinico')) return;
  let id = '';
  act((x) => {
    const p = pac(x, pid);
    const doc = {
      id: nid(x, 'D'),
      tipo,
      paciente: p.id,
      autor: x.ui.user,
      titulo: { receita: 'Receita (modelo)', atestado: 'Atestado de comparecimento', laudo: 'Laudo (modelo)', relatorio: 'Relatório de acompanhamento pós-alta' }[tipo],
      conteudo: docTxt(tipo, p.nome, me(x).nome, today(x)),
      status: 'rascunho' as const,
      hist: [{ em: now(x), por: x.ui.user, txt: 'Rascunho criado a partir do modelo' }],
      links: [],
      criadoEm: now(x),
    };
    x.documentos.push(doc);
    id = doc.id;
    log(x, 'Documento criado', `${doc.id} · ${DOCT[tipo]} · ${p.nome}`);
  });
  nav(`/documentos/${id}`);
}

export function ProntuarioPage() {
  const { id = '' } = useParams();
  const s = useS();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [pend, setPend] = useState('');
  const p = byId(s.pacientes, id);
  if (!p)
    return (
      <>
        <PageHeader title="Paciente não encontrado" crumbs={[['Prontuários', '/prontuarios'], [id]]} />
        <EmptyState title={`O paciente ${id} não existe.`} />
      </>
    );
  if (!seesPac(s, id))
    return (
      <>
        <PageHeader title="Sem acesso" crumbs={[['Prontuários', '/prontuarios'], [id]]} />
        <EmptyState title="Este paciente não está vinculado ao seu usuário." />
      </>
    );
  const ex = can(s, 'clinico', 'e');
  const u = me(s);
  const fT = sp.get('tipo') || '';
  const fE = sp.get('esp') || '';
  const setF = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n, { replace: true });
  };
  const tl = timeline(s, p).filter((x) => (!fT || x.tipo === fT) && (!fE || x.esp === fE));
  const links = s.links.filter((l) => l.paciente === p.id).sort((a, b) => (b.respondidoEm || b.criadoEm).localeCompare(a.respondidoEm || a.criadoEm));
  const evs = s.evolucoes
    .filter((e) => e.paciente === p.id && (e.status === 'finalizada' || e.autor === u.id))
    .sort((a, b) => (b.finalizadaEm || b.criadoEm).localeCompare(a.finalizadaEm || a.criadoEm));
  const nx = s.agenda.filter((a) => a.paciente === p.id && ATIVOS.includes(a.status)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));

  const tabs = [
    {
      value: 'tl',
      label: 'Linha do tempo',
      content: (
        <>
          <Toolbar summary={`${tl.length} registro(s)`}>
            <Field label="Tipo de registro" className="w-full sm:w-56">
              <Select value={fT} onChange={(e) => setF('tipo', e.target.value)}>
                <option value="">Todos os registros</option>
                {TL_TIPOS.map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Especialidade" className="w-full sm:w-56">
              <Select value={fE} onChange={(e) => setF('esp', e.target.value)}>
                <option value="">Todas as especialidades</option>
                {ESPS.map((e) => (
                  <option key={e} value={e}>
                    {ESP[e]}
                  </option>
                ))}
              </Select>
            </Field>
          </Toolbar>
          {tl.length ? (
            <Card>
              <ol className="relative ml-8 border-l-2 border-line py-5 pr-5">
                {tl.map((x, i) => (
                  <li key={i} className="relative mb-6 pl-6 last:mb-0">
                    <span className={cn('absolute top-1.5 -left-[9px] size-4 rounded-full border-2 border-white ring-2 ring-line', x.esp ? espDot[x.esp] : 'bg-muted')} aria-hidden="true" />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-[15px]">{x.titulo}</h3>
                      <time className="text-[13px] text-muted" dateTime={x.em}>
                        {fdt(x.em)}
                      </time>
                    </div>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                      {x.esp && <EspBadge esp={x.esp} />}
                      <span>{x.autor}</span>
                      <span aria-hidden="true">·</span>
                      <span>origem: {x.origem}</span>
                      <span aria-hidden="true">·</span>
                      <span>{x.estado}</span>
                    </p>
                    {x.det && (
                      <dl className="mt-2 space-y-1 rounded-lg bg-surface p-3 text-sm">
                        {x.det.map(([k, v]) => (
                          <div key={k}>
                            <dt className="inline font-bold">{k}: </dt>
                            <dd className="inline">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {x.detTexto && <p className="mt-2 rounded-lg bg-info-soft p-3 text-sm">{x.detTexto}</p>}
                  </li>
                ))}
              </ol>
            </Card>
          ) : (
            <EmptyState title="Nenhum registro com estes filtros." />
          )}
        </>
      ),
    },
    {
      value: 'pre',
      label: 'Anamnese e pré-consultas',
      content: (
        <div className="space-y-5">
          <Card>
            <CardHeader title="Anamnese incorporada" level={3} />
            <CardBody>
              <AnamneseList p={p} />
            </CardBody>
          </Card>
          {links
            .filter((l) => l.status === 'respondido')
            .map((l) => (
              <RespostaCard key={l.id} l={l} />
            ))}
          <Card>
            <CardHeader
              title="Links de pré-consulta"
              level={3}
              actions={
                (ex || can(s, 'pacientes', 'e')) && (
                  <Button size="sm" icon={<Link2 />} onClick={() => abrirNovoLink(p.id)}>
                    Gerar link
                  </Button>
                )
              }
            />
            {links.length ? <LinksTable links={links} caption={`Links de pré-consulta de ${p.nome}`} /> : <EmptyState title="Nenhum link gerado." className="m-5" />}
          </Card>
        </div>
      ),
    },
    {
      value: 'evo',
      label: 'Evoluções',
      count: evs.filter((e) => e.status === 'finalizada').length,
      content: (
        <div className="space-y-6">
          {u.esp && ex && (
            <Card>
              <CardHeader title={`Nova evolução avulsa · ${ESP[u.esp]}`} level={3} />
              <CardBody>
                <EvoEditor pid={p.id} agId={null} />
              </CardBody>
            </Card>
          )}
          {ESPS.map((es) => {
            const l = evs.filter((e) => e.esp === es && (e.ag || e.status === 'finalizada'));
            return (
              <section key={es} aria-labelledby={`evo-${es}`}>
                <h3 id={`evo-${es}`} className="mb-3 flex items-center gap-2 text-lg">
                  <span className={cn('size-2.5 rounded-full', espDot[es])} aria-hidden="true" />
                  {ESP[es]} <Badge>{l.length}</Badge>
                </h3>
                {l.length ? (
                  <div className="space-y-3">
                    {l.map((e) => (
                      <EvoView key={e.id} e={e} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted">Sem registros.</p>
                )}
              </section>
            );
          })}
        </div>
      ),
    },
    {
      value: 'plano',
      label: 'Plano e objetivos',
      content: (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Objetivo de acompanhamento"
              level={3}
              actions={
                ex && (
                  <Button size="sm" icon={<Pencil />} onClick={() => openModal('obj', { p: p.id, txt: p.objetivo.revisado || p.objetivo.informado })}>
                    Revisar objetivo
                  </Button>
                )
              }
            />
            <CardBody>
              <DescriptionList
                cols={1}
                items={[
                  ['Informado pela família/paciente', p.objetivo.informado || '—'],
                  [
                    'Revisado pela equipe',
                    p.objetivo.revisado ? (
                      <>
                        {p.objetivo.revisado}
                        <span className="block text-[13px] text-muted">
                          {usr(s, p.objetivo.por).nome} · {fdt(p.objetivo.em)}
                        </span>
                      </>
                    ) : (
                      <StatusBadge status="aguardandoRev" label="Aguardando revisão" />
                    ),
                  ],
                ]}
              />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Pendências" level={3} />
            <CardBody>
              {p.pendencias.length ? (
                <ul className="divide-y divide-line">
                  {p.pendencias.map((x, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 py-2">
                      <span>{x}</span>
                      {ex && (
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<Check />}
                          aria-label={`Concluir pendência: ${x}`}
                          onClick={() =>
                            act((d) => {
                              byId(d.pacientes, p.id)!.pendencias.splice(i, 1);
                            })
                          }
                        >
                          Concluir
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Sem pendências.</p>
              )}
              {ex && (
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!pend.trim()) return toast('Escreva a pendência.', 'warning');
                    act((d) => {
                      byId(d.pacientes, p.id)!.pendencias.push(pend.trim());
                    });
                    setPend('');
                  }}
                >
                  <label htmlFor="pend-new" className="sr-only">
                    Nova pendência
                  </label>
                  <Input id="pend-new" placeholder="Nova pendência" value={pend} onChange={(e) => setPend(e.target.value)} />
                  <Button type="submit" icon={<Plus />}>
                    Adicionar
                  </Button>
                </form>
              )}
            </CardBody>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader title="Próximos retornos" level={3} />
            <CardBody>
              {nx.length ? (
                <ul className="divide-y divide-line">
                  {nx.map((a) => (
                    <AgLine key={a.id} a={a} showDate />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Nenhum retorno agendado.</p>
              )}
            </CardBody>
          </Card>
        </div>
      ),
    },
    {
      value: 'anexos',
      label: 'Anexos',
      count: p.anexos.length,
      content: (
        <Card>
          <CardHeader
            title="Anexos fictícios"
            level={3}
            actions={
              ex && (
                <Button
                  size="sm"
                  icon={<Paperclip />}
                  onClick={() => {
                    act((d) => {
                      const P = byId(d.pacientes, p.id)!;
                      P.anexos.push({ nome: `Anexo fictício ${P.anexos.length + 1}.pdf`, em: now(d), por: me(d).nome });
                      log(d, 'Anexo adicionado', P.id);
                    });
                    toast('Anexo fictício adicionado.');
                  }}
                >
                  Adicionar anexo fictício
                </Button>
              )
            }
          />
          {p.anexos.length ? (
            <ul className="divide-y divide-line px-5">
              {p.anexos.map((x, i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="flex items-center gap-2">
                    <FileText className="size-4 text-muted" aria-hidden="true" />
                    {x.nome}
                  </span>
                  <span className="text-[13px] text-muted">
                    {fdt(x.em)} · {x.por}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nenhum anexo." className="m-5" />
          )}
        </Card>
      ),
    },
    {
      value: 'docs',
      label: 'Documentos',
      content: (
        <Card>
          <CardHeader
            title="Documentos"
            level={3}
            actions={
              ex &&
              u.esp && (
                <div className="flex flex-wrap gap-2">
                  {(Object.entries(DOCT) as Array<[DocTipo, string]>).map(([k, v]) => (
                    <Button key={k} size="sm" icon={<FilePlus2 />} onClick={() => novoDoc(p.id, k, nav)}>
                      {v}
                    </Button>
                  ))}
                </div>
              )
            }
          />
          <DocList docs={s.documentos.filter((d) => d.paciente === p.id)} caption={`Documentos de ${p.nome}`} showPac={false} />
        </Card>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={
          <>
            Prontuário · {p.nome} <span className="text-lg font-normal text-muted">{p.id}</span>
          </>
        }
        docTitle={`Prontuário de ${p.nome}`}
        crumbs={[['Prontuários', '/prontuarios'], [p.nome]]}
        meta={
          <>
            <span className="text-sm text-muted">{p.idade} anos</span>
            <Badge>{LINHA[p.linha]}</Badge>
          </>
        }
        actions={
          <LinkButton to={`/pacientes/${p.id}`} icon={<IdCard />}>
            Ficha cadastral
          </LinkButton>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside aria-label="Resumo pós-alta">
          <Card className="lg:sticky lg:top-24">
            <CardHeader title="Resumo pós-alta" level={2} />
            <CardBody className="space-y-4 text-[15px]">
              <p>{p.resumo || '—'}</p>
              <DescriptionList
                cols={1}
                items={[
                  ['Linha de cuidado', LINHA[p.linha]],
                  ['Alta', `${p.alta?.hospital || '—'} · ${fd(p.alta?.data)}${p.alta?.data ? ` (há ${diffDays(p.alta.data, today(s))} dias)` : ''}`],
                  ['Motivo', p.alta?.motivo || '—'],
                  ['Responsável', `${p.resp?.nome || '—'} (${p.resp?.vinculo || ''})`],
                  [
                    'Equipe',
                    <ul key="eq" className="space-y-1">
                      {p.equipe.map((x) => {
                        const pu = usr(s, x);
                        return (
                          <li key={x} className="flex items-center gap-2">
                            {pu.esp && <span className={cn('size-2 rounded-full', espDot[pu.esp])} aria-hidden="true" />}
                            {pu.nome}
                            {pu.esp && <span className="text-muted">· {ESP[pu.esp]}</span>}
                          </li>
                        );
                      })}
                    </ul>,
                  ],
                ]}
              />
            </CardBody>
          </Card>
        </aside>
        <div className="min-w-0">
          <UrlTabs label="Seções do prontuário" tabs={tabs} defaultValue="tl" />
        </div>
      </div>
    </>
  );
}

function ObjModal({ d, onClose }: ModalProps<{ p: string; txt: string }>) {
  const s = useS();
  const [txt, setTxt] = useState(d.txt || '');
  const [err, setErr] = useState<string | null>(null);
  const p = pac(s, d.p);
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title="Revisar objetivo de acompanhamento"
      description={`Informado pela família: ${p.objetivo.informado || '—'}`}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            onClick={() => {
              if (!txt.trim()) return setErr('Escreva o objetivo revisado.');
              act((x) => {
                const P = byId(x.pacientes, d.p)!;
                P.objetivo.revisado = txt.trim();
                P.objetivo.por = x.ui.user;
                P.objetivo.em = now(x);
                log(x, 'Objetivo revisado', P.id);
              });
              onClose();
              toast('Objetivo revisado.');
            }}
          >
            Salvar revisão
          </Button>
        </>
      }
    >
      <FormErrorSummary errors={err ? [{ field: 'obj-txt', message: err }] : []} />
      <Field label="Objetivo revisado pela equipe" id="obj-txt" required error={err}>
        <Textarea rows={4} value={txt} onChange={(e) => setTxt(e.target.value)} />
      </Field>
    </Modal>
  );
}
registerModal('obj', ObjModal);
