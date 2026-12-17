import { expect, it } from 'vitest';
import type { RecordStore, LocalRecord } from '../../../shared/src/protocol/store';
import { PROTOCOL_VERSION } from '../../../shared/src/protocol/types';

type WipeOptions = NonNullable<Parameters<RecordStore['wipe']>[0]>;

const linkMeta = (): Record<string, string> => ({
  deviceId: 'new',
  deviceCode: 'AA',
  installId: 'installation',
  uid: 'sample',
});

const guestRecord = (): LocalRecord => ({
  entity: 'order',
  id: 'guest-order-1',
  revision: 0,
  lastOpId: 'guest-op-1',
  updatedBy: null,
  seq: 0,
  deleted: false,
  fields: { name: 'Guest' },
});

async function seedGuest(store: RecordStore): Promise<void> {
  const record = guestRecord();
  await store.setMeta({
    installId: 'installation',
    prefs: 'guest-prefs',
    'img:test': 'guest-photo',
  });
  await store.saveLocalMutation(
    record,
    {
      opId: 'guest-op-1',
      protocolVersion: PROTOCOL_VERSION,
      deviceId: 'guest-device',
      entity: 'order',
      entityId: record.id,
      kind: 'create',
      fields: { name: 'Guest' },
    },
    { photo: 'img:test', 'img:test': 'guest-photo' },
  );
}

async function readState(store: RecordStore) {
  const [records, pending, installId, prefs, img, aside, uid, deviceId, deviceCode, syncState] =
    await Promise.all([
      store.listRecords(),
      store.listPending(),
      store.getMeta('installId'),
      store.getMeta('prefs'),
      store.getMeta('img:test'),
      store.getAside(),
      store.getMeta('uid'),
      store.getMeta('deviceId'),
      store.getMeta('deviceCode'),
      store.getMeta('syncState'),
    ]);
  return { records, pending, installId, prefs, img, aside, uid, deviceId, deviceCode, syncState };
}

type State = Awaited<ReturnType<typeof readState>>;

const guestWork = (state: State) => ({
  records: state.records,
  pending: state.pending,
  installId: state.installId,
  prefs: state.prefs,
  img: state.img,
});

function expectUnlinked(state: State): void {
  expect(state.uid).toBeFalsy();
  expect(state.deviceId).toBeFalsy();
  expect(state.deviceCode).toBeFalsy();
  expect(state.syncState).toBeFalsy();
}

const restoreGuest = (store: RecordStore): Promise<boolean> => store.restoreGuest!();

