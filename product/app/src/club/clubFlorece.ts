// Club Florece MACA (#199, P-28 «A3 con cambios»): the view model of the card on the client's profile.
// The flowers come from `club-florece.ts`; this module only turns them into what the screen says and keeps the
// redemptions this phone made. The Worker has no `redemption` entity yet (task 3.3 of redeem-club-florece-once), so a
// redemption lives in this phone's store (meta) and nothing on the server protects it: the copy never says otherwise.
import {
  CLUB_FLORECE_CARD_SIZE, CLUB_FLORECE_MIN_ITEMS_CENTS, clubCard, flowerVerdict, isGiftOrderId, planRedemption,
  planUndoRedemption, type ClubOrder, type ClubPayment, type ClubRedemption, type ClubWindow, type GiftState,
} from '../../../shared/src/domain/club-florece';
import { orderBalance } from '../../../shared/src/domain/order';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { formatMoney } from '../catalog/format';

/** Device meta with this phone's redemptions, until the sync entity exists (3.3). */
export const CLUB_META = 'clubFloreceRedemptions';

/**
 * The club dates of #199: purchases count from March and the club closes on 31 December 2026. Ajustes will keep them
 * (issue #199, «Club Florece» en Ajustes); until then they are fixed here.
 */
export const CLUB_WINDOW: ClubWindow = { startDate: '2026-03-01', endDate: '2026-12-31' };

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

export interface ClubPaymentInput { orderId: string; amountCents: number }

function isRedemption(value: unknown): value is ClubRedemption {
  const r = value as ClubRedemption;
  return typeof r === 'object' && r !== null && typeof r.id === 'string' && typeof r.clientId === 'string'
    && Number.isSafeInteger(r.cardNumber) && r.cardNumber >= 1 && Number.isSafeInteger(r.attempt) && r.attempt >= 1
    && typeof r.giftOrderId === 'string' && typeof r.redeemedAt === 'string' && typeof r.redeemedBy === 'string'
    && (r.undoneAt === null || typeof r.undoneAt === 'string');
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
  undo: { id: string; line: string } | null;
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
}

function allRedemptions(input: ClubInput): ClubRedemption[] {
  return [...input.stored, ...redemptionsFromGiftOrders(input.orders)];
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
  const minimum = formatMoney(CLUB_FLORECE_MIN_ITEMS_CENTS).replace(/\.00$/, '');
  const missing = CLUB_FLORECE_CARD_SIZE - card.flowersOnCard + card.owed;
  const rule = full
    ? (window.endDate ? `Vigente al ${clubDate(window.endDate)}` : 'Jardín completo')
    : card.owed > 0
      ? `El próximo pedido entregado y pagado (${minimum} o más sin envío) repone esa flor · faltan ${missing} para otro regalo`
      : `Pedido entregado y pagado completo, de ${minimum} o más sin envío · ${plural(missing, 'falta', 'faltan')} ${missing}`;
  const rings: Ring[] = Array.from({ length: CLUB_FLORECE_CARD_SIZE }, (_, index) =>
    index < card.flowersOnCard ? (full ? 'dorado' : 'flor') : 'vacio');
  let undo: ClubView['undo'] = null;
  const active = lastActive(input.clientIds, redemptions);
  if (active) {
    const plan = planUndoRedemption({
      clientIds: input.clientIds, redemptions, id: active.id, now: input.today, orders,
      giftState: giftState(active.giftOrderId, input.orders, input.synced),
    });
    if (plan.ok) undo = { id: active.id, line: `Tarjeta ${active.cardNumber} canjeada` };
  }
  const label = `Club Florece, tarjeta ${card.cardNumber}, ${count} d'tallitos`
    + (full ? ', jardín completo' : '') + (card.owed > 0 ? `, debe ${card.owed}` : '');
  return {
    cardNumber: card.cardNumber, title, count, countRest, rings, rule, full, canRedeem: card.canRedeem,
    notice: card.canRedeem ? 'El canje se guarda solo en este teléfono' : null,
    undo, owed: card.owed, label,
  };
}

