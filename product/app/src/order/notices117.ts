// Avisos del taller (P-130 · F-24 · v1.17). Lista derivada de la sesión autorizada, sin datos ni operaciones nuevas.
// La campana y la bandeja leen esta misma lista. El descarte vive en este navegador por cuenta y taller y solo guarda
// el ID estable del aviso y la huella de su versión: nunca nombres, correos, importes ni direcciones.
import { can, type AccountEntry, type AccountRights } from '../../../shared/src/domain/accounts';
import { agreedOrder117, matchesAgreed117 } from '../../../shared/src/domain/booking117';
import { readBooking117 } from '../../../shared/src/domain/booking-fields117';
import type { Material } from '../../../shared/src/domain/catalog';
import type { Dates547 } from '../../../shared/src/domain/dates117';
import { paymentIssueLabel } from '../../../shared/src/domain/payment-review';
import { addDays, type QuoteReference, type QuoteSnapshotLine, type QuoteStatus } from '../../../shared/src/domain/quote';
import { readPaired117 } from '../../../shared/src/domain/paired-quote117';
import { readSentFields117 } from '../../../shared/src/domain/sent-fields117';
import type { Conflict, FailedOp } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { formatMoney } from '../catalog/format';
import type { QuoteRecord } from '../quote/repository';
import { draftStaleLines } from '../quote/repository';
import { alerts547 } from './dateRules117';
import { paymentCheck117, reviewList117 } from './paymentReview117';
import { paymentSummary, type Payment } from './payments';
import type { OrderRecord } from './repository';

export const NOTICE_GROUPS117 = [
  { id: 'pedidos', title: 'Pedidos y apartados' },
  { id: 'cobros', title: 'Cobros' },
  { id: 'cotizaciones', title: 'Cotizaciones' },
  { id: 'fechas', title: 'Fechas y recordatorios' },
  { id: 'personas', title: 'Personas del taller' },
] as const;

export type NoticeGroup117 = (typeof NOTICE_GROUPS117)[number]['id'];

export type NoticeKind117 =
  | 'vencido'
  | 'falta-apartar'
  | 'hoy'
  | 'manana'
  | 'resumen'
  | 'entregado-por-cobrar'
  | 'pago-por-revisar'
  | 'borrador-con-cambio'
  | 'fecha'
  | 'solicitud';

export type NoticeTarget117 =
  | { kind: 'order'; orderId: string }
  | { kind: 'quotes'; quoteId?: string }
  | { kind: 'review'; orderId?: string; paymentId?: string }
  | { kind: 'dates' }
  | { kind: 'people'; uid?: string }
  | { kind: 'agenda' };

export interface WorkshopNotice117 {
  /** Identidad estable del aviso: no cambia entre recargas ni al cambiar su texto. */
  id: string;
  /** Huella opaca de los datos relevantes: si cambia, un descarte anterior deja de ocultarlo. */
  version: string;
  group: NoticeGroup117;
  kind: NoticeKind117;
  title: string;
  detail: string;
  target: NoticeTarget117;
  /** Solo los pedidos vencidos elegibles cuentan como atrasados. */
  late: boolean;
}

export interface NoticeRights117 {
  pedidos: boolean;
  quotes: boolean;
  admin: boolean;
  dates: boolean;
  people: boolean;
}

/** Permisos existentes: pedidos y pagos piden `pedidos`; cotizaciones no piden permiso; fechas y solicitudes, administración. */
export function noticeRights117(linkedCode: string | null | undefined, account: AccountRights | null | undefined): NoticeRights117 {
  if (linkedCode === null) {
    return { pedidos: true, quotes: true, admin: true, dates: true, people: true };
  }
  const verified = linkedCode !== undefined && account != null ? account : null;
  const admin = verified?.role === 'admin';
  return {
    pedidos: verified !== null && can(verified, 'pedidos'),
    quotes: true,
    admin,
    dates: admin,
    people: admin,
  };
}

