import { expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { finishSwitch, switchAccount } from './accountLink';

it('rejects malformed aside payloads and preserves raw', async () => {
  const name = crypto.randomUUID(), factory = new IDBFactory();
  const store = await IndexedDbRecordStore.open(name, factory);
  try {
    await store.setMeta(SEED);
    const deps = { ...makeDeps('saveCredential'), saveCredential: async () => {} };
    for (const raw of ['{', '{"parked":1}', '{"parked":[],"switching":"bad"}']) {
      await store.setAside(raw);
      await expect(switchAccount(store, ENTER, deps)).rejects.toThrow();
      await expect(finishSwitch(store, deps)).rejects.toThrow();
      expect(await store.getAside()).toBe(raw);
    }
  } finally {
    store.close();
  }
});
it('rejects read failures without side effects', async () => {
  const name = crypto.randomUUID(), factory = new IDBFactory();
  const store = await IndexedDbRecordStore.open(name, factory);
  try {
    await store.setMeta(SEED);
    const slot = '{"parked":[],"switching":null}';
    await store.setAside(slot);
    const original = store.getAside;
    store.getAside = async () => { throw new Error('read failure'); };
    const deps = { ...makeDeps('saveCredential'), saveCredential: async () => {} };
    await expect(switchAccount(store, ENTER, deps)).rejects.toThrow();
    await expect(finishSwitch(store, deps)).rejects.toThrow();
    store.getAside = original;
    expect(await store.getAside()).toBe(slot);
    expect(await store.getMeta('deviceId')).toBeNull();
    await expect(finishSwitch(store, deps)).resolves.toBe('none');
  } finally {
    store.close();
  }
});
type Cut = 'clearCredential' | 'saveCredential';

const makeDeps = (cut: Cut) => {
  let armed = true;
  const once = async () => {
    if (armed) {
      armed = false;
      throw new Error('cut');
    }
  };
  return {
    newId: () => crypto.randomUUID(),
    now: () => new Date().toISOString(),
    clearCredential: cut === 'clearCredential' ? once : async () => {},
    saveCredential: cut === 'saveCredential' ? once : async () => {},
  };
};

const SEED = { installId: 'sample', 'img:test': 'synthetic', imageQueue: '[]' };
const ENTER = {
  park: false,
  parkGuest: true,
  enteringUid: 'member',
  restore: false,
  deviceMeta: { deviceId: 'synthetic', deviceCode: 'AA', uid: 'member', installId: 'sample' },
  credential: 'sample',
};
const LOGOUT = { park: true, enteringUid: null, restore: false, deviceMeta: { installId: 'sample' } };
it('rejects a pre-commit wipe without leaving a persistent switch', async () => {
  const name = crypto.randomUUID();
  const factory = new IDBFactory();
  let store = await IndexedDbRecordStore.open(name, factory);
  try {
    await store.setMeta(SEED);
    store.wipe = async () => {
      throw new Error('quota');
    };
    const deps = { ...makeDeps('saveCredential'), saveCredential: async () => {} };
    await expect(switchAccount(store, ENTER, deps)).rejects.toThrow(/No pude guardar aparte/);
    expect(await store.getMeta('img:test')).toBe('synthetic');
    expect(await store.getMeta('deviceId')).toBeNull();
    store.close();
    store = await IndexedDbRecordStore.open(name, factory);
    await expect(finishSwitch(store, deps)).resolves.toBe('none');
  } finally {
    store.close();
  }
});
it('survives a post-commit wipe failure and restores the guest photo later', async () => {
  const name = crypto.randomUUID();
  const factory = new IDBFactory();
  let store = await IndexedDbRecordStore.open(name, factory);
  try {
    await store.setMeta(SEED);
    const originalWipe = store.wipe.bind(store);
    store.wipe = async (...args) => {
      await originalWipe(...args);
      throw new Error('quota');
    };
    const deps = { ...makeDeps('saveCredential'), saveCredential: async () => {} };
    await expect(switchAccount(store, ENTER, deps)).rejects.toThrow();
    expect(await store.getMeta('deviceId')).toBe('synthetic');
    store.close();
    store = await IndexedDbRecordStore.open(name, factory);
    await expect(finishSwitch(store, deps)).resolves.toBe('done');
    await switchAccount(store, LOGOUT, deps);
    await expect(store.restoreGuest()).resolves.toBe(true);
    expect(await store.getMeta('img:test')).toBe('synthetic');
  } finally {
    store.close();
  }
});
it('cuts before wipe and resumes once', async () => {
  const name = crypto.randomUUID();
  const factory = new IDBFactory();
  let store = await IndexedDbRecordStore.open(name, factory);
  try {
    await store.setMeta(SEED);
    const deps = makeDeps('clearCredential');
    await expect(switchAccount(store, ENTER, deps)).rejects.toThrow('cut');
    expect(await store.getMeta('img:test')).toBe('synthetic');
    store.close();
    store = await IndexedDbRecordStore.open(name, factory);
    expect(await finishSwitch(store, deps)).toBe('done');
    expect(await finishSwitch(store, deps)).toBe('none');
    expect(await store.getMeta('img:test')).toBeNull();
    expect(await store.getMeta('deviceId')).toBe('synthetic');
    await switchAccount(store, LOGOUT, deps);
    expect(await store.restoreGuest()).toBe(true);
    expect(await store.restoreGuest()).toBe(false);
    expect(await store.getMeta('img:test')).toBe('synthetic');
    expect(await store.getMeta('deviceId')).toBeNull();
  } finally {
    store.close();
  }
});

it('cuts after committed wipe and recovers once', async () => {
  const name = crypto.randomUUID();
  const factory = new IDBFactory();
  let store = await IndexedDbRecordStore.open(name, factory);
  try {
    await store.setMeta(SEED);
    const deps = makeDeps('saveCredential');
    await expect(switchAccount(store, ENTER, deps)).rejects.toThrow('cut');
    expect(await store.getMeta('img:test')).toBeNull();
    store.close();
    store = await IndexedDbRecordStore.open(name, factory);
    expect(await finishSwitch(store, deps)).toBe('done');
    expect(await finishSwitch(store, deps)).toBe('none');
    expect(await store.getMeta('deviceId')).toBe('synthetic');
    await switchAccount(store, LOGOUT, deps);
    expect(await store.restoreGuest()).toBe(true);
    expect(await store.restoreGuest()).toBe(false);
    expect(await store.getMeta('img:test')).toBe('synthetic');
    expect(await store.getMeta('deviceId')).toBeNull();
  } finally {
    store.close();
  }
});
