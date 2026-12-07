import { useSearchParams } from 'react-router';
import { Search, UserPlus, Users } from 'lucide-react';
import { useS } from '@/store';
import { ATIVOS, LINHA, ORIG } from '@/data/constants';
import type { Paciente } from '@/data/types';
import { can, isProf, vendaSt, visPacientes } from '@/domain/core';
import { fdw } from '@/domain/dates';
import { Button, Card, DataTable, EmptyState, Field, Input, LinkButton, Select, StatusBadge } from '@/components/ui';
import { PageHeader, Toolbar } from '@/components/layout/PageHeader';
import { abrirPac } from './pacModals';

export function PacientesPage() {
  const s = useS();
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') ?? '';
  const fl = sp.get('linha') ?? '';
  const setParam = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n, { replace: true });
  };
  const ql = q.toLowerCase();
  const ls = visPacientes(s).filter((p) => (!ql || (p.nome + ' ' + p.id + ' ' + (p.resp?.nome || '')).toLowerCase().includes(ql)) && (!fl || p.linha === fl));
  const proxima = (p: Paciente) =>
    s.agenda.filter((a) => a.paciente === p.id && ATIVOS.includes(a.status)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))[0];

  return (
    <>
      <PageHeader
        title="Pacientes"
        description={isProf(s) ? 'Mostrando apenas pacientes vinculados à sua equipe.' : 'Cadastros, responsáveis, pacotes e próximas sessões.'}
        actions={
          can(s, 'pacientes', 'e') && (
            <Button variant="primary" icon={<UserPlus />} onClick={() => abrirPac()}>
              Novo paciente
            </Button>
          )
        }
      />
      <Toolbar summary={`${ls.length} paciente(s)`}>
        <Field label="Buscar" className="w-full sm:w-80">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <Input type="search" placeholder="Nome, ID ou responsável" value={q} onChange={(e) => setParam('q', e.target.value)} className="pl-9" />
          </div>
        </Field>
        <Field label="Linha de cuidado" className="w-full sm:w-60">
          <Select value={fl} onChange={(e) => setParam('linha', e.target.value)}>
            <option value="">Todas as linhas</option>
            {Object.entries(LINHA).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
      </Toolbar>
      <Card>
        <DataTable
          caption="Lista de pacientes"
          rows={ls}
          rowKey={(p) => p.id}
          empty={
            <EmptyState icon={<Users />} title="Nenhum paciente encontrado." className="m-5">
              Ajuste a busca ou cadastre um novo paciente.
            </EmptyState>
          }
          columns={[
            { header: 'ID', cell: (p) => <span className="text-muted tabular-nums">{p.id}</span>, sort: (p) => p.id },
            {
              header: 'Paciente',
              cell: (p) => (
                <>
                  <b>{p.nome}</b>
                  {p.idade && <div className="text-[13px] text-muted">{p.idade} anos</div>}
                </>
              ),
              sort: (p) => p.nome,
            },
            { header: 'Linha', cell: (p) => LINHA[p.linha], sort: (p) => LINHA[p.linha] },
            { header: 'Origem', cell: (p) => ORIG[p.origem] },
            {
              header: 'Responsável',
              cell: (p) => (
                <>
                  {p.resp?.nome || '—'}
                  {p.resp && <div className="text-[13px] text-muted">{p.resp.vinculo}</div>}
                </>
              ),
            },
            {
              header: 'Pacote',
              cell: (p) => {
                const v = s.vendas.filter((x) => x.paciente === p.id).slice(-1)[0];
                return v ? <StatusBadge status={vendaSt(s, v)} /> : '—';
              },
            },
            {
              header: 'Próxima sessão',
              cell: (p) => {
                const nx = proxima(p);
                return nx ? `${fdw(nx.data)} ${nx.hora}` : '—';
              },
              sort: (p) => {
                const nx = proxima(p);
                return nx ? nx.data + nx.hora : 'z';
              },
            },
            {
              header: '',
              noLabel: true,
              cell: (p) => (
                <div className="flex flex-wrap gap-1.5">
                  <LinkButton size="sm" to={`/pacientes/${p.id}`} aria-label={`Ficha de ${p.nome}`}>
                    Ficha
                  </LinkButton>
                  {can(s, 'clinico') && (
                    <LinkButton size="sm" variant="ghost" to={`/prontuarios/${p.id}`} aria-label={`Prontuário de ${p.nome}`}>
                      Prontuário
                    </LinkButton>
                  )}
                </div>
              ),
            },
          ]}
        />
      </Card>
    </>
  );
}
