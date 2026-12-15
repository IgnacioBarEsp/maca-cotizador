// Lo que la cuenta perdió al restaurar, como lo lee la florista (#262, revisión nube 262a, M1 y m3). Datos ficticios (D-031).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { META, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Operation } from '../../../shared/src/protocol/types';
import { GUARDED_VERBS } from '../flows/contract';
import { readRecovered, recoveredMeta, recoveredSection } from './recovered';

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
    // Sin la versión de la cuenta, todo lo que ella escribe en Ajustes; en #95, también sus turnos (m-B).
    const alone = await storeWith([{ entity: 'setting', id: 'global', deleted: false, fields: settingFields() }]);
    expect(shown(recoveredSection(await readRecovered(alone, now))!.rows[0]!.detail))
      .toBe(['Precios: 100 % ×2.5', 'Anticipo para reservar: 50 %', 'Las cotizaciones valen 7 días',
        'Turno «Mañana»: 9:00 a. m. a 1:00 p. m., sale de lunes a viernes'].join('\n'));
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

// Re-revisión 2 nube 262a (m1, m2, m3). Las de m1 a m3 marcadas «revisor» son las de rerevision2-262a.test.ts.
const prices = (promo: boolean) => JSON.stringify([
  { id: 'base', label: '100 %', multiplier: '2.5', isBase: true, percent: '100', isPromo: false },
  { id: 'p2', label: 'Al 80 %', multiplier: '2', isBase: false, percent: '80', isPromo: promo },
]);
const setting = (o: Record<string, unknown> = {}) => ({ factors: prices(false), pricingMode: 'independent', depositPercent: 50, quoteValidDays: 7, ...o });
const rowOf = async (store: MemoryRecordStore) => recoveredSection(await readRecovered(store, now))!.rows[0]!;
const settingRow = async (lost: Record<string, unknown>, account: Record<string, unknown> = setting()) =>
  rowOf(await storeWith([{ entity: 'setting', id: 'global', deleted: false, fields: lost }], [{ entity: 'setting', id: 'global', fields: account }]));

describe('re-revisión 2 nube 262a: ajustes (m1)', () => {
  it('revisor: un ajuste que solo cambió el anticipo manda a comparar donde se escribe el anticipo, no a Precios y descuentos', async () => {
    const row = await settingRow(setting({ depositPercent: 30 }));
    expect(row.detail).toEqual(['Anticipo para reservar: 30 %']);
    expect(row.datum).toMatch(/Reglas de tus cotizaciones/);
  });

  it('revisor: un ajuste que solo marcó un precio como promoción no se queda sin detalle', async () => {
    const row = await settingRow(setting({ factors: prices(true) }));
    expect(row.detail.length).toBeGreaterThan(0);
  });

  it('la promoción se nombra en su precio, y un cambio de precios manda a Precios y descuentos', async () => {
    const row = await settingRow(setting({ factors: prices(true) }));
    expect(row.detail).toEqual(['Precios: 100 % ×2.5, Al 80 % ×2 (promoción)']);
    expect(row).toMatchObject({ label: 'Precios y descuentos',
      datum: 'Tu cuenta tiene otra versión, en Precios y descuentos: compárala y corrige lo que falte.' });
  });

  it('la fila se llama como el lugar de lo que cambió; precios y reglas a la vez van a Ajustes', async () => {
    const rules = await settingRow(setting({ quoteValidDays: 15 }));
    expect(rules).toMatchObject({ label: 'Reglas de tus cotizaciones', action: 'Quitar la copia de este ajuste' });
    const both = await settingRow(setting({ factors: prices(true), depositPercent: 30 }));
    expect(both).toMatchObject({ label: 'Ajustes', datum: 'Tu cuenta tiene otra versión, en Ajustes: compárala y corrige lo que falte.' });
  });

  it('un ajuste sin nada distinto que ella escriba no pide corregir nada', async () => {
    const section = recoveredSection(await readRecovered(await storeWith(
      [{ entity: 'setting', id: 'global', deleted: false, fields: setting({ leadTimeHours: 12 }) }],
      [{ entity: 'setting', id: 'global', fields: setting() }]), now))!;
    const row = section.rows[0]!;
    expect(row.detail).toEqual([]);
    expect(row.datum).not.toMatch(/corrige/);
    expect(row.datum).toBe('Tu cuenta tiene otra versión; lo que cambió no se escribe en la app, así que no hay nada que corregir.');
    expect(section.intro).toBe('Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono para que lo vuelvas a capturar.');
  });
});

