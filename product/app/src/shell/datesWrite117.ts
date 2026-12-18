import type { CatalogDeps } from '../catalog/repository';
import type { SessionApi } from './useSession';

export type DatesSession117 = {
  store: CatalogDeps['store'];
  engine: CatalogDeps['engine'];
  author: string;
  dataScope: string;
};

export type DatesGuard117 = {
  start: DatesSession117;
  current: () => DatesSession117 | null;
  allowed: () => boolean;
  canEdit: () => boolean;
};

type SessionDeps117 = Pick<CatalogDeps, 'store' | 'engine' | 'author'>;

export function datesLive117(guard: DatesGuard117, deps?: SessionDeps117): boolean {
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
  return guard.allowed() && guard.canEdit();
}

export async function datesChange117<T>(
  api: Pick<SessionApi, 'change'>,
  guard: DatesGuard117,
  work: (deps: CatalogDeps, live: () => boolean) => Promise<T>,
): Promise<T | null> {
  if (!datesLive117(guard)) return null;
  try {
    const result = await api.change(async (deps) => {
      if (!datesLive117(guard, deps)) return null;
      const live = (): boolean => datesLive117(guard, deps);
      return work(deps, live);
    }, guard.start.dataScope);
    return result ?? null;
  } catch (error) {
    if (datesLive117(guard)) throw error;
    return null;
  }
}
