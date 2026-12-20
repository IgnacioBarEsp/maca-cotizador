// P-43 (#374, ronda B de P-40): «Llevarlo a mi cuenta» takes what she did without an account to her account, never twice
// and never half: a cut at any write leaves her work on the phone or finishes from the copy.
import { describe, expect, it } from 'vitest';
import { META } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { PROTOCOL_VERSION, type Operation } from '../../../shared/src/protocol/types';
import { keepImage } from '../catalog/images';
import { LOCAL_COPY } from '../ui/accountCopy';
import {
  CARRY_REVOKED, carryLocalWork, describeCarry, dropCarried, finishSwitch, LOCAL_AUTHOR_ID, planLink, readParked, reauthor, sendCarried, switchAccount, UID_META,
  type CarryTarget, type LinkInput, type SwitchDeps, type SwitchInput,
} from './accountLink';

const ANA = 'uid-cuenta-ana';
const DEVICE = '11111111-2222-4333-8444-555555555555';
const target: CarryTarget = { uid: ANA, email: 'ana.ficticia@ejemplo.com', deviceId: DEVICE, deviceCode: 'D7', folioServerHigh: 12, now: '2026-12-14T12:00:00.000Z' };

function op(opId: string, entity: Operation['entity'], entityId: string, fields: Operation['fields'], kind: Operation['kind'] = 'create'): Operation {
  return { opId, deviceId: 'local', entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION, ...(kind === 'create' ? { baseRevision: 0, prevOpId: null } : {}) };
}

async function save(store: RecordStore, operation: Operation) {
  await store.saveLocalMutation({
    entity: operation.entity, id: operation.entityId, revision: 0, lastOpId: operation.opId, updatedBy: 'local', seq: 0, deleted: false, fields: operation.fields,
  }, operation);
}

/** A phone used without an account: a client, a quote, its order with a payment, a price change, a change to sample data and a photo. */
async function localPhone(): Promise<MemoryRecordStore> {
  const store = new MemoryRecordStore();
  await store.setMeta({ installId: 'instalacion-1', [META.folioLocalHigh]: '1' });
  await save(store, op('op-clienta', 'client', 'clienta-1', { name: 'Rosa Sin Cuenta', createdBy: 'local' }));
  await save(store, op('op-cotizacion', 'quote', 'cotizacion-1', { clientId: 'clienta-1', status: 'aceptada', createdBy: 'local', sharePhotoKey: 'foto-1' }));
  await save(store, { ...op('op-pedido', 'order', 'pedido-1', {
    quoteId: 'cotizacion-1', folio: 'L0-0001', createdBy: 'local',
    stateHistory: JSON.stringify([{ from: 'pendiente_anticipo', to: 'confirmado', by: 'local', at: '2026-12-14T11:00:00Z' }]),
  }), initialPayment: { id: 'pago-1', fields: { orderId: 'pedido-1', amountCents: 35000, createdBy: 'local' } } });
  await save(store, op('op-clienta-2', 'client', 'clienta-1', { phone: '5550000000' }, 'update'));
  await save(store, op('op-precio', 'setting', 'settings', { factorA: 2.6 }, 'update'));
  await save(store, op('op-muestra', 'quote', 'cotizacion-muestra', { title: 'Ramo de muestra' }, 'update'));
  await keepImage(store, 'foto-1', { type: 'image/jpeg', base64: 'Zm90byBmaWN0aWNpYQ==' });
  // A photo of a bouquet that stays out: no carried record names it.
  await keepImage(store, 'foto-ramo-local', { type: 'image/jpeg', base64: 'cmFtbyBmaWN0aWNpbw==' });
  return store;
}

const CARRIED = ['op-clienta', 'op-cotizacion', 'op-pedido', 'op-clienta-2'];
const WRITES = new Set(['saveLocalMutation', 'setMeta', 'applyPushResults', 'applyPullPage', 'replaceRecords', 'clearConflict', 'discardFailed', 'wipe', 'setAside']);

function cutAt(store: MemoryRecordStore, at: number) {
  let writes = 0;
  const tick = () => {
    writes += 1;
    if (writes === at) throw new Error('corte');
  };
  const cut = new Proxy(store, {
    get(item, prop) {
      const value = Reflect.get(item, prop) as unknown;
      if (typeof value !== 'function') return value;
      if (!WRITES.has(String(prop))) return value.bind(item);
      return (...args: unknown[]) => {
        tick();
        return (value as (...rest: unknown[]) => unknown).apply(item, args);
      };
    },
  }) as RecordStore;
  const deps: SwitchDeps = { clearCredential: async () => tick(), saveCredential: async () => tick(), newId: () => `cambio-${at}`, now: () => target.now };
  return { cut, deps, writes: () => writes };
}

