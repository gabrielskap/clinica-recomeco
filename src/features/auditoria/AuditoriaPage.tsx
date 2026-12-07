import { useSearchParams } from 'react-router';
import { History } from 'lucide-react';
import { useS } from '@/store';
import { usr } from '@/domain/core';
import { fdt } from '@/domain/dates';
import { Card, DataTable, EmptyState, Field, Input, Select } from '@/components/ui';
import { PageHeader, Toolbar } from '@/components/layout/PageHeader';

const TIPOS = ['Pré-consulta', 'Evolução', 'Documento', 'Baixa financeira', 'Repasse', 'Agendamento', 'Lead', 'Pacote', 'Permissão', 'Login'];

export function AuditoriaPage() {
  const s = useS();
  const [sp, setSp] = useSearchParams();
  const tipo = (sp.get('tipo') || '').toLowerCase();
  const q = (sp.get('q') || '').toLowerCase();
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n, { replace: true });
  };
  const ls = s.audit.filter((x) => {
    const t = (x.acao + ' ' + x.det + ' ' + usr(s, x.por).nome).toLowerCase();
    return (!tipo || t.includes(tipo)) && (!q || t.includes(q));
  });
  return (
    <>
      <PageHeader title="Histórico de ações" description="Revisões de pré-consulta, evoluções finalizadas, liberação de documentos, baixas financeiras e demais ações relevantes." />
      <Toolbar summary={`${ls.length} registro(s)`}>
        <Field label="Tipo de ação" className="w-full sm:w-64">
          <Select value={tipo} onChange={(e) => set('tipo', e.target.value)}>
            <option value="">Todas as ações</option>
            {TIPOS.map((o) => (
              <option key={o} value={o.toLowerCase()}>
                {o}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Buscar" className="w-full sm:w-72">
          <Input type="search" placeholder="Usuário, paciente, ID…" value={sp.get('q') || ''} onChange={(e) => set('q', e.target.value)} />
        </Field>
      </Toolbar>
      <Card>
        <DataTable
          caption="Histórico de ações"
          rows={ls}
          rowKey={(x) => String(x.id)}
          empty={<EmptyState icon={<History />} title="Nenhuma ação encontrada." className="m-5" />}
          columns={[
            { header: 'Data e hora', cell: (x) => <span className="whitespace-nowrap tabular-nums">{fdt(x.em)}</span>, sort: (x) => x.em },
            { header: 'Usuário', cell: (x) => usr(s, x.por).nome, sort: (x) => usr(s, x.por).nome },
            { header: 'Ação', cell: (x) => <b>{x.acao}</b> },
            { header: 'Detalhe', cell: (x) => x.det },
          ]}
        />
      </Card>
    </>
  );
}