export function guestContract117(open: () => Promise<RecordStore>): void {
  it('keeps unknown metadata and restores guest after install link', async () => {
    const store = await open();
    await seedGuest(store);
    const before = guestWork(await readState(store));
    await store.wipe({keepAside: true, parkGuest: true, meta: linkMeta()});
    await store.wipe({keepAside: true, meta: {unknownLive: 'kept'}});
    await expect(restoreGuest(store)).rejects.toThrow();
    expect(await store.getMeta('unknownLive')).toBe('kept');
    await store.wipe({keepAside: true, meta: {installId: 'installation'}});
    expect(await restoreGuest(store)).toBe(true);
    expect(guestWork(await readState(store))).toEqual(before);
  });
  it('parks guest on link and restores once after logout', async () => {
    const store = await open();
    await seedGuest(store);
    await store.setAside('guest-aside');
    const before = await readState(store);

    await store.wipe({ keepAside: true, parkGuest: true, meta: linkMeta() });
    expect(await store.listRecords()).toEqual([]);
    expect(await store.listPending()).toEqual([]);
    expect(await store.getMeta('img:test')).toBeFalsy();
    expect(await store.getMeta('prefs')).toBeFalsy();
    expect(await store.getAside()).toBe('guest-aside');
    expect(await store.getMeta('uid')).toBe('sample');
    expect(await store.getMeta('deviceId')).toBe('new');

    await expect(restoreGuest(store)).rejects.toThrow();
    expect(await store.listRecords()).toEqual([]);

    await store.setAside('account-aside');
    await store.wipe({ keepAside: true, meta: { installId: 'installation' } });

    expect(await restoreGuest(store)).toBe(true);
    expect(await restoreGuest(store)).toBe(false);

    const restored = await readState(store);
    expect(guestWork(restored)).toEqual(guestWork(before));
    expect(restored.aside).toBe('account-aside');
    expectUnlinked(restored);
  });

  it('full wipe removes parked guest and aside', async () => {
    const store = await open();
    await seedGuest(store);
    await store.setAside('guest-aside');
    await store.wipe({ keepAside: true, parkGuest: true, meta: linkMeta() });
    const live: LocalRecord = { ...guestRecord(), id: 'live-order', lastOpId: 'live-op' };
    await store.saveLocalMutation(live, {
      opId: 'live-op',
      protocolVersion: PROTOCOL_VERSION,
      deviceId: 'new',
      entity: 'order',
      entityId: live.id,
      kind: 'create',
      fields: { name: 'Guest' },
    });

    await store.wipe();
    expect(await store.listRecords()).toEqual([]);
    expect(await store.listPending()).toEqual([]);
    expect(await store.getAside()).toBeNull();
    expect(await store.getMeta('installId')).toBeFalsy();
    expect(await restoreGuest(store)).toBe(false);
  });

  it('preserves parked guest across account revocation wipe', async () => {
    const store = await open();
    await seedGuest(store);
    await store.setAside('guest-aside');
    const before = await readState(store);
    await store.wipe({ keepAside: true, parkGuest: true, meta: linkMeta() });
    await store.wipe({ keepAside: true, meta: { syncState: 'revoked' } });
    expect(await store.getMeta('syncState')).toBe('revoked');
    expect(await store.getAside()).toBe('guest-aside');

    await store.wipe({ keepAside: true, meta: { installId: 'installation' } });
    expect(await restoreGuest(store)).toBe(true);
    const restored = await readState(store);
    expect(guestWork(restored)).toEqual(guestWork(before));
    expect(restored.aside).toBe('guest-aside');
    expectUnlinked(restored);
  });

  it('restores parked guest directly after revocation without intermediate wipe', async () => {
    const store = await open();
    await seedGuest(store);
    await store.setAside('guest-aside');
    const before = await readState(store);
    await store.wipe({ keepAside: true, parkGuest: true, meta: linkMeta() });
    await store.wipe({ keepAside: true, meta: { syncState: 'revoked' } });
    expect(await store.getMeta('syncState')).toBe('revoked');
    expect(await store.getAside()).toBe('guest-aside');
    expect(await restoreGuest(store)).toBe(true);
    const restored = await readState(store);
    expect(restored.records).toEqual(before.records);
    expect(restored.pending).toEqual(before.pending);
    expect(restored.prefs).toEqual(before.prefs);
    expect(restored.img).toEqual(before.img);
    expect(restored.installId).toBeNull();
    expect(restored.syncState).toBe('revoked');
    expect(restored.aside).toBe('guest-aside');
    expect(restored.uid).toBeFalsy();
    expect(restored.deviceId).toBeFalsy();
    expect(restored.records).toHaveLength(before.records.length);
    expect(restored.pending).toHaveLength(before.pending.length);
    expect(new Set(restored.records.map((record) => JSON.stringify(record))).size).toBe(restored.records.length);
    expect(new Set(restored.pending.map((record) => JSON.stringify(record))).size).toBe(restored.pending.length);
  });

  it('rejects invalid park requests atomically', async () => {
    const cases: Array<{ linked?: boolean; options: WipeOptions }> = [
      { options: { parkGuest: true, meta: linkMeta() } },
      { options: { keepAside: true, parkGuest: true } },
      { linked: true, options: { keepAside: true, parkGuest: true, meta: linkMeta() } },
    ];
    for (const entry of cases) {
      const store = await open();
      await seedGuest(store);
      await store.setAside('guest-aside');
      if (entry.linked === true) {
        await store.setMeta({ uid: 'sample', deviceId: 'new', deviceCode: 'AA' });
      }
      const before = await readState(store);
      await expect(store.wipe(entry.options)).rejects.toThrow();
      expect(await readState(store)).toEqual(before);
      await store.wipe({ keepAside: true, meta: { installId: 'installation' } });
      expect(await restoreGuest(store)).toBe(false);
    }
  });

  it('rejects a second park when a guest snapshot already exists', async () => {
    const store = await open();
    await seedGuest(store);
    const before = await readState(store);
    await store.wipe({ keepAside: true, parkGuest: true, meta: linkMeta() });
    await store.wipe({ keepAside: true, meta: { installId: 'installation' } });
    const idle = await readState(store);

    await expect(
      store.wipe({ keepAside: true, parkGuest: true, meta: linkMeta() }),
    ).rejects.toThrow();
    expect(await readState(store)).toEqual(idle);
    expect(await restoreGuest(store)).toBe(true);
    expect(guestWork(await readState(store))).toEqual(guestWork(before));
  });

  it('blocks restore over live conflicting work until cleanup', async () => {
    const store = await open();
    await seedGuest(store);
    const before = await readState(store);
    await store.wipe({ keepAside: true, parkGuest: true, meta: linkMeta() });
    await store.wipe({ keepAside: true, meta: { installId: 'installation' } });

    const conflicting: LocalRecord = { ...guestRecord(), lastOpId: 'live-op' };
    await store.saveLocalMutation(conflicting, {
      opId: 'live-op',
      protocolVersion: PROTOCOL_VERSION,
      deviceId: 'new',
      entity: 'order',
      entityId: conflicting.id,
      kind: 'create',
      fields: { name: 'Guest' },
    });
    await expect(restoreGuest(store)).rejects.toThrow();

    await store.wipe({ keepAside: true, meta: { installId: 'installation' } });
    expect(await restoreGuest(store)).toBe(true);
    expect(await readState(store)).toEqual(before);
  });
}
