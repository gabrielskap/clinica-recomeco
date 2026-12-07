import { useEffect, useRef, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cn } from './cn';

type AlertTone = 'info' | 'success' | 'warning' | 'danger';
const alertCls: Record<AlertTone, string> = {
  info: 'bg-info-soft text-info border-info/25',
  success: 'bg-success-soft text-success border-success/25',
  warning: 'bg-warning-soft text-warning border-warning/30',
  danger: 'bg-danger-soft text-danger border-danger/25',
};
const alertIcon: Record<AlertTone, ReactNode> = {
  info: <Info aria-hidden="true" />,
  success: <CheckCircle2 aria-hidden="true" />,
  warning: <TriangleAlert aria-hidden="true" />,
  danger: <AlertCircle aria-hidden="true" />,
};

/** Aviso dentro da página. Use `live` para anunciar quando aparecer. */
export function Alert({
  tone = 'info',
  title,
  children,
  className,
  live,
  action,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  live?: boolean;
  action?: ReactNode;
}) {
  return (
    <div
      role={live ? (tone === 'danger' ? 'alert' : 'status') : undefined}
      className={cn('flex gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-[15px] [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0', alertCls[tone], className)}
    >
      {alertIcon[tone]}
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={cn(!!title && 'mt-0.5', 'text-ink [&_a]:font-bold')}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}

/**
 * Resumo de erros de formulário (WCAG 3.3.1): recebe o foco quando aparece e
 * cada item leva ao campo com problema.
 */
export function FormErrorSummary({ errors }: { errors: Array<{ field?: string; message: string }> }) {
  const ref = useRef<HTMLDivElement>(null);
  const key = errors.map((e) => e.message).join('|');
  useEffect(() => {
    if (errors.length) ref.current?.focus();
  }, [key, errors.length]);
  if (!errors.length) return null;
  return (
    <div ref={ref} tabIndex={-1} role="alert" className="mb-4 rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft px-4 py-3 text-danger">
      <p className="flex items-center gap-2 font-bold">
        <AlertCircle className="size-5" aria-hidden="true" />
        {errors.length === 1 ? 'Corrija 1 campo para continuar:' : `Corrija ${errors.length} campos para continuar:`}
      </p>
      <ul className="mt-1.5 list-disc pl-9 text-[15px]">
        {errors.map((e, i) => (
          <li key={i}>
            {e.field ? (
              <a
                href={`#${e.field}`}
                className="text-danger underline"
                onClick={(ev) => {
                  ev.preventDefault();
                  const el = document.getElementById(e.field!);
                  el?.focus();
                  el?.scrollIntoView({ block: 'center' });
                }}
              >
                {e.message}
              </a>
            ) : (
              e.message
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EmptyState({ icon, title, children, action, className }: { icon?: ReactNode; title: ReactNode; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line-strong/40 px-6 py-10 text-center', className)}>
      {icon && <div className="mb-3 grid size-12 place-items-center rounded-full bg-surface-2 text-muted [&_svg]:size-6" aria-hidden="true">{icon}</div>}
      <p className="font-bold text-ink">{title}</p>
      {children && <div className="mt-1 max-w-md text-[15px] text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Progress({ value, max = 100, label, className }: { value: number; max?: number; label: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${pct}%`}
      className={cn('h-2.5 overflow-hidden rounded-full bg-surface-2', className)}
    >
      <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: pct + '%' }} />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-surface-2', className)} aria-hidden="true" />;
}

export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}

export function Avatar({ name, initials, size = 'md', className }: { name: string; initials: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-primary-soft font-bold text-primary',
        size === 'sm' && 'size-8 text-xs',
        size === 'md' && 'size-10 text-sm',
        size === 'lg' && 'size-12 text-base',
        className,
      )}
      aria-hidden="true"
      title={name}
    >
      {initials}
    </span>
  );
}

/** Linha do tempo vertical. */
export function Timeline({ items }: { items: Array<{ key: string; when: ReactNode; title: ReactNode; body?: ReactNode; marker?: ReactNode; dotClass?: string }> }) {
  return (
    <ol className="relative ml-3 border-l-2 border-line">
      {items.map((it) => (
        <li key={it.key} className="relative mb-6 pl-6 last:mb-0">
          <span className={cn('absolute top-1.5 -left-[9px] size-4 rounded-full border-2 border-white ring-2 ring-line', it.dotClass ?? 'bg-primary')} aria-hidden="true" />
          <div className="text-[13px] text-muted">{it.when}</div>
          <div className="font-bold">{it.title}</div>
          {it.body && <div className="mt-1 text-[15px]">{it.body}</div>}
        </li>
      ))}
    </ol>
  );
}

/** Barra horizontal com valor visível. */
export function MeterBar({ value, max, label, colorClass = 'bg-primary' }: { value: number; max: number; label: string; colorClass?: string }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between gap-2 text-sm">
        <span>{label}</span>
        <span className="font-bold tabular-nums">
          {value}/{max}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className={cn('h-full rounded-full', colorClass)} style={{ width: pct + '%' }} />
      </div>
    </div>
  );
}
