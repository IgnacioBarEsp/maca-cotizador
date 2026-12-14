// #262, Codex Blocker: an account switch keeps the work aside and erases the base only after reading the copy back. A cut
// at any write, on the way out and on the way back, and a second cut while the next opening resumes it, never loses a
// change and never leaves a phone that sends as one device with another's data. Fictitious data only (D-031).
import { describe, expect, it } from 'vitest';
import { META, SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { PROTOCOL_VERSION, type Operation } from '../../../shared/src/protocol/types';
import { keepImage, readImage } from '../catalog/images';
import { UnlinkedTransport } from '../sync/http-transport';
import { readRecovered, recoveredSection } from '../sync/recovered';
import {
  COPY_FAILED, countUnsent, describeUnsent, EMAIL_META, finishSwitch, maskEmail, readLocalLink, readParked, summarizeUnsent, switchAccount,
  UID_META, type SwitchDeps, type SwitchInput,
} from './accountLink';

const ANA = 'uid-cuenta-ana';
const BETY = 'uid-cuenta-bety';
const ANA_DEVICE = '11111111-2222-4333-8444-555555555555';
const BETY_DEVICE = '66666666-7777-4888-9999-000000000000';
const ANA_WORK = ['op-clienta', 'op-pedido', 'op-pago', 'op-conflicto'];
const LOST = JSON.stringify([{ entity: 'order', id: 'pedido-perdido', deleted: false, fields: { folio: 'D7-0001' } }]);
const BETY_LOST = JSON.stringify([{ entity: 'client', id: 'clienta-perdida', deleted: false, fields: { name: 'Clienta perdida ficticia' } }]);
/** A change the server refused, with its reason: it must come back refused, never queued to send again (D-055). */
const REFUSED = 'op-rechazado';

interface Vault { credential: string | null }

function op(opId: string, deviceId: string, entity: Operation['entity'], entityId: string, fields: Operation['fields']): Operation {
  return { opId, deviceId, entity, entityId, kind: 'create', fields, protocolVersion: PROTOCOL_VERSION };
}

/**
 * Ana's phone: a client, an order and a payment queued, a change the server answered with a conflict, a change it refused,
 * a photo, and a record a server restore took from her account.
 */
async function anaPhone(): Promise<{ store: MemoryRecordStore; vault: Vault }> {
  const store = new MemoryRecordStore();
  await store.setMeta({
    deviceId: ANA_DEVICE, deviceCode: 'D7', [UID_META]: ANA, [EMAIL_META]: 'ana.ficticia@ejemplo.com', [META.epoch]: 'e1',
    [META.folioLocalHigh]: '13', installId: 'instalacion-1', [META.recovered]: LOST,
  });
  const ids = ['op-clienta', 'op-pedido', 'op-pago'];
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: ANA_DEVICE, deviceCode: 'D7' }, () => ids.shift()!);
  await engine.create('client', 'clienta-1', { name: 'Clienta Ficticia' });
  await store.saveLocalMutation(
    { entity: 'order', id: 'pedido-13', revision: 0, lastOpId: 'op-pedido', updatedBy: ANA, seq: 0, deleted: false, fields: { folio: 'D7-0013' } },
    op('op-pedido', ANA_DEVICE, 'order', 'pedido-13', { folio: 'D7-0013' }),
  );
  await store.saveLocalMutation(
    { entity: 'payment', id: 'pago-1', revision: 0, lastOpId: 'op-pago', updatedBy: ANA, seq: 0, deleted: false, fields: { orderId: 'pedido-13', amountCents: 35000 } },
    op('op-pago', ANA_DEVICE, 'payment', 'pago-1', { orderId: 'pedido-13', amountCents: 35000 }),
  );
  await store.applyPullPage([], {}, [{
    opId: 'op-conflicto', op: op('op-conflicto', ANA_DEVICE, 'material', 'rosa', { name: 'Rosa ficticia' }),
    current: { entity: 'material', id: 'rosa', revision: 2, lastOpId: 'op-socia', updatedBy: 'E2', seq: 4, deleted: false, fields: { name: 'Rosa de la socia' } },
  }]);
  await store.saveLocalMutation(
    { entity: 'quote', id: 'cotizacion-1', revision: 0, lastOpId: REFUSED, updatedBy: ANA, seq: 0, deleted: false, fields: { title: 'Ramo ficticio' } },
    op(REFUSED, ANA_DEVICE, 'quote', 'cotizacion-1', { title: 'Ramo ficticio' }),
  );
  const refusedSeq = (await store.listPending()).find((entry) => entry.op.opId === REFUSED)!.localSeq;
  await store.applyPushResults({
    removeOpIds: [], records: [], conflicts: [],
    failed: [{ localSeq: refusedSeq, op: op(REFUSED, ANA_DEVICE, 'quote', 'cotizacion-1', { title: 'Ramo ficticio' }), reason: 'quote_not_accepted', record: null }],
  });
  await keepImage(store, 'foto-1', { type: 'image/jpeg', base64: 'Zm90byBmaWN0aWNpYQ==' });
  return { store, vault: { credential: 'credencial-ana' } };
}

