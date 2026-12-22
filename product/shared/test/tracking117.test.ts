import { describe, expect, it } from 'vitest';
import { FULL_RIGHTS, type AccountRights } from '../src/domain/accounts';
import { PERSONAL_FIELDS } from '../src/domain/dictionary';
import { ORDER_STATES, type OrderState } from '../src/domain/order';
import {
  TRACK_CODE_ALPHABET117,
  TRACK_DAY_MS117,
  allowedTrackPhoto117,
  buildPublicTrack117,
  checkStageMove117,
  checkTrackNewSwitch117,
  checkTrackWrite117,
  encodeTrack117,
  findOrderByFolio117,
  generateTrackCode117,
  newOrderTrack117,
  normalizeFolio117,
  normalizeTrackCode117,
  readTrack117,
  sameTrackCode117,
  shiftNames117,
  trackEndedAt117,
  trackExpired117,
  trackExpiredAt117,
  trackOpen117,
  trackOrderActive117,
  trackPhotoKey117,
  trackPhotoSources117,
  trackPublicPhotoKey117,
  trackStage117,
  trackSteps117,
  trackSwitch117,
  trackTarget117,
  type TrackOrder117,
} from '../src/domain/tracking117';
import type { Fields } from '../src/protocol/types';

// #561 (change connect-workshop-order-tracking-web-v117): domain of the public tracking. Fictitious data only.

const PEDIDOS: AccountRights = { role: 'colaboradora', permissions: ['pedidos'] };
const CATALOGO: AccountRights = { role: 'colaboradora', permissions: ['catalogo'] };
const NADA: AccountRights = { role: 'colaboradora', permissions: [] };

const SHARE = 'a'.repeat(32);
const REFERENCE = 'b'.repeat(32);
const OTHER = 'c'.repeat(32);
const NOW = '2026-12-18T18:00:00.000Z';
const CODE = 'B2C3D4F5G6';

/** A counter as random source: each call fills with 0, 1, 2… so the codes are predictable in tests. */
function counter(start = 0) {
  let next = start;
  return (bytes: Uint8Array) => {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = next++ % 256;
    return bytes;
  };
}

function order(patch: Fields = {}): Fields {
  return {
    folio: 'D3-0142', description: 'Ramo ficticio de rosas', state: 'en_produccion', modality: 'envio',
    deliveryDate: '2026-12-20', shiftId: 'turno-manana', deliveryTime: '10:30',
    totalCents: 85_000, itemsCents: 80_000, shippingCents: 5_000,
    recipientName: 'Destinataria ficticia', recipientPhone: '5550000000', address: 'Calle ficticia 1',
    addressRefs: 'Portón ficticio', cardMessage: 'Dedicatoria ficticia', notes: 'Nota ficticia', clientId: 'cliente-ficticio',
    receiverName: 'Recibió ficticia', receiverRelation: 'Vecina', imageKeys: JSON.stringify([REFERENCE]), imageNotes: '{}',
    cancelOutcome: 'reembolso', cancelNote: 'Acuerdo ficticio', createdBy: 'uid-ficticio', deliveryCapturedBy: 'uid-ficticio',
    track117: encodeTrack117({ on: true, photoKey: SHARE }), trackCode117: CODE, trackSince117: '2026-12-17T18:00:00.000Z',
    ...patch,
  };
}

/** The order without some fields (a patch cannot hold undefined). */
function without(...keys: string[]): Fields {
  const fields = order();
  for (const key of keys) delete fields[key];
  return fields;
}

const tracked = (patch: Fields = {}, rest: Partial<TrackOrder117> = {}): TrackOrder117 => ({ fields: order(patch), deleted: false, endedAt: null, ...rest });

