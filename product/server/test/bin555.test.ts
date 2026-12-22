import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { refundablePayments555, type RefundPayment555 } from '../../shared/src/domain/bin555';
import { countingDb, QueryBudget } from '../src/db-budget';
import type { DeviceContext, Env } from '../src/env';
import { pull, push, RESERVED_PER_ATTEMPT } from '../src/sync';
import { acceptedQuote, clientFields, confirmOrderFields, deviceOf, materialFields, newClient, orderFields, paymentFields, quoteFields, serverRecord, type TestClient } from './helpers';

// Papelera del taller (#555). Fictitious data only: the repository is public (D-060).
const asOf = Date.parse('2026-11-29T06:00:00Z');
const at = '2026-11-29T05:00:00Z';
const id = () => crypto.randomUUID();
const op = (user: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation =>
  ({ opId: id(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 1, ...extras });

type Role = 'admin' | 'colaboradora';
const device = (user: TestClient, role: Role = 'admin'): DeviceContext =>
  role === 'admin' ? deviceOf(user) : { ...deviceOf(user), role: 'colaboradora', permissions: ['pedidos', 'catalogo'] };

async function send(user: TestClient, operation: Operation, role: Role = 'admin', DB: D1Database = env.DB, now = asOf, envOverrides: Partial<Env> = {}) {
  const budget = new QueryBudget();
  const { results } = await push({ ...env, ...envOverrides, DB: countingDb(DB, budget) } as Env, device(user, role), [operation], budget, now);
  return results[0]!;
}

async function revision(entity: string, entityId: string): Promise<number> {
  return (await serverRecord(entity, entityId))!.revision;
}

async function fields(entity: string, entityId: string): Promise<Fields> {
  return JSON.parse((await serverRecord(entity, entityId))!.fields) as Fields;
}

async function created(user: TestClient, entity: 'client' | 'material', data: Fields): Promise<string> {
  const entityId = id();
  expect(await send(user, op(user, entity, entityId, 'create', data))).toMatchObject({ status: 'applied' });
  return entityId;
}

const move = async (user: TestClient, entity: Operation['entity'], entityId: string, role: Role = 'admin') =>
  send(user, op(user, entity, entityId, 'update', { binnedAt117: at }, { baseRevision: await revision(entity, entityId) }), role);
const restore = async (user: TestClient, entity: Operation['entity'], entityId: string, role: Role = 'admin', DB: D1Database = env.DB) =>
  send(user, op(user, entity, entityId, 'update', { binnedAt117: null }, { baseRevision: await revision(entity, entityId) }), role, DB);
/** Deshacer: names the move as its predecessor (m4). */
const undo = async (user: TestClient, entity: Operation['entity'], entityId: string, prevOpId: string | null, role: Role = 'colaboradora', now = asOf) =>
  send(user, op(user, entity, entityId, 'update', { binnedAt117: null }, { baseRevision: await revision(entity, entityId), prevOpId }), role, env.DB, now);

function raceBeforeBatch(): D1Database {
  let arrivals = 0;
  let release!: () => void;
  const barrier = new Promise<void>((resolve) => { release = resolve; });
  return new Proxy(env.DB, {
    get(target, property) {
      if (property === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          arrivals += 1;
          if (arrivals === 2) release();
          await barrier;
          return target.batch(statements);
        };
      }
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

function raceOnceBeforeBatch(beforeBatch: () => Promise<unknown>): D1Database {
  let injected = false;
  return new Proxy(env.DB, {
    get(target, property) {
      if (property === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          if (!injected) {
            injected = true;
            await beforeBatch();
          }
          return target.batch(statements);
        };
      }
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

function revokeBeforeBatch(user: TestClient): D1Database {
  let injected = false;
  return raceOnceBeforeBatch(async () => {
    if (injected) return;
    injected = true;
    await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(at, user.link.deviceId).run();
  });
}

async function appliedRecord(operation: Operation) {
  return env.DB.prepare('SELECT 1 AS ok FROM applied_ops WHERE op_id = ?').bind(operation.opId).first();
}

describe('papelera del taller (#555)', () => {
  it('mueve un insumo a la papelera solo sobre la revisión leída y sin otros campos', async () => {
    const user = await newClient();
    const material = await created(user, 'material', materialFields({ createdBy: user.link.uid }));
    const stale = await send(user, op(user, 'material', material, 'update', { binnedAt117: at }, { baseRevision: 0 }));
    expect(stale).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    const missing = await send(user, op(user, 'material', material, 'update', { binnedAt117: at }));
    expect(missing).toMatchObject({ status: 'invalid', reason: 'missing_revision' });
    const mixed = await send(user, op(user, 'material', material, 'update', { binnedAt117: at, name: 'Otro' }, { baseRevision: await revision('material', material) }));
    expect(mixed).toMatchObject({ status: 'invalid', reason: 'bad_fields:binnedAt117:solo' });
    expect(await move(user, 'material', material, 'colaboradora')).toMatchObject({ status: 'applied' });
    expect(await fields('material', material)).toMatchObject({ binnedAt117: at, name: 'Material ficticio' });
  });

  it('binBatch117 sigue siendo solo para administradoras', async () => {
    const user = await newClient();
    const material = await created(user, 'material', materialFields({ createdBy: user.link.uid }));
    const batch = id();
    expect(await send(user, op(user, 'material', material, 'update', { binnedAt117: at, binBatch117: batch }, { baseRevision: await revision('material', material) }), 'colaboradora')).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await send(user, op(user, 'material', material, 'update', { binBatch117: batch }, { baseRevision: await revision('material', material) }), 'colaboradora')).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await fields('material', material)).not.toHaveProperty('binnedAt117');
    expect(await fields('material', material)).not.toHaveProperty('binBatch117');
  });

  it('una colaboradora no borra definitivamente un registro ya archivado', async () => {
    const user = await newClient();
    const client = await created(user, 'client', clientFields(user));
    expect(await move(user, 'client', client, 'colaboradora')).toMatchObject({ status: 'applied' });
    expect(await send(user, op(user, 'client', client, 'delete', {}), 'colaboradora')).toMatchObject({ status: 'invalid', reason: 'en_papelera' });
    expect(await fields('client', client)).toMatchObject({ binnedAt117: at });
    const row = await env.DB.prepare("SELECT deleted_at FROM records WHERE entity = 'client' AND id = ?").bind(client).first<{ deleted_at: string | null }>();
    expect(row?.deleted_at).toBeNull();
  });

  it('una administradora no borra por delete ordinario ramos ni insumos archivados; en clientas conserva el borrado de privacidad', async () => {
    const user = await newClient();
    const material = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo archivado ficticio' }));
    await move(user, 'material', material);
    expect(await send(user, op(user, 'material', material, 'delete', {}))).toMatchObject({ status: 'invalid', reason: 'en_papelera' });
    expect(await fields('material', material)).toMatchObject({ binnedAt117: at });
    const model = id();
    const modelFields: Fields = {
      createdBy: user.link.uid,
      createdAt: '2026-11-13T18:00:00Z',
      name: 'Ramo archivado ficticio',
      recipe: JSON.stringify([{ materialId: material, measure: 'unidad', qty: '1', alternatives: [] }]),
      active: true,
      favorite117: false,
    };
    expect(await send(user, op(user, 'model', model, 'create', modelFields))).toMatchObject({ status: 'applied' });
    await move(user, 'model', model);
    expect(await send(user, op(user, 'model', model, 'delete', {}))).toMatchObject({ status: 'invalid', reason: 'en_papelera' });
    expect(await fields('model', model)).toMatchObject({ binnedAt117: at });
    const client = await created(user, 'client', clientFields(user, { name: 'Clienta privacidad ficticia', phone: '+525500000014' }));
    await move(user, 'client', client);
    expect(await send(user, op(user, 'client', client, 'delete', {}))).toMatchObject({ status: 'applied' });
    const row = await env.DB.prepare("SELECT deleted_at FROM records WHERE entity = 'client' AND id = ?").bind(client).first<{ deleted_at: string | null }>();
    expect(row?.deleted_at).not.toBeNull();
  });

  it('una colaboradora no limpia binnedAt117 de un registro de lote aunque su op solo traiga binnedAt117', async () => {
    const user = await newClient();
    const material = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo de lote ficticio' }));
    expect(await send(user, op(user, 'material', material, 'update', { binnedAt117: at, binBatch117: 'lote-555' }, { baseRevision: await revision('material', material) }))).toMatchObject({ status: 'applied' });
    expect(await send(user, op(user, 'material', material, 'update', { binnedAt117: null }, { baseRevision: await revision('material', material) }), 'colaboradora')).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await fields('material', material)).toMatchObject({ binnedAt117: at, binBatch117: 'lote-555' });
  });

  it('un registro en la papelera no se edita: solo se recupera', async () => {
    const user = await newClient();
    const client = await created(user, 'client', clientFields(user));
    await move(user, 'client', client);
    const edit = await send(user, op(user, 'client', client, 'update', { notes: 'Nota ficticia' }));
    expect(edit).toMatchObject({ status: 'invalid', reason: 'en_papelera' });
    expect(await fields('client', client)).not.toHaveProperty('notes');
  });

  it('Deshacer de quien movió pasa sin ser administradora; otra colaboradora no recupera', async () => {
    const mover = await newClient();
    const other = await newClient();
    const client = await created(mover, 'client', clientFields(mover, { phone: '+525500000011' }));
    expect(await move(mover, 'client', client, 'colaboradora')).toMatchObject({ status: 'applied' });
    const moveOp = (await serverRecord('client', client))!.last_op_id;
    const foreign = await undo(other, 'client', client, moveOp);
    expect(foreign).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await fields('client', client)).toMatchObject({ binnedAt117: at });
    expect(await undo(mover, 'client', client, moveOp)).toMatchObject({ status: 'applied' });
    expect(await fields('client', client)).toMatchObject({ binnedAt117: null, name: 'Cliente ficticio' });
  });

  it('Deshacer sin nombrar el movimiento como antecesor no pasa sin ser administradora (m4)', async () => {
    const mover = await newClient();
    const client = await created(mover, 'client', clientFields(mover));
    await move(mover, 'client', client, 'colaboradora');
    expect(await undo(mover, 'client', client, null)).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await undo(mover, 'client', client, 'otra-operacion')).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await fields('client', client)).toMatchObject({ binnedAt117: at });
  });

  it('Deshacer de una no administradora vale menos de 15 minutos, por el reloj del servidor (m2, vuelta 3)', async () => {
    const mover = await newClient();
    const early = await created(mover, 'client', clientFields(mover, { name: 'Clienta temprana ficticia', phone: '+525500000012' }));
    const late = await created(mover, 'client', clientFields(mover, { name: 'Clienta tardía ficticia', phone: '+525500000013' }));
    await move(mover, 'client', early, 'colaboradora');
    await move(mover, 'client', late, 'colaboradora');
    const earlyOp = (await serverRecord('client', early))!.last_op_id;
    const lateOp = (await serverRecord('client', late))!.last_op_id;
    const minute = 60 * 1000;
    expect(await undo(mover, 'client', early, earlyOp, 'colaboradora', asOf + 15 * minute - 1000)).toMatchObject({ status: 'applied' });
    expect(await undo(mover, 'client', late, lateOp, 'colaboradora', asOf + 15 * minute)).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await fields('client', late)).toMatchObject({ binnedAt117: at });
    // An administrator recovers it at any time.
    expect(await undo(mover, 'client', late, lateOp, 'admin', asOf + 60 * minute)).toMatchObject({ status: 'applied' });
  });

  it('una sesión revocada durante la recuperación devuelve forbidden sin cambiar la fila ni dejar ACK', async () => {
    const user = await newClient();
    const material = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo revocación recuperar ficticio' }));
    expect(await move(user, 'material', material)).toMatchObject({ status: 'applied' });
    const before = await serverRecord('material', material);
    const operation = op(user, 'material', material, 'update', { binnedAt117: null }, { baseRevision: before!.revision });
    const result = await send(user, operation, 'admin', revokeBeforeBatch(user));
    expect(result).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    const after = await serverRecord('material', material);
    expect(after?.revision).toBe(before?.revision);
    expect(after?.fields).toBe(before?.fields);
    expect(await appliedRecord(operation)).toBeNull();
  });

  it('una sesión revocada durante Deshacer propio devuelve forbidden sin cambiar la fila ni dejar ACK', async () => {
    const user = await newClient();
    const client = await created(user, 'client', clientFields(user, { phone: '+525500000055' }));
    expect(await move(user, 'client', client, 'colaboradora')).toMatchObject({ status: 'applied' });
    const before = await serverRecord('client', client);
    const operation = op(user, 'client', client, 'update', { binnedAt117: null }, {
      baseRevision: before!.revision,
      prevOpId: before!.last_op_id,
    });
    const result = await send(user, operation, 'colaboradora', revokeBeforeBatch(user));
    expect(result).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    const after = await serverRecord('client', client);
    expect(after?.revision).toBe(before?.revision);
    expect(after?.fields).toBe(before?.fields);
    expect(await appliedRecord(operation)).toBeNull();
  });

  it('Deshacer propio de una clienta con cuenta colaboradora vigente y permissions=[] se aplica', async () => {
    const user = await newClient();
    expect(await env.DB.prepare("UPDATE accounts SET role = 'colaboradora', permissions = '[]' WHERE uid = ?")
      .bind(user.link.uid).run()).toMatchObject({ meta: { changes: 1 } });
    const client = await created(user, 'client', clientFields(user, { phone: '+525500000077' }));
    expect(await move(user, 'client', client, 'colaboradora')).toMatchObject({ status: 'applied' });
    const moveOp = (await serverRecord('client', client))!.last_op_id;
    expect(await undo(user, 'client', client, moveOp, 'colaboradora')).toMatchObject({ status: 'applied' });
    expect(await fields('client', client)).toMatchObject({ binnedAt117: null });
  });

  it('una sesión revocada antes de confirmar Deshacer propio de una clienta con permissions=[] devuelve forbidden sin cambios ni ACK', async () => {
    const user = await newClient();
    expect(await env.DB.prepare("UPDATE accounts SET role = 'colaboradora', permissions = '[]' WHERE uid = ?")
      .bind(user.link.uid).run()).toMatchObject({ meta: { changes: 1 } });
    const client = await created(user, 'client', clientFields(user, { phone: '+525500000078' }));
    expect(await move(user, 'client', client, 'colaboradora')).toMatchObject({ status: 'applied' });
    const before = await serverRecord('client', client);
    const operation = op(user, 'client', client, 'update', { binnedAt117: null }, {
      baseRevision: before!.revision,
      prevOpId: before!.last_op_id,
    });
    const result = await send(user, operation, 'colaboradora', revokeBeforeBatch(user));
    expect(result).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    const after = await serverRecord('client', client);
    expect(after?.revision).toBe(before?.revision);
    expect(after?.fields).toBe(before?.fields);
    expect(await fields('client', client)).toMatchObject({ binnedAt117: at });
    expect(await appliedRecord(operation)).toBeNull();
  });

  it('Deshacer propio con cuenta de colaboradora vigente y permiso de catálogo se aplica', async () => {
    const user = await newClient();
    expect(await env.DB.prepare("UPDATE accounts SET role = 'colaboradora', permissions = '[\"catalogo\"]' WHERE uid = ?")
      .bind(user.link.uid).run()).toMatchObject({ meta: { changes: 1 } });
    const material = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo colaboradora ficticio' }));
    expect(await move(user, 'material', material, 'colaboradora')).toMatchObject({ status: 'applied' });
    const moveOp = (await serverRecord('material', material))!.last_op_id;
    expect(await undo(user, 'material', material, moveOp, 'colaboradora')).toMatchObject({ status: 'applied' });
    expect(await fields('material', material)).toMatchObject({ binnedAt117: null });
  });

  it('un registro sin binnedAt117, escrito antes de #555, se mueve y se recupera igual', async () => {
    const user = await newClient();
    const material = id();
    // Stored as an older Worker left it: the field does not exist at all.
    await env.DB.prepare("INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES ('material', ?, 4, NULL, 'D9', 0, 0, NULL, ?)")
      .bind(material, JSON.stringify(materialFields({ name: 'Material legado ficticio' }))).run();
    expect(await move(user, 'material', material)).toMatchObject({ status: 'applied' });
    expect(await restore(user, 'material', material)).toMatchObject({ status: 'applied' });
    expect(await fields('material', material)).toMatchObject({ binnedAt117: null, name: 'Material legado ficticio' });
  });

  it('Deshacer sobre una revisión obsoleta se rechaza y el registro sigue en la papelera', async () => {
    const user = await newClient();
    const client = await created(user, 'client', clientFields(user));
    await move(user, 'client', client, 'colaboradora');
    const base = (await revision('client', client)) - 1;
    const moveOp = (await serverRecord('client', client))!.last_op_id;
    const result = await send(user, op(user, 'client', client, 'update', { binnedAt117: null }, { baseRevision: base, prevOpId: `${moveOp}-otra` }), 'colaboradora');
    expect(result).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await fields('client', client)).toMatchObject({ binnedAt117: at });
  });

  it('una administradora recupera lo que movió otra persona', async () => {
    const mover = await newClient();
    const admin = await newClient();
    const material = await created(mover, 'material', materialFields({ createdBy: mover.link.uid, name: 'Material de administradora ficticio' }));
    await move(mover, 'material', material, 'colaboradora');
    expect(await restore(admin, 'material', material)).toMatchObject({ status: 'applied' });
    expect(await fields('material', material)).toMatchObject({ binnedAt117: null, active: true });
  });

  it('no recupera una clienta si otra activa tiene el mismo teléfono', async () => {
    const user = await newClient();
    const binned = await created(user, 'client', clientFields(user, { phone: '+525500000001' }));
    await move(user, 'client', binned);
    await created(user, 'client', clientFields(user, { phone: '+525500000001', name: 'Copia ficticia' }));
    expect(await restore(user, 'client', binned)).toMatchObject({ status: 'invalid', reason: 'duplicate_active' });
    expect(await fields('client', binned)).toMatchObject({ binnedAt117: at });
  });

  it('no recupera una clienta sin teléfono si otra activa tiene el mismo nombre', async () => {
    const user = await newClient();
    const withoutPhone = (name: string): Fields => {
      const data = clientFields(user, { name, channel: 'visita' });
      return Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'phone')) as Fields;
    };
    const binned = await created(user, 'client', withoutPhone('Clienta sin teléfono ficticia'));
    await move(user, 'client', binned);
    await created(user, 'client', withoutPhone('clienta sin telefono ficticia'));
    expect(await restore(user, 'client', binned)).toMatchObject({ status: 'invalid', reason: 'duplicate_active' });
    expect(await fields('client', binned)).toMatchObject({ binnedAt117: at });
  });

  it('dos sesiones que recuperan copias del mismo teléfono: entra una y la otra sigue en la papelera', async () => {
    const user = await newClient();
    const first = await created(user, 'client', clientFields(user, { phone: '+525500000002' }));
    const second = await created(user, 'client', clientFields(user, { phone: '+525500000002', name: 'Copia ficticia' }));
    await move(user, 'client', first);
    await move(user, 'client', second);
    const race = raceBeforeBatch();
    const results = await Promise.all([restore(user, 'client', first, 'admin', race), restore(user, 'client', second, 'admin', race)]);
    expect(results.filter((result) => result.status === 'applied')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'invalid' && result.reason === 'duplicate_active')).toHaveLength(1);
    const states = [await fields('client', first), await fields('client', second)].map((f) => f.binnedAt117 ?? null);
    expect(states.filter((value) => value === null)).toHaveLength(1);
  });

  it('dos sesiones que recuperan copias del mismo teléfono escrito distinto: entra una y la otra sigue en la papelera', async () => {
    const user = await newClient();
    const first = await created(user, 'client', clientFields(user, { phone: '+525500000003' }));
    const second = await created(user, 'client', clientFields(user, { phone: '+5215500000003', name: 'Copia ficticia' }));
    await move(user, 'client', first);
    await move(user, 'client', second);
    const race = raceBeforeBatch();
    const results = await Promise.all([restore(user, 'client', first, 'admin', race), restore(user, 'client', second, 'admin', race)]);
    expect(results.filter((result) => result.status === 'applied')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'invalid' && result.reason === 'duplicate_active')).toHaveLength(1);
    const states = [await fields('client', first), await fields('client', second)].map((f) => f.binnedAt117 ?? null);
    expect(states.filter((value) => value === null)).toHaveLength(1);
  });

  it('dos sesiones que recuperan insumos del mismo nombre: entra uno y el otro sigue en la papelera', async () => {
    const user = await newClient();
    const first = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo Ficticio' }));
    const second = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'insumo ficticio' }));
    await move(user, 'material', first);
    await move(user, 'material', second);
    const race = raceBeforeBatch();
    const results = await Promise.all([restore(user, 'material', first, 'admin', race), restore(user, 'material', second, 'admin', race)]);
    expect(results.filter((result) => result.status === 'applied')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'invalid' && result.reason === 'duplicate_active')).toHaveLength(1);
    const states = [await fields('material', first), await fields('material', second)].map((f) => f.binnedAt117 ?? null);
    expect(states.filter((value) => value === null)).toHaveLength(1);
  });

  it('un alta concurrente de nombre equivalente justo antes de recuperar no deja dos activos', async () => {
    const user = await newClient();
    const binned = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo Carrera Ficticio' }));
    await move(user, 'material', binned);
    const concurrent = id();
    const race = raceOnceBeforeBatch(async () => {
      expect(await send(user, op(user, 'material', concurrent, 'create', materialFields({ createdBy: user.link.uid, name: 'insumo carrera ficticio' })))).toMatchObject({ status: 'applied' });
    });
    expect(await restore(user, 'material', binned, 'admin', race)).toMatchObject({ status: 'invalid', reason: 'duplicate_active' });
    expect(await fields('material', binned)).toMatchObject({ binnedAt117: at });
    expect(await fields('material', concurrent)).toMatchObject({ name: 'insumo carrera ficticio' });
  });

  it('un renombre concurrente a un nombre equivalente justo antes de recuperar no deja dos activos', async () => {
    const user = await newClient();
    const binned = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo Renombre Ficticio' }));
    const active = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo Otro Ficticio' }));
    await move(user, 'material', binned);
    const race = raceOnceBeforeBatch(async () => {
      expect(await send(user, op(user, 'material', active, 'update', { name: 'insumo renombre ficticio' }, { baseRevision: await revision('material', active) }))).toMatchObject({ status: 'applied' });
    });
    expect(await restore(user, 'material', binned, 'admin', race)).toMatchObject({ status: 'invalid', reason: 'duplicate_active' });
    expect(await fields('material', binned)).toMatchObject({ binnedAt117: at });
    expect(await fields('material', active)).toMatchObject({ name: 'insumo renombre ficticio' });
  });

  it('una recuperación válida no bloquea altas normales posteriores', async () => {
    const user = await newClient();
    const binned = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo Recuperado Ficticio' }));
    await move(user, 'material', binned);
    expect(await restore(user, 'material', binned)).toMatchObject({ status: 'applied' });
    const fresh = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo Nuevo Ficticio' }));
    expect(await fields('material', fresh)).toMatchObject({ name: 'Insumo Nuevo Ficticio' });
  });

  it('rechaza una cotización nueva con una clienta en la papelera y conserva las ya escritas', async () => {
    const user = await newClient();
    const client = await created(user, 'client', clientFields(user));
    const before = id();
    expect(await send(user, op(user, 'quote', before, 'create', quoteFields(user, 1000, { clientId: client })))).toMatchObject({ status: 'applied' });
    await move(user, 'client', client);
    const fresh = await send(user, op(user, 'quote', id(), 'create', quoteFields(user, 1000, { clientId: client })));
    expect(fresh).toMatchObject({ status: 'invalid', reason: 'bad_fields:clientId:papelera' });
    expect(await fields('quote', before)).toMatchObject({ clientId: client });
  });

  it('apartar una cotización ya aceptada de una clienta en la papelera sí crea el pedido (M1)', async () => {
    const user = await newClient();
    const client = await created(user, 'client', clientFields(user));
    const quote = id();
    const base = quoteFields(user, 1000, { clientId: client });
    await user.engine.create('quote', quote, base);
    await user.engine.update('quote', quote, { status: 'enviada', sentAt: '2026-11-13T18:00:00Z', validUntil: '2026-11-16' });
    await user.engine.update('quote', quote, { status: 'aceptada', acceptedAt: '2026-11-13T18:00:00Z' });
    await user.engine.sync();
    await move(user, 'client', client);
    const accepted = await fields('quote', quote);
    const order = await send(user, op(user, 'order', id(), 'create', orderFields(user, quote, accepted, { folio: `${user.link.deviceCode}-0101` })));
    expect(order).toMatchObject({ status: 'applied' });
    expect(order.record?.fields).toMatchObject({ clientId: client });
  });

  describe('pedido cancelado', () => {
    let folio = 200;
    async function cancelled(user: TestClient, opts: { confirm?: boolean; outcome?: 'ninguno' | 'reembolso' | 'credito'; paid?: number; refund?: boolean } = {}): Promise<{ oid: string; history: unknown[]; payment: string | null }> {
      const quote = id();
      const accepted = await acceptedQuote(user, quote);
      await user.engine.sync();
      const oid = id();
      const by = user.link.uid;
      folio += 1;
      const create = orderFields(user, quote, accepted, { folio: `${user.link.deviceCode}-0${folio}` });
      expect(await send(user, op(user, 'order', oid, 'create', create))).toMatchObject({ status: 'applied' });
      const history: unknown[] = [];
      let payment: string | null = null;
      if (opts.paid) {
        payment = id();
        expect(await send(user, op(user, 'payment', payment, 'append', paymentFields(user, oid, opts.paid)))).toMatchObject({ status: 'applied' });
        if (opts.refund) {
          expect(await send(user, op(user, 'payment', id(), 'append', paymentFields(user, oid, -opts.paid, { reverses: payment })))).toMatchObject({ status: 'applied' });
        }
      }
      if (opts.confirm) {
        const confirm = confirmOrderFields(user);
        expect(await send(user, op(user, 'order', oid, 'update', confirm, { baseRevision: await revision('order', oid) }))).toMatchObject({ status: 'applied' });
        history.push(...(JSON.parse(String(confirm.stateHistory)) as unknown[]));
      }
      const from = opts.confirm ? 'confirmado' : 'pendiente_anticipo';
      history.push({ from, to: 'cancelado', at, by });
      const cancel = { state: 'cancelado', cancelledAt: at, cancelOutcome: opts.outcome ?? 'ninguno', stateHistory: JSON.stringify(history) };
      expect(await send(user, op(user, 'order', oid, 'update', cancel, { baseRevision: await revision('order', oid) }))).toMatchObject({ status: 'applied' });
      return { oid, history, payment };
    }

    const reactivate = async (user: TestClient, oid: string, history: unknown[], to = 'pendiente_anticipo', role: Role = 'admin') => send(user, op(user, 'order', oid, 'update', {
      state: to,
      stateHistory: JSON.stringify([...history, { from: 'cancelado', to, at, by: user.link.uid }]),
    }, { baseRevision: await revision('order', oid) }), role);

    const reactivateRefund = async (
      user: TestClient,
      oid: string,
      history: unknown[],
      refund: NonNullable<Operation['reactivateRefund117']>,
      role: Role = 'admin',
      DB: D1Database = env.DB,
    ) => send(user, op(user, 'order', oid, 'update', {
      state: 'pendiente_anticipo',
      stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
    }, { baseRevision: await revision('order', oid), reactivateRefund117: refund }), role, DB);

    const reversalIdsOf = async (paymentId: string) => {
      const { results } = await env.DB.prepare('SELECT payment_id FROM payment_reversal WHERE reverses = ?')
        .bind(paymentId).all<{ payment_id: string }>();
      return results.map((row) => row.payment_id);
    };

    const effectivePayments = async (oid: string): Promise<RefundPayment555[]> => {
      const { results } = await env.DB.prepare(
        "SELECT id, fields FROM records WHERE entity = 'payment' AND deleted_at IS NULL AND json_extract(fields, '$.orderId') = ?",
      ).bind(oid).all<{ id: string; fields: string }>();
      const payments = results.map((row) => {
        const data = JSON.parse(row.fields) as Fields;
        return {
          id: row.id,
          orderId: String(data.orderId),
          amountCents: Number(data.amountCents),
          reverses: typeof data.reverses === 'string' ? data.reverses : null,
          replaces: typeof data.replaces === 'string' ? data.replaces : null,
        };
      });
      return refundablePayments555(oid, payments);
    };

    const received = async (oid: string) => (await env.DB.prepare("SELECT COALESCE(SUM(json_extract(fields, '$.amountCents')), 0) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?").bind(oid).first<{ n: number }>())?.n;

    const paymentsOf = async (oid: string) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?").bind(oid).first<{ n: number }>())?.n;

    it('una sesión revocada durante la reactivación de un pedido cancelado devuelve forbidden sin cambios ni ACK', async () => {
      const user = await newClient();
      const { oid, history } = await cancelled(user);
      const before = await serverRecord('order', oid);
      const operation = op(user, 'order', oid, 'update', {
        state: 'pendiente_anticipo',
        stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
      }, { baseRevision: before!.revision });
      const result = await send(user, operation, 'admin', revokeBeforeBatch(user));
      expect(result).toMatchObject({ status: 'invalid', reason: 'forbidden' });
      const after = await serverRecord('order', oid);
      expect(after?.revision).toBe(before?.revision);
      expect(after?.fields).toBe(before?.fields);
      expect(await appliedRecord(operation)).toBeNull();
    });

    it('una sesión revocada durante la reactivación con reembolso no reactiva, no toca pagos ni deja ACK', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      const before = await serverRecord('order', oid);
      const reversalId = id();
      const operation = op(user, 'order', oid, 'update', {
        state: 'pendiente_anticipo',
        stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
      }, {
        baseRevision: before!.revision,
        reactivateRefund117: {
          confirmedCents: 300,
          reversals: [{ paymentId: payment!, reversalId }],
          effectiveDate: '2026-11-29',
        },
      });
      const result = await send(user, operation, 'admin', revokeBeforeBatch(user));
      expect(result).toMatchObject({ status: 'invalid', reason: 'forbidden' });
      const after = await serverRecord('order', oid);
      expect(after?.revision).toBe(before?.revision);
      expect(after?.fields).toBe(before?.fields);
      expect(await paymentsOf(oid)).toBe(1);
      expect(await received(oid)).toBe(300);
      expect(await reversalIdsOf(payment!)).toEqual([]);
      expect(await appliedRecord(operation)).toBeNull();
    });

    it('una administradora lo reactiva al estado que dejó y conserva su cierre', async () => {
      const user = await newClient();
      const { oid, history } = await cancelled(user);
      expect(await reactivate(user, oid, history)).toMatchObject({ status: 'applied' });
      expect(await fields('order', oid)).toMatchObject({ state: 'pendiente_anticipo', cancelOutcome: 'ninguno' });
    });

    it('con crédito vuelve a confirmado y conserva su pago', async () => {
      const user = await newClient();
      const { oid, history } = await cancelled(user, { confirm: true, outcome: 'credito', paid: 300 });
      expect(await reactivate(user, oid, history, 'confirmado')).toMatchObject({ status: 'applied' });
      expect(await fields('order', oid)).toMatchObject({ state: 'confirmado', cancelOutcome: 'credito' });
      expect(await paymentsOf(oid)).toBe(1);
    });

    it('con reembolso vuelve a Falta anticipo, no a confirmado, y confirmar pide el anticipo otra vez (M2)', async () => {
      const user = await newClient();
      const { oid, history } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300, refund: true });
      expect(await reactivate(user, oid, history, 'confirmado')).toMatchObject({ status: 'invalid', reason: 'bad_state_transition' });
      expect(await reactivate(user, oid, history, 'pendiente_anticipo')).toMatchObject({ status: 'applied' });
      expect(await paymentsOf(oid)).toBe(2);
      const next = JSON.parse(String((await fields('order', oid)).stateHistory)) as unknown[];
      const confirm = await send(user, op(user, 'order', oid, 'update', {
        state: 'confirmado', stateHistory: JSON.stringify([...next, { from: 'pendiente_anticipo', to: 'confirmado', at, by: user.link.uid }]),
      }, { baseRevision: await revision('order', oid) }));
      expect(confirm).toMatchObject({ status: 'invalid', reason: 'advance_reason_required' });
    });

    it('el caso real: cancelar con reembolso no escribe reversa; reactivar exige la reversa de cada pago y deja «Recibido» en 0 (M2, vuelta 3)', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      expect(await received(oid)).toBe(300);
      expect(await reactivate(user, oid, history)).toMatchObject({ status: 'invalid', reason: 'refund_reversal_required' });
      expect(await fields('order', oid)).toMatchObject({ state: 'cancelado' });
      const reversal = paymentFields(user, oid, -300, { reverses: payment, note: 'Reembolso al cancelar' });
      expect(await send(user, op(user, 'payment', id(), 'append', reversal))).toMatchObject({ status: 'applied' });
      expect(await reactivate(user, oid, history)).toMatchObject({ status: 'applied' });
      expect(await received(oid)).toBe(0);
      const next = JSON.parse(String((await fields('order', oid)).stateHistory)) as unknown[];
      const confirm = await send(user, op(user, 'order', oid, 'update', {
        state: 'confirmado', stateHistory: JSON.stringify([...next, { from: 'pendiente_anticipo', to: 'confirmado', at, by: user.link.uid }]),
      }, { baseRevision: await revision('order', oid) }));
      expect(confirm).toMatchObject({ status: 'invalid', reason: 'advance_reason_required' });
    });

    it('a otro estado no se reactiva', async () => {
      const user = await newClient();
      const { oid, history } = await cancelled(user);
      expect(await reactivate(user, oid, history, 'confirmado')).toMatchObject({ status: 'invalid', reason: 'bad_fields:stateHistory:transicion' });
      expect(await fields('order', oid)).toMatchObject({ state: 'cancelado' });
    });

    it('una colaboradora con permiso de pedidos no reactiva', async () => {
      const user = await newClient();
      const { oid, history } = await cancelled(user);
      expect(await reactivate(user, oid, history, 'pendiente_anticipo', 'colaboradora')).toMatchObject({ status: 'invalid', reason: 'forbidden' });
      expect(await fields('order', oid)).toMatchObject({ state: 'cancelado' });
    });

    it('con los datos de entrega ya retirados no se reactiva', async () => {
      const user = await newClient();
      const { oid, history } = await cancelled(user);
      const stored = await fields('order', oid);
      await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'order' AND id = ?")
        .bind(JSON.stringify({ ...stored, anonymizedAt: at }), oid).run();
      expect(await reactivate(user, oid, history)).toMatchObject({ status: 'invalid', reason: 'anonymized' });
    });

    it('reactiva con reembolso en un solo batch: asientos negativos desde el pago real y saldo exacto', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      const reversalId = id();
      const result = await reactivateRefund(user, oid, history, {
        confirmedCents: 300,
        reversals: [{ paymentId: payment!, reversalId }],
        effectiveDate: '2026-11-29',
      });
      expect(result).toMatchObject({
        status: 'applied',
        record: { entity: 'order', fields: { state: 'pendiente_anticipo', cancelOutcome: 'reembolso' } },
      });
      expect(result.related).toHaveLength(1);
      expect(result.related?.[0]).toMatchObject({
        entity: 'payment',
        id: reversalId,
        fields: {
          orderId: oid,
          amountCents: -300,
          method: 'efectivo',
          createdBy: user.link.uid,
          createdAt: '2026-11-29T06:00:00.000Z',
          effectiveDate: '2026-11-29',
          reverses: payment,
          note: 'Reembolso al cancelar',
        },
      });
      expect(await received(oid)).toBe(0);
      expect(await paymentsOf(oid)).toBe(2);
      expect(await reversalIdsOf(payment!)).toEqual([reversalId]);
      expect(await fields('order', oid)).not.toHaveProperty('reactivateRefund117');
      expect(await fields('order', oid)).toMatchObject({ state: 'pendiente_anticipo' });
    });

    it('un pago nuevo cambia el conjunto: conflicto sin cambios y el reintento incluye ambos pagos', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      const extra = id();
      expect(await send(user, op(user, 'payment', extra, 'append', paymentFields(user, oid, 200)))).toMatchObject({ status: 'applied' });
      const before = await revision('order', oid);
      const stale = await reactivateRefund(user, oid, history, {
        confirmedCents: 300,
        reversals: [{ paymentId: payment!, reversalId: id() }],
        effectiveDate: '2026-11-29',
      });
      expect(stale).toMatchObject({ status: 'conflict', reason: 'refund_changed' });
      expect(await revision('order', oid)).toBe(before);
      expect(await fields('order', oid)).toMatchObject({ state: 'cancelado' });
      expect(await paymentsOf(oid)).toBe(2);
      expect(await reversalIdsOf(payment!)).toEqual([]);
      const firstReversal = id();
      const secondReversal = id();
      const retry = await reactivateRefund(user, oid, history, {
        confirmedCents: 500,
        reversals: [
          { paymentId: payment!, reversalId: firstReversal },
          { paymentId: extra, reversalId: secondReversal },
        ],
        effectiveDate: '2026-11-29',
      });
      expect(retry).toMatchObject({ status: 'applied', record: { fields: { state: 'pendiente_anticipo' } } });
      expect(retry.related).toHaveLength(2);
      expect(await paymentsOf(oid)).toBe(4);
      expect(await received(oid)).toBe(0);
      expect(await reversalIdsOf(payment!)).toEqual([firstReversal]);
      expect(await reversalIdsOf(extra)).toEqual([secondReversal]);
    });

    it('un reemplazo invalida la lista vieja: conflicto sin cambios y el reintento revierte el pago efectivo', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      const replacement = id();
      expect(await send(user, op(user, 'payment', replacement, 'append', paymentFields(user, oid, 300, {
        replaces: payment, effectiveDate: '2026-11-14',
      })))).toMatchObject({ status: 'applied' });
      const before = await revision('order', oid);
      const stale = await reactivateRefund(user, oid, history, {
        confirmedCents: 300,
        reversals: [{ paymentId: payment!, reversalId: id() }],
        effectiveDate: '2026-11-29',
      });
      expect(stale).toMatchObject({ status: 'conflict', reason: 'refund_changed' });
      expect(await revision('order', oid)).toBe(before);
      expect(await fields('order', oid)).toMatchObject({ state: 'cancelado' });
      expect(await paymentsOf(oid)).toBe(2);
      expect(await reversalIdsOf(payment!)).toEqual([replacement]);
      expect(await effectivePayments(oid)).toMatchObject([{ id: replacement, amountCents: 300 }]);
      const reversalId = id();
      const retry = await reactivateRefund(user, oid, history, {
        confirmedCents: 300,
        reversals: [{ paymentId: replacement, reversalId }],
        effectiveDate: '2026-11-29',
      });
      expect(retry).toMatchObject({ status: 'applied', record: { fields: { state: 'pendiente_anticipo' } } });
      expect(retry.related).toHaveLength(1);
      expect(retry.related?.[0]).toMatchObject({
        id: reversalId,
        fields: { amountCents: -300, method: 'efectivo', reverses: replacement, effectiveDate: '2026-11-29' },
      });
      expect(await reversalIdsOf(payment!)).toEqual([replacement]);
      expect(await reversalIdsOf(replacement)).toEqual([reversalId]);
      expect(await effectivePayments(oid)).toEqual([]);
      expect(await paymentsOf(oid)).toBe(3);
    });

    it('una colaboradora con permiso de pedidos no usa la reactivación atómica con reembolso', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      const result = await reactivateRefund(user, oid, history, {
        confirmedCents: 300,
        reversals: [{ paymentId: payment!, reversalId: id() }],
        effectiveDate: '2026-11-29',
      }, 'colaboradora');
      expect(result).toMatchObject({ status: 'invalid', reason: 'forbidden' });
      expect(await fields('order', oid)).toMatchObject({ state: 'cancelado' });
      expect(await paymentsOf(oid)).toBe(1);
      expect(await reversalIdsOf(payment!)).toEqual([]);
    });

    it('reintentar el mismo opId devuelve duplicado con pedido y recibo, sin duplicar asientos', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      const reversalId = id();
      const activation = op(user, 'order', oid, 'update', {
        state: 'pendiente_anticipo',
        stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
      }, {
        baseRevision: await revision('order', oid),
        reactivateRefund117: {
          confirmedCents: 300,
          reversals: [{ paymentId: payment!, reversalId }],
          effectiveDate: '2026-11-29',
        },
      });
      const first = await send(user, activation);
      expect(first).toMatchObject({ status: 'applied' });
      expect(first.related).toHaveLength(1);
      const replay = await send(user, activation);
      expect(replay).toMatchObject({
        status: 'duplicate',
        record: { entity: 'order', fields: { state: 'pendiente_anticipo' } },
      });
      expect(replay.related).toHaveLength(1);
      expect(replay.related?.[0]).toMatchObject({
        entity: 'payment',
        id: reversalId,
        fields: { amountCents: -300, reverses: payment, orderId: oid },
      });
      expect(await paymentsOf(oid)).toBe(2);
      expect(await received(oid)).toBe(0);
      expect(await reversalIdsOf(payment!)).toEqual([reversalId]);
    });

    it('reactiva con 60 abonos reales en un batch set-based constante dentro de 50 consultas', async () => {
      const user = await newClient();
      const { oid, history } = await cancelled(user, { confirm: true, outcome: 'reembolso' });
      const payments: { id: string; amountCents: number }[] = [];
      for (let index = 0; index < 60; index += 1) {
        const paymentId = id();
        const amountCents = 100 + index;
        expect(await send(user, op(user, 'payment', paymentId, 'append', paymentFields(user, oid, amountCents)))).toMatchObject({ status: 'applied' });
        payments.push({ id: paymentId, amountCents });
      }
      const reversals = payments.map(() => ({ paymentId: '', reversalId: id() }));
      reversals.forEach((entry, index) => { entry.paymentId = payments[index]!.id; });
      const activation = op(user, 'order', oid, 'update', {
        state: 'pendiente_anticipo',
        stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
      }, {
        baseRevision: await revision('order', oid),
        reactivateRefund117: {
          confirmedCents: payments.reduce((sum, payment) => sum + payment.amountCents, 0),
          reversals,
          effectiveDate: '2026-11-29',
        },
      });
      const budget = new QueryBudget();
      const outcome = await push({ ...env, DB: countingDb(env.DB, budget) } as Env, device(user), [activation], budget, asOf);
      const result = outcome.results[0]!;
      expect(result).toMatchObject({ status: 'applied', record: { fields: { state: 'pendiente_anticipo' } } });
      expect(result.related).toHaveLength(60);
      expect(budget.used).toBeLessThanOrEqual(50);
      expect(await paymentsOf(oid)).toBe(120);
      expect(await received(oid)).toBe(0);
      const { results: rows } = await env.DB.prepare(
        `SELECT r.id, r.seq, r.created_seq, r.received, r.last_op_id, r.updated_by, r.fields,
                c.seq AS log_seq, c.entity, c.entity_id, c.kind, c.actor, c.at
         FROM records r LEFT JOIN change_log c ON c.seq = r.seq
         WHERE r.entity = 'payment' AND r.last_op_id = ? ORDER BY r.seq`,
      ).bind(activation.opId).all<Record<string, unknown>>();
      expect(rows).toHaveLength(60);
      const byReversal = new Map(rows.map((row) => [String(row.id), row]));
      const { results: links } = await env.DB.prepare(
        `SELECT pr.reverses, pr.payment_id FROM payment_reversal pr
         JOIN records r ON r.id = pr.payment_id
         WHERE r.entity = 'payment' AND r.last_op_id = ?`,
      ).bind(activation.opId).all<{ reverses: string; payment_id: string }>();
      expect(links).toHaveLength(60);
      const linksByReversal = new Map(links.map((link) => [link.payment_id, link.reverses]));
      for (const [index, entry] of reversals.entries()) {
        const row = byReversal.get(entry.reversalId);
        expect(row).toMatchObject({
          seq: row?.log_seq, created_seq: row?.log_seq, received: null,
          last_op_id: activation.opId, updated_by: user.link.deviceCode,
          entity: 'payment', entity_id: entry.reversalId, kind: 'append',
          actor: user.link.deviceCode, at: new Date(asOf).toISOString(),
        });
        expect(JSON.parse(String(row?.fields))).toMatchObject({
          orderId: oid, amountCents: -payments[index]!.amountCents, reverses: entry.paymentId,
          createdBy: user.link.uid, createdAt: new Date(asOf).toISOString(),
          effectiveDate: '2026-11-29', note: 'Reembolso al cancelar',
        });
        expect(linksByReversal.get(entry.reversalId)).toBe(entry.paymentId);
      }
      const replay = await send(user, activation);
      expect(replay).toMatchObject({ status: 'duplicate' });
      expect(replay.related).toHaveLength(60);
      expect(await paymentsOf(oid)).toBe(120);
      expect(await reversalIdsOf(payments[0]!.id)).toEqual([reversals[0]!.reversalId]);
    });

    it('deja prefijo cerca del presupuesto con reintento y el siguiente push completa sin duplicar', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      const reversalId = id();
      const activation = op(user, 'order', oid, 'update', {
        state: 'pendiente_anticipo',
        stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
      }, {
        baseRevision: await revision('order', oid),
        reactivateRefund117: {
          confirmedCents: 300,
          reversals: [{ paymentId: payment!, reversalId }],
          effectiveDate: '2026-11-29',
        },
      });
      let fail = true;
      const flaky = new Proxy(env.DB, {
        get(target, property) {
          if (property === 'batch') {
            return async (statements: D1PreparedStatement[]) => {
              if (fail) {
                fail = false;
                throw new Error('guard');
              }
              return target.batch(statements);
            };
          }
          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
      const budget = new QueryBudget(RESERVED_PER_ATTEMPT * 2 - 1);
      const first = await push({ ...env, DB: countingDb(flaky, budget) } as Env, device(user), [activation], budget, asOf);
      expect(first.results).toEqual([]);
      expect(first.retries).toBe(1);
      expect(budget.used).toBeLessThanOrEqual(budget.limit);
      expect(await fields('order', oid)).toMatchObject({ state: 'cancelado' });
      expect(await paymentsOf(oid)).toBe(1);
      expect(await reversalIdsOf(payment!)).toEqual([]);
      const retry = await send(user, activation);
      expect(retry).toMatchObject({ status: 'applied', related: [{ id: reversalId }] });
      expect(await paymentsOf(oid)).toBe(2);
      expect(await reversalIdsOf(payment!)).toEqual([reversalId]);
    });

    it('si el batch falla al final no deja pedido reactivado, asientos ni op aplicada', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      const reversalId = id();
      const before = await revision('order', oid);
      const activation = op(user, 'order', oid, 'update', {
        state: 'pendiente_anticipo',
        stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
      }, {
        baseRevision: before,
        reactivateRefund117: {
          confirmedCents: 300,
          reversals: [{ paymentId: payment!, reversalId }],
          effectiveDate: '2026-11-29',
        },
      });
      const failing = new Proxy(env.DB, {
        get(target, property) {
          if (property === 'batch') {
            return async (statements: D1PreparedStatement[]) => target.batch([
              ...statements,
              target.prepare('INSERT INTO abort_guard (must_not_be_null) VALUES (NULL)'),
            ]);
          }
          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
      const budget = new QueryBudget(500);
      await expect(push(
        { ...env, DB: countingDb(failing, budget) } as Env,
        device(user),
        [activation],
        budget,
        asOf,
      )).rejects.toThrow();
      expect(await revision('order', oid)).toBe(before);
      expect(await fields('order', oid)).toMatchObject({ state: 'cancelado' });
      expect(await paymentsOf(oid)).toBe(1);
      expect(await reversalIdsOf(payment!)).toEqual([]);
      const applied = await env.DB.prepare('SELECT 1 AS ok FROM applied_ops WHERE op_id = ?').bind(activation.opId).first();
      expect(applied).toBeNull();
    });

    it('con crédito el camino atómico de reembolso no toca pagos ni reactiva', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'credito', paid: 300 });
      const result = await reactivateRefund(user, oid, history, {
        confirmedCents: 300,
        reversals: [{ paymentId: payment!, reversalId: id() }],
        effectiveDate: '2026-11-29',
      });
      expect(result).toMatchObject({ status: 'invalid', reason: 'bad_state_transition' });
      expect(await fields('order', oid)).toMatchObject({ state: 'cancelado', cancelOutcome: 'credito' });
      expect(await paymentsOf(oid)).toBe(1);
      expect(await received(oid)).toBe(300);
      expect(await reversalIdsOf(payment!)).toEqual([]);
    });

    it('la barrera papelera_en_pausa rechaza reactivar un cancelado y preserva cancelación y otros tránsitos', async () => {
      const user = await newClient();
      const { oid, history, payment } = await cancelled(user, { confirm: true, outcome: 'reembolso', paid: 300 });
      const paused = { HOLD_MATERIAL_PRESENTATIONS117: 'true' } as Partial<Env>;
      const before = await serverRecord('order', oid);

      const reactivation = op(user, 'order', oid, 'update', {
        state: 'pendiente_anticipo',
        stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
      }, { baseRevision: await revision('order', oid) });
      expect(await send(user, reactivation, 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'invalid', reason: 'papelera_en_pausa' });
      expect(await appliedRecord(reactivation)).toBeNull();
      expect(await serverRecord('order', oid)).toMatchObject({ revision: before?.revision, fields: before?.fields });

      const reversalId = id();
      const refundReactivation = op(user, 'order', oid, 'update', {
        state: 'pendiente_anticipo',
        stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'pendiente_anticipo', at, by: user.link.uid }]),
      }, {
        baseRevision: await revision('order', oid),
        reactivateRefund117: {
          confirmedCents: 300,
          reversals: [{ paymentId: payment!, reversalId }],
          effectiveDate: '2026-11-29',
        },
      });
      expect(await send(user, refundReactivation, 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'invalid', reason: 'papelera_en_pausa' });
      expect(await paymentsOf(oid)).toBe(1);
      expect(await reversalIdsOf(payment!)).toEqual([]);

      const quote = id();
      const accepted = await acceptedQuote(user, quote);
      await user.engine.sync();
      const toCancel = id();
      expect(await send(user, op(user, 'order', toCancel, 'create', orderFields(user, quote, accepted, { folio: `${user.link.deviceCode}-0301` })), 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'applied' });
      const cancel = {
        state: 'cancelado',
        cancelledAt: at,
        cancelOutcome: 'ninguno',
        stateHistory: JSON.stringify([{ from: 'pendiente_anticipo', to: 'cancelado', at, by: user.link.uid }]),
      };
      expect(await send(user, op(user, 'order', toCancel, 'update', cancel, { baseRevision: await revision('order', toCancel) }), 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'applied' });
      expect(await fields('order', toCancel)).toMatchObject({ state: 'cancelado' });

      const secondQuote = id();
      const secondAccepted = await acceptedQuote(user, secondQuote);
      await user.engine.sync();
      const toConfirm = id();
      expect(await send(user, op(user, 'order', toConfirm, 'create', orderFields(user, secondQuote, secondAccepted, { folio: `${user.link.deviceCode}-0302` })), 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'applied' });
      expect(await send(user, op(user, 'order', toConfirm, 'update', confirmOrderFields(user), { baseRevision: await revision('order', toConfirm) }), 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'applied' });
      expect(await fields('order', toConfirm)).toMatchObject({ state: 'confirmado' });

      expect(await send(user, refundReactivation)).toMatchObject({ status: 'applied', related: [{ id: reversalId }] });
      expect(await fields('order', oid)).toMatchObject({ state: 'pendiente_anticipo' });
    });
  });

  it('la barrera papelera_en_pausa rechaza solo mutaciones #555 y mantiene la lectura y las operaciones ajenas', async () => {
    const user = await newClient();
    const material = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo pausa ficticio' }));
    const batch = 'lote-pausa-555';
    expect(await send(user, op(user, 'material', material, 'update', { binnedAt117: at, binBatch117: batch }, { baseRevision: await revision('material', material) }))).toMatchObject({ status: 'applied' });
    const existing = await serverRecord('material', material);
    const paused = { HOLD_MATERIAL_PRESENTATIONS117: 'true' } as Partial<Env>;

    const epoch = (await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>())?.value ?? '';
    const pulled = await pull({ ...env, ...paused } as Env, device(user), 0, epoch);
    expect(pulled.records.find((record) => record.entity === 'material' && record.id === material)?.fields).toMatchObject({
      binnedAt117: at, binBatch117: batch, name: 'Insumo pausa ficticio',
    });

    const recover = op(user, 'material', material, 'update', { binnedAt117: null }, { baseRevision: await revision('material', material) });
    expect(await send(user, recover, 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'invalid', reason: 'papelera_en_pausa' });
    expect(await appliedRecord(recover)).toBeNull();
    expect(await serverRecord('material', material)).toMatchObject({ revision: existing?.revision, fields: existing?.fields });

    const active = await created(user, 'material', materialFields({ createdBy: user.link.uid, name: 'Insumo activo pausa ficticio' }));
    expect(await send(user, op(user, 'material', active, 'update', { binnedAt117: at }, { baseRevision: await revision('material', active) }), 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'invalid', reason: 'papelera_en_pausa' });
    expect(await send(user, op(user, 'material', active, 'update', { binnedAt117: at, binBatch117: batch }, { baseRevision: await revision('material', active) }), 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'invalid', reason: 'papelera_en_pausa' });

    const bundled = id();
    const bundleCreate = op(user, 'material', bundled, 'create', {
      ...materialFields({ createdBy: user.link.uid, name: 'Insumo lote pausa ficticio' }),
      binnedAt117: at,
      binBatch117: batch,
    });
    expect(await send(user, bundleCreate, 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'invalid', reason: 'papelera_en_pausa' });
    expect(await appliedRecord(bundleCreate)).toBeNull();
    expect(await serverRecord('material', bundled)).toBeNull();

    expect(await send(user, op(user, 'material', active, 'update', { name: 'Insumo activo renombrado ficticio' }, { baseRevision: await revision('material', active) }), 'admin', env.DB, asOf, paused)).toMatchObject({ status: 'applied' });
    expect(await fields('material', active)).toMatchObject({ name: 'Insumo activo renombrado ficticio' });

    expect(await send(user, op(user, 'material', active, 'update', { binnedAt117: at }, { baseRevision: await revision('material', active) }))).toMatchObject({ status: 'applied' });
    expect(await fields('material', active)).toMatchObject({ binnedAt117: at });
  });
});
