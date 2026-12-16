// La foto de una ficha mientras se edita (ramo, flor o insumo): se toma o se elige, se ve al momento y solo se guarda con
// la ficha. Una foto que la cuenta rechazó se queda en este teléfono y la ficha lo avisa.
import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { base64Bytes, IMAGE_MAX_BYTES, keepImage, newImageKey, toDataUri, type StoredImage } from '../catalog/images';
import { takePhoto } from '../platform/photo';
import type { SessionApi } from '../shell/useSession';
import { rememberImage, useImageSource } from './useImage';

export const PHOTO_REJECTED = 'Esta foto quedó solo aquí. Tómala de nuevo o elige otra para guardarla en tu cuenta.';

export interface PhotoDraft {
  key: string | null;
  uri: string | null;
  pending: boolean;
  /** Se está abriendo la cámara o la galería. */
  picking: boolean;
  /** Por qué no se pudo usar la última foto. */
  note: string;
  rejected: boolean;
  choose: (source: 'camera' | 'library') => Promise<boolean>;
  remove: () => void;
  /** La cuenta trajo otra foto y la ficha no tenía cambios. */
  reset: (key: string | null) => void;
  /** Escribe la foto nueva en el teléfono, justo antes de guardar la ficha. */
  keep: () => Promise<void>;
}

export function usePhotoDraft(api: SessionApi, initialKey: string | null): PhotoDraft {
  const [key, setKey] = useState(initialKey);
  const [note, setNote] = useState('');
  const [picking, setPicking] = useState(false);
  const [fresh, setFresh] = useState<{ key: string; image: StoredImage; uri: string } | null>(null);
  const seq = useRef(0);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const { uri: storedUri, pending } = useImageSource(api, key);
  const isFresh = fresh !== null && fresh.key === key;

  const choose = async (source: 'camera' | 'library') => {
    const turn = ++seq.current;
    const current = () => mounted.current && turn === seq.current;
    setPicking(true);
    setNote('');
    try {
      const result = await takePhoto(source);
      if (!current() || 'cancelled' in result) return false;
      if ('problem' in result) { setNote(result.problem); return false; }
      if (!api.session) return false;
      if (base64Bytes(result.image.base64) > IMAGE_MAX_BYTES) {
        setNote('La foto sigue pesando más de 400 KB. Prueba con otra.');
        return false;
      }
      const next = newImageKey((count) => Crypto.getRandomBytes(count));
      setFresh({ key: next, image: result.image, uri: toDataUri(result.image) });
      setKey(next);
      return true;
    } catch (error) {
      if (current()) setNote(error instanceof Error ? error.message : 'No se pudo cargar la foto.');
      return false;
    } finally {
      if (current()) setPicking(false);
    }
  };

  return {
    key, note, picking, choose,
    uri: isFresh ? fresh.uri : storedUri ?? null,
    pending: !isFresh && pending,
    rejected: Boolean(key && !isFresh && api.rejectedPhotoKeys?.has(key)),
    remove: () => { seq.current += 1; setPicking(false); setNote(''); setFresh(null); setKey(null); },
    reset: (next) => { setFresh(null); setKey(next); },
    keep: async () => {
      if (!isFresh || !api.session) return;
      await keepImage(api.session.store, fresh.key, fresh.image);
      rememberImage(fresh.key, fresh.uri);
      setFresh(null);
    },
  };
}