const GROUP_ORDER: Record<NoticeGroup117, number> = { pedidos: 0, cobros: 1, cotizaciones: 2, fechas: 3, personas: 4 };
const KIND_ORDER: Record<NoticeKind117, number> = {
  vencido: 0,
  'falta-apartar': 1,
  hoy: 2,
  manana: 3,
  resumen: 4,
  'entregado-por-cobrar': 0,
  'pago-por-revisar': 1,
  'borrador-con-cambio': 0,
  fecha: 0,
  solicitud: 0,
};

/** FNV-1a de 32 bits por dos semillas: huella estable y opaca, sin PII recuperable. */
export function noticeVersion117(value: unknown): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  let a = 2166136261;
  let b = 2246822519;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    a = Math.imul(a ^ code, 16777619);
    b = Math.imul(b ^ code, 3266489917);
  }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}

function groupTitle117(group: NoticeGroup117): string {
  return NOTICE_GROUPS117.find((entry) => entry.id === group)?.title ?? group;
}

export function noticeGroupTitle117(group: NoticeGroup117): string {
  return groupTitle117(group);
}

/** Orden v1.17: grupos fijos y, dentro de Pedidos, vencido → falta apartar → hoy → mañana → resumen. */
export function sortNotices117(notices: readonly WorkshopNotice117[]): WorkshopNotice117[] {
  return notices
    .map((notice, index) => ({ notice, index }))
    .sort((left, right) =>
      GROUP_ORDER[left.notice.group] - GROUP_ORDER[right.notice.group]
      || KIND_ORDER[left.notice.kind] - KIND_ORDER[right.notice.kind]
      || left.index - right.index)
    .map(({ notice }) => notice);
}

export interface Notices117Input {
  workshop: string;
  sessionKey?: string;
  today: string;
  linkedCode: string | null;
  /** Cuenta de la sesión actual, ya comprobada contra `session.author`. */
  account: AccountRights | null;
  /** Falso cuando no hay sesión publicada (carga, bloqueo o cambio de cuenta). */
  active?: boolean;
  orders?: readonly OrderRecord[];
  payments?: readonly Payment[];
  quotes?: readonly NoticeQuote117[];
  /** Campos crudos de cotización, tal como los guarda la sesión (incluye sent117, draft117, answer117, imageKeys e imageNotes). */
  quoteFields?: ReadonlyMap<string, Fields>;
  /** UID de la sesión actual: las cotizaciones crudas v1.17 solo se publican para su autora. */
  author?: string;
  materials?: readonly Material[];
  failed?: readonly FailedOp[];
  conflicts?: readonly Conflict[];
  dates?: Dates547 | null;
  people?: readonly AccountEntry[] | null;
  /** `account.pending` ya autorizado de administración, solo como respaldo mientras Personas carga. */
  pendingRequests?: number;
}

/** La cotización presentada puede conservar sus campos crudos para la regla de Acuerdo de Agenda. */
export type NoticeQuote117 = QuoteRecord & { fields?: Fields };
export type EligibleQuoteSource117 = Fields | NoticeQuote117 | QuoteRecord;