const enter: SwitchInput = {
  park: false, enteringUid: ANA, restore: true, credential: 'credencial-ana',
  deviceMeta: { installId: 'instalacion-1', deviceId: DEVICE, deviceCode: 'D7', [UID_META]: ANA, [META.folioServerHigh]: '12' },
};

/** «Llevarlo a mi cuenta» as the session runs it, after the link: the copy, then the switch. */
async function carry(store: RecordStore, deps: SwitchDeps) {
  await carryLocalWork(store, target);
  await switchAccount(store, enter, deps);
}

const outbox = async (store: RecordStore) => (await store.listPending()).map((entry) => entry.op);

describe('P-43: planLink lleva lo hecho sin cuenta solo si ella lo elige', () => {
  const local: LinkInput = { deviceId: null, syncState: null, canRenew: false, storedUid: null, signedInUid: ANA, unsent: 3, keepUnsent: false, parkedUids: [] };
  it('asks first, carries on «Llevarlo a mi cuenta», and erasing wins if both were asked', () => {
    expect(planLink(local).kind).toBe('confirm-local');
    expect(planLink({ ...local, carryLocal: true })).toEqual({ kind: 'first-link', park: false, restore: false, carry: true });
    expect(planLink({ ...local, carryLocal: true, discardLocal: true })).toEqual({ kind: 'first-link', park: false, restore: false });
  });
  it('a linked phone never carries: it renews or asks to switch as before', () => {
    expect(planLink({ ...local, deviceId: 'dev-1', canRenew: true, storedUid: ANA, carryLocal: true })).toEqual({ kind: 'renew', deviceId: 'dev-1' });
  });
});

describe('P-43: qué viaja', () => {
  it('names what goes and what stays out, in her words', async () => {
    const store = await localPhone();
    const carryText = await describeCarry(store);
    expect(carryText.canCarry).toBe(true);
    expect(carryText.carried).toBe('1 pedido, 1 pago, 1 clienta y 1 cotización');
    expect(carryText.left).toBe('1 cotización y 1 cambio de precios');
    expect(LOCAL_COPY.carryNote(carryText.carried, carryText.left).split('\n')).toEqual([
      '¿Qué hago con lo hecho sin cuenta?', 'Pasa a tu cuenta: 1 pedido, 1 pago, 1 clienta y 1 cotización.', 'No pasa y se borra aquí: 1 cotización y 1 cambio de precios.',
    ]);
    expect(LOCAL_COPY.carry).toBe('Llevarlo a mi cuenta');
  });

  it('only prices on the phone: nothing can be carried', async () => {
    const store = new MemoryRecordStore();
    await save(store, op('op-precio', 'setting', 'settings', { factorA: 2.6 }, 'update'));
    expect((await describeCarry(store)).canCarry).toBe(false);
    expect(await carryLocalWork(store, target)).toBeNull();
  });

  it('rewrites each change as the new device, keeps its id, and gives the order a folio of the device', async () => {
    const store = await localPhone();
    const entry = (await carryLocalWork(store, target))!;
    expect(entry.ops.map((item) => item.opId)).toEqual(CARRIED);
    expect(entry.ops.every((item) => item.deviceId === DEVICE)).toBe(true);
    const order = entry.ops.find((item) => item.entity === 'order')!;
    expect(order.fields.folio).toBe('D7-0013');
    expect(order.initialPayment?.id).toBe('pago-1');
    expect(entry.records.find((record) => record.id === 'pedido-1')?.fields.folio).toBe('D7-0013');
    expect(entry.folioLocalHigh).toBe('13');
    expect(entry.photos.map((photo) => photo.key)).toEqual(['foto-1']);
    // Nothing was erased: her work is still on the phone, as it was.
    expect((await outbox(store)).map((item) => item.deviceId)).toEqual(Array(6).fill('local'));
  });
});

