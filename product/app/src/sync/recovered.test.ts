// Lo que la cuenta perdió al restaurar, como lo lee la florista (#262, revisión nube 262a, M1 y m3). Datos ficticios (D-031).
import { describe, expect, it } from 'vitest';
import { META, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Operation } from '../../../shared/src/protocol/types';
import { GUARDED_VERBS } from '../flows/contract';
import { readRecovered, recoveredSection } from './recovered';

const now = new Date('2026-12-11T18:00:00Z');
const guarded = new RegExp(`^(?:${GUARDED_VERBS.join('|')})`);

async function storeWith(recovered: unknown[], records: { entity: Operation['entity']; id: string; fields: Record<string, unknown> }[] = []) {
  const store = new MemoryRecordStore();
  await store.applyPullPage(records.map(({ entity, id, fields }) =>
    ({ entity, id, revision: 1, lastOpId: null, updatedBy: 'D1', seq: 1, deleted: false, fields: fields as never })),
  { [META.recovered]: JSON.stringify(recovered) });
  return store;
}

describe('lo perdido al restaurar (#262)', () => {
  it('una cotización perdida dice para quién era y su precio', async () => {
    const store = await storeWith(
      [{ entity: 'quote', id: 'q1', deleted: false, fields: { title: 'Ramo ficticio', clientId: 'c1', finalPriceCents: 85000 } }],
      [{ entity: 'client', id: 'c1', fields: { name: 'Clienta ficticia' } }],
    );
    const [row] = recoveredSection(await readRecovered(store, now))!.rows;
    expect(row).toMatchObject({ label: 'Cotización «Ramo ficticio»', detail: ['Para Clienta ficticia', 'Precio $850.00'] });
    expect(row!.action).toBe('Borrar cotización «Ramo ficticio»');
  });

  it('una anulación perdida se llama anulación, con su importe sin signo (m3)', async () => {
    const store = await storeWith([{ entity: 'payment', id: 'r1', deleted: false, fields: {
      orderId: 'o1', amountCents: -35000, method: 'efectivo', effectiveDate: '2026-12-08', reverses: 'p1',
    } }], [{ entity: 'order', id: 'o1', fields: { folio: 'D1-0003', description: 'Ramo ficticio' } }]);
    const [row] = recoveredSection(await readRecovered(store, now))!.rows;
    expect(row).toMatchObject({ label: 'Anulación de $350.00', detail: ['Del 8 de diciembre, en efectivo', 'Del pedido D1-0003 · Ramo ficticio'] });
  });

  it('cada fila dice que borra la única copia, con su «Deshacer», y la acción la vigila el contrato de flujos (M1)', async () => {
    const store = await storeWith([
      { entity: 'order', id: 'o1', deleted: false, fields: { folio: 'D1-0007' } },
      { entity: 'client', id: 'c9', deleted: false, fields: { name: 'Clienta ficticia', phone: '+525550000001' } },
      { entity: 'model', id: 'm1', deleted: false, fields: {} },
    ]);
    const rows = recoveredSection(await readRecovered(store, now))!.rows;
    for (const row of rows) {
      expect(row.action).toMatch(guarded);
      expect(row).toMatchObject({ datum: 'Solo está en este teléfono.', tone: 'danger' });
    }
    expect(rows.map(({ action, text, spoken }) => ({ action, text, spoken }))).toEqual([
      { action: 'Borrar pedido D1-0007', text: 'Pedido D1-0007 se borra al salir de aquí.', spoken: 'conservar pedido D1-0007' },
      { action: 'Borrar ficha «Clienta ficticia»', text: 'Ficha «Clienta ficticia» se borra al salir de aquí.', spoken: 'conservar ficha «Clienta ficticia»' },
      { action: 'Borrar este ramo', text: 'Este ramo se borra al salir de aquí.', spoken: 'conservar este ramo' },
    ]);
    expect(rows[1]!.detail).toEqual(['Teléfono 55 5000 0001']);
  });
});

// Re-revisión nube 262a (N1, N2): la copia de este teléfono es la única con esos datos; sin ellos no se puede recapturar.
const NBSP = /\u00a0/g;
const shown = (detail: string[]) => detail.join('\n').replace(NBSP, ' ');
const orderFields = {
  quoteId: 'quote', folio: 'D1-0007', origin: 'propio', description: 'Ramo de prueba', clientId: 'c1',
  lines: JSON.stringify([
    { type: 'material', materialId: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', measure: 'unidad', qty: '12',
      packagePriceCents: 30000, unitsPerPackage: 25, seasonApplied: false, applyFactor: true },
    { type: 'ajuste', label: 'Envoltura ficticia', amountCents: 1500, applyFactor: false },
  ]),
  itemsCents: 1500, shippingCents: 500, totalCents: 2000, state: 'confirmado', stateHistory: '[]',
  modality: 'envio', deliveryDate: '2026-12-12', shiftId: 'manana',
  address: 'DOMICILIO_FICTICIO', addressRefs: 'REFERENCIAS_FICTICIAS', recipientName: 'DESTINATARIO_FICTICIO',
  recipientPhone: '+525550000002', cardMessage: 'MENSAJE_DE_TARJETA_FICTICIO', notes: 'NOTA_FICTICIA',
  createdBy: 'ficticia', createdAt: '2026-12-11T04:00:00Z',
};
const settingFields = (overrides: Record<string, unknown> = {}) => ({
  factors: JSON.stringify([{ id: 'base', label: '100 %', multiplier: '2.5', isBase: true }]),
  depositPercent: 50, leadTimeHours: 24, cancelWindowHours: 48, settleBeforeShipping: true,
  shifts: JSON.stringify([{ id: 'manana', label: 'Mañana', start: '09:00', end: '13:00', weekdays: [1, 2, 3, 4, 5] }]),
  retentionClientMonths: 24, retentionRecipientDays: 90, retentionOpenQuoteDays: 60, quoteValidDays: 7,
  ...overrides,
});

