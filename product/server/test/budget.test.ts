import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type EntityName, type Fields, type Operation, type OperationKind } from '../../shared/src/protocol/types';
import { D1_QUERY_LIMIT, QueryBudget, countingDb } from '../src/db-budget';
import type { Env } from '../src/env';
import { RESERVED_PER_ATTEMPT, push } from '../src/sync';
import { acceptedQuote, confirmOrderFields, orderFields, paymentFields, clientFields, deviceOf, materialFields, newClient, quoteFields, quotePriceFields, type TestClient } from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

function operation(client: TestClient, entity: EntityName, entityId: string, kind: OperationKind, fields: Fields, extra: Partial<Operation> = {}): Operation {
  return { opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION, ...extra };
}

/** D1 statements one op prepares when it is pushed alone, without contention. */
async function statementsFor(client: TestClient, op: Operation, status = 'applied'): Promise<number> {
  const budget = new QueryBudget(1000);
  const scoped = { ...env, DB: countingDb(env.DB, budget) } as Env;
  const outcome = await push(scoped, deviceOf(client), [op], budget);
  expect(outcome.results).toEqual([expect.objectContaining({ status })]);
  return budget.used;
}

// Review A4: Workers Free allows 50 D1 queries per invocation, counting each statement of a batch.
describe('presupuesto de consultas de D1 por petición', () => {
  it('ningún tipo de operación prepara más sentencias por intento que la reserva', async () => {
    const a = await newClient();
    const measured: Record<string, number> = {};
    const run = async (label: string, op: Operation, status?: string) => {
      measured[label] = Math.max(measured[label] ?? 0, await statementsFor(a, op, status));
    };

    const material = id('mat');
    await run('material: crear', operation(a, 'material', material, 'create', materialFields()));
    await run('material: editar', operation(a, 'material', material, 'update', { packagePriceCents: 1700 }));
    await run('material: rechazo por validación', operation(a, 'material', material, 'update', { notes: 'x'.repeat(501) }), 'invalid');
    const repeated = operation(a, 'material', material, 'update', { recipeUnit: 'tallo' });
    await run('material: editar', repeated);
    await run('duplicado', repeated, 'duplicate');

    const older = id('cli');
    const newer = id('cli');
    await run('cliente: crear', operation(a, 'client', older, 'create', clientFields(a, { name: 'Cliente ficticio A', phone: '+525550000001' })));
    await run('cliente: crear', operation(a, 'client', newer, 'create', clientFields(a, { name: 'Cliente ficticio B', phone: '+525550000001' })));
    await run('cliente: fusionar', operation(a, 'client', older, 'accept_merge', { otherClientId: newer }));
    await run('cliente: borrar', operation(a, 'client', older, 'delete', {}));

    const quote1 = id('quo');
    const quote2 = id('quo');
    await run('cotización: crear', operation(a, 'quote', quote1, 'create', quoteFields(a), { baseRevision: 0, prevOpId: null }));
    await run('cotización: crear', operation(a, 'quote', quote2, 'create', quoteFields(a, 2000), { baseRevision: 0, prevOpId: null }));
    await run('cotización: editar', operation(a, 'quote', quote1, 'update', quotePriceFields(1100), { baseRevision: 1, prevOpId: null }));
    await run('cotización: enviar', operation(a, 'quote', quote1, 'update', {
      status: 'enviada', clientId: id('cli'), sentAt: '2026-11-26T19:00:00Z', validUntil: '2026-11-29',
    }, { baseRevision: 2, prevOpId: null }));
    await run('cotización: rechazo tras el envío', operation(a, 'quote', quote1, 'update', {
      title: 'Ramo ficticio editado',
    }, { baseRevision: 3, prevOpId: null }), 'invalid');

    const folio = `${a.link.deviceCode}-0001`;
    const order1 = id('ord');
    const order2 = id('ord');
    const counter = quoteFields(a, 1000, { entry: 'mostrador', status: 'aceptada', acceptedAt: '2026-11-13T18:00:00Z' });
    const counterId = id('quo');
    await run('pedido: venta en tienda con anticipo', operation(a, 'order', order1, 'create', orderFields(a, counterId, counter, { folio, state: 'confirmado' }), {
      counterQuote: { fields: counter, baseRevision: 0 },
      initialPayment: { id: id('pay'), fields: paymentFields(a, order1, 250) },
    }));
    const properId = id('quo');
    const accepted = await acceptedQuote(a, properId);
    await a.engine.sync();
    await run('pedido: crear con folio repetido', operation(a, 'order', order2, 'create', orderFields(a, properId, accepted, { folio })));
    await run('pedido: editar', operation(a, 'order', order2, 'update', confirmOrderFields(a), { baseRevision: 1, prevOpId: null }));

    const payment = id('pay');
    await run('pago: anexar', operation(a, 'payment', payment, 'append', paymentFields(a, order1, 30000)));
    await run('pago: reversa', operation(a, 'payment', id('rev'), 'append', paymentFields(a, order1, -30000, { reverses: payment })));
    await run('pedido: borrar', operation(a, 'order', order2, 'delete', {}));

    const worst = Math.max(...Object.values(measured));
    expect(worst, JSON.stringify(measured)).toBeLessThanOrEqual(RESERVED_PER_ATTEMPT);
    // The reservation must stay tight enough to leave room for several ops per request.
    expect(RESERVED_PER_ATTEMPT - worst, JSON.stringify(measured)).toBeLessThanOrEqual(2);
    // A successful create/update uses the existing record and idempotency reads and its original batch.
    expect(measured).toMatchObject({
      'cliente: crear': 6,
      'cotización: crear': 6,
      // #647: edit/send add the sidecar lookup + atomic Papelera guard; rejection stays a pre-batch refusal.
      'cotización: editar': 10,
      // Choosing the client on send reads it once, to refuse an erased one (sync-perdidas, m5).
      'cotización: enviar': 11,
      'cotización: rechazo tras el envío': 4,
    });
  });

  it('un push de 20 pedidos nunca pasa de 50 sentencias por petición y el outbox se vacía en varias', async () => {
    const a = await newClient();
    const quotes = Array.from({ length: 20 }, () => id('quo'));
    const accepted = [];
    for (const quote of quotes) accepted.push(await acceptedQuote(a, quote));
    expect((await a.engine.sync()).state).toBe('synced');

    const statements: number[] = [];
    a.transport.observe = (path, response) => {
      if (path === '/api/v1/push') statements.push(Number(response.headers.get('x-d1-statements')));
    };
    const orders = quotes.map(() => id('ord'));
    for (const [index, order] of orders.entries()) await a.engine.createOrder(order, orderFields(a, quotes[index]!, accepted[index]!));
    const report = await a.engine.sync();

    expect(report).toMatchObject({ state: 'synced', pending: 0, pushed: 20, failed: 0 });
    expect(statements.length, JSON.stringify(statements)).toBeGreaterThan(1);
    expect(Math.max(...statements), JSON.stringify(statements)).toBeLessThanOrEqual(D1_QUERY_LIMIT);
    const stored = await env.DB.prepare(`SELECT COUNT(*) AS n FROM records WHERE entity = 'order' AND id IN (${orders.map(() => '?').join(',')})`)
      .bind(...orders)
      .first<{ n: number }>();
    expect(stored?.n).toBe(20);
  });

  it('un lote mixto conserva la venta y el pago aunque rechace otra operación', async () => {
    const a = await newClient();
    const order = id('ord');
    const counterId = id('quo');
    const counter = quoteFields(a, 1000, { entry: 'mostrador', status: 'aceptada', acceptedAt: '2026-11-13T18:00:00Z' });
    const quote = id('quo');
    const payment = id('pay');
    let statements = 0;
    a.transport.observe = (path, response) => {
      if (path === '/api/v1/push') statements = Number(response.headers.get('x-d1-statements'));
    };
    const ops = [
      operation(a, 'quote', quote, 'create', quoteFields(a), { baseRevision: 0, prevOpId: null }),
      operation(a, 'order', order, 'create', orderFields(a, counterId, counter, { folio: a.link.deviceCode + '-0001', state: 'confirmado' }), {
        counterQuote: { fields: counter, baseRevision: 0 },
        initialPayment: { id: id('pay'), fields: paymentFields(a, order, 250) },
      }),
      operation(a, 'material', id('mat'), 'create', materialFields({ notes: 'x'.repeat(501) })),
      operation(a, 'payment', payment, 'append', paymentFields(a, order, 125)),
    ];
    const result = await a.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: a.link.epoch, ops });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      results: [{ status: 'applied' }, { status: 'applied' }, { status: 'invalid' }, { status: 'applied' }],
    });
    expect(statements).toBeGreaterThan(0);
    expect(statements).toBeLessThanOrEqual(D1_QUERY_LIMIT);
    const paid = await env.DB.prepare(
      "SELECT SUM(json_extract(fields, '$.amountCents')) AS cents FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?",
    ).bind(order).first<{ cents: number }>();
    expect(paid?.cents).toBe(375);
  });
});