describe('trackStage117', () => {
  it('uses the v1.17 labels by modality', () => {
    const envio = ['Aceptada · Falta apartar', 'Apartado', 'En preparación', 'Listo', 'En camino', 'Entregado', 'Pedido cancelado'];
    expect(ORDER_STATES.map((s) => trackStage117(s, 'envio'))).toEqual(envio);
    expect(trackStage117('listo', 'recoleccion')).toBe('Listo para recoger');
    expect(trackStage117('entregado', 'recoleccion')).toBe('Recogido');
    expect(trackStage117('cancelado', 'recoleccion')).toBe('Pedido cancelado');
    expect(trackStage117('pendiente_anticipo', 'recoleccion')).toBe('Aceptada · Falta apartar');
  });

  it('never shows «En camino» for a pickup', () => {
    expect(trackStage117('en_camino', 'recoleccion')).toBe('Listo para recoger');
    expect(trackSteps117('en_camino', 'recoleccion').map((s) => s.label)).not.toContain('En camino');
  });

  it('never shows a quote stage', () => {
    const labels = ORDER_STATES.flatMap((s) => [trackStage117(s, 'envio'), trackStage117(s, 'recoleccion')]);
    for (const quoteStage of ['Cotización', 'Cotización aún no aceptada', 'Cotización vencida · Pide al taller que la actualice']) {
      expect(labels).not.toContain(quoteStage);
    }
  });
});

describe('trackSteps117', () => {
  it('marks done, now and pending for a delivery', () => {
    expect(trackSteps117('listo', 'envio')).toEqual([
      { label: 'Aceptada · Falta apartar', status: 'hecho' },
      { label: 'Apartado', status: 'hecho' },
      { label: 'En preparación', status: 'hecho' },
      { label: 'Listo', status: 'ahora' },
      { label: 'En camino', status: 'pendiente' },
      { label: 'Entregado', status: 'pendiente' },
    ]);
  });

  it('has five steps for a pickup, the last one «Recogido»', () => {
    const steps = trackSteps117('entregado', 'recoleccion');
    expect(steps).toHaveLength(5);
    expect(steps.at(-1)).toEqual({ label: 'Recogido', status: 'ahora' });
    expect(steps.slice(0, 4).every((s) => s.status === 'hecho')).toBe(true);
  });

  it('shows only the cancellation, never how far it got', () => {
    expect(trackSteps117('cancelado', 'envio')).toEqual([{ label: 'Pedido cancelado', status: 'ahora' }]);
  });

  it('has exactly one current step in every state', () => {
    for (const state of ORDER_STATES) {
      for (const modality of ['envio', 'recoleccion'] as const) {
        expect(trackSteps117(state, modality).filter((s) => s.status === 'ahora')).toHaveLength(1);
      }
    }
  });
});

describe('checkStageMove117', () => {
  it('needs «pedidos»', () => {
    expect(checkStageMove117(NADA, 'confirmado', 'en_produccion', 'envio')).toBe('sin_permiso');
    expect(checkStageMove117(CATALOGO, 'confirmado', 'en_produccion', 'envio')).toBe('sin_permiso');
    expect(checkStageMove117(PEDIDOS, 'confirmado', 'en_produccion', 'envio')).toBeNull();
    expect(checkStageMove117(FULL_RIGHTS, 'confirmado', 'en_produccion', 'envio')).toBeNull();
  });

  it('follows the order transitions', () => {
    expect(checkStageMove117(PEDIDOS, 'listo', 'en_camino', 'envio')).toBeNull();
    expect(checkStageMove117(PEDIDOS, 'listo', 'en_camino', 'recoleccion')).toBe('transicion');
    expect(checkStageMove117(PEDIDOS, 'listo', 'entregado', 'recoleccion')).toBeNull();
    expect(checkStageMove117(PEDIDOS, 'confirmado', 'entregado', 'envio')).toBe('transicion');
    expect(checkStageMove117(PEDIDOS, 'listo', 'en_produccion', 'envio')).toBeNull();
    expect(checkStageMove117(PEDIDOS, 'en_produccion', 'cancelado', 'envio')).toBeNull();
    expect(checkStageMove117(PEDIDOS, 'entregado', 'cancelado', 'envio')).toBe('transicion');
    expect(checkStageMove117(PEDIDOS, 'cancelado', 'confirmado', 'envio')).toBe('transicion');
    expect(checkStageMove117(PEDIDOS, 'listo', 'listo', 'envio')).toBe('transicion');
  });

  it('allows every forward step of each modality in order', () => {
    const forward: Record<'envio' | 'recoleccion', OrderState[]> = {
      envio: ['pendiente_anticipo', 'confirmado', 'en_produccion', 'listo', 'en_camino', 'entregado'],
      recoleccion: ['pendiente_anticipo', 'confirmado', 'en_produccion', 'listo', 'entregado'],
    };
    for (const [modality, path] of Object.entries(forward) as ['envio' | 'recoleccion', OrderState[]][]) {
      for (let i = 1; i < path.length; i += 1) expect(checkStageMove117(PEDIDOS, path[i - 1]!, path[i]!, modality)).toBeNull();
    }
  });
});

