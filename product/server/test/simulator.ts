import { env } from 'cloudflare:test';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import { initializePrices, type WorkshopPrice } from '../../shared/src/domain/workshop-pricing';
import { recordKey, type LocalRecord } from '../../shared/src/protocol/index';
import { normalizePhone, type EntityName, type Fields, type PushRequest } from '../../shared/src/protocol/types';
import { nextOrderState, type OrderState } from '../../shared/src/domain/order';
import { acceptedQuote, clientFields, confirmOrderFields, materialFields, mulberry32, newClient, orderFields, paymentFields, quoteFields, quotePriceFields, type Random, type TestClient } from './helpers';

export interface SimulationOptions {
  seed: number;
  clients: number;
  steps: number;
  /** Probability of each injected network fault while the random phase runs. */
  faultRate: number;
  /** Optional buggy client behaviour used by the negative case. */
  echo?: (request: PushRequest) => PushRequest | null;
}

export interface SimulationResult {
  seed: number;
  violations: string[];
  stats: Record<string, number>;
}

// Fictitious phone numbers in different formats, so merges by normalized phone happen.
const PHONES = ['555 000 0001', '+52 555-000-0001', '555 000 0002', '(555) 000-0002', '555 000 0003'];

interface Context {
  random: Random;
  counter: number;
  createdPayments: Map<string, { client: TestClient; id: string }>;
  discarded: Set<string>;
  stats: Record<string, number>;
}

function pick<T>(random: Random, items: readonly T[]): T | undefined {
  return items.length === 0 ? undefined : items[Math.floor(random() * items.length)];
}

function bump(ctx: Context, key: string): void {
  ctx.stats[key] = (ctx.stats[key] ?? 0) + 1;
}

async function live(client: TestClient, entity: EntityName): Promise<LocalRecord[]> {
  return (await client.store.listRecords()).filter((record) => record.entity === entity && !record.deleted);
}