describe('re-revisión 2 nube 262a: lo que «Borrar …» se lleva y la fila no mostraba (m2)', () => {
  it('revisor: un pago muestra su nota', async () => {
    const row = await rowOf(await storeWith([{ entity: 'payment', id: 'p1', deleted: false,
      fields: { orderId: 'o1', amountCents: 35000, method: 'transferencia', effectiveDate: '2026-12-10', note: 'NOTA_DE_PAGO_FICTICIA' } }]));
    expect(row.detail.join('\n')).toContain('NOTA_DE_PAGO_FICTICIA');
    expect(row.detail).toContain('Nota: NOTA_DE_PAGO_FICTICIA');
  });

  it('revisor: un ramo muestra las alternativas de cada línea de su receta', async () => {
    const recipe = JSON.stringify([{ materialId: 'm1', measure: 'unidad', qty: '12', alternatives: ['m2'] }]);
    const row = await rowOf(await storeWith([{ entity: 'model', id: 'r1', deleted: false, fields: { name: 'Ramo ficticio', recipe } }],
      [{ entity: 'material', id: 'm1', fields: { name: 'Rosa ficticia', recipeUnit: 'tallo' } },
        { entity: 'material', id: 'm2', fields: { name: 'Tulipán ficticio', recipeUnit: 'tallo' } }]));
    expect(row.detail.join('\n')).toContain('Tulipán ficticio');
  });

  it('las opciones de una línea van con su nota, y una opción que ya no está se nombra así', async () => {
    const recipe = JSON.stringify([{ materialId: 'm1', measure: 'unidad', qty: '12', alternatives: ['m2', 'm-ya-no'], note: 'NOTA_DE_LINEA' }]);
    const row = await rowOf(await storeWith([{ entity: 'model', id: 'r1', deleted: false, fields: { name: 'Ramo ficticio', recipe } }],
      [{ entity: 'material', id: 'm1', fields: { name: 'Rosa ficticia', recipeUnit: 'tallo' } },
        { entity: 'material', id: 'm2', fields: { name: 'Tulipán ficticio', recipeUnit: 'tallo' } }]));
    expect(shown(row.detail)).toBe('Receta: 12 tallos de Rosa ficticia (opciones: Tulipán ficticio, un insumo que ya no está; NOTA_DE_LINEA)');
  });

  it('revisor: una cotización muestra la descripción que escribió para la clienta', async () => {
    const lines = JSON.stringify([{ type: 'ajuste', label: 'Envoltura', amountCents: 1500, applyFactor: false }]);
    const row = await rowOf(await storeWith([{ entity: 'quote', id: 'q1', deleted: false,
      fields: { title: 'Ramo ficticio', lines, finalPriceCents: 85000, shareDescription: 'DESCRIPCION_COMPARTIDA_FICTICIA' } }]));
    expect(row.detail.join('\n')).toContain('DESCRIPCION_COMPARTIDA_FICTICIA');
  });

  it('una cotización muestra su tamaño, su estado y el texto para la clienta', async () => {
    const lines = JSON.stringify([{ type: 'ajuste', label: 'Envoltura', amountCents: 1500, applyFactor: false }]);
    const row = await rowOf(await storeWith([{ entity: 'quote', id: 'q1', deleted: false, fields: {
      title: 'Ramo ficticio', modelId: 'r1', variantId: 'v-grande', lines, finalPriceCents: 85000, status: 'enviada',
      shareDescription: 'DESCRIPCION_COMPARTIDA_FICTICIA' } }],
    [{ entity: 'model', id: 'r1', fields: { name: 'Ramo de origen', variants: JSON.stringify([{ id: 'v-grande', label: 'Grande', multiplier: '1.5' }]) } }]));
    expect(shown(row.detail)).toBe([
      'Estado: Enviada', 'Del ramo «Ramo de origen», tamaño Grande', 'Receta: Envoltura $15.00', 'Precio $850.00',
      'Texto para la clienta: «DESCRIPCION_COMPARTIDA_FICTICIA»',
    ].join('\n'));
  });

  it('un pedido de envío muestra su zona, y una recolección dice quién recoge', async () => {
    const zones = JSON.stringify([{ id: 'z1', name: 'Zona ficticia', suggestedCents: 5000 }]);
    const shipped = await rowOf(await storeWith([{ entity: 'order', id: 'o1', deleted: false, fields: { ...orderFields, zoneId: 'z1' } }],
      [{ entity: 'setting', id: 'global', fields: settingFields({ zones }) }]));
    expect(shipped.detail).toContain('Envío a DOMICILIO_FICTICIO, zona Zona ficticia; recibe DESTINATARIO_FICTICIO');
    const pickup = await rowOf(await storeWith([{ entity: 'order', id: 'o2', deleted: false, fields: {
      ...orderFields, modality: 'recoleccion', address: undefined, addressRefs: undefined, recipientPhone: undefined,
      pickupByOther: true, recipientName: 'QUIEN_RECOGE' } }]));
    expect(pickup.detail).toContain('Recoge otra persona: QUIEN_RECOGE');
    expect(pickup.detail.join('\n')).not.toMatch(/recibe/);
  });

  it('una ficha muestra por dónde la contacta', async () => {
    const row = await rowOf(await storeWith([{ entity: 'client', id: 'c1', deleted: false,
      fields: { name: 'Clienta ficticia', channel: 'whatsapp', phone: '+525550000001' } }]));
    expect(row.detail).toEqual(['Te contacta por WhatsApp', 'Teléfono 55 5000 0001']);
  });
});

