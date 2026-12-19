import { validateRecord } from '../../../shared/src/domain/dictionary';
import { orderBalance, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import type { Conflict, FailedOp, LocalRecord } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import { paymentIssueKey, type PaymentCloseResult117, type PaymentIssue } from '../../../shared/src/domain/payment-review';
import { formatMoney, formatShopDate } from '../catalog/format';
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
  replaces?: string | null;
  /** #550: the reason a reversal or replacement closed a reviewed payment with, kept on the new payment itself. */
  reviewIssue117?: PaymentIssue | null;
  reviewResult117?: PaymentCloseResult117 | null;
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
      replaces: typeof fields.replaces === 'string' ? fields.replaces : null,
      ...(fields.reviewIssue117 != null ? {
        reviewIssue117: paymentIssueKey(fields.reviewIssue117),
        reviewResult117: fields.reviewResult117 === 'anulado' || fields.reviewResult117 === 'corregido' ? fields.reviewResult117 as PaymentCloseResult117 : null,
      } : {}),
    }];
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function paymentSummary(totalCents: number, payments: readonly Payment[]) {
  const balance = orderBalance(totalCents, payments);
  return { balance, paid: BigInt(totalCents) - balance };
}

export function suggestedAdvance(cents: number, percent: number): number {
  return Number((BigInt(cents) * BigInt(percent) + 50n) / 100n);
}

export interface PaymentInput {
  amountCents: number; method: PaymentMethod; effectiveDate: string; note?: string | null;
}

export type AdvanceReceipt =
  | { received: false }
  | { received: true; amountCents: number; method: PaymentMethod | null; effectiveDate: string };

/** Only an explicit receipt creates a movement. paymentFields checks the date against the capture instant. */
export function reservationPayment(receipt: AdvanceReceipt): PaymentInput | undefined {
  if (!receipt.received) return undefined;
  const { amountCents, method, effectiveDate } = receipt;
  if (!method) throw new Error('Elige la forma de pago.');
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) throw new Error('Escribe el importe del anticipo.');
  return { amountCents, method, effectiveDate };
}

export function paymentFields(
  input: PaymentInput, orderId: string, author: string, createdAt: string, reverses: string | null = null, replaces: string | null = null,
  review?: { issue: PaymentIssue; result: PaymentCloseResult117 },
): Fields {
  if (input.effectiveDate > localDate(new Date(createdAt))) throw new Error('Escribe la fecha en que recibiste el pago. No puede ser futura.');
  const fields: Fields = {
    amountCents: input.amountCents, method: input.method, effectiveDate: input.effectiveDate,
    note: input.note?.trim() || null, orderId, createdAt, createdBy: author, reverses, ...(replaces ? { replaces } : {}),
    ...(review ? { reviewIssue117: review.issue, reviewResult117: review.result } : {}),
  };
  if (validateRecord('payment', fields)) throw new Error('Revisa el importe, la fecha y la forma de pago.');
  return fields;
}

export const CANCELLED_TAKES_NO_PAYMENT = 'El pedido está cancelado. No se anota otro pago.';

async function append(deps: CatalogDeps, orderId: string, input: PaymentInput, id: string, reverses: string | null = null, reviewedBalance?: bigint, beforeCommit?: () => Promise<void>) {
  const fields = paymentFields(input, orderId, deps.author, deps.now(), reverses);
  await deps.engine.appendPayment(id, fields, async () => {
    const order = await deps.store.getRecord('order', orderId);
    if (!order || order.deleted) throw new Error('Este pedido ya no está disponible.');
    // Lote 1, V2: a cancelled order takes no new payment; a reversal of an earlier one still goes through.
    if (!reverses && order.fields.state === 'cancelado') throw new Error(CANCELLED_TAKES_NO_PAYMENT);
    if (reverses || reviewedBalance !== undefined) {
      const payments = readPayments(await deps.store.listRecords());
      if (reverses && payments.some((payment) => payment.reverses === reverses)) throw new Error('Ya se anuló este pago.');
      if (reverses && payments.some((payment) => payment.replaces === reverses)) throw new Error('Ya se corrigió este pago.');
      const total = order.fields.totalCents;
      if (reviewedBalance !== undefined && (typeof total !== 'number' || !Number.isSafeInteger(total)
        || orderBalance(total, payments.filter((payment) => payment.orderId === orderId)) !== reviewedBalance)) {
        throw new Error('El saldo cambió. Revisa el importe antes de guardar.');
      }
    }
    if (beforeCommit) await beforeCommit();
  });
  return true;
}

