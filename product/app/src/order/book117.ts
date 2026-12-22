import type { CatalogDeps } from '../catalog/repository';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import type { ReviewProps117 } from '../ui/reviewProps117';
import { type Agreed117, type BookForm117, type Rules117, assessBook117 } from './bookingRules117';
import { type Payment, paymentFields, paymentSummary, readPayments, reversePayment } from './payments';
import { agreedOrder117 } from '../../../shared/src/domain/booking117';
import { type Booking117, encodeBooking117, readBooking117 } from '../../../shared/src/domain/booking-fields117';
import { readDeliveryRules } from '../../../shared/src/domain/delivery';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { localDate } from '../../../shared/src/domain/quote';
import { checkChoices545 } from './additions117';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import { bookingChannelForClientChannel118 } from './booking118';
import { readQuotes, type ClientRecord } from '../quote/repository';

export type Booked117 = { id: string; folio: string; name: string; buyer: string; day: string; delivery: string; total: number; paid: number; balance: number; payment: Payment | null };

type Loaded117 = {
  a: Agreed117;
  r: Rules117;
  existing: Booked117 | null;
  records: LocalRecord[];
  payments: Payment[];
  clients: ClientRecord[];
  orderDays: Record<string, number>;
  orderHours: Record<string, number>;
};

