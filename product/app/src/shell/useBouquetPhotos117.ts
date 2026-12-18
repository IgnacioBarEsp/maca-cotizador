import { useEffect, useMemo, useRef, useState } from 'react';
import type { ModelRecord } from '../catalog/repository';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';
const EMPTY: ReadonlyMap<string, string> = new Map();
type Entry = { readonly session: PrivatePhotos117; readonly key: string; readonly value: string };
export function useBouquetPhotos117(
  photos: PrivatePhotos117 | undefined,
  models: readonly ModelRecord[] | undefined,
  enabled: boolean,
): ReadonlyMap<string, string> {
  const [entries, setEntries] = useState<ReadonlyMap<string, Entry>>(() => new Map());
  const modelsRef = useRef(models);
  modelsRef.current = models;
  const live = useRef(0);
  const jobs = enabled && photos && models
    ? models.flatMap(m => m.active && typeof m.photoKey === 'string' && m.photoKey.length > 0 ? [[m.id, m.photoKey] as const] : [])
    : [];
  const signature = jobs.map(([id, key]) => `${id}\u0000${key}`).join('\u0001');
  useEffect(() => {
    const run = ++live.current;
    setEntries(prev => {
      if (prev.size === 0) return prev;
      for (const [id, entry] of prev) {
        const model = modelsRef.current?.find(m => m.id === id);
        if (!enabled || !photos || entry.session !== photos || !model || !model.active || model.photoKey !== entry.key) return new Map();
      }
      return prev;
    });
    if (!enabled || !photos || jobs.length === 0) return;
    let index = 0;
    let cancelled = false;
    const worker = async (): Promise<void> => {
      while (!cancelled) {
        const job = jobs[index++];
        if (!job) return;
        const [id, key] = job;
        try {
          const value = await photos.preview(key);
          if (cancelled || run !== live.current || typeof value !== 'string' || value.length === 0) continue;
          setEntries(prev => {
            const old = prev.get(id);
            if (old?.session === photos && old.key === key && old.value === value) return prev;
            const next = new Map(prev);
            next.set(id, { session: photos, key, value });
            return next;
          });
        } catch { /* preview failures stay hidden */ }
      }
    };
    void Promise.all(Array.from({ length: Math.min(4, jobs.length) }, () => worker()));
    return () => { cancelled = true; };
  }, [photos, enabled, signature]);
  return useMemo(() => {
    if (!enabled || !photos || jobs.length === 0) return EMPTY;
    const wanted = new Map(jobs);
    const out = new Map<string, string>();
    for (const [id, entry] of entries) {
      if (entry.session === photos && wanted.get(id) === entry.key) out.set(id, entry.value);
    }
    return out.size === 0 ? EMPTY : out;
  }, [entries, photos, enabled, signature]);
}
