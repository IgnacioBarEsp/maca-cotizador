import type { Fields } from '../protocol/types';
import { Rational } from './rational';

export const ORDER_STATES = ['pendiente_anticipo', 'confirmado', 'en_produccion', 'listo', 'en_camino', 'entregado', 'cancelado'] as const;
export type OrderState = (typeof ORDER_STATES)[number];
export const ORDER_ORIGINS = ['propio', 'mostrador', 'plataforma'] as const;
export const DELIVERY_MODES = ['recoleccion', 'envio'] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];
export const PAYMENT_METHODS = ['efectivo', 'transferencia', 'deposito', 'tarjeta'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const CANCEL_OUTCOMES = ['credito', 'reembolso', 'ninguno'] as const;
export type CancelOutcome = (typeof CANCEL_OUTCOMES)[number];

export interface StateChange {
  from: OrderState;
  to: OrderState;
  at: string;
  by: string;
  reason?: string | null;
}

export interface DeliveryEvent {
  deliveredAt: string;
  deliveryCapturedAt: string;
  deliveryCapturedBy: string;
  receiverName: string | null;
  receiverRelation: string | null;
}

export function deliveryEvent(fields: Fields): DeliveryEvent | null {
  const { deliveredAt, deliveryCapturedAt, deliveryCapturedBy, receiverName, receiverRelation } = fields;
  if (typeof deliveredAt !== 'string' || typeof deliveryCapturedAt !== 'string' || typeof deliveryCapturedBy !== 'string') return null;
  return { deliveredAt, deliveryCapturedAt, deliveryCapturedBy,
    receiverName: typeof receiverName === 'string' ? receiverName : null,
    receiverRelation: typeof receiverRelation === 'string' ? receiverRelation : null };
}

export function deliveriesOf(fields: Fields): DeliveryEvent[] {
  if (typeof fields.deliveryHistory === 'string') return JSON.parse(fields.deliveryHistory) as DeliveryEvent[];
  const first = deliveryEvent(fields);
  return first ? [first] : [];
}

export const ORDER_LABELS: Record<OrderState, string> = {
  pendiente_anticipo: 'Falta anticipo',
  confirmado: 'Confirmado',
  en_produccion: 'Armando',
  listo: 'Listo para recoger',
  en_camino: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

export function orderLabel(state: OrderState, modality: DeliveryMode): string {
  return state === 'listo' && modality === 'envio' ? 'Listo, falta enviarlo' : ORDER_LABELS[state];
}

export function nextOrderState(state: OrderState, modality: DeliveryMode): OrderState | undefined {
  switch (state) {
    case 'pendiente_anticipo': return 'confirmado';
    case 'confirmado': return 'en_produccion';
    case 'en_produccion': return 'listo';
    case 'listo': return modality === 'envio' ? 'en_camino' : 'entregado';
    case 'en_camino': return modality === 'envio' ? 'entregado' : undefined;
    default: return undefined;
  }
}

export function correctionStates(from: OrderState, modality: DeliveryMode): OrderState[] {
  if (from === 'cancelado') return [];
  return ORDER_STATES.slice(0, ORDER_STATES.indexOf(from)).filter((state) => state !== 'en_camino' || modality === 'envio');
}

export function orderTransition(from: OrderState, to: OrderState, modality: DeliveryMode): 'forward' | 'correction' | null {
  if (nextOrderState(from, modality) === to || (to === 'cancelado' && from !== 'entregado' && from !== 'cancelado')) return 'forward';
  return correctionStates(from, modality).includes(to) ? 'correction' : null;
}

export function orderBalance(
  totalCents: number,
  payments: readonly { id?: string; amountCents: number; replaces?: string | null; reverses?: string | null }[],
): bigint {
  const replaced = new Set(payments.flatMap((payment) => typeof payment.replaces === 'string' ? [payment.replaces] : []));
  return payments.reduce(
    (balance, payment) => payment.id && replaced.has(payment.id) ? balance : balance - BigInt(payment.amountCents),
    BigInt(totalCents),
  );
}

/** One frozen line at a time; grouping and the supplies screen belong to the post-pilot change. */
export function recipeQuantity(line: { qty: string; measure: 'unidad' | 'paquete'; unitsPerPackage: number; recipeUnit: string }) {
  const quantity = Rational.fromDecimal(line.qty);
  return { unit: line.recipeUnit, quantity: line.measure === 'unidad' ? quantity : quantity.mul(Rational.of(line.unitsPerPackage)) };
}

export interface AgendaPosition {
  deliveryDate: string;
  shiftId?: string | null;
  deliveryTime?: string | null;
}

export function compareDelivery(a: AgendaPosition, b: AgendaPosition, shifts: readonly string[]): number {
  const shift = (id: string | null | undefined) => {
    const index = id ? shifts.indexOf(id) : -1;
    return index < 0 ? shifts.length : index;
  };
  return a.deliveryDate.localeCompare(b.deliveryDate)
    || shift(a.shiftId) - shift(b.shiftId)
    || (a.deliveryTime || '24:00').localeCompare(b.deliveryTime || '24:00');
}

export function orderQuoteSnapshot(quote: Fields): Fields {
  return {
    description: quote.title ?? null,
    lines: quote.lines ?? null,
    clientId: quote.clientId ?? null,
    modelId: quote.modelId ?? null,
    variantId: quote.variantId ?? null,
    imageKeys: quote.imageKeys ?? null,
    ...(quote.imageNotes != null && { imageNotes: quote.imageNotes }),
    itemsCents: quote.finalPriceCents ?? null,
  };
}

export function reversalMatches(reversal: Fields, original: Fields): boolean {
  return typeof original.amountCents === 'number' && original.amountCents > 0
    && !original.reverses && original.orderId === reversal.orderId && reversal.amountCents === -original.amountCents;
}