describe('switches and targets', () => {
  it('the workshop switch needs «catálogo, precios y reglas»', () => {
    expect(checkTrackNewSwitch117(CATALOGO)).toBeNull();
    expect(checkTrackNewSwitch117(PEDIDOS)).toBe('sin_permiso');
    expect(checkTrackNewSwitch117(FULL_RIGHTS)).toBeNull();
  });

  it('only an order is tracked; a quote follows its order', () => {
    expect(trackTarget117('order')).toBeNull();
    expect(trackTarget117('quote')).toBe('sin_pedido');
    expect(trackTarget117('client')).toBe('sin_pedido');
  });

  it('starts new orders on only with the workshop switch on', () => {
    expect(newOrderTrack117({ trackNew117: true })).toBe('{"on":true}');
    expect(newOrderTrack117({ trackNew117: false })).toBeUndefined();
    expect(newOrderTrack117({})).toBeUndefined();
    expect(newOrderTrack117(null)).toBeUndefined();
  });

  it('reads the switch strictly', () => {
    expect(readTrack117('{"on":true}')).toEqual({ on: true });
    expect(readTrack117(`{"on":false,"photoKey":"${SHARE}"}`)).toEqual({ on: false, photoKey: SHARE });
    expect(readTrack117('{"on":"si"}')).toBeNull();
    expect(readTrack117('{"on":true,"code":"X"}')).toBeNull();
    expect(readTrack117('{"on":true,"photoKey":"../x"}')).toBeNull();
    expect(readTrack117('[true]')).toBeNull();
    expect(readTrack117('no')).toBeNull();
    expect(readTrack117(undefined)).toBeNull();
  });

  it('tells on, off and no change apart', () => {
    expect(trackSwitch117(null, { on: true })).toBe('enciende');
    expect(trackSwitch117({ on: false }, { on: true })).toBe('enciende');
    expect(trackSwitch117({ on: true }, { on: false })).toBe('apaga');
    expect(trackSwitch117({ on: true }, null)).toBe('apaga');
    expect(trackSwitch117({ on: true }, { on: true, photoKey: SHARE })).toBe('igual');
    expect(trackSwitch117(null, { on: false })).toBe('igual');
  });
});

describe('code', () => {
  it('has 10 symbols of the alphabet without vowels or look-alikes', () => {
    expect(TRACK_CODE_ALPHABET117).toHaveLength(30);
    expect(TRACK_CODE_ALPHABET117).not.toMatch(/[AEIOUL]/);
    for (let i = 0; i < 50; i += 1) expect(generateTrackCode117()).toMatch(/^[0-9BCDFGHJKMNPQRSTVWXYZ]{10}$/);
  });

  it('draws again on bytes of 240 or more', () => {
    const fill = (bytes: Uint8Array) => {
      bytes.fill(250);
      bytes[5] = 0;
      bytes[9] = 29;
      return bytes;
    };
    let calls = 0;
    const code = generateTrackCode117((bytes) => (calls++ < 9 ? fill(bytes) : bytes.fill(1)));
    expect(code).toBe('0Z0Z0Z0Z0Z');
  });

  it('gives a new code each time', () => {
    const codes = new Set(Array.from({ length: 200 }, () => generateTrackCode117()));
    expect(codes.size).toBe(200);
  });

  it('normalizes what a person types', () => {
    expect(normalizeTrackCode117('b2c3-d4f5 g6')).toBe(CODE);
    expect(normalizeTrackCode117('B2C3D4F5GO')).toBe('B2C3D4F5G0');
    expect(normalizeTrackCode117('B2C3D4F5GI')).toBe('B2C3D4F5G1');
    expect(normalizeTrackCode117('B2C3D4F5G')).toBeNull();
    expect(normalizeTrackCode117('A2C3D4F5G6')).toBeNull();
    expect(normalizeTrackCode117(42)).toBeNull();
    expect(normalizeTrackCode117('B'.repeat(41))).toBeNull();
  });

  it('compares only well formed codes', () => {
    expect(sameTrackCode117(CODE, CODE)).toBe(true);
    expect(sameTrackCode117(CODE, 'B2C3D4F5G7')).toBe(false);
    expect(sameTrackCode117(undefined, CODE)).toBe(false);
    expect(sameTrackCode117('', '')).toBe(false);
    expect(sameTrackCode117(CODE.toLowerCase(), CODE.toLowerCase())).toBe(false);
  });
});

