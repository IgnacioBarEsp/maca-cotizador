// P-52 (lote 4, variante A de Fable): the pure part of «Apartar pedido»: quick dates, what is paid today, what stays owed
// and the one footer action, with the reason it is off. No React here, so every rule is tested on its own.
import { localDate } from '../../../shared/src/domain/quote';
import { formatMoney } from '../catalog/format';
import type { PaymentMethod } from '../../../shared/src/domain/order';
import { reservationPayment, suggestedAdvance } from '../order/payments';
import type { DeliveryInput } from '../order/repository';

export type AdvanceMode = 'sugerido' | 'todo' | 'otro' | 'ninguno';

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** «Hoy 15 dic», «Mañana 16 dic» and «Jue 17 dic», counted from the shop's day (not the phone's). */
export function quickDates(now: Date): { date: string; label: string }[] {
  const [year = 0, month = 1, day = 1] = localDate(now).split('-').map(Number);
  return [0, 1, 2].map((offset) => {
    const at = new Date(Date.UTC(year, month - 1, day + offset));
    const date = at.toISOString().slice(0, 10);
    const name = offset === 0 ? 'Hoy' : offset === 1 ? 'Mañana' : WEEKDAYS[at.getUTCDay()];
    return { date, label: `${name} ${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]}` };
  });
}

export interface ReserveSummary {
  total: number;
  suggested: number;
  /** Amount to record if receipt is confirmed, or 0 without an advance. */
  advance: number;
  /** What stays owed after the deposit, never below 0 (an overpayment is the client's credit). */
  balance: number;
}

export function reserveSummary({ priceCents, shippingCents, depositPercent, mode, otherCents }: {
  priceCents: number; shippingCents: number; depositPercent: number; mode: AdvanceMode; otherCents: number | null;
}): ReserveSummary {
  const total = priceCents + shippingCents;
  const suggested = suggestedAdvance(priceCents, depositPercent);
  const advance = mode === 'sugerido' ? suggested : mode === 'todo' ? total : mode === 'otro' ? Math.max(0, otherCents ?? 0) : 0;
  return { total, suggested, advance, balance: Math.max(0, total - advance) };
}

/** The standard footer (E5): «Faltará $X» while something stays owed, «Quedará pagado $total» when nothing does. */
export function reserveFooter(summary: ReserveSummary): { label: string; figure: string; money: 'falta' | 'pagado' } {
  return summary.balance > 0
    ? { label: 'Faltará', figure: formatMoney(summary.balance), money: 'falta' }
    : { label: 'Quedará pagado', figure: formatMoney(summary.total), money: 'pagado' };
}

export interface ReserveGaps {
  noPrice: boolean;
  paused: boolean;
  noDate: boolean;
  badDate: boolean;
  pastDate: boolean;
  noShift: boolean;
  noAddress: boolean;
  badShipping: boolean;
  badAmount: boolean;
  /** Con anticipo sugerido de 0 % no hay opción elegida de inicio: la florista elige (QA, m2 del #408). */
  noAdvanceChoice: boolean;
  confirmExtra: boolean;
  noReason: boolean;
  noMethod: boolean;
}

/** The single exit changes its name with the money (Fable): «Apartar con $520.00» or «Apartar sin anticipo». */
export function reserveAction(summary: ReserveSummary, gaps: ReserveGaps): { label: string; reason: string | null } {
  // Con 0 % y nada elegido dice solo «Apartar»: «sin anticipo» nombraría una opción que nadie eligió (QA, n5 del #408).
  const label = summary.advance > 0 ? 'Apartar con ' + formatMoney(summary.advance) : gaps.noAdvanceChoice ? 'Apartar' : 'Apartar sin anticipo';
  const reason = gaps.noPrice ? 'La cotización no tiene precio.'
    : gaps.paused ? 'Los pedidos están en pausa.'
    : gaps.noDate ? 'Elige la fecha de entrega para apartar el pedido.'
    : gaps.badDate ? 'Escribe la fecha como 8 de diciembre.'
    : gaps.pastDate ? 'Elige una fecha de entrega de hoy en adelante.'
    : gaps.noShift ? 'Elige el turno de envío.'
    : gaps.noAddress ? 'Escribe el domicilio de entrega.'
    : gaps.badShipping ? 'Revisa el costo del envío.'
    : gaps.noAdvanceChoice ? 'Elige el anticipo para apartar.'
    : gaps.badAmount ? 'Escribe el importe del anticipo.'
    : gaps.confirmExtra ? 'Confirma el importe de más.'
    : gaps.noReason ? 'Escribe el motivo para apartar sin anticipo.'
    : gaps.noMethod ? 'Elige la forma de pago.'
    : null;
  return { label, reason };
}

// Keep the calendar check and conversion input independent of the screen.
export function isValidCalendarDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function buildCleanDeliveryInput({
  input, hasCard, shippingAmount, withoutAdvance, paid, method, effectiveDate,
}: {
  input: DeliveryInput;
  hasCard: boolean;
  shippingAmount: number | null;
  withoutAdvance: boolean;
  paid: number | null;
  method: PaymentMethod | null;
  effectiveDate: string;
}): DeliveryInput {
  const shippingOrder = input.modality === 'envio';
  return {
    modality: input.modality,
    deliveryDate: input.deliveryDate,
    deliveryTime: input.deliveryTime,
    shiftId: shippingOrder ? input.shiftId : undefined,
    zoneId: shippingOrder ? input.zoneId : undefined,
    shippingCents: shippingOrder ? (shippingAmount ?? 0) : 0,
    address: shippingOrder ? input.address : undefined,
    addressRefs: shippingOrder ? input.addressRefs : undefined,
    recipientName: input.recipientName,
    recipientPhone: shippingOrder ? input.recipientPhone : undefined,
    cardMessage: hasCard ? input.cardMessage : undefined,
    pickupByOther: !shippingOrder && input.pickupByOther === true,
    advanceReason: withoutAdvance ? input.advanceReason : undefined,
    payment: reservationPayment(withoutAdvance ? { received: false }
      : { received: true, amountCents: paid ?? 0, method, effectiveDate }),
  };
}
