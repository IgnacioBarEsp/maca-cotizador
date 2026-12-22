import { useEffect, useState, type ReactNode } from 'react';
import type { AgendaItem117 } from '../order/orderTypes117';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';

type PhotoState117 = {
  photos: PrivatePhotos117;
  key: string;
  url: string;
} | null;

function releasePhoto117(url: string): void {
  if (!url.startsWith('blob:')) return;
  try {
    URL.revokeObjectURL(url);
  } catch {
    // Ignore revocation failures.
  }
}

export function OrderPhoto117({
  photos,
  item,
  className,
  fallback,
}: {
  photos: PrivatePhotos117;
  item: AgendaItem117;
  className?: string;
  fallback?: ReactNode;
}) {
  const key = item.photoKey;
  const [photo, setPhoto] = useState<PhotoState117>(null);

  useEffect(() => {
    let active = true;
    let owned: string | null = null;
    setPhoto(null);

    if (key === null) {
      return () => {
        active = false;
      };
    }

    void (async () => {
      let next: string | null;
      try {
        next = await photos.preview(key);
      } catch {
        return;
      }

      if (!active) {
        if (next !== null) releasePhoto117(next);
        return;
      }

      if (next === null || next.length === 0) return;

      owned = next;
      setPhoto({ photos, key, url: next });
    })();

    return () => {
      active = false;
      if (owned !== null) releasePhoto117(owned);
    };
  }, [photos, key]);

  const url =
    photo !== null && photo.photos === photos && photo.key === key
      ? photo.url
      : null;

  if (url === null) {
    return (
      <span
        className={className}
        role="img"
        aria-label="Foto no disponible"
        style={{ display: 'grid', placeItems: 'center', aspectRatio: '1 / 1' }}
      >
        {fallback}
      </span>
    );
  }

  return (
    <img
      className={className}
      src={url}
      alt="Foto del pedido"
      style={{ aspectRatio: '1 / 1', objectFit: 'cover' }}
    />
  );
}
