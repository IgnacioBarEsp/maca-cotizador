// Club Florece web v1.17 (#566): what the web client profile and «Arreglo sorpresa» read and write.
// The stamps come from `club-florece.ts` (#199) through `clubView`; the pickup day from `club-gift-day117.ts`
// (design rule 5). Nothing here counts flowers again.
//
// Until the Worker has the `redemption` entity (tasks 2.2 to 2.4 and 2.6 of connect-workshop-club-web-v117), a
// redemption made on the web lives in this browser's meta, exactly like the native card of #199 (`CLUB_META`), with
// the pickup the florist chose next to it. The screen says so («El regalo se guarda en este teléfono», the v1.17
// copy) and the upload of rule 6 takes these records to the server once the entity exists.
import type { CatalogDeps } from '../catalog/repository';
import {
  CLUB_FLORECE_CARD_SIZE, CLUB_FLORECE_MIN_ITEMS_CENTS, clubCard, flowerVerdict, insideWindow, planRedemption,
  planUndoRedemption, type ClubOrder, type ClubRedemption, type ClubWindow, type GiftState,
} from '../../../shared/src/domain/club-florece';
import {
  addDays, firstGiftDay, giftCalendar117, giftDayVerdict, highDemandNotices,
  type GiftCalendar117, type GiftDayProblem, type HighDemandWindow,
} from '../../../shared/src/domain/club-gift-day117';
import { orderBalance } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import type { Fields } from '../../../shared/src/protocol/types';
import { mxn117 } from '../ui/budgetPanel117';
import {
  CLUB_META, CLUB_PROBLEMS, CLUB_WINDOW, clubView, readClubRedemptions, redemptionsFromGiftOrders,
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
  cardNumber: number;
  /** Stamps on the card in hand, 0 to 8. */
  count: number;
  full: boolean;
  canRedeem: boolean;
  /** The latest active redemption of this client, shown as «Regalo». */
  gift: { id: string; cardNumber: number; pickup: GiftPickup117 | null } | null;
  /** The redemption «Deshacer canje» may undo: latest card, gift state known and not delivered. */
  undoId: string | null;
  /** The first open order that will earn a stamp once it is delivered and paid (v1.17 «Ver pedido»). */
  soon: ClubRow117 | null;
  /** «Cómo suma cada pedido», newest first. */
  rows: ClubRow117[];
  window: ClubWindow;
  today: string;
  calendar: GiftCalendar117;
  firstDay: string | null;
  notices: HighDemandWindow[];
}

export type ClubResult117 = { ok: true } | { ok: false; reason: string };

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

function giftState(giftOrderId: string, orders: readonly ClubOrderInput[], synced: boolean): GiftState {
  const gift = orders.find((order) => order.id === giftOrderId);
  if (gift) return gift.state;
  return synced ? 'sin_pedido' : null;
}

function own(clientId: string, data: ClubData117): ClubOrder117[] {
  return data.orders.filter((order) => order.clientId === clientId);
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
  stored: readonly ClubRedemption[];
  setting: Fields;
  data: ClubData117;
  window?: ClubWindow;
}): Club117 {
  const window = input.window ?? CLUB_WINDOW;
  const { clientId, data } = input;
  const orders = data.orders;
  const view = clubView({ clientIds: [clientId], orders, payments: data.payments, stored: input.stored, window, today: data.today, synced: data.synced });
  const redemptions = [...input.stored, ...redemptionsFromGiftOrders(orders)];
  const card = clubCard({ clientIds: [clientId], orders: clubOrders(orders), payments: data.payments, redemptions, window, today: data.today });
  const count = view.rings.filter((ring) => ring !== 'vacio').length;
  const active = redemptions
    .filter((redemption) => redemption.clientId === clientId && redemption.undoneAt === null)
    .sort((a, b) => b.cardNumber - a.cardNumber || b.attempt - a.attempt)[0] ?? null;
  const pickup = active ? (active as Stored117).pickup117 : undefined;
  const giftOrderIds = new Set(redemptions.map((redemption) => redemption.giftOrderId));
  const counting = own(clientId, data)
    .filter((order) => card.countingOrderIds.includes(order.id))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const used = new Set(counting.slice(0, card.redeemed * CLUB_FLORECE_CARD_SIZE).map((order) => order.id));
  const rows = own(clientId, data)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .flatMap((order) => {
      const note = clubNote117(order, data.payments, window, giftOrderIds, used.has(order.id));
      return note === null ? [] : [{ id: order.id, folio: order.folio ?? 'Pedido', note }];
    });
  const open = own(clientId, data).find((order) => order.state !== 'cancelado' && order.state !== 'entregado'
    && order.itemsCents >= CLUB_FLORECE_MIN_ITEMS_CENTS && !giftOrderIds.has(order.id));
  const soonNote = open ? clubNote117(open, data.payments, window, giftOrderIds, false) : null;
  const calendar = giftCalendar117(input.setting, data.today);
  const from = addDays(data.today, 2);
  return {
    clientId,
    cardNumber: view.cardNumber,
    count,
    full: view.full,
    canRedeem: view.canRedeem,
    gift: active ? { id: active.id, cardNumber: active.cardNumber, pickup: isPickup(pickup) ? pickup : null } : null,
    undoId: view.undo?.id ?? null,
    soon: open && soonNote ? { id: open.id, folio: open.folio ?? 'Pedido', note: soonNote } : null,
    rows,
    window,
    today: data.today,
    calendar,
    firstDay: firstGiftDay(data.today, calendar),
    notices: highDemandNotices(calendar, from, addDays(data.today, NOTICE_DAYS)),
  };
}