const toBety: SwitchInput = {
  park: true, enteringUid: BETY, restore: false, credential: 'credencial-bety',
  deviceMeta: { installId: 'instalacion-1', deviceId: BETY_DEVICE, deviceCode: 'E2', [UID_META]: BETY, [META.epoch]: 'e1', [EMAIL_META]: 'bety.ficticia@ejemplo.com' },
};
const toAna = (park: boolean): SwitchInput => ({
  park, enteringUid: ANA, restore: true, credential: 'credencial-ana-2',
  deviceMeta: { installId: 'instalacion-1', deviceId: ANA_DEVICE, deviceCode: 'D7', [UID_META]: ANA, [META.epoch]: 'e1', [EMAIL_META]: 'ana.ficticia@ejemplo.com' },
});

const WRITES = new Set(['saveLocalMutation', 'setMeta', 'applyPushResults', 'applyPullPage', 'replaceRecords', 'clearConflict', 'discardFailed', 'wipe', 'setAside']);

/** The same store and vault, with a cut at the given write: the write does not happen and the app stops there. */
function cutAt(store: MemoryRecordStore, vault: Vault, at: number) {
  let writes = 0;
  const tick = () => {
    writes += 1;
    if (writes === at) throw new Error('corte');
  };
  const cut = new Proxy(store, {
    get(target, prop) {
      const value = Reflect.get(target, prop) as unknown;
      if (typeof value !== 'function') return value;
      if (!WRITES.has(String(prop))) return value.bind(target);
      return (...args: unknown[]) => {
        tick();
        return (value as (...rest: unknown[]) => unknown).apply(target, args);
      };
    },
  }) as RecordStore;
  const deps: SwitchDeps = {
    clearCredential: async () => {
      tick();
      vault.credential = null;
    },
    saveCredential: async (credential) => {
      tick();
      vault.credential = credential;
    },
    newId: () => `cambio-${at}`,
    now: () => '2026-12-11T12:00:00.000Z',
  };
  return { cut, deps, writes: () => writes };
}

const opened = (vault: Vault): SwitchDeps => cutAt(new MemoryRecordStore(), vault, 0).deps;

async function ids(store: RecordStore) {
  return [...(await store.listPending()).map((entry) => entry.op.opId), ...(await store.listConflicts()).map((entry) => entry.opId)].sort();
}

/** The refused changes, with their reason, as «por revisar» lists them. */
async function refused(store: RecordStore) {
  return (await store.listFailed()).map((entry) => `${entry.op.opId}:${entry.reason}`);
}

