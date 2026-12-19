// Payment review rules shared by the web app and the Worker (#550). Payments stay append-only; the review metadata lives
// in order.paymentChecks117. A payment may be flagged, confirmed, voided through a reversal, or replaced on a corrected date.
// The reversal or the replacement also carries the reason and the result (reviewIssue117, reviewResult117), so a review
// stays resolved even when the order trace of the same batch is lost to a conflict.

import { localDate, SHOP_TIME_ZONE } from './quote';

export const PAYMENT_ISSUES = ['rechazado', 'duplicado', 'fecha_incorrecta'] as const;
export type PaymentIssue = (typeof PAYMENT_ISSUES)[number];

export const PAYMENT_ISSUE_LABELS: Record<PaymentIssue, string> = {
  rechazado: 'Rechazado',
  duplicado: 'Duplicado',
  fecha_incorrecta: 'Fecha incorrecta',
};

/** The only error a corrected payment date may produce (the text the florist reads). */
export const PAYMENT_CORRECT_DATE_ERROR = 'Elige una fecha distinta que ya haya pasado.';

export const PAYMENT_CHECK_RESULTS = ['verificado', 'anulado', 'corregido'] as const;
export type PaymentCheckResult117 = (typeof PAYMENT_CHECK_RESULTS)[number];

export interface PaymentCheck117 {
  issue: PaymentIssue;
  by: string;
  at: string;
  result?: PaymentCheckResult117;
  resolvedAt?: string;
  resolvedBy?: string;
}

export type PaymentChecks117 = Record<string, PaymentCheck117>;

export const PAYMENT_CHECKS_117_MAX_BYTES = 8 * 1024;
const PAYMENT_CHECK_KEYS = ['issue', 'by', 'at', 'result', 'resolvedAt', 'resolvedBy'] as const;
const ISO_INSTANT = /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?Z$/;

function plainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function realInstant(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const match = ISO_INSTANT.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

/** Shape of order.paymentChecks117: review metadata only, never money fields. Returns an error suffix or null. */
export function paymentChecks117Problem(parsed: unknown): string | null {
  if (!plainObject(parsed)) return 'objeto';
  for (const [paymentId, entry] of Object.entries(parsed)) {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(paymentId)) return 'pago';
    if (!plainObject(entry)) return 'entrada';
    if (Object.keys(entry).some((key) => !(PAYMENT_CHECK_KEYS as readonly string[]).includes(key))) return 'campo';
    if (paymentIssueKey(entry.issue) === null) return 'issue';
    if (typeof entry.by !== 'string' || entry.by.trim().length === 0 || entry.by.length > 120) return 'by';
    if (!realInstant(entry.at)) return 'at';
    if (entry.result !== undefined && !(PAYMENT_CHECK_RESULTS as readonly unknown[]).includes(entry.result)) return 'result';
    if (entry.resolvedAt !== undefined && !realInstant(entry.resolvedAt)) return 'resolvedAt';
    if (entry.resolvedBy !== undefined && (typeof entry.resolvedBy !== 'string' || entry.resolvedBy.trim().length === 0 || entry.resolvedBy.length > 120)) return 'resolvedBy';
  }
  return null;
}

export function paymentChecks117Check(value: unknown): string | null {
  if (typeof value !== 'string') return 'json';
  if (new TextEncoder().encode(value).length > PAYMENT_CHECKS_117_MAX_BYTES) return 'tamaño';
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return 'json';
  }
  return paymentChecks117Problem(parsed);
}

export function readPaymentChecks117(raw: unknown): PaymentChecks117 | null {
  if (paymentChecks117Check(raw) !== null) return null;
  return JSON.parse(raw as string) as PaymentChecks117;
}

function norm(value: string): string {
  return value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s-]+/g, '_');
}

/** Accepts the canonical key or the label shown in the app, returning the canonical key or null. */
export function paymentIssueKey(value: unknown): PaymentIssue | null {
  if (typeof value !== 'string') return null;
  const key = norm(value);
  if (key === 'rechazado' || key === 'rechazada') return 'rechazado';
  if (key === 'duplicado' || key === 'duplicada') return 'duplicado';
  if (key === 'fecha_incorrecta' || key === 'fecha' || key === 'fecha_incorrecta_') return 'fecha_incorrecta';
  return (PAYMENT_ISSUES as readonly string[]).includes(key) ? key as PaymentIssue : null;
}