describe('re-revisión nube 262a: todo lo necesario para recapturar (N1)', () => {
  it('un pedido muestra estado, turno, referencias, teléfono de quien recibe, tarjeta, receta, envío y notas', async () => {
    const store = await storeWith([{ entity: 'order', id: 'o1', deleted: false, fields: orderFields }], [
      { entity: 'client', id: 'c1', fields: { name: 'Clienta ficticia' } },
      { entity: 'setting', id: 'global', fields: settingFields() },
    ]);
    const [row] = recoveredSection(await readRecovered(store, now))!.rows;
    expect(row!.detail.map((line) => line.replace(NBSP, ' '))).toEqual([
      '«Ramo de prueba» para Clienta ficticia',
      'Estado: Confirmado',
      'Entrega el 12 de diciembre, turno Mañana',
      'Envío a DOMICILIO_FICTICIO; recibe DESTINATARIO_FICTICIO',
      'Referencias: REFERENCIAS_FICTICIAS',
      'Tel. de quien recibe: 55 5000 0002',
      'Tarjeta: «MENSAJE_DE_TARJETA_FICTICIO»',
      'Receta: 12 tallos de Rosa ficticia · Envoltura ficticia $15.00',
      'Nota: NOTA_FICTICIA',
      'Total $20.00, con envío de $5.00',
    ]);
  });

  it('un ramo muestra su receta con el nombre de cada insumo, de lo perdido o de este teléfono', async () => {
    const recipe = JSON.stringify([
      { materialId: 'm-rosa', measure: 'unidad', qty: '12', alternatives: [] },
      { materialId: 'm-follaje', measure: 'paquete', qty: '0.5', alternatives: [], note: 'NOTA_DE_LINEA' },
      { materialId: 'm-ya-no', measure: 'unidad', qty: '3', alternatives: [] },
    ]);
    const store = await storeWith([
      { entity: 'model', id: 'r1', deleted: false, fields: { name: 'Ramo ficticio', recipe, description: 'DESCRIPCION_FICTICIA', active: true } },
      { entity: 'material', id: 'm-follaje', deleted: false, fields: { name: 'Follaje ficticio', recipeUnit: 'manojo' } },
    ], [{ entity: 'material', id: 'm-rosa', fields: { name: 'Rosa ficticia', recipeUnit: 'tallo' } }]);
    const rows = recoveredSection(await readRecovered(store, now))!.rows;
    const ramo = rows.find((item) => item.entity === 'model')!;
    expect(ramo.action).toBe('Borrar ramo «Ramo ficticio»');
    expect(ramo.detail.map((line) => line.replace(NBSP, ' '))).toEqual([
      'Receta: 12 tallos de Rosa ficticia · 0.5 paquete de Follaje ficticio (NOTA_DE_LINEA) · 3 de un insumo que ya no está',
      'Descripción: DESCRIPCION_FICTICIA',
    ]);
  });

  it('un ramo con una receta de otra forma no se queda sin detalle', async () => {
    const recipe = JSON.stringify([{ materialId: 'm-rosa', quantity: 12 }]);
    const store = await storeWith([{ entity: 'model', id: 'r1', deleted: false, fields: { name: 'Ramo ficticio', recipe } }]);
    const [row] = recoveredSection(await readRecovered(store, now))!.rows;
    expect(row!.detail).toEqual(['Receta: un insumo que ya no está']);
  });

  it('un insumo muestra su tipo, su precio por paquete, sus unidades, la temporada y si se cobra a su precio', async () => {
    const store = await storeWith([{ entity: 'material', id: 'm1', deleted: false, fields: {
      name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 30000, unitsPerPackage: 25,
      seasonPriceCents: 45000, applyFactor: false, active: true, notes: 'NOTA_FICTICIA',
    } }]);
    const [row] = recoveredSection(await readRecovered(store, now))!.rows;
    expect(row!.action).toBe('Borrar flor o insumo «Rosa ficticia»');
    expect(shown(row!.detail)).toBe(['Flor · $300.00 · 25 tallos', 'Temporada: $450.00', 'Se cobra a su precio', 'Nota: NOTA_FICTICIA'].join('\n'));
  });

  it('un ajuste muestra solo los valores que cambió respecto de lo que tiene la cuenta', async () => {
    const store = await storeWith(
      [{ entity: 'setting', id: 'global', deleted: false, fields: settingFields({ depositPercent: 30, quoteValidDays: 15 }) }],
      [{ entity: 'setting', id: 'global', fields: settingFields() }],
    );
    const [row] = recoveredSection(await readRecovered(store, now))!.rows;
    expect(shown(row!.detail)).toBe(['Anticipo para reservar: 30 %', 'Las cotizaciones valen 15 días'].join('\n'));
    // Sin la versión de la cuenta, todo lo que ella escribe en Ajustes.
    const alone = await storeWith([{ entity: 'setting', id: 'global', deleted: false, fields: settingFields() }]);
    expect(shown(recoveredSection(await readRecovered(alone, now))!.rows[0]!.detail))
      .toBe(['Precios: 100 % ×2.5', 'Anticipo para reservar: 50 %', 'Las cotizaciones valen 7 días'].join('\n'));
  });

  it('una cotización muestra su ramo de origen y su receta, además de la clienta y el precio', async () => {
    const lines = JSON.stringify([{ type: 'material', materialId: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo',
      measure: 'paquete', qty: '1', packagePriceCents: 30000, unitsPerPackage: 25, seasonApplied: false, applyFactor: true }]);
    const store = await storeWith(
      [{ entity: 'quote', id: 'q1', deleted: false, fields: { title: 'Ramo ficticio', clientId: 'c1', modelId: 'r1', lines, finalPriceCents: 85000, finalReason: 'MOTIVO_FICTICIO' } }],
      [{ entity: 'client', id: 'c1', fields: { name: 'Clienta ficticia' } }, { entity: 'model', id: 'r1', fields: { name: 'Ramo de origen' } }],
    );
    const [row] = recoveredSection(await readRecovered(store, now))!.rows;
    expect(shown(row!.detail)).toBe(['Para Clienta ficticia', 'Del ramo «Ramo de origen»', 'Receta: 1 paquete de Rosa ficticia', 'Precio $850.00', 'Motivo del precio: MOTIVO_FICTICIO'].join('\n'));
  });
});