/** Runs the switch with a cut at `at`, then the opening, optionally cut at `resumeAt`, then a clean opening. */
async function cutAndOpen(setup: () => Promise<{ store: MemoryRecordStore; vault: Vault }>, input: SwitchInput, at: number, resumeAt = 0) {
  const { store, vault } = await setup();
  const { cut, deps } = cutAt(store, vault, at);
  await expect(switchAccount(cut, input, deps)).rejects.toThrow('corte');
  if (resumeAt > 0) {
    const again = cutAt(store, vault, resumeAt);
    await finishSwitch(again.cut, again.deps).catch((error: Error) => expect(error.message).toBe('corte'));
  }
  await finishSwitch(store, opened(vault));
  return { store, vault };
}

/** How many writes a switch makes from this setup when nothing cuts it. */
async function writesOf(setup: () => Promise<{ store: MemoryRecordStore; vault: Vault }>, input: SwitchInput) {
  const { store, vault } = await setup();
  const run = cutAt(store, vault, 0);
  await switchAccount(run.cut, input, run.deps);
  return run.writes();
}

async function isFinished(store: RecordStore) {
  return JSON.parse((await store.getAside()) ?? '{}').switching ?? null;
}

/** After any cut and an opening: either nothing happened, or Bety's device holds the phone and Ana's work waits whole. */
async function expectWayOut(store: MemoryRecordStore, vault: Vault) {
  expect(await isFinished(store)).toBeNull();
  const device = await store.getMeta('deviceId');
  if (device === ANA_DEVICE) {
    expect(await ids(store)).toEqual([...ANA_WORK].sort());
    expect(await refused(store)).toEqual([`${REFUSED}:quote_not_accepted`]);
    expect(await store.getMeta(META.recovered)).toBe(LOST);
    expect(vault.credential).toBe('credencial-ana');
    expect(await readParked(store)).toEqual([]);
    return 'nada';
  }
  expect(device).toBe(BETY_DEVICE);
  expect(await store.getMeta(UID_META)).toBe(BETY);
  expect(await ids(store)).toEqual([]);
  // The old credential never stays with the new device: the phone has Bety's or asks for her password.
  expect([null, 'credencial-bety']).toContain(vault.credential);
  const local = await readLocalLink(store, async () => vault.credential);
  expect(local.kind).toBe(vault.credential ? 'linked' : 'needs-password');
  const parked = await readParked(store);
  expect(parked.map((entry) => entry.uid)).toEqual([ANA]);
  expect([...parked[0]!.ops.map((entry) => entry.opId), ...parked[0]!.conflicts.map((entry) => entry.opId)].sort()).toEqual([...ANA_WORK].sort());
  expect(parked[0]!.failed.map((entry) => `${entry.op.opId}:${entry.reason}`)).toEqual([`${REFUSED}:quote_not_accepted`]);
  expect(parked[0]!.photos.map((photo) => photo.key)).toEqual(['foto-1']);
  // What a server restore took from Ana goes aside with her: Bety never sees it (D-056). The install id survives.
  expect(parked[0]!.recovered).toBe(LOST);
  expect(await store.getMeta(META.recovered)).toBeNull();
  expect(await refused(store)).toEqual([]);
  expect(await store.getMeta('installId')).toBe('instalacion-1');
  return 'cambió';
}

/**
 * Ana's phone after a whole switch to Bety, who then lost a record to a server restore; with `betyWork`, Bety also queued
 * a change of her own.
 */
async function betyPhone(betyWork: boolean) {
  const { store, vault } = await anaPhone();
  const run = cutAt(store, vault, 0);
  // Its own switch id: one equal to the next switch's would read that switch's wipe as already done (rerevisión 2, m2).
  await switchAccount(run.cut, toBety, { ...run.deps, newId: () => 'cambio-a-bety' });
  await store.setMeta({ [META.recovered]: BETY_LOST });
  if (betyWork) {
    const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: BETY_DEVICE, deviceCode: 'E2' }, () => 'op-bety');
    await engine.create('client', 'clienta-bety', { name: 'Clienta de Bety' });
  }
  return { store, vault };
}

