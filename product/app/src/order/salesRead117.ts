import type { OrdersProps117 } from './orderTypes117';
import { agreedOrder117, matchesAgreed117 } from '../../../shared/src/domain/booking117';
import { readOrders } from './repository';
import { orderRecordFromTombstone118, readOrderTombstones118 } from './tombstones118';
import { salesRows117, type Sale543 } from './sales117';

const READ_ERROR = 'sales-unavailable';

function affectsSales(entry: { op: { entity: string } }): boolean {
  return entry.op.entity === 'order' || entry.op.entity === 'payment';
}

function fail(): never {
  throw new Error(READ_ERROR);
}

export async function readSales117(input: {
  port: OrdersProps117['port'];
  ctx: OrdersProps117['ctx'];
  current: () => boolean;
}): Promise<Sale543[]> {
  const ok = (): boolean => input.current() && input.port.current(input.ctx);
  if (!ok()) fail();
  const [records, failed, conflicts] = await Promise.all([
    input.port.deps.store.listRecords(),
    input.port.deps.store.listFailed(),
    input.port.deps.store.listConflicts(),
  ]);
  if (!ok()) fail();
  const { orders, payments, unreadable } = readOrders(records);
  if (unreadable > 0) fail();
  if (failed.some(affectsSales) || conflicts.some(affectsSales)) fail();
  const liveIds = new Set(orders.map((order) => order.id));
  const tombstoneOrders = readOrderTombstones118(records)
    .filter((entry) => !liveIds.has(entry.id))
    .map((entry) => orderRecordFromTombstone118(entry));
  const salesOrders = [...orders, ...tombstoneOrders];
  const quotes = new Map<string, (typeof records)[number]['fields']>();
  for (const record of records) {
    if (record.entity === 'quote' && !record.deleted) quotes.set(record.id, record.fields);
  }
  const sizes = new Map<string, string>();
  for (const order of salesOrders) {
    const proposal = order.quoteId;
    if (!proposal) continue;
    const quote = quotes.get(proposal);
    if (!quote) continue;
    const agreed = agreedOrder117(quote, {
      workshop: input.ctx.data.workshop,
      proposal,
      session: input.ctx.data.sessionKey,
    });
    if (agreed === null || !matchesAgreed117(order.fields, agreed)) continue;
    const size = agreed.size.trim();
    if (size !== '') sizes.set(order.id, size);
  }
  return salesRows117(salesOrders, payments, sizes);
}