export interface NoticeQuoteContext117 {
  workshop: string;
  sessionKey: string;
  /** UID de la sesión actual; si se conoce, la cotización cruda debe pertenecerle. */
  author?: string;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function optionalText117(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function jsonArray117<T>(value: unknown): T[] | null {
  if (typeof value !== 'string' || value === '') return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed as T[] : null;
  } catch {
    return null;
  }
}

function scopeMatches117(
  scope: { workshop?: unknown; session?: unknown; proposal?: unknown } | null | undefined,
  owner: { workshop: string; session: string; proposal: string },
): boolean {
  return scope != null
    && scope.workshop === owner.workshop
    && scope.session === owner.session
    && scope.proposal === owner.proposal;
}

function frozenAcceptedPrice117(
  fields: Fields,
  owner: { workshop: string; proposal: string; session: string },
): number | null {
  const agreed = agreedOrder117(fields, owner);
  if (!agreed || typeof agreed.snapshot !== 'object' || agreed.snapshot === null) return null;
  const price = (agreed.snapshot as Record<string, unknown>).itemsCents;
  return typeof price === 'number' && Number.isSafeInteger(price) && price >= 0 ? price : null;
}

/**
 * Cotización cruda v1.17 (draft117 presente) que `repository.readQuote` no presenta como QuoteRecord. Se separa por
 * estado canónico: un borrador se valida con readPaired117; una enviada con readSentFields117 y solo genera una
 * presentación aceptada cuando su respuesta canónica es `accepted` (una rechazada o sin respuesta se descarta). Los
 * campos salen del borrador canónico; el precio aceptado usa el congelado de la opción aceptada (`agreedOrder117`).
 */
export function noticeQuoteCandidate117(
  id: string,
  fields: Fields | undefined | null,
  context: NoticeQuoteContext117,
): NoticeQuote117 | null {
  try {
    if (!fields || typeof id !== 'string' || id === '') return null;
    if (fields.draft117 == null) return null;
    if (context.workshop.trim() === '' || context.sessionKey.trim() === '') return null;
    const rawStatus = fields.status;
    if (rawStatus !== 'borrador' && rawStatus !== 'enviada') return null;
    const createdBy = str(fields.createdBy);
    if (createdBy === '') return null;
    if (context.author !== undefined && context.author !== '' && createdBy !== context.author) return null;
    if (fields.proposal117 !== undefined && fields.proposal117 !== id) return null;
    const owner = { workshop: context.workshop, proposal: id, session: context.sessionKey };
    let canonical: Fields;
    let status: 'borrador' | 'aceptada';
    let acceptedAt: string | null;
    let finalPriceCents: number | null;
    if (rawStatus === 'borrador') {
      const pair = readPaired117(fields, owner);
      if (pair === null || !scopeMatches117(pair.scope, owner)) return null;
      canonical = fields;
      status = 'borrador';
      acceptedAt = optionalText117(fields.acceptedAt);
      finalPriceCents = typeof canonical.finalPriceCents === 'number' ? canonical.finalPriceCents : null;
    } else {
      const sent = readSentFields117(fields, owner);
      if (sent === null || !scopeMatches117(sent.pair.scope, owner)) return null;
      if (!sent.answer || sent.answer.kind !== 'accepted') return null;
      canonical = sent.draft;
      status = 'aceptada';
      acceptedAt = sent.answer.at;
      const frozen = frozenAcceptedPrice117(fields, owner);
      if (frozen !== null) {
        finalPriceCents = frozen;
      } else if (sent.answer.option === sent.pair.scope.option) {
        // Solo la opción activa coincide con la aceptada: su precio canónico es el mismo congelado.
        finalPriceCents = typeof canonical.finalPriceCents === 'number' ? canonical.finalPriceCents : null;
      } else {
        return null;
      }
    }
    const lines = jsonArray117<QuoteSnapshotLine>(canonical.lines);
    if (lines === null) return null;
    const references = jsonArray117<QuoteReference>(canonical.references) ?? [];
    return {
      id,
      entry: (typeof canonical.entry === 'string' ? canonical.entry : 'modelo') as QuoteRecord['entry'],
      modelId: optionalText117(canonical.modelId),
      variantId: optionalText117(canonical.variantId),
      clientId: optionalText117(canonical.clientId),
      title: str(canonical.title),
      lines,
      useSeasonPrices: canonical.useSeasonPrices === true,
      costCents: typeof canonical.costCents === 'number' ? canonical.costCents : 0,
      references,
      finalPriceCents,
      manualPriceReferenceCents: typeof canonical.manualPriceReferenceCents === 'number' ? canonical.manualPriceReferenceCents : null,
      effectiveFactor: optionalText117(canonical.effectiveFactor),
      finalReason: optionalText117(canonical.finalReason),
      shareImage: canonical.shareImage === true,
      budgetCents: typeof canonical.budgetCents === 'number' ? canonical.budgetCents : null,
      status: status as QuoteStatus,
      createdBy,
      createdAt: str(canonical.createdAt),
      sentAt: optionalText117(canonical.sentAt),
      validUntil: optionalText117(canonical.validUntil),
      shareDescription: optionalText117(canonical.shareDescription),
      shareDepositPercent: typeof canonical.shareDepositPercent === 'number' ? canonical.shareDepositPercent : null,
      sharePhotoKey: optionalText117(canonical.sharePhotoKey),
      acceptedAt,
      closedAt: optionalText117(canonical.closedAt),
      fields,
    };
  } catch {
    return null;
  }
}

function rawQuoteFields117(source: EligibleQuoteSource117 | undefined): Fields | null {
  if (!source || typeof source !== 'object') return null;
  const candidate = source as { fields?: Fields | null; lines?: unknown };
  if (candidate.fields !== undefined && typeof candidate.fields === 'object' && candidate.fields !== null) return candidate.fields;
  // Un QuoteRecord presentado no conserva sent117/draft117/answer117/imageKeys/imageNotes: no se reconstruye.
  return typeof candidate.lines === 'string' ? source as Fields : null;
}

function stageKey117(state: string): string {
  return String(state).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s-]+/g, '_');
}

