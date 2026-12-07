import type { ReactNode } from 'react';
import { DropdownMenu } from 'radix-ui';
import { ArrowRightLeft } from 'lucide-react';
import { Badge } from './Badge';
import { Button } from './Button';

/**
 * Quadro em colunas. Mover um cartão é feito pelo menu "Mover para…",
 * que funciona com teclado e leitor de tela (sem depender de arrastar).
 */
export function Kanban<T>({
  label,
  columns,
  items,
  colOf,
  keyOf,
  titleOf,
  render,
  targets,
  onMove,
}: {
  label: string;
  columns: Array<[string, string]>;
  items: T[];
  colOf: (x: T) => string;
  keyOf: (x: T) => string;
  titleOf: (x: T) => string;
  render: (x: T) => ReactNode;
  targets?: (x: T) => string[];
  onMove?: (x: T, to: string) => void;
}) {
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-2" role="region" aria-label={label} tabIndex={0}>
      <div className="grid min-w-max auto-cols-[minmax(230px,1fr)] grid-flow-col gap-3">
        {columns.map(([k, l]) => {
          const ls = items.filter((x) => colOf(x) === k);
          return (
            <section key={k} aria-labelledby={`kb-${label}-${k}`} className="flex min-h-48 flex-col rounded-[var(--radius-card)] bg-surface p-3">
              <h3 id={`kb-${label}-${k}`} className="mb-3 flex items-center justify-between gap-2 px-1 text-sm">
                {l} <Badge>{ls.length}</Badge>
              </h3>
              <ul className="space-y-2">
                {ls.map((x) => {
                  const tg = targets?.(x) ?? [];
                  return (
                    <li key={keyOf(x)} className="rounded-lg border border-line bg-white p-3 shadow-[var(--shadow-card)]">
                      {render(x)}
                      {onMove && tg.length > 0 && (
                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <Button size="sm" variant="ghost" className="mt-2 -ml-2" icon={<ArrowRightLeft />} aria-label={`Mover para… ${titleOf(x)}`}>
                              Mover para…
                            </Button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content align="start" sideOffset={4} className="z-50 min-w-48 animate-pop-in rounded-xl border border-line bg-white p-1.5 shadow-[var(--shadow-pop)]">
                              {tg.map((t) => (
                                <DropdownMenu.Item
                                  key={t}
                                  onSelect={() => onMove(x, t)}
                                  className="cursor-pointer rounded-lg px-3 py-2 text-sm outline-none select-none data-[highlighted]:bg-primary-soft data-[highlighted]:text-primary"
                                >
                                  {columns.find((c) => c[0] === t)?.[1]}
                                </DropdownMenu.Item>
                              ))}
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu.Root>
                      )}
                    </li>
                  );
                })}
              </ul>
              {!ls.length && <p className="px-1 text-[13px] text-muted">Vazio</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