export function savePayment(deps: CatalogDeps, orderId: string, input: PaymentInput, id = deps.newId(), reviewedBalance?: bigint, beforeCommit?: () => Promise<void>) {
  return append(deps, orderId, input, id, null, reviewedBalance, beforeCommit);
}

export function reversePayment(deps: CatalogDeps, payment: Payment, beforeCommit?: () => Promise<void>, id = deps.newId()) {
  if (payment.amountCents <= 0 || payment.reverses) throw new Error('Elige el pago original.');
  return append(deps, payment.orderId, {
    amountCents: -payment.amountCents, method: payment.method, effectiveDate: localDate(new Date(deps.now())),
  }, id, payment.id, undefined, beforeCommit);
}

/**
 * What the florist tried to save, as she would say it: «$350.00, del 8 de diciembre, en efectivo» (#262). A refused
 * payment names these three, so she can tell which one it was without opening anything.
 */
export function paymentAttempt(fields: Fields, now: Date): string {
  const cents = Number(fields.amountCents);
  const amount = Number.isSafeInteger(cents) ? formatMoney(Math.abs(cents)) : null;
  const date = typeof fields.effectiveDate === 'string' && fields.effectiveDate ? `del ${formatShopDate(fields.effectiveDate, now)}` : null;
  const name = PAYMENT_NAMES[fields.method as PaymentMethod];
  return [amount, date, name ? `en ${name.toLowerCase()}` : null].filter(Boolean).join(', ');
}

/** A date after today: the account refuses it, so the review asks for the day it was received (#262). */
export function futurePaymentDate(fields: Fields, now: Date): boolean {
  return typeof fields.effectiveDate === 'string' && fields.effectiveDate > localDate(now);
}

/**
 * A reversal cancels a payment: it has `reverses`, or a negative amount. Refused, it took nothing away, so it is never
 * announced as a payment that «no se sumó» (revisión nube 262a, m3); `reversalOutcome` says what is left (N3).
 */
export function isReversal(fields: Fields): boolean {
  return (typeof fields.reverses === 'string' && fields.reverses.trim() !== '') || Number(fields.amountCents) < 0;
}

/**
 * What a refused reversal left behind, true for each reason (re-revisión nube 262a, N3). Only `reversal_mismatch` keeps
 * the original payment in the account; with `unknown_payment` the account never had it, and with `gone` or
 * `unknown_order` the order is not there. Any other reason says nothing about the original, so nothing is claimed.
 */
export function reversalOutcome(reason: string | undefined): string {
  switch (reason) {
    case 'reversal_mismatch': return 'el pago original sigue contando';
    case 'unknown_payment': return 'tu cuenta no tiene el pago que anulaba';
    case 'gone':
    case 'unknown_order': return 'tu cuenta no tiene ese pedido';
    default: return '';
  }
}

/** The line under a payment that waits in «Pagos por revisar»: why it is there, in her words (#262). */
export function paymentReviewLine(entry: Pick<PaymentReviewEntry, 'fields' | 'rejectedOrder' | 'reason'>, now: Date): string {
  if (entry.rejectedOrder) return `Es el anticipo de ${entry.rejectedOrder.folio} · ${entry.rejectedOrder.description}. Recupera ese pedido y anótalo en el nuevo.`;
  if (isReversal(entry.fields)) {
    const outcome = reversalOutcome(entry.reason);
    return outcome ? `Esta anulación no se aplicó: ${outcome}.` : 'Esta anulación no se aplicó. Revisa los pagos del pedido antes de anular otra vez.';
  }
  if (futurePaymentDate(entry.fields, now)) return 'No se sumó porque la fecha es futura. Al revisarlo, elige el día en que lo recibiste.';
  return 'No se sumó al pedido. Revisa si ya se anotó antes de elegir uno.';
}

/**
 * Payments already in the account with the same amount, day and method (#262). When two phones got the same refusal,
 * one may have captured it again already; the review says so before she captures it, and never blocks her.
 */
export function similarPayments(fields: Fields, payments: readonly Payment[], exceptIds: readonly string[] = []): Payment[] {
  const cents = Number(fields.amountCents);
  if (!Number.isSafeInteger(cents) || cents <= 0) return [];
  const reversed = new Set(payments.map((payment) => payment.reverses).filter((id): id is string => typeof id === 'string'));
  const replaced = new Set(payments.map((payment) => payment.replaces).filter((id): id is string => typeof id === 'string'));
  return payments.filter((payment) => payment.amountCents === cents && payment.method === fields.method
    && payment.effectiveDate === fields.effectiveDate && !payment.reverses && !reversed.has(payment.id)
    && !replaced.has(payment.id) && !exceptIds.includes(payment.id));
}