/** After any cut on the way back: either Bety still holds the phone with Ana's work aside, or Ana's work is back once. */
async function expectWayBack(store: MemoryRecordStore, vault: Vault, betyWork: boolean) {
  expect(await isFinished(store)).toBeNull();
  const device = await store.getMeta('deviceId');
  const parked = await readParked(store);
  if (device === BETY_DEVICE) {
    expect(parked.map((entry) => entry.uid)).toEqual([ANA]);
    expect(await ids(store)).toEqual(betyWork ? ['op-bety'] : []);
    expect(await store.getMeta(META.recovered)).toBe(BETY_LOST);
    return 'nada';
  }
  expect(device).toBe(ANA_DEVICE);
  expect([null, 'credencial-ana-2']).toContain(vault.credential);
  // Every change of Ana's is back exactly once, as her device's, and her copy has left.
  const pending = await store.listPending();
  expect(pending.map((entry) => entry.op.opId).sort()).toEqual(['op-clienta', 'op-pago', 'op-pedido']);
  expect(pending.every((entry) => entry.op.deviceId === ANA_DEVICE)).toBe(true);
  expect((await store.listConflicts()).map((entry) => entry.opId)).toEqual(['op-conflicto']);
  // The refused change is back refused, with its reason, and not queued to travel again (D-055).
  expect(await refused(store)).toEqual([`${REFUSED}:quote_not_accepted`]);
  expect(await readImage(store, 'foto-1')).toEqual({ type: 'image/jpeg', base64: 'Zm90byBmaWN0aWNpYQ==' });
  expect(await store.getMeta(META.folioLocalHigh)).toBe('13');
  // Ana sees what the restore took from her again; Bety's lost record went aside with Bety, even with nothing unsent (D-056).
  expect(await store.getMeta(META.recovered)).toBe(LOST);
  // The wiped store has read nothing of her account yet: her list waits for it, in the same write (m-A).
  expect(await store.getMeta(META.restorePull)).toBe('1');
  expect(parked.map((entry) => entry.uid)).toEqual([BETY]);
  expect(parked[0]!.ops.map((entry) => entry.opId)).toEqual(betyWork ? ['op-bety'] : []);
  expect(parked[0]!.recovered).toBe(BETY_LOST);
  return 'cambió';
}

describe('#262 (Codex Blocker): an account switch survives a cut at every write', () => {
  it('on the way out, a cut at each write and a second cut while it resumes keep Ana\'s work whole', async () => {
    const total = await writesOf(anaPhone, toBety);
    expect(total).toBeGreaterThanOrEqual(4);
    const outcomes = new Set<string>();
    for (let at = 1; at <= total; at += 1) {
      const { store, vault } = await cutAndOpen(anaPhone, toBety, at);
      outcomes.add(await expectWayOut(store, vault));
      for (let resumeAt = 1; resumeAt <= total; resumeAt += 1) {
        const twice = await cutAndOpen(anaPhone, toBety, at, resumeAt);
        await expectWayOut(twice.store, twice.vault);
      }
    }
    // The first write is the copy with its mark: a cut there leaves Ana's phone as it was; any later one finishes.
    expect(outcomes).toEqual(new Set(['nada', 'cambió']));
  });

  for (const betyWork of [false, true]) {
    it(`on the way back${betyWork ? ', with Bety\'s own work to keep aside,' : ''} a cut at each write never loses nor doubles a change`, async () => {
      const setup = () => betyPhone(betyWork);
      const total = await writesOf(setup, toAna(betyWork));
      const outcomes = new Set<string>();
      for (let at = 1; at <= total; at += 1) {
        const { store, vault } = await cutAndOpen(setup, toAna(betyWork), at);
        outcomes.add(await expectWayBack(store, vault, betyWork));
        for (let resumeAt = 1; resumeAt <= total; resumeAt += 1) {
          const twice = await cutAndOpen(setup, toAna(betyWork), at, resumeAt);
          await expectWayBack(twice.store, twice.vault, betyWork);
        }
      }
      expect(outcomes).toEqual(new Set(['nada', 'cambió']));
    });
  }

  it('the copy is read back before the wipe: a copy that does not hold everything stops the switch and erases nothing', async () => {
    const { store, vault } = await anaPhone();
    // A store whose aside write keeps nothing: the copy cannot be read back.
    const lossy = new Proxy(store, {
      get(target, prop) {
        if (prop === 'setAside') {
          return async (value: string | null) => {
            const aside = value ? JSON.parse(value) as { parked: { ops: unknown[] }[] } : null;
            if (aside) for (const entry of aside.parked) entry.ops = [];
            return target.setAside(aside ? JSON.stringify(aside) : null);
          };
        }
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === 'function' ? value.bind(target) : value;
      },
    }) as RecordStore;
    await expect(switchAccount(lossy, toBety, opened(vault))).rejects.toThrow(COPY_FAILED);
    expect(await store.getMeta('deviceId')).toBe(ANA_DEVICE);
    expect(await ids(store)).toEqual([...ANA_WORK].sort());
    expect(vault.credential).toBe('credencial-ana');
    expect(await isFinished(store)).toBeNull();
  });
});