export function paymentIssueLabel(value: unknown): string | null {
  const key = paymentIssueKey(value);
  return key ? PAYMENT_ISSUE_LABELS[key] : null;
}

export function paymentReviewAllowed(
  current: { workshop: string; revision: number },
  change: { workshop: string; revision: number },
): boolean {
  return current.workshop === change.workshop && current.revision === change.revision;
}

function validDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const parsed = new Date(`${day}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day;
}

function shopClock(instant: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: SHOP_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(instant);
}

/** datetime-local in the shop's wall clock; returns null for an impossible or malformed value. */
function shopDateTime(value: string): Date | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match || !validDay(match[1] ?? '')) return null;
  const day = match[1] ?? '';
  const clock = `${match[2]}:${match[3]}`;
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(clock)) return null;
  const seconds = match[4] ?? '00';
  for (const offset of ['-06:00', '-05:00']) {
    const instant = new Date(`${day}T${clock}:${seconds}${offset}`);
    if (Number.isFinite(instant.getTime()) && localDate(instant) === day && shopClock(instant) === clock) return instant;
  }
  return null;
}

/**
 * A corrected date has to be in the past and on another day than the original payment. Both date-only values and
 * datetime-local values are accepted; invalid, future or equal inputs all produce the single house message.
 */
export function correctPaymentDateError(value: string, originalDate: string, now: Date): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || !Number.isFinite(now.getTime())) return PAYMENT_CORRECT_DATE_ERROR;
  const originalDay = typeof originalDate === 'string' ? originalDate.slice(0, 10) : '';
  let day: string;
  let instant: Date | null = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    day = text;
    if (!validDay(day)) return PAYMENT_CORRECT_DATE_ERROR;
    // A date without a clock stands for that whole day: it has passed only when the shop is already on a later day.
    if (day >= localDate(now)) return PAYMENT_CORRECT_DATE_ERROR;
  } else {
    instant = shopDateTime(text);
    if (!instant) return PAYMENT_CORRECT_DATE_ERROR;
    if (instant.getTime() >= now.getTime()) return PAYMENT_CORRECT_DATE_ERROR;
    day = localDate(instant);
  }
  if (day === originalDay) return PAYMENT_CORRECT_DATE_ERROR;
  return null;
}

export function normalizeCorrectedDate(value: string): string {
  const text = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const instant = shopDateTime(text);
  return instant ? localDate(instant) : text.slice(0, 10);
}

/** Results a reversal (anulado) or a replacement (corregido) carries on the new payment itself. */
export const PAYMENT_CLOSE_RESULTS = ['anulado', 'corregido'] as const;
export type PaymentCloseResult117 = (typeof PAYMENT_CLOSE_RESULTS)[number];

/** What the resolution helper needs from a payment: the reversal or replacement that closed it, and its review. */
export interface ClosingPayment117 {
  id: string;
  createdAt: string;
  createdBy: string;
  reverses?: string | null;
  replaces?: string | null;
  reviewIssue117?: unknown;
}

/**
 * The review of a payment as the florist reads it: the order trace, completed by the reversal or replacement that closed
 * the payment. When the order trace was lost to a conflict (or never written), the closing payment still says «anulado»
 * or «corregido» with its own reason, author and instant; an open mark on a closed payment reads as resolved.
 */
export function paymentResolution117(
  checks: PaymentChecks117,
  paymentId: string,
  payments: readonly ClosingPayment117[],
): PaymentCheck117 | null {
  const check = checks[paymentId] ?? null;
  const closer = payments.find((entry) => entry.reverses === paymentId) ?? payments.find((entry) => entry.replaces === paymentId);
  if (!closer) return check;
  const result: PaymentCloseResult117 = closer.reverses === paymentId ? 'anulado' : 'corregido';
  const own = paymentIssueKey(closer.reviewIssue117);
  if (check && check.result === result) return own && own !== check.issue ? { ...check, issue: own } : check;
  const issue = own ?? (check ? paymentIssueKey(check.issue) : null);
  if (!issue) return check;
  return {
    issue,
    by: check?.by ?? closer.createdBy,
    at: check?.at ?? closer.createdAt,
    result,
    resolvedAt: closer.createdAt,
    resolvedBy: closer.createdBy,
  };
}
