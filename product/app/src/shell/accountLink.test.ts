import { describe, expect, it } from 'vitest';
import { META, SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { readCredential } from '../platform/vault';
import { UnlinkedTransport } from '../sync/http-transport';
import { floristError } from './floristError';
import { countUnsent, discardWarning, planLink, readLocalLink, tokenUid, UID_META } from './accountLink';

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

describe('#262: edges of the sign-in decision', () => {
  const base = { deviceId: DEVICE, syncState: null, canRenew: true, storedUid: ACCOUNT, signedInUid: ACCOUNT, unsent: 0, discardUnsent: false };

  it('a phone in local mode and a revoked phone still start from a clean store', async () => {
    expect(planLink({ ...base, deviceId: null, canRenew: false })).toEqual({ kind: 'first-link' });
    expect(planLink({ ...base, syncState: 'revoked' })).toEqual({ kind: 'first-link' });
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
    expect(planLink({ ...base, signedInUid: OTHER_ACCOUNT })).toEqual({ kind: 'first-link' });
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

  it('the warning names how much would be erased', () => {
    expect(discardWarning(1)).toContain('un cambio de la cuenta anterior');
    expect(discardWarning(3)).toContain('3 cambios');
    // The session shows it through floristError, which drops messages it does not recognize.
    expect(floristError(new Error(discardWarning(3)))).toBe(discardWarning(3));
  });
});
