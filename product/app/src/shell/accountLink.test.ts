import { describe, expect, it } from 'vitest';
import { META, NetworkError, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { readCredential } from '../platform/vault';
import { UnlinkedTransport } from '../sync/http-transport';
import { floristError } from './floristError';
import {
  ORDERS_CAPABILITY, PROTOCOL_VERSION, type Fields, type Operation, type OpResult, type PullResponse, type PushRequest,
  type PushResponse, type RemoteRecord,
} from '../../../shared/src/protocol/types';
import { keepImage, pendingImages, readImage } from '../catalog/images';
import {
  carryLocalWork, countUnsent, describeUnsent, EMAIL_META, LOCAL_AUTHOR_ID, parkUnsent, switchAccount, planLink, readLocalLink,
  readParked, restoreParked, sendCarriedWork, summarizeUnsent, switchWarning, tokenEmail, tokenUid, UID_META,
} from './accountLink';

// Fictitious account, device and client only (D-031).
const ACCOUNT = 'uid-cuenta-ana';
const OTHER_ACCOUNT = 'uid-cuenta-bety';
const DEVICE = '11111111-2222-4333-8444-555555555555';

/** A phone that was linked to ACCOUNT, has one change not yet sent, and lost its credential. */
async function phoneWithoutCredential() {
  const store = new MemoryRecordStore();
  await store.setMeta({ deviceId: DEVICE, deviceCode: 'D7', [UID_META]: ACCOUNT, [META.epoch]: 'epoca-1', credential: null });
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: DEVICE, deviceCode: 'D7' }, () => 'op-1');
  await engine.create('client', 'clienta-1', { name: 'Clienta Ficticia', phone: '5550000000' });
  return store;
}

describe('#262: the phone keeps the account data but lost the credential', () => {
  it('keeps the data as the same account and asks for its password, not as a phone without an account', async () => {
    const store = await phoneWithoutCredential();
    expect(await store.listPending()).toHaveLength(1);

    const local = await readLocalLink(store, readCredential);

    expect(local).toEqual({ kind: 'needs-password', deviceId: DEVICE, deviceCode: 'D7' });
  });

  it('signing in again with the same account renews the device and keeps the pending change', async () => {
    const store = await phoneWithoutCredential();
    const local = await readLocalLink(store, readCredential);

    const plan = planLink({
      deviceId: await store.getMeta('deviceId'),
      // A lost credential is noticed before any sync answered unauthenticated, so the state is still empty.
      syncState: await store.getMeta(META.syncState),
      canRenew: local.kind !== 'local',
      storedUid: await store.getMeta(UID_META),
      signedInUid: ACCOUNT,
      unsent: (await store.listPending()).length,
      keepUnsent: false,
      parkedUids: [],
    });

    expect(plan).toEqual({ kind: 'renew', deviceId: DEVICE });
  });

  it('a different account does not touch what was not sent until the florist decides', async () => {
    const store = await phoneWithoutCredential();
    const local = await readLocalLink(store, readCredential);
    const input = {
      deviceId: await store.getMeta('deviceId'),
      syncState: await store.getMeta(META.syncState),
      canRenew: local.kind !== 'local',
      storedUid: await store.getMeta(UID_META),
      signedInUid: OTHER_ACCOUNT,
      unsent: (await store.listPending()).length,
      parkedUids: [],
    };

    expect(planLink({ ...input, keepUnsent: false })).toEqual({ kind: 'confirm-switch', unsent: 1 });
    // P-13: when she chooses to sign in anyway, the work is kept aside, never erased.
    expect(planLink({ ...input, keepUnsent: true })).toEqual({ kind: 'first-link', park: true, restore: false });
  });
});

