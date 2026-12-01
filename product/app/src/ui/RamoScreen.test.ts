import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { keepImage, pendingImages, readImage, rejectedPhotos, uploadQueued } from '../catalog/images';
import type { ModelRecord } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { RamoScreen } from './RamoScreen';

vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: object) => styles },
  Text: ({ children }: { children: ReactNode }) => createElement('span', null, children),
  View: ({ children }: { children: ReactNode }) => createElement('div', null, children),
}));
vi.mock('expo-crypto', () => ({}));
vi.mock('../platform/photo', () => ({ takePhoto: vi.fn() }));
vi.mock('./art', () => ({ bouquetFor: () => ({}) }));
vi.mock('./useImage', () => ({ useImage: () => 'data:image/png;base64,aW1hZ2U=', rememberImage: vi.fn() }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  const empty = () => null;
  return {
    BackBar: empty, Body: block, Button: ({ label }: { label: string }) => createElement('button', null, label),
    Card: block, Chips: empty, Empty: block, Eyebrow: block, Field: empty, ListItem: empty, Notice: block,
    Photo: empty, RecipeAddRow: empty, RecipeRow: empty, Row: block, Screen: block, SearchBox: empty,
    Stepper: empty, Tag: block, Title: block, Toggle: empty, useBack: () => {}, styles: {},
  };
});

const first = 'a'.repeat(32);
const other = 'b'.repeat(32);
const photo = { type: 'image/png', base64: 'aW1hZ2U=' };
const warning = 'Esta foto quedó solo aquí. Tómala de nuevo o elige otra para guardarla en tu cuenta.';

function renderRamo(photoKey: string, rejectedPhotoKeys: ReadonlySet<string>) {
  const model: ModelRecord = {
    id: 'ramo-de-prueba', name: 'Ramo de prueba', description: '', active: true, recipe: [], variants: [], photoKey,
    createdBy: 'cuenta-ficticia', createdAt: '2026-11-28T00:00:00Z',
  };
  const api: Pick<SessionApi, 'phase' | 'catalog' | 'rejectedPhotoKeys'> = {
    phase: 'lista', catalog: { materials: [], factors: [], pricing: { mode: 'percentage', prices: [] }, models: [model], settingsEditable: false }, rejectedPhotoKeys,
  };
  return renderToStaticMarkup(createElement(RamoScreen, { api: api as SessionApi, model, onDone() {}, onQuote() {} }));
}

describe('aviso junto a la foto del ramo', () => {
  it('un rechazo definitivo muestra el aviso y las dos acciones para cambiar la foto', async () => {
    const store = new MemoryRecordStore();
    await keepImage(store, first, photo);
    await uploadQueued(store, { async putImage() { return 'rejected'; }, async getImage() { return null; } });
    const rejected = await rejectedPhotos(store);

    const screen = renderRamo(first, rejected);
    expect(screen).toContain(warning);
    expect(screen).toContain('<button>Cambiar foto</button>');
    expect(screen).toContain('<button>Elegir de tus fotos</button>');
    expect(await readImage(store, first)).toEqual(photo);
    expect(renderRamo(other, rejected)).not.toContain(warning);
  });

  it('una falla de red deja la foto pendiente y el ramo no muestra el aviso de rechazo', async () => {
    const store = new MemoryRecordStore();
    await keepImage(store, first, photo);
    await uploadQueued(store, {
      async putImage() { throw new Error('offline'); },
      async getImage() { return null; },
    });

    expect(await pendingImages(store)).toBe(1);
    expect(renderRamo(first, await rejectedPhotos(store))).not.toContain(warning);
  });
});