function isCancelled117(order: OrderRecord): boolean {
  return stageKey117(String(order.state)) === 'cancelado';
}

function isDelivered117(order: OrderRecord): boolean {
  return stageKey117(String(order.state)) === 'entregado';
}

function safeNumber117(value: number | bigint): number | null {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? value : null;
  return value <= BigInt(Number.MAX_SAFE_INTEGER) && value >= BigInt(Number.MIN_SAFE_INTEGER) ? Number(value) : null;
}

export interface EligibleAgendaOrder117 {
  order: OrderRecord;
  payments: Payment[];
  balance: number;
  paid: number;
}

/**
 * Misma elegibilidad que Agenda: reserva legible, Acuerdo calculado sobre los campos crudos de la cotización y saldo
 * calculable con los pagos reales. No reconstruye la cotización desde `QuoteRecord` porque sent117, draft117, answer117,
 * imageKeys e imageNotes son parte del Acuerdo y de la respuesta aceptada.
 */
export function eligibleAgendaOrder117(
  order: OrderRecord,
  payments: readonly Payment[],
  quoteFields: ReadonlyMap<string, EligibleQuoteSource117>,
  context: { workshop: string; sessionKey: string },
): EligibleAgendaOrder117 | null {
  try {
    if (!readBooking117(order.fields.booking117)) return null;
    const quote = rawQuoteFields117(order.quoteId ? quoteFields.get(order.quoteId) : undefined);
    if (!quote) return null;
    const agreed = agreedOrder117(quote, {
      workshop: context.workshop,
      proposal: order.quoteId,
      session: context.sessionKey,
    });
    if (agreed === null || !matchesAgreed117(order.fields, agreed)) return null;
    const orderPayments = payments.filter((payment) => payment.orderId === order.id);
    const summary = paymentSummary(order.totalCents, orderPayments);
    const paid = safeNumber117(summary.paid);
    const balance = safeNumber117(summary.balance);
    if (paid === null || balance === null) return null;
    return { order, payments: orderPayments, paid, balance };
  } catch {
    return null;
  }
}

/** Clasificación de un pedido ya elegible para Pedidos y apartados / Cobros. */
export function orderNoticeKind117(
  order: OrderRecord,
  balance: number,
  today: string,
): 'vencido' | 'hoy' | 'manana' | 'entregado-por-cobrar' | null {
  if (isCancelled117(order)) return null;
  if (isDelivered117(order)) return balance > 0 ? 'entregado-por-cobrar' : null;
  const tomorrow = addDays(today, 1);
  if (order.deliveryDate < today) return 'vencido';
  if (order.deliveryDate === today) return 'hoy';
  if (order.deliveryDate === tomorrow) return 'manana';
  return null;
}