function lastActive(clientIds: readonly string[], redemptions: readonly ClubRedemption[]): ClubRedemption | null {
  // The highest active card of the group; `planUndoRedemption` decides whether it may be undone.
  const own = new Set(clientIds);
  const mine = redemptions.filter((r) => own.has(r.clientId) && r.undoneAt === null);
  return mine.sort((a, b) => b.cardNumber - a.cardNumber || b.attempt - a.attempt)[0] ?? null;
}

/** Why one order of the profile counts or not, as the history row says it (no manual «No cuenta»). */
export function clubMotive(order: ClubOrderInput, payments: readonly ClubPaymentInput[], window: ClubWindow = CLUB_WINDOW): string | null {
  const verdict = flowerVerdict(clubOrders([order])[0]!, payments, window);
  switch (verdict) {
    case 'cuenta': return "sumó 1 d'tallito";
    case 'no_entregado': return 'aún no se entrega';
    case 'bajo_minimo': return `menos de ${formatMoney(CLUB_FLORECE_MIN_ITEMS_CENTS).replace(/\.00$/, '')} sin envío`;
    case 'falta_pago': {
      const balance = orderBalance(order.totalCents, payments.filter((payment) => payment.orderId === order.id));
      return `faltan ${formatMoney(balance)} por pagar`;
    }
    case 'fuera_de_fechas': return 'fuera de las fechas del Club';
    case 'cancelado': return "cancelado · no suma d'tallito";
    case 'regalo': return "d'tallito sorpresa · no suma d'tallito";
    case 'borrado': return null;
  }
}

export type ClubWrite = { ok: true; stored: ClubRedemption[] } | { ok: false; reason: string };

async function storedRedemptions(store: RecordStore) {
  return readClubRedemptions(await store.getMeta(CLUB_META));
}

/** Redeems the card the florist saw; a second tap meets the first redemption (`ya_canjeada`) instead of a second gift. */
export async function redeemClubCard(store: RecordStore, input: Omit<ClubInput, 'stored'> & { cardNumber: number; now: string; by: string }): Promise<ClubWrite> {
  const stored = await storedRedemptions(store);
  const window = input.window ?? CLUB_WINDOW;
  const plan = planRedemption({
    clientIds: input.clientIds, orders: clubOrders(input.orders), payments: input.payments, window, today: input.today,
    redemptions: [...stored, ...redemptionsFromGiftOrders(input.orders)], cardNumber: input.cardNumber, now: input.now, by: input.by,
  });
  if (!plan.ok) return { ok: false, reason: plan.reason };
  const next = [...stored.filter((r) => r.id !== plan.redemption.id), plan.redemption];
  await store.setMeta({ [CLUB_META]: JSON.stringify(next) });
  return { ok: true, stored: next };
}

export async function undoClubRedemption(store: RecordStore, input: Omit<ClubInput, 'stored'> & { id: string; now: string }): Promise<ClubWrite> {
  const stored = await storedRedemptions(store);
  const redemptions = [...stored, ...redemptionsFromGiftOrders(input.orders)];
  const current = redemptions.find((r) => r.id === input.id && r.undoneAt === null);
  const plan = planUndoRedemption({
    clientIds: input.clientIds, redemptions, id: input.id, now: input.now, orders: clubOrders(input.orders),
    giftState: current ? giftState(current.giftOrderId, input.orders, input.synced) : null,
  });
  if (!plan.ok) return { ok: false, reason: plan.reason };
  const next = [...stored.filter((r) => r.id !== plan.redemption.id), plan.redemption];
  await store.setMeta({ [CLUB_META]: JSON.stringify(next) });
  return { ok: true, stored: next };
}

export const CLUB_PROBLEMS: Record<string, string> = {
  ya_canjeada: 'Esta tarjeta ya se canjeó.',
  jardin_incompleto: 'Al jardín aún le faltan flores.',
  tarjeta_equivocada: 'La tarjeta cambió; revisa la ficha.',
  fuera_de_fechas: 'El Club ya cerró.',
  regalo_entregado: 'El regalo ya se entregó; no se deshace.',
  regalo_desconocido: 'Sincroniza antes de deshacer.',
  no_es_la_ultima: 'Solo se deshace la última tarjeta.',
  no_existe: 'Ese canje ya no está.',
  ya_deshecha: 'Ese canje ya se deshizo.',
};
