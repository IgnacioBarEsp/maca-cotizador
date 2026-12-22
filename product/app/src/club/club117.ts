// Club Florece web v1.17 (#566): what the web client profile and «Arreglo sorpresa» read and write.
// The stamps come from `club-florece.ts` (#199) through `clubView`; the pickup day from `club-gift-day117.ts`
// (design rule 5). Nothing here counts flowers again.
//
// The redemption lives in the synced `redemption` entity and its gift order in the same write (#566). Redemptions
// left in the legacy meta are uploaded once with their gift order and cleared after the server confirms them (rule 6,
// task 3.3.1).
import type { CatalogDeps } from '../catalog/repository';
import {
  CLUB_FLORECE_CARD_SIZE, CLUB_FLORECE_MIN_ITEMS_CENTS, clubCard, flowerVerdict, insideWindow,
  type ClubOrder, type ClubRedemption, type ClubWindow,
} from '../../../shared/src/domain/club-florece';
import {
  addDays, firstGiftDay, giftCalendar117, giftDayVerdict, highDemandNotices,
  type GiftCalendar117, type GiftDayProblem, type HighDemandWindow,
} from '../../../shared/src/domain/club-gift-day117';
import { orderBalance } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import type { Fields } from '../../../shared/src/protocol/types';
import type { Conflict, FailedOp, LocalRecord, PendingOp, RecordStore } from '../../../shared/src/protocol/store';
import { mxn117 } from '../ui/budgetPanel117';
import {
  CLUB_PROBLEMS, CLUB_WINDOW, clubView, combineRedemptions, loadClubRedemptions, readClubRedemptions, redeemClubCard,
  resolveClubClientIds, takeClubNotice, undoClubRedemption, CLUB_META,
  type ClubOrderInput, type ClubPaymentInput,
} from './clubFlorece';

/** What the florist chose in «Elige la entrega»: the day, the pickup time and the card text. */
export interface GiftPickup117 {
  date: string;
  time: string;
  card: string;
}

/** A redemption kept in meta by the web, with its pickup. The native card reads the same list and ignores `pickup117`. */
type Stored117 = ClubRedemption & { pickup117?: GiftPickup117 };

export interface ClubOrder117 extends ClubOrderInput {
  folio?: string;
}

export interface ClubData117 {
  orders: readonly ClubOrder117[];
  payments: readonly ClubPaymentInput[];
  /** Today in the shop's calendar. */
  today: string;
  /** Nothing waits to be sent: only then a missing gift order is known to be missing. */
  synced: boolean;
}

export interface ClubRow117 {
  id: string;
  folio: string;
  note: string;
}

export interface Club117 {
  clientId: string;
  /** All cards of the merged group this garden counts, when the session resolved them. */
  clientIds?: readonly string[];
  /** Workshop/session scope read with this garden; a stale garden never feeds another workshop's status. */
  scope?: string;
  /** True when this browser has no linked account and its local writes are the truth. */
  local?: boolean;
  cardNumber: number;
  /** Stamps on the card in hand, 0 to 8. */
  count: number;
  full: boolean;
  canRedeem: boolean;
  /** The latest active redemption of this client while its gift waits to be picked up, shown as «Regalo». */
  gift: { id: string; cardNumber: number; pickup: GiftPickup117 | null } | null;
  /** The redemption «Deshacer canje» may undo: latest card, gift state known and not delivered. */
  undoId: string | null;
  /** The first open order that will earn a stamp once it is delivered and paid (v1.17 «Ver pedido»). */
  soon: ClubRow117 | null;
  /** «Cómo suma cada pedido», newest first. */
  rows: ClubRow117[];
  /** Only the orders that added a stamp, newest first (v1.18 Club detail). */
  stampRows: ClubRow117[];
  window: ClubWindow;
  today: string;
  calendar: GiftCalendar117;
  firstDay: string | null;
  notices: HighDemandWindow[];
  /** One-time notice after a legacy redemption could not be uploaded (#566 M2). */
  notice: string | null;
}

export type ClubResult117 = { ok: true; opId: string } | { ok: false; reason: string };

/** How far ahead the high-demand notices of «Elige la entrega» look. */
const NOTICE_DAYS = 365;

