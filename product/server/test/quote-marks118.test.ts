import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { QUOTE_ARCHIVED_FIELD118, QUOTE_BINNED_FIELD117, QUOTE_MARKS_ENTITY118 } from '../../shared/src/domain/quote-marks118';
import { QueryBudget, countingDb } from '../src/db-budget';
import type { DeviceContext, Env } from '../src/env';
import { push } from '../src/sync';
import {
  acceptedQuote, deviceOf, newClient, orderFields, quoteFields, quotePriceFields, serverRecord, type TestClient,
} from './helpers';

const asOf = Date.parse('2026-11-29T06:00:00Z');
const at = '2026-11-29T05:00:00Z';
const id = () => crypto.randomUUID();
const op = (user: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation =>
  ({ opId: id(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 1, ...extras });

type Role = 'admin' | 'colaboradora';
const device = (user: TestClient, role: Role = 'admin'): DeviceContext =>
  role === 'admin' ? deviceOf(user) : { ...deviceOf(user), role: 'colaboradora', permissions: ['pedidos', 'catalogo'] };

async function send(user: TestClient, operation: Operation, options: { role?: Role; DB?: D1Database; now?: number } = {}) {
  const budget = new QueryBudget();
  return push(
    { ...env, DB: countingDb(options.DB ?? env.DB, budget) } as Env,
    device(user, options.role),
    [operation],
    budget,
    options.now ?? asOf,
  );
}

async function revision(entity: string, entityId: string): Promise<number> {
  return (await serverRecord(entity, entityId))!.revision;
}

async function fields(entity: string, entityId: string): Promise<Fields> {
  return JSON.parse((await serverRecord(entity, entityId))!.fields) as Fields;
}

async function quoteCreated(user: TestClient, extras: Partial<Operation> = {}): Promise<string> {
  const quoteId = id();
  expect(await send(user, op(user, 'quote', quoteId, 'create', quoteFields(user), extras))).toMatchObject({
    results: [{ status: 'applied' }],
  });
  return quoteId;
}

const markCreate = (user: TestClient, quoteId: string, patch: Fields = {}) =>
  op(user, QUOTE_MARKS_ENTITY118, quoteId, 'create', {
    createdBy: user.link.uid, createdAt: at, quoteId, ...patch,
  }, { baseRevision: 0, prevOpId: null });

describe('quoteMarks118 in the Worker (#647)', () => {
  it('creates marks without touching quote and accepts v1.17 edits on active and archived quotes', async () => {
    const user = await newClient();
    const quoteId = await quoteCreated(user);
    const before = await serverRecord('quote', quoteId);
    const archived = await send(user, markCreate(user, quoteId, { [QUOTE_ARCHIVED_FIELD118]: at }));
    expect(archived.results[0]).toMatchObject({ status: 'applied' });
    const markBefore = await fields(QUOTE_MARKS_ENTITY118, quoteId);
    expect(markBefore).toMatchObject({ quoteId, createdBy: user.link.uid, createdAt: at, [QUOTE_ARCHIVED_FIELD118]: at });
    expect(await serverRecord('quote', quoteId)).toEqual(before);

    // A v1.17 writer edits content on the archived canonical quote; the sidecar stays intact.
    const edited = await send(user, op(user, 'quote', quoteId, 'update', quotePriceFields(1100), {
      baseRevision: before!.revision, prevOpId: null,
    }));
    expect(edited.results[0]).toMatchObject({ status: 'applied' });
    expect(await fields('quote', quoteId)).toMatchObject({ finalPriceCents: 1100 });
    expect(await serverRecord(QUOTE_MARKS_ENTITY118, quoteId)).toMatchObject({
      revision: 1, fields: (await serverRecord(QUOTE_MARKS_ENTITY118, quoteId))!.fields,
    });
    expect(await fields(QUOTE_MARKS_ENTITY118, quoteId)).toEqual(markBefore);
  });

  it('rejects future stamps on create and update, malformed patches and dead/discarded quotes', async () => {
    const user = await newClient();
    const quoteId = await quoteCreated(user);
    const future = '2099-01-01T00:00:00Z';
    expect(await send(user, op(user, QUOTE_MARKS_ENTITY118, quoteId, 'create', {
      createdBy: user.link.uid, createdAt: future, quoteId, [QUOTE_ARCHIVED_FIELD118]: at,
    }, { baseRevision: 0, prevOpId: null }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:createdAt:futuro' }],
    });
    for (const key of [QUOTE_ARCHIVED_FIELD118, QUOTE_BINNED_FIELD117]) {
      expect(await send(user, markCreate(user, quoteId, { [key]: future }))).toMatchObject({
        results: [{ status: 'invalid', reason: `bad_fields:${key}:futuro` }],
      });
    }
    expect(await send(user, markCreate(user, id(), { [QUOTE_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'unknown_quote' }],
    });
    expect(await send(user, markCreate(user, quoteId, {}))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:quoteMarks118:marca' }],
    });
    expect(await send(user, markCreate(user, quoteId, { [QUOTE_ARCHIVED_FIELD118]: at, extra: 'x' }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:extra:desconocido' }],
    });
    expect(await send(user, markCreate(user, quoteId, { [QUOTE_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'applied' }],
    });
    const rev = await revision(QUOTE_MARKS_ENTITY118, quoteId);
    expect(await send(user, op(user, QUOTE_MARKS_ENTITY118, quoteId, 'update', { [QUOTE_ARCHIVED_FIELD118]: future }, {
      baseRevision: rev, prevOpId: null,
    }))).toMatchObject({ results: [{ status: 'invalid', reason: `bad_fields:${QUOTE_ARCHIVED_FIELD118}:futuro` }] });

    // A discarded quote cannot start marks; an anonymized quote cannot either.
    const fieldsNow = await fields('quote', quoteId);
    const discarded = {
      ...fieldsNow,
      discard117: JSON.stringify({ version: 1, discardId: 'd1', discardedAt: at }),
    };
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'quote' AND id = ?")
      .bind(JSON.stringify(discarded), quoteId).run();
    const missingQuote = id();
    expect(await send(user, op(user, QUOTE_MARKS_ENTITY118, missingQuote, 'create', {
      createdBy: user.link.uid, createdAt: at, quoteId: missingQuote, [QUOTE_ARCHIVED_FIELD118]: at,
    }, { baseRevision: 0, prevOpId: null }))).toMatchObject({ results: [{ status: 'invalid', reason: 'unknown_quote' }] });
    const discardedId = await quoteCreated(user);
    const discardedFields = await fields('quote', discardedId);
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'quote' AND id = ?")
      .bind(JSON.stringify({ ...discardedFields, discard117: discarded.discard117 }), discardedId).run();
    expect(await send(user, markCreate(user, discardedId, { [QUOTE_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:discard117:estado' }],
    });
    const anonymizedId = await quoteCreated(user);
    const anonymizedFields = await fields('quote', anonymizedId);
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'quote' AND id = ?")
      .bind(JSON.stringify({ ...anonymizedFields, anonymizedAt: at }), anonymizedId).run();
    expect(await send(user, markCreate(user, anonymizedId, { [QUOTE_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'anonymized' }],
    });
  });

  it('handles stale revision, idempotent replay, archive + bin, admin recovery and 15-minute own undo', async () => {
    const user = await newClient();
    const quoteId = await quoteCreated(user);
    expect(await send(user, markCreate(user, quoteId, { [QUOTE_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'applied' }],
    });
    expect(await send(user, op(user, QUOTE_MARKS_ENTITY118, quoteId, 'update', { [QUOTE_BINNED_FIELD117]: at }, {
      baseRevision: 0, prevOpId: null,
    }))).toMatchObject({ results: [{ status: 'conflict', reason: 'stale_revision' }] });

    const moveOp = op(user, QUOTE_MARKS_ENTITY118, quoteId, 'update', { [QUOTE_BINNED_FIELD117]: at }, {
      baseRevision: 1, prevOpId: null,
    });
    const moved = await send(user, moveOp, { role: 'colaboradora' });
    expect(moved).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields(QUOTE_MARKS_ENTITY118, quoteId)).toMatchObject({
      [QUOTE_ARCHIVED_FIELD118]: at, [QUOTE_BINNED_FIELD117]: at,
    });

    // Retry with the same opId is idempotent and does not duplicate effects.
    expect(await send(user, moveOp, { role: 'colaboradora' })).toMatchObject({
      results: [{ status: 'duplicate' }],
    });
    expect(await revision(QUOTE_MARKS_ENTITY118, quoteId)).toBe(2);

    // The canonical quote is unchanged and rejected for old-writer updates/deletes.
    const quoteBefore = await serverRecord('quote', quoteId);
    expect(await send(user, op(user, 'quote', quoteId, 'update', quotePriceFields(1300), {
      baseRevision: 1, prevOpId: null,
    }))).toMatchObject({ results: [{ status: 'invalid', reason: 'en_papelera' }] });
    expect(await send(user, op(user, 'quote', quoteId, 'delete', {}))).toMatchObject({
      results: [{ status: 'invalid', reason: 'en_papelera' }],
    });
    expect(await serverRecord('quote', quoteId)).toEqual(quoteBefore);

    // A collaborator cannot recover without being the mover inside the window...
    expect(await send(user, op(user, QUOTE_MARKS_ENTITY118, quoteId, 'update', { [QUOTE_BINNED_FIELD117]: null }, {
      baseRevision: 2, prevOpId: null,
    }), { role: 'colaboradora' })).toMatchObject({ results: [{ status: 'invalid', reason: 'forbidden' }] });
    // ...but the same device's Deshacer with the move as predecessor succeeds; archive mark is preserved.
    const undo = await send(user, op(user, QUOTE_MARKS_ENTITY118, quoteId, 'update', { [QUOTE_BINNED_FIELD117]: null }, {
      baseRevision: 2, prevOpId: moveOp.opId,
    }), { role: 'colaboradora', now: asOf + 60_000 });
    expect(undo).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields(QUOTE_MARKS_ENTITY118, quoteId)).toMatchObject({
      [QUOTE_ARCHIVED_FIELD118]: at, [QUOTE_BINNED_FIELD117]: null,
    });

    // Move again and let the 15-minute window pass; an administrator can still recover.
    expect(await send(user, op(user, QUOTE_MARKS_ENTITY118, quoteId, 'update', { [QUOTE_BINNED_FIELD117]: at }, {
      baseRevision: 3, prevOpId: null,
    }), { role: 'colaboradora', now: asOf + 120_000 })).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await send(user, op(user, QUOTE_MARKS_ENTITY118, quoteId, 'update', { [QUOTE_BINNED_FIELD117]: null }, {
      baseRevision: 4, prevOpId: null,
    }), { role: 'colaboradora', now: asOf + 16 * 60_000 })).toMatchObject({
      results: [{ status: 'invalid', reason: 'forbidden' }],
    });
    expect(await send(user, op(user, QUOTE_MARKS_ENTITY118, quoteId, 'update', { [QUOTE_BINNED_FIELD117]: null }, {
      baseRevision: 4, prevOpId: null,
    }), { now: asOf + 20 * 60_000 })).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields(QUOTE_MARKS_ENTITY118, quoteId)).toMatchObject({
      [QUOTE_ARCHIVED_FIELD118]: at, [QUOTE_BINNED_FIELD117]: null,
    });
  });

  it('rejects creating an order from a quote in Papelera with en_papelera', async () => {
    const user = await newClient();
    const quoteId = id();
    const accepted = await acceptedQuote(user, quoteId);
    expect((await user.engine.sync()).state).toBe('synced');
    expect(await send(user, markCreate(user, quoteId, { [QUOTE_BINNED_FIELD117]: at }))).toMatchObject({
      results: [{ status: 'applied' }],
    });
    const orderId = id();
    const order = orderFields(user, quoteId, accepted, { folio: `${user.link.deviceCode}-0401` });
    expect(await send(user, op(user, 'order', orderId, 'create', order))).toMatchObject({
      results: [{ status: 'invalid', reason: 'en_papelera' }],
    });
    expect(await serverRecord('order', orderId)).toBeNull();
  });

  it('aborts an atomic quote edit when the sidecar lands before its batch and retries as en_papelera', async () => {
    const user = await newClient();
    const quoteId = await quoteCreated(user);
    const quoteBefore = await serverRecord('quote', quoteId);
    let injected = false;
    const racing = new Proxy(env.DB, {
      get(target, property) {
        if (property === 'batch') {
          return async (statements: D1PreparedStatement[]) => {
            if (!injected) {
              injected = true;
              await env.DB.prepare(
                `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
                 VALUES ('quoteMarks118', ?, 1, ?, 'D0', (SELECT COALESCE(MAX(seq), 0) + 1 FROM records),
                   (SELECT COALESCE(MAX(seq), 0) + 1 FROM records), NULL, ?, NULL)`,
              ).bind(quoteId, 'race-move', JSON.stringify({
                createdBy: user.link.uid, createdAt: at, quoteId, [QUOTE_BINNED_FIELD117]: at,
              })).run();
            }
            return target.batch(statements);
          };
        }
        const value = Reflect.get(target, property, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    const edit = op(user, 'quote', quoteId, 'update', quotePriceFields(1400), {
      baseRevision: quoteBefore!.revision, prevOpId: null,
    });
    const outcome = await send(user, edit, { DB: racing });
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'en_papelera' });
    expect(outcome.retries).toBeGreaterThanOrEqual(1);
    expect(await serverRecord('quote', quoteId)).toEqual(quoteBefore);
    const applied = await env.DB.prepare('SELECT 1 AS ok FROM applied_ops WHERE op_id = ?').bind(edit.opId).first();
    expect(applied).toBeNull();
  });
});
