import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type EntityName, type Fields, type Operation, type OperationKind } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { push } from '../src/sync';
import { clientFields, deviceOf, materialFields, newClient, quoteFields, quotePriceFields, serverRecord, type TestClient } from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

/**
 * Review A1: a batch of the app must stay atomic when another writer commits between the pre-check
 * and the batch. This env runs a concurrent write right before the first batch, the window the
 * `changes() = 0` guard protects. With the guards removed from sync.ts these tests fail (negative
 * control recorded in E-009).
 */
function racingEnv(concurrentWrite: () => Promise<unknown>): Env {
  let fired = false;
  const DB = new Proxy(env.DB, {
    get(target, property) {
      if (property === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          if (!fired) {
            fired = true;
            await concurrentWrite();
          }
          return target.batch(statements);
        };
      }
      const value = Reflect.get(target, property, target) as unknown;
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  });
  return { ...env, DB } as Env;
}

/** Another device's committed change: new fields and a new revision. */
function otherWriter(entity: EntityName, recordId: string, fields: Fields) {
  return () =>
    env.DB.prepare('UPDATE records SET revision = revision + 1, fields = ? WHERE entity = ? AND id = ?')
      .bind(JSON.stringify(fields), entity, recordId)
      .run();
}

function operation(client: TestClient, entity: EntityName, entityId: string, kind: OperationKind, fields: Fields, extra: Partial<Operation> = {}): Operation {
  return { opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION, ...extra };
}

async function count(sql: string, ...values: unknown[]): Promise<number> {
  return (await env.DB.prepare(sql).bind(...values).first<{ n: number }>())?.n ?? 0;
}

const appliedRows = (opId: string) => count('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?', opId);

describe('la guarda de changes() en los lotes de la app', () => {
  it('una edición de cotización que pierde la carrera no deja escrituras y responde conflicto', async () => {
    const a = await newClient();
    const quote = id('quo');
    await a.engine.create('quote', quote, quoteFields(a, 100000));
    await a.engine.sync();
    const op = operation(a, 'quote', quote, 'update', quotePriceFields(120000), { baseRevision: 1, prevOpId: null });
    const logsBefore = await count('SELECT COUNT(*) AS n FROM change_log WHERE entity_id = ?', quote);

    const outcome = await push(racingEnv(otherWriter('quote', quote, quoteFields(a, 555))), deviceOf(a), [op], new QueryBudget(1000));

    expect(outcome.retries).toBe(1);
    expect(outcome.results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await appliedRows(op.opId)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM change_log WHERE entity_id = ?', quote)).toBe(logsBefore);
    expect(JSON.parse((await serverRecord('quote', quote))?.fields ?? '{}')).toEqual(quoteFields(a, 555));
  });

  it('una edición de material que pierde la carrera se reintenta y conserva los dos cambios por campo', async () => {
    const a = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields({ name: 'Rosa ficticia', packagePriceCents: 1500 }));
    await a.engine.sync();
    const op = operation(a, 'material', material, 'update', { recipeUnit: 'paquete' });

    const outcome = await push(
      racingEnv(otherWriter('material', material, materialFields({ name: 'Rosa ficticia', packagePriceCents: 1700 }))),
      deviceOf(a),
      [op],
      new QueryBudget(1000),
    );

    expect(outcome.retries).toBe(1);
    expect(outcome.results[0]?.status).toBe('applied');
    expect(await appliedRows(op.opId)).toBe(1);
    expect(JSON.parse((await serverRecord('material', material))?.fields ?? '{}')).toEqual(materialFields({ name: 'Rosa ficticia', packagePriceCents: 1700, recipeUnit: 'paquete' }));
  });

  it('un borrado que pierde la carrera se reintenta y el registro sí queda borrado', async () => {
    const a = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields());
    await a.engine.sync();
    const op = operation(a, 'material', material, 'delete', {});

    const outcome = await push(racingEnv(otherWriter('material', material, materialFields({ name: 'Cambio de la otra cuenta' }))), deviceOf(a), [op], new QueryBudget(1000));

    expect(outcome.retries).toBe(1);
    expect(outcome.results[0]?.status).toBe('applied');
    expect(await appliedRows(op.opId)).toBe(1);
    const row = await serverRecord('material', material);
    expect(row?.deleted_at).not.toBeNull();
    expect(JSON.parse(row?.fields ?? '{"x":1}')).toEqual({});
  });

  it('una fusión de clientes que pierde la carrera no deja el alias sin el tombstone', async () => {
    const a = await newClient();
    const older = id('cli');
    const newer = id('cli');
    await a.engine.create('client', older, clientFields(a, { name: 'Cliente ficticio A', phone: '+525550000001' }));
    await a.engine.create('client', newer, clientFields(a, { name: 'Cliente ficticio B', phone: '+525550000001' }));
    await a.engine.sync();
    const op = operation(a, 'client', older, 'accept_merge', { otherClientId: newer });

    const outcome = await push(
      racingEnv(otherWriter('client', newer, clientFields(a, { name: 'Cliente ficticio B editado', phone: '+525550000001' }))),
      deviceOf(a),
      [op],
      new QueryBudget(1000),
    );

    expect(outcome.retries).toBe(1);
    expect(outcome.results[0]?.status).toBe('applied');
    expect(await count('SELECT COUNT(*) AS n FROM client_alias WHERE alias_id = ? AND target_id = ?', newer, older)).toBe(1);
    expect((await serverRecord('client', newer))?.deleted_at).not.toBeNull();
    expect((await serverRecord('client', older))?.deleted_at).toBeNull();
  });
});
