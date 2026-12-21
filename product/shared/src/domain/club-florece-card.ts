// Club Florece MACA (#199, P-28 «A3 con cambios»): the view model of the card on the client's profile.
// It lives in shared so the Worker's tests can import it without the app's Expo tsconfig (#586 CI).
// The flowers come from `club-florece.ts`; this module turns them into what the screen says and writes the
// redemptions. Since #566 a redemption lives in the synced `redemption` entity and is written only with its $0 gift
// order, in one operation the Worker checks; the phone's legacy meta (#199) is uploaded once the same way.
import {
  CLUB_FLORECE_CARD_SIZE, clubCard, flowerVerdict, giftOrderIdFor, isGiftOrderId, planRedemption,
  planUndoRedemption, type ClubOrder, type ClubRedemption, type ClubWindow, type GiftState,
} from './club-florece';
import { CLUB_FLORECE_WINDOW } from './club-redemption117';
import { localDate } from './quote';
import type { SyncEngine } from '../protocol/engine';
import type { LocalRecord, RecordStore } from '../protocol/store';
import type { Fields, Operation } from '../protocol/types';

declare module './club-florece' {
  interface ClubPayment {
    /** Payment id when known; `orderBalance` skips the original of a `replaces` pair. */
    id?: string;
    reverses?: string | null;
    replaces?: string | null;
  }
}

/** Legacy device meta with the redemptions made before the sync entity existed (#566, task 3.3.1). */
export const CLUB_META = 'clubFloreceRedemptions';
/** One-time notice after a legacy redemption the server refused could not be uploaded (#566 M2). */
export const CLUB_META_NOTICE = 'clubFloreceMetaNotice';
export const CLUB_META_NOTICE_TEXT = 'Un canje anterior de esta tarjeta no se pudo pasar. Revisa los sellos.';
const CLUB_META_NOTICE_SEEN = 'clubFloreceMetaNoticeSeen';
const CLUB_GROUP_META = 'clubFloreceGroup:';

/**
 * The club dates of #199: purchases count from March and the club closes on 31 December 2026. Ajustes will keep them
 * (issue #199, «Club Florece» en Ajustes); until then they are fixed here.
 */
export const CLUB_WINDOW: ClubWindow = CLUB_FLORECE_WINDOW;

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** «31 de diciembre», without the year: the club lives in the current year (P-28, Minor 1). */
export function clubDate(date: string): string {
  const [, month, day] = date.split('-').map(Number);
  return `${day} de ${MONTHS[(month ?? 1) - 1]}`;
}

export interface ClubOrderInput {
  id: string;
  clientId: string | null;
  state: ClubOrder['state'];
  itemsCents: number;
  totalCents: number;
  createdAt: string;
  createdBy?: string;
  fields?: Record<string, unknown>;
}

export interface ClubPaymentInput {
  id?: string;
  orderId: string;
  amountCents: number;
  reverses?: string | null;
  replaces?: string | null;
}

function isRedemption(value: unknown): value is ClubRedemption {
  const r = value as ClubRedemption;
  return typeof r === 'object' && r !== null && typeof r.id === 'string' && typeof r.clientId === 'string'
    && Number.isSafeInteger(r.cardNumber) && r.cardNumber >= 1 && Number.isSafeInteger(r.attempt) && r.attempt >= 1
    && typeof r.giftOrderId === 'string' && typeof r.redeemedAt === 'string' && typeof r.redeemedBy === 'string'
    && (r.undoneAt === null || typeof r.undoneAt === 'string')
    && (r.historical === undefined || typeof r.historical === 'boolean');
}

/** The redemptions kept in meta; anything unreadable is dropped instead of breaking the profile. */
export function readClubRedemptions(raw: string | null | undefined): ClubRedemption[] {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter(isRedemption) : [];
  } catch {
    return [];
  }
}

/** The `redemption` entity records as the domain reads them; anything unreadable is ignored. */
export function readEntityRedemptions(records: readonly LocalRecord[]): ClubRedemption[] {
  const found: ClubRedemption[] = [];
  for (const record of records) {
    if (record.entity !== 'redemption' || record.deleted) continue;
    const [redemption] = readClubRedemptions(JSON.stringify([{ id: record.id, ...record.fields }]));
    if (redemption) found.push(redemption);
  }
  return found;
}

