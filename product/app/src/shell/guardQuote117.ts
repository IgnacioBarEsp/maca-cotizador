import type { SessionApi } from './useSession';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';
import type { Port117 } from '../quote/saveEditor117';
import { saveWorkspace117 } from '../quote/saveWorkspace117';
import { writeChange117, writeLive117, type WriteGuard117 } from './writeLive117';

export function commitForSession117(
  api: Pick<SessionApi, 'change'>,
  guard: WriteGuard117,
  port: Port117,
  photos?: PrivatePhotos117,
): typeof saveWorkspace117 {
  return async (supplied, shown, current, base) => {
    if (supplied !== port || !writeLive117(guard, null)) return null;
    return await writeChange117(api, guard, null, async (deps, live) => {
      const keys = (shown.binding?.pair.parts ?? []).flatMap(p =>
        typeof p.photoKey === 'string' && p.photoKey.length > 0 ? [p.photoKey] : [],
      );
      return saveWorkspace117({
        ...port,
        deps,
        current: () => live(),
        ...(photos ? { staged: photos.prepare(keys) } : {}),
      }, shown, current, base);
    });
  };
}
