import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { countingDb, QueryBudget } from '../src/db-budget';
import type { DeviceContext, Env } from '../src/env';
import { push } from '../src/sync';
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

async function send(user: TestClient, operation: Operation, role: Role = 'admin', DB: D1Database = env.DB, now = asOf) {
  const budget = new QueryBudget();
  const { results } = await push({ ...env, DB: countingDb(DB, budget) } as Env, device(user, role), [operation], budget, now);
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
    const client = await created(mover, 'client', clientFields(mover));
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
    const early = await created(mover, 'client', clientFields(mover));
    const late = await created(mover, 'client', clientFields(mover));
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

  it('un registro sin binnedAt117, escrito antes de #555, se mueve y se recupera igual', async () => {
    const user = await newClient();
    const material = id();
    // Stored as an older Worker left it: the field does not exist at all.
    await env.DB.prepare("INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES ('material', ?, 4, NULL, 'D9', 0, 0, NULL, ?)")
      .bind(material, JSON.stringify(materialFields())).run();
    expect(await move(user, 'material', material)).toMatchObject({ status: 'applied' });
    expect(await restore(user, 'material', material)).toMatchObject({ status: 'applied' });
    expect(await fields('material', material)).toMatchObject({ binnedAt117: null, name: 'Material ficticio' });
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
    const material = await created(mover, 'material', materialFields({ createdBy: mover.link.uid }));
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

    const received = async (oid: string) => (await env.DB.prepare("SELECT COALESCE(SUM(json_extract(fields, '$.amountCents')), 0) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?").bind(oid).first<{ n: number }>())?.n;

    const paymentsOf = async (oid: string) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?").bind(oid).first<{ n: number }>())?.n;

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
  });
});