function clubOrders(orders: readonly ClubOrderInput[]): ClubOrder[] {
  return orders.map(({ id, clientId, state, itemsCents, totalCents, createdAt }) => ({ id, clientId, state, itemsCents, totalCents, createdAt }));
}

function isPickup(value: unknown): value is GiftPickup117 {
  const pickup = value as GiftPickup117;
  return typeof pickup === 'object' && pickup !== null && typeof pickup.date === 'string'
    && typeof pickup.time === 'string' && typeof pickup.card === 'string';
}

/** The pickup chosen on «Elige la entrega» lives in the gift order's delivery fields (#566). */
function pickupFromGift(order: ClubOrder117 | undefined): GiftPickup117 | null {
  const fields = order?.fields;
  if (!fields || typeof fields.deliveryDate !== 'string') return null;
  return {
    date: fields.deliveryDate,
    time: typeof fields.deliveryTime === 'string' ? fields.deliveryTime : '',
    card: typeof fields.cardMessage === 'string' ? fields.cardMessage : '',
  };
}

function own(clientIds: readonly string[], data: ClubData117): ClubOrder117[] {
  const group = new Set(clientIds);
  return data.orders.filter((order) => order.clientId !== null && group.has(order.clientId));
}

/** Why one order earns a stamp or not, in the words of v1.17 (`eligibility`), over the verdict of #199. */
export function clubNote117(
  order: ClubOrderInput,
  payments: readonly ClubPaymentInput[],
  window: ClubWindow,
  giftOrderIds: ReadonlySet<string>,
  used: boolean,
): string | null {
  const verdict = flowerVerdict(clubOrders([order])[0]!, payments, window, giftOrderIds);
  if (verdict === 'borrado') return null;
  if (verdict === 'regalo') return 'Es un regalo del Club. No suma sello.';
  if (verdict === 'cancelado') return 'Pedido cancelado.';
  if (verdict === 'cuenta') return used ? 'Sello canjeado' : 'Sumó un sello';
  if (!insideWindow(localDate(new Date(order.createdAt)), window)) return 'Fecha fuera de vigencia.';
  if (order.itemsCents < CLUB_FLORECE_MIN_ITEMS_CENTS) {
    return `Faltan ${mxn117(CLUB_FLORECE_MIN_ITEMS_CENTS - order.itemsCents)} en productos para llegar a $500.`;
  }
  const reasons: string[] = [];
  const due = orderBalance(order.totalCents, payments.filter((payment) => payment.orderId === order.id));
  if (due > 0n) reasons.push(`liquidar ${mxn117(Number(due))}`);
  if (order.state !== 'entregado') reasons.push('entregar');
  return reasons.length > 0 ? `Falta ${reasons.join(' y ')}.` : null;
}

