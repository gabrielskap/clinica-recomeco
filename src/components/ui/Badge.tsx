import type { ReactNode } from 'react';
import { ESP, STATUS, type Tone } from '@/data/constants';
import type { Esp } from '@/data/types';
import { cn } from './cn';

const tones: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-ink border-line',
  success: 'bg-success-soft text-success border-success/25',
  warning: 'bg-warning-soft text-warning border-warning/25',
  danger: 'bg-danger-soft text-danger border-danger/25',
  info: 'bg-info-soft text-info border-info/25',
  primary: 'bg-primary-soft text-primary border-primary/25',
};
const dots: Record<Tone, string> = {
  neutral: 'bg-muted',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  primary: 'bg-primary',
};

export function Badge({ tone = 'neutral', children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] leading-5 font-bold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {dot && <span className={cn('size-1.5 rounded-full', dots[tone])} aria-hidden="true" />}
      {children}
    </span>
  );
}

/** Situação de um registro: sempre texto + cor (nunca só cor). */
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const st = STATUS[status] ?? { label: status, tone: 'neutral' as Tone };
  return (
    <Badge tone={st.tone} dot>
      {label ?? st.label}
    </Badge>
  );
}

const espCls: Record<Esp, string> = {
  medicina: 'bg-medicina-soft text-medicina border-medicina/25',
  fisioterapia: 'bg-fisioterapia-soft text-fisioterapia border-fisioterapia/25',
  fonoaudiologia: 'bg-fonoaudiologia-soft text-fonoaudiologia border-fonoaudiologia/25',
};
export const espBar: Record<Esp, string> = {
  medicina: 'border-l-medicina',
  fisioterapia: 'border-l-fisioterapia',
  fonoaudiologia: 'border-l-fonoaudiologia',
};
export const espDot: Record<Esp, string> = {
  medicina: 'bg-medicina',
  fisioterapia: 'bg-fisioterapia',
  fonoaudiologia: 'bg-fonoaudiologia',
};

export function EspBadge({ esp }: { esp: Esp }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] leading-5 font-bold whitespace-nowrap', espCls[esp])}>
      <span className={cn('size-1.5 rounded-full', espDot[esp])} aria-hidden="true" />
      {ESP[esp]}
    </span>
  );
}