/** «Ya hay un pago igual en D1-0007 · Ramo ficticio. Revisa que no sea el mismo antes de anotarlo.» (#262) */
export function similarNotice(similar: readonly Payment[], orders: readonly { id: string; folio: string; description: string }[]): string {
  const where = similar.map((payment) => {
    const order = orders.find((item) => item.id === payment.orderId);
    return order ? `${order.folio} · ${order.description}` : null;
  }).filter((text): text is string => text !== null);
  const place = where.length > 0 ? ` en ${where.join(' y en ')}` : ' en tu cuenta';
  return `Ya hay ${similar.length === 1 ? 'un pago igual' : 'pagos iguales'}${place}. Revisa que no sea el mismo antes de anotarlo.`;
}

export interface RecoveredPaymentInfo {
  orderId: string;
  paymentId: string;
  amountCents: number;
  effectiveDate: string;
}

export interface PaymentReviewEntry {
  opId: string;
  paymentId: string;
  fields: Fields;
  trace: 'failed' | 'conflict';
  reason?: string;
  recoveredOrderId: string | null;
  recoveredPayment: RecoveredPaymentInfo | null;
  collisionPending: boolean;
  /** The deposit of an order that waits in «Pedidos por revisar»: settling it never removes that capture. */
  rejectedOrder?: { folio: string; description: string };
}

export type ReconcileResult =
  | { status: 'saved'; orderId: string }
  | ({ status: 'already_recorded' } & RecoveredPaymentInfo);

function paymentFromRecord(record: LocalRecord | Conflict['current'] | null | undefined): RecoveredPaymentInfo | null {
  if (!record || record.deleted || record.entity !== 'payment') return null;
  const orderId = typeof record.fields.orderId === 'string' && record.fields.orderId ? record.fields.orderId : null;
  if (!orderId) return null;
  const amountCents = Number(record.fields.amountCents);
  const effectiveDate = typeof record.fields.effectiveDate === 'string' ? record.fields.effectiveDate : '';
  return { orderId, paymentId: record.id, amountCents, effectiveDate };
}

function resolveRecoveredPayment(
  record: LocalRecord | Conflict['current'] | null | undefined,
  candidateIds: readonly string[],
  payments: readonly Payment[],
): RecoveredPaymentInfo | null {
  const fromRecord = paymentFromRecord(record);
  if (fromRecord) return fromRecord;
  const found = payments.find((entry) => candidateIds.includes(entry.id));
  return found
    ? { orderId: found.orderId, paymentId: found.id, amountCents: found.amountCents, effectiveDate: found.effectiveDate }
    : null;
}

function isPaymentCollision(entity: EntityName, reason?: string): boolean {
  return (entity === 'payment' && reason === 'id_in_use') || (entity === 'order' && reason === 'payment_id_in_use');
}

/**
 * An order this phone saved and the account never took: its quote was deleted or the partner answered it otherwise, or
 * the server found a problem. The order stays whole for «Recuperar en una cotización» (F-16), instead of leaving only a
 * loose payment or nothing. An order the account has, or whose payment is the one in question, is not lost.
 */
export function isRejectedOrder({ op, reason, record }: FailedOp): boolean {
  return op.entity === 'order' && op.kind === 'create' && (reason === 'gone' || !record)
    && reason !== 'payment_id_in_use' && reason !== 'missing_order_payment' && !validateRecord('order', op.fields);
}

export function paymentReviews(failed: FailedOp[], conflicts: Conflict[] = [], payments: readonly Payment[] = []): PaymentReviewEntry[] {
  return [
    ...failed.flatMap((entry): PaymentReviewEntry[] => {
      const { op, reason, record } = entry;
      if (op.initialPayment) {
        const paymentId = op.initialPayment.id;
        const recoveredPayment = resolveRecoveredPayment(record, [paymentId, op.opId], payments);
        const rejected = isRejectedOrder(entry);
        // Once it is in an order, or that write has its own review, only the capture is left.
        if (rejected && (recoveredPayment || failed.some((other) => other.op.entity === 'payment' && other.op.entityId === op.opId))) return [];
        return [{
          opId: op.opId,
          paymentId,
          fields: op.initialPayment.fields,
          trace: 'failed',
          reason,
          recoveredOrderId: recoveredPayment?.orderId ?? null,
          recoveredPayment,
          collisionPending: isPaymentCollision(op.entity, reason) && !recoveredPayment,
          ...(rejected && { rejectedOrder: { folio: String(op.fields.folio ?? ''), description: String(op.fields.description ?? '') } }),
        }];
      }
      // #262 (M2): any payment the account refused waits here, invalid ones included: the engine already buried it.
      if (op.entity === 'payment') {
        const paymentId = op.entityId;
        const recoveredPayment = resolveRecoveredPayment(record, [paymentId, op.opId], payments);
        return [{
          opId: op.opId,
          paymentId,
          fields: op.fields,
          trace: 'failed',
          reason,
          recoveredOrderId: recoveredPayment?.orderId ?? null,
          recoveredPayment,
          collisionPending: isPaymentCollision(op.entity, reason) && !recoveredPayment,
        }];
      }
      return [];
    }),
    ...conflicts.flatMap(({ op, current }): PaymentReviewEntry[] => {
      if (!op.initialPayment) return [];
      const paymentId = op.initialPayment.id;
      const recoveredPayment = resolveRecoveredPayment(current, [paymentId, op.opId], payments);
      return [{
        opId: op.opId,
        paymentId,
        fields: op.initialPayment.fields,
        trace: 'conflict',
        recoveredOrderId: recoveredPayment?.orderId ?? null,
        recoveredPayment,
        collisionPending: false,
      }];
    }),
  ];
}

