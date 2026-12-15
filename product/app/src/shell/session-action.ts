import { floristError } from './floristError';

/** The view could not be read again; a later read that works takes this notice back. */
// R3 (R): leaving and coming back no longer reads it again (the session keeps `viewStale`), so the notice says only what is true.
export const REFRESH_FAILED = 'Tu cambio se guardó, pero esta pantalla puede mostrar datos anteriores.';

type SessionActionResult = { ok: true; refreshed: boolean } | { ok: false; error: unknown };

/** A failed read of the updated view does not undo a completed local write. */
export async function runSessionAction(work: () => Promise<void>, refresh: () => Promise<void>): Promise<SessionActionResult> {
  let result: SessionActionResult;
  try {
    await work();
    result = { ok: true, refreshed: true };
  } catch (error) {
    result = { ok: false, error };
  }
  try {
    await refresh();
  } catch {
    if (result.ok) return { ok: true, refreshed: false };
  }
  return result;
}

/** The message on screen after an action. `failure` is for what is written once she left the screen: it says what was not done. */
export function messageAfter(result: SessionActionResult, current: string, failure?: string): string {
  if (!result.ok) return failure ?? floristError(result.error);
  return result.refreshed ? current : current || REFRESH_FAILED;
}
