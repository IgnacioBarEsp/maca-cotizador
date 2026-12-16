import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { keepImage, pendingImages, readImage, rejectedPhotos, uploadQueued } from '../catalog/images';
import type { SessionApi } from '../shell/useSession';
import { PhotoField } from './PhotoField';
import { PHOTO_REJECTED, usePhotoDraft } from './usePhotoDraft';

type Props = Record<string, any>;
vi.mock('react-native', () => {
  const box = ({ children, accessibilityLabel }: Props) => createElement('div', { 'aria-label': accessibilityLabel }, children as ReactNode);
  return { StyleSheet: { create: (styles: object) => styles }, View: box, Pressable: box };
});
vi.mock('expo-crypto', () => ({ getRandomBytes: () => new Uint8Array(16) }));
vi.mock('../platform/photo', () => ({ takePhoto: vi.fn() }));
vi.mock('./useImage', () => ({ useImageSource: (_api: unknown, key: string | null) => ({ uri: key ? 'data:image/png;base64,aW1hZ2U=' : null, pending: false }), rememberImage: vi.fn() }));
vi.mock('./system/BottomSheet', () => ({ SystemSheet: () => null }));
vi.mock('./system/ListRow', () => ({ ListRow: () => null }));
vi.mock('./system/Notice', () => ({ Notice: ({ text }: Props) => createElement('p', null, text) }));
vi.mock('./system/PhotoCard', () => ({ PhotoFrame: ({ label }: Props) => createElement('span', null, label) }));

const first = 'a'.repeat(32);
const other = 'b'.repeat(32);
const photo = { type: 'image/png', base64: 'aW1hZ2U=' };
const render = (key: string | null, rejectedPhotoKeys: ReadonlySet<string>) => renderToStaticMarkup(createElement(function Probe() {
  return createElement(PhotoField, { photo: usePhotoDraft({ rejectedPhotoKeys } as SessionApi, key) });
}));

describe('la foto de una ficha', () => {
  it('un rechazo definitivo muestra el aviso y la foto sigue tocable para cambiarla', async () => {
    const store = new MemoryRecordStore();
    await keepImage(store, first, photo);
    await uploadQueued(store, { async putImage() { return 'rejected'; }, async getImage() { return null; } });
    const rejected = await rejectedPhotos(store);
    expect(render(first, rejected)).toContain(PHOTO_REJECTED);
    expect(render(first, rejected)).toContain('aria-label="Cambiar la foto"');
    expect(await readImage(store, first)).toEqual(photo);
    expect(render(other, rejected)).not.toContain(PHOTO_REJECTED);
  });

  it('una falla de red deja la foto pendiente, sin aviso de rechazo', async () => {
    const store = new MemoryRecordStore();
    await keepImage(store, first, photo);
    await uploadQueued(store, { async putImage() { throw new Error('offline'); }, async getImage() { return null; } });
    expect(await pendingImages(store)).toBe(1);
    expect(render(first, await rejectedPhotos(store))).not.toContain(PHOTO_REJECTED);
  });

  it('sin foto, la caja se toca para agregarla', () => {
    expect(render(null, new Set())).toContain('aria-label="Agregar una foto"');
  });
});
