import { useS } from '@/store';
import type { Cobranca } from '@/data/types';
import { byId, can, cobSt, pac } from '@/domain/core';
import { brl, fd, fdt } from '@/domain/dates';
import { Button, DataTable, StatusBadge } from '@/components/ui';
import { cancelarCobranca, pagar } from '../financeiro/finActions';

export function CobTable({ rows, caption }: { rows: Cobranca[]; caption: string }) {
  const s = useS();
  const ex = can(s, 'financeiro', 'e');
  return (
    <DataTable
      caption={caption}
      rows={rows}
      rowKey={(c) => c.id}
      columns={[
        {
          header: 'Cobrança',
          cell: (c) => (
            <>
              <b>{c.id}</b>
              <div className="text-[13px] text-muted">Asaas · Simulado · {c.nn}</div>
            </>
          ),
        },
        {
          header: 'Paciente / pacote',
          cell: (c) => (
            <>
              {pac(s, c.paciente).nome}
              <div className="text-[13px] text-muted">
                {c.venda} · {byId(s.vendas, c.venda)?.nome ?? ''}
              </div>
            </>
          ),
          sort: (c) => pac(s, c.paciente).nome,
        },
        { header: 'Vencimento', cell: (c) => fd(c.venc), sort: (c) => c.venc },
        { header: 'Valor', num: true, cell: (c) => brl(c.valor), sort: (c) => c.valor },
        {
          header: 'Situação',
          cell: (c) => (
            <>
              <StatusBadge status={cobSt(s, c)} />
              {c.pagoEm && <div className="mt-1 text-[13px] text-muted">pago {fdt(c.pagoEm)}</div>}
            </>
          ),
        },
        {
          header: 'Histórico',
          cell: (c) => (
            <ul className="space-y-0.5 text-[13px] text-muted">
              {c.hist.map((h, i) => (
                <li key={i}>
                  {fdt(h.em)} · {h.txt}
                </li>
              ))}
            </ul>
          ),
        },
        {
          header: '',
          noLabel: true,
          cell: (c) => {
            const st = cobSt(s, c);
            if (!ex) return null;
            return (
              <div className="flex flex-wrap gap-1.5">
                {(st === 'pendente' || st === 'vencido') && (
                  <>
                    <Button size="sm" variant="primary" onClick={() => pagar(c.id)}>
                      Simular pagamento
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => cancelarCobranca(c.id)}>
                      Cancelar
                    </Button>
                  </>
                )}
                {st === 'pago' && (
                  <Button size="sm" variant="ghost" onClick={() => pagar(c.id)} title="Demonstra o bloqueio de baixa dupla">
                    Pagar de novo (teste)
                  </Button>
                )}
              </div>
            );
          },
        },
      ]}
    />
  );
}