describe('re-revisión 2 nube 262a: antes del primer pull completo tras restaurar (m3)', () => {
  const order = (seq: number) => ({ entity: 'order' as const, id: 'o1', revision: 1, lastOpId: null, updatedBy: 'D1', seq, deleted: false,
    fields: { folio: 'D1-0007', description: 'Ramo ficticio', state: 'confirmado', modality: 'recoleccion', deliveryDate: '2026-12-12', lines: '[]', totalCents: 100, shippingCents: 0 } as never });

  /** A restore answered with 409 and then the pulls in `after`, one per request; a missing one is a 503. */
  async function restoreThen(after: { records: ReturnType<typeof order>[]; hasMore: boolean }[]) {
    const store = new MemoryRecordStore();
    await store.applyPullPage([order(5)], { [META.epoch]: 'copia-1', [META.cursor]: '9' });
    let pulls = 0;
    const transport: Transport = {
      async push() { return { status: 200, body: { epoch: 'copia-2', results: [] } }; },
      async pull() {
        pulls++;
        if (pulls === 1) return { status: 409, body: { error: 'epoch_changed', epoch: 'copia-2', restoredAtSeq: 3 } };
        const page = after[pulls - 2];
        return page ? { status: 200, body: { epoch: 'copia-2', records: page.records, nextCursor: pulls, hasMore: page.hasMore, folioHighWater: 0 } }
          : { status: 503, body: {} } as never;
      },
    };
    const engine = new SyncEngine(store, transport, { deviceId: 'dev-1', deviceCode: 'D1' }, () => crypto.randomUUID());
    await engine.sync();
    return { store, engine, transport };
  }

  it('revisor: sin haber leído la cuenta tras restaurar no afirma «Solo está en este teléfono.» ni ofrece «Borrar pedido»', async () => {
    const { store } = await restoreThen([]);
    const row = await rowOf(store);
    expect(row.datum).not.toBe('Solo está en este teléfono.');
    expect(row.action).not.toBe('Borrar pedido D1-0007');
  });

  it('mientras falte leer la cuenta, la fila lo dice, no ofrece borrar y la introducción no invita a recapturar', async () => {
    const { store } = await restoreThen([]);
    const section = recoveredSection(await readRecovered(store, now))!;
    expect(section.rows[0]).toMatchObject({ datum: 'Falta revisar si tu cuenta lo tiene: conéctate y toca «Guardar todo ahora».', action: null });
    expect(section.intro).toBe('Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono; antes de volver a capturarlo, conéctate para revisar qué tiene tu cuenta.');
  });

  it('un pull cortado a la mitad todavía no cuenta como leer la cuenta', async () => {
    const { store } = await restoreThen([{ records: [], hasMore: true }]);
    expect((await rowOf(store)).action).toBeNull();
  });

  it('tras leer la cuenta completa, lo que no tiene vuelve a decir «Solo está en este teléfono.» y lo que tiene, «otra versión»', async () => {
    const { store, engine, transport } = await restoreThen([]);
    // La siguiente sincronización ya trae la cuenta completa, sin D1-0007.
    transport.pull = async () =>
      ({ status: 200, body: { epoch: 'copia-2', records: [], nextCursor: 3, hasMore: false, folioHighWater: 0 } });
    await engine.sync();
    expect(await rowOf(store)).toMatchObject({ datum: 'Solo está en este teléfono.', action: 'Borrar pedido D1-0007' });

    const kept = await restoreThen([{ records: [order(2)], hasMore: false }]);
    expect(await rowOf(kept.store)).toMatchObject({ action: 'Quitar la copia de pedido D1-0007' });
  });

  it('la lista que cruza un borrado del teléfono (P-13) lleva que falta leer la cuenta', async () => {
    const { store } = await restoreThen([{ records: [], hasMore: false }]);
    const carried = await recoveredMeta(store);
    expect(carried[META.recovered]).toBeDefined();
    expect(carried[META.restorePull]).toBe('1');
  });
});