describe('folio', () => {
  it('reads it without capitals or spaces', () => {
    expect(normalizeFolio117(' d3 - 0142 ')).toBe('D3-0142');
    expect(normalizeFolio117('d3–0142-b')).toBe('D3-0142-B');
    expect(normalizeFolio117('L0-0001')).toBe('L0-0001');
    expect(normalizeFolio117('MA-103')).toBeNull();
    expect(normalizeFolio117('')).toBeNull();
    expect(normalizeFolio117(null)).toBeNull();
  });

  it('finds a live order of the workshop', () => {
    const orders = [{ id: 'a', folio: 'D3-0141' }, { id: 'b', folio: 'D3-0142', deleted: true }, { id: 'c', folio: 'D3-0142' }];
    expect(findOrderByFolio117('d3 0142', orders)?.id).toBeUndefined();
    expect(findOrderByFolio117('d3-0142', orders)?.id).toBe('c');
    expect(findOrderByFolio117('D3-9999', orders)).toBeNull();
    expect(findOrderByFolio117('cualquier cosa', orders)).toBeNull();
  });
});

describe('checkTrackWrite117', () => {
  const base = { rights: PEDIDOS, now: NOW, referenceKeys: new Set([REFERENCE]), allowedPhotos: new Set([SHARE]), fill: counter() };

  it('stores a code and its instant when tracking turns on', () => {
    const result = checkTrackWrite117({ ...base, before: without('track117', 'trackCode117', 'trackSince117'), patch: { track117: '{"on":true}' } });
    expect(result).toEqual({ ok: true, extra: { trackCode117: expect.stringMatching(/^[0-9BCDFGHJKMNPQRSTVWXYZ]{10}$/), trackSince117: NOW } });
  });

  it('stores a code on a create that starts on', () => {
    const result = checkTrackWrite117({ ...base, before: null, patch: { ...without('trackCode117', 'trackSince117'), track117: '{"on":true}' } });
    expect(result.ok && result.extra.trackSince117).toBe(NOW);
  });

  it('stores a new code when turned on again', () => {
    const first = checkTrackWrite117({ ...base, fill: counter(0), before: order({ track117: '{"on":false}' }), patch: { track117: '{"on":true}' } });
    const second = checkTrackWrite117({ ...base, fill: counter(100), before: order({ track117: '{"on":false}' }), patch: { track117: '{"on":true}' } });
    expect(first.ok && second.ok && first.extra.trackCode117 !== second.extra.trackCode117).toBe(true);
    expect(first.ok && first.extra.trackCode117 !== CODE).toBe(true);
  });

  it('keeps the code when turned off or left on', () => {
    expect(checkTrackWrite117({ ...base, before: order(), patch: { track117: '{"on":false}' } })).toEqual({ ok: true, extra: {} });
    expect(checkTrackWrite117({ ...base, before: order(), patch: { track117: `{"on":true,"photoKey":"${SHARE}"}` } })).toEqual({ ok: true, extra: {} });
    expect(checkTrackWrite117({ ...base, before: order(), patch: { track117: null } })).toEqual({ ok: true, extra: {} });
  });

  it('lets a write that does not touch tracking pass', () => {
    expect(checkTrackWrite117({ ...base, rights: NADA, before: order(), patch: { notes: 'otra nota ficticia' } })).toEqual({ ok: true, extra: {} });
  });

  it('refuses a device that sets the code or its instant', () => {
    expect(checkTrackWrite117({ ...base, before: order(), patch: { trackCode117: 'B2C3D4F5G7' } })).toEqual({ ok: false, refusal: 'solo_servidor' });
    expect(checkTrackWrite117({ ...base, before: null, patch: { ...order(), track117: '{"on":true}' } })).toEqual({ ok: false, refusal: 'solo_servidor' });
    expect(checkTrackWrite117({ ...base, before: order(), patch: { trackSince117: NOW } })).toEqual({ ok: false, refusal: 'solo_servidor' });
    expect(checkTrackWrite117({ ...base, before: order(), patch: { trackCode117: null } })).toEqual({ ok: false, refusal: 'solo_servidor' });
  });

  it('refuses an account without «pedidos»', () => {
    expect(checkTrackWrite117({ ...base, rights: CATALOGO, before: order(), patch: { track117: '{"on":false}' } })).toEqual({ ok: false, refusal: 'sin_permiso' });
  });

  it('refuses a malformed switch', () => {
    expect(checkTrackWrite117({ ...base, before: order(), patch: { track117: '{"on":1}' } })).toEqual({ ok: false, refusal: 'track117' });
  });

  it('refuses a reference photo, and a photo the receipt cannot use', () => {
    expect(checkTrackWrite117({ ...base, before: order(), patch: { track117: `{"on":true,"photoKey":"${REFERENCE}"}` } })).toEqual({ ok: false, refusal: 'foto_referencia' });
    expect(checkTrackWrite117({ ...base, before: order(), patch: { track117: `{"on":true,"photoKey":"${OTHER}"}` } })).toEqual({ ok: false, refusal: 'foto_no_permitida' });
    // A reference photo stays refused even when it is also listed as allowed.
    const both = { ...base, allowedPhotos: new Set([SHARE, REFERENCE]) };
    expect(checkTrackWrite117({ ...both, before: order(), patch: { track117: `{"on":true,"photoKey":"${REFERENCE}"}` } })).toEqual({ ok: false, refusal: 'foto_referencia' });
  });

  it('refuses keeping a photo that became a reference photo', () => {
    const before = order({ track117: `{"on":true,"photoKey":"${OTHER}"}` });
    expect(checkTrackWrite117({ ...base, referenceKeys: new Set([OTHER]), before, patch: { track117: `{"on":false,"photoKey":"${OTHER}"}` } }))
      .toEqual({ ok: false, refusal: 'foto_referencia' });
  });
});

