import { useEffect, useState } from 'react';
import { resolveImage, toDataUri } from '../catalog/images';
import type { SessionApi } from '../shell/useSession';

// One cache per opened store: forgetting the key or a revoked phone opens a new store, and its photos start empty.
const caches = new WeakMap<object, Map<string, string>>();
let current: Map<string, string> = new Map();
function cacheFor(store: object | undefined): Map<string, string> {
  if (!store) return new Map();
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
  const session = api.session;
  const cache = cacheFor(session?.store);
  const [uri, setUri] = useState<string | null>(key ? (cache.get(key) ?? null) : null);
  useEffect(() => {
    if (!key || !session) {
      setUri(null);
      return;
    }
    const known = cache.get(key);
    if (known) {
      setUri(known);
      return;
    }
    let alive = true;
    void resolveImage(session.store, key, session.images).then((image) => {
      if (!image || !alive) return;
      const data = toDataUri(image);
      cache.set(key, data);
      setUri(data);
    });
    return () => {
      alive = false;
    };
  }, [key, session, cache]);
  return uri;
}

export function rememberImage(key: string, dataUri: string): void {
  current.set(key, dataUri);
}
