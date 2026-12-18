import type { SessionApi } from './useSession';
import type { Port117 } from '../quote/saveEditor117';
import { saveWorkspace117 } from '../quote/saveWorkspace117';

export function commitForSession117(
  api: Pick<SessionApi, 'change'>,
  dataScope: string,
  port: Port117,
  canStart: () => boolean = () => true,
): typeof saveWorkspace117 {
  return async (supplied, shown, current, base) => {
    if (supplied !== port || !port.current(shown.ctx) || !canStart()) return null;
    return api.change(async (deps) => {
      if (
        deps.store !== port.deps.store ||
        deps.engine !== port.deps.engine ||
        deps.author !== port.deps.author ||
        !port.current(shown.ctx) ||
        !canStart()
      ) {
        return null;
      }
      return saveWorkspace117({ ...port, deps }, shown, current, base);
    }, dataScope);
  };
}