describe('trackOpen117', () => {
  it('opens with the current code while on', () => {
    expect(trackOpen117(tracked(), CODE, 30, NOW)).toEqual({ open: true });
  });

  it('does not open with another code, off, deleted or anonymized', () => {
    expect(trackOpen117(tracked(), 'B2C3D4F5G7', 30, NOW)).toEqual({ open: false, why: 'codigo' });
    expect(trackOpen117({ fields: without('trackCode117'), deleted: false, endedAt: null }, CODE, 30, NOW)).toEqual({ open: false, why: 'codigo' });
    expect(trackOpen117(tracked({ track117: '{"on":false}' }), CODE, 30, NOW)).toEqual({ open: false, why: 'apagado' });
    expect(trackOpen117({ fields: without('track117'), deleted: false, endedAt: null }, CODE, 30, NOW)).toEqual({ open: false, why: 'apagado' });
    expect(trackOpen117(tracked({}, { deleted: true }), CODE, 30, NOW)).toEqual({ open: false, why: 'borrado' });
    expect(trackOpen117(tracked({ anonymizedAt: NOW }), CODE, 30, NOW)).toEqual({ open: false, why: 'retirado' });
  });

  it('expires once delivered or cancelled for longer than the retention days', () => {
    const delivered = (endedAt: string | null) => tracked({ state: 'entregado' }, { endedAt });
    expect(trackOpen117(delivered('2026-12-01T18:00:00.000Z'), CODE, 30, NOW)).toEqual({ open: true });
    expect(trackOpen117(delivered('2026-11-18T18:00:00.001Z'), CODE, 30, NOW)).toEqual({ open: true });
    expect(trackOpen117(delivered('2026-11-18T18:00:00.000Z'), CODE, 30, NOW)).toEqual({ open: false, why: 'caducado' });
    expect(trackOpen117(tracked({ state: 'cancelado' }, { endedAt: '2026-11-01T00:00:00.000Z' }), CODE, 30, NOW)).toEqual({ open: false, why: 'caducado' });
    expect(trackOpen117(delivered(null), CODE, 30, NOW)).toEqual({ open: false, why: 'caducado' });
    expect(trackOpen117(delivered('2026-12-17T18:00:00.000Z'), CODE, null, NOW)).toEqual({ open: false, why: 'sin_plazo' });
  });

  it('does not expire an order still in progress, whatever its age', () => {
    expect(trackOpen117(tracked({ state: 'listo' }, { endedAt: '2020-01-01T00:00:00.000Z' }), CODE, 1, NOW)).toEqual({ open: true });
    expect(trackOpen117(tracked({ state: 'listo' }), CODE, null, NOW)).toEqual({ open: true });
  });
});