describe('#262: edges of the sign-in decision', () => {
  const base = { deviceId: DEVICE, syncState: null, canRenew: true, storedUid: ACCOUNT, signedInUid: ACCOUNT, unsent: 0, keepUnsent: false, parkedUids: [] as string[] };

  it('a phone in local mode and a revoked phone still start from a clean store', async () => {
    expect(planLink({ ...base, deviceId: null, canRenew: false })).toEqual({ kind: 'first-link', park: false, restore: false });
    expect(planLink({ ...base, syncState: 'revoked' })).toEqual({ kind: 'first-link', park: false, restore: false });
    const revoked = new MemoryRecordStore();
    await revoked.setMeta({ deviceId: DEVICE, deviceCode: 'D7', [META.syncState]: 'revoked' });
    expect(await readLocalLink(revoked, readCredential)).toEqual({ kind: 'local' });
  });

  it('a linked phone with its credential stays linked', async () => {
    const store = await phoneWithoutCredential();
    await store.setMeta({ credential: `${DEVICE}.secreto-ficticio` });
    expect(await readLocalLink(store, readCredential)).toEqual({ kind: 'linked', deviceId: DEVICE, deviceCode: 'D7', credential: `${DEVICE}.secreto-ficticio` });
  });

  it('an expired device of the same account renews, as before', () => {
    expect(planLink({ ...base, syncState: 'needs_password', unsent: 3 })).toEqual({ kind: 'renew', deviceId: DEVICE });
  });

  it('an unknown account on either side tries to renew; the Worker refuses another account', () => {
    expect(planLink({ ...base, storedUid: null, signedInUid: OTHER_ACCOUNT, unsent: 2 })).toEqual({ kind: 'renew', deviceId: DEVICE });
    expect(planLink({ ...base, signedInUid: null, unsent: 2 })).toEqual({ kind: 'renew', deviceId: DEVICE });
  });

  it('another account with nothing unsent links without asking', () => {
    expect(planLink({ ...base, signedInUid: OTHER_ACCOUNT })).toEqual({ kind: 'first-link', park: false, restore: false });
  });

  it('counts queued changes, refused changes and queued photos as unsent', async () => {
    const store = await phoneWithoutCredential();
    expect(await countUnsent(store)).toBe(1);
  });

  it('reads the account of an ID token and gives up on a malformed one', () => {
    const encode = (value: object) => btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(tokenUid(`${encode({ alg: 'RS256' })}.${encode({ sub: ACCOUNT, user_id: ACCOUNT })}.firma`)).toBe(ACCOUNT);
    expect(tokenUid('no-es-un-token')).toBeNull();
    expect(tokenUid('a.%%%.b')).toBeNull();
  });

  it('the warning names how much waits and says nothing is erased yet', () => {
    expect(switchWarning(1)).toContain('un cambio de la cuenta anterior');
    expect(switchWarning(3)).toContain('3 cambios');
    expect(switchWarning(3)).not.toContain('borra');
    // The session shows it through floristError, which drops messages it does not recognize.
    expect(floristError(new Error(switchWarning(3)))).toBe(switchWarning(3));
  });
});

// P-13: another account signs in on a phone with unsent work. Fictitious data only (D-031).
const EMAIL = 'floreria.ficticia@ejemplo.com';

function op(opId: string, entity: Operation['entity'], entityId: string, fields: Operation['fields']): Operation {
  return { opId, deviceId: DEVICE, entity, entityId, kind: 'create', fields, protocolVersion: PROTOCOL_VERSION };
}

/** ACCOUNT's phone with two orders, one payment, one client and one photo not yet sent. */
async function phoneWithWork() {
  const store = await phoneWithoutCredential();
  await store.setMeta({ [EMAIL_META]: EMAIL, [META.folioLocalHigh]: '13' });
  for (const [id, folio] of [['pedido-12', 'D7-0012'], ['pedido-13', 'D7-0013']] as const) {
    const fields = { folio, clientId: 'clienta-1' };
    await store.saveLocalMutation({ entity: 'order', id, revision: 0, lastOpId: `op-${id}`, updatedBy: ACCOUNT, seq: 0, deleted: false, fields }, op(`op-${id}`, 'order', id, fields));
  }
  const payment = { orderId: 'pedido-12', amountCents: 35000 };
  await store.saveLocalMutation({ entity: 'payment', id: 'pago-1', revision: 0, lastOpId: 'op-pago-1', updatedBy: ACCOUNT, seq: 0, deleted: false, fields: payment }, op('op-pago-1', 'payment', 'pago-1', payment));
  await keepImage(store, 'foto-1', { type: 'image/jpeg', base64: 'Zm90byBmaWN0aWNpYQ==' });
  return store;
}

