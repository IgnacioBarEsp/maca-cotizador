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

/** Which errors of the work reach the screen while the write is still live; any other one becomes null. */
export type Rethrow117 = (error: unknown) => boolean;

/** Fechas (#572): only the calendar refusal (cap or full list, before queuing) carries a text for the florist. */
export const deliveryRefused117: Rethrow117 = (error) => error instanceof DeliveryRefusedError;

export async function datesChange117<T>(
  api: Pick<SessionApi, 'change'>,
  guard: DatesGuard117,
  work: (deps: CatalogDeps, live: () => boolean) => Promise<T>,
  permission: Permission | null,
  rethrow: Rethrow117 = deliveryRefused117,
): Promise<T | null> {
  // Guard estable con permiso de #574; a diferencia de writeChange117, los errores que elige `rethrow` (para Fechas,
  // el rechazo del calendario; para Mi página, conflicto, revisión obsoleta y validación) se propagan mientras la
  // escritura siga viva (#572, #565).
  if (!writeLive117(guard, permission)) return null;
  try {
    const result = await api.change(async (deps) => {
      if (!writeLive117(guard, permission, deps)) return null;
      const live = (): boolean => writeLive117(guard, permission, deps);
      return work(deps, live);
    }, guard.start.dataScope);
    return result ?? null;
  } catch (error) {
    // Solo lo que elige `rethrow` lleva un texto para la florista; lo demás (otra sesión, bloqueo) es null.
    if (rethrow(error) && writeLive117(guard, permission)) throw error;
    return null;
  }
}