export interface ClubEngineDeps {
  store: RecordStore;
  engine: SyncEngine;
  author: string;
}

/** The pickup time «Elige la entrega» proposes (v1.17); the phone's card writes the same one (#566 m4). */
export const GIFT_PICKUP_TIME = '12:00';

export interface GiftPickup {
  date: string;
  time?: string;
  card?: string;
}

/** The fields of the $0 gift order written with its redemption (#566, design rule 3). */
export function giftOrderFields117(input: {
  clientId: string;
  now: string;
  by: string;
  pickup: GiftPickup;
}): Fields {
  const card = input.pickup.card?.trim();
  return {
    createdBy: input.by,
    createdAt: input.now,
    gift: true,
    clientId: input.clientId,
    description: 'Arreglo sorpresa · Club Florece',
    lines: JSON.stringify([{ type: 'ajuste', label: 'Arreglo sorpresa · Club Florece', amountCents: 0, applyFactor: false }]),
    itemsCents: 0,
    shippingCents: 0,
    totalCents: 0,
    modality: 'recoleccion',
    deliveryDate: input.pickup.date,
    ...(input.pickup.time ? { deliveryTime: input.pickup.time } : {}),
    ...(card ? { cardMessage: card } : {}),
    origin: 'propio',
    state: 'confirmado',
    stateHistory: '[]',
  };
}

export function redemptionFields117(redemption: ClubRedemption, createdBy: string, createdAt: string): Fields {
  return {
    createdBy,
    createdAt,
    clientId: redemption.clientId,
    cardNumber: redemption.cardNumber,
    attempt: redemption.attempt,
    giftOrderId: redemption.giftOrderId,
    redeemedAt: redemption.redeemedAt,
    redeemedBy: redemption.redeemedBy,
    undoneAt: redemption.undoneAt,
    ...(redemption.historical === true ? { historical: true } : {}),
  };
}

/** #566 M2: the gift of a legacy redemption, already delivered in hand when it was uploaded as historical. */
export function historicalGiftOrderFields117(input: {
  clientId: string;
  redeemedAt: string;
  now: string;
  by: string;
  pickup?: GiftPickup;
}): Fields {
  const today = localDate(new Date(input.now));
  const pickup = input.pickup;
  const day = pickup?.date && /^\d{4}-\d{2}-\d{2}$/.test(pickup.date) && pickup.date <= today
    ? pickup.date
    : localDate(new Date(input.redeemedAt));
  const time = pickup?.time && /^([01]\d|2[0-3]):[0-5]\d$/.test(pickup.time) ? pickup.time : undefined;
  const card = pickup?.card?.trim().slice(0, 280);
  const event = {
    deliveredAt: input.redeemedAt,
    deliveryCapturedAt: input.redeemedAt,
    deliveryCapturedBy: input.by,
    receiverName: null,
    receiverRelation: null,
  };
  return {
    createdBy: input.by,
    createdAt: input.now,
    gift: true,
    clientId: input.clientId,
    description: 'Arreglo sorpresa · Club Florece',
    lines: JSON.stringify([{ type: 'ajuste', label: 'Arreglo sorpresa · Club Florece', amountCents: 0, applyFactor: false }]),
    itemsCents: 0,
    shippingCents: 0,
    totalCents: 0,
    modality: 'recoleccion',
    deliveryDate: day,
    ...(time ? { deliveryTime: time } : {}),
    ...(card ? { cardMessage: card } : {}),
    origin: 'propio',
    state: 'entregado',
    stateHistory: '[]',
    deliveredAt: input.redeemedAt,
    deliveryCapturedAt: input.redeemedAt,
    deliveryCapturedBy: input.by,
    deliveryHistory: JSON.stringify([event]),
  };
}

/** The cancellation patch of the gift order for an undo; null when it was already delivered. */
export function giftCancelFields117(before: Fields, author: string, now: string): Fields | null {
  const state = String(before.state ?? '');
  if (state === 'entregado') return null;
  if (state === 'cancelado') return { state: 'cancelado' };
  const history = JSON.parse(String(before.stateHistory ?? '[]')) as unknown[];
  return {
    state: 'cancelado',
    stateHistory: JSON.stringify([...history, { from: state, to: 'cancelado', at: now, by: author }]),
    cancelledAt: now,
    cancelOutcome: 'ninguno',
  };
}