describe('P-13: the previous account\'s unsent work is kept, never erased', () => {
  it('says what would be lost by kind: orders with their folios, payments, clients and photos', async () => {
    const summary = await summarizeUnsent(await phoneWithWork());
    expect(summary).toEqual({ orders: ['D7-0012', 'D7-0013'], payments: 1, clients: ['Clienta Ficticia'], quotes: 0, catalog: 0, photos: 1, recovered: 0 });
    expect(describeUnsent(summary)).toBe('2 pedidos, 1 pago, 1 clienta y 1 foto');
    expect(describeUnsent({ ...summary, orders: [], payments: 0, clients: [], photos: 0, catalog: 2 })).toBe('2 cambios de precios');
    // D-056: what a restore took travels with its account and is named in its row, never shown to another account.
    expect(describeUnsent({ ...summary, recovered: 3 })).toBe('2 pedidos, 1 pago, 1 clienta, 1 foto y 3 cosas perdidas al restaurar');
  });

  it('D-056: an account with nothing unsent still takes what a restore took from it aside, and only it gets it back', async () => {
    const lost = JSON.stringify([
      { entity: 'client', id: 'clienta-perdida', deleted: false, fields: { name: 'Clienta perdida ficticia', phone: '5550000001' } },
      { entity: 'order', id: 'pedido-borrado', deleted: true, fields: {} },
    ]);
    const store = new MemoryRecordStore();
    await store.setMeta({ deviceId: DEVICE, deviceCode: 'D7', [UID_META]: ACCOUNT, [EMAIL_META]: EMAIL, [META.recovered]: lost, installId: 'instalacion-1' });
    const deps = { clearCredential: async () => {}, saveCredential: async () => {}, newId: () => 'cambio-1', now: () => '2026-12-11T12:00:00.000Z' };
    await switchAccount(store, {
      park: false, enteringUid: OTHER_ACCOUNT, restore: false, credential: 'credencial-ficticia',
      deviceMeta: { deviceId: 'otro-dispositivo', deviceCode: 'E2', [UID_META]: OTHER_ACCOUNT },
    }, deps);
    // The other account sees no name, phone nor order of hers: only the masked row with how much waits.
    expect(await store.getMeta(META.recovered)).toBeNull();
    const parked = await readParked(store);
    expect(parked.map((entry) => entry.uid)).toEqual([ACCOUNT]);
    expect(parked[0]!.recovered).toBe(lost);
    expect(describeUnsent(parked[0]!.summary)).toBe('1 cosa perdida al restaurar');

    await switchAccount(store, {
      park: false, enteringUid: ACCOUNT, restore: true, credential: 'credencial-ficticia-2',
      deviceMeta: { deviceId: DEVICE, deviceCode: 'D7', [UID_META]: ACCOUNT },
    }, { ...deps, newId: () => 'cambio-2' });
    expect(await store.getMeta(META.recovered)).toBe(lost);
    expect(await readParked(store)).toEqual([]);
  });

  it('P-19 B: lo que marcó «Ya lo capturé» sigue oculto cuando su cuenta vuelve, y otra cuenta no lo ve', async () => {
    const lost = JSON.stringify([
      { entity: 'client', id: 'clienta-perdida', deleted: false, fields: { name: 'Clienta perdida ficticia' } },
      { entity: 'quote', id: 'cotizacion-perdida', deleted: false, fields: { title: 'Ramo ficticio' } },
    ]);
    const store = new MemoryRecordStore();
    await store.setMeta({
      deviceId: DEVICE, deviceCode: 'D7', [UID_META]: ACCOUNT, [EMAIL_META]: EMAIL, [META.recovered]: lost,
      [META.recoveredHidden]: JSON.stringify(['client:clienta-perdida', 'order:ya-no-esta']), installId: 'instalacion-1',
    });
    const deps = { clearCredential: async () => {}, saveCredential: async () => {}, newId: () => 'cambio-1', now: () => '2026-12-13T12:00:00.000Z' };
    await switchAccount(store, {
      park: false, enteringUid: OTHER_ACCOUNT, restore: false, credential: 'credencial-ficticia',
      deviceMeta: { deviceId: 'otro-dispositivo', deviceCode: 'E2', [UID_META]: OTHER_ACCOUNT },
    }, deps);
    expect(await store.getMeta(META.recoveredHidden)).toBeNull();

    await switchAccount(store, {
      park: false, enteringUid: ACCOUNT, restore: true, credential: 'credencial-ficticia-2',
      deviceMeta: { deviceId: DEVICE, deviceCode: 'D7', [UID_META]: ACCOUNT },
    }, { ...deps, newId: () => 'cambio-2' });
    expect(await store.getMeta(META.recovered)).toBe(lost);
    // Solo vuelven las marcas de lo que está en la lista.
    expect(JSON.parse((await store.getMeta(META.recoveredHidden))!)).toEqual(['client:clienta-perdida']);
  });

  it('D-056: the same account linking again keeps what a restore took in place', async () => {
    const lost = JSON.stringify([{ entity: 'client', id: 'clienta-perdida', deleted: false, fields: { name: 'Clienta perdida ficticia' } }]);
    const store = new MemoryRecordStore();
    await store.setMeta({ deviceId: DEVICE, deviceCode: 'D7', [UID_META]: ACCOUNT, [META.recovered]: lost });
    await switchAccount(store, {
      park: false, enteringUid: ACCOUNT, restore: false, credential: 'credencial-ficticia',
      deviceMeta: { deviceId: 'dispositivo-nuevo', deviceCode: 'D8', [UID_META]: ACCOUNT },
    }, { clearCredential: async () => {}, saveCredential: async () => {}, newId: () => 'cambio-1', now: () => '2026-12-11T12:00:00.000Z' });
    expect(await store.getMeta(META.recovered)).toBe(lost);
    expect(await readParked(store)).toEqual([]);
  });

  it('kept aside, the work survives the wipe of another account\'s first link', async () => {
    const store = await phoneWithWork();
    const aside = await parkUnsent(store, '2026-12-11T12:00:00.000Z');
    expect(aside).toMatchObject({ uid: ACCOUNT, email: EMAIL, deviceId: DEVICE, deviceCode: 'D7', folioLocalHigh: '13' });
    expect(aside?.ops.map((entry) => entry.opId)).toEqual(['op-1', 'op-pedido-12', 'op-pedido-13', 'op-pago-1']);

    // What useSession does for the other account (accountSwitch.test.ts cuts it at every write).
    await switchAccount(store, {
      park: true, enteringUid: OTHER_ACCOUNT, restore: false, credential: 'credencial-ficticia',
      deviceMeta: { deviceId: 'otro-dispositivo', deviceCode: 'E2', [UID_META]: OTHER_ACCOUNT },
    }, { clearCredential: async () => {}, saveCredential: async () => {}, newId: () => 'cambio-1', now: () => '2026-12-11T12:00:00.000Z' });
    expect(await store.getMeta('deviceId')).toBe('otro-dispositivo');
    expect(await store.listPending()).toHaveLength(0);
    const parked = await readParked(store);
    expect(parked.map((entry) => entry.uid)).toEqual([ACCOUNT]);
    expect(describeUnsent(parked[0]!.summary)).toBe('2 pedidos, 1 pago, 1 clienta y 1 foto');
  });

  it('when that account signs in again, its work goes back to the outbox as its own device', async () => {
    const store = await phoneWithWork();
    const aside = (await parkUnsent(store, '2026-12-11T12:00:00.000Z'))!;
    await store.wipe();
    await store.setMeta({ deviceId: DEVICE, deviceCode: 'D7', [UID_META]: ACCOUNT, [META.folioServerHigh]: '9' });

    await restoreParked(store, aside);

    const pending = await store.listPending();
    expect(pending.map((entry) => entry.op.opId)).toEqual(['op-1', 'op-pedido-12', 'op-pedido-13', 'op-pago-1']);
    expect(pending.every((entry) => entry.op.deviceId === DEVICE)).toBe(true);
    expect((await store.getRecord('order', 'pedido-13'))?.fields.folio).toBe('D7-0013');
    expect(await store.getMeta(META.folioLocalHigh)).toBe('13');
    expect(await pendingImages(store)).toBe(1);
    expect(await readImage(store, 'foto-1')).toEqual({ type: 'image/jpeg', base64: 'Zm90byBmaWN0aWNpYQ==' });
  });

  it('nothing to keep aside when nothing is unsent or the phone has no account', async () => {
    const empty = new MemoryRecordStore();
    await empty.setMeta({ deviceId: DEVICE, deviceCode: 'D7', [UID_META]: ACCOUNT });
    expect(await parkUnsent(empty, '2026-12-11T12:00:00.000Z')).toBeNull();
    const local = new MemoryRecordStore();
    expect(await parkUnsent(local, '2026-12-11T12:00:00.000Z')).toBeNull();
  });

  it('the account whose work waits aside gets it back when it signs in, from any phone state', () => {
    const base = { deviceId: 'otro-dispositivo', syncState: null, canRenew: true, storedUid: OTHER_ACCOUNT, signedInUid: ACCOUNT, unsent: 0, keepUnsent: false, parkedUids: [ACCOUNT] };
    expect(planLink(base)).toEqual({ kind: 'first-link', park: false, restore: true });
    // The other account's own unsent work is asked about first, then kept aside too.
    expect(planLink({ ...base, unsent: 2 })).toEqual({ kind: 'confirm-switch', unsent: 2 });
    expect(planLink({ ...base, unsent: 2, keepUnsent: true })).toEqual({ kind: 'first-link', park: true, restore: true });
    expect(planLink({ ...base, deviceId: null, canRenew: false })).toEqual({ kind: 'first-link', park: false, restore: true });
  });

  it('reads the e-mail of an ID token to name the account', () => {
    const encode = (value: object) => btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(tokenEmail(`${encode({ alg: 'RS256' })}.${encode({ sub: ACCOUNT, email: EMAIL })}.firma`)).toBe(EMAIL);
    expect(tokenEmail(`${encode({ alg: 'RS256' })}.${encode({ sub: ACCOUNT })}.firma`)).toBeNull();
  });
});

