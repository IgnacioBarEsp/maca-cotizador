import { useEffect, useState } from 'react';
import { resolveImage, toDataUri } from '../catalog/images';
import type { SessionApi } from '../shell/useSession';

// One cache per opened store: forgetting the key or a revoked phone opens a new store, and its photos start empty.
const caches = new WeakMap<object, Map<string, string>>();
const emptyCache = new Map<string, string>();
let current: Map<string, string> = new Map();
function cacheFor(store: object | undefined): Map<string, string> {
  if (!store) return emptyCache;
  let cache = caches.get(store);
  if (!cache) {
    cache = new Map();
    caches.set(store, cache);
  }
  current = cache;
  return cache;
}

/** The data URI of a bouquet photo: from memory, from this device or downloaded once from the server. */
export function useImage(api: SessionApi, key: string | null | undefined): string | null {
  return useImageSource(api, key).uri;
}

export function useImageSource(api: SessionApi, key: string | null | undefined) {
  const session = api.session;
  const cache = cacheFor(session?.store);
  const [resolved, setResolved] = useState<{ cache: typeof cache; key: string; uri: string | null } | null>(null);
  const known = key ? cache.get(key) : undefined;
  useEffect(() => {
    if (!key || !session || known) return;
    let alive = true;
    void resolveImage(session.store, key, session.images).catch(() => null).then((image) => {
      if (!alive) return;
      const uri = image ? toDataUri(image) : null;
      if (uri) cache.set(key, uri);
      setResolved({ cache, key, uri });
    });
    return () => {
      alive = false;
    };
  }, [key, session, cache, known]);
  if (!key || !session) return { uri: null, pending: false };
  if (known) return { uri: known, pending: false };
  if (resolved?.cache === cache && resolved.key === key) return { uri: resolved.uri, pending: false };
  return { uri: null, pending: true };
}

export function rememberImage(key: string, dataUri: string): void {
  current.set(key, dataUri);
}