interface StoredMeta extends ClubRedemption {
  pickup117?: GiftPickup;
}

function readLegacyPickup(value: unknown): GiftPickup | undefined {
  const pickup = value as GiftPickup;
  if (typeof pickup !== 'object' || pickup === null || typeof pickup.date !== 'string') return undefined;
  if (typeof pickup.time !== 'string' || typeof pickup.card !== 'string') return undefined;
  return pickup;
}

/** Durable server-confirmed redemptions: a live record with seq > 0, including a canonical id adopted by ACK. */
function confirmedRedemptions(records: readonly LocalRecord[]): ClubRedemption[] {
  const confirmed: ClubRedemption[] = [];
  for (const record of records) {
    if (record.entity !== 'redemption' || record.deleted || record.seq <= 0) continue;
    const [redemption] = readClubRedemptions(JSON.stringify([{ id: record.id, ...record.fields }]));
    if (redemption) confirmed.push(redemption);
  }
  return confirmed;
}

/** A legacy redemption is confirmed by its id or by the canonical record the Worker adopted (merged holder). */
function legacyConfirmed(
  redemption: StoredMeta,
  confirmed: readonly ClubRedemption[],
  group: ReadonlySet<string>,
): boolean {
  return confirmed.some((record) => {
    if (!group.has(record.clientId)) return false;
    return record.id === redemption.id
      || (record.historical === true
        && record.cardNumber === redemption.cardNumber
        && record.attempt === 1
        && record.undoneAt === null
        && record.redeemedAt === redemption.redeemedAt);
  });
}

function opTouchesLegacy(op: Operation, redemption: StoredMeta): boolean {
  if (op.redemption?.id === redemption.id) return true;
  if (op.entity === 'redemption' && op.entityId === redemption.id) return true;
  if (op.entity !== 'order' || op.kind !== 'create') return false;
  if (op.entityId === redemption.giftOrderId) return true;
  try {
    return op.entityId === giftOrderIdFor(redemption.id, 1);
  } catch {
    return false;
  }
}

function readSeenNoticeIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((id) => typeof id === 'string') ? parsed as string[] : [];
  } catch {
    return [];
  }
}

/**
 * Uploads once the redemptions kept in the phone's legacy meta (#199) as HISTORICAL redemptions (#566 M2): each old
 * redemption is from before the entity existed and almost always was already delivered in hand, so it goes up with
 * its $0 gift already delivered (`deliveredAt = redeemedAt`) instead of creating a ghost «Por recoger». An undone one
 * spent nothing and is not sent. A card the server already knows, including one adopted under the group's canonical
 * id by ACK, is never sent again. A refusal or local failure keeps the whole source so neither the failed redemption
 * nor the other pending ones are lost; the card gets a one-time notice per refused op. The meta is cleared only after
 * the server confirmed every active one and nobody changed the source meanwhile.
 */
