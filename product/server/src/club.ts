// Club Florece web v1.17 (#566): what the Worker reads from D1 to check a redemption («canje») with the rules of
// `shared/src/domain/club-redemption117.ts`. Read only: `sync.ts` calls it when a gift order travels with its
// redemption, when a redemption is undone and when Pedidos cancels or deletes a gift order.
//
// The server counts with its own data, never the phone's: the group of merged client cards as `client_alias` stores it
// (the merges `accept_merge` writes), its orders (deleted ones included, so they answer «borrado»), its live payments and
// its live redemptions.

import { localDate } from '../../shared/src/domain/quote';
import { SETTING_ID } from '../../shared/src/domain/seed';
import type { ClubOrder, ClubRedemption } from '../../shared/src/domain/club-florece';
import { giftCalendar117, type GiftCalendar117, type HighDemandWindow } from '../../shared/src/domain/club-gift-day117';
import type { ClubGroup117, StoredClubPayment, StoredClubRedemption } from '../../shared/src/domain/club-redemption117';
import type { OrderState } from '../../shared/src/domain/order';
import { ORDER_STATES } from '../../shared/src/domain/order';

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
 * Every client card of the group that `clientId` belongs to: `accept_merge` stores each merge as a `client_alias` row
 * (the absorbed card → the kept one) and empties the absorbed card, so the group follows those rows both ways until
 * nothing new appears. An absorbed card still names the group, so its orders still count. One recursive query; UNION
 * stops on a cycle.
 */
export async function readClientGroup(db: D1Database, clientId: string): Promise<string[]> {
  const { results } = await db.prepare(
    `WITH RECURSIVE grp(id) AS (
       SELECT ?
       UNION
       SELECT CASE WHEN link.alias_id = grp.id THEN link.target_id ELSE link.alias_id END
       FROM client_alias AS link JOIN grp ON link.alias_id = grp.id OR link.target_id = grp.id
     )
     SELECT id FROM grp`,
  ).bind(clientId).all<{ id: string }>();
  return [...new Set([clientId, ...results.map((row) => row.id)])].sort();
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

export type ClubPaymentRow = StoredClubPayment & { reverses: string | null; replaces: string | null };

function toPayment(row: Row): ClubPaymentRow | null {
  const fields = parse(row.fields);
  if (!fields || !isText(fields.orderId) || !isInteger(fields.amountCents)) return null;
  // Same projection as the app's readPayments: a date-correction replacement must retire its original.
  return {
    id: row.id,
    orderId: fields.orderId,
    amountCents: fields.amountCents,
    reverses: typeof fields.reverses === 'string' ? fields.reverses : null,
    replaces: typeof fields.replaces === 'string' ? fields.replaces : null,
  };
}

/** A stored `redemption` record, with its revision for `baseRevision`; null when it does not read as one. */
export function toRedemption(row: Row): StoredClubRedemption | null {
  const fields = parse(row.fields);
  if (!fields) return null;
  const { clientId, cardNumber, attempt, giftOrderId, redeemedAt, redeemedBy, undoneAt, historical } = fields;
  if (!isText(clientId) || !isInteger(cardNumber) || !isInteger(attempt) || !isText(redeemedAt) || !isText(redeemedBy)) return null;
  if (typeof giftOrderId !== 'string') return null;
  if (undoneAt !== undefined && undoneAt !== null && !isText(undoneAt)) return null;
  if (historical !== undefined && typeof historical !== 'boolean') return null;
  const redemption: ClubRedemption = {
    id: row.id,
    clientId,
    cardNumber,
    attempt,
    giftOrderId,
    redeemedAt,
    redeemedBy,
    undoneAt: isText(undoneAt) ? undoneAt : null,
    ...(historical === true ? { historical: true } : {}),
  };
  return { ...redemption, revision: row.revision };
}

/**
 * The group of `clientId` as the server has it. Orders are read with their deleted copies; payments and redemptions
 * only while they live. Rows that do not read are left out, so a broken record never earns a stamp.
 */
export async function readClubGroup(db: D1Database, clientId: string): Promise<Omit<ClubGroup117, 'payments'> & { payments: ClubPaymentRow[] }> {
  const clientIds = await readClientGroup(db, clientId);
  const clients = JSON.stringify(clientIds);
  // CROSS JOIN keeps json_each outside, so SQLite looks each id up in the partial index of 0008 instead of walking
  // every record of the entity by its primary key (checked with EXPLAIN QUERY PLAN). The ids are unique.
  const [orders, redemptions] = await db.batch<Row>([
    db.prepare(
      `SELECT r.id, r.revision, r.deleted_at, r.fields FROM json_each(?) AS g CROSS JOIN records AS r
       WHERE r.entity = 'order' AND json_extract(r.fields, '$.clientId') = g.value`,
    ).bind(clients),
    db.prepare(
      `SELECT r.id, r.revision, r.deleted_at, r.fields FROM json_each(?) AS g CROSS JOIN records AS r
       WHERE r.entity = 'redemption' AND r.deleted_at IS NULL AND json_extract(r.fields, '$.clientId') = g.value`,
    ).bind(clients),
  ]);
  const orderList = (orders?.results ?? []).map(toOrder).filter((order): order is ClubOrder => order !== null);
  const orderIds = JSON.stringify(orderList.map((order) => order.id));
  const { results: paymentRows } = await db.prepare(
    `SELECT r.id, r.revision, r.deleted_at, r.fields FROM json_each(?) AS g CROSS JOIN records AS r
     WHERE r.entity = 'payment' AND r.deleted_at IS NULL AND json_extract(r.fields, '$.orderId') = g.value`,
  ).bind(orderIds).all<Row>();
  return {
    clientIds,
    orders: orderList,
    payments: paymentRows.map(toPayment).filter((payment): payment is ClubPaymentRow => payment !== null),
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
