export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="9" fill="#1D4ED8" />
      <path d="M7 17h4l2.5-6 4 11 2.5-5h5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="sr-only min-[400px]:hidden">Clínica Recomeço</span>
      <span className="hidden leading-tight min-[400px]:block">
        <span className="block text-[16px] font-bold whitespace-nowrap text-ink">Clínica Recomeço</span>
        {!compact && <span className="block text-[12px] font-bold tracking-wide text-muted uppercase">Pós-Alta</span>}
      </span>
    </span>
  );
}
