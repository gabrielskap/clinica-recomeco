import type { ReactNode } from 'react';
import { Tabs as T } from 'radix-ui';
import { useSearchParams } from 'react-router';
import { cn } from './cn';

export interface TabDef {
  value: string;
  label: ReactNode;
  count?: number;
  content: ReactNode;
}

/**
 * Abas acessíveis (setas do teclado, roles tablist/tab/tabpanel). A aba ativa fica na URL
 * (`?aba=`), permitindo links diretos e o botão "voltar".
 */
export function UrlTabs({ tabs, param = 'aba', defaultValue, label, className }: { tabs: TabDef[]; param?: string; defaultValue?: string; label: string; className?: string }) {
  const [sp, setSp] = useSearchParams();
  const cur = sp.get(param);
  const value = tabs.some((t) => t.value === cur) ? cur! : (defaultValue ?? tabs[0]?.value);
  return (
    <T.Root
      value={value}
      onValueChange={(v) => {
        const n = new URLSearchParams(sp);
        n.set(param, v);
        setSp(n, { replace: true, preventScrollReset: true });
      }}
      className={className}
    >
      <TabList label={label} tabs={tabs} />
      {tabs.map((t) => (
        <T.Content key={t.value} value={t.value} className="mt-5 focus-visible:outline-offset-4">
          {t.content}
        </T.Content>
      ))}
    </T.Root>
  );
}

/** Abas com estado local (para uso dentro de modais). */
export function LocalTabs({ tabs, value, onChange, label }: { tabs: TabDef[]; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <T.Root value={value} onValueChange={onChange}>
      <TabList label={label} tabs={tabs} />
      {tabs.map((t) => (
        <T.Content key={t.value} value={t.value} className="mt-4">
          {t.content}
        </T.Content>
      ))}
    </T.Root>
  );
}

function TabList({ tabs, label }: { tabs: TabDef[]; label: string }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <T.List aria-label={label} className="flex min-w-max gap-1 border-b border-line">
        {tabs.map((t) => (
          <T.Trigger
            key={t.value}
            value={t.value}
            className={cn(
              '-mb-px inline-flex min-h-11 items-center gap-2 border-b-[3px] border-transparent px-3.5 text-[15px] font-bold whitespace-nowrap text-muted transition-colors',
              'hover:text-ink data-[state=active]:border-primary data-[state=active]:text-primary',
            )}
          >
            {t.label}
            {t.count != null && (
              <span className="rounded-full bg-surface-2 px-2 text-[12px] leading-5 text-muted tabular-nums" aria-label={`${t.count} itens`}>
                {t.count}
              </span>
            )}
          </T.Trigger>
        ))}
      </T.List>
    </div>
  );
}