async function randomMutation(client: TestClient, ctx: Context): Promise<void> {
  const { random } = ctx;
  const n = ++ctx.counter;
  const roll = random();
  const newId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

  if (roll < 0.1) {
    await client.engine.create('material', newId('mat'), materialFields({ name: `Material ficticio ${n}`, packagePriceCents: 100 + Math.floor(random() * 900), recipeUnit: 'tallo' }));
    return bump(ctx, 'materialCreate');
  }
  if (roll < 0.22) {
    const material = pick(random, await live(client, 'material'));
    if (!material) return;
    const field = pick(random, ['packagePriceCents', 'recipeUnit', 'name'] as const) ?? 'packagePriceCents';
    const patch: Fields = field === 'packagePriceCents' ? { packagePriceCents: 100 + Math.floor(random() * 900) } : field === 'recipeUnit' ? { recipeUnit: pick(random, ['tallo', 'paquete', 'pieza']) ?? 'tallo' } : { name: `Material ficticio ${n}` };
    await client.engine.update('material', material.id, patch);
    return bump(ctx, 'materialUpdate');
  }
  if (roll < 0.3) {
    const phone = normalizePhone(pick(random, PHONES) ?? '');
    await client.engine.create('client', newId('cli'), clientFields(client, { name: `Cliente ficticio ${n}`, phone }));
    return bump(ctx, 'clientCreate');
  }
  if (roll < 0.35) {
    const clients = await live(client, 'client');
    const first = pick(random, clients);
    if (!first?.fields.phone) return;
    const other = pick(random, clients.filter((candidate) => candidate.id !== first.id && candidate.fields.phone === first.fields.phone));
    if (!other) return;
    await client.engine.acceptMerge(first.id, other.id);
    return bump(ctx, 'clientMerge');
  }
  if (roll < 0.45) {
    if (roll < 0.41) {
      await acceptedQuote(client, newId('quo'), 50000);
      return bump(ctx, 'quoteAccept');
    }
    const owner = pick(random, await live(client, 'client'));
    await client.engine.create('quote', newId('quo'), quoteFields(client, 50000 + Math.floor(random() * 100000), { clientId: owner?.id ?? null }));
    return bump(ctx, 'quoteCreate');
  }
  if (roll < 0.58) {
    const quote = pick(random, (await live(client, 'quote')).filter((candidate) => candidate.fields.status === 'borrador'));
    if (!quote) return;
    await client.engine.update('quote', quote.id, quotePriceFields(50000 + Math.floor(random() * 100000)));
    return bump(ctx, 'quoteUpdate');
  }
  if (roll < 0.66) {
    const orders = await live(client, 'order');
    const converted = new Set(orders.map((order) => order.fields.quoteId));
    for (const { op, current } of await client.store.listConflicts()) {
      if (op.entity === 'order' && op.kind === 'create' && current && op.entityId !== current.id) converted.add(op.fields.quoteId);
    }
    const quote = pick(random, (await live(client, 'quote')).filter((candidate) => candidate.fields.status === 'aceptada' && !converted.has(candidate.id)));
    if (!quote) return;
    await client.engine.createOrder(newId('ord'), orderFields(client, quote.id, quote.fields));
    return bump(ctx, 'orderCreate');
  }
  if (roll < 0.74) {
    const order = pick(random, await live(client, 'order'));
    if (!order) return;
    const from = order.fields.state as OrderState;
    const to = nextOrderState(from, 'recoleccion');
    if (!to || to === 'entregado') return;
    const history = JSON.parse(String(order.fields.stateHistory));
    const at = '2026-11-13T18:10:00Z';
    if (from === 'pendiente_anticipo') await client.engine.update('order', order.id, confirmOrderFields(client));
    else await client.engine.update('order', order.id, {
      state: to, stateHistory: JSON.stringify([...history, { from, to, at, by: client.link.uid }]),
    });
    return bump(ctx, 'orderUpdate');
  }
  if (roll < 0.84) {
    const order = pick(random, await live(client, 'order'));
    if (!order) return;
    const id = newId('pay');
    const reference = `ref-${n}-${id}`;
    await client.engine.appendPayment(id, paymentFields(client, order.id, 1000 + Math.floor(random() * 9000), { note: reference }));
    ctx.createdPayments.set(reference, { client, id });
    return bump(ctx, 'paymentAppend');
  }
  if (roll < 0.88) {
    const payments = await live(client, 'payment');
    const reversed = new Set(payments.map((payment) => payment.fields.reverses).filter(Boolean));
    const original = pick(random, payments.filter((payment) => !payment.fields.reverses && !reversed.has(payment.id)));
    if (!original) return;
    const id = newId('rev');
    const reference = `rev-${n}-${id}`;
    await client.engine.appendPayment(id, paymentFields(client, String(original.fields.orderId), -Number(original.fields.amountCents), {
      reverses: original.id, note: reference,
    }));
    ctx.createdPayments.set(reference, { client, id });
    return bump(ctx, 'paymentReverse');
  }
  if (roll < 0.95) {
    const entity = pick(random, ['material', 'client', 'quote', 'order'] as const) ?? 'material';
    const target = pick(random, await live(client, entity));
    if (!target) return;
    try {
      await client.engine.remove(entity, target.id);
    } catch (error) {
      // A client with quotes or orders on this phone is not erased (sync-perdidas, m5); the florist would see the refusal.
      if (entity === 'client' && error instanceof Error && error.message.includes('no se puede borrar')) return bump(ctx, 'deleteRefused');
      throw error;
    }
    return bump(ctx, 'delete');
  }
  // Rare: app data restored from an old phone backup, so the local folio counter goes back.
  await client.store.setMeta({ folioLocalHigh: '0', folioServerHigh: '0' });
  bump(ctx, 'folioCounterReset');
}

function canonical(fields: Fields): string {
  return JSON.stringify(Object.keys(fields).sort().map((key) => [key, fields[key]]));
}