describe('D-055 y D-056: lo rechazado y lo perdido al restaurar viajan con su cuenta', () => {
  it('a copy that lost what the restore took stops the switch too, and erases nothing', async () => {
    const { store, vault } = await anaPhone();
    const lossy = new Proxy(store, {
      get(target, prop) {
        if (prop === 'setAside') {
          return async (value: string | null) => {
            const aside = value ? JSON.parse(value) as { parked: { recovered: unknown }[] } : null;
            if (aside) for (const entry of aside.parked) entry.recovered = null;
            return target.setAside(aside ? JSON.stringify(aside) : null);
          };
        }
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === 'function' ? value.bind(target) : value;
      },
    }) as RecordStore;
    await expect(switchAccount(lossy, toBety, opened(vault))).rejects.toThrow(COPY_FAILED);
    expect(await store.getMeta('deviceId')).toBe(ANA_DEVICE);
    expect(await store.getMeta(META.recovered)).toBe(LOST);
  });

  it('back on her phone, the refused change is not sent again by itself: it waits «por revisar» with its reason', async () => {
    const { store, vault } = await betyPhone(false);
    await switchAccount(store, toAna(false), opened(vault));
    const pushed: string[] = [];
    const transport = {
      push: async (request: { ops: Operation[] }) => {
        pushed.push(...request.ops.map((entry) => entry.opId));
        return { status: 200, body: { epoch: 'e1', results: request.ops.map((entry) => ({ opId: entry.opId, status: 'applied', record: null })) } };
      },
      pull: async () => ({ status: 200, body: { epoch: 'e1', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [] } }),
    };
    const engine = new SyncEngine(store, transport as never, { deviceId: ANA_DEVICE, deviceCode: 'D7' }, () => 'op-nueva');
    await engine.sync().catch(() => undefined);
    // Her queued client travels (orders wait for the orders capability, which this fixture's server does not offer); the
    // refused change does not.
    expect(pushed).toContain('op-clienta');
    expect(pushed).not.toContain(REFUSED);
    expect(await refused(store)).toEqual([`${REFUSED}:quote_not_accepted`]);
  });
});

