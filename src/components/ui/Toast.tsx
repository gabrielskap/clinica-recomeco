import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { create } from 'zustand';
import { cn } from './cn';

type ToastTone = 'success' | 'info' | 'warning';
interface ToastItem {
  id: number;
  msg: string;
  tone: ToastTone;
}
const useToasts = create<{ items: ToastItem[] }>(() => ({ items: [] }));
let seq = 0;

/** Mostra um aviso curto. Anunciado por leitores de tela via região aria-live. */
export function toast(msg: string, tone: ToastTone = 'success') {
  const id = ++seq;
  useToasts.setState((s) => ({ items: [...s.items.slice(-2), { id, msg, tone }] }));
}
const dismiss = (id: number) => useToasts.setState((s) => ({ items: s.items.filter((t) => t.id !== id) }));

const icon = { success: CheckCircle2, info: Info, warning: TriangleAlert };
const iconCls = { success: 'text-success', info: 'text-info', warning: 'text-warning' };

function ToastView({ t }: { t: ToastItem }) {
  const [paused, setPaused] = useState(false);
  const left = useRef(7000);
  const started = useRef(Date.now());
  useEffect(() => {
    if (paused) return;
    started.current = Date.now();
    const h = setTimeout(() => dismiss(t.id), left.current);
    return () => {
      clearTimeout(h);
      left.current -= Date.now() - started.current;
    };
  }, [paused, t.id]);
  const Icon = icon[t.tone];
  return (
    <div
      className="pointer-events-auto flex w-full items-start gap-3 rounded-xl border border-line bg-white px-4 py-3 text-[15px] shadow-[var(--shadow-pop)] animate-pop-in"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon className={cn('mt-0.5 size-5 shrink-0', iconCls[t.tone])} aria-hidden="true" />
      <p className="min-w-0 flex-1 font-bold text-ink">{t.msg}</p>
      <button
        type="button"
        onClick={() => dismiss(t.id)}
        className="-mr-1 grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
        aria-label="Fechar aviso"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function Toaster() {
  const items = useToasts((s) => s.items);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-3 bottom-4 z-[70] mx-auto flex max-w-md flex-col gap-2 sm:right-4 sm:left-auto sm:mx-0 sm:w-[420px]"
    >
      {items.map((t) => (
        <ToastView key={t.id} t={t} />
      ))}
    </div>
  );
}
