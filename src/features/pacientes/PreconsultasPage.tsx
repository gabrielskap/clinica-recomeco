import { useSearchParams } from 'react-router';
import { ClipboardList } from 'lucide-react';
import { useS } from '@/store';
import { linkSt, seesPac } from '@/domain/core';
import { Card, EmptyState, Field, Select } from '@/components/ui';
import { PageHeader, Toolbar } from '@/components/layout/PageHeader';
import { LinksTable } from '../shared/LinksTable';

const FILTROS: Array<[string, string]> = [
  ['pendentes', 'Pendentes (resposta ou revisão)'],
  ['ativo', 'Aguardando resposta'],
  ['revisao', 'Aguardando revisão'],
  ['respondido', 'Respondidos'],
  ['expirado', 'Expirados'],
  ['revogado', 'Revogados'],
  ['todos', 'Todos'],
];

export function PreconsultasPage() {
  const s = useS();
  const [sp, setSp] = useSearchParams();
  const f = sp.get('pre') || 'pendentes';
  const ls = s.links
    .filter((l) => seesPac(s, l.paciente))
    .filter((l) => {
      const st = linkSt(s, l);
      if (f === 'pendentes') return st === 'ativo' || (l.status === 'respondido' && l.revisao?.status === 'aguardando');
      if (f === 'todos') return true;
      if (f === 'revisao') return l.status === 'respondido' && l.revisao?.status === 'aguardando';
      return st === f;
    });
  return (
    <>
      <PageHeader title="Pré-consultas por link" crumbs={[['Painel', '/painel'], ['Pré-consultas']]} description="Questionários enviados às famílias antes da consulta, com validade e versão do modelo." />
      <Toolbar summary={`${ls.length} registro(s)`}>
        <Field label="Situação" className="w-full sm:w-80">
          <Select value={f} onChange={(e) => setSp({ pre: e.target.value }, { replace: true })} options={FILTROS} />
        </Field>
      </Toolbar>
      <Card>{ls.length ? <LinksTable links={ls} showPac caption="Pré-consultas" /> : <EmptyState icon={<ClipboardList />} title="Nenhuma pré-consulta neste filtro." className="m-5" />}</Card>
    </>
  );
}
