import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Package, Pencil, Plus } from 'lucide-react';
import { useS, act } from '@/store';
import { ESP, ESPS, LINHA, VST } from '@/data/constants';
import type { Catalogo, ItemCatalogo, Linha } from '@/data/types';
import { byId, can, log, nid, pac, saldo, seesPac, vendaSt } from '@/domain/core';
import { brl, fd } from '@/domain/dates';
import { valorVenda } from '@/domain/vendas';
import { Badge, Button, Card, CardBody, Checkbox, DataTable, EmptyState, Field, FormErrorSummary, Input, LinkButton, Modal, Select, StatusBadge, UrlTabs, toast } from '@/components/ui';
import { PageHeader, Toolbar } from '@/components/layout/PageHeader';
import { openModal, registerModal, type ModalProps } from '../modals';
import { need } from '../shared/actions';

export function PacotesPage() {
  const s = useS();
  const [sp, setSp] = useSearchParams();
  const ex = can(s, 'pacotes', 'e');
  const f = sp.get('venda') || '';
  const vs = s.vendas.filter((v) => seesPac(s, v.paciente) && (!f || vendaSt(s, v) === f));
  return (
    <>
      <PageHeader title="Pacotes e catálogo" description="Pacotes vendidos com saldo por especialidade e o catálogo usado em novas vendas." />
      <UrlTabs
        label="Seções de pacotes"
        tabs={[
          {
            value: 'vendas',
            label: 'Pacotes vendidos',
            count: s.vendas.length,
            content: (
              <>
                <Toolbar summary={`${vs.length} venda(s) · total contratado ${brl(vs.reduce((t, v) => t + v.valor, 0))}`}>
                  <Field label="Situação" className="w-full sm:w-64">
                    <Select
                      value={f}
                      onChange={(e) => {
                        const n = new URLSearchParams(sp);
                        if (e.target.value) n.set('venda', e.target.value);
                        else n.delete('venda');
                        setSp(n, { replace: true });
                      }}
                    >
                      <option value="">Todas as situações</option>
                      {Object.entries(VST).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </Toolbar>
                <Card>
                  <DataTable
                    caption="Pacotes vendidos"
                    rows={vs}
                    rowKey={(v) => v.id}
                    empty={<EmptyState icon={<Package />} title="Nenhuma venda nesta situação." className="m-5" />}
                    columns={[
                      { header: 'Venda', cell: (v) => <b>{v.id}</b>, sort: (v) => v.id },
                      { header: 'Paciente', cell: (v) => pac(s, v.paciente).nome, sort: (v) => pac(s, v.paciente).nome },
                      { header: 'Pacote', cell: (v) => v.nome },
                      { header: 'Valor', num: true, cell: (v) => brl(v.valor), sort: (v) => v.valor },
                      { header: 'Situação', cell: (v) => <StatusBadge status={vendaSt(s, v)} /> },
                      { header: 'Vigência', cell: (v) => (v.inicio ? `${fd(v.inicio)} a ${fd(v.fim)}` : '—') },
                      {
                        header: 'Disponíveis',
                        cell: (v) => {
                          const sl = saldo(s, v.id);
                          return (
                            <span className="text-[13px] tabular-nums">
                              {ESPS.map((e) => `${ESP[e].slice(0, 4)}. ${sl[e].disp}/${sl[e].c}`).join(' · ')}
                            </span>
                          );
                        },
                      },
                      {
                        header: '',
                        noLabel: true,
                        cell: (v) => (
                          <LinkButton size="sm" to={`/pacientes/${v.paciente}?aba=pacotes`} aria-label={`Abrir pacote ${v.id}`}>
                            Abrir
                          </LinkButton>
                        ),
                      },
                    ]}
                  />
                </Card>
              </>
            ),
          },
          {
            value: 'catalogo',
            label: 'Catálogo',
            count: s.catalogo.length,
            content: (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted">Edições no catálogo valem para novas vendas; vendas existentes mantêm composição e valor contratados.</p>
                  {ex && (
                    <Button variant="primary" icon={<Plus />} onClick={() => abrirCat()}>
                      Novo pacote
                    </Button>
                  )}
                </div>
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {s.catalogo.map((k) => (
                    <li key={k.id}>
                      <Card as="article" className="flex h-full flex-col" aria-labelledby={`cat-${k.id}`}>
                        <CardBody className="flex flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <h3 id={`cat-${k.id}`} className="text-base">
                              {k.nome}
                            </h3>
                            <StatusBadge status={k.ativo ? 'ativo' : 'inativo'} />
                          </div>
                          <p className="text-sm text-muted">
                            {LINHA[k.linha]} · vigência {k.vigencia} dias
                          </p>
                          <p className="my-3 text-[28px] font-bold tracking-tight tabular-nums">{brl(k.preco)}</p>
                          <ul className="space-y-1.5 text-[15px]">
                            {k.itens.map((i) => (
                              <li key={i.esp} className="flex flex-wrap items-center gap-2">
                                {i.qtd} × {ESP[i.esp]}
                                {i.opcional && <Badge>opcional +{brl(i.precoOpc)}</Badge>}
                              </li>
                            ))}
                          </ul>
                          <div className="mt-auto pt-4 text-[13px] text-muted">
                            {k.itens.some((i) => i.opcional) && (
                              <p>
                                Com opcionais:{' '}
                                {brl(
                                  valorVenda(
                                    k,
                                    k.itens.filter((i) => i.opcional).map((i) => i.esp),
                                  ),
                                )}
                              </p>
                            )}
                            <p>{s.vendas.filter((v) => v.catalogo === k.id).length} venda(s) com composição preservada</p>
                          </div>
                          {ex && (
                            <Button size="sm" className="mt-3 self-start" icon={<Pencil />} onClick={() => abrirCat(k.id)} aria-label={`Editar ${k.nome}`}>
                              Editar
                            </Button>
                          )}
                        </CardBody>
                      </Card>
                    </li>
                  ))}
                </ul>
              </>
            ),
          },
        ]}
      />
    </>
  );
}

function abrirCat(id?: string) {
  if (!need('pacotes')) return;
  openModal('cat', { id });
}

type Row = { qtd: string; opcional: boolean; precoOpc: string };
function CatModal({ d, onClose }: ModalProps<{ id?: string }>) {
  const s = useS();
  const k = d.id ? byId(s.catalogo, d.id) : undefined;
  const [f, setF] = useState({ nome: k?.nome ?? '', linha: (k?.linha ?? 'fratura') as Linha, preco: String(k?.preco ?? ''), vigencia: String(k?.vigencia ?? 30), ativo: k?.ativo ?? true });
  const [rows, setRows] = useState<Record<string, Row>>(
    Object.fromEntries(
      ESPS.map((e) => {
        const i = k?.itens.find((x) => x.esp === e);
        return [e, { qtd: String(i?.qtd ?? 0), opcional: !!i?.opcional, precoOpc: String(i?.precoOpc ?? 0) }];
      }),
    ),
  );
  const [errs, setErrs] = useState<Array<{ field?: string; message: string }>>([]);
  const fe = (x: string) => errs.find((e) => e.field === x)?.message ?? null;
  const salvar = () => {
    const e: Array<{ field?: string; message: string }> = [];
    if (!f.nome.trim()) e.push({ field: 'cat-nome', message: 'Informe o nome do pacote.' });
    if (!(Number(f.preco) > 0)) e.push({ field: 'cat-preco', message: 'Preço base deve ser maior que zero.' });
    if (!(Number(f.vigencia) >= 1)) e.push({ field: 'cat-vig', message: 'Vigência deve ter ao menos 1 dia.' });
    const itens: ItemCatalogo[] = ESPS.filter((x) => Number(rows[x].qtd) > 0).map((x) => ({
      esp: x,
      qtd: Number(rows[x].qtd),
      opcional: rows[x].opcional,
      precoOpc: rows[x].opcional ? Number(rows[x].precoOpc) || 0 : 0,
    }));
    if (!itens.length) e.push({ message: 'Inclua ao menos uma especialidade com sessões.' });
    if (itens.some((i) => i.opcional && !(i.precoOpc > 0))) e.push({ message: 'Sessões opcionais precisam de preço maior que zero.' });
    if (e.length) return setErrs(e);
    act((x) => {
      let K = d.id ? byId(x.catalogo, d.id) : undefined;
      if (!K) {
        K = { id: nid(x, 'K') } as Catalogo;
        x.catalogo.push(K);
      }
      Object.assign(K, { nome: f.nome.trim(), linha: f.linha, preco: Number(f.preco), vigencia: Number(f.vigencia), ativo: f.ativo, itens });
      log(x, d.id ? 'Catálogo editado' : 'Pacote criado no catálogo', `${K.id} · ${K.nome} · ${brl(K.preco)}`);
    });
    onClose();
    toast('Catálogo salvo. Vendas existentes não foram alteradas.');
  };
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title={d.id ? `Editar ${d.id}` : 'Novo pacote'}
      description="Vendas existentes mantêm composição e valor contratados."
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={salvar}>
            Salvar
          </Button>
        </>
      }
    >
      <FormErrorSummary errors={errs} />
      <div className="space-y-4">
        <Field label="Nome" id="cat-nome" required error={fe('cat-nome')}>
          <Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Linha de cuidado">
            <Select value={f.linha} onChange={(e) => setF({ ...f, linha: e.target.value as Linha })} options={Object.entries(LINHA)} />
          </Field>
          <Field label="Preço base (R$)" id="cat-preco" required error={fe('cat-preco')}>
            <Input type="number" min={0} value={f.preco} onChange={(e) => setF({ ...f, preco: e.target.value })} />
          </Field>
          <Field label="Vigência (dias)" id="cat-vig" required error={fe('cat-vig')}>
            <Input type="number" min={1} value={f.vigencia} onChange={(e) => setF({ ...f, vigencia: e.target.value })} />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-base font-bold">Sessões por especialidade</legend>
          <div className="space-y-3">
            {ESPS.map((e) => (
              <div key={e} className="grid items-end gap-3 rounded-lg border border-line p-3 sm:grid-cols-[1fr_120px_auto_160px]">
                <p className="font-bold sm:pb-3">{ESP[e]}</p>
                <Field label="Quantidade">
                  <Input type="number" min={0} value={rows[e].qtd} onChange={(ev) => setRows({ ...rows, [e]: { ...rows[e], qtd: ev.target.value } })} />
                </Field>
                <Checkbox className="sm:pb-3" label="Opcional" checked={rows[e].opcional} onChange={(ev) => setRows({ ...rows, [e]: { ...rows[e], opcional: ev.target.checked } })} />
                <Field label="Preço do opcional (R$)">
                  <Input type="number" min={0} disabled={!rows[e].opcional} value={rows[e].precoOpc} onChange={(ev) => setRows({ ...rows, [e]: { ...rows[e], precoOpc: ev.target.value } })} />
                </Field>
              </div>
            ))}
          </div>
        </fieldset>
        <Checkbox label="Disponível para venda" checked={f.ativo} onChange={(e) => setF({ ...f, ativo: e.target.checked })} />
      </div>
    </Modal>
  );
}
registerModal('cat', CatModal);
