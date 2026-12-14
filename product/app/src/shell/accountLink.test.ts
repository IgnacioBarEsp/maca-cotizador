import { describe, expect, it } from 'vitest';
import { META, SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { readCredential } from '../platform/vault';
import { UnlinkedTransport } from '../sync/http-transport';
import { floristError } from './floristError';
import { PROTOCOL_VERSION, type Operation } from '../../../shared/src/protocol/types';
import { keepImage, pendingImages, readImage } from '../catalog/images';
import {
  countUnsent, describeUnsent, EMAIL_META, parkUnsent, switchAccount, planLink, readLocalLink, readParked, restoreParked, summarizeUnsent,
  switchWarning, tokenEmail, tokenUid, UID_META,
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
