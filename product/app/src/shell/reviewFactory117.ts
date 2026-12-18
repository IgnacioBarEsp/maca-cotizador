import type { SessionApi } from './useSession';
import type { Port117 } from '../quote/saveEditor117';
import { writeReview117 } from '../quote/saveEditor117';
import type { Catalog117 } from '../quote/openEditor117';
import { privatePhotos117 } from '../quote/privatePhotos117';
import type { Fields } from '../../../shared/src/protocol/types';
import type { ReviewProps117 } from '../ui/reviewProps117';

export type ReviewFactory117 = (proposal: string, base: Fields, active: () => boolean, close: ReviewProps117['close']) => ReviewProps117;

export function reviewFactory117(
  api: SessionApi,
  port: Port117,
  ctx: Catalog117,
  canStart: () => boolean,
  onOrder?: (id: string) => void,
): ReviewFactory117 {
  const session = api.session;
  return (proposal: string, base: Fields, active: () => boolean, close: ReviewProps117['close']) => {
    if (session === null) throw new Error('reviewFactory117: no session');
    const live = session;
    const photos = privatePhotos117(live.store, live.images);
    const current = (): boolean => active() && api.session === live && port.current(ctx) && canStart();
    const reserve = async (version: string): Promise<string | null> => {
      if (!current()) return null;
      const folio = await live.engine.reserveQuoteFolio117(ctx.data.workshop, proposal, version, current);
      return current() ? folio : null;
    };
    const mutate = async <T>(
      work: (deps: Port117['deps']) => Promise<T>,
    ): Promise<T | null> => {
      if (!current()) return null;
      try {
        const result = await api.change(async (deps) => {
          if (
            deps.store !== port.deps.store ||
            deps.engine !== port.deps.engine ||
            deps.author !== port.deps.author ||
            !current()
          ) return null;
          return work(deps);
        }, live.dataScope);
        return result ?? null;
      } catch {
        return null;
      }
    };
    const write = async (
      nextBase: Fields,
      action: Parameters<typeof writeReview117>[4],
      staged?: ReadonlyMap<string, string>,
    ): Promise<Fields | null> => {
      if (!current()) return null;
      try {
        const result = await api.change(async (deps) => {
          if (
            deps.store !== port.deps.store ||
            deps.engine !== port.deps.engine ||
            deps.author !== port.deps.author ||
            !current()
          ) return null;
          return writeReview117({
            ...port,
            deps,
            current: (c: Catalog117) => c === ctx && current(),
            ...(staged === undefined ? {} : { staged }),
          }, ctx, proposal, nextBase, action);
        }, live.dataScope);
        return result ?? null;
      } catch {
        return null;
      }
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
    return { port, ctx, proposal, base, photos, night: false, big: false, current, reserve, mutate, write, close, recorder, receivers, ...(onOrder ? { onOrder } : {}) };
  };
}
