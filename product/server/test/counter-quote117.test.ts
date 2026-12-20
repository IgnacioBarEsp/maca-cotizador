import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import {
  counterSaleOrderFields117,
  counterSaleOrderPatch117,
  counterSalePaymentFields117,
  counterSalePaymentReversalFields117,
  counterSaleQuoteAfter117,
  counterSaleRestoredQuoteFields117,
  readCounterReversalMarker117,
  readCounterSaleMarker117,
} from '../../shared/src/domain/counter-quote117';
import { reactivationState555 } from '../../shared/src/domain/bin555';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { countingDb, D1_QUERY_LIMIT, QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { push, RESERVED_PER_ATTEMPT } from '../src/sync';
import { acceptedQuote, deviceOf, newClient, orderFields, quoteFields, serverRecord, type TestClient } from './helpers';

const asOf = Date.parse('2026-11-29T06:00:00Z');
const at = new Date(asOf).toISOString();
const id = () => crypto.randomUUID();
const op = (user: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation =>
  ({ opId: id(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 4, ...extras });

function send(
  user: TestClient,
  operation: Operation,
  DB: D1Database = env.DB,
  now = asOf,
  budget = new QueryBudget(),
  envOverrides: Partial<Env> = {},
  epoch?: string,
) {
  return push(
    { ...env, ORDER_EXTENSIONS117_ENABLED: 'true', ...envOverrides, DB: countingDb(DB, budget) } as Env,
    deviceOf(user),
    [operation],
    budget,
    now,
    undefined,
    epoch,
  );
}

function intercept(run: (next: () => Promise<D1Result[]>, statements: D1PreparedStatement[]) => Promise<D1Result[]>): D1Database {
  return new Proxy(env.DB, {
    get(target, property) {
      if (property === 'batch') return (statements: D1PreparedStatement[]) => run(() => target.batch(statements), statements);
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

async function count(sql: string, ...values: string[]) {
  return (await env.DB.prepare(sql).bind(...values).first<{ n: number }>())?.n;
}

async function revision(entity: string, entityId: string): Promise<number> {
  return (await serverRecord(entity, entityId))!.revision;
}

async function seedQuote(user: TestClient, quoteId: string): Promise<Fields> {
  const fields = quoteFields(user, 1000, {
    entry: 'modelo', status: 'borrador', draft117: JSON.stringify({ version: 1 }), shareImage: false,
  });
  const seq = (await env.DB.prepare('SELECT COALESCE(MAX(seq), 0) + 1 AS n FROM records').first<{ n: number }>())!.n;
  await env.DB.prepare(
    `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
     VALUES ('quote', ?, 1, 'quote-seed', 'seed', ?, ?, NULL, ?)`,
  ).bind(quoteId, seq, seq, JSON.stringify(fields)).run();
  return fields;
}

function counterSaleOperation(user: TestClient, quoteId: string, quote: Fields, options: { deliverNow?: boolean; baseRevision?: number; folio?: string } = {}) {
  const orderId = id();
  const paymentId = id();
  const deliverNow = options.deliverNow ?? true;
  const folio = options.folio ?? `${user.link.deviceCode}-0001`;
  const orderFields = {
    ...counterSaleOrderFields117(quoteId, quote, {
      orderId, actor: user.link.uid, at, deliverNow, name: 'Lía ficticia',
    }),
    folio,
  };
  const paymentFields = counterSalePaymentFields117({
    orderId, actor: user.link.uid, at, amountCents: 1000, method: 'efectivo', note: 'Pago ficticio',
  });
  const quoteAfter = counterSaleQuoteAfter117(quote, {
    version: 1, orderId, paymentId, folio, deliverNow, method: 'efectivo', amountCents: 1000, createdAt: at,
  });
  const create = op(user, 'order', orderId, 'create', orderFields, {
    counterSale117: { fields: quoteAfter, baseRevision: options.baseRevision ?? 1, prevOpId: null, deliverNow },
    initialPayment: { id: paymentId, fields: paymentFields },
  });
  return { orderId, paymentId, orderFields, paymentFields, quoteAfter, folio, create };
}

describe('counter sale v1.17 on the Worker (#624)', () => {
  it('rolls back the whole sale, retries the same operation and refuses a second sale for the draft', async () => {
    const user = await newClient();
    const quoteId = id();
    const quote = await seedQuote(user, quoteId);
    const sale = counterSaleOperation(user, quoteId, quote);
    const failing = intercept(async (_, statements) => env.DB.batch([
      ...statements.slice(0, -1),
      env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) VALUES (NULL)'),
    ]));
    const budget = new QueryBudget();
    const failed = await send(user, sale.create, failing, asOf, budget);
    expect(failed.results).toEqual([]);
    expect(failed.retries).toBeGreaterThanOrEqual(1);
    expect(budget.limit).toBe(D1_QUERY_LIMIT);
    expect(budget.canSpend(RESERVED_PER_ATTEMPT)).toBe(false);
    expect(await serverRecord('order', sale.orderId)).toBeNull();
    expect(await serverRecord('payment', sale.paymentId)).toBeNull();
    expect(readCounterSaleMarker117(JSON.parse((await serverRecord('quote', quoteId))!.fields))).toBeNull();
    expect(await count('SELECT COUNT(*) AS n FROM order_quote WHERE quote_id = ?', quoteId)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM folios WHERE order_id = ?', sale.orderId)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?', sale.create.opId)).toBe(0);

    const applied = (await send(user, sale.create)).results[0];
    const again = (await send(user, sale.create)).results[0];
    expect(applied).toMatchObject({
      status: 'applied',
      record: { id: sale.orderId, fields: { state: 'confirmado', modality: 'recoleccion', totalCents: 1000, origin: 'propio', folio: sale.folio } },
      related: [
        { entity: 'payment', id: sale.paymentId, fields: { amountCents: 1000, method: 'efectivo' } },
        { entity: 'quote', id: quoteId, fields: { status: 'borrador' } },
      ],
    });
    expect(again).toMatchObject({ status: 'duplicate', record: applied!.record });
    expect(again!.related).toEqual(expect.arrayContaining(applied!.related!));
    const quoteAfter = JSON.parse((await serverRecord('quote', quoteId))!.fields) as Fields;
    expect(readCounterSaleMarker117(quoteAfter)).toMatchObject({
      orderId: sale.orderId, paymentId: sale.paymentId, folio: sale.folio, deliverNow: true, amountCents: 1000,
    });

    const second = counterSaleOperation(user, quoteId, quote);
    expect((await send(user, second.create)).results[0]).toMatchObject({ status: 'conflict', reason: 'order_exists', record: { id: sale.orderId } });
    expect(await count("SELECT COUNT(*) AS n FROM records WHERE entity='order' AND json_extract(fields, '$.quoteId') = ?", quoteId)).toBe(1);
  });

  it('rejects stale draft revision without writes', async () => {
    const user = await newClient();
    const quoteId = id();
    const quote = await seedQuote(user, quoteId);
    const stale = counterSaleOperation(user, quoteId, quote, { baseRevision: 0 });
    const staleResult = (await send(user, stale.create)).results[0];
    expect(staleResult).toMatchObject({ status: 'invalid', reason: 'stale_quote_revision' });
    expect(staleResult!.related).toEqual(expect.arrayContaining([
      expect.objectContaining({ entity: 'quote', id: quoteId, fields: expect.objectContaining({ status: 'borrador' }) }),
    ]));
    expect(readCounterSaleMarker117(staleResult!.related!.find((record) => record.entity === 'quote')!.fields)).toBeNull();
    expect(await serverRecord('order', stale.orderId)).toBeNull();
    expect(readCounterSaleMarker117(JSON.parse((await serverRecord('quote', quoteId))!.fields))).toBeNull();
    expect(await count('SELECT COUNT(*) AS n FROM order_quote WHERE quote_id = ?', quoteId)).toBe(0);
  });

  it('reverses atomically, retries the same reversal and never deletes order or payment history', async () => {
    const user = await newClient();
    const quoteId = id();
    const quote = await seedQuote(user, quoteId);
    const sale = counterSaleOperation(user, quoteId, quote);
    expect((await send(user, sale.create)).results[0]?.status).toBe('applied');
    const orderBefore = JSON.parse((await serverRecord('order', sale.orderId))!.fields) as Fields;
    const quoteBefore = JSON.parse((await serverRecord('quote', quoteId))!.fields) as Fields;
    const orderPatch = counterSaleOrderPatch117(orderBefore, { actor: user.link.uid, at, reason: 'Error de captura' });
    const reversalId = id();
    const reversalFields = counterSalePaymentReversalFields117(
      { ...sale.paymentFields, id: sale.paymentId },
      { orderId: sale.orderId, actor: user.link.uid, at, reason: 'Error de captura' },
    );
    const quoteRestored = counterSaleRestoredQuoteFields117(quoteBefore);
    const reversal = op(user, 'order', sale.orderId, 'update', orderPatch, {
      baseRevision: 1, prevOpId: null,
      counterReversal117: {
        payment: { id: reversalId, fields: reversalFields },
        quote: { id: quoteId, fields: quoteRestored, baseRevision: 2, prevOpId: null },
        reason: 'Error de captura',
      },
    });
    const stale = op(user, 'order', sale.orderId, 'update', orderPatch, {
      baseRevision: 1, prevOpId: null,
      counterReversal117: {
        payment: { id: id(), fields: reversalFields },
        quote: { id: quoteId, fields: quoteRestored, baseRevision: 1, prevOpId: null },
      },
    });
    const staleResult = (await send(user, stale)).results[0];
    expect(staleResult).toMatchObject({ status: 'invalid', reason: 'stale_quote_revision', record: { id: sale.orderId, fields: { state: 'confirmado' } } });
    const relatedQuote = staleResult!.related!.find((record) => record.entity === 'quote');
    expect(relatedQuote).toMatchObject({ id: quoteId, fields: { status: 'borrador' } });
    expect(readCounterSaleMarker117(relatedQuote!.fields)).toMatchObject({ orderId: sale.orderId, paymentId: sale.paymentId });

    const failing = intercept(async (_, statements) => env.DB.batch([
      ...statements.slice(0, -1),
      env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) VALUES (NULL)'),
    ]));
    const budget = new QueryBudget();
    const failed = await send(user, reversal, failing, asOf, budget);
    expect(failed.results).toEqual([]);
    expect(failed.retries).toBeGreaterThanOrEqual(1);
    expect(budget.limit).toBe(D1_QUERY_LIMIT);
    expect(budget.canSpend(RESERVED_PER_ATTEMPT)).toBe(false);
    expect(JSON.parse((await serverRecord('order', sale.orderId))!.fields).state).toBe('confirmado');
    expect(readCounterSaleMarker117(JSON.parse((await serverRecord('quote', quoteId))!.fields))).not.toBeNull();
    expect(await serverRecord('payment', reversalId)).toBeNull();
    expect(await count('SELECT COUNT(*) AS n FROM payment_reversal WHERE reverses = ?', sale.paymentId)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM order_quote WHERE quote_id = ?', quoteId)).toBe(1);
    expect(await count('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?', reversal.opId)).toBe(0);

    const applied = (await send(user, reversal)).results[0];
    const persistedSequences = async () => ({
      order: (await env.DB.prepare("SELECT seq FROM records WHERE entity = 'order' AND id = ?").bind(sale.orderId).first<{ seq: number }>())!.seq,
      payment: (await env.DB.prepare("SELECT seq FROM records WHERE entity = 'payment' AND id = ?").bind(reversalId).first<{ seq: number }>())!.seq,
      quote: (await env.DB.prepare("SELECT seq FROM records WHERE entity = 'quote' AND id = ?").bind(quoteId).first<{ seq: number }>())!.seq,
      log: (await env.DB.prepare('SELECT COALESCE(MAX(seq), 0) AS seq FROM change_log').first<{ seq: number }>())!.seq,
    });
    const beforeRetry = await persistedSequences();
    const again = (await send(user, reversal)).results[0];
    expect(applied).toMatchObject({
      status: 'applied',
      record: { id: sale.orderId, fields: { state: 'cancelado', cancelOutcome: expect.any(String) } },
      related: [
        { entity: 'payment', id: reversalId, fields: { reverses: sale.paymentId, amountCents: -1000, orderId: sale.orderId } },
        { entity: 'quote', id: quoteId, fields: { status: 'borrador', draft117: quote.draft117 } },
      ],
    });
    expect(again).toEqual({ ...applied, status: 'duplicate' });
    expect(await persistedSequences()).toEqual(beforeRetry);
    expect(await serverRecord('order', sale.orderId)).not.toBeNull();
    expect(await serverRecord('payment', sale.paymentId)).not.toBeNull();
    expect(readCounterSaleMarker117(JSON.parse((await serverRecord('quote', quoteId))!.fields))).toBeNull();
    expect(await count('SELECT COUNT(*) AS n FROM order_quote WHERE quote_id = ?', quoteId)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM payment_reversal WHERE reverses = ?', sale.paymentId)).toBe(1);
  });

  it('persists the reversal mark, refuses reviving the cancelled order and allows reselling the restored draft', async () => {
    const user = await newClient();
    const quoteId = id();
    const quote = await seedQuote(user, quoteId);
    const sale = counterSaleOperation(user, quoteId, quote);
    expect((await send(user, sale.create)).results[0]?.status).toBe('applied');
    const orderBefore = JSON.parse((await serverRecord('order', sale.orderId))!.fields) as Fields;
    const quoteRow = (await serverRecord('quote', quoteId))!;
    const quoteBefore = JSON.parse(quoteRow.fields) as Fields;
    const reversalId = id();
    const reversalFields = counterSalePaymentReversalFields117(
      { ...sale.paymentFields, id: sale.paymentId },
      { orderId: sale.orderId, actor: user.link.uid, at, reason: 'Error de captura' },
    );
    const reversal = op(user, 'order', sale.orderId, 'update', counterSaleOrderPatch117(orderBefore, { actor: user.link.uid, at, reason: 'Error de captura' }), {
      baseRevision: 1, prevOpId: null,
      counterReversal117: {
        payment: { id: reversalId, fields: reversalFields },
        quote: { id: quoteId, fields: counterSaleRestoredQuoteFields117(quoteBefore), baseRevision: quoteRow.revision, prevOpId: null },
      },
    });
    expect((await send(user, reversal)).results[0]).toMatchObject({ status: 'applied' });

    const orderAfter = JSON.parse((await serverRecord('order', sale.orderId))!.fields) as Fields;
    expect(readCounterReversalMarker117(orderAfter)).toEqual({
      version: 1,
      orderId: sale.orderId,
      quoteId,
      reversalPaymentId: reversalId,
      originalPaymentId: sale.paymentId,
      cancelledAt: at,
    });
    expect(reactivationState555(orderAfter)).toBeNull();

    const history = JSON.parse(String(orderAfter.stateHistory)) as unknown[];
    const direct = op(user, 'order', sale.orderId, 'update', {
      state: 'confirmado',
      stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'confirmado', at, by: user.link.uid }]),
    }, { baseRevision: await revision('order', sale.orderId) });
    expect((await send(user, direct)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_state_transition' });

    // Even if the UI/stored outcome tried to make it look refundable, the refund lane is blocked by the mark.
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'order' AND id = ?")
      .bind(JSON.stringify({ ...orderAfter, cancelOutcome: 'reembolso' }), sale.orderId).run();
    const refund = op(user, 'order', sale.orderId, 'update', {
      state: 'pendiente_anticipo',
      stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
    }, {
      baseRevision: await revision('order', sale.orderId),
      reactivateRefund117: { confirmedCents: 0, reversals: [], effectiveDate: '2026-11-29' },
    });
    expect((await send(user, refund)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_state_transition' });
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'order' AND id = ?")
      .bind(JSON.stringify(orderAfter), sale.orderId).run();

    const forge = op(user, 'order', sale.orderId, 'update', { counterReversal117: null }, {
      baseRevision: await revision('order', sale.orderId),
    });
    expect((await send(user, forge)).results[0]).toMatchObject({ status: 'invalid', reason: 'server_only_field:counterReversal117' });

    const restoredQuote = (await serverRecord('quote', quoteId))!;
    const resale = counterSaleOperation(user, quoteId, quote, {
      baseRevision: restoredQuote.revision,
      folio: `${user.link.deviceCode}-0002`,
    });
    expect((await send(user, resale.create)).results[0]).toMatchObject({
      status: 'applied',
      record: { id: resale.orderId, fields: { state: 'confirmado', totalCents: 1000 } },
    });
    expect(JSON.parse((await serverRecord('order', sale.orderId))!.fields)).toMatchObject({
      state: 'cancelado',
      counterReversal117: expect.any(String),
    });
  });

  it('keeps ordinary cancelled orders available for reactivation', async () => {
    const user = await newClient();
    const quoteId = id();
    const accepted = await acceptedQuote(user, quoteId);
    await user.engine.sync();
    const orderId = id();
    const folio = `${user.link.deviceCode}-0450`;
    expect((await send(user, op(user, 'order', orderId, 'create', orderFields(user, quoteId, accepted, { folio })))).results[0])
      .toMatchObject({ status: 'applied' });
    const cancel = {
      state: 'cancelado',
      cancelledAt: at,
      cancelOutcome: 'ninguno',
      stateHistory: JSON.stringify([{ from: 'pendiente_anticipo', to: 'cancelado', at, by: user.link.uid }]),
    };
    expect((await send(user, op(user, 'order', orderId, 'update', cancel, {
      baseRevision: await revision('order', orderId),
    }))).results[0]).toMatchObject({ status: 'applied' });
    const cancelled = JSON.parse((await serverRecord('order', orderId))!.fields) as Fields;
    expect(readCounterReversalMarker117(cancelled)).toBeNull();
    expect(reactivationState555(cancelled)).toBe('pendiente_anticipo');
    const history = JSON.parse(String(cancelled.stateHistory)) as unknown[];
    const reactivate = op(user, 'order', orderId, 'update', {
      state: 'pendiente_anticipo',
      stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
    }, { baseRevision: await revision('order', orderId) });
    expect((await send(user, reactivate)).results[0]).toMatchObject({
      status: 'applied',
      record: { fields: { state: 'pendiente_anticipo' } },
    });
  });

  it('holds only new extension writes when ORDER_EXTENSIONS117_ENABLED is not literally true', async () => {
    const user = await newClient();
    const quoteId = id();
    const quote = await seedQuote(user, quoteId);
    const sale = counterSaleOperation(user, quoteId, quote);
    const disabled = { ORDER_EXTENSIONS117_ENABLED: 'TRUE' };
    const blocked = (await send(user, sale.create, env.DB, asOf, new QueryBudget(), disabled)).results[0];
    expect(blocked).toMatchObject({ status: 'invalid', reason: 'order_extensions_disabled' });
    expect(await serverRecord('order', sale.orderId)).toBeNull();
    expect(await serverRecord('payment', sale.paymentId)).toBeNull();
    expect(readCounterSaleMarker117(JSON.parse((await serverRecord('quote', quoteId))!.fields))).toBeNull();

    const applied = (await send(user, sale.create)).results[0];
    expect(applied?.status).toBe('applied');
    const replay = (await send(user, sale.create, env.DB, asOf, new QueryBudget(), { ORDER_EXTENSIONS117_ENABLED: 'false' })).results[0];
    expect(replay).toMatchObject({ status: 'duplicate', record: { id: sale.orderId } });

    const orderBefore = JSON.parse((await serverRecord('order', sale.orderId))!.fields) as Fields;
    const quoteRow = (await serverRecord('quote', quoteId))!;
    const quoteBefore = JSON.parse(quoteRow.fields) as Fields;
    const reversalId = id();
    const reversalFields = counterSalePaymentReversalFields117(
      { ...sale.paymentFields, id: sale.paymentId },
      { orderId: sale.orderId, actor: user.link.uid, at, reason: 'Error de captura' },
    );
    const reversal = op(user, 'order', sale.orderId, 'update', counterSaleOrderPatch117(orderBefore, { actor: user.link.uid, at }), {
      baseRevision: 1, prevOpId: null,
      counterReversal117: {
        payment: { id: reversalId, fields: reversalFields },
        quote: { id: quoteId, fields: counterSaleRestoredQuoteFields117(quoteBefore), baseRevision: quoteRow.revision, prevOpId: null },
      },
    });
    const blockedReversal = (await send(user, reversal, env.DB, asOf, new QueryBudget(), disabled)).results[0];
    expect(blockedReversal).toMatchObject({ status: 'invalid', reason: 'order_extensions_disabled' });
    expect(readCounterSaleMarker117(JSON.parse((await serverRecord('quote', quoteId))!.fields))).toMatchObject({ orderId: sale.orderId });
    expect(await serverRecord('payment', reversalId)).toBeNull();

    // A real flag re-enables the new reversal; replaying its receipt still works after turning the flag off.
    const enabled = (await send(user, reversal)).results[0];
    expect(enabled?.status).toBe('applied');
    const reversedReplay = (await send(user, reversal, env.DB, asOf, new QueryBudget(), disabled)).results[0];
    expect(reversedReplay).toMatchObject({ status: 'duplicate', record: { id: sale.orderId, fields: { state: 'cancelado' } } });
  });

  it('requires the current epoch in D1 only for new sales or reversals and reports current metadata', async () => {
    const user = await newClient();
    const quoteId = id();
    const quote = await seedQuote(user, quoteId);
    const sale = counterSaleOperation(user, quoteId, quote);
    const epochBefore = (await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>())!.value;
    const restoredAtSeq = Number((await env.DB.prepare("SELECT value FROM meta WHERE key = 'restored_at_seq'").first<{ value: string }>())?.value ?? '0');
    const applied = (await send(user, sale.create, env.DB, asOf, new QueryBudget(), {}, epochBefore)).results[0];
    expect(applied?.status).toBe('applied');

    const epochAfter = 'epoch-restaurada-624';
    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(epochAfter).run();
    try {
      const replay = (await send(user, sale.create, env.DB, asOf, new QueryBudget(), {}, epochBefore)).results[0];
      expect(replay).toMatchObject({ status: 'duplicate', record: { id: sale.orderId } });

      const orderBefore = JSON.parse((await serverRecord('order', sale.orderId))!.fields) as Fields;
      const quoteRow = (await serverRecord('quote', quoteId))!;
      const quoteBefore = JSON.parse(quoteRow.fields) as Fields;
      const reversalId = id();
      const reversalFields = counterSalePaymentReversalFields117(
        { ...sale.paymentFields, id: sale.paymentId },
        { orderId: sale.orderId, actor: user.link.uid, at, reason: 'Error de captura' },
      );
      const reversal = op(user, 'order', sale.orderId, 'update', counterSaleOrderPatch117(orderBefore, { actor: user.link.uid, at }), {
        baseRevision: 1, prevOpId: null,
        counterReversal117: {
          payment: { id: reversalId, fields: reversalFields },
          quote: { id: quoteId, fields: counterSaleRestoredQuoteFields117(quoteBefore), baseRevision: quoteRow.revision, prevOpId: null },
        },
      });
      await expect(send(user, reversal, env.DB, asOf, new QueryBudget(), {}, epochBefore)).rejects.toMatchObject({
        code: 'epoch_changed',
        extra: { epoch: epochAfter, restoredAtSeq },
      });
      expect(await serverRecord('payment', reversalId)).toBeNull();
      expect(readCounterSaleMarker117(JSON.parse((await serverRecord('quote', quoteId))!.fields))).toMatchObject({ orderId: sale.orderId });
      expect((JSON.parse((await serverRecord('order', sale.orderId))!.fields) as Fields).state).toBe('confirmado');
    } finally {
      await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(epochBefore).run();
    }
  });
});
