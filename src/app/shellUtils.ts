export { can, initials, log, me, perfil } from '@/domain/core';
import { fdLong } from '@/domain/dates';

export function fdLongSafe(iso: string) {
  try {
    return fdLong(iso);
  } catch {
    return iso;
  }
}
