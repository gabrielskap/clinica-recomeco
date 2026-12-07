import { useSearchParams } from 'react-router';
import { Banknote, Clock, HandCoins, Receipt, TriangleAlert, Wallet } from 'lucide-react';
import { useS, act } from '@/store';
import { ESP, ETAPA, VST } from '@/data/constants';
import type { Repasse } from '@/data/types';
import { byId, can, cobSt, log, pac, srv, today, usr, vendaSt } from '@/domain/core';
import { addDays, brl, fd, fdt } from '@/domain/dates';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Checkbox, ChoiceGroup, DataTable, EmptyState, Field, Input, Select, StatCard, StatusBadge, UrlTabs, toast } from '@/components/ui';
import { PageHeader, Toolbar } from '@/components/layout/PageHeader';
import { CobTable } from '../shared/CobTable';
import { conferirRepasse, emitirCobranca, quitarConferidos, quitarRepasse } from './finActions';

export function FinanceiroPage() {
  const s = useS();
  const [sp, setSp] = useSearchParams();
  const get = (k: string) => sp.get(k) ?? '';
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n, { replace: true });
  };
  const per = get('per');
  const fp = get('pac');
  const inPer = (dt?: string | null) => {
    if (!per || !dt) return true;
    if (per === 'mes') return dt.slice(0, 7) === today(s).slice(0, 7);
    if (per === '30') return dt.slice(0, 10) >= addDays(today(s), -30);
    return true;
  };
  const cobs = s.cobrancas.filter((c) => inPer(c.criadoEm) && (!fp || c.paciente === fp));
  const reps = s.repasses.filter((r) => inPer(r.criadoEm) && (!fp || r.paciente === fp));
  const sum = <T extends { valor: number }>(a: T[], f: (x: T) => boolean) => a.filter(f).reduce((t, x) => t + x.valor, 0);
  const rec = sum(cobs, (c) => c.status === 'pago');
  const aRec = sum(cobs, (c) => cobSt(s, c) === 'pendente');
  const venc = sum(cobs, (c) => cobSt(s, c) === 'vencido');
  const rpA = sum(reps, (r) => r.status === 'apagar');
  const rpP = sum(reps, (r) => r.status === 'pago');
  const ex = can(s, 'financeiro', 'e');

  const filtros = (
    <>
      <Toolbar>
        <Field label="Período" className="w-full sm:w-52">
          <Select value={per} onChange={(e) => set('per', e.target.value)}>
            <option value="">Todo o período</option>
            <option value="mes">Este mês</option>
            <option value="30">Últimos 30 dias</option>
          </Select>
        </Field>
        <Field label="Paciente" className="w-full sm:w-64">
          <Select value={fp} onChange={(e) => set('pac', e.target.value)}>
            <option value="">Todos os pacientes</option>
            {s.pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} · {p.nome}
              </option>
            ))}
          </Select>
        </Field>
      </Toolbar>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Recebido" value={brl(rec)} icon={<Banknote />} tone="success" />
        <StatCard label="A receber" value={brl(aRec)} icon={<Clock />} tone="info" />
        <StatCard label="Vencido" value={brl(venc)} icon={<TriangleAlert />} tone="danger" />
        <StatCard label="Repasses a pagar" value={brl(rpA)} icon={<HandCoins />} tone="warning" />
        <StatCard label="Saldo bruto demonstrativo" value={brl(rec - rpP)} hint={`recebido − repasses pagos (${brl(rpP)})`} icon={<Wallet />} />
      </div>
    </>
  );

  // --- Contas a receber
  const fc = get('cob');
  const lsC = cobs.filter((c) => {
    const st = cobSt(s, c);
    return !fc || (fc === 'aberto' ? st === 'pendente' || st === 'vencido' : st === fc);
  });
  const semCob = s.vendas.filter((v) => (v.status === 'aguardando' || v.status === 'ativo') && !s.cobrancas.some((c) => c.venda === v.id && c.status !== 'cancelado'));
  const tabRec = (
    <>
      {filtros}
      <Toolbar summary={`${lsC.length} cobrança(s) · ${brl(lsC.reduce((t, c) => t + c.valor, 0))}`}>
        <Field label="Situação da cobrança" className="w-full sm:w-72">
          <Select value={fc} onChange={(e) => set('cob', e.target.value)}>
            <option value="">Todas as situações</option>
            <option value="aberto">Em aberto (pendente ou vencida)</option>
            <option value="pendente">Pendente</option>
            <option value="pago">Pago</option>
            <option value="vencido">Vencido</option>
            <option value="cancelado">Cancelado</option>
          </Select>
        </Field>
      </Toolbar>
      <Card>{lsC.length ? <CobTable rows={lsC} caption="Contas a receber" /> : <EmptyState icon={<Receipt />} title="Nenhuma cobrança neste filtro." className="m-5" />}</Card>
      {semCob.length > 0 && ex && (
        <Card className="mt-5">
          <CardHeader title="Vendas sem cobrança em aberto" level={3} />
          <ul className="divide-y divide-line px-5">
            {semCob.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  {v.id} · {pac(s, v.paciente).nome} · {brl(v.valor)}
                </span>
                <Button size="sm" onClick={() => emitirCobranca(v.id)}>
                  Emitir boleto (Asaas · Simulado)
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );

  // --- Repasses
  const fr = sp.has('rep') ? get('rep') : '';
  const fpr = get('repProf');
  const lsR = reps.filter((r) => (!fr || r.status === fr) && (!fpr || r.prof === fpr));
  const tabRep = (
    <>
      {filtros}
      <Toolbar summary={`${lsR.length} repasse(s) · ${brl(lsR.reduce((t, r) => t + r.valor, 0))}`}>
        <Field label="Situação do repasse" className="w-full sm:w-48">
          <Select value={fr} onChange={(e) => set('rep', e.target.value)}>
            <option value="">Todos</option>
            <option value="apagar">A pagar</option>
            <option value="pago">Pago</option>
          </Select>
        </Field>
        <Field label="Parceira" className="w-full sm:w-56">
          <Select value={fpr} onChange={(e) => set('repProf', e.target.value)}>
            <option value="">Todas as parceiras</option>
            {s.usuarios
              .filter((u) => u.repasse > 0)
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
          </Select>
        </Field>
        {ex && (
          <Button onClick={quitarConferidos} className="mb-0">
            Quitar todos os conferidos
          </Button>
        )}
      </Toolbar>
      <Card>
        <DataTable<Repasse>
          caption="Repasses às parceiras"
          rows={lsR}
          rowKey={(r) => r.id}
          empty={<EmptyState title="Nenhum repasse neste filtro." className="m-5" />}
          columns={[
            { header: 'Repasse', cell: (r) => <b>{r.id}</b> },
            { header: 'Parceira', cell: (r) => usr(s, r.prof).nome, sort: (r) => usr(s, r.prof).nome },
            { header: 'Paciente', cell: (r) => pac(s, r.paciente).nome },
            {
              header: 'Sessão concluída',
              cell: (r) => {
                const a = byId(s.agenda, r.ag);
                return (
                  <>
                    {r.ag}
                    {a && <div className="text-[13px] text-muted">{fd(a.data)} · {srv(s, a.servico).nome}</div>}
                  </>
                );
              },
            },
            { header: 'Valor', num: true, cell: (r) => brl(r.valor), sort: (r) => r.valor },
            {
              header: 'Conferido',
              cell: (r) => (
                <Checkbox
                  label={r.conferido ? 'Sim' : 'Não'}
                  aria-label={`Conferido: repasse ${r.id}`}
                  checked={r.conferido}
                  disabled={r.status === 'pago' || !ex}
                  onChange={(e) => conferirRepasse(r.id, e.target.checked)}
                />
              ),
            },
            {
              header: 'Situação',
              cell: (r) => (
                <>
                  <StatusBadge status={r.status} />
                  {r.pagoEm && <div className="mt-1 text-[13px] text-muted">{fdt(r.pagoEm)}</div>}
                </>
              ),
            },
            {
              header: '',
              noLabel: true,
              cell: (r) =>
                r.status === 'apagar' && ex ? (
                  <Button size="sm" variant="primary" onClick={() => quitarRepasse(r.id)}>
                    Quitar (simulado)
                  </Button>
                ) : null,
            },
          ]}
        />
      </Card>
      <p className="mt-3 text-[13px] text-muted">Um registro de repasse por sessão concluída. Valor unitário configurável por parceira em Regras da demonstração.</p>
    </>
  );

  // --- Resumo
  const parc = s.usuarios.filter((u) => u.repasse > 0);
  const pk = s.vendas.filter((v) => !fp || v.paciente === fp);
  const max = Math.max(1, ...pk.map((v) => v.valor));
  const tabRes = (
    <>
      {filtros}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Repasses por parceira" level={3} />
          <div className="overflow-x-auto" role="region" aria-label="Repasses por parceira" tabIndex={0}>
            <table className="data-table">
              <caption className="sr-only">Repasses por parceira</caption>
              <thead>
                <tr>
                  <th scope="col">Parceira</th>
                  <th scope="col" className="num">
                    Sessões
                  </th>
                  <th scope="col" className="num">
                    A pagar
                  </th>
                  <th scope="col" className="num">
                    Pago
                  </th>
                </tr>
              </thead>
              <tbody>
                {parc.map((u) => {
                  const r = reps.filter((x) => x.prof === u.id);
                  return (
                    <tr key={u.id}>
                      <th scope="row" className="!bg-transparent !text-[15px] !font-normal !text-ink">
                        {u.nome}
                      </th>
                      <td className="num">{r.length}</td>
                      <td className="num">{brl(sum(r, (x) => x.status === 'apagar'))}</td>
                      <td className="num">{brl(sum(r, (x) => x.status === 'pago'))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <CardHeader title="Receita contratada por pacote" level={3} />
          <CardBody>
            <ul className="space-y-4">
              {pk.map((v) => {
                const pago = s.cobrancas.some((c) => c.venda === v.id && c.status === 'pago');
                return (
                  <li key={v.id}>
                    <div className="mb-1 flex justify-between gap-2 text-sm">
                      <span>
                        {v.id} · {pac(s, v.paciente).nome} <span className="text-muted">({pago ? 'pago' : 'não pago'})</span>
                      </span>
                      <b className="tabular-nums">{brl(v.valor)}</b>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                      <div className={pago ? 'h-full bg-success' : 'h-full bg-warning/70'} style={{ width: (v.valor / max) * 100 + '%' }} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 flex gap-4 text-[13px] text-muted" aria-hidden="true">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-success" /> Pago
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-warning/70" /> Não pago
              </span>
            </p>
          </CardBody>
        </Card>
      </div>
      <p className="mt-3 text-[13px] text-muted">Despesas, taxas e regras comerciais especiais ficam fora dos cálculos deste exemplo.</p>
    </>
  );

  // --- Convênios
  const lsL = s.leads.filter((l) => l.origem === 'convenio');
  const vsConv = s.vendas.filter((v) => /Horizonte/.test(v.pagador));
  const tabConv = (
    <Card>
      <CardHeader title="Convênio fictício “Plano Horizonte” · proposta exploratória" description="Registrado como origem de captação e pagador em proposta. Nenhum faturamento ao convênio é calculado." />
      <CardBody className="space-y-5">
        <dl className="divide-y divide-line rounded-lg border border-line">
          {['Contratação com a operadora', 'Tabela de valores e pacotes cobertos', 'Autorização prévia', 'Faturamento (lotes/guias)', 'Glosas e recursos', 'Prazo de recebimento'].map((r) => (
            <div key={r} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <dt>{r}</dt>
              <dd>
                <StatusBadge status="pendente" label="Pendente de definição" />
              </dd>
            </div>
          ))}
        </dl>
        <div>
          <h3 className="mb-2 text-base">Registros com origem ou pagador convênio</h3>
          <ul className="space-y-1.5 text-[15px]">
            {lsL.map((l) => (
              <li key={l.id}>
                Lead {l.id} · {l.nome} · {ETAPA[l.etapa]}
                {l.paciente ? ' → ' + l.paciente : ''}
              </li>
            ))}
            {vsConv.map((v) => (
              <li key={v.id}>
                Venda {v.id} · {pac(s, v.paciente).nome} · {VST[vendaSt(s, v)]} · pagador {v.pagador}
              </li>
            ))}
          </ul>
        </div>
      </CardBody>
    </Card>
  );

  // --- Regras
  const exCfg = can(s, 'financeiro', 'e') || can(s, 'admin', 'e');
  const tabCfg = (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader title="Ativação da venda" level={3} />
        <CardBody className="space-y-5">
          <ChoiceGroup
            legend="Quando o pacote é ativado"
            name="ativ"
            type="radio"
            options={[
              ['pagamento', 'Quando o pagamento for baixado (padrão)'],
              ['adesao', 'Na adesão'],
            ]}
            value={s.config.ativacao}
            onChange={(v) => {
              if (!exCfg) return;
              act((x) => {
                x.config.ativacao = v as 'pagamento' | 'adesao';
                log(x, 'Regra de ativação alterada', v === 'pagamento' ? 'Ativa no pagamento' : 'Ativa na adesão');
              });
              toast('Regra de ativação atualizada.');
            }}
          />
          <Field label="Vencimento do boleto (dias após a adesão)" hint="Mínimo de 1 dia.">
            <Input
              type="number"
              min={1}
              className="max-w-36"
              disabled={!exCfg}
              defaultValue={s.config.vencDias}
              onBlur={(e) => {
                const n = Number(e.target.value);
                if (n >= 1) act((x) => void (x.config.vencDias = n));
                else {
                  toast('Informe ao menos 1 dia.', 'warning');
                  e.target.value = String(s.config.vencDias);
                }
              }}
            />
          </Field>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Repasse por sessão concluída" level={3} description="Novos valores valem para sessões concluídas a partir da alteração." />
        <CardBody className="space-y-3">
          {s.usuarios
            .filter((u) => u.esp && u.vinculo !== 'Equipe própria')
            .map((u) => (
              <Field key={u.id} label={`${u.nome} · ${ESP[u.esp!]} (R$)`}>
                <Input
                  type="number"
                  min={0}
                  className="max-w-36"
                  disabled={!exCfg}
                  defaultValue={u.repasse}
                  onBlur={(e) => {
                    const n = Number(e.target.value);
                    if (!(n >= 0)) return toast('Valor inválido.', 'warning');
                    if (n === u.repasse) return;
                    act((x) => {
                      const U = byId(x.usuarios, u.id)!;
                      U.repasse = n;
                      log(x, 'Valor de repasse alterado', `${U.nome} · ${brl(n)}`);
                    });
                    toast('Valor de repasse atualizado.');
                  }}
                />
              </Field>
            ))}
        </CardBody>
      </Card>
    </div>
  );

  return (
    <>
      <PageHeader title="Financeiro" description="Asaas · Simulado — boletos e baixas fictícias, sem cobrança real." meta={<Badge tone="warning">Sem cobrança real</Badge>} />
      <UrlTabs
        label="Seções do financeiro"
        tabs={[
          { value: 'rec', label: 'Contas a receber', content: tabRec },
          { value: 'rep', label: 'Repasses', content: tabRep },
          { value: 'res', label: 'Resumo', content: tabRes },
          { value: 'conv', label: 'Convênios · exploratório', content: tabConv },
          { value: 'cfg', label: 'Regras da demonstração', content: tabCfg },
        ]}
      />
      {!ex && (
        <Alert tone="info" className="mt-5">
          Seu perfil pode visualizar, mas não alterar dados financeiros.
        </Alert>
      )}
    </>
  );
}
