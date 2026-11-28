import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type Operation } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import { push } from '../src/sync';
import { clientFields, deviceOf, materialFields, newClient, quoteFields, quotePriceFields, serverRecord } from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

describe('protocolo v1 contra el Worker', () => {
  it('fusiona por campo los cambios de dos dispositivos sobre el mismo material', async () => {
    const a = await newClient();
    const b = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields({ name: 'Rosa ficticia', packagePriceCents: 1500, recipeUnit: 'tallo' }));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.update('material', material, { packagePriceCents: 1700 });
    await b.engine.update('material', material, { recipeUnit: 'paquete' });
    expect((await a.engine.sync()).state).toBe('synced');
    expect((await b.engine.sync()).state).toBe('synced');
    await a.engine.sync();
    const expected = materialFields({ name: 'Rosa ficticia', packagePriceCents: 1700, recipeUnit: 'paquete' });
    expect((await a.store.getRecord('material', material))?.fields).toEqual(expected);
    expect((await b.store.getRecord('material', material))?.fields).toEqual(expected);
  });

  it('acepta varias ediciones sin conexión de la misma cotización sin conflicto consigo misma', async () => {
    const a = await newClient();
    const quote = id('quo');
    await a.engine.create('quote', quote, quoteFields(a, 100000));
    await a.engine.update('quote', quote, quotePriceFields(120000));
    await a.engine.update('quote', quote, { title: 'segunda edición' });
    await a.engine.update('quote', quote, quotePriceFields(125000));
    const report = await a.engine.sync();
    expect(report).toMatchObject({ state: 'synced', conflicts: 0, pending: 0 });
    expect(JSON.parse((await serverRecord('quote', quote))?.fields ?? '{}')).toEqual(quoteFields(a, 125000, { title: 'segunda edición' }));
  });

  it('marca conflicto cuando otra cuenta cambió la cotización antes', async () => {
    const a = await newClient();
    const b = await newClient();
    const quote = id('quo');
    await a.engine.create('quote', quote, quoteFields(a, 100000));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.update('quote', quote, quotePriceFields(110000));
    await b.engine.update('quote', quote, quotePriceFields(130000));
    await a.engine.sync();
    const report = await b.engine.sync();
    expect(report.conflicts).toBe(1);
    const [conflict] = await b.store.listConflicts();
    expect(conflict?.current.fields.finalPriceCents).toBe(110000);
    expect((await b.store.getRecord('quote', quote))?.fields.finalPriceCents).toBe(110000);
  });

  it('un reintento tras perder la respuesta no aplica dos veces la operación', async () => {
    const a = await newClient();
    const quote = id('quo');
    await a.engine.create('quote', quote, quoteFields(a, 100000));
    a.transport.faults = { beforeSend: 0, afterResponse: 1 };
    expect((await a.engine.sync()).state).toBe('offline');
    a.transport.faults = { beforeSend: 0, afterResponse: 0 };
    expect((await a.engine.sync()).state).toBe('synced');
    expect((await serverRecord('quote', quote))?.revision).toBe(1);
    const applied = await env.DB.prepare('SELECT COUNT(*) AS n FROM applied_ops WHERE entity_id = ?').bind(quote).first<{ n: number }>();
    expect(applied?.n).toBe(1);
  });

  it('respeta UNIQUE(order.quote_id): la segunda conversión recibe el pedido existente como conflicto', async () => {
    const a = await newClient();
    const b = await newClient();
    const quote = id('quo');
    await a.engine.create('quote', quote, quoteFields(a, 90000));
    await a.engine.sync();
    await b.engine.sync();
    const orderA = id('ord');
    const orderB = id('ord');
    await a.engine.createOrder(orderA, { quoteId: quote, state: 'nuevo' });
    await b.engine.createOrder(orderB, { quoteId: quote, state: 'nuevo' });
    await a.engine.sync();
    const report = await b.engine.sync();
    expect(report.conflicts).toBe(1);
    expect((await b.store.getRecord('order', orderB))?.deleted).toBe(true);
    expect((await b.store.getRecord('order', orderA))?.deleted).toBe(false);
    // The conflict stays visible next to the local tombstone of the order the server never stored (N1).
    const conflicts = await b.store.listConflicts();
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]?.current.id).toBe(orderA);
  });

  it('conserva dos anticipos registrados sin conexión en cuentas distintas y bloquea una doble reversa', async () => {
    const a = await newClient();
    const b = await newClient();
    const quote = id('quo');
    const order = id('ord');
    await a.engine.create('quote', quote, quoteFields(a, 90000));
    await a.engine.createOrder(order, { quoteId: quote, state: 'nuevo' });
    await a.engine.sync();
    await b.engine.sync();
    const payA = id('pay');
    const payB = id('pay');
    await a.engine.appendPayment(payA, { orderId: order, amountCents: 30000, reference: payA });
    await b.engine.appendPayment(payB, { orderId: order, amountCents: 20000, reference: payB });
    await a.engine.sync();
    await b.engine.sync();
    const paid = await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?").bind(order).first<{ n: number }>();
    expect(paid?.n).toBe(2);
    await a.engine.sync();
    await a.engine.appendPayment(id('rev'), { orderId: order, amountCents: -20000, reverses: payB });
    await b.engine.appendPayment(id('rev'), { orderId: order, amountCents: -20000, reverses: payB });
    await a.engine.sync();
    expect((await b.engine.sync()).conflicts).toBe(1);
    expect(await b.store.listConflicts()).toHaveLength(1);
  });

  it('el borrado gana: una edición o un pago posterior sobre lo borrado se rechaza', async () => {
    const a = await newClient();
    const b = await newClient();
    const quote = id('quo');
    const order = id('ord');
    await a.engine.create('quote', quote, quoteFields(a, 90000));
    await a.engine.createOrder(order, { quoteId: quote, state: 'nuevo' });
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.remove('order', order);
    await b.engine.update('order', order, { state: 'confirmado' });
    const payment = id('pay');
    await b.engine.appendPayment(payment, { orderId: order, amountCents: 10000, reference: payment });
    await a.engine.sync();
    const report = await b.engine.sync();
    expect(report.gone).toBe(2);
    expect((await b.store.getRecord('order', order))?.deleted).toBe(true);
    expect((await b.store.getRecord('payment', payment))?.deleted).toBe(true);
    expect((await serverRecord('order', order))?.deleted_at).not.toBeNull();
  });

  it('fusiona clientes en sentidos opuestos hacia el más antiguo y registra el borrado sin datos', async () => {
    const a = await newClient();
    const b = await newClient();
    const older = id('cli');
    const newer = id('cli');
    await a.engine.create('client', older, clientFields(a, { name: 'Cliente ficticio A', phone: '+525550000001' }));
    await a.engine.create('client', newer, clientFields(a, { name: 'Cliente ficticio B', phone: '+525550000001' }));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.acceptMerge(older, newer);
    await b.engine.acceptMerge(newer, older);
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.sync();
    expect((await serverRecord('client', older))?.deleted_at).toBeNull();
    expect((await serverRecord('client', newer))?.deleted_at).not.toBeNull();
    expect((await a.store.getRecord('client', newer))?.deleted).toBe(true);
    expect((await b.store.getRecord('client', newer))?.deleted).toBe(true);

    await a.engine.remove('client', older);
    await a.engine.sync();
    const keys = await env.KV.list({ prefix: 'erasure/' });
    const entries = await Promise.all(keys.keys.map(async (key) => JSON.parse((await env.KV.get(key.name)) ?? '{}')));
    const entry = entries.find((value) => value.id === older);
    expect(Object.keys(entry ?? {}).sort()).toEqual(['at', 'entity', 'id']);
    expect(JSON.parse((await serverRecord('client', older))?.fields ?? '{"x":1}')).toEqual({});
  });

  it('un rechazo por validación trae el estado del servidor y descartarlo restaura la vista local (A11)', async () => {
    const a = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields({ notes: 'corta' }));
    await a.engine.sync();
    await a.engine.update('material', material, { notes: 'x'.repeat(501) });
    const report = await a.engine.sync();
    expect(report.failed).toBe(1);
    const [failed] = await a.store.listFailed();
    expect(failed?.reason).toBe('bad_fields:notes:texto');
    expect(failed?.record?.fields.notes).toBe('corta');
    await a.engine.discardFailed(failed?.op.opId ?? '');
    expect((await a.store.getRecord('material', material))?.fields.notes).toBe('corta');
    expect(await a.store.listFailed()).toEqual([]);
    expect((await a.engine.sync()).state).toBe('synced');
  });

  it('descartar un rechazo no regresa la vista a una versión vieja del registro (N2)', async () => {
    const a = await newClient();
    const b = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields({ name: 'Original', notes: 'corta' }));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.update('material', material, { notes: 'x'.repeat(501) });
    expect((await a.engine.sync()).failed).toBe(1);
    await b.engine.update('material', material, { name: 'Editado por B' });
    await b.engine.sync();
    await a.engine.sync();
    const [failed] = await a.store.listFailed();
    await a.engine.discardFailed(failed?.op.opId ?? '');
    expect((await a.store.getRecord('material', material))?.fields.name).toBe('Editado por B');
    expect((await a.engine.sync()).state).toBe('synced');
    expect((await a.store.getRecord('material', material))?.fields.name).toBe('Editado por B');
  });

  it('rechaza un folio fuera del formato sin romper el push (N4)', async () => {
    const a = await newClient();
    const quote = id('quo');
    await a.engine.create('quote', quote, quoteFields(a));
    await a.engine.sync();
    const order = (folio: string): Operation => ({
      opId: crypto.randomUUID(),
      deviceId: a.link.deviceId,
      entity: 'order',
      entityId: id('ord'),
      kind: 'create',
      fields: { quoteId: quote, state: 'nuevo', folio },
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
    });
    for (const folio of [`${a.link.deviceCode}-${'1'.repeat(60)}`, `${a.link.deviceCode}-12%-0001`, `${a.link.deviceCode}-12_-0001`]) {
      const outcome = await push(env, deviceOf(a), [order(folio)], new QueryBudget());
      expect(outcome.results[0], folio).toMatchObject({ status: 'invalid', reason: 'bad_folio' });
    }
  });

  it('acepta un folio repetido con sufijo y lo marca para revisión', async () => {
    const a = await newClient();
    const quote1 = id('quo');
    const quote2 = id('quo');
    await a.engine.create('quote', quote1, quoteFields(a));
    await a.engine.create('quote', quote2, quoteFields(a, 2000));
    const first = id('ord');
    await a.engine.createOrder(first, { quoteId: quote1, state: 'nuevo' });
    await a.engine.sync();
    // Simulates app data restored from an old backup: the local folio counter goes back.
    await a.store.setMeta({ folioLocalHigh: '0', folioServerHigh: '0' });
    const second = id('ord');
    await a.engine.createOrder(second, { quoteId: quote2, state: 'nuevo' });
    await a.engine.sync();
    const firstFolio = (await a.store.getRecord('order', first))?.fields.folio;
    const secondRecord = await a.store.getRecord('order', second);
    expect(secondRecord?.fields.folio).toBe(`${firstFolio}-B`);
    expect(secondRecord?.fields.folioReview).toBe(1);
  });
});