describe('P-43: la fusión entra entera, una sola vez', () => {
  it('after the switch the outbox holds exactly the carried changes as the new device, and nothing of prices', async () => {
    const store = await localPhone();
    await carry(store, cutAt(store, 0).deps);
    const ops = await outbox(store);
    expect(ops.map((item) => item.opId)).toEqual(CARRIED);
    expect(ops.every((item) => item.deviceId === DEVICE)).toBe(true);
    expect(await store.getRecord('setting', 'settings')).toBeNull();
    expect(await store.getMeta('deviceId')).toBe(DEVICE);
    expect(await store.getMeta(META.folioLocalHigh)).toBe('13');
    expect(await readParked(store)).toEqual([]);
    expect(JSON.parse((await store.getAside()) ?? '{}').switching ?? null).toBeNull();
  });

  it('a retry after a lost answer adds nothing twice: carrying again and switching again leave the same outbox', async () => {
    const store = await localPhone();
    await carryLocalWork(store, target);
    await carryLocalWork(store, { ...target, folioServerHigh: 40 });
    const entry = (await readParked(store))[0]!;
    expect(entry.ops.map((item) => item.opId)).toEqual(CARRIED);
    expect(entry.ops.find((item) => item.entity === 'order')?.fields.folio).toBe('D7-0013');
    await switchAccount(store, enter, cutAt(store, 0).deps);
    await finishSwitch(store, cutAt(store, 0).deps);
    expect((await outbox(store)).map((item) => item.opId)).toEqual(CARRIED);
  });

  it('a cut at every write either keeps her work on the phone or ends with each change once', async () => {
    const clean = await localPhone();
    const run = cutAt(clean, 0);
    await carry(run.cut, run.deps);
    const total = run.writes();
    expect(total).toBeGreaterThan(3);
    for (let at = 1; at <= total; at++) {
      const store = await localPhone();
      const { cut, deps } = cutAt(store, at);
      await expect(carry(cut, deps)).rejects.toThrow('corte');
      // The app opens again: a switch under way finishes from its mark.
      await finishSwitch(store, cutAt(store, 0).deps);
      const ids = (await outbox(store)).map((item) => item.opId);
      if ((await store.getMeta('deviceId')) === DEVICE) {
        expect(ids, `corte en ${at}`).toEqual(CARRIED);
      } else {
        // Nothing was erased: her six changes are still there, and «Llevarlo a mi cuenta» again ends with each once.
        expect(ids, `corte en ${at}`).toHaveLength(6);
        await carry(store, cutAt(store, 0).deps);
        expect((await outbox(store)).map((item) => item.opId), `reintento tras ${at}`).toEqual(CARRIED);
      }
    }
  });

  it('merges into work this account already kept aside on the phone as the same device', async () => {
    const store = await localPhone();
    const earlier: Operation = { ...op('op-antes', 'client', 'clienta-antes', { name: 'Clienta apartada' }), deviceId: DEVICE };
    await store.setAside(JSON.stringify({ parked: [{
      uid: ANA, email: null, deviceId: DEVICE, deviceCode: 'D7', folioLocalHigh: '20', parkedAt: target.now, ops: [earlier], failed: [], records: [], conflicts: [], photos: [], recovered: null,
      summary: { orders: [], payments: 0, clients: ['Clienta apartada'], quotes: 0, catalog: 0, photos: 0, recovered: 0 },
    }] }));
    const entry = (await carryLocalWork(store, target))!;
    expect(entry.ops.map((item) => item.opId)).toEqual(['op-antes', ...CARRIED]);
    expect(entry.ops.find((item) => item.entity === 'order')?.fields.folio).toBe('D7-0021');
  });

  it('refuses when the account kept work aside from a device that lost access, so nothing of it goes early', async () => {
    const store = await localPhone();
    await store.setAside(JSON.stringify({ parked: [{
      uid: ANA, email: null, deviceId: 'otro-dispositivo', deviceCode: 'E2', folioLocalHigh: null, parkedAt: target.now, ops: [], failed: [], records: [], conflicts: [], photos: [], recovered: null,
      summary: { orders: [], payments: 0, clients: [], quotes: 0, catalog: 0, photos: 0, recovered: 0 },
    }] }));
    await expect(carryLocalWork(store, target)).rejects.toThrow(CARRY_REVOKED);
    expect((await readParked(store))[0]!.deviceId).toBe('otro-dispositivo');
  });
});

