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
// Only shared code: the app's files need Expo's tsconfig, which this job does not install (#384, CI).
import { carryOp, sendCarried, splitCarried } from '../../shared/src/protocol/carry';
import type { Operation } from '../../shared/src/protocol/types';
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
  await engine.update('order', ids.order, { ruleOverrides: String(confirmOrderFields(local).ruleOverrides) });
  // A wrong payment, then its reversal: they travel in the order she saved them.
  await engine.appendPayment(ids.wrong, paymentFields(local, ids.order, 5000));
  await engine.appendPayment(ids.voided, paymentFields(local, ids.order, -5000, { reverses: ids.wrong }));
  return { store, ids };
}

/** What carryLocalWork puts aside, built from the same shared functions: the outbox split and each change rewritten. */
async function carry(store: MemoryRecordStore, user: TestClient): Promise<{ ops: Operation[]; carried: { opIds: string[] } }> {
  const { carried } = splitCarried((await store.listPending()).sort((a, b) => a.localSeq - b.localSeq).map((entry) => entry.op));
  let high = user.link.folioHighWater;
  const folios = new Map<string, string>();
  const ops = carried.map((op) => carryOp(op, { uid: user.link.uid, deviceId: user.link.deviceId, deviceCode: user.link.deviceCode }, folios, () => (high += 1)));
  return { ops, carried: { opIds: ops.map((op) => op.opId) } };
}

describe('P-43: el Worker real acepta lo llevado', () => {
  it('takes every carried change, then the switched phone sends nothing twice', async () => {
    const user = await newClient();
    const { store, ids } = await localWork(user);
    const entry = await carry(store, user);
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
    // The switched phone sends the same changes again: the Worker answers each as a duplicate, nothing twice.
    const again: string[] = [];
    expect(await sendCarried(entry, user.link.epoch, async (request) => {
      const response = await user.transport.push(request);
      const results = 'results' in response.body ? response.body.results : [];
      again.push(...results.map((result) => result.status));
      return results;
    })).toEqual([]);
    expect(new Set(again)).toEqual(new Set(['duplicate']));
  });

  it('a collaborator without orders refuses the order and its payments: the phone is not wiped', async () => {
    const user = await newClient();
    const { store } = await localWork(user);
    const entry = await carry(store, user);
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