describe('#262 rerevisión 2 de 262b, m2: lo apartado de un dispositivo revocado se borra solo al terminar el cambio', () => {
  // Ana's parked device was revoked meanwhile (D-054): she enters as a new device and her copy can never be sent.
  const ANA_NEW = '22222222-3333-4444-8555-666666666666';
  const anaAsNew: SwitchInput = {
    park: true, enteringUid: ANA, restore: false, dropParkedUid: ANA, credential: 'credencial-ana-nueva',
    deviceMeta: { installId: 'instalacion-1', deviceId: ANA_NEW, deviceCode: 'D9', [UID_META]: ANA, [META.epoch]: 'e1', [EMAIL_META]: 'ana.ficticia@ejemplo.com' },
  };
  const setup = () => betyPhone(true);

  async function expectRevokedWay(store: MemoryRecordStore) {
    expect(await isFinished(store)).toBeNull();
    const parked = await readParked(store);
    if ((await store.getMeta('deviceId')) === BETY_DEVICE) {
      // Nothing changed: Ana's copy still waits, and Bety's change is still hers to send.
      expect(parked.map((entry) => entry.uid)).toEqual([ANA]);
      expect(await ids(store)).toEqual(['op-bety']);
      return 'nada';
    }
    expect(await store.getMeta('deviceId')).toBe(ANA_NEW);
    expect(await ids(store)).toEqual([]);
    // Only once the switch is done does Ana's revoked copy go; Bety's work waits aside, whole.
    expect(parked.map((entry) => entry.uid)).toEqual([BETY]);
    expect(parked[0]!.ops.map((entry) => entry.opId)).toEqual(['op-bety']);
    return 'cambió';
  }

  it('a cut at each write, and a second one while it resumes, keeps Ana\'s copy until the switch is done', async () => {
    const total = await writesOf(setup, anaAsNew);
    const outcomes = new Set<string>();
    for (let at = 1; at <= total; at += 1) {
      const { store } = await cutAndOpen(setup, anaAsNew, at);
      outcomes.add(await expectRevokedWay(store));
      for (let resumeAt = 1; resumeAt <= total; resumeAt += 1) await expectRevokedWay((await cutAndOpen(setup, anaAsNew, at, resumeAt)).store);
    }
    expect(outcomes).toEqual(new Set(['nada', 'cambió']));
    const whole = await setup();
    await switchAccount(whole.store, anaAsNew, opened(whole.vault));
    expect(await expectRevokedWay(whole.store)).toBe('cambió');
  });

  it('a copy of Bety\'s work that does not read back stops the switch, and Ana\'s copy is not erased either', async () => {
    const { store, vault } = await setup();
    const lossy = new Proxy(store, {
      get(target, prop) {
        if (prop === 'setAside') {
          return async (value: string | null) => {
            const aside = value ? JSON.parse(value) as { parked: { uid: string; ops: unknown[] }[] } : null;
            if (aside) for (const entry of aside.parked) if (entry.uid === BETY) entry.ops = [];
            return target.setAside(aside ? JSON.stringify(aside) : null);
          };
        }
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === 'function' ? value.bind(target) : value;
      },
    }) as RecordStore;
    await expect(switchAccount(lossy, anaAsNew, opened(vault))).rejects.toThrow(COPY_FAILED);
    expect(await expectRevokedWay(store)).toBe('nada');
  });
});

describe('#262 (Codex): what is unsent counts conflicts, and the decision shows no personal data', () => {
  it('counts the change answered with a conflict with the rest', async () => {
    const { store } = await anaPhone();
    expect(await countUnsent(store)).toBe(6);
    expect(describeUnsent(await summarizeUnsent(store))).toBe('1 pedido, 1 pago, 1 clienta, 1 cotización, 1 cambio de precios y 1 foto');
  });

  it('masks the e-mail and lets it wrap at 320 px', () => {
    expect(maskEmail('ana.ficticia@ejemplo.com')).toBe('a•••@​ejemplo.​com');
    expect(maskEmail(null)).toBeNull();
    expect(maskEmail('sin-arroba')).toBeNull();
  });
});