describe('trackEndedAt117 and trackExpired117', () => {
  const delivered = (patch: Fields = {}): Fields => order({
    state: 'entregado',
    deliveredAt: '2026-11-08T18:00:00.000Z',
    deliveryCapturedAt: '2026-11-08T18:00:00.000Z',
    deliveryCapturedBy: 'uid-ficticio',
    ...patch,
  });
  const receivedLater = JSON.stringify({
    deliveredAt: { v: '2026-11-08T18:00:00.000Z', at: '2026-12-08T18:00:00.000Z' },
  });

  it('takes the later of the phone date and the server receipt', () => {
    expect(trackEndedAt117(delivered(), null)).toBe('2026-11-08T18:00:00.000Z');
    expect(trackEndedAt117(delivered(), receivedLater)).toBe('2026-12-08T18:00:00.000Z');
    const newerPhone = delivered({ deliveredAt: '2026-12-10T18:00:00.000Z' });
    expect(trackEndedAt117(newerPhone, receivedLater)).toBe('2026-12-10T18:00:00.000Z');
    expect(trackEndedAt117(delivered({ deliveredAt: 'ayer' }), null)).toBeNull();
    expect(trackEndedAt117(order(), null)).toBeNull();
  });

  it('expires with the same rule as the server, later receipt included', () => {
    const now = new Date(NOW);
    expect(trackExpiredAt117('2026-11-18T18:00:00.000Z', 30, now.getTime())).toBe(true);
    expect(trackExpiredAt117('2026-11-18T18:00:00.000Z', 30, now.getTime() - 1)).toBe(false);
    expect(trackExpired117(delivered(), 30, now)).toBe(true);
    expect(trackExpired117(delivered(), 30, now, receivedLater)).toBe(false);
    expect(trackExpired117(delivered({ anonymizedAt: NOW }), 30, now, receivedLater)).toBe(true);
    expect(trackExpired117(delivered(), null, now, receivedLater)).toBe(true);
    expect(trackExpired117(order({ state: 'listo' }), 30, now)).toBe(false);
  });
});

