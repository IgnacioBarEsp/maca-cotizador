import { describe, expect, it } from 'vitest';
import { defaultDates547, encodeDates547 } from '../src/domain/dates117';
import { SEED_SETTINGS, SETTING_ID } from '../src/domain/seed';
import { SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';

function offlineTransport(): Transport {
  return {
    async push() {
      throw new Error('offline');
    },
    async pull() {
      throw new Error('offline');
    },
  };
}

async function engineFixture() {
  const store = new MemoryRecordStore();
  let next = 0;
  const engine = new SyncEngine(store, offlineTransport(), { deviceId: 'dev-547', deviceCode: 'D7' }, () => `op-${++next}`);
  await store.applyPullPage(
    [{
      entity: 'setting',
      id: SETTING_ID,
      revision: 1,
      lastOpId: null,
      updatedBy: null,
      seq: 1,
      deleted: false,
      fields: { ...SEED_SETTINGS },
    }],
    {},
  );
  return { store, engine };
}

const dates = () => encodeDates547({ ...defaultDates547(), enabled: true });

describe('#547 cadena de operaciones pendientes de setting', () => {
  it('depositPercent → dates117 encadena a la última operación pendiente', async () => {
    const { engine } = await engineFixture();
    const deposit = await engine.update('setting', SETTING_ID, { depositPercent: 40 });
    const datesOp = await engine.update('setting', SETTING_ID, { dates117: dates() });
    expect(datesOp.baseRevision).toBe(1);
    expect(datesOp.prevOpId).toBe(deposit.opId);
  });

  it('precios → noDeliveryDates encadena a precios, no a una operación de fechas vieja', async () => {
    const { engine } = await engineFixture();
    const oldDates = await engine.update('setting', SETTING_ID, { dates117: dates() });
    const prices = await engine.update('setting', SETTING_ID, { pricingMode: 'factor' });
    const closed = await engine.update('setting', SETTING_ID, { noDeliveryDates: JSON.stringify(['2026-12-25']) });
    expect(closed.prevOpId).toBe(prices.opId);
    expect(closed.prevOpId).not.toBe(oldDates.opId);
  });

  it('shelf117 → dates117 encadena a shelf117', async () => {
    const { engine } = await engineFixture();
    const shelf = await engine.update('setting', SETTING_ID, {
      shelf117: JSON.stringify({ v: 1, modes: [], counts: [[1000, 'rose|tallo', 250]], bought: [] }),
    });
    const datesOp = await engine.update('setting', SETTING_ID, { dates117: dates() });
    expect(datesOp.prevOpId).toBe(shelf.opId);
  });
});
