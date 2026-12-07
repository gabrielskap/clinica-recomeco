/** Junta classes ignorando valores falsos. */
export function cn(...xs: Array<string | false | null | undefined | 0>): string {
  return xs.filter(Boolean).join(' ');
}
