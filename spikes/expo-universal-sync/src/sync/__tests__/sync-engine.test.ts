import { describe, expect, it } from 'vitest';

import { MemorySpikeStore } from '../memory-spike-store';
import { SimulatedGateway } from '../simulated-gateway';
import { SyncEngine } from '../sync-engine';

function createFixture() {
  let tick = 0;
  const store = new MemorySpikeStore();
  const gateway = new SimulatedGateway();
  const engine = new SyncEngine(store, gateway, () => `2026-08-28T00:00:${String(tick++).padStart(2, '0')}.000Z`);
  return { engine, gateway, store };
}

describe('SyncEngine', () => {
  it('persists an offline recipe mutation before any remote connection exists', async () => {
    const { engine, gateway, store } = createFixture();
    gateway.setAvailable(false);

    await engine.enqueue({
      actor: 'mayra-demo',
      entity: 'recipe',
      id: 'ramo-aurora',
      payload: { name: 'Ramo Aurora', price: 650 },
    });

    expect((await store.getSnapshot()).pendingOperations).toHaveLength(1);
    expect((await store.getSnapshot()).records[0]).toMatchObject({
      acceptedSequence: null,
      id: 'ramo-aurora',
      revision: 0,
    });
    await expect(engine.sync()).resolves.toMatchObject({ pending: 1, state: 'offline' });
  });

  it('retries a response lost after server acceptance without duplicating the mutation', async () => {
    const { engine, gateway } = createFixture();
    await engine.enqueue({
      actor: 'mayra-demo',
      entity: 'recipe',
      id: 'ramo-aurora',
      operationId: 'recipe-idempotent',
      payload: { name: 'Ramo Aurora', price: 650 },
    });
    gateway.simulateResponseLossOnce();

    await expect(engine.sync()).resolves.toMatchObject({ pending: 1, state: 'offline' });
    await expect(engine.sync()).resolves.toMatchObject({ pending: 0, pushed: 1, state: 'synced' });

    const records = await gateway.pull();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ acceptedSequence: 1, revision: 1 });
  });

  it('uses server-accepted order for ordinary recipe changes', async () => {
    const { engine } = createFixture();
    await engine.enqueue({
      actor: 'mayra-demo',
      entity: 'recipe',
      id: 'ramo-aurora',
      payload: { name: 'Ramo Aurora', price: 650 },
    });
    await engine.enqueue({
      actor: 'stephanie-demo',
      entity: 'recipe',
      id: 'ramo-aurora',
      payload: { name: 'Ramo Aurora', price: 700 },
    });

    await engine.sync();
    const record = (await engine.snapshot()).records.find((item) => item.id === 'ramo-aurora');
    expect(record).toMatchObject({ acceptedSequence: 2, revision: 2, updatedBy: 'stephanie-demo' });
    expect(record?.payload.price).toBe(700);
  });

  it('does not change the locally accepted record when the pull fails after a push', async () => {
    const { engine, gateway } = createFixture();
    await engine.enqueue({
      actor: 'mayra-demo',
      entity: 'recipe',
      id: 'ramo-aurora',
      payload: { name: 'Ramo Aurora', price: 650 },
    });
    gateway.simulatePullFailureOnce();

    await expect(engine.sync()).resolves.toMatchObject({ pending: 0, pushed: 1, state: 'offline' });
    expect((await engine.snapshot()).records).toContainEqual(
      expect.objectContaining({ id: 'ramo-aurora', revision: 1 }),
    );
  });

  it('does not silently overwrite a stale quote and preserves a traceable conflict', async () => {
    const { engine } = createFixture();
    await engine.enqueue({
      actor: 'mayra-demo',
      entity: 'quote',
      id: 'cotizacion-ana',
      operationId: 'quote-create',
      payload: { client: 'Ana', status: 'draft', total: 650 },
    });
    await engine.sync();

    await engine.enqueue({
      actor: 'stephanie-demo',
      baseRevision: 0,
      entity: 'quote',
      id: 'cotizacion-ana',
      operationId: 'quote-stale-edit',
      payload: { client: 'Ana', status: 'confirmed', total: 700 },
    });
    const result = await engine.sync();
    const snapshot = await engine.snapshot();

    expect(result.conflicts).toBe(1);
    expect(snapshot.conflicts).toHaveLength(1);
    expect(snapshot.records.find((item) => item.id === 'cotizacion-ana')).toMatchObject({
      revision: 1,
      updatedBy: 'mayra-demo',
    });
  });

  it('protects an order transition with the same server revision rule as a quote', async () => {
    const { engine } = createFixture();
    await engine.enqueue({
      actor: 'mayra-demo',
      entity: 'order',
      id: 'pedido-ana',
      payload: { status: 'pendiente' },
    });
    await engine.sync();
    await engine.enqueue({
      actor: 'stephanie-demo',
      baseRevision: 0,
      entity: 'order',
      id: 'pedido-ana',
      payload: { status: 'entregado' },
    });

    await expect(engine.sync()).resolves.toMatchObject({ conflicts: 1 });
    expect((await engine.snapshot()).records.find((item) => item.id === 'pedido-ana')).toMatchObject({
      payload: { status: 'pendiente' },
      revision: 1,
    });
  });

  it('accepts payment annotations as append-only operations with independent ids', async () => {
    const { engine, gateway } = createFixture();
    await engine.enqueue({
      actor: 'mayra-demo',
      entity: 'payment',
      id: 'pago-anticipo-1',
      operationId: 'payment-1',
      payload: { amount: 300, orderId: 'pedido-ana', type: 'anticipo' },
    });
    gateway.simulateResponseLossOnce();
    await expect(engine.sync()).resolves.toMatchObject({ pending: 1, state: 'offline' });
    await expect(engine.sync()).resolves.toMatchObject({ pending: 0, pushed: 1, state: 'synced' });
    await engine.enqueue({
      actor: 'stephanie-demo',
      entity: 'payment',
      id: 'pago-restante-1',
      operationId: 'payment-2',
      payload: { amount: 350, orderId: 'pedido-ana', type: 'restante' },
    });

    await expect(engine.sync()).resolves.toMatchObject({ conflicts: 0, pending: 0, pushed: 1 });
    const payments = (await engine.snapshot()).records.filter((item) => item.entity === 'payment');
    expect(payments).toHaveLength(2);
  });

  it('keeps a deleted record absent after its durable delete operation is accepted', async () => {
    const { engine } = createFixture();
    await engine.enqueue({
      actor: 'mayra-demo',
      entity: 'recipe',
      id: 'ramo-aurora',
      payload: { name: 'Ramo Aurora', price: 650 },
    });
    await engine.sync();
    await engine.enqueue({
      actor: 'mayra-demo',
      entity: 'recipe',
      id: 'ramo-aurora',
      kind: 'delete',
      payload: {},
    });

    expect((await engine.snapshot()).records.find((item) => item.id === 'ramo-aurora')).toBeUndefined();
    await engine.sync();
    expect((await engine.snapshot()).records.find((item) => item.id === 'ramo-aurora')).toBeUndefined();
  });
});
