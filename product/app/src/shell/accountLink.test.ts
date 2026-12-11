import { describe, expect, it } from 'vitest';
import { META, SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { readCredential } from '../platform/vault';
import { UnlinkedTransport } from '../sync/http-transport';
import { planLink, readLocalLink, UID_META } from './accountLink';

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
      discardUnsent: false,
    });

    expect(plan).toEqual({ kind: 'renew', deviceId: DEVICE });
  });

  it('a different account does not erase what was not sent until the florist decides', async () => {
    const store = await phoneWithoutCredential();
    const local = await readLocalLink(store, readCredential);
    const input = {
      deviceId: await store.getMeta('deviceId'),
      syncState: await store.getMeta(META.syncState),
      canRenew: local.kind !== 'local',
      storedUid: await store.getMeta(UID_META),
      signedInUid: OTHER_ACCOUNT,
      unsent: (await store.listPending()).length,
    };

    expect(planLink({ ...input, discardUnsent: false })).toEqual({ kind: 'confirm-discard', unsent: 1 });
    // Only after she says so does the sign-in start from a clean phone.
    expect(planLink({ ...input, discardUnsent: true })).toEqual({ kind: 'first-link' });
  });
});