// Re-revisión 3 nube de #95 (m-B): tras fusionar la ronda 3 de 262a, en #95 los turnos, los días sin envío y las zonas sí
// se escriben en la app. Las marcadas «revisor» son las de app-zz-rr3-95-recovered.test.ts.
describe('re-revisión 3 nube de #95: lo perdido de Días y horas de envío y de Zonas de envío (m-B)', () => {
  const shift = (o: Record<string, unknown> = {}) => ({ id: 'manana', label: 'Mañana', start: '09:00', end: '13:00', weekdays: [1, 2, 3, 4, 5], ...o });
  const delivery = (o: Record<string, unknown> = {}) =>
    setting({ shifts: JSON.stringify([shift()]), noDeliveryDates: JSON.stringify([]), zones: JSON.stringify([]), ...o });
  const lostDelivery = (o: Record<string, unknown>) => settingRow(delivery(o), delivery());
  const zone = JSON.stringify([{ id: 'z1', name: 'Zona Poniente ficticia', suggestedCents: 5500 }]);

  it('revisor: una zona agregada después de la copia se muestra y la fila no dice que no hay nada que corregir', async () => {
    const row = await lostDelivery({ zones: zone });
    expect(row.datum).not.toMatch(/no hay nada que corregir/);
    expect(row.detail.join('\n')).toContain('Zona Poniente ficticia');
  });

  it('revisor: un turno con otras horas y un día sin envío tampoco', async () => {
    const row = await lostDelivery({ shifts: JSON.stringify([shift({ start: '10:00', end: '14:00' })]), noDeliveryDates: JSON.stringify(['2026-12-24']) });
    expect(row.datum).not.toMatch(/no hay nada que corregir/);
    expect(row.detail.length).toBeGreaterThan(0);
  });

  it('una zona se nombra con su costo y la fila manda a Zonas de envío; su acción solo quita la copia', async () => {
    const row = await lostDelivery({ zones: zone });
    expect(shown(row.detail)).toBe('Zona «Zona Poniente ficticia»: $55.00');
    expect(row).toMatchObject({ label: 'Zonas de envío', action: 'Quitar la copia de este ajuste',
      datum: 'Tu cuenta tiene otra versión, en Ajustes › Reglas de tus cotizaciones › Zonas de envío: compárala y corrige lo que falte.' });
  });

  it('un turno se nombra con sus horas y sus días, y un día sin envío con su fecha: la fila manda a Días y horas de envío', async () => {
    const hours = await lostDelivery({ shifts: JSON.stringify([shift({ start: '10:00', end: '14:00' }), shift({ id: 'tarde', label: 'Tarde', start: '16:00', end: '19:00', weekdays: [], off: true })]) });
    expect(shown(hours.detail)).toBe([
      'Turno «Mañana»: 10:00 a. m. a 2:00 p. m., sale de lunes a viernes',
      'Turno «Tarde»: 4:00 a 7:00 p. m., apagado: no se ofrece ningún día',
    ].join('\n'));
    expect(hours).toMatchObject({ label: 'Días y horas de envío', datum: 'Tu cuenta tiene otra versión, en Ajustes › Reglas de tus cotizaciones › Días y horas de envío: compárala y corrige lo que falte.' });
    const dates = await lostDelivery({ noDeliveryDates: JSON.stringify(['2026-12-31', '2026-12-24', '2027-01-01']) });
    expect(shown(dates.detail)).toBe('Días sin envío: 24 de diciembre, 31 de diciembre, 1 de enero de 2027');
    expect(dates.label).toBe('Días y horas de envío');
  });

  it('lo que la copia quitó también se ve: su lista, aunque quede vacía', async () => {
    const account = delivery({ zones: zone, noDeliveryDates: JSON.stringify(['2026-12-24']) });
    const row = await settingRow(delivery(), account);
    expect(shown(row.detail)).toBe(['Días sin envío: ninguno', 'Zonas: ninguna'].join('\n'));
    // Días y zonas a la vez: las dos filas están en Reglas de tus cotizaciones.
    expect(row.label).toBe('Reglas de tus cotizaciones');
  });

  it('con precios también, la fila va a Ajustes; un turno escondido detrás del que lo reemplazó no se muestra', async () => {
    const both = await lostDelivery({ factors: prices(true), zones: zone });
    expect(both.label).toBe('Ajustes');
    const hidden = await lostDelivery({ shifts: JSON.stringify([shift(), shift({ id: 'antes', start: '08:00', weekdays: [], replacedBy: 'manana' })]) });
    expect(hidden.detail).toEqual([]);
    expect(hidden.label).toBe('Ajustes');
  });
});

