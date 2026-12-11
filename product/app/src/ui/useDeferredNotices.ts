import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * What a tap on a notice will do when the screen closes, and the words of its «Deshacer» line. `about` is what the florist
 * had in front of her: if another rejected change of the record arrives, or it no longer would be deleted, it is another notice.
 */
export type DeferredNotice = { text: string; spoken: string; about: string; write: () => Promise<unknown> };

/**
 * Takes a notice away without writing it (P-07, #256). It is written when the florist leaves the screen: it closes, or
 * another tab or screen covers it. The lock, the background and a closed app are not leaving, so nothing is deleted there
 * and the notice is back when MACA opens again. `write` carries the account of the tap and writes nothing in another one.
 * `shown` is each notice of the screen with what it is about now: one that changed since the tap is asked again.
 */
export function useDeferredNotices({ active, locked, shown }: { active: boolean; locked: boolean; shown: ReadonlyMap<string, string> }) {
  const [notices, setNotices] = useState<ReadonlyMap<string, DeferredNotice>>(new Map());
  const pending = useRef(new Map<string, DeferredNotice>()).current;
  const lockedNow = useRef(locked);
  lockedNow.current = locked;

  const set = useCallback((id: string, notice: DeferredNotice | null) => {
    if (notice) pending.set(id, notice);
    else pending.delete(id);
    setNotices(new Map(pending));
  }, [pending]);

  const stale = [...notices].find(([id, { about }]) => shown.has(id) && shown.get(id) !== about)?.[0];
  useEffect(() => { if (stale !== undefined) set(stale, null); }, [set, stale]);

  const leave = useCallback(() => {
    const leaving = [...pending.values()];
    pending.clear();
    if (lockedNow.current) return;
    // One after another, and a failure only keeps its own notice in the list.
    void leaving.reduce((before, { write }) => before.then(write).catch(() => undefined), Promise.resolve() as Promise<unknown>);
  }, [pending]);

  useEffect(() => {
    if (active || pending.size === 0) return;
    leave();
    setNotices(new Map());
  }, [active, leave, pending]);
  useEffect(() => leave, [leave]);

  return { notices, take: set, undo: useCallback((id: string) => set(id, null), [set]) };
}
