import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeTrack117 } from '../../../shared/src/domain/tracking117';
import { byTestId, click, settle, webScreen } from '../test/webDom';
import { TrackOrder117 } from './TrackOrder117.web';

const PHOTO = 'a'.repeat(32);

function orderRow() {
  return {
    order: {
      id: 'o-prep', quoteId: 'q-prep', clientId: 'c1', modelId: null, origin: 'propio', description: 'Ramo ficticio', folio: 'D1-0001',
      folioReview: false, itemsCents: 1000, shippingCents: 0, totalCents: 1000, state: 'en_produccion', stateHistory: [],
      modality: 'envio', deliveryDate: '2026-12-20', shiftId: null, deliveryTime: '12:00', createdAt: '2026-12-18T18:00:00Z',
      createdBy: 'u1', pending: false, practice: false, lines: [],
      fields: { folio: 'D1-0001', description: 'Ramo ficticio', state: 'en_produccion', modality: 'envio', deliveryDate: '2026-12-20', track117: encodeTrack117({ on: true, photoKey: PHOTO }), trackCode117: 'B2C3D4F5G6' },
    },
    meta: { buyer: 'Rosa Ficticia' },
    payments: [], paid: 0, balance: 1000, turn: '12:00', stage: 'En preparación', photoKey: null, blocked: false,
  };
}

const screen = webScreen();

describe('TrackOrder117 · vista previa local sin backend (#655)', () => {
  const previous = process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
  beforeEach(() => { process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = 'true'; });
  afterEach(() => {
    vi.unstubAllGlobals();
    if (previous === undefined) delete process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
    else process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = previous;
  });

  it('abre la vista del cliente con la proyección local y sin llamar a las rutas públicas', async () => {
    const fetchSpy = vi.fn(async () => { throw new Error('no debe consultar al backend'); });
    vi.stubGlobal('fetch', fetchSpy);
    const setting = { entity: 'setting', id: 'global', revision: 1, deleted: false, fields: { retentionRecipientDays: 30 } };
    const quote = { entity: 'quote', id: 'q-prep', revision: 1, deleted: false, fields: { shareImage: true, sharePhotoKey: PHOTO } };
    const store = {
      getRecord: vi.fn(async (entity: string, id: string) => {
        if (entity === 'setting' && id === 'global') return setting;
        if (entity === 'quote' && id === 'q-prep') return quote;
        return null;
      }),
      listRecords: vi.fn(async () => [quote]),
    };
    const props = {
      port: { deps: { store } },
      ctx: { data: { workshop: 'taller-ficticio' } },
      photos: { preview: vi.fn(async () => null) },
      current: () => true,
      mutate: vi.fn(async () => true),
      home: vi.fn(),
    };
    await screen.mount(() => createElement(TrackOrder117, { props: props as never, item: orderRow() as never, refresh: vi.fn(), initialOpen: true }));
    await settle(30);
    await click(byTestId(screen.container, 'track-order-preview')!);
    await settle(20);
    const dialog = byTestId(screen.container, 'track-order-dialog');
    expect(dialog).toBeTruthy();
    expect(dialog?.textContent).toContain('En preparación');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
