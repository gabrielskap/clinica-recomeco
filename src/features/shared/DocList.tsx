import { FileText } from 'lucide-react';
import { useS } from '@/store';
import { DOCT } from '@/data/constants';
import type { Documento } from '@/data/types';
import { pac, usr } from '@/domain/core';
import { fdt } from '@/domain/dates';
import { DataTable, EmptyState, LinkButton, StatusBadge } from '@/components/ui';

export function DocList({ docs, caption, showPac = true }: { docs: Documento[]; caption: string; showPac?: boolean }) {
  const s = useS();
  return (
    <DataTable
      caption={caption}
      rows={docs}
      rowKey={(d) => d.id}
      empty={<EmptyState icon={<FileText />} title="Nenhum documento." />}
      columns={[
        {
          header: 'Documento',
          cell: (d) => (
            <>
              <b>{DOCT[d.tipo]}</b> · {d.titulo}
              <div className="text-[13px] text-muted">
                {d.id} · {fdt(d.criadoEm)}
              </div>
            </>
          ),
          sort: (d) => d.criadoEm,
        },
        ...(showPac ? [{ header: 'Paciente', cell: (d: Documento) => pac(s, d.paciente).nome, sort: (d: Documento) => pac(s, d.paciente).nome }] : []),
        { header: 'Autor(a)', cell: (d) => usr(s, d.autor).nome },
        { header: 'Situação', cell: (d) => <StatusBadge status={d.status} /> },
        {
          header: 'Links',
          cell: (d) =>
            d.links.length ? (
              <div className="flex flex-wrap gap-1">
                {d.links.map((l) => (
                  <StatusBadge key={l.token} status={l.status} />
                ))}
              </div>
            ) : (
              '—'
            ),
        },
        {
          header: '',
          noLabel: true,
          cell: (d) => (
            <LinkButton size="sm" to={`/documentos/${d.id}`} aria-label={`Abrir ${DOCT[d.tipo]} ${d.id}`}>
              Abrir
            </LinkButton>
          ),
        },
      ]}
    />
  );
}