async function clearReviewEntry(deps: CatalogDeps, { trace, opId, rejectedOrder }: PaymentReviewEntry) {
  if (rejectedOrder) return;
  if (trace === 'failed') await deps.engine.discardFailed(opId);
  else await deps.store.clearConflict(opId);
}

const inFlightReconciles = new WeakMap<object, Map<string, Promise<ReconcileResult>>>();

function inflightFor(engine: object): Map<string, Promise<ReconcileResult>> {
  let map = inFlightReconciles.get(engine);
  if (!map) {
    map = new Map();
    inFlightReconciles.set(engine, map);
  }
  return map;
}

async function clearIfOrderPresent(deps: CatalogDeps, review: PaymentReviewEntry, originalOrderId: string) {
  const originalOrder = await deps.store.getRecord('order', originalOrderId);
  if (originalOrder && !originalOrder.deleted) {
    await clearReviewEntry(deps, review);
  }
}

export function reconcilePayment(
  deps: CatalogDeps, review: PaymentReviewEntry, orderId: string, confirmed: boolean,
  /** The day she wrote when the refused one was in the future (#262); otherwise the captured day stays. */
  effectiveDate?: string,
): Promise<ReconcileResult> {
  const inflight = inflightFor(deps.engine);
  const key = review.opId;
  const pending = inflight.get(key);
  if (pending) return pending;

  const work = (async (): Promise<ReconcileResult> => {
    const { opId, paymentId, fields, recoveredPayment, collisionPending } = review;
    if (recoveredPayment) {
      await clearIfOrderPresent(deps, review, recoveredPayment.orderId);
      return { status: 'already_recorded', ...recoveredPayment };
    }
    const candidateIds = paymentId === opId ? [paymentId] : [paymentId, opId];
    const outcome = await deps.engine.reconcilePaymentWrite(candidateIds, opId, async () => {
      if (collisionPending) {
        throw new Error('Este pago ya existe en tu cuenta. Actualiza tus pedidos para ver en cuál quedó.');
      }
      if (!confirmed) throw new Error('Confirma que este pago sigue pendiente de anotar.');
      if (Number(fields.amountCents) <= 0 || fields.reverses) {
        throw new Error('Revisa el pago original en el pedido correcto antes de anularlo.');
      }
      const order = await deps.store.getRecord('order', orderId);
      if (!order || order.deleted) throw new Error('Este pedido ya no está disponible.');
      // Lote 1 (Astra B3): the destination is checked inside the write, so a cancellation that arrives while she
      // reviews stops it like a new payment (append). The refused payment stays in review.
      if (order.fields.state === 'cancelado') throw new Error(CANCELLED_TAKES_NO_PAYMENT);
      return paymentFields({
        amountCents: Number(fields.amountCents),
        method: fields.method as PaymentMethod,
        effectiveDate: effectiveDate ?? String(fields.effectiveDate),
        note: typeof fields.note === 'string' ? fields.note : null,
      }, orderId, deps.author, deps.now());
    });
    if (outcome.status === 'already_recorded') {
      const canonical = paymentFromRecord(outcome.record) ?? {
        orderId: String(outcome.record.fields.orderId),
        paymentId: outcome.record.id,
        amountCents: Number(outcome.record.fields.amountCents),
        effectiveDate: String(outcome.record.fields.effectiveDate),
      };
      await clearIfOrderPresent(deps, review, canonical.orderId);
      return { status: 'already_recorded', ...canonical };
    }
    await clearReviewEntry(deps, review);
    return { status: 'saved', orderId };
  })();

  inflight.set(key, work);
  return work.finally(() => {
    if (inflight.get(key) === work) inflight.delete(key);
  });
}
