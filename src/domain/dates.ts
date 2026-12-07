import { DOW, TZ } from '@/data/constants';

/** Data e hora atuais no fuso de São Paulo. */
export function spParts(d: Date = new Date()): { date: string; time: string } {
  const p: Record<string, string> = {};
  new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .formatToParts(d)
    .forEach((x) => (p[x.type] = x.value));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === '24' ? '00' : p.hour}:${p.minute}` };
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export function dow(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
/** 2026-12-07 → 07/12/2026 */
export function fd(iso?: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}
/** 2026-12-07T10:00 → 07/12/2026 10:00 */
export function fdt(s?: string | null): string {
  if (!s) return '—';
  return fd(s) + (s.length > 10 ? ' ' + s.slice(11, 16) : '');
}
/** 2026-12-07 → seg, 07/12 */
export function fdw(iso: string): string {
  return DOW[dow(iso)] + ', ' + fd(iso).slice(0, 5);
}
/** Data por extenso para leitores de tela: "segunda-feira, 7 de dezembro". */
export function fdLong(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  return t.charAt(0).toUpperCase() + t.slice(1);
}
export function hm2m(h: string): number {
  const [a, b] = h.split(':').map(Number);
  return a * 60 + b;
}
export function m2hm(m: number): string {
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
export function diffDays(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
}
export const brl = (n: number | string | null | undefined): string =>
  (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
