import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from './cn';

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  num?: boolean;
  /** valor para ordenação; quando presente, o cabeçalho vira botão ordenável */
  sort?: (row: T) => string | number;
  /** oculta o rótulo da célula no modo empilhado (ex.: coluna de ações) */
  noLabel?: boolean;
}

/**
 * Tabela de dados com <caption>, th scope e aria-sort. No celular as linhas viram
 * cartões com o rótulo de cada célula. A área rolável recebe foco pelo teclado.
 */
export function DataTable<T>({
  caption,
  captionVisible,
  columns,
  rows,
  rowKey,
  empty,
  className,
}: {
  caption: string;
  captionVisible?: boolean;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
  className?: string;
}) {
  const [sort, setSort] = useState<{ i: number; dir: 1 | -1 } | null>(null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const fn = columns[sort.i]?.sort;
    if (!fn) return rows;
    return [...rows].sort((a, b) => {
      const x = fn(a);
      const y = fn(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [rows, sort, columns]);

  if (!rows.length && empty) return <>{empty}</>;
  return (
    <div className={cn('overflow-x-auto', className)} role="region" aria-label={caption} tabIndex={0}>
      <table className="data-table stack">
        <caption className={captionVisible ? 'px-1 pb-2 text-sm font-bold text-muted' : 'sr-only'}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((c, i) => {
              const active = sort?.i === i;
              return (
                <th
                  key={c.header || i}
                  scope="col"
                  className={cn(c.num && 'num', c.className)}
                  aria-sort={c.sort ? (active ? (sort!.dir === 1 ? 'ascending' : 'descending') : 'none') : undefined}
                >
                  {c.sort ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded hover:text-ink"
                      onClick={() => setSort(active ? { i, dir: sort!.dir === 1 ? -1 : 1 } : { i, dir: 1 })}
                    >
                      {c.header}
                      {active ? (
                        sort!.dir === 1 ? <ArrowUp className="size-3.5" aria-hidden="true" /> : <ArrowDown className="size-3.5" aria-hidden="true" />
                      ) : (
                        <ArrowUpDown className="size-3.5 opacity-50" aria-hidden="true" />
                      )}
                    </button>
                  ) : c.header ? (
                    c.header
                  ) : (
                    <span className="sr-only">Ações</span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={rowKey(r)}>
              {columns.map((c, i) => (
                <td key={c.header || i} data-label={c.noLabel ? '' : c.header} className={cn(c.num && 'num', c.className)}>
                  {c.cell(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