function orderNotice117(
  row: EligibleAgendaOrder117,
  kind: 'vencido' | 'hoy' | 'manana',
  today: string,
): WorkshopNotice117 {
  const order = row.order;
  const folio = order.folio || order.id;
  const title = kind === 'vencido' ? `Vencido · ${folio}` : kind === 'hoy' ? `Hoy · ${folio}` : `Mañana · ${folio}`;
  const balance = row.balance > 0 ? ` · Saldo ${formatMoney(row.balance)}` : '';
  const detail = `${order.description || 'Pedido'}${order.deliveryTime ? ` · ${order.deliveryTime}` : ''}${balance}`;
  return {
    id: `pedido:${kind}:${order.id}`,
    version: noticeVersion117(['pedido', kind, order.id, order.state, order.deliveryDate, order.deliveryTime, order.totalCents, row.paid, row.balance, order.quoteId, order.description]),
    group: 'pedidos',
    kind,
    title,
    detail,
    target: { kind: 'order', orderId: order.id },
    late: kind === 'vencido',
  };
}

function moneyOrEmpty117(cents: number): string {
  return Number.isSafeInteger(cents) ? formatMoney(cents) : '';
}

function pendingReviewNotices117(
  eligible: readonly EligibleAgendaOrder117[],
  payments: readonly Payment[],
  workshop: string,
  today: string,
): WorkshopNotice117[] {
  // Mismo cálculo exacto que la bandeja Pagos por revisar (#605): pago real positivo, ejecutado, sin anular ni
  // reemplazar, con marca de revisión vigente y pedido elegible no cancelado. Un rechazo sin pago vive en Guardado.
  const rows = eligible.filter((row) => !isCancelled117(row.order));
  const items = reviewList117(rows, workshop);
  const now = new Date(`${today}T12:00:00Z`);
  return items.map(({ order, payment }) => {
    const check = paymentCheck117(order, payment.id, payments);
    const label = paymentIssueLabel(check?.issue) ?? 'Pago marcado';
    const folio = order.folio || order.id;
    return {
      id: `cobro:revisar:${order.id}:${payment.id}`,
      version: noticeVersion117([
        'marca', order.id, payment.id, check?.issue ?? '', check?.by ?? '', check?.at ?? '',
        payment.amountCents, payment.effectiveDate, payment.method, order.state,
      ]),
      group: 'cobros',
      kind: 'pago-por-revisar',
      title: `Pago por revisar · ${folio}`,
      detail: `${moneyOrEmpty117(payment.amountCents)} · ${label}. Revísalo en Pagos por revisar.`,
      target: { kind: 'review', orderId: order.id, paymentId: payment.id },
      late: false,
    };
  });
}

