// #560: el código viejo no sobrevive a apagar y volver a encender en local; Ajustes y el detalle comparten las
// mismas reglas para mostrar, esperar o copiar el enlace. Datos ficticios.
import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { encodeTrack117 } from '../../../shared/src/domain/tracking117';
import { trackPreviewPhotoKey117 } from './TrackOrder117.web';
import {
  orderExtensions117Enabled,
  orderTrack117,
  saveOrderTrack117,
  saveTrackNew117,
  trackCanShare117,
  trackChoice117,
  trackPending117,
  trackShareLink117,
} from '../order/track117';

describe('seguimiento local y enlaces (#560)', () => {
  it('apagar y encender en local exige un código nuevo y no expone el anterior', async () => {
    const store = new MemoryRecordStore();
    const seed: LocalRecord = {
      entity: 'order',
      id: 'order-1',
      revision: 4,
      lastOpId: 'op-0',
      updatedBy: 'D1',
      seq: 1,
      deleted: false,
      fields: {
        track117: '{"on":true}',
        trackCode117: '0123456789',
        trackSince117: '2026-11-29T05:00:00.000Z',
      },
    };
    await store.applyPullPage([seed], {});
    const transport = {
      push: async () => ({ status: 200, body: { results: [] } }),
      pull: async () => ({ status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [] } }),
    } as unknown as ConstructorParameters<typeof SyncEngine>[1];
    let opSeq = 0;
    const engine = new SyncEngine(store, transport, { deviceId: 'device-1', deviceCode: 'L0' }, () => `op-next-${++opSeq}`);

    await engine.update('order', 'order-1', { track117: '{"on":false}' });
    await engine.update('order', 'order-1', { track117: '{"on":true}' });
    const saved = await store.getRecord('order', 'order-1');
    expect(saved?.fields.trackCode117).toBeUndefined();
    expect(saved?.fields.trackSince117).toBeUndefined();

    const track = orderTrack117(saved!.fields, null, new Date());
    expect(track.on).toBe(true);
    expect(track.code).toBeNull();
    expect(trackCanShare117(track)).toBe(false);
    expect(trackPending117(track)).toBe(true);
    expect(trackShareLink117('https://taller.example', track)).toBeNull();
  });

  it('comparte helpers de elección y enlace entre Ajustes y detalle', () => {
    expect(trackChoice117(true, 'aa'.repeat(16))).toEqual({ on: true, photoKey: 'aa'.repeat(16) });
    expect(trackChoice117(false, null)).toEqual({ on: false });
    const ready = { on: true, code: '0123456789' };
    expect(trackCanShare117(ready)).toBe(true);
    expect(trackPending117(ready)).toBe(false);
    expect(trackShareLink117('https://taller.example/', ready)).toBe('https://taller.example/seguimiento#acceso=0123456789');
    expect(trackCanShare117({ on: false, code: '0123456789' })).toBe(false);
    expect(trackShareLink117('https://taller.example', { on: false, code: '0123456789' })).toBeNull();
  });

  it('sin EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED true no encola escrituras track', async () => {
    const previous = process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
    delete process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
    try {
      expect(orderExtensions117Enabled()).toBe(false);
      await expect(saveOrderTrack117(
        {} as unknown as Parameters<typeof saveOrderTrack117>[0],
        () => true,
        {} as unknown as Parameters<typeof saveOrderTrack117>[2],
        { on: true },
      )).rejects.toThrow();
      await expect(saveTrackNew117(
        {} as unknown as Parameters<typeof saveTrackNew117>[0],
        () => true,
        { on: false, recipientDays: 30, revision: 1 },
        true,
      )).rejects.toThrow();
    } finally {
      if (previous === undefined) delete process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
      else process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = previous;
    }
  });

  it('la vista previa usa la misma guarda de foto activa y opt-in que el Worker', () => {
    const photo = 'aa'.repeat(16);
    const allowed = new Set([photo]);
    const fields = { state: 'en_produccion', modality: 'envio', track117: encodeTrack117({ on: true, photoKey: photo }) };
    expect(trackPreviewPhotoKey117(fields, allowed)).toBe(photo);
    expect(trackPreviewPhotoKey117({ ...fields, state: 'pendiente_anticipo' }, allowed)).toBeNull();
    expect(trackPreviewPhotoKey117({ ...fields, state: 'cancelado' }, allowed)).toBeNull();
    expect(trackPreviewPhotoKey117({ ...fields, state: 'entregado' }, allowed)).toBeNull();
    expect(trackPreviewPhotoKey117({ ...fields, track117: encodeTrack117({ on: false, photoKey: photo }) }, allowed)).toBeNull();
    expect(trackPreviewPhotoKey117(fields, new Set())).toBeNull();
  });

  it('solo EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED exactamente true activa las escrituras de seguimiento', () => {
    const previous = process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
    try {
      for (const value of ['false', '1', 'TRUE', '']) {
        process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = value;
        expect(orderExtensions117Enabled()).toBe(false);
      }
      process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = 'true';
      expect(orderExtensions117Enabled()).toBe(true);
    } finally {
      if (previous === undefined) delete process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
      else process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = previous;
    }
  });
});
