import type { AgendaItem117, OrdersProps117 } from './orderTypes117';
import { readBooking117 } from '../../../shared/src/domain/booking-fields117';
import { agreedOrder117, matchesAgreed117 } from '../../../shared/src/domain/booking117';
import { readCounterSaleLink117 } from '../../../shared/src/domain/counter-quote117';
import type { Fields } from '../../../shared/src/protocol/types';
import { readOrders, type OrderRecord } from './repository';
import { paymentSummary, type Payment } from './payments';
import { readPaymentChecks117 } from '../../../shared/src/domain/payment-review';
import { platformAgendaMeta117 } from '../../../shared/src/domain/platform-order117';

type OpLike = { opId?: string; op: { entity: string; kind?: string; entityId: string; fields: unknown } };
export const PAYMENT_REPLACED_CONFLICT_117 = 'Otra persona corrigió este pago primero. Revisa la fecha.';
export const PAYMENT_REVERSED_CONFLICT_117 = 'Otra persona anuló este pago primero. Revisa el saldo.';
export const ORDER_CHANGED_CONFLICT_117 = 'Otra persona cambió este pedido. Revisa los datos.';
export const PAYMENT_REVIEW_CONFLICT_117 = 'No se guardó tu revisión del pago. Otra persona cambió este pedido.';
/** The order trace lost the race, but the reversal or replacement carries the reason and the result (#550). */
export const PAYMENT_REVIEW_KEPT_CONFLICT_117 = 'Otra persona cambió este pedido. Tu revisión del pago quedó guardada en el pago.';
const ORDER_EDIT_CONFLICT_117 = (field: 'estado' | 'entrega' | 'nota'): string =>
  `No se guardó tu cambio en ${field}. Otra persona cambió este pedido.`;
const DELIVERY_CONFLICT_FIELDS = [
  'deliveryHistory', 'deliveredAt', 'deliveryCapturedAt', 'deliveryCapturedBy', 'receiverName', 'receiverRelation',
  'deliveryDate', 'deliveryTime', 'modality', 'shiftId', 'zoneId', 'address', 'addressRefs', 'recipientName',
  'recipientPhone', 'cardMessage',
] as const;
const NOTE_CONFLICT_FIELDS = ['cancelNote', 'cancelOutcome', 'notes'] as const;
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

