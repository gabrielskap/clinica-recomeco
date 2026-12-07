import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Building2, Plus, Search } from 'lucide-react';
import { useS, act } from '@/store';
import { ESP, LINHA } from '@/data/constants';
import type { Linha } from '@/data/types';
import { byId, linkSt, log, nid, now, today } from '@/domain/core';
import { brl, fd } from '@/domain/dates';
import { Alert, Badge, Button, Card, CardBody, CardHeader, DataTable, Field, Input, Kanban, Select, StatCard, UrlTabs, toast } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { openModal, registerModal, type ModalProps } from '../modals';
import { SimpleFormModal } from '../shared/SimpleFormModal';

const CRM_COLS: Array<[string, string]> = [
  ['lead', 'Lead'],
  ['demonstracao', 'Demonstração'],
  ['proposta', 'Proposta'],
  ['assinante', 'Assinante'],
];

export function SaasPage() {
  const s = useS();
  const nav = useNavigate();
  const sa = s.saas;
  const [tk, setTk] = useState('');
  const [iso, setIso] = useState<{ cl: string; ok: boolean; msg: string } | null>(null);
  const c = byId(sa.clinicas, sa.clinica) ?? sa.clinicas[0];
  const own = !!c.propria;
  const pacs = own ? s.pacientes.map((p) => ({ id: p.id, nome: p.nome, linha: p.linha })) : c.pacientes || [];
  const pront = own ? s.evolucoes.filter((e) => e.status === 'finalizada').map((e) => ({ pac: e.paciente, txt: `Evolução ${e.id} · ${ESP[e.esp]}` })) : c.prontuarios || [];
  const links = own ? s.links.map((l) => ({ token: l.token, pac: l.paciente, status: linkSt(s, l) })) : c.links || [];
  const users = own ? s.usuarios.filter((u) => !['familiar', 'saas'].includes(u.perfil)).map((u) => ({ nome: u.nome, papel: byId(s.perfis, u.perfil)?.nome || '' })) : c.usuarios || [];
  const consultas = own ? s.agenda.filter((a) => a.data.slice(0, 7) === today(s).slice(0, 7) && a.status === 'concluido').length : c.indic?.consultas || 0;

  const verificar = (e: FormEvent) => {
    e.preventDefault();
    const t = tk.trim();
    if (!t) return toast('Cole um token.', 'warning');
    const found = own ? s.links.some((l) => l.token === t) || s.documentos.some((d) => d.links.some((x) => x.token === t)) : (c.links || []).some((l) => l.token === t);
    const other = sa.clinicas.filter((x) => x.id !== c.id).some((x) => (x.propria ? s.links.some((l) => l.token === t) : (x.links || []).some((l) => l.token === t)));
    setIso({ cl: c.id, ok: found, msg: found ? `Token encontrado em ${c.nome}.` : `Token não encontrado em ${c.nome}.${other ? ' Ele pertence a outra clínica e não é acessível aqui (isolamento confirmado).' : ''}` });
  };

  return (
    <>
      <PageHeader
        title="Visão futura · SaaS"
        description="Possibilidade discutida, em modo demonstrativo independente. Os dados de cada clínica ficam isolados."
        actions={
          <Button
            icon={<ArrowLeft />}
            onClick={() => {
              act((x) => void (x.ui.user = 'U05'));
              nav('/painel');
            }}
          >
            Voltar ao modo clínica
          </Button>
        }
      />
      <UrlTabs
        label="Seções da visão SaaS"
        tabs={[
          {
            value: 'central',
            label: 'Painel central · assinaturas',
            content: (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted">Informações administrativas de assinatura. O painel central não acessa prontuários.</p>
                  <Button variant="primary" icon={<Plus />} onClick={() => openModal('clin', { cor: '#0f766e', plano: 'Essencial', valor: '390' })}>
                    Cadastrar clínica
                  </Button>
                </div>
                <Card>
                  <DataTable
                    caption="Clínicas assinantes"
                    rows={sa.clinicas}
                    rowKey={(x) => x.id}
                    columns={[
                      {
                        header: 'Clínica',
                        cell: (x) => (
                          <span className="flex items-center gap-2">
                            <span className="size-3 shrink-0 rounded" style={{ background: x.cor }} aria-hidden="true" />
                            <span>
                              <b>{x.nome}</b>
                              <span className="block text-[13px] text-muted">{x.id}</span>
                            </span>
                          </span>
                        ),
                      },
                      { header: 'Plano', cell: (x) => x.plano },
                      { header: 'Mensalidade', num: true, cell: (x) => (x.valor ? brl(x.valor) : '—') },
                      { header: 'Assinatura', cell: (x) => <Badge tone="success">{x.assinatura}</Badge> },
                      { header: 'Usuários', num: true, cell: (x) => (x.propria ? s.usuarios.filter((u) => !['familiar', 'saas'].includes(u.perfil)).length : (x.usuarios || []).length) },
                      {
                        header: 'Cobranças (simuladas)',
                        cell: (x) => (
                          <ul className="text-[13px] text-muted">
                            {(x.cobrancas || []).map((y, i) => (
                              <li key={i}>
                                {fd(y.em)} · {brl(y.valor)} · {y.status}
                              </li>
                            ))}
                            {!x.cobrancas?.length && <li>—</li>}
                          </ul>
                        ),
                      },
                      {
                        header: '',
                        noLabel: true,
                        cell: (x) =>
                          x.valor > 0 &&
                          x.cobrancas.some((y) => y.status === 'pendente') && (
                            <Button
                              size="sm"
                              onClick={() => {
                                act((st) => {
                                  const C = byId(st.saas.clinicas, x.id)!;
                                  const y = C.cobrancas.find((z) => z.status === 'pendente')!;
                                  y.status = 'pago';
                                  log(st, 'Assinatura SaaS paga (simulado)', `${C.nome} · ${brl(y.valor)}`);
                                });
                                toast('Mensalidade baixada (simulado).');
                              }}
                            >
                              Simular pagamento
                            </Button>
                          ),
                      },
                    ]}
                  />
                </Card>
              </>
            ),
          },
          {
            value: 'clinica',
            label: 'Ambiente da clínica',
            content: (
              <div className="space-y-5">
                <Field label="Clínica ativa" className="w-full sm:w-80">
                  <Select
                    value={c.id}
                    onChange={(e) => {
                      act((x) => void (x.saas.clinica = e.target.value));
                      setIso(null);
                    }}
                    options={sa.clinicas.map((x) => [x.id, x.nome])}
                  />
                </Field>
                <Card className="overflow-hidden">
                  <div className="h-1.5" style={{ background: c.cor }} aria-hidden="true" />
                  <CardBody>
                    <h2 className="flex items-center gap-2 text-xl">
                      <Building2 className="size-5" style={{ color: c.cor }} aria-hidden="true" />
                      {c.nome}
                    </h2>
                    <p className="text-sm text-muted">Identidade, usuários, listas e indicadores próprios · {c.id}</p>
                    <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      <StatCard label="Pacientes" value={pacs.length} />
                      <StatCard label="Usuários" value={users.length} />
                      <StatCard label="Links ativos" value={links.filter((l) => l.status === 'ativo').length} />
                      <StatCard label="Consultas (mês)" value={consultas} />
                    </div>
                  </CardBody>
                </Card>
                <div className="grid gap-5 lg:grid-cols-3">
                  {[
                    { t: 'Pacientes', items: pacs.map((p) => [`${p.id} · ${p.nome}`, LINHA[p.linha as Linha] || '']) },
                    { t: 'Prontuários', items: pront.map((p) => [`${p.pac} · ${p.txt}`, '']) },
                    { t: 'Usuários', items: users.map((u) => [u.nome, u.papel]) },
                  ].map((b) => (
                    <Card key={b.t}>
                      <CardHeader title={b.t} level={3} />
                      {b.items.length ? (
                        <ul className="divide-y divide-line px-5 text-[15px]">
                          {b.items.map(([a, z], i) => (
                            <li key={i} className="flex flex-wrap justify-between gap-2 py-2.5">
                              <span>{a}</span>
                              {z && <span className="text-[13px] text-muted">{z}</span>}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="px-5 py-4 text-sm text-muted">Nenhum registro.</p>
                      )}
                    </Card>
                  ))}
                </div>
                <Card>
                  <CardHeader title="Teste de isolamento de links" level={3} description="Procura um token apenas na clínica ativa. Ex.: pc-celina-7f3a (Recomeço) ou vp-pc-a1b2 (Vida Plena)." />
                  <CardBody>
                    <form onSubmit={verificar} className="flex flex-wrap items-end gap-3">
                      <Field label="Token" className="w-full sm:w-80">
                        <Input value={tk} onChange={(e) => setTk(e.target.value)} placeholder="Cole um token" />
                      </Field>
                      <Button type="submit" icon={<Search />}>
                        Verificar nesta clínica
                      </Button>
                    </form>
                    {iso && iso.cl === c.id && (
                      <Alert live tone={iso.ok ? 'success' : 'warning'} className="mt-4">
                        {iso.msg}
                      </Alert>
                    )}
                  </CardBody>
                </Card>
              </div>
            ),
          },
          {
            value: 'crm',
            label: 'CRM B2B',
            content: (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted">Funil de venda para outras clínicas — separado do CRM de pacientes.</p>
                  <Button variant="primary" icon={<Plus />} onClick={() => openModal('b2b', { valor: '390' })}>
                    Novo lead B2B
                  </Button>
                </div>
                <Kanban
                  label="Funil B2B"
                  columns={CRM_COLS}
                  items={sa.crm}
                  colOf={(x) => x.etapa}
                  keyOf={(x) => x.id}
                  titleOf={(x) => x.nome}
                  targets={(x) => CRM_COLS.map((c2) => c2[0]).filter((k) => k !== x.etapa)}
                  onMove={(x, to) => act((st) => void (byId(st.saas.crm, x.id)!.etapa = to))}
                  render={(x) => (
                    <>
                      <p className="font-bold">{x.nome}</p>
                      <p className="text-[13px] text-muted">
                        {x.contato} · {brl(x.valor)}/mês
                      </p>
                    </>
                  )}
                />
              </>
            ),
          },
        ]}
      />
    </>
  );
}

function ClinModal({ d, onClose }: ModalProps<Record<string, string>>) {
  return (
    <SimpleFormModal
      title="Cadastrar clínica"
      initial={{ nome: '', admin: '', ...d }}
      onClose={onClose}
      submitLabel="Cadastrar"
      fields={[
        { name: 'nome', label: 'Nome da clínica', required: true },
        { name: 'cor', label: 'Cor da identidade', type: 'color', half: true },
        { name: 'plano', label: 'Plano', type: 'select', half: true, options: [['Essencial', 'Essencial'], ['Profissional', 'Profissional']] },
        { name: 'valor', label: 'Mensalidade (R$)', type: 'number', half: true },
        { name: 'admin', label: 'Nome da gestora', required: true, half: true },
      ]}
      onSubmit={(x) => {
        act((st) => {
          const v = Number(x.valor) || 0;
          st.saas.clinicas.push({
            id: nid(st, 'CL'),
            nome: x.nome.trim(),
            cor: x.cor || '#0f766e',
            plano: x.plano,
            valor: v,
            assinatura: 'Ativa · simulada',
            cobrancas: [{ em: now(st), valor: v, status: 'pendente' }],
            usuarios: [{ nome: x.admin.trim(), papel: 'Gestora' }],
            pacientes: [],
            prontuarios: [],
            links: [],
            indic: { consultas: 0, pacotes: 0 },
          });
          log(st, 'Clínica cadastrada (SaaS)', x.nome);
        });
        onClose();
        toast('Clínica cadastrada.');
      }}
    />
  );
}

function B2bModal({ d, onClose }: ModalProps<Record<string, string>>) {
  return (
    <SimpleFormModal
      title="Novo lead B2B"
      initial={{ nome: '', contato: '', ...d }}
      onClose={onClose}
      fields={[
        { name: 'nome', label: 'Clínica', required: true },
        { name: 'contato', label: 'Contato', hint: 'Use example.invalid.', half: true },
        { name: 'valor', label: 'Valor estimado (R$/mês)', type: 'number', half: true },
      ]}
      onSubmit={(x) => {
        act((st) => void st.saas.crm.push({ id: nid(st, 'B'), nome: x.nome.trim(), contato: x.contato || '', etapa: 'lead', valor: Number(x.valor) || 0 }));
        onClose();
        toast('Lead B2B criado.');
      }}
    />
  );
}

registerModal('clin', ClinModal);
registerModal('b2b', B2bModal);