function guard(props: ReviewProps117): void {
  if (!props.current()) throw new Error('La sesión cambió. Vuelve a abrir la cotización.');
}
function text(v: string | number | boolean | null | undefined): string { return typeof v === 'string' ? v : ''; }
function int(v: string | number | boolean | null | undefined): number {
  if (typeof v !== 'number' || !Number.isInteger(v)) throw new Error('Los importes del pedido no son válidos.');
  return v;
}
function clean(v: string): string | null { const t = v.trim(); return t.length > 0 ? t : null; }
function norm(v: string): string { return v.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' '); }
function sameMeta(a: Agreed117, b: Agreed117): boolean {
  return a.version === b.version && a.option === b.option && a.answeredAt === b.answeredAt && a.job === b.job && a.channel === b.channel;
}
async function assertClean(deps: CatalogDeps, proposal: string, orderId: string | null): Promise<void> {
  const hit = (item: { op: { entity: string; kind: string; fields: Fields; entityId: string } }): boolean => {
    const op = item.op;
    if (op.entity === 'quote' && op.entityId === proposal) return true;
    if (op.entity !== 'order') return false;
    if (orderId !== null && op.entityId === orderId) return true;
    return op.fields.quoteId === proposal;
  };
  if ((await deps.store.listFailed()).some(hit) || (await deps.store.listConflicts()).some(hit)) {
    throw new Error('Hay cambios pendientes en esta cotización. Recarga antes de continuar.');
  }
}
async function readRules117(deps: CatalogDeps): Promise<Rules117> {
  const rec = await deps.store.getRecord('setting', SETTING_ID);
  if (rec === null || rec.deleted) throw new Error('No se pudieron cargar las reglas de reserva.');
  const delivery = readDeliveryRules(rec.fields);
  const lead = rec.fields.leadTimeHours;
  if (!delivery || typeof lead !== 'number' || !Number.isInteger(lead) || lead < 0) throw new Error('No se pudieron cargar las reglas de reserva.');
  return { delivery, leadHours: lead };
}
export function projectOrder(record: LocalRecord, payments: readonly Payment[]): Booked117 {
  const booking = readBooking117(record.fields.booking117);
  if (booking === null) throw new Error('El pedido existente no tiene datos de reserva válidos.');
  const total = int(record.fields.totalCents);
  const own = payments.filter((p) => p.orderId === record.id);
  const reversed = new Set<string>();
  const replaced = new Set<string>();
  for (const p of own) {
    if (p.reverses) reversed.add(p.reverses);
    if (p.replaces) replaced.add(p.replaces);
  }
  let payment: Payment | null = null;
  if (booking.paidAt !== null) {
    const expectedDate = localDate(new Date(booking.paidAt));
    const candidates = own.filter((p) =>
      p.amountCents > 0 &&
      !p.reverses &&
      p.createdAt === record.fields.createdAt &&
      p.createdBy === record.fields.createdBy &&
      p.effectiveDate === expectedDate,
    );
    const [candidate] = candidates;
    if (candidates.length === 1 && candidate !== undefined && !reversed.has(candidate.id) && !replaced.has(candidate.id)) {
      payment = candidate;
    }
  }
  const sum = paymentSummary(total, own);
  const deliveryTime = text(record.fields.deliveryTime);
  const delivery =
    record.fields.modality === 'envio'
      ? 'A domicilio' + (booking.shift ? ' · ' + booking.shift : '')
      : 'Recoge en tienda' + (deliveryTime ? ' · ' + deliveryTime : '');
  return {
    id: record.id, folio: text(record.fields.folio), name: text(record.fields.description), buyer: booking.buyer,
    day: text(record.fields.deliveryDate), delivery, total,
    paid: Number(sum.paid), balance: Number(sum.balance), payment,
  };
}
function isOrderFor(record: LocalRecord, quoteId: string): boolean {
  return record.entity === 'order' && !record.deleted && record.fields.quoteId === quoteId;
}
function bookedFor(records: readonly LocalRecord[], payments: readonly Payment[], proposal: string): Booked117 | null {
  let found: LocalRecord | null = null;
  for (const rec of records) {
    if (!isOrderFor(rec, proposal)) continue;
    if (found === null || text(rec.fields.createdAt) >= text(found.fields.createdAt)) found = rec;
  }
  return found === null ? null : projectOrder(found, payments);
}
function bookedById(records: readonly LocalRecord[], payments: readonly Payment[], id: string, proposal: string): Booked117 | null {
  for (const rec of records) if (isOrderFor(rec, proposal) && rec.id === id) return projectOrder(rec, payments);
  return null;
}
function findDuplicate(records: readonly LocalRecord[], payments: readonly Payment[], proposal: string, buyer: string, day: string, total: number): Booked117 | null {
  const normBuyer = norm(buyer);
  for (const rec of records) {
    if (rec.entity !== 'order' || rec.deleted || rec.fields.quoteId === proposal) continue;
    const state = text(rec.fields.state);
    if (state === 'cancelado' || state === 'anulado') continue;
    const b = readBooking117(rec.fields.booking117);
    if (b === null) continue;
    if (text(rec.fields.deliveryDate) !== day || norm(b.buyer) !== normBuyer) continue;
    const t = rec.fields.totalCents;
    if (typeof t !== 'number' || !Number.isInteger(t) || t !== total) continue;
    return projectOrder(rec, payments);
  }
  return null;
}
async function loadBook117(deps: CatalogDeps, props: ReviewProps117): Promise<Loaded117> {
  const meta = { workshop: props.ctx.data.workshop, proposal: props.proposal, session: props.ctx.data.sessionKey };
  const a = agreedOrder117(props.base, meta);
  if (a === null) throw new Error('La cotización ya no está disponible para reservar.');
  const latest = await deps.store.getRecord('quote', props.proposal);
  if (latest === null || latest.deleted) throw new Error('La cotización ya no está disponible para reservar.');
  const fresh = agreedOrder117(latest.fields, meta);
  if (fresh === null || !sameMeta(a, fresh)) throw new Error('La cotización cambió. Vuelve a abrirla antes de reservar.');
  const r = await readRules117(deps);
  const records = await deps.store.listRecords();
  const payments = readPayments(records);
  const existing = bookedFor(records, payments, props.proposal);
  const book = readQuotes(records);
  const clients = book.clients.filter((client) => client.binnedAt117 === undefined);
  const orderDays: Record<string, number> = {};
  const orderHours: Record<string, number> = {};
  for (const record of records) {
    if (record.entity !== 'order' || record.deleted || record.fields.state === 'cancelado') continue;
    const day = text(record.fields.deliveryDate);
    if (day) orderDays[day] = (orderDays[day] ?? 0) + 1;
    const booking = readBooking117(record.fields.booking117);
    const hour = (booking?.shift || text(record.fields.deliveryTime)).trim();
    if (day && hour) orderHours[`${day}T${hour}`] = (orderHours[`${day}T${hour}`] ?? 0) + 1;
  }
  await assertClean(deps, props.proposal, existing === null ? null : existing.id);
  guard(props);
  return { a, r, existing, records, payments, clients, orderDays, orderHours };
}