function field(value: unknown, key: string): unknown { return typeof value === 'object' && value !== null && key in value ? (value as Record<string, unknown>)[key] : undefined; }
function str(value: unknown): string | null { return typeof value === 'string' ? value : null; }
function contactText(value: unknown): string { return typeof value === 'string' ? value : typeof value === 'object' && value !== null ? Object.values(value).filter((part): part is string => typeof part === 'string').join(' ') : ''; }
function norm(value: string): string { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function compact(value: string): string { return norm(value).replace(/[^a-z0-9]/g, ''); }
function safeNumber(value: number | bigint): number | null { if (typeof value === 'number') return Number.isSafeInteger(value) ? value : null; return value < MIN_SAFE || value > MAX_SAFE ? null : Number(value); }
const STAGES: Record<string, string> = {
  confirmado: 'Confirmado', en_produccion: 'En producción', listo: 'Listo', en_camino: 'En camino', entregado: 'Entregado', cancelado: 'Cancelado',
};
function stageKey(state: string): string { return norm(state).replace(/[\s-]+/g, '_'); }
function stageOf(state: string): string { return STAGES[stageKey(state)] ?? (state || 'Pendiente'); }
function isCancelled(order: OrderRecord): boolean { return stageOf(String(order.state)) === 'Cancelado'; }
function isDelivered(order: OrderRecord): boolean { return stageOf(String(order.state)) === 'Entregado'; }
function isActive(order: OrderRecord): boolean { return !isCancelled(order) && !isDelivered(order); }
function photoKey(fields: unknown): string | null {
  const raw = field(fields, 'imageKeys');
  if (typeof raw !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    const first: unknown = Array.isArray(parsed) ? parsed[0] : null;
    return typeof first === 'string' && /^[0-9a-f]{32}$/i.test(first) ? first : null;
  } catch { return null; }
}
function counterSaleMeta117(order: OrderRecord, quote: Fields): AgendaItem117['meta'] {
  const recipient = field(order.fields, 'recipientName');
  const buyer = typeof recipient === 'string' && recipient.trim().length > 0 ? recipient.trim() : 'Mostrador';
  return {
    buyer,
    channel: 'Mostrador',
    job: typeof quote.title === 'string' ? quote.title : order.description,
    zone: '',
    shift: '',
    driver: '',
    option: '',
    receivedBy: '',
    answeredAt: '',
    reason: '',
    surprise: false,
    extras: [],
  } as unknown as AgendaItem117['meta'];
}

function impacted(entry: OpLike, order: OrderRecord, paymentIds: ReadonlySet<string>): boolean {
  const { entity, entityId, fields } = entry.op;
  const current = field(entry, 'current');
  const quoteId = field(fields, 'quoteId');
  if (entity === 'order' && (entityId === order.id || (typeof quoteId === 'string' && quoteId.length > 0 && quoteId === order.quoteId) || field(current, 'id') === order.id)) return true;
  if ((entity === 'payment' || entity === 'payments') && (paymentIds.has(entityId) || entityId === order.id || field(fields, 'orderId') === order.id)) return true;
  if (['quote', 'quotation', 'sent', 'proposal', 'sentQuote'].includes(entity) && (entityId === order.quoteId || field(fields, 'proposal') === order.quoteId || field(fields, 'quoteId') === order.quoteId)) return true;
  return false;
}

export function paymentConflictNotice117(
  conflicts: readonly OpLike[],
  payments: readonly Payment[],
): { notice: string; conflictOpId: string } | null {
  for (const entry of conflicts) {
    const { entity, kind, fields } = entry.op;
    if (entity !== 'payment' || kind !== 'append') continue;
    const replaces = field(fields, 'replaces');
    const reverses = field(fields, 'reverses');
    if (typeof replaces !== 'string' && typeof reverses !== 'string') continue;
    // The notice names what the other person did to the original: voided it or corrected its date.
    const original = typeof replaces === 'string' ? replaces : reverses;
    const reversedFirst = payments.some((payment) => payment.reverses === original);
    const replacedFirst = payments.some((payment) => payment.replaces === original);
    const notice = typeof replaces === 'string'
      ? (reversedFirst && !replacedFirst ? PAYMENT_REVERSED_CONFLICT_117 : PAYMENT_REPLACED_CONFLICT_117)
      : (replacedFirst && !reversedFirst ? PAYMENT_REPLACED_CONFLICT_117 : PAYMENT_REVERSED_CONFLICT_117);
    const conflictOpId = typeof entry.opId === 'string' ? entry.opId : '';
    return { notice, conflictOpId };
  }
  for (const entry of conflicts) {
    if (entry.op.entity !== 'order') continue;
    return { notice: orderConflictNotice(entry.op.fields, payments), conflictOpId: typeof entry.opId === 'string' ? entry.opId : '' };
  }
  for (const entry of conflicts) {
    const { entity } = entry.op;
    if (!['quote', 'quotation', 'sent', 'proposal', 'sentQuote'].includes(entity)) continue;
    return { notice: ORDER_CHANGED_CONFLICT_117, conflictOpId: typeof entry.opId === 'string' ? entry.opId : '' };
  }
  return null;
}

function orderConflictNotice(fields: unknown, payments: readonly Payment[] = []): string {
  if (typeof fields === 'object' && fields !== null) {
    const keys = fields as Record<string, unknown>;
    if (NOTE_CONFLICT_FIELDS.some((key) => key in keys)) return ORDER_EDIT_CONFLICT_117('nota');
    if (DELIVERY_CONFLICT_FIELDS.some((key) => key in keys)) return ORDER_EDIT_CONFLICT_117('entrega');
    if ('state' in keys || 'stateHistory' in keys) return ORDER_EDIT_CONFLICT_117('estado');
    if ('paymentChecks117' in keys) return reviewKept(keys.paymentChecks117, payments) ? PAYMENT_REVIEW_KEPT_CONFLICT_117 : PAYMENT_REVIEW_CONFLICT_117;
  }
  return ORDER_CHANGED_CONFLICT_117;
}

/** A refused trace whose only news were voids or corrections already carried by their reversal or replacement. */
function reviewKept(raw: unknown, payments: readonly Payment[]): boolean {
  const checks = readPaymentChecks117(raw);
  if (!checks) return false;
  const closing = Object.entries(checks).filter(([, check]) => check.result === 'anulado' || check.result === 'corregido');
  return closing.length > 0 && closing.every(([id, check]) => payments.some((payment) =>
    (check.result === 'anulado' ? payment.reverses === id : payment.replaces === id) && payment.reviewIssue117 != null));
}

export async function readAgenda117(
  props: OrdersProps117,
  options: { includeHidden?: boolean } = {},
): Promise<AgendaItem117[]> {
  // #574 guard (session, store, author and permission) plus the catalog this screen was opened with.
  const ok = (): boolean => props.current() && props.port.current(props.ctx);
  if (!ok()) return [];
  const [records, failed, conflicts] = await Promise.all([
    props.port.deps.store.listRecords(), props.port.deps.store.listFailed(), props.port.deps.store.listConflicts(),
  ]);
  if (!ok()) return [];
  const { orders, payments, shifts, zones } = readOrders(records);
  const readablePaymentIds = new Set(payments.map((payment) => payment.id));
  const quotes = new Map<string, (typeof records)[number]['fields']>();
  const rawPaymentsByOrder = new Map<string, { id: string; fields: Fields }[]>();
  for (const record of records) {
    if (record.entity === 'quote' && !record.deleted) quotes.set(record.id, record.fields);
    if (record.entity === 'payment' && !record.deleted && readablePaymentIds.has(record.id)) {
      const orderId = field(record.fields, 'orderId');
      if (typeof orderId !== 'string' || orderId.length === 0) continue;
      const list = rawPaymentsByOrder.get(orderId);
      if (list) list.push({ id: record.id, fields: record.fields });
      else rawPaymentsByOrder.set(orderId, [{ id: record.id, fields: record.fields }]);
    }
  }
  const unreadablePaymentOrders = new Set(records.filter((record) => record.entity === 'payment' && !record.deleted && !readablePaymentIds.has(record.id)).map((record) => field(record.fields, 'orderId')).filter((id): id is string => typeof id === 'string'));
  const rows: AgendaItem117[] = [];
  for (const order of orders) {
    // #648: archivar o mandar a la Papelera saca el pedido de la Agenda sin tocar el registro canónico.
    if (!options.includeHidden && (order.archivedAt118 || order.binnedAt117)) continue;
    let meta: ReturnType<typeof readBooking117> = null;
    let size: string | undefined;
    if (order.origin === 'plataforma') {
      // Direct path: the frozen recipe and order data are enough; there is no quote to rebuild.
      meta = platformAgendaMeta117(order.fields, shifts, zones);
      if (!meta) continue;
    } else {
      const proposal = order.quoteId;
      const quote = proposal ? quotes.get(proposal) : undefined;
      if (order.fields.booking117 != null) {
        if (!quote) continue;
        // Reserved orders keep the strict booking117 + sent/accepted agreement requirement; arbitrary orders never enter here.
        const bookingMeta = readBooking117(order.fields.booking117);
        if (bookingMeta === null) continue;
        const agreed = agreedOrder117(quote, { workshop: props.ctx.data.workshop, proposal, session: props.ctx.data.sessionKey });
        if (agreed === null || !matchesAgreed117(order.fields, agreed)) continue;
        meta = bookingMeta;
        size = agreed.size;
      } else {
        if (!quote) continue;
        // P-129 counter sales keep their paired draft plus the sale marker; reversals restore it and cancel the order.
        const link = readCounterSaleLink117({
          quoteId: proposal, quoteFields: quote, orderId: order.id, orderFields: order.fields,
          payments: rawPaymentsByOrder.get(order.id) ?? [],
        });
        if (!link) continue;
        meta = counterSaleMeta117(order, quote);
      }
    }
    const ps = payments.filter((payment) => payment.orderId === order.id);
    const summary = paymentSummary(order.totalCents, ps);
    const paid = safeNumber(summary.paid);
    const balance = safeNumber(summary.balance);
    if (paid === null || balance === null) continue;
    const ids = new Set(ps.map((payment) => payment.id));
    const orderConflicts = conflicts.filter((entry) => impacted(entry, order, ids));
    const blocked = failed.some((entry) => impacted(entry, order, ids)) || orderConflicts.length > 0 || unreadablePaymentOrders.has(order.id);
    const conflictNotice = paymentConflictNotice117(orderConflicts, ps);
    const conflictOpIds = orderConflicts.flatMap((entry) => typeof entry.opId === 'string' && entry.opId !== '' ? [entry.opId] : []);
    rows.push({
      order, meta, payments: ps, paid, balance, turn: meta.shift || order.deliveryTime || '', stage: stageOf(String(order.state)),
      photoKey: photoKey(order.fields), blocked, ...(size === undefined ? {} : { size }),
      ...(conflictOpIds.length > 0 ? { conflictOpIds } : {}),
      ...(conflictNotice ? { notice: conflictNotice.notice, ...(conflictNotice.conflictOpId ? { conflictOpId: conflictNotice.conflictOpId } : {}) } : {}),
    });
  }
  return rows;
}

function addDays(day: string, amount: number): string {
  const [y, m, d] = day.split('-');
  if (!y || !m || !d) return day;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d) + amount));
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}
function dateText(day: string, today: string): string {
  const [y, m, d] = day.split('-');
  if (!y || !m || !d) return day;
  const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  const month = dt.toLocaleDateString('es-MX', { month: 'long', timeZone: 'UTC' });
  const weekday = dt.toLocaleDateString('es-MX', { weekday: 'long', timeZone: 'UTC' });
  return [day, `${d}/${m}/${y}`, `${Number(d)}/${Number(m)}/${y}`, `${Number(d)}/${Number(m)}/${y.slice(-2)}`, `${Number(d)} ${month}`, `${d} ${month}`, `${month} ${y}`, weekday, `${weekday} ${Number(d)} ${month}`, day === today ? 'hoy' : day === addDays(today, 1) ? 'mañana' : ''].join(' ');
}
function lineText(lines: readonly unknown[]): string {
  return lines.map((line) => [field(line, 'name'), field(line, 'description'), field(line, 'option'), field(line, 'label'), field(line, 'detail')].filter((value): value is string => typeof value === 'string').join(' ')).join(' ');
}
function matches(row: AgendaItem117, query: string, today: string): boolean {
  const text = norm(query).trim();
  if (!text) return true;
  const o = row.order, m = row.meta;
  const flat = norm([o.folio, o.description, o.origin, o.modality, o.state, o.deliveryDate, o.deliveryTime, o.createdAt, m.job, m.buyer, m.channel, m.zone, m.shift, m.driver, m.option, m.receivedBy, ...['address', 'recipient', 'recipientName', 'recipientPhone', 'receiverName', 'receiverRelation'].map((key) => contactText(field(o.fields, key))), lineText(o.lines), dateText(o.deliveryDate, today)].filter((value): value is string => typeof value === 'string' && value.length > 0).join(' '));
  const compactText = compact(text);
  if (!/^[0-9]{1,2}[-./]/.test(text) && compactText && [o.folio, m.job].some((value) => value && compact(value).includes(compactText))) return true;
  if (/^[a-z]+[0-9]*-?[0-9]+$/.test(text) && !flat.includes(text)) return false;
  return text.split(/\s+/).filter(Boolean).every((word) => {
    const date = word.match(/^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?$/);
    if (!date) return flat.includes(word);
    const dd = date[1] ?? '', mm = date[2] ?? '', yy = date[3];
    return dd !== '' && mm !== '' && o.deliveryDate.length >= 10 && Number(o.deliveryDate.slice(8, 10)) === Number(dd) && Number(o.deliveryDate.slice(5, 7)) === Number(mm) && (!yy || o.deliveryDate.slice(0, 4).endsWith(yy));
  });
}
function modeOk(row: AgendaItem117, mode: string, today: string): boolean {
  const o = row.order;
  if (mode === 'Por cobrar') return !isCancelled(o) && row.balance > 0;
  if (mode === 'Por entregar') return isActive(o);
  if (mode === 'Atrasados') return isActive(o) && o.deliveryDate < today;
  if (mode === 'Entregados') return !isCancelled(o) && isDelivered(o);
  if (mode === 'Cancelados') return isCancelled(o);
  return true;
}
export function filterAgenda117(rows: readonly AgendaItem117[], today: string, period: number, exact: string, query: string, mode: string): AgendaItem117[] {
  const tomorrow = addDays(today, 1), weekEnd = addDays(today, 6), useMode = !exact && period === 3;
  const result = rows.filter((row) => {
    const day = row.order.deliveryDate;
    const inPeriod = exact ? day === exact : period === 0 ? day === today : period === 1 ? day === tomorrow : period === 2 ? day >= today && day <= weekEnd : period === 3;
    return inPeriod && (!useMode || modeOk(row, mode, today)) && matches(row, query, today);
  });
  return result.sort((a, b) => ((isActive(a.order) ? 0 : 1) - (isActive(b.order) ? 0 : 1)) || a.order.deliveryDate.localeCompare(b.order.deliveryDate) || a.turn.localeCompare(b.turn));
}
