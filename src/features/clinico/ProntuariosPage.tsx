import { Link } from 'react-router';
import { ChevronRight, Stethoscope } from 'lucide-react';
import { useS } from '@/store';
import { LINHA } from '@/data/constants';
import { initials, visPacientes } from '@/domain/core';
import { fd } from '@/domain/dates';
import { Avatar, Badge, EmptyState, StatusBadge } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';

export function ProntuariosPage() {
  const s = useS();
  const ls = visPacientes(s);
  return (
    <>
      <PageHeader title="Prontuários" description="Prontuário multiprofissional único: medicina, fisioterapia e fonoaudiologia registram no mesmo histórico." />
      {ls.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ls.map((p) => {
            const pend = s.links.filter((l) => l.paciente === p.id && l.status === 'respondido' && l.revisao?.status === 'aguardando').length;
            const ev = s.evolucoes.filter((e) => e.paciente === p.id && e.status === 'finalizada').length;
            return (
              <li key={p.id}>
                <Link
                  to={`/prontuarios/${p.id}`}
                  className="group flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-white p-5 text-ink no-underline shadow-[var(--shadow-card)] transition-colors hover:border-primary/40 hover:text-ink"
                >
                  <div className="flex items-start gap-3">
                    <Avatar name={p.nome} initials={initials(p.nome)} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold group-hover:text-primary">
                        {p.nome} <span className="font-normal text-muted">{p.id}</span>
                      </p>
                      <p className="text-sm text-muted">
                        {LINHA[p.linha]} · alta {fd(p.alta?.data)}
                      </p>
                    </div>
                    <ChevronRight className="size-5 text-muted group-hover:text-primary" aria-hidden="true" />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge>{ev} evolução(ões)</Badge>
                    {pend > 0 && <StatusBadge status="aguardandoRev" label="Pré-consulta a revisar" />}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={<Stethoscope />} title="Nenhum paciente vinculado." />
      )}
    </>
  );
}
