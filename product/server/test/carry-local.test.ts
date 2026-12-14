// P-43 (#374, revisión #384): what a florist did without an account, carried by «Llevarlo a mi cuenta», is taken whole
// by the real Worker: author, folio, the payment inside the order and a voided payment in causal order. A role that
// cannot write orders refuses it, and that refusal is what keeps the phone from being wiped.
import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../shared/src/protocol/memory-store';
import { countingDb, QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { push } from '../src/sync';
import { carryLocalWork, sendCarried, switchAccount, UID_META } from '../../app/src/shell/accountLink';
import { acceptedQuote, clientFields, confirmOrderFields, deviceOf, newClient, orderFields, paymentFields, serverRecord, type TestClient } from './helpers';

const id = () => crypto.randomUUID();
const fieldsOf = (record: unknown): Record<string, unknown> => {
  const fields = (record as { fields?: unknown } | null)?.fields;
  return typeof fields === 'string' ? JSON.parse(fields) as Record<string, unknown> : (fields ?? {}) as Record<string, unknown>;
};

/** A phone used without an account: author 'local', device 'local', folios L0. Never synced. */
async function localWork(user: TestClient) {
  const store = new MemoryRecordStore();
  await store.setMeta({ ordersCapability: 'orders-v1' });
  const engine = new SyncEngine(store, user.transport, { deviceId: 'local', deviceCode: 'L0' }, id);
  const local = { link: { uid: 'local' }, engine } as unknown as TestClient;
  const ids = { client: id(), quote: id(), order: id(), first: id(), wrong: id(), voided: id() };
  await engine.create('client', ids.client, clientFields(local, { name: 'Rosa Sin Cuenta' }));
  const quote = await acceptedQuote(local, ids.quote);
  await engine.createOrder(ids.order, { ...orderFields(local, ids.quote, quote, { deliveryDate: '2027-01-15' }), state: 'confirmado' }, undefined,
    { id: ids.first, fields: paymentFields(local, ids.order, 500) });
  // A later change with her name in its audit: «by» must become the account too.
  await engine.update('order', ids.order, { ruleOverrides: JSON.parse(String(confirmOrderFields(local).ruleOverrides)).length ? confirmOrderFields(local).ruleOverrides : '[]' });
  // A wrong payment, then its reversal: they travel in the order she saved them.
  await engine.appendPayment(ids.wrong, paymentFields(local, ids.order, 5000));
  await engine.appendPayment(ids.voided, paymentFields(local, ids.order, -5000, { reverses: ids.wrong }));
  return { store, ids };
}

const target = (user: TestClient) => ({
  uid: user.link.uid, email: null, deviceId: user.link.deviceId, deviceCode: user.link.deviceCode, folioServerHigh: user.link.folioHighWater, now: new Date().toISOString(),
});

describe('P-43: el Worker real acepta lo llevado', () => {
  it('takes every carried change, then the switched phone sends nothing twice', async () => {
    const user = await newClient();
    const { store, ids } = await localWork(user);
    const entry = (await carryLocalWork(store, target(user)))!;
    const refused = await sendCarried(entry, user.link.epoch, async (request) => {
      const response = await user.transport.push(request);
      return 'results' in response.body ? response.body.results : [];
    });
    expect(refused.map((result) => `${result.status}:${result.reason}`)).toEqual([]);
    expect(fieldsOf(await serverRecord('client', ids.client))).toMatchObject({ createdBy: user.link.uid, name: 'Rosa Sin Cuenta' });
    expect(String(fieldsOf(await serverRecord('order', ids.order)).folio)).toMatch(new RegExp(`^${user.link.deviceCode}-`));
    // The reversal arrived after the payment it voids, with her account as author.
    expect(fieldsOf(await serverRecord('payment', ids.voided))).toMatchObject({ reverses: ids.wrong, createdBy: user.link.uid, amountCents: -5000 });
    expect(fieldsOf(await serverRecord('payment', ids.wrong))).toMatchObject({ amountCents: 5000 });
    // The wipe and the outbox again: the Worker answers each as a duplicate.
    await switchAccount(store, {
      park: false, enteringUid: user.link.uid, restore: true, credential: user.link.credential,
      deviceMeta: { deviceId: user.link.deviceId, deviceCode: user.link.deviceCode, [UID_META]: user.link.uid, epoch: user.link.epoch, folioServerHigh: String(user.link.folioHighWater) },
    }, { clearCredential: async () => {}, saveCredential: async () => {}, newId: id, now: () => new Date().toISOString() });
    const engine = new SyncEngine(store, user.transport, { deviceId: user.link.deviceId, deviceCode: user.link.deviceCode }, id);
    // The app syncs again while something waits; the Worker answers a batch in parts.
    for (let round = 0; round < 5 && (await store.listPending()).length > 0; round++) await engine.sync();
    expect(await store.listPending()).toEqual([]);
    expect(await store.listFailed()).toEqual([]);
  });

  it('a collaborator without orders refuses the order and its payments: the phone is not wiped', async () => {
    const user = await newClient();
    const { store } = await localWork(user);
    const entry = (await carryLocalWork(store, target(user)))!;
    const device = { ...deviceOf(user), role: 'colaboradora', permissions: [] } as unknown as ReturnType<typeof deviceOf>;
    const refused = await sendCarried(entry, user.link.epoch, async ({ ops }) => {
      const budget = new QueryBudget();
      return (await push({ ...env, DB: countingDb(env.DB, budget) } as Env, device, ops, budget, Date.now())).results;
    });
    expect(refused.length).toBeGreaterThan(0);
    expect(refused.every((result) => result.status === 'invalid')).toBe(true);
    // Nothing was erased: the six changes she saved without an account are still queued as the local device.
    expect((await store.listPending()).every((entry) => entry.op.deviceId === 'local')).toBe(true);
  });
});
