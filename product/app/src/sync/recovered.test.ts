// Lo que la cuenta perdió al restaurar, como lo lee la florista (#262, revisión nube 262a, M1 y m3). Datos ficticios (D-031).
import { describe, expect, it } from 'vitest';
import { META } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { GUARDED_VERBS } from '../flows/contract';
import { readRecovered, recoveredSection } from './recovered';

const now = new Date('2026-12-11T18:00:00Z');
const guarded = new RegExp(`^(?:${GUARDED_VERBS.join('|')})`);

async function storeWith(recovered: unknown[], records: { entity: 'client' | 'order'; id: string; fields: Record<string, unknown> }[] = []) {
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
