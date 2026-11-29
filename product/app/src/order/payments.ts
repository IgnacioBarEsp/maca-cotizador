import { validateRecord } from '../../../shared/src/domain/dictionary';
import { orderBalance, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import type { FailedOp, LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';

export interface Payment {
  id: string;
  orderId: string;
  amountCents: number;
  method: PaymentMethod;
  effectiveDate: string;
  createdAt: string;
  createdBy: string;
  note: string | null;
  reverses: string | null;
}

export const PAYMENT_NAMES: Record<PaymentMethod, string> = {
  efectivo: 'Efectivo', transferencia: 'Transferencia', deposito: 'Depósito', tarjeta: 'Tarjeta',
};

export function readPayments(records: LocalRecord[]): Payment[] {
  return records.flatMap(({ entity, id, fields, deleted }) => {
    if (entity !== 'payment' || deleted || validateRecord('payment', fields)) return [];
    return [{
      id, orderId: String(fields.orderId), amountCents: Number(fields.amountCents), method: fields.method as PaymentMethod,
      effectiveDate: String(fields.effectiveDate), createdAt: String(fields.createdAt), createdBy: String(fields.createdBy),
      note: typeof fields.note === 'string' ? fields.note : null, reverses: typeof fields.reverses === 'string' ? fields.reverses : null,
    }];
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function paymentSummary(totalCents: number, payments: readonly Payment[]) {
  const balance = orderBalance(totalCents, payments);
  return { balance, paid: totalCents - balance };
}

export function suggestedAdvance(cents: number, percent: number): number {
  return Number((BigInt(cents) * BigInt(percent) + 50n) / 100n);
}

interface PaymentInput { amountCents: number; method: PaymentMethod; effectiveDate: string; note?: string | null }

async function append(deps: CatalogDeps, orderId: string, input: PaymentInput, id: string, reverses: string | null = null) {
  const createdAt = deps.now();
  if (input.effectiveDate > localDate(new Date(createdAt))) throw new Error('Escribe la fecha en que recibiste el pago. No puede ser futura.');
  const fields: Fields = { ...input, note: input.note?.trim() || null, orderId, createdAt, createdBy: deps.author, reverses };
  if (validateRecord('payment', fields)) throw new Error('Revisa el importe, la fecha y la forma de pago.');
  await deps.engine.appendPayment(id, fields, async () => {
    const order = await deps.store.getRecord('order', orderId);
    if (!order || order.deleted) throw new Error('Este pedido ya no está disponible.');
    if (reverses) {
      const payments = readPayments(await deps.store.listRecords());
      if (payments.some((payment) => payment.reverses === reverses)) throw new Error('Ya se anuló este pago.');
    }
  });
  return true;
}

export function savePayment(deps: CatalogDeps, orderId: string, input: PaymentInput, id = deps.newId()) {
  return append(deps, orderId, input, id);
}

export function reversePayment(deps: CatalogDeps, payment: Payment) {
  if (payment.amountCents <= 0 || payment.reverses) throw new Error('Elige el pago original.');
  return append(deps, payment.orderId, {
    amountCents: -payment.amountCents, method: payment.method, effectiveDate: localDate(new Date(deps.now())),
  }, deps.newId(), payment.id);
}

export function paymentReviews(failed: FailedOp[]): FailedOp[] {
  return failed.filter(({ op, reason }) => op.entity === 'payment' && (reason === 'gone' || reason === 'unknown_order'));
}

export async function reconcilePayment(deps: CatalogDeps, failed: FailedOp, orderId: string, confirmed: boolean) {
  if (!confirmed) throw new Error('Confirma que este pago sigue pendiente de anotar.');
  const { op } = failed;
  if (Number(op.fields.amountCents) <= 0 || op.fields.reverses) {
    throw new Error('Revisa el pago original en el pedido correcto antes de anularlo.');
  }
  const id = op.opId;
  if (!await deps.store.getRecord('payment', id)) await savePayment(deps, orderId, {
    amountCents: Number(op.fields.amountCents), method: op.fields.method as PaymentMethod,
    effectiveDate: String(op.fields.effectiveDate), note: typeof op.fields.note === 'string' ? op.fields.note : null,
  }, id);
  await deps.engine.discardFailed(id);
  return true;
}
