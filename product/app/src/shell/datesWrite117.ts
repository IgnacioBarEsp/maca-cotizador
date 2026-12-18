import type { CatalogDeps } from '../catalog/repository';
import type { SessionApi } from './useSession';
import type { Permission } from '../../../shared/src/domain/accounts';
import {
  writeChange117,
  writeLive117,
  type WriteGuard117,
  type WriteSession117,
} from './writeLive117';

export type DatesSession117 = WriteSession117;
export type DatesGuard117 = WriteGuard117;

export function datesLive117(
  guard: DatesGuard117,
  deps?: Pick<CatalogDeps, 'store' | 'engine' | 'author'>,
  permission: Permission | null = null,
): boolean {
  return writeLive117(guard, permission, deps);
}

export async function datesChange117<T>(
  api: Pick<SessionApi, 'change'>,
  guard: DatesGuard117,
  work: (deps: CatalogDeps, live: () => boolean) => Promise<T>,
  permission: Permission | null = null,
): Promise<T | null> {
  return await writeChange117(api, guard, permission, work);
}