async function settingFields(deps: Pick<CatalogDeps, 'store'>): Promise<Fields> {
  const record = await deps.store.getRecord('setting', SETTING_ID);
  return record && !record.deleted ? record.fields : {};
}

const STALE = 'La sesión cambió. Vuelve a abrir la ficha.';

export async function loadClub117(
  deps: Pick<CatalogDeps, 'store'>,
  live: () => boolean,
  clientId: string,
  data: ClubData117,
): Promise<Club117> {
  if (!live()) throw new Error(STALE);
  const [raw, setting] = await Promise.all([deps.store.getMeta(CLUB_META), settingFields(deps)]);
  if (!live()) throw new Error(STALE);
  return club117({ clientId, stored: readClubRedemptions(raw), setting, data });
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
/** The card text keeps what a gift card holds. */
export const GIFT_CARD_MAX = 280;

/**
 * Redeems the card the florist saw for this client, with the pickup she chose. A second tap or a stale screen meets
 * the first redemption (`ya_canjeada`) instead of a second gift; a day that rule 5 forbids is refused (`dia`).
 */
export async function redeemClub117(
  deps: Pick<CatalogDeps, 'store' | 'author' | 'now'>,
  live: () => boolean,
  input: { clientId: string; cardNumber: number; pickup: GiftPickup117; data: ClubData117 },
): Promise<ClubResult117> {
  if (!live()) return { ok: false, reason: 'sesion' };
  const [raw, setting] = await Promise.all([deps.store.getMeta(CLUB_META), settingFields(deps)]);
  const stored = readClubRedemptions(raw) as Stored117[];
  const calendar = giftCalendar117(setting, input.data.today);
  if (!giftDayVerdict(input.pickup.date, input.data.today, calendar).ok) return { ok: false, reason: 'dia' };
  if (!TIME.test(input.pickup.time)) return { ok: false, reason: 'hora' };
  const plan = planRedemption({
    clientIds: [input.clientId], orders: clubOrders(input.data.orders), payments: input.data.payments, window: CLUB_WINDOW,
    today: input.data.today, redemptions: [...stored, ...redemptionsFromGiftOrders(input.data.orders)],
    cardNumber: input.cardNumber, now: deps.now(), by: deps.author,
  });
  if (!plan.ok) return { ok: false, reason: plan.reason };
  if (!live()) return { ok: false, reason: 'sesion' };
  const pickup117: GiftPickup117 = { date: input.pickup.date, time: input.pickup.time, card: input.pickup.card.trim().slice(0, GIFT_CARD_MAX) };
  const next: Stored117[] = [...stored.filter((redemption) => redemption.id !== plan.redemption.id), { ...plan.redemption, pickup117 }];
  await deps.store.setMeta({ [CLUB_META]: JSON.stringify(next) });
  return { ok: true };
}

/** Undoes the latest redemption of this client while its gift is known and not delivered (`planUndoRedemption`). */
export async function undoClub117(
  deps: Pick<CatalogDeps, 'store' | 'now'>,
  live: () => boolean,
  input: { clientId: string; id: string; data: ClubData117 },
): Promise<ClubResult117> {
  if (!live()) return { ok: false, reason: 'sesion' };
  const stored = readClubRedemptions(await deps.store.getMeta(CLUB_META)) as Stored117[];
  const redemptions = [...stored, ...redemptionsFromGiftOrders(input.data.orders)];
  const current = redemptions.find((redemption) => redemption.id === input.id && redemption.undoneAt === null);
  const plan = planUndoRedemption({
    clientIds: [input.clientId], redemptions, id: input.id, now: deps.now(), orders: clubOrders(input.data.orders),
    giftState: current ? giftState(current.giftOrderId, input.data.orders, input.data.synced) : null,
  });
  if (!plan.ok) return { ok: false, reason: plan.reason };
  if (!live()) return { ok: false, reason: 'sesion' };
  const next = [...stored.filter((redemption) => redemption.id !== plan.redemption.id), plan.redemption];
  await deps.store.setMeta({ [CLUB_META]: JSON.stringify(next) });
  return { ok: true };
}

/** What the web says for each refusal. The domain's words come from the native card, without «d'tallitos». */
export function clubProblem117(reason: string): string {
  if (reason === 'dia') return 'Elige un día disponible con dos días de anticipación.';
  if (reason === 'hora') return 'Completa la entrega y revisa el cobro del envío.';
  if (reason === 'sesion') return STALE;
  if (reason === 'jardin_incompleto') return 'Revisa el jardín. No hay ocho sellos disponibles.';
  if (reason === 'regalo_desconocido') return 'Espera a que se guarden los cambios pendientes antes de deshacer.';
  return CLUB_PROBLEMS[reason] ?? 'No se guardó el canje. Vuelve a intentar.';
}
