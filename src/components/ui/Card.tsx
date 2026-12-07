import type { HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { cn } from './cn';

export function Card({ className, children, as: As = 'section', ...rest }: HTMLAttributes<HTMLElement> & { as?: 'section' | 'div' | 'article' | 'aside' }) {
  return (
    <As className={cn('rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)]', className)} {...rest}>
      {children}
    </As>
  );
}

export function CardHeader({
  title,
  description,
  actions,
  level = 2,
  density = 'regular',
  className,
  id,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  level?: 2 | 3;
  density?: 'regular' | 'compact';
  className?: string;
  id?: string;
}) {
  const H = level === 2 ? 'h2' : 'h3';
  return (
    <div
      className={cn(
        'flex flex-wrap justify-between border-b border-line',
        density === 'compact' ? 'min-h-16 items-center gap-2 px-4 py-3 sm:px-5' : 'items-start gap-3 px-5 py-4',
        className,
      )}
    >
      <div className="min-w-0">
        <H id={id} className={level === 2 ? 'text-lg' : 'text-base'}>
          {title}
        </H>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}

/** Indicador numérico. Quando tem `to`, o cartão inteiro vira um link. */
export function StatCard({
  label,
  value,
  hint,
  to,
  icon,
  tone = 'primary',
  density = 'regular',
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  to?: string;
  icon?: ReactNode;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
  density?: 'regular' | 'compact';
}) {
  const compact = density === 'compact';
  const toneCls = {
    primary: 'bg-primary-soft text-primary',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
    info: 'bg-info-soft text-info',
  }[tone];
  const labelNode = <span className={cn('text-sm font-bold text-muted', compact && 'block leading-4')}>{label}</span>;
  const iconNode = icon && (
    <span
      className={cn('grid shrink-0 place-items-center rounded-lg', compact ? 'size-7 sm:size-8 [&_svg]:size-4' : 'size-9 [&_svg]:size-5', toneCls)}
      aria-hidden="true"
    >
      {icon}
    </span>
  );
  const valueNode = (
    <div className={cn('leading-tight font-bold tracking-tight text-ink tabular-nums', compact ? 'min-w-0 text-[26px] wrap-anywhere' : 'mt-2 text-[28px]')}>
      {value}
    </div>
  );
  const inner = (
    <>
      {compact ? (
        <>
          {labelNode}
          <div className="mt-1.5 flex items-center justify-between gap-2">
            {valueNode}
            {iconNode}
          </div>
        </>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            {labelNode}
            {iconNode}
          </div>
          {valueNode}
        </>
      )}
      {hint && (
        <div className="mt-1 flex items-center gap-1 text-[13px] text-muted">
          <span>{hint}</span>
          {to && <ChevronRight className={cn('ml-auto size-4 text-primary', compact && 'shrink-0')} aria-hidden="true" />}
        </div>
      )}
    </>
  );
  const cls = cn(
    'block rounded-[var(--radius-card)] border border-line bg-white text-ink no-underline shadow-[var(--shadow-card)]',
    compact ? 'min-w-0 flex-[1_1_9.75rem] px-3.5 py-3 sm:px-4' : 'p-5',
  );
  if (to)
    return (
      <Link to={to} className={cn(cls, 'transition-colors hover:border-primary/40 hover:bg-primary-soft/30 hover:text-ink')}>
        {inner}
      </Link>
    );
  return <div className={cls}>{inner}</div>;
}

/** Lista de pares rótulo/valor. */
export function DescriptionList({ items, cols = 2 }: { items: Array<[ReactNode, ReactNode]>; cols?: 1 | 2 | 3 }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-4', cols === 2 && 'sm:grid-cols-2', cols === 3 && 'sm:grid-cols-2 lg:grid-cols-3')}>
      {items.map(([k, v], i) => (
        <div key={i} className="min-w-0">
          <dt className="text-[13px] font-bold text-muted">{k}</dt>
          <dd className="mt-0.5 break-words whitespace-pre-wrap">{v || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