describe('Revisión #384: autor, envío antes de borrar, copia que no viaja', () => {
  it('every author is the account: createdBy, «by» in the history and in the payment inside the order', async () => {
    const store = await localPhone();
    const entry = (await carryLocalWork(store, target))!;
    const text = JSON.stringify([entry.ops, entry.records]);
    expect(text).not.toContain(`"${LOCAL_AUTHOR_ID}"`);
    expect(text).not.toContain(`\\"by\\":\\"${LOCAL_AUTHOR_ID}\\"`);
    const order = entry.ops.find((item) => item.entity === 'order')!;
    expect(order.fields.createdBy).toBe(ANA);
    expect(JSON.parse(String(order.fields.stateHistory))[0].by).toBe(ANA);
    expect(order.initialPayment?.fields.createdBy).toBe(ANA);
    expect(reauthor({ name: 'local', createdBy: 'local' }, ANA)).toEqual({ name: 'local', createdBy: ANA });
  });

  it('a refused change leaves the phone as it was: the switch never runs', async () => {
    const store = await localPhone();
    const entry = (await carryLocalWork(store, target))!;
    const refused = await sendCarried(entry, 'e1', async ({ ops }) => ops.map((item) => ({
      opId: item.opId, status: item.entity === 'payment' || item.entity === 'order' ? 'invalid' as const : 'applied' as const, record: null, reason: 'sin_permiso',
    })));
    expect(refused.map((result) => result.opId)).toEqual(['op-pedido']);
    await dropCarried(store);
    expect(await readParked(store)).toEqual([]);
    expect((await outbox(store)).map((item) => item.deviceId)).toEqual(Array(6).fill('local'));
  });

  it('a change the account already had counts as taken, in batches of the push limit', async () => {
    const store = await localPhone();
    const entry = (await carryLocalWork(store, target))!;
    const sizes: number[] = [];
    const many = { ...entry, ops: Array.from({ length: 45 }, (_, n) => ({ ...entry.ops[0]!, opId: `op-${n}` })), carried: { opIds: Array.from({ length: 45 }, (_, n) => `op-${n}`), photos: [] } };
    expect(await sendCarried(many, 'e1', async ({ ops }) => { sizes.push(ops.length); return ops.map((item) => ({ opId: item.opId, status: 'duplicate' as const, record: null })); })).toEqual([]);
    expect(sizes).toEqual([20, 20, 5]);
  });

  it('a change the Worker never answers counts as not arrived', async () => {
    const entry = (await carryLocalWork(await localPhone(), target))!;
    let calls = 0;
    const refused = await sendCarried(entry, 'e1', async ({ ops }) => {
      calls += 1;
      // It answers only the first change each time, and nothing once a single change is left.
      const first = ops[0]!;
      const orderWithPayment = first.entity === 'order' && first.initialPayment;
      return ops.length > 1 ? [{
        opId: first.opId,
        status: 'applied' as const,
        record: orderWithPayment
          ? { entity: first.entity, id: first.entityId, revision: 1, lastOpId: first.opId, updatedBy: first.deviceId, seq: 1, deleted: false, fields: first.fields }
          : null,
        ...(orderWithPayment ? { related: [{
          entity: 'payment' as const, id: first.initialPayment!.id, revision: 1, lastOpId: first.opId, updatedBy: first.deviceId, seq: 2, deleted: false, fields: first.initialPayment!.fields,
        }] } : {}),
      }] : [];
    });
    expect(refused.map((result) => `${result.opId}:${result.reason}`)).toEqual(['op-clienta-2:sin_respuesta']);
    expect(calls).toBe(4);
  });

  it('erasing after a cut drops the copy, and keeps work the account had parked before', async () => {
    const store = await localPhone();
    const earlier: Operation = { ...op('op-antes', 'client', 'clienta-antes', { name: 'Clienta apartada' }), deviceId: DEVICE };
    await store.setAside(JSON.stringify({ parked: [{
      uid: ANA, email: null, deviceId: DEVICE, deviceCode: 'D7', folioLocalHigh: '20', parkedAt: target.now, ops: [earlier], failed: [], records: [], conflicts: [], photos: [], recovered: null,
      summary: { orders: [], payments: 0, clients: ['Clienta apartada'], quotes: 0, catalog: 0, photos: 0, recovered: 0 },
    }] }));
    await carryLocalWork(store, target);
    await dropCarried(store);
    const [kept] = await readParked(store);
    expect(kept!.ops.map((item) => item.opId)).toEqual(['op-antes']);
    expect(kept!.photos).toEqual([]);
  });

  it('a retry carries what she edited after the cut, with the same folio', async () => {
    const store = await localPhone();
    await carryLocalWork(store, target);
    await store.saveLocalMutation({
      entity: 'client', id: 'clienta-1', revision: 0, lastOpId: 'op-clienta-3', updatedBy: 'local', seq: 0, deleted: false, fields: { name: 'Rosa Editada', createdBy: 'local' },
    }, op('op-clienta-3', 'client', 'clienta-1', { name: 'Rosa Editada' }, 'update'));
    const entry = (await carryLocalWork(store, { ...target, folioServerHigh: 40 }))!;
    expect(entry.ops.map((item) => item.opId)).toEqual([...CARRIED, 'op-clienta-3']);
    expect(entry.records.find((record) => record.id === 'clienta-1')?.fields.name).toBe('Rosa Editada');
    expect(entry.ops.find((item) => item.entity === 'order')?.fields.folio).toBe('D7-0013');
  });

  it('a photo no carried record names stays out', async () => {
    const entry = (await carryLocalWork(await localPhone(), target))!;
    expect(entry.photos.map((photo) => photo.key)).toEqual(['foto-1']);
  });
});