export async function readBook117(props: ReviewProps117): Promise<{
  a: Agreed117;
  r: Rules117;
  existing: Booked117 | null;
  clients: ClientRecord[];
  orderDays: Record<string, number>;
  orderHours: Record<string, number>;
}> {
  guard(props);
  const loaded = await loadBook117(props.port.deps, props);
  guard(props);
  const detailIdeas = new Set<string>();
  for (const record of loaded.records) {
    if (record.entity !== 'order' || record.deleted || record.fields.anonymizedAt || String(record.fields.folio).startsWith('L0-')) continue;
    for (const extra of readBooking117(record.fields.booking117)?.extras ?? []) {
      if (extra.kind === 'detail') detailIdeas.add(extra.name);
    }
  }
  return {
    a: loaded.a,
    r: { ...loaded.r, detailIdeas: [...detailIdeas] },
    existing: loaded.existing,
    clients: loaded.clients,
    orderDays: loaded.orderDays,
    orderHours: loaded.orderHours,
  };
}

export async function submitBook117(
  props: ReviewProps117,
  b: BookForm117,
  allowDuplicate = false,
): Promise<{ saved: Booked117 } | { duplicate: Booked117 }> {
  guard(props);
  if (!props.mutate) throw new Error('No se pudo guardar el pedido. Vuelve a abrir la cotización.');
  const out = await props.mutate(async (deps, live) => {
    guard(props);
    if (live && !live()) throw new Error('La sesión cambió. Vuelve a abrir la cotización.');
    const loaded = await loadBook117(deps, props);
    if (loaded.existing !== null) return { saved: loaded.existing };
    if (!checkChoices545(props.ctx, b.extras ?? [])) throw new Error('Una opción adicional ya no está disponible. Vuelve a seleccionarla.');
    const form: BookForm117 = {
      ...b,
      buyer: b.buyer.trim(),
      channel: b.clientChannel ? bookingChannelForClientChannel118(b.clientChannel) : b.channel,
    };
    const now = deps.now();
    const res = assessBook117(form, loaded.a, loaded.r, now);
    if (res.error) throw new Error(res.error);
    const day = form.day.trim();
    if (!allowDuplicate) {
      const duplicate = findDuplicate(loaded.records, loaded.payments, props.proposal, form.buyer, day, res.total);
      if (duplicate !== null) return { duplicate };
    }
    const quoteClientId = typeof loaded.a.snapshot.clientId === 'string' ? loaded.a.snapshot.clientId : null;
    const clientId = typeof form.clientId === 'string' && form.clientId.length > 0 ? form.clientId : quoteClientId;
    if (clientId !== quoteClientId) {
      if (clientId === null || !loaded.clients.some((client) => client.id === clientId)) {
        throw new Error('La clienta elegida ya no está disponible. Vuelve a elegirla.');
      }
    }
    const normalizedReason = form.reason.replace(/[\u0000-\u001F\u007F]+/g, ' ').trim();
    const zero = res.amount === 0;
    const finalReason = res.warnings.length === 0 ? (zero ? 'Sin anticipo requerido' : '') : normalizedReason;
    const ruleOverrides = finalReason.length > 0 ? JSON.stringify([{ rule: 'anticipo', reason: finalReason, at: now, by: deps.author }]) : null;
    const receivedBy =
      res.amount > 0 &&
      form.receivedBy !== undefined &&
      form.receivedBy !== props.recorder &&
      (props.receivers ?? []).includes(form.receivedBy)
        ? form.receivedBy
        : undefined;
    const booking: Booking117 = {
      version: loaded.a.version.trim(), option: loaded.a.option.trim(), answeredAt: loaded.a.answeredAt.trim(),
      job: form.job.trim(), buyer: form.buyer.trim(), channel: form.channel,
      zone: form.ship ? form.zone.trim() : '',
      // Compatibilidad v1.17: sin hora se guarda el centinela 00:00 (fuera del horario 7–21 de v1.18); la UI v1.18 lo lee como «Sin hora».
      shift: form.ship ? (res.shiftLabel || '00:00') : '',
      driver: form.ship ? form.driver.trim() : '', surprise: form.ship ? form.surprise : false, paidAt: res.paidAt, reason: finalReason,
      ...(receivedBy === undefined ? {} : { receivedBy }),
      ...(form.extras && form.extras.length > 0 ? { extras: form.extras } : {}),
    };
    const encoded = encodeBooking117(booking);
    if (encoded === null) throw new Error('Revisa los datos de la reserva.');
    const id = deps.newId();
    const paid = res.amount > 0;
    if (paid && res.paidAt === null) throw new Error('La fecha de pago no es válida.');
    const initial = paid
      ? { id: deps.newId(), fields: paymentFields({ amountCents: res.amount, method: form.method, effectiveDate: localDate(new Date(res.paidAt!)), note: null }, id, deps.author, now) }
      : undefined;
    const shipping = form.ship;
    const fields: Fields = {
      ...loaded.a.snapshot, clientId, createdAt: now, createdBy: deps.author, quoteId: props.proposal,
      origin: 'propio', itemsCents: res.total - res.fee,
      shippingCents: res.fee, totalCents: res.total, modality: shipping ? 'envio' : 'recoleccion', deliveryDate: day,
      deliveryTime: shipping ? null : (res.pickupTime ? res.pickupTime : '00:00'), shiftId: res.shiftId, zoneId: res.zoneId,
      address: shipping ? clean(form.addr) : null, addressRefs: shipping ? clean(form.details) : null,
      recipientName: shipping ? clean(form.dest) : null,
      recipientPhone: shipping ? clean(form.phone ?? '') : null,
      cardMessage: clean(form.card),
      pickupByOther: false, state: 'confirmado', stateHistory: '[]',
      ruleOverrides, booking117: encoded,
    };
    if (live && !live()) throw new Error('La sesión cambió. Vuelve a abrir la cotización.');
    await deps.engine.createOrder(id, fields, undefined, initial, {
      workshop: props.ctx.data.workshop,
      current: () => props.current() && (!live || live()),
    }, undefined, clientId !== quoteClientId && clientId !== null ? { clientId } : undefined);
    const after = await deps.store.listRecords();
    const saved = bookedById(after, readPayments(after), id, props.proposal);
    if (saved === null) throw new Error('No se pudo confirmar el pedido.');
    return { saved };
  });
  if (out === null) {
    if (props.canWrite && !props.canWrite('pedidos')) throw new Error(NO_PEDIDOS_PERMISSION117);
    throw new Error('La sesión cambió. Vuelve a abrir la cotización.');
  }
  return out;
}

