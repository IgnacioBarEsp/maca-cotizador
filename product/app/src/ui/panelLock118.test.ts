import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
  Modal: ({ children }: { children: ReactNode }) => createElement('section', null, children),
  KeyboardAvoidingView: ({ children }: { children: ReactNode }) => children,
  useWindowDimensions: () => ({ width: 390, height: 800 }),
}));

import type { ModelRecord, MaterialRecord, ModelInput } from '../catalog/repository';
import type { HomeData117 } from './quoteHome117';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';
import { fromModel117 } from '../../../shared/src/domain/bouquet-size117';
import { BouquetEdit117 } from './BouquetEdit117.web';
import { AppLock, WebNotice117 } from './sheet';
import { byTestId, click, propsOf, settle, webScreen } from '../test/webDom';

const screen = webScreen();

const line = (materialId: string, qty: string) => ({ materialId, measure: 'unidad' as const, qty, alternatives: [] });

const material: MaterialRecord = {
  id: 'm-rosa',
  name: 'Rosa ficticia',
  kind: 'flor',
  recipeUnit: 'tallo',
  packagePriceCents: 1000,
  unitsPerPackage: 1,
  seasonPriceCents: null,
  applyFactor: true,
  synonyms: [],
  notes: null,
  photoKey: null,
  active: true,
  createdBy: 'f',
  createdAt: '2026-12-01T00:00:00Z',
};

const baseModel: ModelRecord = {
  id: 'r-1',
  name: 'Ramo ficticio',
  description: null,
  recipe: [line('m-rosa', '1')],
  variants: [{ id: 'v-grande', label: 'Grande', multiplier: '1', recipe117: [line('m-rosa', '2')] }],
  sizeName: 'Chico',
  active: true,
  photoKey: null,
  createdBy: 'f',
  createdAt: '2026-12-01T00:00:00Z',
};

function photosStub(): PrivatePhotos117 {
  return {
    pick: vi.fn(async () => ({ cancelled: true })) as never,
    stage: vi.fn(() => 'photo-key'),
    preview: vi.fn(async () => null),
    prepare: vi.fn(() => new Map()),
    retain: vi.fn(),
    clear: vi.fn(),
  };
}

function portOf() {
  const factors = [{ id: 'f100', label: '100 %', multiplier: '2.6', isBase: true }];
  const supplies = new Map([['m-rosa', { ...material }]]);
  const data: HomeData117 = {
    sessionKey: 'scope',
    dateLabel: 'hoy',
    save: 'local',
    feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
    bouquets: [fromModel117(baseModel)],
    factors,
    season: false,
    supplies: supplies as never,
    photos: new Map(),
  };
  return {
    models: [baseModel],
    items: [material],
    data,
    photos: photosStub(),
    canEdit: true,
    newId: vi.fn(() => 'nuevo-id'),
    save: vi.fn(async (_base: ModelRecord | null, _input: ModelInput) => 'r-1'),
    favorite: vi.fn(async () => undefined),
    leaveRef: { current: null as (() => void) | null },
  };
}

describe('portal protegido y PIN local', () => {
  it('AppLock compone el candado local con el padre en ambos sentidos', () => {
    const html = (outer: boolean, inner: boolean) => renderToStaticMarkup(createElement(AppLock, {
      locked: outer,
      children: createElement(AppLock, {
        locked: inner,
        children: createElement(WebNotice117, null, createElement('p', null, 'Panel ficticio')),
      }),
    }));
    expect(html(false, false)).toContain('Panel ficticio');
    expect(html(false, true)).toBe('');
    expect(html(true, false)).toBe('');
    expect(html(true, true)).toBe('');
  });

  it('el PIN mientras el panel está abierto lo oculta sin perder el borrador', async () => {
    const port = portOf();
    let locked = false;
    await screen.mount(() => createElement(AppLock, {
      locked,
      children: createElement(BouquetEdit117, {
        port, base: baseModel, sizeId: null, close: vi.fn(), saved: vi.fn(),
      }),
    }));
    await click(byTestId(screen.container, 'model-add-line')!);
    await click(byTestId(screen.container, 'model-add-choice-m-rosa-base')!);
    expect(screen.container.querySelector('#k18-panel')).toBeTruthy();
    expect(propsOf(byTestId(screen.container, 'model-qty-0')!)?.value).toBe('2');

    locked = true;
    await screen.redraw();
    await settle();
    expect(screen.container.querySelector('#k18-panel')).toBeNull();
    expect(byTestId(screen.container, 'model-add-done')).toBeNull();

    locked = false;
    await screen.redraw();
    await settle();
    expect(screen.container.querySelector('#k18-panel')).toBeTruthy();
    expect(propsOf(byTestId(screen.container, 'model-qty-0')!)?.value).toBe('2');
  });
});