// Realistic in-memory Worker CAS transport: mirrors #555 Worker push semantics (applied op ids, exact revision CAS
// with prevOpId chaining only for ordinary updates, atomic refund reactivation writing reversals and rejecting a
// changed effective payment set or a reversal id already in use, related records on duplicate).
const CARRIED_TEST_NOW = '2026-11-29T05:00:00.000Z';
function casWorker(identity: { deviceId: string; deviceCode: string; uid: string }) {
  const records = new Map<string, RemoteRecord>();
  const applied = new Map<string, true>();
  const reversed = new Set<string>();
  const pushed: Operation[] = [];
  const events: string[] = [];
  let seq = 0;
  const key = (entity: string, id: string) => `${entity}:${id}`;
  const copy = (record: RemoteRecord): RemoteRecord => ({ ...record, fields: { ...record.fields } });
  const nextSeq = () => ++seq;
  const invalid = (op: Operation, reason: string, record: RemoteRecord | null): OpResult =>
    ({ opId: op.opId, status: 'invalid', reason, record: record && copy(record) });
  const conflict = (op: Operation, reason: string, record: RemoteRecord | null): OpResult =>
    ({ opId: op.opId, status: 'conflict', reason, record: record && copy(record) });
  const gone = (op: Operation, record: RemoteRecord | null): OpResult =>
    ({ opId: op.opId, status: 'gone', record: record && copy(record) });

  function apply(op: Operation): OpResult {
    if (op.deviceId !== identity.deviceId) return invalid(op, 'device_mismatch', null);
    if (applied.has(op.opId)) {
      const current = records.get(key(op.entity, op.entityId)) ?? null;
      const related = op.reactivateRefund117
        ? [...records.values()].filter((record) => record.entity === 'payment' && record.lastOpId === op.opId
          && record.fields.orderId === op.entityId && !record.deleted)
        : [];
      return {
        opId: op.opId, status: 'duplicate', record: current && copy(current),
        ...(related.length > 0 ? { related: related.map(copy) } : {}),
      };
    }
    if (op.kind === 'create') {
      const current = records.get(key(op.entity, op.entityId));
      if (current) return current.deleted ? gone(op, current) : invalid(op, 'id_in_use', current);
      const record: RemoteRecord = {
        entity: op.entity, id: op.entityId, revision: 1, lastOpId: op.opId, updatedBy: identity.deviceCode,
        seq: nextSeq(), deleted: false, fields: { ...op.fields },
      };
      records.set(key(op.entity, op.entityId), record);
      applied.set(op.opId, true);
      events.push(`${op.entity}:create:${op.entityId}`);
      return { opId: op.opId, status: 'applied', record: copy(record) };
    }
    if (op.kind === 'append') {
      if (op.entity !== 'payment') return invalid(op, 'kind_not_allowed', null);
      if (records.has(key('payment', op.entityId))) return invalid(op, 'id_in_use', null);
      const order = records.get(key('order', String(op.fields.orderId)));
      if (!order) return invalid(op, 'unknown_order', null);
      if (order.deleted) return gone(op, null);
      const reverses = typeof op.fields.reverses === 'string' ? op.fields.reverses : null;
      if (reverses !== null) {
        const original = records.get(key('payment', reverses));
        if (!original || original.deleted) return invalid(op, 'unknown_payment', null);
        if (
          reverses === op.entityId || original.fields.orderId !== op.fields.orderId
          || Number(original.fields.amountCents) <= 0 || Number(op.fields.amountCents) !== -Number(original.fields.amountCents)
          || original.fields.method !== op.fields.method || reversed.has(reverses)
        ) return invalid(op, 'reversal_mismatch', null);
      }
      const record: RemoteRecord = {
        entity: 'payment', id: op.entityId, revision: 1, lastOpId: op.opId, updatedBy: identity.deviceCode,
        seq: nextSeq(), deleted: false, fields: { ...op.fields },
      };
      records.set(key('payment', op.entityId), record);
      if (reverses !== null) reversed.add(reverses);
      applied.set(op.opId, true);
      events.push(`payment:append:${op.entityId}`);
      return { opId: op.opId, status: 'applied', record: copy(record) };
    }
    if (op.kind === 'update') {
      const current = records.get(key(op.entity, op.entityId));
      if (!current) return invalid(op, 'unknown_record', null);
      if (current.deleted) return gone(op, current);
      const payload = op.reactivateRefund117;
      const chained = !payload && op.prevOpId != null && current.lastOpId === op.prevOpId && current.updatedBy === identity.deviceCode;
      if (current.revision !== op.baseRevision && !chained) return conflict(op, 'stale_revision', current);
      let related: RemoteRecord[] = [];
      if (payload) {
        const effective = [...records.values()].filter((record) => record.entity === 'payment' && !record.deleted
          && record.fields.orderId === op.entityId && Number(record.fields.amountCents) > 0
          && record.fields.reverses == null && record.fields.replaces == null && !reversed.has(record.id));
        const total = effective.reduce((sum, record) => sum + Number(record.fields.amountCents), 0);
        const expected = payload.reversals.map((entry) => entry.paymentId);
        if (
          expected.length !== effective.length
          || expected.some((id) => !effective.some((record) => record.id === id))
          || total !== payload.confirmedCents
        ) return conflict(op, 'refund_changed', current);
        const reversalIds = payload.reversals.map((entry) => entry.reversalId);
        if (new Set(reversalIds).size !== reversalIds.length
          || reversalIds.some((id) => records.has(key('payment', id)) || reversed.has(id))) {
          return conflict(op, 'reversal_id_in_use', current);
        }
        const updated: RemoteRecord = {
          ...current, revision: current.revision + 1, lastOpId: op.opId, updatedBy: identity.deviceCode,
          seq: nextSeq(), fields: { ...current.fields, ...op.fields },
        };
        records.set(key(op.entity, op.entityId), updated);
        related = payload.reversals.map((entry) => {
          const original = effective.find((record) => record.id === entry.paymentId);
          if (!original) throw new Error('Pago original de prueba no encontrado.');
          const method = original.fields.method;
          if (typeof method !== 'string') throw new Error('Pago original de prueba sin método.');
          const reversal: RemoteRecord = {
            entity: 'payment', id: entry.reversalId, revision: 1, lastOpId: op.opId, updatedBy: identity.deviceCode,
            seq: nextSeq(), deleted: false,
            fields: {
              orderId: op.entityId, amountCents: -Number(original.fields.amountCents), method,
              effectiveDate: payload.effectiveDate, reverses: entry.paymentId, note: 'Reembolso al cancelar',
              createdAt: CARRIED_TEST_NOW, createdBy: identity.uid,
            },
          };
          records.set(key('payment', reversal.id), reversal);
          reversed.add(entry.paymentId);
          return reversal;
        });
        applied.set(op.opId, true);
        events.push(`order:refund:${op.entityId}`);
        return {
          opId: op.opId, status: 'applied', record: copy(updated),
          ...(related.length > 0 ? { related: related.map(copy) } : {}),
        };
      }
      const updated: RemoteRecord = {
        ...current, revision: current.revision + 1, lastOpId: op.opId, updatedBy: identity.deviceCode,
        seq: nextSeq(), fields: { ...current.fields, ...op.fields },
      };
      records.set(key(op.entity, op.entityId), updated);
      applied.set(op.opId, true);
      events.push(`${op.entity}:update:${op.entityId}`);
      return { opId: op.opId, status: 'applied', record: copy(updated) };
    }
    return invalid(op, 'kind_not_allowed', null);
  }

  const transport: Transport = {
    push: async (request: PushRequest) => {
      pushed.push(...request.ops);
      return {
        status: 200,
        body: { epoch: request.epoch, results: request.ops.map(apply) } as PushResponse,
      };
    },
    pull: async (cursor: number, epoch: string) => {
      const rows = [...records.values()].filter((record) => record.seq > cursor).sort((a, b) => a.seq - b.seq);
      const nextCursor = rows.at(-1)?.seq ?? cursor;
      return {
        status: 200,
        body: {
          epoch, records: rows.map(copy), nextCursor, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY],
        } as PullResponse,
      };
    },
  };
  return { transport, pushed, events, records };
}