export function workshopNotices117(input: Notices117Input): WorkshopNotice117[] {
  if (input.active === false) return [];
  const rights = noticeRights117(input.linkedCode, input.account);
  const today = input.today;
  const orders = input.orders ?? [];
  const payments = input.payments ?? [];
  const legacyQuotes = input.quotes ?? [];
  const materials = input.materials ?? [];
  const notices: WorkshopNotice117[] = [];
  const rawQuoteFields = new Map<string, Fields>(input.quoteFields ?? []);
  for (const quote of legacyQuotes) if (quote.fields !== undefined) rawQuoteFields.set(quote.id, quote.fields);
  const quoteContext: NoticeQuoteContext117 = {
    workshop: input.workshop,
    sessionKey: input.sessionKey ?? '',
    ...(input.author !== undefined ? { author: input.author } : {}),
  };
  const quoteById = new Map<string, NoticeQuote117>(legacyQuotes.map((quote) => [quote.id, quote]));
  for (const [id, fields] of rawQuoteFields) {
    if (quoteById.has(id)) continue;
    const candidate = noticeQuoteCandidate117(id, fields, quoteContext);
    if (candidate !== null) quoteById.set(id, candidate);
  }
  const quotes = [...quoteById.values()];

  const context = { workshop: input.workshop, sessionKey: input.sessionKey ?? '' };
  const eligible = rights.pedidos
    ? orders
      .map((order) => eligibleAgendaOrder117(order, payments, rawQuoteFields, context))
      .filter((row): row is EligibleAgendaOrder117 => row !== null)
      .sort((left, right) =>
        left.order.deliveryDate.localeCompare(right.order.deliveryDate)
        || (left.order.folio || left.order.id).localeCompare(right.order.folio || right.order.id, 'es')
        || left.order.id.localeCompare(right.order.id))
    : [];

  if (rights.pedidos) {
    const overdue = eligible.filter((row) => orderNoticeKind117(row.order, row.balance, today) === 'vencido');
    const todayOrders = eligible.filter((row) => orderNoticeKind117(row.order, row.balance, today) === 'hoy');
    const tomorrowOrders = eligible.filter((row) => orderNoticeKind117(row.order, row.balance, today) === 'manana');
    for (const row of overdue) notices.push(orderNotice117(row, 'vencido', today));
    for (const row of todayOrders) notices.push(orderNotice117(row, 'hoy', today));
    for (const row of tomorrowOrders) notices.push(orderNotice117(row, 'manana', today));

    // Falta apartar: cotizaciones aceptadas que todavía no tienen ningún pedido que las use.
    const usedQuotes = new Set(orders.map((order) => order.quoteId).filter((id): id is string => typeof id === 'string' && id.length > 0));
    const waiting = quotes
      .filter((quote) => quote.status === 'aceptada' && !usedQuotes.has(quote.id))
      .sort((left, right) => (right.acceptedAt ?? right.createdAt).localeCompare(left.acceptedAt ?? left.createdAt) || left.id.localeCompare(right.id));
    for (const quote of waiting) {
      const price = quote.finalPriceCents === null ? '' : moneyOrEmpty117(quote.finalPriceCents);
      notices.push({
        id: `pedido:falta-apartar:${quote.id}`,
        version: noticeVersion117(['falta-apartar', quote.id, quote.status, quote.title, quote.finalPriceCents, quote.acceptedAt, quote.closedAt, quote.lines, quote.references]),
        group: 'pedidos',
        kind: 'falta-apartar',
        title: `Falta apartar · ${quote.title || 'Cotización aceptada'}`,
        detail: `${price ? `${price} · ` : ''}La clientela ya aceptó; aparta el pedido.`,
        target: { kind: 'quotes', quoteId: quote.id },
        late: false,
      });
    }

    // Resumen del día: solo existe cuando hay pedidos elegibles para hoy; cambia con el día y con sus datos.
    if (todayOrders.length > 0) {
      const owing = todayOrders.filter((row) => row.balance > 0).length;
      notices.push({
        id: `pedido:resumen:${today}`,
        version: noticeVersion117(['resumen', today, todayOrders.map((row) => [row.order.id, row.order.state, row.order.deliveryDate, row.balance])]),
        group: 'pedidos',
        kind: 'resumen',
        title: 'Resumen de hoy',
        detail: `${todayOrders.length} ${todayOrders.length === 1 ? 'pedido' : 'pedidos'} para hoy${owing > 0 ? ` · ${owing} por cobrar` : ''}`,
        target: { kind: 'agenda' },
        late: false,
      });
    }
  }

  if (rights.pedidos) {
    const deliveredOwing = eligible
      .filter((row) => orderNoticeKind117(row.order, row.balance, today) === 'entregado-por-cobrar')
      .sort((left, right) => left.order.deliveryDate.localeCompare(right.order.deliveryDate) || left.order.id.localeCompare(right.order.id));

    for (const row of deliveredOwing) {
      const order = row.order;
      notices.push({
        id: `cobro:entregado:${order.id}`,
        version: noticeVersion117(['entregado-por-cobrar', order.id, order.state, order.deliveryDate, order.totalCents, row.paid, row.balance, order.description]),
        group: 'cobros',
        kind: 'entregado-por-cobrar',
        title: `Entregado por cobrar · ${order.folio || order.id}`,
        detail: `${order.description || 'Pedido'} · Saldo ${formatMoney(row.balance)}`,
        target: { kind: 'order', orderId: order.id },
        late: false,
      });
    }
    notices.push(...pendingReviewNotices117(eligible, payments, input.workshop, today));
  }

  // Cotizaciones: cualquier cuenta de la sesión puede leerlas; solo los borradores cuyo catálogo cambió.
  const staleDrafts = quotes
    .filter((quote) => quote.status === 'borrador')
    .filter((quote) => draftStaleLines(quote, materials as Material[]).length > 0)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt) || left.id.localeCompare(right.id));
  for (const quote of staleDrafts) {
    const changed = draftStaleLines(quote, materials as Material[]);
    notices.push({
      id: `cotizacion:borrador:${quote.id}`,
      version: noticeVersion117(['borrador-con-cambio', quote.id, quote.title, quote.finalPriceCents, quote.lines, quote.references, changed]),
      group: 'cotizaciones',
      kind: 'borrador-con-cambio',
      title: `Borrador con cambio · ${quote.title || 'Cotización'}`,
      detail: `Cambió el catálogo en ${changed.length} ${changed.length === 1 ? 'línea' : 'líneas'}. Revísalo antes de enviarlo.`,
      target: { kind: 'quotes', quoteId: quote.id },
      late: false,
    });
  }

  if (rights.dates && input.dates) {
    for (const alert of alerts547(input.dates, today)) {
      notices.push({
        id: `fecha:${alert.id}`,
        version: noticeVersion117(['fecha', alert.id, alert.title, alert.detail, today]),
        group: 'fechas',
        kind: 'fecha',
        title: alert.title,
        detail: alert.detail,
        target: { kind: 'dates' },
        late: false,
      });
    }
  }

  if (rights.people) {
    if (input.people != null) {
      const pending = input.people
        .filter((person) => person.status === 'pendiente')
        .sort((left, right) => (left.requestedAt ?? '').localeCompare(right.requestedAt ?? '') || left.uid.localeCompare(right.uid));
      for (const person of pending) {
        const label = (person.name ?? '').trim() || (person.email ?? '').trim() || 'Persona nueva';
        notices.push({
          id: `persona:solicitud:${person.uid}`,
          version: noticeVersion117(['solicitud', person.uid, person.status, person.role, person.permissions.join(','), person.requestedAt ?? '', person.removedAt ?? '', person.name ?? '', person.email ?? '']),
          group: 'personas',
          kind: 'solicitud',
          title: `Solicitud de acceso · ${label}`,
          detail: person.email && person.email.trim() !== '' && person.email.trim() !== label
            ? `${person.email.trim()} quiere entrar al taller.`
            : 'Quiere entrar al taller.',
          target: { kind: 'people', uid: person.uid },
          late: false,
        });
      }
    } else {
      const pending = Number.isSafeInteger(input.pendingRequests) && (input.pendingRequests ?? 0) > 0 ? input.pendingRequests as number : 0;
      if (pending > 0) {
        notices.push({
          id: 'persona:solicitud:resumen',
          version: noticeVersion117(['solicitudes', pending]),
          group: 'personas',
          kind: 'solicitud',
          title: pending === 1 ? '1 solicitud de acceso' : `${pending} solicitudes de acceso`,
          detail: 'Revísala en Personas del taller.',
          target: { kind: 'people' },
          late: false,
        });
      }
    }
  }

  return sortNotices117(notices);
}