export async function uploadClubMeta(deps: ClubEngineDeps, live: () => boolean = () => true, now: () => Date = () => new Date()): Promise<ClubRedemption[]> {
  const raw = await deps.store.getMeta(CLUB_META);
  const legacy = readClubRedemptions(raw) as StoredMeta[];
  if (legacy.length === 0) return [];
  const active = legacy.filter((redemption) => redemption.undoneAt === null).sort((a, b) => a.cardNumber - b.cardNumber);
  const [records, pending, failed] = await Promise.all([
    deps.store.listRecords(), deps.store.listPending(), deps.store.listFailed(),
  ]);
  const groups = new Map<string, ReadonlySet<string>>();
  for (const clientId of new Set(legacy.map((entry) => entry.clientId))) {
    const ids = await resolveClubClientIds(deps, clientId, live);
    groups.set(clientId, new Set([clientId, ...ids]));
  }
  const groupOf = (entry: StoredMeta): ReadonlySet<string> =>
    groups.get(entry.clientId) ?? new Set([entry.clientId]);
  let confirmed = confirmedRedemptions(records);
  const pendingOps = pending.map(({ op }) => op);
  const failedOps = failed.filter(({ op }) => active.some((redemption) => opTouchesLegacy(op, redemption)));
  const failedOpIds = failedOps.map(({ op }) => op.opId).sort();
  if (failedOpIds.length > 0) {
    const seen = readSeenNoticeIds(await deps.store.getMeta(CLUB_META_NOTICE_SEEN));
    if (failedOpIds.some((opId) => !seen.includes(opId))) {
      if (live()) await deps.store.setMeta({
        [CLUB_META_NOTICE]: '1',
        [CLUB_META_NOTICE_SEEN]: JSON.stringify([...new Set([...seen, ...failedOpIds])].sort()),
      });
    }
  }
  const at = now();
  for (const redemption of active) {
    if (!live()) return legacy.filter((entry) => !legacyConfirmed(entry, confirmed, groupOf(entry)));
    if (legacyConfirmed(redemption, confirmed, groupOf(redemption))) continue;
    if (pendingOps.some((op) => opTouchesLegacy(op, redemption))) continue;
    if (failedOps.some(({ op }) => opTouchesLegacy(op, redemption))) continue;
    let giftOrderId: string;
    try {
      giftOrderId = giftOrderIdFor(redemption.id, 1);
    } catch {
      continue;
    }
    if (await deps.store.getRecord('redemption', redemption.id) || await deps.store.getRecord('order', giftOrderId)) continue;
    const iso = at.toISOString();
    const upload: ClubRedemption = { ...redemption, attempt: 1, giftOrderId, redeemedBy: deps.author, undoneAt: null, historical: true };
    const pickup = readLegacyPickup(redemption.pickup117);
    const gift = historicalGiftOrderFields117({
      clientId: redemption.clientId, redeemedAt: redemption.redeemedAt, now: iso, by: deps.author,
      ...(pickup ? { pickup } : {}),
    });
    try {
      await deps.engine.createRedemptionGift(giftOrderId, gift, { id: redemption.id, kind: 'create', fields: redemptionFields117(upload, deps.author, iso) });
    } catch {
      // Keep this legacy entry and continue with the rest; the next load retries it if nothing was saved.
      continue;
    }
  }
  const after = await deps.store.listRecords();
  confirmed = confirmedRedemptions(after);
  if (active.every((redemption) => legacyConfirmed(redemption, confirmed, groupOf(redemption)))
    && await deps.store.getMeta(CLUB_META) === raw) {
    if (live()) await deps.store.setMeta({ [CLUB_META]: null, [CLUB_META_NOTICE_SEEN]: null });
    return [];
  }
  return legacy.filter((redemption) => !legacyConfirmed(redemption, confirmed, groupOf(redemption)));
}

/** The one-time notice left when a legacy redemption could not be uploaded; it is consumed on first read. */
export async function takeClubNotice(store: Pick<RecordStore, 'getMeta' | 'setMeta'>): Promise<string | null> {
  if (await store.getMeta(CLUB_META_NOTICE) !== '1') return null;
  await store.setMeta({ [CLUB_META_NOTICE]: null });
  return CLUB_META_NOTICE_TEXT;
}

/**
 * #566 M1(b): the group of merged client cards. Synced records carry no alias today (accept_merge empties and
 * deletes the absorbed card; `mergedInto` is server-only), so a client record with `mergedInto` is read first and,
 * when there is none, the server's Club read gives the ids; the last known group stays cached for offline use.
 */
export async function resolveClubClientIds(
  deps: Pick<ClubEngineDeps, 'store' | 'engine'>,
  clientId: string,
  live: () => boolean = () => true,
): Promise<string[]> {
  const records = await deps.store.listRecords();
  const links = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    links.set(a, (links.get(a) ?? new Set()).add(b));
    links.set(b, (links.get(b) ?? new Set()).add(a));
  };
  for (const record of records) {
    if (record.entity !== 'client') continue;
    const merged = record.fields.mergedInto;
    if (typeof merged === 'string' && merged !== record.id) link(record.id, merged);
  }
  const group = new Set<string>([clientId]);
  const queue = [clientId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const next of links.get(current) ?? []) {
      if (group.has(next)) continue;
      group.add(next);
      queue.push(next);
    }
  }
  if (group.size > 1) return [...group].sort();
  const fromServer = await deps.engine.clubClientIds?.(clientId) ?? null;
  if (fromServer && fromServer.length > 0) {
    const ids = [...new Set([clientId, ...fromServer])].sort();
    if (live()) await deps.store.setMeta({ [`${CLUB_GROUP_META}${clientId}`]: JSON.stringify(ids) });
    return ids;
  }
  const cached = await deps.store.getMeta(`${CLUB_GROUP_META}${clientId}`);
  if (cached) {
    try {
      const parsed: unknown = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string') && parsed.includes(clientId)) {
        return [...new Set([clientId, ...parsed as string[]])].sort();
      }
    } catch {
      // Ignore unreadable cache and keep this client alone.
    }
  }
  return [clientId];
}