describe('re-revisión 3 nube 262a: lo que «Borrar …» se lleva y cómo leer la cuenta', () => {
  // m-D: «Más» → «También le dicen» en InsumoScreen sí los escribe; la copia es lo único que los tiene.
  it('un insumo perdido muestra los nombres que escribió en «También le dicen»', async () => {
    const row = await rowOf(await storeWith([{ entity: 'material', id: 'm1', deleted: false, fields: {
      name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 30000, unitsPerPackage: 25,
      synonyms: JSON.stringify(['SINONIMO_FICTICIO_UNO', 'SINONIMO_FICTICIO_DOS']),
    } }]));
    expect(row.detail).toContain('También le dicen: SINONIMO_FICTICIO_UNO, SINONIMO_FICTICIO_DOS');
  });

  it('sin sinónimos, o con una lista que no es lista, no agrega la línea', async () => {
    for (const synonyms of [JSON.stringify([]), 'no es json', JSON.stringify([' ', 3])]) {
      const row = await rowOf(await storeWith([{ entity: 'material', id: 'm1', deleted: false,
        fields: { name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 30000, unitsPerPackage: 25, synonyms } }]));
      expect(row.detail.join('\n')).not.toMatch(/También le dicen/);
    }
  });

  it('el comentario del detalle ya no dice que los sinónimos no se escriben', () => {
    const source = readFileSync(join(__dirname, 'recovered.ts'), 'utf8');
    const comment = source.slice(source.indexOf('export interface RecoveredEntry'), source.indexOf('detail?: string[];'));
    expect(comment).not.toMatch(/synonyms/);
  });

  // Nit: con la contraseña vencida o sin cuenta, «Tu cuenta» dibuja el formulario y no «Guardar todo ahora».
  it('si hay que entrar con la cuenta, la fila sin leer la cuenta nombra «Entrar con mi cuenta», no «Guardar todo ahora»', () => {
    const entry = { entity: 'order' as const, id: 'o1', label: 'Pedido D1-0007', unchecked: true };
    expect(recoveredSection([entry], { signIn: true })!.rows[0]).toMatchObject({
      datum: 'Falta revisar si tu cuenta lo tiene: escribe tu correo y contraseña y toca «Entrar con mi cuenta».', action: null });
    expect(recoveredSection([entry])!.rows[0]!.datum).toBe('Falta revisar si tu cuenta lo tiene: conéctate y toca «Guardar todo ahora».');
  });

  // Nit 1 de la re-revisión 4: con «Esta cuenta es otra» a la vista no se dibuja ni el formulario ni «Guardar todo ahora».
  it('mientras espera la pregunta del cambio de cuenta, la fila sin leer la cuenta nombra esa pregunta y ningún control', () => {
    const entry = { entity: 'order' as const, id: 'o1', label: 'Pedido D1-0007', unchecked: true };
    for (const signIn of [true, false]) {
      const datum = recoveredSection([entry], { signIn, deciding: true })!.rows[0]!.datum;
      expect(datum).toBe('Falta revisar si tu cuenta lo tiene: primero contesta «Esta cuenta es otra», arriba.');
      expect(datum).not.toMatch(/Guardar todo ahora|Entrar con mi cuenta/);
    }
  });

  it('el comentario de recoveredMeta dice que lo perdido es de la cuenta que lo perdió (D-056)', () => {
    const source = readFileSync(join(__dirname, 'recovered.ts'), 'utf8');
    const comment = source.slice(source.indexOf('* The raw list, to carry it'), source.indexOf('export async function recoveredMeta'));
    expect(comment).not.toMatch(/business's data, not one account's/);
    expect(comment).toContain('D-056');
  });

  it('«Tu cuenta» le dice a la sección cuándo dibuja el formulario en vez de «Guardar todo ahora»', () => {
    const screen = readFileSync(join(__dirname, '../ui/DeviceScreen.tsx'), 'utf8');
    expect(screen).toContain('recoveredSection(api.recovered, { signIn: needsLink, deciding: prompt !== null })');
    // P-21: el formulario de entrar se dibuja en su lugar cuando falta la cuenta o se cambia de cuenta.
    expect(screen).toMatch(/\{showSignIn && \(/);
    expect(screen).toMatch(/const showSignIn = \(needsLink \|\| switching\)/);
  });
});
