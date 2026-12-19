import type { SessionApi } from './useSession';
import type { Port117 } from '../quote/saveEditor117';
import { writeReview117 } from '../quote/saveEditor117';
import type { Catalog117 } from '../quote/openEditor117';
import { privatePhotos117 } from '../quote/privatePhotos117';
import type { Fields } from '../../../shared/src/protocol/types';
import type { ReviewProps117 } from '../ui/reviewProps117';
import type { Permission } from '../../../shared/src/domain/accounts';
import { writeChange117, writeLive117, type WriteGuard117 } from './writeLive117';

export type ReviewFactory117 = (proposal: string, base: Fields, active: () => boolean, close: ReviewProps117['close']) => ReviewProps117;

export type ReviewAccess117 = {
  can: (permission: Permission | null) => boolean;
  session?: () => SessionApi['session'];
  blocked?: () => boolean;
};

/** A review stays alive across a catalog refresh when the same session, store, engine, author and workshop remain. */
export function sameReviewScope117(
  ctxA: Catalog117,
  portA: Port117,
  ctxB: Catalog117,
  portB: Port117,
): boolean {
  return ctxA.data.workshop === ctxB.data.workshop
    && ctxA.data.sessionKey === ctxB.data.sessionKey
    && portA.deps.store === portB.deps.store
    && portA.deps.engine === portB.deps.engine
    && portA.deps.author === portB.deps.author;
}

export function reviewFactory117(
  api: SessionApi,
  port: Port117,
  ctx: Catalog117,
  access: ReviewAccess117,
  onOrder?: (id: string) => void,
): ReviewFactory117 {
  const session = api.session;
  return (proposal: string, base: Fields, active: () => boolean, close: ReviewProps117['close']) => {
    if (session === null) throw new Error('reviewFactory117: no session');
    const live = session;
    const photos = privatePhotos117(live.store, live.images);
    const guard: WriteGuard117 = {
      start: {
        store: port.deps.store,
        engine: port.deps.engine,
        author: port.deps.author,
        dataScope: live.dataScope,
      },
      current: () => {
        const now = access.session ? access.session() : api.session;
        return now ? { store: now.store, engine: now.engine, author: now.author, dataScope: now.dataScope } : null;
      },
      can: permission => access.can(permission),
      blocked: () => access.blocked?.() ?? false,
    };
    const current = (): boolean => active() && writeLive117(guard, null);
    const reserve = async (version: string): Promise<string | null> => {
      if (!current()) return null;
      const folio = await live.engine.reserveQuoteFolio117(ctx.data.workshop, proposal, version, current);
      return folio;
    };
    const mutate = async <T>(
      work: (deps: Port117['deps'], live?: () => boolean) => Promise<T>,
    ): Promise<T | null> => {
      if (!current()) return null;
      return await writeChange117(api, guard, 'pedidos', async (deps, live) => work(deps, live));
    };
    const write = async (
      nextBase: Fields,
      action: Parameters<typeof writeReview117>[4],
      staged?: ReadonlyMap<string, string>,
    ): Promise<Fields | null> => {
      if (!current()) return null;
      return await writeChange117(api, guard, null, async (deps, isLive) => writeReview117({
        ...port,
        deps,
        current: () => active() && isLive(),
        ...(staged === undefined ? {} : { staged }),
      }, ctx, proposal, nextBase, action));
    };
    const account = api.session !== null && api.account?.uid === port.deps.author ? (api.account ?? null) : null;
    const recorder = account === null ? 'Tú' : (account.name ?? '').trim() || 'Tú';
    const receivers = account === null
      ? [recorder]
      : Array.from(new Set([
          recorder,
          ...(api.people ?? [])
            .filter((person) => person.status === 'activa')
            .map((person) => (person.name ?? '').trim())
            .filter((name) => name.length > 0),
        ]));
    const stablePort: Port117 = { ...port, current: () => writeLive117(guard, null) };
    return { port: stablePort, ctx, proposal, base, photos, night: false, big: false, current, canWrite: permission => access.can(permission), reserve, mutate, write, close, recorder, receivers, ...(onOrder ? { onOrder } : {}) };
  };
}
