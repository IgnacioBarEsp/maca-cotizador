// Las cuentas de «Apartar» (#416, pasos 7 a 9), sin React: lo que se va eligiendo, qué falta en cada paso, cuánto se
// anota y qué se guarda. El anticipo prometido no cambia con el envío: el envío solo se suma a lo que falta.
import { addDays } from '../../../shared/src/domain/quote';
import type { DeliveryMode, PaymentMethod } from '../../../shared/src/domain/order';
import { formatMoney, formatShopClockTime, parseMoney } from '../catalog/format';
import { reservationPayment, suggestedAdvance } from '../order/payments';
import { offeredShifts, type DeliveryInput, type OrderRecord } from '../order/repository';

export type AdvanceMode = 'sugerido' | 'todo' | 'otro';

/** Todo lo que se elige al apartar; vive fuera de las pantallas para que «atrás» no borre nada. */
export interface ReserveDraft {
  date: string | null;
  modality: DeliveryMode;
  shiftId: string | null;
  time: string;
  address: string;
  refs: string;
  recipient: string;
  pickupName: string;
  phone: string;
  zoneId: string | null;
  shipping: string;
  card: string;
  /** Nadie responde por ella: sin tocar es `null` y no deja apartar. */
  received: boolean | null;
  mode: AdvanceMode;
  /** Importe que se vio al elegir «Todo». El total puede cambiar al volver a Entrega. */
  allCents: number | null;
  other: string;
  method: PaymentMethod | null;
  /** El día que se mostró o eligió cuando se indicó que llegó el dinero. */
  paidOn: string | null;
}

export const NEW_RESERVE: ReserveDraft = {
  date: null, modality: 'recoleccion', shiftId: null, time: '', address: '', refs: '', recipient: '', pickupName: '', phone: '', zoneId: null, shipping: '', card: '',
  received: null, mode: 'sugerido', allCents: null, other: '', method: null, paidOn: null,
};

type Agenda = Parameters<typeof offeredShifts>[0];

/** Cuántos pedidos hay ya en cada día; los cancelados no cuentan. */
export function ordersPerDay(orders: readonly Pick<OrderRecord, 'state' | 'deliveryDate'>[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { state, deliveryDate } of orders) if (state !== 'cancelado') counts[deliveryDate] = (counts[deliveryDate] ?? 0) + 1;
  return counts;
}

/** «5:30 pm», «5 pm» y «17:30» se guardan como 17:30; lo que no es una hora da `null`. */
export function parseClock(text: string): string | null {
  const match = /^(\d{1,2})(?::(\d{2}))?\s*(?:([ap])\.?\s*m\.?)?$/i.exec(text.trim());
  if (!match) return null;
  const [, hourText, minutes, half] = match;
  let hour = Number(hourText);
  if (half) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (half.toLowerCase() === 'p' ? 12 : 0);
  } else if (!minutes) return null;
  return hour > 23 || Number(minutes ?? 0) > 59 ? null : `${String(hour).padStart(2, '0')}:${minutes ?? '00'}`;
}

export const clockHint = (text: string): string => {
  const time = parseClock(text);
  return time ? `A las ${formatShopClockTime(time)}` : 'Por ejemplo, 5:30 pm';
};

export interface ReserveSummary {
  total: number;
  suggested: number;
  /** Lo que se anota si ya lo recibió; 0 si todavía no. */
  advance: number;
  /** Lo que queda por cobrar, nunca menos de 0 (lo de más es saldo a favor de la clienta). */
  balance: number;
}

export const shippingCents = (draft: Pick<ReserveDraft, 'modality' | 'shipping'>): number | null =>
  draft.modality === 'envio' && draft.shipping.trim() ? parseMoney(draft.shipping) : 0;

export function reserveSummary(draft: ReserveDraft, priceCents: number, depositPercent: number): ReserveSummary {
  const total = priceCents + (shippingCents(draft) ?? 0);
  const suggested = suggestedAdvance(priceCents, depositPercent);
  const other = draft.other.trim() ? parseMoney(draft.other) : null;
  const chosen = draft.mode === 'sugerido' ? suggested : draft.mode === 'todo' ? draft.allCents ?? 0 : Math.max(0, other ?? 0);
  const advance = draft.received ? chosen : 0;
  return { total, suggested, advance, balance: Math.max(0, total - advance) };
}

/** «Falta $520.00» mientras se deba algo; «Pagado» con el total cuando no. */
export function reserveFooter(summary: ReserveSummary): { label: string; figure: string; money: 'falta' | 'pagado' } {
  return summary.balance > 0
    ? { label: 'Falta', figure: formatMoney(summary.balance), money: 'falta' }
    : { label: 'Pagado', figure: formatMoney(summary.total), money: 'pagado' };
}

export function dateGap(draft: ReserveDraft, today: string): string | null {
  if (!draft.date) return 'Elige el día';
  return draft.date < today ? 'Ese día ya pasó' : null;
}

export function deliveryGap(draft: ReserveDraft, agenda: Agenda): string | null {
  if (draft.modality !== 'envio') return draft.time.trim() && !parseClock(draft.time) ? 'Revisa la hora' : null;
  const shifts = draft.date ? offeredShifts(agenda, draft.date) : [];
  return shifts.length === 0 ? 'Ese día no hay envíos'
    : !shifts.some(({ id }) => id === draft.shiftId) ? 'Elige el turno'
    : !draft.address.trim() ? 'Escribe la calle'
    : shippingCents(draft) === null ? 'Revisa el costo del envío'
    : null;
}

export function depositGap(draft: ReserveDraft, summary: ReserveSummary, needsConfirm: boolean): string | null {
  if (draft.received === null) return 'Di si ya lo recibiste';
  if (!draft.received) return null;
  return summary.advance <= 0 ? 'Escribe cuánto recibiste'
    : needsConfirm ? 'Confirma la cantidad de más'
    : draft.method === null ? 'Elige cómo pagó'
    : null;
}

/** Con 0 % pactado no hay anticipo que esperar: el pedido queda confirmado y la razón es esa, no una inventada. */
export const NO_DEPOSIT_AGREED = 'La cotización no pide anticipo';

export function deliveryInput(draft: ReserveDraft, summary: ReserveSummary): DeliveryInput {
  const delivery = draft.modality === 'envio';
  const recipient = delivery ? draft.recipient : draft.pickupName;
  return {
    modality: draft.modality,
    deliveryDate: draft.date ?? '',
    deliveryTime: delivery ? undefined : parseClock(draft.time) ?? undefined,
    shiftId: delivery ? draft.shiftId ?? undefined : undefined,
    zoneId: delivery ? draft.zoneId ?? undefined : undefined,
    shippingCents: shippingCents(draft) ?? 0,
    address: delivery ? draft.address : undefined,
    addressRefs: delivery ? draft.refs : undefined,
    recipientName: recipient,
    recipientPhone: delivery ? draft.phone : undefined,
    cardMessage: draft.card,
    pickupByOther: !delivery && recipient.trim() !== '',
    advanceReason: !draft.received && summary.suggested <= 0 ? NO_DEPOSIT_AGREED : undefined,
    payment: reservationPayment(draft.received
      ? { received: true, amountCents: summary.advance, method: draft.method, effectiveDate: draft.paidOn ?? '' }
      : { received: false }),
  };
}

/** Hasta un año: más allá es casi siempre un mes de más. */
export const lastDay = (today: string): string => addDays(today, 365);