export async function reverseBook117(props: ReviewProps117, order: Booked117): Promise<Booked117> {
  guard(props);
  if (order.payment === null) throw new Error('Este pedido no tiene anticipo por revertir.');
  if (!props.mutate) throw new Error('No se pudo revertir el anticipo.');
  const out = await props.mutate(async (deps, live) => {
    guard(props);
    if (live && !live()) throw new Error('La sesión cambió. Vuelve a abrir el pedido.');
    const loaded = await loadBook117(deps, props);
    guard(props);
    const current = loaded.existing;
    if (current === null || current.id !== order.id) throw new Error('El pedido ya no está disponible.');
    if (current.payment === null) throw new Error('Este pedido no tiene anticipo por revertir.');
    if (current.payment.id !== order.payment?.id) throw new Error('El anticipo cambió. Vuelve a intentarlo.');
    if (live && !live()) throw new Error('La sesión cambió. Vuelve a abrir el pedido.');
    await reversePayment(deps, current.payment);
    let after: Booked117 | null = null;
    try {
      after = (await loadBook117(deps, props)).existing;
    } catch {
      // Once the reversal is queued it is already saved: a later live check must not report a false error.
    }
    if (after === null) {
      const records = await deps.store.listRecords();
      after = bookedById(records, readPayments(records), order.id, props.proposal);
    }
    if (after === null || after.id !== order.id) throw new Error('No se pudo revertir el anticipo.');
    return after;
  });
  if (out === null) {
    if (props.canWrite && !props.canWrite('pedidos')) throw new Error(NO_PEDIDOS_PERMISSION117);
    throw new Error('La sesión cambió. Vuelve a abrir el pedido.');
  }
  return out;
}
