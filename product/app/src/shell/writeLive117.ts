import type { CatalogDeps } from '../catalog/repository';
import type { SessionApi } from './useSession';
import { can, type AccountRights, type Permission } from '../../../shared/src/domain/accounts';

export type WriteSession117 = {
  store: CatalogDeps['store'];
  engine: CatalogDeps['engine'];
  author: string;
  dataScope: string;
};

export type WriteGuard117 = {
  start: WriteSession117;
  current: () => WriteSession117 | null;
  can: (permission: Permission | null) => boolean;
  blocked: () => boolean;
};

type SessionDeps117 = Pick<CatalogDeps, 'store' | 'engine' | 'author'>;

export const NO_PEDIDOS_PERMISSION117 =
  'No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.';

/** Whether an account may write an entity of this family: quoting and clients need none, orders/payments pedidos,
 * catalog and settings catalogo. Local mode without a linked device has full rights. */
export function canWriteAccount117(
  linkedCode: string | null,
  account: AccountRights | null,
  permission: Permission | null,
): boolean {
  if (linkedCode === null) return true;
  return account !== null && can(account, permission);
}

export function writeLive117(
  guard: WriteGuard117,
  permission: Permission | null = null,
  deps?: SessionDeps117,
): boolean {
  if (guard.blocked()) return false;
  const now = guard.current();
  if (!now) return false;
  if (
    now.store !== guard.start.store ||
    now.engine !== guard.start.engine ||
    now.author !== guard.start.author ||
    now.dataScope !== guard.start.dataScope
  ) return false;
  if (
    deps !== undefined &&
    (deps.store !== guard.start.store ||
      deps.engine !== guard.start.engine ||
      deps.author !== guard.start.author)
  ) return false;
  return guard.can(permission);
}

export async function writeChange117<T>(
  api: Pick<SessionApi, 'change'>,
  guard: WriteGuard117,
  permission: Permission | null,
  work: (deps: CatalogDeps, live: () => boolean) => Promise<T>,
): Promise<T | null> {
  if (!writeLive117(guard, permission)) return null;
  try {
    const result = await api.change(async (deps) => {
      if (!writeLive117(guard, permission, deps)) return null;
      const live = (): boolean => writeLive117(guard, permission, deps);
      return work(deps, live);
    }, guard.start.dataScope);
    return result ?? null;
  } catch {
    return null;
  }
}