describe('re-revisión nube 262a: lo que la cuenta sí tiene, en otra versión (N2)', () => {
  const remote = (entity: Operation['entity'], id: string, seq: number, fields: Operation['fields']) =>
    ({ entity, id, revision: 1, lastOpId: null, updatedBy: 'D1', seq, deleted: false, fields });

  async function restoreWith(local: ReturnType<typeof remote>[], restoredAtSeq: number, backup: ReturnType<typeof remote>[]) {
    const store = new MemoryRecordStore();
    await store.applyPullPage(local, { [META.epoch]: 'copia-1', [META.cursor]: '9' });
    let restored = false;
    const transport: Transport = {
      async push() { return { status: 200, body: { epoch: 'copia-2', results: [] } }; },
      async pull() {
        if (!restored) { restored = true; return { status: 409, body: { error: 'epoch_changed', epoch: 'copia-2', restoredAtSeq } }; }
        return { status: 200, body: { epoch: 'copia-2', records: backup, nextCursor: restoredAtSeq, hasMore: false, folioHighWater: 0 } };
      },
    };
    await new SyncEngine(store, transport, { deviceId: 'dev-1', deviceCode: 'D1' }, () => crypto.randomUUID()).sync();
    return store;
  }

  it('un pedido que sigue en Pedidos con su versión anterior no dice «Solo está en este teléfono.» ni «Borrar pedido»', async () => {
    // D1-0007 existía en la copia (seq 2) y se cambió después (seq 5): la cuenta lo devuelve en su versión anterior.
    const store = await restoreWith([remote('order', 'o1', 5, orderFields)], 3,
      [remote('order', 'o1', 2, { ...orderFields, state: 'pendiente_anticipo' })]);
    expect(await store.getRecord('order', 'o1')).toMatchObject({ deleted: false });
    const section = recoveredSection(await readRecovered(store, now))!;
    const row = section.rows.find((item) => item.id === 'o1')!;
    expect(row).toMatchObject({
      datum: 'Tu cuenta tiene otra versión, en Pedidos: compárala y corrige lo que falte.',
      action: 'Quitar la copia de pedido D1-0007',
      text: 'La copia de pedido D1-0007 se borra al salir de aquí.',
      spoken: 'conservar la copia de pedido D1-0007',
      tone: 'danger',
    });
    expect(row.action).toMatch(guarded);
    expect(section.intro).not.toMatch(/para que lo vuelvas a capturar\.$/);
    // El detalle es el de este teléfono: el estado que la cuenta ya no tiene.
    expect(row.detail).toContain('Estado: Confirmado');
  });

  it('lo que la cuenta no tiene sigue diciendo «Solo está en este teléfono.»', async () => {
    const store = await restoreWith([remote('order', 'o1', 5, orderFields)], 3, []);
    const section = recoveredSection(await readRecovered(store, now))!;
    expect(section.rows[0]).toMatchObject({ datum: 'Solo está en este teléfono.', action: 'Borrar pedido D1-0007' });
    expect(section.intro).toBe('Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono para que lo vuelvas a capturar.');
  });
});
