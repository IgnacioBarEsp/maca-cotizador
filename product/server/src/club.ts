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

export const CLIENT_GROUP_CTE117 = `WITH RECURSIVE
       groups(id, primary_id, members) AS (
         SELECT r.id, json_extract(r.fields, '$.primaryId'), json_extract(r.fields, '$.memberIds')
         FROM records AS r
         WHERE r.entity = 'reserved' AND r.deleted_at IS NULL
           AND json_extract(r.fields, '$.kind') = 'client-profile-group'
           AND json_extract(r.fields, '$.active') = 1
           AND json_type(r.fields, '$.memberIds') = 'array'
           AND json_array_length(r.fields, '$.memberIds') BETWEEN 1 AND 64
           AND json_type(r.fields, '$.primaryId') = 'text'
           AND length(json_extract(r.fields, '$.primaryId')) BETWEEN 1 AND 64
           AND json_extract(r.fields, '$.primaryId') NOT GLOB '*[^A-Za-z0-9_-]*'
           AND json_extract(r.fields, '$.primaryId') <> r.id
       ),
       parts(id, primary_id, value, type) AS (
         SELECT g.id, g.primary_id, m.value, m.type
         FROM groups AS g CROSS JOIN json_each(g.members) AS m
       ),
       valid_groups(id, primary_id) AS (
         SELECT id, primary_id FROM parts
         GROUP BY id, primary_id
         HAVING COUNT(*) BETWEEN 1 AND 64
           AND COUNT(*) = COUNT(DISTINCT value)
           AND MAX(CASE WHEN type = 'text' AND value = primary_id THEN 1 ELSE 0 END) = 1
           AND MIN(CASE WHEN type = 'text' AND length(value) BETWEEN 1 AND 64
                        AND value NOT GLOB '*[^A-Za-z0-9_-]*' AND value <> id THEN 1 ELSE 0 END) = 1
       ),
       edges(a, b) AS (
         SELECT alias_id, target_id FROM client_alias
         UNION
         SELECT p.primary_id, p.value FROM parts AS p JOIN valid_groups AS g ON g.id = p.id
       ),
       grp(id) AS (
         SELECT ?
         UNION
         SELECT CASE WHEN link.a = grp.id THEN link.b ELSE link.a END
         FROM edges AS link JOIN grp ON link.a = grp.id OR link.b = grp.id
       )`;

/**
 * Every client card of the group that `clientId` belongs to: `client_alias` (the legacy #91 merges) plus the
 * additive/reversible v1.17 membership groups kept as reserved `client-profile-group` records. One recursive query;
 * UNION stops on a cycle. Reserved records are never sent by pull, so older readers keep reading p7 unchanged.
 */
export async function readClientGroup(db: D1Database, clientId: string): Promise<string[]> {
  const { results } = await db.prepare(
    `${CLIENT_GROUP_CTE117}
     SELECT id FROM grp`,
  ).bind(clientId).all<{ id: string }>();
  return [...new Set([clientId, ...results.map((row) => row.id)])].sort();
}

/** SQL reusable: true when any active reversible membership group contains one of the ids bound by the caller. */
export function activeClientProfileGroupSql117(idExpression: string): string {
  return `EXISTS (
    SELECT 1 FROM records AS r
    WHERE r.entity = 'reserved' AND r.deleted_at IS NULL
      AND json_extract(r.fields, '$.kind') = 'client-profile-group'
      AND json_extract(r.fields, '$.active') = 1
      AND EXISTS (
        SELECT 1 FROM json_each(json_extract(r.fields, '$.memberIds')) AS member
        WHERE member.value IN (${idExpression})
      )
  )`;
}

/** SQL reusable: true when any reversible history (active or split) names one of the ids. */
export function clientProfileGroupHistorySql117(idExpression: string): string {
  return `EXISTS (
    SELECT 1 FROM records AS r
    WHERE r.entity = 'reserved' AND r.deleted_at IS NULL
      AND json_extract(r.fields, '$.kind') = 'client-profile-group'
      AND EXISTS (
        SELECT 1 FROM json_each(json_extract(r.fields, '$.memberIds')) AS member
        WHERE member.value IN (${idExpression})
      )
  )`;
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