export async function simulate(options: SimulationOptions): Promise<SimulationResult> {
  const random = mulberry32(options.seed);
  const ctx: Context = { random, counter: 0, createdPayments: new Map(), discarded: new Set(), stats: {} };
  const violations: string[] = [];
  // Two equivalent accounts (D-003); with three clients one account has two devices.
  const accounts = [`sim-a-${options.seed}-${crypto.randomUUID()}`, `sim-b-${options.seed}-${crypto.randomUUID()}`];
  const clients: TestClient[] = [];
  for (let index = 0; index < options.clients; index += 1) {
    const client = await newClient(accounts[index % accounts.length], random);
    if (options.echo) client.transport.echo = options.echo;
    clients.push(client);
  }

  // Queue competing price pairs from the same revisions before the first network turn.
  if (clients.length > 1) {
    for (const [index, client] of clients.entries()) {
      await client.engine.sync();
      const record = await client.store.getRecord('setting', SETTING_ID);
      const stored = JSON.parse(String(record?.fields.factors ?? SEED_SETTINGS.factors)) as WorkshopPrice[];
      const prices = record?.fields.pricingMode ? stored : initializePrices(stored);
      await client.engine.update('setting', SETTING_ID, {
        pricingMode: index % 2 === 0 ? 'independent' : 'percentage',
        factors: JSON.stringify(prices.map((price) => price.id === 'f80' ? { ...price, multiplier: (1.6 + index / 10).toFixed(2) } : price)),
      });
    }
  }

  for (let step = 0; step < options.steps; step += 1) {
    const client = pick(random, clients);
    if (!client) break;
    client.transport.faults = { beforeSend: options.faultRate, afterResponse: options.faultRate };
    // Infrequent syncs leave room for concurrent edits of the same records.
    if (random() < 0.2) {
      const report = await client.engine.sync();
      bump(ctx, `sync_${report.state}`);
      ctx.stats.conflicts = (ctx.stats.conflicts ?? 0) + report.conflicts;
      ctx.stats.gone = (ctx.stats.gone ?? 0) + report.gone;
      ctx.stats.failed = (ctx.stats.failed ?? 0) + report.failed;
      if (!['synced', 'offline'].includes(report.state)) violations.push(`paso ${step}: estado inesperado ${report.state}`);
    } else {
      await randomMutation(client, ctx);
    }
  }

  // Quiescence: no faults; the simulated user discards visible failures so held ops can continue.
  for (const client of clients) client.transport.faults = { beforeSend: 0, afterResponse: 0 };
  for (let round = 0; round < 10; round += 1) {
    let active = false;
    for (const client of clients) {
      for (const failed of await client.store.listFailed()) {
        ctx.discarded.add(failed.op.entityId);
        await client.engine.discardFailed(failed.op.opId);
        bump(ctx, `failed_${failed.reason}`);
      }
      const report = await client.engine.sync();
      if (report.state !== 'synced') violations.push(`cierre: estado ${report.state}`);
      if (report.pushed + report.pulled + report.conflicts + report.gone + report.failed > 0) active = true;
      ctx.stats.conflicts = (ctx.stats.conflicts ?? 0) + report.conflicts;
      ctx.stats.gone = (ctx.stats.gone ?? 0) + report.gone;
      ctx.stats.failed = (ctx.stats.failed ?? 0) + report.failed;
    }
    if (!active) break;
  }

  const { results: rows } = await env.DB.prepare('SELECT entity, id, deleted_at, fields FROM records').all<{
    entity: EntityName;
    id: string;
    deleted_at: string | null;
    fields: string;
  }>();
  const serverLive = new Map(rows.filter((row) => !row.deleted_at).map((row) => [recordKey(row.entity, row.id), canonical(JSON.parse(row.fields))]));

  // 1. No stuck operations and 2. every client converges to the server state.
  for (const [index, client] of clients.entries()) {
    ctx.stats.pricingConflicts = (ctx.stats.pricingConflicts ?? 0) + (await client.store.listConflicts())
      .filter(({ op }) => op.entity === 'setting' && op.fields.pricingMode !== undefined).length;
    const pending = (await client.store.listPending()).length;
    if (pending > 0) violations.push(`cliente ${index}: ${pending} operaciones atascadas`);
    const local = new Map(
      (await client.store.listRecords()).filter((record) => !record.deleted).map((record) => [recordKey(record.entity, record.id), canonical(record.fields)]),
    );
    const differences = [...new Set([...serverLive.keys(), ...local.keys()])].filter((key) => serverLive.get(key) !== local.get(key));
    if (differences.length > 0) violations.push(`cliente ${index} no converge en ${differences.length} registros, p. ej. ${differences.slice(0, 3).join(', ')}`);
  }

  // 3. Nothing deleted or merged away comes back.
  const { results: revived } = await env.DB.prepare(
    "SELECT r.entity, r.id FROM records r WHERE r.deleted_at IS NULL AND EXISTS (SELECT 1 FROM change_log l WHERE l.entity = r.entity AND l.entity_id = r.id AND l.kind IN ('delete', 'merge'))",
  ).all<{ entity: string; id: string }>();
  for (const row of revived) violations.push(`revivió ${row.entity}:${row.id}`);

  // 4. Payments: no duplicates and no silent losses.
  const { results: duplicated } = await env.DB.prepare(
    "SELECT json_extract(fields, '$.note') AS reference, COUNT(*) AS n FROM records WHERE entity = 'payment' AND deleted_at IS NULL GROUP BY reference HAVING n > 1",
  ).all<{ reference: string; n: number }>();
  for (const row of duplicated) violations.push(`pago duplicado ${row.reference} (${row.n} veces)`);
  for (const [reference, created] of ctx.createdPayments) {
    if (serverLive.has(recordKey('payment', created.id))) continue;
    const local = await created.client.store.getRecord('payment', created.id);
    if (local?.deleted || ctx.discarded.has(created.id)) continue; // rejected visibly: gone, conflict or a failure the user saw
    violations.push(`pago perdido ${reference}`);
  }

  // 5. Folios are unique among live orders.
  const { results: folios } = await env.DB.prepare(
    "SELECT json_extract(fields, '$.folio') AS folio, COUNT(*) AS n FROM records WHERE entity = 'order' AND deleted_at IS NULL GROUP BY folio HAVING n > 1",
  ).all<{ folio: string; n: number }>();
  for (const row of folios) violations.push(`folio repetido ${row.folio}`);

  return { seed: options.seed, violations, stats: ctx.stats };
}
