// Web v1.17 payment review (#550). Payments stay append-only; review metadata lives on the order in
// paymentChecks117. Voiding reuses the existing reversal entry; a date correction is one new payment carrying replaces.
// Both new payments also carry the reason and the result, so the review survives a conflict on the order trace.

import { orderBalance, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import {
  PAYMENT_CORRECT_DATE_ERROR,
  PAYMENT_ISSUE_LABELS,
  PAYMENT_ISSUES,
  correctPaymentDateError,
  normalizeCorrectedDate,
  paymentChecks117Check,
  paymentIssueKey,
  paymentIssueLabel,
  paymentResolution117,
  readPaymentChecks117,
  type PaymentCheck117,
  type PaymentChecks117,
  type PaymentIssue,
} from '../../../shared/src/domain/payment-review';
import type { CatalogDeps } from '../catalog/repository';
import { formatMoney, formatShopDate, formatShopTime } from '../catalog/format';
import { PAYMENT_NAMES, paymentFields, readPayments, type Payment } from './payments';
import type { OrderRecord } from './repository';

export type PaymentReviewReason117 = PaymentIssue;

export interface PaymentReviewItem117 {
  order: OrderRecord;
  payment: Payment;
}

export interface PaymentReviewOrder117 {
  order: OrderRecord;
  payments?: readonly Payment[];
  payment?: Payment;
  workshop?: string;
  meta?: { workshop?: string; buyer?: string; [key: string]: unknown };
}

export interface ReviewReasonOption117 {
  value: PaymentIssue;
  label: string;
}

export const REVIEW_REASONS_117: readonly ReviewReasonOption117[] = PAYMENT_ISSUES.map((value) => ({
  value,
  label: PAYMENT_ISSUE_LABELS[value],
}));
export const PAYMENT_REVIEW_REASONS_117 = REVIEW_REASONS_117;
export const REASON_TEXTS_117: Record<PaymentIssue, string> = PAYMENT_ISSUE_LABELS;
export const REASON_TEXTS = REASON_TEXTS_117;
export { PAYMENT_CORRECT_DATE_ERROR };

export function reasonText117(reason: unknown): string {
  return paymentIssueLabel(reason) ?? (typeof reason === 'string' ? reason : '');
}
export const reasonText = reasonText117;

export function isReason(x: unknown): x is PaymentIssue {
  return paymentIssueKey(x) !== null;
}

export function paymentChecks117Of(order: Pick<OrderRecord, 'fields'> | null | undefined): PaymentChecks117 {
  return readPaymentChecks117(order?.fields?.paymentChecks117) ?? {};
}

/**
 * The review of one payment. With the order's payments it also reads the reversal or replacement that closed it, so a
 * payment voided or corrected while the order trace was lost to a conflict still reads as resolved, with its reason.
 */
export function paymentCheck117(
  order: Pick<OrderRecord, 'fields'> | null | undefined,
  paymentId: string,
  payments?: readonly Payment[],
): PaymentCheck117 | null {
  const checks = paymentChecks117Of(order);
  return payments ? paymentResolution117(checks, paymentId, payments) : checks[paymentId] ?? null;
}

export function paymentReason117(
  order: Pick<OrderRecord, 'fields'> | null | undefined,
  paymentId: string,
  payments?: readonly Payment[],
): PaymentIssue | null {
  const check = paymentCheck117(order, paymentId, payments);
  return check && check.result === undefined ? paymentIssueKey(check.issue) : null;
}

export function paymentReasonLabel117(
  order: Pick<OrderRecord, 'fields'> | null | undefined,
  paymentId: string,
  payments?: readonly Payment[],
): string | null {
  const key = paymentReason117(order, paymentId, payments);
  return key ? PAYMENT_ISSUE_LABELS[key] : null;
}

/** «Pago anulado · Motivo: Duplicado.» / «Pago corregido con una fecha nueva.»: the outcome and its reason, when known. */
export function paymentOutcomeText117(
  order: Pick<OrderRecord, 'fields'> | null | undefined,
  paymentId: string,
  payments: readonly Payment[],
): string | null {
  const check = paymentCheck117(order, paymentId, payments);
  if (!check || (check.result !== 'anulado' && check.result !== 'corregido')) return null;
  const label = paymentIssueLabel(check.issue);
  const outcome = check.result === 'anulado' ? 'Pago anulado' : 'Pago corregido con una fecha nueva';
  // «Fecha incorrecta» is the reason of every correction; saying it after the outcome repeats it.
  if (check.result === 'corregido' && check.issue === 'fecha_incorrecta') return `${outcome}.`;
  return label ? `${outcome} · Motivo: ${label}.` : `${outcome}.`;
}

function isOrderRecord(value: unknown): value is OrderRecord {
  return typeof value === 'object' && value !== null
    && typeof (value as { id?: unknown }).id === 'string'
    && typeof (value as { totalCents?: unknown }).totalCents === 'number'
    && typeof (value as { state?: unknown }).state === 'string';
}

/**
 * Marked payments that still wait for review: the order has a paymentChecks117 entry without a result, the payment is
 * positive, not reversed and not itself replaced, and the order is not cancelled. A replacement P' can be reviewed again.
 */
export function reviewList117(
  orders: readonly unknown[],
  paymentsOrWorkshop?: readonly Payment[] | string,
  maybeWorkshop?: string,
): PaymentReviewItem117[] {
  const sharedPayments = typeof paymentsOrWorkshop === 'string' ? undefined : paymentsOrWorkshop;
  const workshop = typeof paymentsOrWorkshop === 'string' ? paymentsOrWorkshop : maybeWorkshop;
  const sources: Array<{ order: OrderRecord; payments: readonly Payment[]; workshop?: string }> = [];

  for (const raw of orders ?? []) {
    if (!raw || typeof raw !== 'object') continue;
    const record = raw as Record<string, unknown>;
    const nested = record.order;
    if (isOrderRecord(nested)) {
      const explicit = record.payment as Payment | undefined;
      const list = Array.isArray(record.payments)
        ? record.payments as Payment[]
        : explicit
          ? [explicit]
          : sharedPayments?.filter((payment) => payment.orderId === nested.id) ?? [];
      const meta = record.meta as { workshop?: string } | undefined;
      sources.push({
        order: nested,
        payments: list,
        workshop: typeof record.workshop === 'string' ? record.workshop : meta?.workshop,
      });
      continue;
    }
    if (isOrderRecord(raw)) {
      const own = Array.isArray((raw as unknown as { payments?: Payment[] }).payments)
        ? (raw as unknown as { payments: Payment[] }).payments
        : sharedPayments?.filter((payment) => payment.orderId === raw.id) ?? [];
      sources.push({
        order: raw,
        payments: own,
        workshop: typeof record.workshop === 'string' ? record.workshop : undefined,
      });
    }
  }

  const result: PaymentReviewItem117[] = [];
  for (const source of sources) {
    const { order, payments } = source;
    if (order.state === 'cancelado') continue;
    if (workshop && source.workshop && source.workshop !== workshop) continue;
    const checks = paymentChecks117Of(order);
    const reversed = new Set(payments.map((payment) => payment.reverses).filter((id): id is string => typeof id === 'string'));
    const replaced = new Set(payments.map((payment) => payment.replaces).filter((id): id is string => typeof id === 'string'));
    for (const payment of payments) {
      if (!payment || typeof payment.id !== 'string') continue;
      if (payment.reverses || payment.amountCents <= 0) continue;
      // A reversal or replacement closes the review even when the order trace still reads open (lost to a conflict).
      if (reversed.has(payment.id) || replaced.has(payment.id)) continue;
      const check = paymentResolution117(checks, payment.id, payments);
      if (!check || paymentIssueKey(check.issue) === null) continue;
      if (check.result !== undefined) continue;
      result.push({ order, payment });
    }
  }
  return result;
}

export function correctDateError117(value: string, originalDate: string, now: Date = new Date()): string | null {
  return correctPaymentDateError(value, originalDate, now);
}
export const validateCorrectDate117 = correctDateError117;

/** Balance due after voiding `target`, computed with the shared order balance (a reversal entry). */
export function balanceAfterVoid117(
  order: Pick<OrderRecord, 'totalCents'> | number,
  payments: readonly Payment[],
  target: Payment | string,
): bigint {
  const total = typeof order === 'number' ? order : order.totalCents;
  const id = typeof target === 'string' ? target : target.id;
  const current = orderBalance(total, payments);
  const payment = typeof target === 'string' ? payments.find((entry) => entry.id === id) : target;
  if (!payment) return current;
  if (payment.reverses || payment.amountCents <= 0) return current;
  if (payments.some((entry) => entry.reverses === id || entry.replaces === id)) return current;
  return orderBalance(total, [...payments, { amountCents: -payment.amountCents }]);
}

export function balanceAfterVoidText117(
  order: Pick<OrderRecord, 'totalCents'> | number,
  payments: readonly Payment[],
  target: Payment | string,
): string {
  return formatMoney(balanceAfterVoid117(order, payments, target));
}

export function paymentDateText117(payment: Pick<Payment, 'effectiveDate' | 'createdAt'>, now: Date = new Date()): string {
  return `${formatShopDate(payment.effectiveDate, now)} · ${formatShopTime(payment.createdAt)}`;
}

export function paymentMethodText117(method: PaymentMethod | string): string {
  return (PAYMENT_NAMES as Record<string, string>)[method] ?? String(method);
}

async function originalPayment(deps: CatalogDeps, order: OrderRecord, payment: Payment): Promise<void> {
  if (payment.reverses || payment.amountCents <= 0) throw new Error('Elige el pago original.');
  const orderNow = await deps.store.getRecord('order', order.id);
  if (!orderNow || orderNow.deleted) throw new Error('Este pedido ya no está disponible.');
  const payments = readPayments(await deps.store.listRecords());
  if (payments.some((entry) => entry.reverses === payment.id)) throw new Error('Ya se anuló este pago.');
  if (payments.some((entry) => entry.replaces === payment.id)) throw new Error('Ya se corrigió este pago.');
}

async function writeCheck(
  deps: CatalogDeps,
  orderId: string,
  paymentId: string,
  entry: PaymentCheck117,
  beforeCommit?: () => Promise<void>,
): Promise<void> {
  const record = await deps.store.getRecord('order', orderId);
  if (!record || record.deleted) throw new Error('Este pedido ya no está disponible.');
  const current = readPaymentChecks117(record.fields.paymentChecks117) ?? {};
  const next = JSON.stringify({ ...current, [paymentId]: entry });
  if (paymentChecks117Check(next)) throw new Error('Revisa el pago antes de guardar.');
  await deps.engine.update('order', orderId, { paymentChecks117: next }, undefined, undefined, beforeCommit);
}

async function updateCheckResult(
  deps: CatalogDeps,
  orderId: string,
  paymentId: string,
  result: 'verificado' | 'anulado' | 'corregido',
  beforeCommit?: () => Promise<void>,
): Promise<boolean> {
  const record = await deps.store.getRecord('order', orderId);
  if (!record || record.deleted) throw new Error('Este pedido ya no está disponible.');
  const current = readPaymentChecks117(record.fields.paymentChecks117) ?? {};
  const previous = current[paymentId];
  if (!previous) return false;
  if (previous.result === result) return false;
  await writeCheck(deps, orderId, paymentId, { ...previous, result, resolvedAt: deps.now(), resolvedBy: deps.author }, beforeCommit);
  return true;
}

export async function markPayment117(
  deps: CatalogDeps,
  order: OrderRecord,
  payment: Payment,
  reason: unknown,
  beforeCommit?: () => Promise<void>,
): Promise<true> {
  const key = paymentIssueKey(reason);
  if (!key) throw new Error('Elige qué quieres revisar.');
  await originalPayment(deps, order, payment);
  const record = await deps.store.getRecord('order', order.id);
  if (!record || record.deleted) throw new Error('Este pedido ya no está disponible.');
  const previous = (readPaymentChecks117(record.fields.paymentChecks117) ?? {})[payment.id];
  const by = previous && previous.result === undefined ? previous.by : deps.author;
  await writeCheck(deps, order.id, payment.id, { issue: key, by, at: deps.now() }, beforeCommit);
  return true;
}
export const issuePayment117 = markPayment117;

export async function confirmPayment117(
  deps: CatalogDeps,
  order: OrderRecord,
  payment: Payment,
  beforeCommit?: () => Promise<void>,
): Promise<true> {
  await originalPayment(deps, order, payment);
  await updateCheckResult(deps, order.id, payment.id, 'verificado', beforeCommit);
  return true;
}
export const resolvePayment117 = confirmPayment117;

/** Writes the result of a void on the order check when one exists (direct voids of unmarked payments have none). */
export async function recordVoidResult117(deps: CatalogDeps, orderId: string, paymentId: string): Promise<boolean> {
  return updateCheckResult(deps, orderId, paymentId, 'anulado');
}

/**
 * The order trace of a void or a correction and the reason the closing payment carries. A reason chosen now wins over an
 * open mark (the florist picked it in the confirmation); a resolved entry keeps its mark, as the Worker requires, and the
 * chosen reason still travels on the reversal.
 */
async function resolvedCheckPatch(
  deps: CatalogDeps,
  orderId: string,
  paymentId: string,
  result: 'anulado' | 'corregido',
  reason?: unknown,
): Promise<{ next: string; issue: PaymentIssue }> {
  const record = await deps.store.getRecord('order', orderId);
  if (!record || record.deleted) throw new Error('Este pedido ya no está disponible.');
  const current = readPaymentChecks117(record.fields.paymentChecks117) ?? {};
  const previous = current[paymentId];
  const chosen = paymentIssueKey(reason);
  const now = deps.now();
  let entry: PaymentCheck117;
  let issue: PaymentIssue;
  if (previous) {
    const open = previous.result === undefined;
    entry = { ...previous, ...(open && chosen ? { issue: chosen } : {}), result, resolvedAt: now, resolvedBy: deps.author };
    issue = chosen ?? previous.issue;
  } else {
    if (!chosen) throw new Error(result === 'anulado' ? 'Elige el motivo de la anulación.' : 'Elige el motivo de la corrección.');
    issue = chosen;
    entry = {
      issue, by: deps.author, at: now, result, resolvedAt: now, resolvedBy: deps.author,
    };
  }
  const next = JSON.stringify({ ...current, [paymentId]: entry });
  if (paymentChecks117Check(next)) throw new Error('Revisa el pago antes de guardar.');
  return { next, issue };
}

export async function voidPayment117(
  deps: CatalogDeps,
  order: OrderRecord,
  payment: Payment,
  reason?: unknown,
  beforeCommit?: () => Promise<void>,
  reversalId: string = deps.newId(),
): Promise<true> {
  await originalPayment(deps, order, payment);
  const orderCheck = await resolvedCheckPatch(deps, order.id, payment.id, 'anulado', reason);
  const now = deps.now();
  const fields = paymentFields({
    amountCents: -payment.amountCents,
    method: payment.method,
    effectiveDate: localDate(new Date(now)),
  }, payment.orderId, deps.author, now, payment.id, null, { issue: orderCheck.issue, result: 'anulado' });
  await deps.engine.appendPaymentWithOrder117(reversalId, fields, order.id, { paymentChecks117: orderCheck.next }, async () => {
    await originalPayment(deps, order, payment);
    if (beforeCommit) await beforeCommit();
  });
  return true;
}

export async function correctPaymentDate117(
  deps: CatalogDeps,
  order: OrderRecord,
  payment: Payment,
  value: string,
  beforeCommit?: () => Promise<void>,
): Promise<true> {
  const error = correctPaymentDateError(value, payment.effectiveDate, new Date(deps.now()));
  if (error) throw new Error(error);
  await originalPayment(deps, order, payment);
  // The corrected day goes in effectiveDate (balance, agenda and reports read it); createdAt stays the real capture now.
  const effectiveDate = normalizeCorrectedDate(value);
  const replacementId = deps.newId();
  // A payment without a mark leaves the same trace as a marked one: «Fecha incorrecta», resolved as corregido.
  const orderCheck = await resolvedCheckPatch(deps, order.id, payment.id, 'corregido', 'fecha_incorrecta');
  const fields = paymentFields({
    amountCents: payment.amountCents,
    method: payment.method,
    effectiveDate,
    note: payment.note ?? undefined,
  }, payment.orderId, deps.author, deps.now(), null, payment.id, { issue: orderCheck.issue, result: 'corregido' });
  await deps.engine.appendPaymentWithOrder117(replacementId, fields, order.id, { paymentChecks117: orderCheck.next }, async () => {
    await originalPayment(deps, order, payment);
    if (beforeCommit) await beforeCommit();
  });
  return true;
}
export const replacePaymentDate117 = correctPaymentDate117;