/** The club of one client as the web shows it. Pure: `loadClub117` reads the meta and the setting record. */
export function club117(input: {
  clientId: string;
  /** The group of merged client cards known to the engine (M1); defaults to the open card alone. */
  clientIds?: readonly string[];
  stored: readonly ClubRedemption[];
  setting: Fields;
  data: ClubData117;
  window?: ClubWindow;
  notice?: string | null;
}): Club117 {
  const window = input.window ?? CLUB_WINDOW;
  const { clientId, data } = input;
  const clientIds = [...new Set([clientId, ...(input.clientIds ?? [])])].sort();
  const orders = data.orders;
  const view = clubView({ clientIds, orders, payments: data.payments, stored: input.stored, window, today: data.today, synced: data.synced });
  const redemptions = combineRedemptions(input.stored, orders);
  const card = clubCard({ clientIds, orders: clubOrders(orders), payments: data.payments, redemptions, window, today: data.today });
  const count = view.rings.filter((ring) => ring !== 'vacio').length;
  const group = new Set(clientIds);
  const active = redemptions
    .filter((redemption) => group.has(redemption.clientId) && redemption.undoneAt === null)
    .sort((a, b) => b.cardNumber - a.cardNumber || b.attempt - a.attempt)[0] ?? null;
  const giftOrder = active ? orders.find((order) => order.id === active.giftOrderId) : undefined;
  // Once delivered —or already delivered in hand, as a historical redemption— nothing is left «Por recoger» (m5, M2).
  const waiting = active !== null && active.historical !== true && giftOrder?.state !== 'entregado';
  const pickup = active ? (isPickup((active as Stored117).pickup117) ? (active as Stored117).pickup117 : pickupFromGift(giftOrder)) : undefined;
  const giftOrderIds = new Set(redemptions.map((redemption) => redemption.giftOrderId));
  const counting = own(clientIds, data)
    .filter((order) => card.countingOrderIds.includes(order.id))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const used = new Set(counting.slice(0, card.redeemed * CLUB_FLORECE_CARD_SIZE).map((order) => order.id));
  const rows = own(clientIds, data)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .flatMap((order) => {
      const note = clubNote117(order, data.payments, window, giftOrderIds, used.has(order.id));
      return note === null ? [] : [{ id: order.id, folio: order.folio ?? 'Pedido', note }];
    });
  const stampRows = own(clientIds, data)
    .filter((order) => card.countingOrderIds.includes(order.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((order) => ({
      id: order.id,
      folio: order.folio ?? 'Pedido',
      note: used.has(order.id) ? 'Sello canjeado' : 'Sumó un sello',
    }));
  const open = own(clientIds, data).find((order) => order.state !== 'cancelado' && order.state !== 'entregado'
    && order.itemsCents >= CLUB_FLORECE_MIN_ITEMS_CENTS && !giftOrderIds.has(order.id));
  const soonNote = open ? clubNote117(open, data.payments, window, giftOrderIds, false) : null;
  const calendar = giftCalendar117(input.setting, data.today);
  const from = addDays(data.today, 2);
  return {
    clientId,
    clientIds,
    cardNumber: view.cardNumber,
    count,
    full: view.full,
    canRedeem: view.canRedeem,
    gift: active && waiting ? { id: active.id, cardNumber: active.cardNumber, pickup: isPickup(pickup) ? pickup : null } : null,
    undoId: view.undo?.id ?? null,
    soon: open && soonNote ? { id: open.id, folio: open.folio ?? 'Pedido', note: soonNote } : null,
    rows,
    stampRows,
    window,
    today: data.today,
    calendar,
    firstDay: firstGiftDay(data.today, calendar),
    notices: highDemandNotices(calendar, from, addDays(data.today, NOTICE_DAYS)),
    notice: input.notice ?? null,
  };
}

async function settingFields(deps: Pick<CatalogDeps, 'store'>): Promise<Fields> {
  const record = await deps.store.getRecord('setting', SETTING_ID);
  return record && !record.deleted ? record.fields : {};
}

const STALE = 'La sesión cambió. Vuelve a abrir la ficha.';

/** The two actions the web profile can queue for the Club. */
export type ClubAction117 = 'redeem' | 'undo';

/** One queued Club operation tied to its exact opId, action, client and workshop/session scope. */
export type ClubTrack117 = {
  opId: string;
  action: ClubAction117;
  clientId: string;
  /** Workshop/session scope the tap belonged to; checked before showing or settling it. */
  scope?: string;
  cardNumber?: number;
  clientIds?: readonly string[];
  redemptionId?: string;
  /** True on a phone without an account: its local write is the truth and no server ACK will arrive. */
  local?: boolean;
};

/** What the queued Club operation means now, read from the real outbox and canonical records, never guessed from the tap. */
export type ClubAck117 =
  | { status: 'pending'; opId: string }
  | { status: 'acknowledged'; opId: string }
  | { status: 'reconciled'; opId: string }
  | { status: 'rejected'; opId: string; reason: string }
  | { status: 'conflict'; opId: string }
  | { status: 'stale'; opId: string };

/** Stable port contract between the shell and the Club screen: `state` reads the ACK of one concrete opId. */
export type ClubPort117 = {
  load: (clientId: string) => Promise<Club117>;
  canWrite: () => boolean;
  redeem: (clientId: string, cardNumber: number, pickup: GiftPickup117) => Promise<ClubResult117>;
  undo: (clientId: string, id: string) => Promise<ClubResult117>;
  state: (track: ClubTrack117) => Promise<ClubAck117>;
  scope?: string;
  local?: boolean;
};

export const CLUB_REDEEM_SAVED_117 = 'Canje guardado · Nuevo jardín';
export const CLUB_UNDO_SAVED_117 = 'Canje deshecho · Jardín actualizado';
export const CLUB_REDEEM_PENDING_117 = 'Canje pendiente · Nuevo jardín';
export const CLUB_UNDO_PENDING_117 = 'Canje pendiente de deshacer · Jardín actualizado';
export const CLUB_EMPTY_117 = 'Ya no hay un jardín completo disponible.';

/** Store meta with durable Club receipts: a small JSON map opId → applied|duplicate, no personal data. */
export const CLUB_ACK_META_117 = 'club-ack-117';
export type ClubReceipt117 = 'applied' | 'duplicate';
export type ClubReceipts117 = Readonly<Record<string, ClubReceipt117>>;

/** Reads only exact receipts; malformed JSON, arrays and unknown statuses are ignored. */
export function readClubReceipts117(raw: string | null | undefined): ClubReceipts117 {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const receipts: Record<string, ClubReceipt117> = {};
    for (const [opId, status] of Object.entries(parsed as Record<string, unknown>)) {
      if (opId !== '' && (status === 'applied' || status === 'duplicate')) receipts[opId] = status;
    }
    return receipts;
  } catch {
    return {};
  }
}

function receiptOf117(receipts: ClubReceipts117, opId: string): ClubReceipt117 | null {
  if (!Object.hasOwn(receipts, opId)) return null;
  const status = receipts[opId];
  return status === 'applied' || status === 'duplicate' ? status : null;
}

/**
 * Real acknowledgement state of a queued Club operation, tied to its opId and exact session. A rejection or conflict
 * wins; a durable receipt for this exact opId confirms it even if another session changed the current state later;
 * while the outbox holds the op without a receipt it is pending (except on a local phone); once the outbox forgets it
 * only a canonical record proves the write. A redeem the server adopted because another phone redeemed the same card
 * first (`id_in_use`) is a late reconciliation, never a saved claim.
 */
export function clubAck117(
  records: readonly LocalRecord[],
  pending: readonly PendingOp[],
  failed: readonly FailedOp[],
  conflicts: readonly Conflict[],
  track: ClubTrack117,
  receipts: ClubReceipts117 = {},
): ClubAck117 {
  const opId = track.opId;
  const failure = failed.find((entry) => entry.op.opId === opId);
  if (failure) return { status: 'rejected', opId, reason: failure.reason || 'invalid' };
  if (conflicts.some((entry) => entry.opId === opId || entry.op.opId === opId)) return { status: 'conflict', opId };
  if (receiptOf117(receipts, opId) !== null) return { status: 'acknowledged', opId };
  const inOutbox = pending.some((entry) => entry.op.opId === opId);
  if (inOutbox) return track.local ? { status: 'acknowledged', opId } : { status: 'pending', opId };
  const confirmed = records.filter((record) =>
    record.entity === 'redemption' && !record.deleted && record.seq > 0 && record.revision > 0);
  if (track.action === 'redeem') {
    if (confirmed.some((record) => record.lastOpId === opId)) return { status: 'acknowledged', opId };
    const group = new Set([track.clientId, ...(track.clientIds ?? [])]);
    const adopted = confirmed.some((record) => {
      const undoneAt = record.fields.undoneAt;
      if (undoneAt !== null && undoneAt !== undefined) return false;
      const sameId = track.redemptionId !== undefined && record.id === track.redemptionId;
      const sameCard = track.cardNumber !== undefined && Number(record.fields.cardNumber) === track.cardNumber;
      const sameClient = group.has(String(record.fields.clientId ?? ''));
      return sameId || (sameCard && sameClient);
    });
    return adopted ? { status: 'reconciled', opId } : { status: 'rejected', opId, reason: 'gone' };
  }
  const target = confirmed.find((record) => record.lastOpId === opId)
    ?? (track.redemptionId !== undefined ? confirmed.find((record) => record.id === track.redemptionId) : undefined);
  if (target && target.lastOpId === opId && target.fields.undoneAt !== null && target.fields.undoneAt !== undefined) {
    return { status: 'acknowledged', opId };
  }
  if (target && target.fields.undoneAt !== null && target.fields.undoneAt !== undefined) {
    return { status: 'reconciled', opId };
  }
  return { status: 'rejected', opId, reason: 'gone' };
}

/** Reads the live ACK state for one Club operation from the session store, guarded by the live workshop/session. */
export async function readClubAck117(
  store: Pick<RecordStore, 'listRecords' | 'listPending' | 'listFailed' | 'listConflicts' | 'getMeta'>,
  live: () => boolean,
  track: ClubTrack117,
): Promise<ClubAck117> {
  if (!live()) return { status: 'stale', opId: track.opId };
  const [records, pending, failed, conflicts, rawReceipts] = await Promise.all([
    store.listRecords(), store.listPending(), store.listFailed(), store.listConflicts(), store.getMeta(CLUB_ACK_META_117),
  ]);
  if (!live()) return { status: 'stale', opId: track.opId };
  return clubAck117(records, pending, failed, conflicts, track, readClubReceipts117(rawReceipts));
}

export function clubPendingNotice117(action: ClubAction117, online = true): string {
  const base = action === 'redeem' ? CLUB_REDEEM_PENDING_117 : CLUB_UNDO_PENDING_117;
  return online ? base : `Sin conexión · ${base}`;
}

function clubSettlementProblem117(action: ClubAction117, reason: string): string {
  if (action === 'redeem') {
    if (reason === 'id_in_use') return CLUB_EMPTY_117;
    if (reason === 'conflict') return 'No se guardó el canje. Otra persona cambió el jardín.';
    return clubProblem117(reason);
  }
  if (reason === 'gone') return 'No se deshizo el canje. El canje ya no está.';
  if (reason === 'conflict') return 'No se deshizo el canje. Otra persona cambió el jardín.';
  if (reason === 'sesion') return STALE;
  if (CLUB_PROBLEMS[reason] !== undefined) return clubProblem117(reason);
  return 'No se deshizo el canje. Vuelve a intentar.';
}

/** Notice to show once a queued op stopped waiting; null means no notice (pending or stale scope). */
export function clubSettlementNotice117(
  action: ClubAction117,
  ack: ClubAck117,
): { text: string; tone: 'info' | 'error' } | null {
  switch (ack.status) {
    case 'pending':
      return null;
    case 'acknowledged':
      return { text: action === 'redeem' ? CLUB_REDEEM_SAVED_117 : CLUB_UNDO_SAVED_117, tone: 'info' };
    case 'reconciled':
      return action === 'redeem'
        ? { text: CLUB_EMPTY_117, tone: 'error' }
        : { text: 'El canje ya se había deshecho · Jardín actualizado', tone: 'info' };
    case 'rejected':
      return { text: clubSettlementProblem117(action, ack.reason), tone: 'error' };
    case 'conflict':
      return {
        text: action === 'redeem'
          ? 'No se guardó el canje. Otra persona cambió el jardín.'
          : 'No se deshizo el canje. Otra persona cambió el jardín.',
        tone: 'error',
      };
    case 'stale':
      return { text: STALE, tone: 'error' };
  }
}

export async function loadClub117(
  deps: Pick<CatalogDeps, 'store' | 'engine' | 'author'>,
  live: () => boolean,
  clientId: string,
  data: ClubData117,
): Promise<Club117> {
  if (!live()) throw new Error(STALE);
  const depsClub = { store: deps.store, engine: deps.engine, author: deps.author };
  const [stored, setting, raw, clientIds] = await Promise.all([
    loadClubRedemptions(depsClub, live),
    settingFields(deps),
    deps.store.getMeta(CLUB_META),
    resolveClubClientIds(depsClub, clientId, live),
  ]);
  if (!live()) throw new Error(STALE);
  const legacy = readClubRedemptions(raw) as Stored117[];
  const merged = stored.map((redemption) => {
    const old = legacy.find((entry) => entry.id === redemption.id && isPickup(entry.pickup117));
    return old?.pickup117 ? ({ ...redemption, pickup117: old.pickup117 } as ClubRedemption) : redemption;
  });
  const notice = await takeClubNotice(deps.store);
  return club117({ clientId, clientIds, stored: merged, setting, data, notice });
}

/** v1.17 `dateNote`, over the reasons of rule 5. `null` means the day can be chosen. */
export function giftDayNote117(date: string, today: string, calendar: GiftCalendar117): string | null {
  const verdict = giftDayVerdict(date, today, calendar);
  if (verdict.ok) return null;
  const notes: Record<GiftDayProblem, string> = {
    fecha_invalida: 'Elige un día hábil con dos días de anticipación.',
    anticipacion: 'Elige un día hábil con dos días de anticipación.',
    domingo: 'Elige un día hábil con dos días de anticipación.',
    descanso: 'Ese día el taller no entrega. Elige otro día.',
    sin_envio: 'Ese día el taller no entrega. Elige otro día.',
    alta_demanda: 'Elige una fecha fuera de la semana de alta demanda.',
  };
  return notes[verdict.reason];
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** The gift is picked up at $0: the time note names no shipping charge (m7). */
export const GIFT_TIME_NOTE117 = 'Elige la hora de recolección.';
/** The card text keeps what a gift card holds. */
export const GIFT_CARD_MAX = 280;

/**
 * Redeems the card the florist saw for this client, with the pickup she chose. A second tap or a stale screen meets
 * the first redemption (`ya_canjeada`) instead of a second gift; a day that rule 5 forbids is refused (`dia`).
 */
export async function redeemClub117(
  deps: Pick<CatalogDeps, 'store' | 'engine' | 'author' | 'now'>,
  live: () => boolean,
  input: { clientId: string; cardNumber: number; pickup: GiftPickup117; data: ClubData117 },
): Promise<ClubResult117> {
  if (!live()) return { ok: false, reason: 'sesion' };
  const setting = await settingFields(deps);
  const calendar = giftCalendar117(setting, input.data.today);
  if (!giftDayVerdict(input.pickup.date, input.data.today, calendar).ok) return { ok: false, reason: 'dia' };
  if (!TIME.test(input.pickup.time)) return { ok: false, reason: 'hora' };
  const depsClub = { store: deps.store, engine: deps.engine, author: deps.author };
  const [stored, clientIds] = await Promise.all([
    loadClubRedemptions(depsClub, live),
    resolveClubClientIds(depsClub, input.clientId, live),
  ]);
  if (!live()) return { ok: false, reason: 'sesion' };
  const pickup117: GiftPickup117 = { date: input.pickup.date, time: input.pickup.time, card: input.pickup.card.trim().slice(0, GIFT_CARD_MAX) };
  const result = await redeemClubCard(depsClub, {
    clientIds, orders: input.data.orders, payments: input.data.payments, window: CLUB_WINDOW,
    today: input.data.today, synced: input.data.synced, cardNumber: input.cardNumber, now: deps.now(), by: deps.author, pickup: pickup117,
  });
  if (!result.ok) return { ok: false, reason: result.reason };
  return { ok: true, opId: result.opId };
}

/** Undoes the latest redemption of this client while its gift is known and not delivered (`planUndoRedemption`). */
export async function undoClub117(
  deps: Pick<CatalogDeps, 'store' | 'engine' | 'author' | 'now'>,
  live: () => boolean,
  input: { clientId: string; id: string; data: ClubData117 },
): Promise<ClubResult117> {
  if (!live()) return { ok: false, reason: 'sesion' };
  const depsClub = { store: deps.store, engine: deps.engine, author: deps.author };
  const clientIds = await resolveClubClientIds(depsClub, input.clientId, live);
  if (!live()) return { ok: false, reason: 'sesion' };
  const result = await undoClubRedemption(depsClub, {
    clientIds, orders: input.data.orders, payments: input.data.payments, window: CLUB_WINDOW,
    today: input.data.today, synced: input.data.synced, id: input.id, now: deps.now(),
  });
  if (!result.ok) return { ok: false, reason: result.reason };
  return { ok: true, opId: result.opId };
}

/** What the web says for each refusal. The domain's words come from the native card, without «d'tallitos». */
export function clubProblem117(reason: string): string {
  if (reason === 'dia') return 'Elige un día disponible con dos días de anticipación.';
  if (reason === 'hora') return GIFT_TIME_NOTE117;
  if (reason === 'sesion') return STALE;
  if (reason === 'jardin_incompleto') return 'Revisa el jardín. No hay ocho sellos disponibles.';
  if (reason === 'regalo_desconocido') return 'Espera a que se guarden los cambios pendientes antes de deshacer.';
  if (reason === 'regalo_historico') return 'Un canje anterior ya se entregó; no se deshace.';
  if (reason === 'id_in_use') return CLUB_EMPTY_117;
  if (reason === 'conflict') return 'Otra persona cambió el jardín.';
  return CLUB_PROBLEMS[reason] ?? 'No se guardó el canje. Vuelve a intentar.';
}