/**
 * The entity redemptions, uploading the legacy meta first. An active legacy redemption the server has not confirmed
 * still counts on this phone until a refusal erases it with the one-time notice.
 */
export async function loadClubRedemptions(deps: ClubEngineDeps, live: () => boolean = () => true): Promise<ClubRedemption[]> {
  const legacy = await uploadClubMeta(deps, live);
  if (!live()) return [];
  const entity = readEntityRedemptions(await deps.store.listRecords());
  const known = new Set(entity.map((redemption) => redemption.id));
  return [...entity, ...legacy.filter((redemption) => redemption.undoneAt === null && !known.has(redemption.id))];
}

/**
 * A gift order names its redemption (`cf-<holder>-<card>-r<attempt>`), so a gift that arrives from another phone is
 * already a redemption here; a cancelled gift is an undone one.
 */
export function redemptionsFromGiftOrders(orders: readonly ClubOrderInput[]): ClubRedemption[] {
  const found: ClubRedemption[] = [];
  for (const order of orders) {
    const match = isGiftOrderId(order.id) ? /^(cf-(.+)-(\d+))-r(\d+)$/.exec(order.id) : null;
    if (!match) continue;
    const cancelled = order.state === 'cancelado';
    const cancelledAt = typeof order.fields?.cancelledAt === 'string' ? order.fields.cancelledAt : order.createdAt;
    found.push({
      id: match[1]!, clientId: match[2]!, cardNumber: Number(match[3]), attempt: Number(match[4]), giftOrderId: order.id,
      redeemedAt: order.createdAt, redeemedBy: order.createdBy ?? '', undoneAt: cancelled ? cancelledAt : null,
    });
  }
  return found;
}

function clubOrders(orders: readonly ClubOrderInput[]): ClubOrder[] {
  return orders.map(({ id, clientId, state, itemsCents, totalCents, createdAt }) => ({ id, clientId, state, itemsCents, totalCents, createdAt }));
}

export type Ring = 'vacio' | 'flor' | 'dorado';

export interface ClubView {
  /** The card in hand. */
  cardNumber: number;
  title: string;
  count: string;
  countRest: string;
  rings: Ring[];
  rule: string;
  /** The 8 of 8 moment: gold, the redemption and the notice that it stays on this phone. */
  full: boolean;
  canRedeem: boolean;
  notice: string | null;
  /** The latest redemption, only while «Deshacer» applies: latest card, gift state known and not delivered. */
  undo: { id: string; line: string; label: string } | null;
  owed: number;
  label: string;
}

export interface ClubInput {
  clientIds: readonly string[];
  orders: readonly ClubOrderInput[];
  payments: readonly ClubPaymentInput[];
  /** This phone's redemptions (meta). Gift orders add theirs. */
  stored: readonly ClubRedemption[];
  window?: ClubWindow;
  today: string;
  /** Whether nothing waits to be sent: only then a missing gift order means there is none. */
  synced: boolean;
  /** One-time notice after a legacy redemption could not be uploaded (#566 M2). */
  notice?: string | null;
}

/**
 * Entity redemptions are authoritative for their id: a gift order cancelled while the workshop kept the redemption
 * (m-a, an earlier card with a newer one active) never undoes the stamp count here. Gift orders only add cards that
 * have no entity record.
 */
export function combineRedemptions(stored: readonly ClubRedemption[], orders: readonly ClubOrderInput[]): ClubRedemption[] {
  const known = new Set(stored.map((redemption) => redemption.id));
  return [...stored, ...redemptionsFromGiftOrders(orders).filter((redemption) => !known.has(redemption.id))];
}

function allRedemptions(input: ClubInput): ClubRedemption[] {
  return combineRedemptions(input.stored, input.orders);
}