// Alias descriptivos para quien consume la lista desde la campana o desde pruebas.
export const buildNotices117 = workshopNotices117;
export const buildWorkshopNotices117 = workshopNotices117;
export const deriveNotices117 = workshopNotices117;

// --- Descarte por cuenta + taller: solo ID y versión, sin PII -------------------------------------------------------

export const NOTICES_DISMISS_KEY_PREFIX117 = 'maca.notices.dismissed.v117';

export interface NoticeDismissal117 {
  id: string;
  version: string;
}

export interface StorageLike117 {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function noticeAccountKey117(linkedCode: string | null | undefined, accountUid: string | null | undefined): string {
  if (linkedCode === null) return 'local';
  const uid = typeof accountUid === 'string' ? accountUid.trim() : '';
  return uid !== '' ? uid : 'cuenta';
}

/** Una clave por cuenta y taller; nunca incluye nombres, correos ni datos de los avisos. */
export function noticesStorageKey117(workshop: string, accountKey: string): string {
  return `${NOTICES_DISMISS_KEY_PREFIX117}:${encodeURIComponent(workshop)}:${encodeURIComponent(accountKey)}`;
}

export const noticeStorageKey117 = noticesStorageKey117;

function browserStorage117(): StorageLike117 | null {
  try {
    const candidate = (globalThis as { localStorage?: StorageLike117 }).localStorage;
    if (candidate && typeof candidate.getItem === 'function' && typeof candidate.setItem === 'function' && typeof candidate.removeItem === 'function') {
      return candidate;
    }
  } catch {
    // Sin almacenamiento disponible: el descarte no se puede guardar y el aviso se conserva.
  }
  return null;
}

function sanitizeDismissals117(value: unknown): NoticeDismissal117[] {
  const list = Array.isArray(value) ? value : [];
  const byId = new Map<string, string>();
  for (const entry of list) {
    let id: unknown;
    let version: unknown;
    if (Array.isArray(entry)) {
      id = entry[0];
      version = entry[1];
    } else if (entry !== null && typeof entry === 'object') {
      const record = entry as { id?: unknown; version?: unknown };
      id = record.id;
      version = record.version;
    } else {
      continue;
    }
    if (typeof id !== 'string' || typeof version !== 'string' || id === '' || version === '') continue;
    byId.delete(id);
    byId.set(id, version);
  }
  return [...byId].slice(-500).map(([id, version]) => ({ id, version }));
}

export function readDismissals117(storageKey: string, storage?: StorageLike117 | null): NoticeDismissal117[] {
  const target = storage === undefined ? browserStorage117() : storage;
  if (!target) return [];
  try {
    const raw = target.getItem(storageKey);
    if (!raw) return [];
    return sanitizeDismissals117(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeDismissals117(storageKey: string, entries: readonly NoticeDismissal117[], storage?: StorageLike117 | null): boolean {
  const target = storage === undefined ? browserStorage117() : storage;
  if (!target) return false;
  const clean = sanitizeDismissals117(entries);
  try {
    if (clean.length === 0) {
      target.removeItem(storageKey);
    } else {
      // Solo `{ id, version }`: cualquier otro campo se descarta antes de escribir.
      target.setItem(storageKey, JSON.stringify(clean.map(({ id, version }) => ({ id, version }))));
    }
    return true;
  } catch {
    return false;
  }
}

export function clearDismissals117(storageKey: string, storage?: StorageLike117 | null): boolean {
  const target = storage === undefined ? browserStorage117() : storage;
  if (!target) return false;
  try {
    target.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}

export function isNoticeDismissed117(notice: Pick<WorkshopNotice117, 'id' | 'version'>, entries: readonly NoticeDismissal117[]): boolean {
  return entries.some((entry) => entry.id === notice.id && entry.version === notice.version);
}

export function filterVisibleNotices117(
  notices: readonly WorkshopNotice117[],
  entries: readonly NoticeDismissal117[],
): { visible: WorkshopNotice117[]; hidden: WorkshopNotice117[] } {
  const visible: WorkshopNotice117[] = [];
  const hidden: WorkshopNotice117[] = [];
  for (const notice of notices) {
    (isNoticeDismissed117(notice, entries) ? hidden : visible).push(notice);
  }
  return { visible, hidden };
}

export function visibleNotices117(notices: readonly WorkshopNotice117[], entries: readonly NoticeDismissal117[]): WorkshopNotice117[] {
  return filterVisibleNotices117(notices, entries).visible;
}

/** Avisos descartados que siguen vigentes (mismo ID y misma versión); los obsoletos no cuentan para recuperar. */
export function activeDismissedNotices117(notices: readonly WorkshopNotice117[], entries: readonly NoticeDismissal117[]): WorkshopNotice117[] {
  return filterVisibleNotices117(notices, entries).hidden;
}

export function lateNoticeCount117(notices: readonly WorkshopNotice117[]): number {
  return notices.filter((notice) => notice.late).length;
}
