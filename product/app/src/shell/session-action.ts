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