function giftState(giftOrderId: string, orders: readonly ClubOrderInput[], synced: boolean): GiftState {
  const gift = orders.find((order) => order.id === giftOrderId);
  if (gift) return gift.state;
  return synced ? 'sin_pedido' : null;
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function clubView(input: ClubInput): ClubView {
  const window = input.window ?? CLUB_WINDOW;
  const orders = clubOrders(input.orders);
  const redemptions = allRedemptions(input);
  const card = clubCard({ clientIds: input.clientIds, orders, payments: input.payments, redemptions, window, today: input.today });
  const open = window.endDate === null || input.today <= window.endDate;
  const full = card.flowersOnCard >= CLUB_FLORECE_CARD_SIZE;
  const title = card.cardNumber > 1 || full ? `Club Florece · tarjeta ${card.cardNumber}` : 'Club Florece';
  const count = `${card.flowersOnCard} de ${CLUB_FLORECE_CARD_SIZE}`;
  const until = window.endDate ? `hasta el ${clubDate(window.endDate)}` : '';
  const countRest = full ? " d'tallitos · jardín completo"
    : card.owed > 0 ? ` d'tallitos · debe ${card.owed} ${plural(card.owed, "d'tallito", "d'tallitos")}`
      : open ? ` d'tallitos${until ? ' · ' + until : ''}` : " d'tallitos · el Club ya cerró";
  const missing = CLUB_FLORECE_CARD_SIZE - card.flowersOnCard + card.owed;
  const rule = full
    ? (window.endDate ? `Vigente al ${clubDate(window.endDate)}` : 'Jardín completo')
    : card.owed > 0
      ? `El próximo pedido que llegue pagado y con el mínimo del Club repone esa flor · faltan ${missing} para otro d'tallito sorpresa`
      : `Cuenta el pedido que ya llegó, pagado y con el mínimo del Club · ${plural(missing, 'falta', 'faltan')} ${missing} para su d'tallito sorpresa`;
  const rings: Ring[] = Array.from({ length: CLUB_FLORECE_CARD_SIZE }, (_, index) =>
    index < card.flowersOnCard ? (full ? 'dorado' : 'flor') : 'vacio');
  let undo: ClubView['undo'] = null;
  const active = lastActive(input.clientIds, redemptions);
  if (active) {
    const plan = planUndoRedemption({
      clientIds: input.clientIds, redemptions, id: active.id, now: input.today, orders,
      giftState: giftState(active.giftOrderId, input.orders, input.synced),
    });
    if (plan.ok) undo = { id: active.id, line: `Tarjeta ${active.cardNumber} canjeada`, label: `Deshacer canje de la tarjeta ${active.cardNumber}` };
  }
  const label = `Club Florece, tarjeta ${card.cardNumber}, ${count} d'tallitos`
    + (full ? ', jardín completo' : '') + (card.owed > 0 ? `, debe ${card.owed}` : '');
  return {
    cardNumber: card.cardNumber, title, count, countRest, rings, rule, full, canRedeem: card.canRedeem,
    // The redemption lives in the workshop's synced entity (#566): nothing stays only on this phone.
    notice: input.notice ?? null,
    undo, owed: card.owed, label,
  };
}

function lastActive(clientIds: readonly string[], redemptions: readonly ClubRedemption[]): ClubRedemption | null {
  // The highest active card of the group; `planUndoRedemption` decides whether it may be undone.
  const own = new Set(clientIds);
  const mine = redemptions.filter((r) => own.has(r.clientId) && r.undoneAt === null);
  return mine.sort((a, b) => b.cardNumber - a.cardNumber || b.attempt - a.attempt)[0] ?? null;
}

/**
 * Why one order of the profile counts or not, as the history row says it (no manual «No cuenta»).
 * The profile never shows amounts or order states (Clientes privacy rule, C-04): no «$», no «entregado»
 * or «cancelado»; the card's rule follows the same limit.
 */
export function clubMotive(order: ClubOrderInput, payments: readonly ClubPaymentInput[], window: ClubWindow = CLUB_WINDOW): string | null {
  const verdict = flowerVerdict(clubOrders([order])[0]!, payments, window);
  switch (verdict) {
    case 'cuenta': return "sumó 1 d'tallito";
    case 'no_entregado': return 'aún no se entrega';
    case 'bajo_minimo': return 'pedido sin el mínimo del Club';
    case 'falta_pago': return 'falta terminar de pagar';
    case 'fuera_de_fechas': return 'fuera de las fechas del Club';
    case 'cancelado': return "se canceló · no suma d'tallito";
    case 'regalo': return "d'tallito sorpresa · no suma d'tallito";
    case 'borrado': return null;
  }
}

export type ClubWrite = { ok: true; stored: ClubRedemption[]; opId: string } | { ok: false; reason: string };

/** Redeems the card the florist saw, writing its redemption and $0 gift order in one write (#566). */
export async function redeemClubCard(
  deps: ClubEngineDeps,
  input: Omit<ClubInput, 'stored'> & { cardNumber: number; now: string; by: string; pickup: GiftPickup },
): Promise<ClubWrite> {
  const stored = await loadClubRedemptions(deps);
  const window = input.window ?? CLUB_WINDOW;
  const plan = planRedemption({
    clientIds: input.clientIds, orders: clubOrders(input.orders), payments: input.payments, window, today: input.today,
    redemptions: combineRedemptions(stored, input.orders), cardNumber: input.cardNumber, now: input.now, by: input.by,
  });
  if (!plan.ok) return { ok: false, reason: plan.reason };
  const redemption = plan.redemption;
  let baseRevision: number | undefined;
  if (plan.kind === 'rehacer') {
    const record = await deps.store.getRecord('redemption', redemption.id);
    if (!record || record.deleted) return { ok: false, reason: 'no_existe' };
    baseRevision = record.revision;
  }
  const fields = redemptionFields117(redemption, input.by, input.now);
  const gift = giftOrderFields117({ clientId: redemption.clientId, now: input.now, by: input.by, pickup: input.pickup });
  let opId: string;
  try {
    const operation = await deps.engine.createRedemptionGift(redemption.giftOrderId, gift, {
      id: redemption.id,
      kind: plan.kind === 'crear' ? 'create' : 'update',
      ...(baseRevision === undefined ? {} : { baseRevision }),
      fields,
    });
    opId = operation.opId;
  } catch {
    return { ok: false, reason: 'no_guardado' };
  }
  return { ok: true, stored: [...stored.filter((r) => r.id !== redemption.id), redemption], opId };
}

export async function undoClubRedemption(
  deps: ClubEngineDeps,
  input: Omit<ClubInput, 'stored'> & { id: string; now: string },
): Promise<ClubWrite> {
  const stored = await loadClubRedemptions(deps);
  const redemptions = combineRedemptions(stored, input.orders);
  const current = redemptions.find((r) => r.id === input.id && r.undoneAt === null);
  const plan = planUndoRedemption({
    clientIds: input.clientIds, redemptions, id: input.id, now: input.now, orders: clubOrders(input.orders),
    giftState: current ? giftState(current.giftOrderId, input.orders, input.synced) : null,
  });
  if (!plan.ok) return { ok: false, reason: plan.reason };
  const giftRecord = await deps.store.getRecord('order', plan.cancelGiftOrderId);
  let giftCancel: { orderId: string; fields: Fields } | undefined;
  if (giftRecord && !giftRecord.deleted) {
    const cancel = giftCancelFields117(giftRecord.fields, deps.author, input.now);
    if (!cancel) return { ok: false, reason: 'regalo_entregado' };
    giftCancel = { orderId: giftRecord.id, fields: cancel };
  }
  let opId: string;
  try {
    const operation = await deps.engine.undoRedemption(input.id, { undoneAt: plan.redemption.undoneAt }, giftCancel);
    opId = operation.opId;
  } catch {
    return { ok: false, reason: 'no_guardado' };
  }
  const next = [...stored.filter((r) => r.id !== plan.redemption.id), plan.redemption];
  return { ok: true, stored: next, opId };
}

export const CLUB_PROBLEMS: Record<string, string> = {
  ya_canjeada: 'Esta tarjeta ya se canjeó.',
  jardin_incompleto: 'Al jardín aún le faltan flores.',
  tarjeta_equivocada: 'La tarjeta cambió; revisa la ficha.',
  fuera_de_fechas: 'El Club ya cerró.',
  regalo_entregado: 'El regalo ya se entregó; no se deshace.',
  regalo_historico: 'Un canje anterior ya se entregó; no se deshace.',
  regalo_desconocido: 'Sincroniza antes de deshacer.',
  no_es_la_ultima: 'Solo se deshace la última tarjeta.',
  no_existe: 'Ese canje ya no está.',
  ya_deshecha: 'Ese canje ya se deshizo.',
  no_guardado: 'No se guardó el canje. Vuelve a intentar.',
};