describe('#262 rerevisión 3 nube, m-A: lo perdido que vuelve con su dueña (D-056) espera a leer la cuenta (m3)', () => {
  // restoreParked writes the lost list into a store that finishSwitch just wiped: it has read nothing of the account yet,
  // so a lost record missing here may still be in the account (N2). Until a pull reaches its last page, no row may say
  // «Solo está en este teléfono.» nor offer «Borrar …» (m3), as recoveredMeta already marks it across a wipe.
  const fresh = (uid: string, deviceId: string, code: string) => ({
    installId: 'instalacion-rr3', deviceId, deviceCode: code, [UID_META]: uid, [META.epoch]: 'e1', [EMAIL_META]: `${code}@ejemplo.com`,
  });

  it('back with Ana, before the first full pull, her list neither says it is only on this phone nor offers to erase it', async () => {
    const store = new MemoryRecordStore();
    // Ana had read the whole account after the restore: no mark pending.
    await store.setMeta({ ...fresh(ANA, ANA_DEVICE, 'D7'), [META.recovered]: LOST });
    const vault: Vault = { credential: 'credencial-ana' };
    await switchAccount(store, { park: true, enteringUid: BETY, restore: false, credential: 'credencial-bety', deviceMeta: fresh(BETY, BETY_DEVICE, 'E2') }, opened(vault));
    expect(await store.getMeta(META.recovered)).toBeNull();
    await switchAccount(store, { park: false, enteringUid: ANA, restore: true, credential: 'credencial-ana-2', deviceMeta: fresh(ANA, ANA_DEVICE, 'D7') }, opened(vault));
    expect(await store.getMeta(META.recovered)).toBe(LOST);
    const row = recoveredSection(await readRecovered(store))!.rows[0]!;
    expect(row.datum).not.toBe('Solo está en este teléfono.');
    expect(row.action).toBeNull();
    expect(await store.getMeta(META.restorePull)).toBe('1');

    // The first pull that reaches its last page clears the mark: then the account was read and the row can say so.
    const transport = {
      push: async () => ({ status: 200, body: { epoch: 'e1', results: [] } }),
      pull: async () => ({ status: 200, body: { epoch: 'e1', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [] } }),
    };
    await new SyncEngine(store, transport as never, { deviceId: ANA_DEVICE, deviceCode: 'D7' }, () => 'op-nueva').sync();
    expect(await store.getMeta(META.restorePull)).toBeNull();
    const read = recoveredSection(await readRecovered(store))!.rows[0]!;
    expect(read.datum).toBe('Solo está en este teléfono.');
    expect(read.action).toBe('Borrar pedido D7-0001');
  });

  it('her work comes back without a lost list: no mark, the list stays empty', async () => {
    const { store, vault } = await anaPhone();
    await store.setMeta({ [META.recovered]: null });
    await switchAccount(store, toBety, { ...opened(vault), newId: () => 'cambio-a-bety' });
    await switchAccount(store, toAna(false), opened(vault));
    expect((await store.listPending()).map((entry) => entry.op.opId).sort()).toEqual(['op-clienta', 'op-pago', 'op-pedido']);
    expect(await store.getMeta(META.recovered)).toBeNull();
    expect(await store.getMeta(META.restorePull)).toBeNull();
  });
});

describe('P-21: borrar la cuenta no deja nada suyo en el teléfono (revisión independiente, m5)', () => {
  const leaving = (forget: boolean): SwitchInput => ({ park: false, enteringUid: ANA, restore: false, forget, deviceMeta: { installId: 'instalacion-1' } });

  it('lo que una restauración le quitó y lo que apartó antes se van con ella; lo de otra cuenta se queda', async () => {
    const { store, vault } = await betyPhone(false);
    // Ana is back on the phone with her copy restored; Bety's work waits aside.
    await switchAccount(store, toAna(false), opened(vault));
    await store.setMeta({ [META.recovered]: LOST });
    await switchAccount(store, leaving(true), { ...opened(vault), newId: () => 'borrar-ana' });
    expect(await store.getMeta(META.recovered)).toBeNull();
    expect(await store.getMeta('deviceId')).toBeNull();
    expect(await store.getMeta('installId')).toBe('instalacion-1');
    expect((await readParked(store)).map((entry) => entry.uid)).toEqual([BETY]);
  });

  it('sin «forget», la misma cuenta conserva lo que la restauración le quitó (D-056)', async () => {
    const { store, vault } = await anaPhone();
    await switchAccount(store, leaving(false), opened(vault));
    expect(await store.getMeta(META.recovered)).toBe(LOST);
  });
});