describe('buildPublicTrack117', () => {
  const shifts = shiftNames117({ shifts: JSON.stringify([{ id: 'turno-manana', label: 'Mañana', start: '09:00', end: '13:00', weekdays: [1] }]) });

  it('holds only the whitelisted fields', () => {
    const answer = buildPublicTrack117(order(), shifts, new Set([REFERENCE]));
    expect(Object.keys(answer).sort()).toEqual(['brand', 'date', 'description', 'folio', 'modality', 'photo', 'shift', 'stage', 'steps']);
    expect(answer).toMatchObject({
      brand: "MACA D'tallitos florales", folio: 'D3-0142', description: 'Ramo ficticio de rosas', stage: 'En preparación',
      modality: 'Envío', date: '2026-12-20', shift: 'Mañana', photo: true,
    });
  });

  it('carries no money, time, person, note or reference photo', () => {
    const text = JSON.stringify(buildPublicTrack117(order(), shifts, new Set([REFERENCE])));
    for (const key of PERSONAL_FIELDS.order ?? []) {
      const value = order()[key];
      if (typeof value === 'string' && value.length > 3) expect(text).not.toContain(value);
    }
    for (const leak of ['85000', '850', '80000', '5000', '10:30', 'Nota ficticia', 'Acuerdo ficticio', 'reembolso', 'cliente-ficticio', 'uid-ficticio', CODE, SHARE, REFERENCE]) {
      expect(text).not.toContain(leak);
    }
  });

  it('reads the pickup modality and an unknown shift', () => {
    const answer = buildPublicTrack117(order({ modality: 'recoleccion', state: 'listo', shiftId: 'turno-otro' }), shifts);
    expect(answer).toMatchObject({ modality: 'Recogen en tienda', stage: 'Listo para recoger', shift: null });
  });

  it('refuses an order it cannot read', () => {
    expect(() => buildPublicTrack117(order({ state: 'otro' }), shifts)).toThrow();
    expect(() => buildPublicTrack117(order({ folio: null }), shifts)).toThrow();
  });

  it('never offers a reference photo as the chosen one', () => {
    expect(trackPhotoKey117(order())).toBe(SHARE);
    expect(trackPhotoKey117(order({ track117: `{"on":true,"photoKey":"${REFERENCE}"}` }))).toBeNull();
    expect(trackPhotoKey117(order(), new Set([SHARE]))).toBeNull();
    expect(trackPhotoKey117(order({ track117: '{"on":true}' }))).toBeNull();
  });

  it('re-checks the allowed photo against its sources on every read', () => {
    const quote = { shareImage: true, sharePhotoKey: SHARE };
    const model = { photoKey: OTHER };
    const sources = trackPhotoSources117(quote, model);
    expect([...sources].sort()).toEqual([SHARE, OTHER].sort());
    expect(allowedTrackPhoto117(SHARE, sources)).toBe(true);
    expect(allowedTrackPhoto117(OTHER, sources, new Set([OTHER]))).toBe(false);
    expect(trackPhotoKey117(order(), new Set(), sources)).toBe(SHARE);
    expect(trackPhotoKey117(order(), new Set(), new Set([OTHER]))).toBeNull();
    expect(trackPhotoSources117({ shareImage: false, sharePhotoKey: SHARE }, null).size).toBe(0);
    expect(trackPhotoSources117(null, null).size).toBe(0);
  });

  it('caps the free-text description and shares one day constant', () => {
    const long = buildPublicTrack117(order({ description: 'x'.repeat(300) }), new Map());
    expect(long.description).toHaveLength(120);
    expect(TRACK_DAY_MS117).toBe(24 * 60 * 60 * 1000);
  });

  it('reads shift names and ignores a broken list', () => {
    expect(shiftNames117({ shifts: 'no' }).size).toBe(0);
    expect(shiftNames117(null).size).toBe(0);
  });
});

describe('public photo guard F26', () => {
  const shifts = new Map<string, string>();

  it('allows a photo only on an active order with active opt-in and an allowed source', () => {
    expect(trackOrderActive117(order())).toBe(true);
    expect(trackPublicPhotoKey117(order(), new Set(), new Set([SHARE]))).toBe(SHARE);
    expect(buildPublicTrack117(order(), shifts, new Set(), new Set([SHARE])).photo).toBe(true);
  });

  it('never marks or returns a photo for pending —including Falta apartar— cancelled, delivered, expired or empty state', () => {
    for (const state of ['pendiente_anticipo', 'cancelado', 'entregado'] as const) {
      const fields = order({ state });
      expect(trackOrderActive117(fields)).toBe(false);
      expect(trackPublicPhotoKey117(fields, new Set(), new Set([SHARE]))).toBeNull();
      expect(buildPublicTrack117(fields, shifts, new Set(), new Set([SHARE])).photo).toBe(false);
    }
    expect(trackStage117('pendiente_anticipo', 'envio')).toContain('Falta apartar');
    expect(trackOrderActive117(order({ state: 'en_camino', modality: 'recoleccion' }))).toBe(false);
    expect(trackOrderActive117(order({ state: 'en_camino', modality: 'envio' }))).toBe(true);
    expect(trackOrderActive117(order({ anonymizedAt: NOW }))).toBe(false);
  });

  it('requires active opt-in and refuses private/reference sources', () => {
    expect(trackPublicPhotoKey117(order({ track117: `{"on":false,"photoKey":"${SHARE}"}` }), new Set(), new Set([SHARE]))).toBeNull();
    expect(trackPublicPhotoKey117(order({ track117: `{"on":true,"photoKey":"${SHARE}"}` }), new Set(), new Set([OTHER]))).toBeNull();
    expect(trackPublicPhotoKey117(order({ imageKeys: JSON.stringify([SHARE]) }), new Set(), new Set([SHARE]))).toBeNull();
    expect(trackPublicPhotoKey117(order(), new Set([SHARE]), new Set([SHARE]))).toBeNull();
    expect(buildPublicTrack117(order({ track117: `{"on":false,"photoKey":"${SHARE}"}` }), shifts, new Set(), new Set([SHARE])).photo).toBe(false);
  });
});
