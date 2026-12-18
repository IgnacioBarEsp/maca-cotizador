// Club Florece web v1.17 (#566): what the Worker reads from D1 to check a redemption («canje») with the rules of
// `shared/src/domain/club-redemption117.ts`. Read only: it writes nothing and no route calls it yet. Wiring it into
// `sync.ts` (the `redemption` entity, the attached write and its rejections) is a hot file: the patch is in
// `openspec/changes/connect-workshop-club-web-v117/hot-patch.md`.
//
// The server counts with its own data, never the phone's: the group of merged client cards as `mergedInto` stores it,
// its orders (deleted ones included, so they answer «borrado»), its live payments and its live redemptions.

import { localDate } from '../../shared/src/domain/quote';
import { SETTING_ID } from '../../shared/src/domain/seed';
import type { ClubOrder, ClubRedemption } from '../../shared/src/domain/club-florece';
import { giftCalendar117, type GiftCalendar117, type HighDemandWindow } from '../../shared/src/domain/club-gift-day117';
import type { ClubGroup117, StoredClubPayment, StoredClubRedemption } from '../../shared/src/domain/club-redemption117';
import type { OrderState } from '../../shared/src/domain/order';
import { ORDER_STATES } from '../../shared/src/domain/order';

/** A group of merged cards is small; past this many rounds the chain is broken data and the read stops. */
const MAX_MERGE_ROUNDS = 8;

interface Row {
  id: string;
  revision: number;
  deleted_at: string | null;
  fields: string;
}

function parse(fields: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(fields);
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const isInteger = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

/**
 * Every client card of the group that `clientId` belongs to: the cards it was merged into and the cards merged into
 * them, followed both ways until nothing new appears. A deleted card still names the group, so its orders still count.
 */
export async function readClientGroup(db: D1Database, clientId: string): Promise<string[]> {
  const group = new Set([clientId]);
  for (let round = 0; round < MAX_MERGE_ROUNDS; round += 1) {
    const ids = JSON.stringify([...group]);
    const { results } = await db.prepare(
      `SELECT id, revision, deleted_at, fields FROM records
       WHERE entity = 'client'
         AND (id IN (SELECT value FROM json_each(?)) OR json_extract(fields, '$.mergedInto') IN (SELECT value FROM json_each(?)))`,
    ).bind(ids, ids).all<Row>();
    const before = group.size;
    for (const row of results) {
      group.add(row.id);
      const into = parse(row.fields)?.mergedInto;
      if (isText(into)) group.add(into);
    }
    if (group.size === before) break;
  }
  return [...group].sort();
}

function toOrder(row: Row): ClubOrder | null {
  const fields = parse(row.fields);
  if (!fields) return null;
  const state = fields.state;
  if (typeof state !== 'string' || !(ORDER_STATES as readonly string[]).includes(state)) return null;
  if (!isInteger(fields.itemsCents) || !isInteger(fields.totalCents) || !isText(fields.createdAt)) return null;
  return {
    id: row.id,
    clientId: isText(fields.clientId) ? fields.clientId : null,
    state: state as OrderState,
    itemsCents: fields.itemsCents,
    totalCents: fields.totalCents,
    createdAt: fields.createdAt,
    ...(row.deleted_at ? { deleted: true } : {}),
  };
}

function toPayment(row: Row): StoredClubPayment | null {
  const fields = parse(row.fields);
  if (!fields || !isText(fields.orderId) || !isInteger(fields.amountCents)) return null;
  return { id: row.id, orderId: fields.orderId, amountCents: fields.amountCents };
}

/** A stored `redemption` record, with its revision for `baseRevision`; null when it does not read as one. */
export function toRedemption(row: Row): StoredClubRedemption | null {
  const fields = parse(row.fields);
  if (!fields) return null;
  const { clientId, cardNumber, attempt, giftOrderId, redeemedAt, redeemedBy, undoneAt } = fields;
  if (!isText(clientId) || !isInteger(cardNumber) || !isInteger(attempt) || !isText(redeemedAt) || !isText(redeemedBy)) return null;
  if (typeof giftOrderId !== 'string') return null;
  if (undoneAt !== undefined && undoneAt !== null && !isText(undoneAt)) return null;
  const redemption: ClubRedemption = {
    id: row.id,
    clientId,
    cardNumber,
    attempt,
    giftOrderId,
    redeemedAt,
    redeemedBy,
    undoneAt: isText(undoneAt) ? undoneAt : null,
  };
  return { ...redemption, revision: row.revision };
}

/**
 * The group of `clientId` as the server has it. Orders are read with their deleted copies; payments and redemptions
 * only while they live. Rows that do not read are left out, so a broken record never earns a stamp.
 */
export async function readClubGroup(db: D1Database, clientId: string): Promise<ClubGroup117> {
  const clientIds = await readClientGroup(db, clientId);
  const clients = JSON.stringify(clientIds);
  const [orders, redemptions] = await db.batch<Row>([
    db.prepare(
      `SELECT id, revision, deleted_at, fields FROM records
       WHERE entity = 'order' AND json_extract(fields, '$.clientId') IN (SELECT value FROM json_each(?))`,
    ).bind(clients),
    db.prepare(
      `SELECT id, revision, deleted_at, fields FROM records
       WHERE entity = 'redemption' AND deleted_at IS NULL AND json_extract(fields, '$.clientId') IN (SELECT value FROM json_each(?))`,
    ).bind(clients),
  ]);
  const orderList = (orders?.results ?? []).map(toOrder).filter((order): order is ClubOrder => order !== null);
  const orderIds = JSON.stringify(orderList.map((order) => order.id));
  const { results: paymentRows } = await db.prepare(
    `SELECT id, revision, deleted_at, fields FROM records
     WHERE entity = 'payment' AND deleted_at IS NULL AND json_extract(fields, '$.orderId') IN (SELECT value FROM json_each(?))`,
  ).bind(orderIds).all<Row>();
  return {
    clientIds,
    orders: orderList,
    payments: paymentRows.map(toPayment).filter((payment): payment is StoredClubPayment => payment !== null),
    redemptions: (redemptions?.results ?? []).map(toRedemption).filter((r): r is StoredClubRedemption => r !== null),
  };
}

/** The shop's calendar for the pickup day, from the stored setting; `today` is the server's, in the shop's zone. */
export async function readGiftCalendar(db: D1Database, now: number, highSeasons?: readonly HighDemandWindow[]): Promise<{ today: string; calendar: GiftCalendar117 }> {
  const today = localDate(new Date(now));
  const row = await db.prepare("SELECT fields FROM records WHERE entity = 'setting' AND id = ? AND deleted_at IS NULL")
    .bind(SETTING_ID).first<{ fields: string }>();
  const setting = (row && parse(row.fields)) ?? {};
  return { today, calendar: highSeasons ? giftCalendar117(setting, today, highSeasons) : giftCalendar117(setting, today) };
}
