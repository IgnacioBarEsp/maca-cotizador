import { describe, expect, it } from 'vitest';
import { defaultDates547, encodeDates547, readDates547 } from '../../../shared/src/domain/dates117';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Conflict } from '../../../shared/src/protocol/store';
import { PROTOCOL_VERSION, type EntityName, type Fields, type Operation, type RemoteRecord } from '../../../shared/src/protocol/types';
import { loadDates547, saveDates547, type Calendar547 } from '../order/dateStore117';
import { assessBook117, startBook117, type Agreed117, type Rules117 } from '../order/bookingRules117';
import { offeredShifts, readOrders } from '../order/repository';
import { UnlinkedTransport } from '../sync/http-transport';
import { datesConflict547, offerDates547 } from './offerDates117';

const datesWith = (id: string, name: string, pct: string) => encodeDates547({
  ...defaultDates547(),
  promos: [{ id, name, from: '2026-12-01', to: '2026-12-31', pct }],
});

function operation(fields: Fields, entity: EntityName = 'setting', entityId = SETTING_ID): Operation {
  return {
    opId: `${entity}-${entityId}-${Object.keys(fields).join('-') || 'vacio'}`,
    deviceId: 'dev-ficticio',
    entity,
    entityId,
    kind: 'update',
    fields,
    baseRevision: 1,
    protocolVersion: PROTOCOL_VERSION,
  };
}

function current(fields: Fields, revision = 2): RemoteRecord {
  return {
    entity: 'setting',
    id: SETTING_ID,
    revision,
    lastOpId: null,
    updatedBy: null,
    seq: revision,
    deleted: false,
    fields,
  };
}

function conflict(op: Operation, server: RemoteRecord): Conflict {
  return { opId: op.opId, op, current: server };
}

describe('promociones ofrecidas con conflictos', () => {
  const local = datesWith('local', 'Local', '10');
  const server = datesWith('servidor', 'Servidor', '20');

  it('un conflicto de otro registro o de otro campo no oculta las promociones locales', () => {
    const quoteConflict = conflict(
      operation({}, 'quote', 'cotizacion-1'),
      { ...current({}), entity: 'quote', id: 'cotizacion-1' },
    );
    expect(datesConflict547([quoteConflict])).toBeNull();
    expect(offerDates547(local, [quoteConflict])?.promos.map(({ id }) => id)).toEqual(['local']);

    const priceConflict = conflict(operation({ factors: '[]' }), current({ factors: '[]' }));
    expect(datesConflict547([priceConflict])).toBeNull();
    expect(offerDates547(local, [priceConflict])?.promos.map(({ id }) => id)).toEqual(['local']);
  });

  it('un conflicto de dates117 ofrece las promociones de la última revisión del servidor', () => {
    const older = conflict(operation({ dates117: local }), current({ dates117: datesWith('viejo', 'Viejo', '5') }, 3));
    const latest = conflict(operation({ dates117: local }), current({ dates117: server }, 5));
    expect(datesConflict547([older, latest])).toBe(latest);
    expect(offerDates547(local, [older, latest])?.promos.map(({ id }) => id)).toEqual(['servidor']);
  });

  it('Fechas guarda un día sin envío que bloquea Apartar y una promoción que queda como oferta manual', async () => {
    const store = new MemoryRecordStore();
    let counter = 0;
    const newId = () => `id-${++counter}`;
    const now = '2026-12-18T12:00:00.000Z';
    const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
    const deps = { store, engine, author: 'local', now: () => now, newId };
    await store.applyPullPage([{
      entity: 'setting', id: SETTING_ID, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false,
      fields: { ...SEED_SETTINGS },
    }], {});
    const base = await loadDates547(deps, () => true);
    const calendar: Calendar547 = {
      dates: {
        ...base.dates,
        promos: [...base.dates.promos, {
          id: 'promo-manual', name: 'Promo manual ficticia', from: '2026-12-20', to: '2026-12-24', pct: '15',
        }],
      },
      closed: [...base.closed, '2026-12-24'],
    };
    const saved = await saveDates547(deps, () => true, base, calendar);
    expect(saved.closed).toEqual(['2026-12-24']);
    expect(saved.dates.promos).toContainEqual({
      id: 'promo-manual', name: 'Promo manual ficticia', from: '2026-12-20', to: '2026-12-24', pct: '15',
    });

    const records = await store.listRecords();
    const orders = readOrders(records);
    expect(orders.noDeliveryDates).toEqual(['2026-12-24']);
    expect(offeredShifts(orders, '2026-12-24')).toEqual([]);
    expect(offeredShifts(orders, '2026-12-22').length).toBeGreaterThan(0);

    const setting = records.find((entry) => entry.entity === 'setting' && entry.id === SETTING_ID)!;
    const rawDates = setting.fields.dates117;
    const offers = offerDates547(typeof rawDates === 'string' ? rawDates : undefined, []);
    expect(offers?.promos.map(({ id }) => id)).toEqual(['promo-manual']);
    expect(readDates547(typeof rawDates === 'string' ? rawDates : undefined)?.promos[0]?.pct).toBe('15');

    const rules: Rules117 = {
      delivery: { shifts: orders.shifts, zones: orders.zones, noDeliveryDates: orders.noDeliveryDates },
      leadHours: 24,
    };
    const agreed: Agreed117 = {
      snapshot: { itemsCents: 1560 }, folio: null, version: 'v1', option: 'b', answeredAt: now,
      name: 'Ramo ficticio', size: '', job: '', channel: 'WhatsApp', percent: 50, photoKey: null,
    };
    const blocked = {
      ...startBook117(agreed, rules, now),
      day: '2026-12-24', buyer: 'Clienta ficticia', ship: true, dest: 'Clienta ficticia',
      addr: 'Calle ficticia 1', zone: 'Centro', fee: '0', amt: '15.60', at: '2026-12-17T10:00', reason: '',
    };
    const denied = assessBook117(blocked, agreed, rules, now);
    expect(denied.warnings).toContain('No hay envíos programados ese día.');
    expect(denied.error).toContain('motivo');
    expect(assessBook117({ ...blocked, reason: 'Autorizado' }, agreed, rules, now).error).toBe('');
  });
});
