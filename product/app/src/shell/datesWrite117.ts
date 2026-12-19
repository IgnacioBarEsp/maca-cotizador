import type { CatalogDeps } from '../catalog/repository';
import type { SessionApi } from './useSession';
import type { Permission } from '../../../shared/src/domain/accounts';
import { DeliveryRefusedError } from '../../../shared/src/protocol/delivery-sync';
import {
  writeLive117,
  type WriteGuard117,
  type WriteSession117,
} from './writeLive117';

export type DatesSession117 = WriteSession117;
export type DatesGuard117 = WriteGuard117;

export function datesLive117(
  guard: DatesGuard117,
  deps: Pick<CatalogDeps, 'store' | 'engine' | 'author'> | undefined,
  permission: Permission | null,
): boolean {
  return writeLive117(guard, permission, deps);
}

export async function datesChange117<T>(
  api: Pick<SessionApi, 'change'>,
  guard: DatesGuard117,
  work: (deps: CatalogDeps, live: () => boolean) => Promise<T>,
  permission: Permission | null,
): Promise<T | null> {
  // Guard estable con permiso de #574; a diferencia de writeChange117, un rechazo del calendario
  // (tope o lista llena, antes de encolar) se propaga mientras la escritura siga viva (#572).
  if (!writeLive117(guard, permission)) return null;
  try {
    const result = await api.change(async (deps) => {
      if (!writeLive117(guard, permission, deps)) return null;
      const live = (): boolean => writeLive117(guard, permission, deps);
      return work(deps, live);
    }, guard.start.dataScope);
    return result ?? null;
  } catch (error) {
    // Solo el rechazo del calendario lleva un texto para la florista; lo demás (otra sesión, bloqueo) es null.
    if (error instanceof DeliveryRefusedError && writeLive117(guard, permission)) throw error;
    return null;
  }
}
