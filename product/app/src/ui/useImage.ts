import { useEffect, useState } from 'react';
import { resolveImage, toDataUri } from '../catalog/images';
import type { SessionApi } from '../shell/useSession';

const cache = new Map<string, string>();

/** The data URI of a bouquet photo: from memory, from this device or downloaded once from the server. */
export function useImage(api: SessionApi, key: string | null | undefined): string | null {
  const [uri, setUri] = useState<string | null>(key ? (cache.get(key) ?? null) : null);
  const session = api.session;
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
  }, [key, session]);
  return uri;
}

export function rememberImage(key: string, dataUri: string): void {
  cache.set(key, dataUri);
}