describe('#555: guest refund reactivation copied to an account goes through the engine, not loose reversals', () => {
  const NOW = CARRIED_TEST_NOW;
  const NEW_DEVICE = '99999999-2222-4333-8444-555555555555';

  it('sends guest-born refund reactivation atomically with exact CAS revision, canonical ACK and no duplicates', async () => {
    const store = new MemoryRecordStore();
    await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
    let guestId = 0;
    const guest = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, () => `guest-${++guestId}`);
    const orderFields: Fields = {
      createdBy: LOCAL_AUTHOR_ID, createdAt: '2026-11-20T18:00:00Z', quoteId: 'q-1', folio: 'L0-0001', origin: 'propio',
      description: 'Ramo invitado ficticio',
      lines: JSON.stringify([{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: 30000, applyFactor: false }]),
      itemsCents: 30000, shippingCents: 0, totalCents: 30000, modality: 'recoleccion',
      deliveryDate: '2026-12-01', recipientName: 'Alma Ficticia',
      state: 'confirmado', stateHistory: '[]',
      ruleOverrides: JSON.stringify([{ rule: 'anticipo', reason: 'pedido de invitada ficticia', at: '2026-11-20T18:00:00Z', by: LOCAL_AUTHOR_ID }]),
    };
    await guest.create('order', 'o-1', orderFields);
    await guest.appendPayment('p-1', {
      orderId: 'o-1', amountCents: 30000, method: 'efectivo', effectiveDate: '2026-11-20',
      createdAt: '2026-11-20T18:00:00Z', createdBy: LOCAL_AUTHOR_ID,
    });
    await guest.update('order', 'o-1', {
      state: 'cancelado', cancelOutcome: 'reembolso', cancelledAt: '2026-11-21T18:00:00Z',
      stateHistory: JSON.stringify([
        { from: 'confirmado', to: 'cancelado', at: '2026-11-21T18:00:00Z', by: LOCAL_AUTHOR_ID },
      ]),
    });
    await guest.queueReactivation555('o-1', {
      state: 'pendiente_anticipo',
      stateHistory: JSON.stringify([
        { from: 'confirmado', to: 'cancelado', at: '2026-11-21T18:00:00Z', by: LOCAL_AUTHOR_ID },
        { from: 'cancelado', to: 'pendiente_anticipo', at: NOW, by: LOCAL_AUTHOR_ID },
      ]),
    }, undefined, {
      confirmedCents: 30000,
      reversals: [{ paymentId: 'p-1', reversalId: 'rev-1' }],
      effectiveDate: '2026-11-29',
    });
    const guestPending = await store.listPending();
    expect(guestPending.map(({ op }) => `${op.entity}:${op.kind}:${op.entityId}`)).toEqual([
      'order:create:o-1', 'payment:append:p-1', 'order:update:o-1', 'payment:append:rev-1', 'order:update:o-1',
    ]);
    const orderBefore = await store.getRecord('order', 'o-1');
    expect(orderBefore).toMatchObject({ revision: 0, fields: { state: 'pendiente_anticipo' } });

    const carried = await carryLocalWork(store, {
      uid: ACCOUNT, email: EMAIL, deviceId: NEW_DEVICE, deviceCode: 'D8', folioServerHigh: 0, now: NOW,
    });
    if (!carried) throw new Error('El trabajo del invitado debía viajar a la cuenta.');
    const identity = { deviceId: NEW_DEVICE, deviceCode: 'D8' };
    let targetId = 0;
    const targetNewId = () => `linked-${++targetId}`;

    // A lost connection keeps both the original guest work and the parked copy untouched.
    const offline: Transport = {
      push: async () => { throw new NetworkError(); },
      pull: async () => { throw new NetworkError(); },
    };
    await expect(sendCarriedWork(store, carried, 'epoca-1', identity, offline, targetNewId))
      .rejects.toThrow('No pude llegar a tu cuenta');
    expect((await store.listPending()).map(({ op }) => op.opId)).toEqual(guestPending.map(({ op }) => op.opId));
    expect((await readParked(store)).map((entry) => entry.uid)).toEqual([ACCOUNT]);

    const worker = casWorker({ ...identity, uid: ACCOUNT });
    const refused = await sendCarriedWork(store, carried, 'epoca-1', identity, worker.transport, targetNewId);
    expect(refused).toEqual([]);
    // The materialized reversal never travels loose: only the atomic order op carries the reversal.
    expect(worker.events).toEqual([
      'order:create:o-1', 'payment:append:p-1', 'order:update:o-1', 'order:refund:o-1',
    ]);
    expect(worker.pushed.map((op) => `${op.entity}:${op.kind}:${op.entityId}`)).toEqual([
      'order:create:o-1', 'payment:append:p-1', 'order:update:o-1', 'order:update:o-1',
    ]);
    const reactivation = worker.pushed.at(-1)!;
    expect(reactivation).toMatchObject({
      entity: 'order', entityId: 'o-1', baseRevision: 2, prevOpId: null,
      reactivateRefund117: { confirmedCents: 30000, reversals: [{ paymentId: 'p-1', reversalId: 'rev-1' }] },
    });
    expect(worker.records.get('order:o-1')).toMatchObject({
      revision: 3,
      fields: { state: 'pendiente_anticipo' },
    });
    const workerReversals = [...worker.records.values()].filter((entry) => entry.entity === 'payment'
      && entry.fields.reverses === 'p-1');
    expect(workerReversals).toHaveLength(1);
    expect(workerReversals[0]).toMatchObject({ id: 'rev-1', revision: 1, fields: { amountCents: -30000, method: 'efectivo' } });

    // Link finishes the switch from the parked copy carrying the canonical ACK, not local revision 0.
    await switchAccount(store, {
      park: false, enteringUid: ACCOUNT, restore: true, credential: 'credencial-ficticia',
      deviceMeta: {
        deviceId: NEW_DEVICE, deviceCode: 'D8', [UID_META]: ACCOUNT, [META.epoch]: 'epoca-1',
        [META.folioServerHigh]: '0', [EMAIL_META]: EMAIL,
      },
    }, { clearCredential: async () => {}, saveCredential: async () => {}, newId: () => 'cambio-1', now: () => NOW });
    expect(await readParked(store)).toEqual([]);
    expect(await store.listPending()).toEqual([]);
    expect(await store.getRecord('order', 'o-1')).toMatchObject({ revision: 3, fields: { state: 'pendiente_anticipo' } });
    const localReversals = (await store.listRecords()).filter((entry) => entry.entity === 'payment' && entry.fields.reverses === 'p-1');
    expect(localReversals).toHaveLength(1);
    expect(localReversals[0]).toMatchObject({ id: 'rev-1', revision: 1, fields: { amountCents: -30000, method: 'efectivo' } });

    const linked = new SyncEngine(store, worker.transport, identity, targetNewId);
    const report = await linked.sync();
    expect(report).toMatchObject({ state: 'synced', pushed: 0, conflicts: 0, failed: 0 });
    expect(worker.events).toHaveLength(4);
    expect((await store.listRecords()).filter((entry) => entry.entity === 'payment' && entry.fields.reverses === 'p-1')).toHaveLength(1);
  });

  it('preserves older parked work of the same account when returning with L0 work: only carried ids travel and enter', async () => {
    const store = new MemoryRecordStore();
    await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
    const oldOp: Operation = {
      opId: 'old-edit-1', deviceId: NEW_DEVICE, entity: 'client', entityId: 'clienta-vieja',
      kind: 'update', fields: { name: 'Clienta vieja ficticia' }, baseRevision: 0, prevOpId: null, protocolVersion: PROTOCOL_VERSION,
    };
    const oldRecord = {
      entity: 'client' as const, id: 'clienta-vieja', revision: 0, lastOpId: 'old-edit-1', updatedBy: 'D8', seq: 0,
      deleted: false, fields: { name: 'Clienta vieja ficticia', phone: '5550000002' },
    };
    await store.setAside(JSON.stringify({
      parked: [{
        uid: ACCOUNT, email: EMAIL, deviceId: NEW_DEVICE, deviceCode: 'D8', folioLocalHigh: null, parkedAt: NOW,
        ops: [oldOp], failed: [], conflicts: [], records: [oldRecord], photos: [], recovered: null,
        summary: { orders: [], payments: 0, clients: ['Clienta vieja ficticia'], quotes: 0, catalog: 0, photos: 0, recovered: 0 },
      }],
      switching: null,
    }));
    let guestId = 0;
    const guest = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, () => `guest-${++guestId}`);
    const fields: Fields = {
      createdBy: LOCAL_AUTHOR_ID, createdAt: NOW, quoteId: 'q-555', folio: 'L0-0001', origin: 'propio',
      description: 'Pedido L0 ficticio', lines: '[]', itemsCents: 12000, shippingCents: 0, totalCents: 12000,
      modality: 'recoleccion', deliveryDate: '2026-12-01', recipientName: 'Alma Ficticia',
      state: 'confirmado', stateHistory: '[]', ruleOverrides: '[]',
    };
    await guest.create('order', 'o-l0', fields);
    await guest.appendPayment('pago-l0', {
      orderId: 'o-l0', amountCents: 12000, method: 'efectivo', effectiveDate: '2026-11-29',
      createdAt: NOW, createdBy: LOCAL_AUTHOR_ID,
    });
    const carried = await carryLocalWork(store, {
      uid: ACCOUNT, email: EMAIL, deviceId: NEW_DEVICE, deviceCode: 'D8', folioServerHigh: 0, now: NOW,
    });
    if (!carried) throw new Error('El trabajo L0 debía viajar a la cuenta.');
    expect(carried.ops.map((entry) => entry.opId)).toEqual(['old-edit-1', 'guest-1', 'guest-2']);
    expect(carried.carried?.opIds).toEqual(['guest-1', 'guest-2']);

    const identity = { deviceId: NEW_DEVICE, deviceCode: 'D8' };
    const worker = casWorker({ ...identity, uid: ACCOUNT });
    await worker.transport.push({
      protocolVersion: PROTOCOL_VERSION, epoch: 'epoca-1',
      ops: [{
        opId: 'remote-client', deviceId: NEW_DEVICE, entity: 'client', entityId: 'clienta-vieja', kind: 'create',
        fields: { name: 'Clienta del servidor', phone: '5550000009' }, protocolVersion: PROTOCOL_VERSION,
      }],
    });
    const pushedBefore = worker.pushed.length;
    let targetId = 0;
    const newId = () => `linked-${++targetId}`;
    const refused = await sendCarriedWork(store, carried, 'epoca-1', identity, worker.transport, newId);
    expect(refused).toEqual([]);
    expect(worker.pushed.slice(pushedBefore).map((entry) => `${entry.opId}:${entry.deviceId}`)).toEqual([
      `guest-1:${NEW_DEVICE}`, `guest-2:${NEW_DEVICE}`,
    ]);
    const [parked] = await readParked(store);
    expect(parked!.ops.map((entry) => entry.opId)).toEqual(['old-edit-1']);
    expect(parked!.records.find((record) => record.id === 'clienta-vieja')).toEqual(oldRecord);
    expect(parked!.records.find((record) => record.id === 'o-l0')).toMatchObject({ revision: 1, fields: { folio: 'D8-0001' } });
    expect(parked!.records.find((record) => record.id === 'pago-l0')).toMatchObject({ revision: 1, fields: { amountCents: 12000 } });

    await switchAccount(store, {
      park: false, enteringUid: ACCOUNT, restore: true, credential: 'credencial-ficticia',
      deviceMeta: {
        deviceId: NEW_DEVICE, deviceCode: 'D8', [UID_META]: ACCOUNT, [META.epoch]: 'epoca-1',
        [META.folioServerHigh]: '0', [EMAIL_META]: EMAIL,
      },
    }, { clearCredential: async () => {}, saveCredential: async () => {}, newId: () => 'cambio-1', now: () => NOW });
    expect(await readParked(store)).toEqual([]);
    expect((await store.listPending()).map((entry) => entry.op.opId)).toEqual(['old-edit-1']);
    expect((await store.getRecord('client', 'clienta-vieja'))?.fields).toEqual({ name: 'Clienta vieja ficticia', phone: '5550000002' });
    expect(await store.getRecord('order', 'o-l0')).toMatchObject({ revision: 1, fields: { folio: 'D8-0001', createdBy: ACCOUNT } });
    expect(await store.getRecord('payment', 'pago-l0')).toMatchObject({ revision: 1, fields: { orderId: 'o-l0', amountCents: 12000, createdBy: ACCOUNT } });

    const linked = new SyncEngine(store, worker.transport, identity, newId);
    const report = await linked.sync();
    expect(report).toMatchObject({ state: 'synced', conflicts: 1, failed: 0 });
    expect((await store.listConflicts()).map((conflict) => conflict.opId)).toEqual(['old-edit-1']);
    expect(worker.events).not.toContain('client:update:clienta-vieja');
  });
});
