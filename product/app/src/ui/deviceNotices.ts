import { opRecordKey, type Conflict, type FailedOp } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import { ANONYMIZED } from '../../../shared/src/protocol/retention';
import { describeProblem } from '../catalog/repository';
import { futurePaymentDate, isRejectedOrder, isReversal, paymentAttempt, paymentReviews, reversalOutcome } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';

const entityNames: Record<EntityName, string> = {
  quote: 'Cotización', quoteMarks118: 'Marcas de cotización', quoteDiscount118: 'Descuento de cotización', client: 'Ficha', material: 'Flor o insumo', model: 'Ramo',
  setting: 'Precios', order: 'Pedido', orderMarks118: 'Marcas del pedido',
  retentionPolicy118: 'Limpieza del taller', retentionAction118: 'Limpieza del taller', retentionAudit118: 'Limpieza del taller',
  payment: 'Pago', redemption: 'Canje',
  calendarMeta118: 'Fechas', pageMeta118: 'Mi página',
};

function subject(entity: EntityName, proposed: Fields, saved?: Fields): string {
  if (entity === 'setting') {
    const names = Object.keys(proposed);
    if (names.length > 0 && names.every((key) => key === 'quoteValidDays' || key === 'depositPercent')) return 'Reglas de cotización';
    return entityNames.setting;
  }
  // #262 (M1): an order has no name; its folio says which one it is.
  if (entity === 'order') {
    const folio = saved?.folio ?? proposed.folio;
    if (typeof folio === 'string' && folio.trim()) return `${entityNames.order} ${folio.trim()}`;
  }
  const key = entity === 'quote' ? 'title' : 'name';
  const name = saved?.[key] ?? proposed[key];
  return typeof name === 'string' && name.trim() ? `${entityNames[entity]} «${name.trim()}»` : entityNames[entity];
}

/**
 * Review B: the groups of rejected changes that are only on this phone, the same ones whose row says so: a record that
 * never reached the account (its row offers «Borrar …», `erasing` holds it) and an order captured offline and refused.
 */
export function onlyHereGroups(failed: FailedOp[], erasing: ReadonlyMap<string, unknown>): number {
  return failedGroups(failed).filter(({ entries }) => entries.some(({ op }) => erasing.has(op.opId)) || isRejectedOrder(entries[0]!)).length;
}

/** Her own name for the record, or what it is: «Borrar Ramo Luna», «Borrar esta clienta». */
const nameless: Partial<Record<EntityName, string>> = {
  quote: 'esta cotización', quoteMarks118: 'estas marcas', quoteDiscount118: 'este descuento', client: 'esta clienta', material: 'este insumo', model: 'este ramo',
  order: 'este pedido', orderMarks118: 'estas marcas del pedido',
  retentionPolicy118: 'esta política de limpieza', retentionAction118: 'esta acción de limpieza', retentionAudit118: 'esta auditoría de limpieza',
  payment: 'este pago', redemption: 'este canje',
  calendarMeta118: 'estas fechas', pageMeta118: 'esta página',
};

/**
 * The rejected changes as the florist sees them: one notice per record, because «Borrar Ramo Luna» and its «Deshacer» are
 * about the bouquet and not about each time she saved it (P-07, M1). Those that are answered in Pedidos stay apart, and so
 * do prices and quote rules, which share a record and are reviewed in different screens.
 */
export function failedGroups(failed: FailedOp[]) {
  const payments = new Set(paymentReviews(failed).map(({ opId }) => opId));
  const groups = new Map<string, FailedOp[]>();
  for (const entry of failed) {
    const { op } = entry;
    const key = payments.has(op.opId) || rejectedOrderCapture(entry) ? op.opId : op.entity === 'setting' ? `${opRecordKey(op)}:${subject(op.entity, op.fields)}` : opRecordKey(op);
    groups.set(key, [...groups.get(key) ?? [], entry]);
  }
  return [...groups].map(([key, entries]) => ({ key, entries }));
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** «Pedido D1-0007» in the middle of a sentence: «Quitaste el aviso de pedido D1-0007.» (revisión nube 262a, m2). */
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * What taking a rejected change away really does (P-07, #256). `erased` holds the fields of the record that goes with it,
 * when it never reached the account; without it, only the notice goes.
 */
export function failedNoticeAction(entries: readonly FailedOp[], erased: Fields | undefined) {
  const { op } = entries.at(-1)!;
  const record = entries.map((entry) => entry.record).filter(Boolean).at(-1);
  const name = (fields: Fields | undefined) => {
    const value = fields?.[op.entity === 'quote' ? 'title' : 'name'];
    return typeof value === 'string' && value.trim() ? value.trim() : '';
  };
  // Prices and quote rules are never erased (`discardErases`): their notice only goes, as «Quitar aviso» (r2-5).
  if (erased && op.entity !== 'setting') {
    const title = name(erased);
    const what = !title ? nameless[op.entity] ?? 'este cambio' : op.entity === 'quote' ? `la cotización ${title}` : title;
    return { label: `Borrar ${what}`, datum: 'Solo está en este teléfono.', text: `${capital(what)} se borra al salir de aquí.`, spoken: `conservar ${what}` };
  }
  const about = name(record?.fields) || entries.map((entry) => name(entry.op.fields)).filter(Boolean).at(-1)
    || lower(subject(op.entity, op.fields, record?.fields));
  return { label: 'Quitar aviso', datum: record ? 'Se quedó lo que ya estaba guardado.' : '',
    text: `Quitaste el aviso de ${about}.`, spoken: `volver a poner el aviso de ${about}` };
}

export function conflictNoticeAction({ op, current }: Conflict) {
  const value = current?.fields[op.entity === 'quote' ? 'title' : 'name'];
  const about = typeof value === 'string' && value.trim() ? value.trim() : lower(subject(op.entity, op.fields, current?.fields));
  return { text: `Quitaste el aviso de ${about}.`, spoken: `volver a poner el aviso de ${about}` };
}

const DELETED_CLIENT = 'bad_fields:clientId:borrada';
const CHOOSE_ANOTHER_CLIENT = 'La clienta que elegiste ya no está en Clientes. Elige otra y vuelve a guardar.';
/** #288 (OC-ELIGE): a saved order's client can't be changed, so it says how to redo it instead of promising «Elige otra». */
const REDO_SALE = 'La clienta de este pedido ya no está en Clientes. Un pedido guardado no se puede cambiar: hazlo de nuevo con otra clienta.';

export function quoteProblem(reason: string): string | undefined {
  if (reason === DELETED_CLIENT) return CHOOSE_ANOTHER_CLIENT;
  const [, field, detail] = reason.split(':');
  if (field === 'lines' && detail === 'tamaño') return 'La receta ocupa más de 16 KB. Quita algunas líneas o acorta las notas.';
  if (field === 'registro' && detail === 'tamaño') return 'La cotización es demasiado grande. Quita algunas líneas o acorta las notas.';
  switch (field) {
    case 'clientId': return 'Primero elige para quién es la cotización.';
    case 'finalReason': return detail === 'texto' ? 'El motivo del precio es demasiado largo.' : undefined;
    case 'finalPriceCents': return 'Revisa el precio final.';
    case 'lines': return 'La receta debe tener de 1 a 60 líneas con cantidades y precios válidos.';
    case 'title': return 'Escribe un título corto para la cotización.';
    default: return undefined;
  }
}

const SAVE_AGAIN = 'Abre lo que estabas editando, revisa tus cambios y vuelve a guardar.';

/** One text for every rejected change of a record: its name once and each different thing to do, the general one only if alone. */
export function failedGroupNotice(entries: readonly FailedOp[]): string {
  if (entries.length === 1) return failedChangeNotice(entries[0]!);
  const recoveries = [...new Set(entries.map(failedRecovery))];
  const exact = recoveries.filter((text) => text !== SAVE_AGAIN);
  const names = entries.map(({ op, record }) => subject(op.entity, op.fields, record?.fields));
  return `${names.filter((name) => name.includes('«')).at(-1) ?? names.at(-1)}. ${(exact.length ? exact : recoveries).join(' ')}`;
}

/** Why the account did not take an order that stays whole in this phone (F-16). */
export function rejectedOrderReason(reason: string): string {
  if (reason === DELETED_CLIENT) return REDO_SALE;
  if (reason === 'gone') return 'Se borró la cotización de este pedido.';
  if (reason === 'quote_not_accepted') return 'Tu socia cambió la cotización de este pedido antes de que llegara a tu cuenta.';
  return 'Este pedido no se pudo guardar en tu cuenta.';
}

/** The retention cleared the record: it has no name to show and saving again is not possible (#222). */
const expired = (entity: EntityName) => `${entityNames[entity]}. Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.`;

/** «Pago de $350.00, del 8 de diciembre, en efectivo»: which payment, from what she tried to save (#262). */
function paymentSubject(fields: Fields, now: Date): string {
  const attempt = paymentAttempt(fields, now);
  const what = isReversal(fields) ? 'Anulación' : 'Pago';
  return attempt ? `${what} de ${attempt}` : what;
}

export const SIN_PERMISO = 'sin_permiso';
export const NO_PERMISSION = 'Tu cuenta no tiene permiso para este cambio y no se guardó. Pide a una administradora que te lo dé en «Cuenta».';

export function failedChangeNotice(entry: FailedOp, now = new Date()): string {
  const { op, reason, record } = entry;
  // P-21: a collaborator without the permission; nothing was saved in the account, and an administrator can grant it.
  if (reason === SIN_PERMISO) {
    const name = op.entity === 'payment' ? paymentSubject(op.fields, now) : subject(op.entity, op.fields, record?.fields);
    return `${name}. ${NO_PERMISSION}`;
  }
  if (isRejectedOrder(entry)) {
    const description = typeof op.fields.description === 'string' && op.fields.description ? ` «${op.fields.description}»` : '';
    return `Pedido${description}. ${rejectedOrderReason(reason)} ${op.initialPayment ? 'El pedido y su pago siguen' : 'El pedido sigue'} en este teléfono.`;
  }
  const payment = op.entity === 'payment' ? op.fields : op.initialPayment?.fields;
  // Revisión nube 262a (m3, N3): a refused reversal took nothing away; what is left depends on why it was refused.
  if (op.entity === 'payment' && isReversal(op.fields)) {
    const outcome = reversalOutcome(reason);
    const why = reason === 'id_in_use' ? 'Esta anulación ya quedó anotada.' : `No se aplicó${outcome ? `: ${outcome}` : ''}.`;
    return `${paymentSubject(op.fields, now)}. ${why} Revísala en Pedidos.`;
  }
  if ((op.entity === 'payment' && reason === 'id_in_use') || (op.initialPayment && reason === 'payment_id_in_use')) {
    return `${paymentSubject(payment!, now)}. Este pago ya quedó anotado. Revísalo en Pedidos.`;
  }
  if ((op.entity === 'payment' && (reason === 'gone' || reason === 'unknown_order'))
    || (op.initialPayment && reason === 'missing_order_payment')) {
    return `${paymentSubject(payment!, now)}. Este pago no se sumó. Revísalo en Pedidos.`;
  }
  if (reason === ANONYMIZED && op.kind === 'update') return expired(op.entity);
  // #262 (M2): any other refused payment waits in Pedidos, with what she tried to save.
  if (op.entity === 'payment') {
    const why = futurePaymentDate(op.fields, now) || reason === 'bad_fields:effectiveDate:futuro'
      ? 'Tu cuenta no acepta pagos con fecha futura. Corrige la fecha en Pedidos.'
      : 'Este pago no se sumó. Revísalo en Pedidos.';
    return `${paymentSubject(op.fields, now)}. ${why}`;
  }
  return `${subject(op.entity, op.fields, record?.fields)}. ${failedRecovery(entry)}`;
}

function failedRecovery(entry: FailedOp): string {
  const { op, reason } = entry;
  // In a group the record's name goes first once; an expired one says why it can't be saved (#222).
  if (reason === ANONYMIZED && op.kind === 'update') return 'Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.';
  const [, field, detail] = reason.split(':');
  let recovery = SAVE_AGAIN;
  if (reason.startsWith('frozen_quote:') || (op.entity === 'quote' && reason === 'bad_state_transition')) {
    recovery = 'La cotización ya cambió de estado. Ábrela para ver cómo quedó. Si necesitas cambiar el precio o la receta, haz otra versión.';
  } else if (op.entity === 'order' && reason === DELETED_CLIENT) {
    recovery = REDO_SALE;
  } else if (op.entity === 'quote' && reason.startsWith('bad_fields:')) {
    recovery = detail === 'calculo'
      ? 'Vuelve a abrir la cotización y revisa la receta y el precio final antes de guardar.'
      : quoteProblem(reason) ?? 'Vuelve a abrir la cotización, revisa los datos y guarda otra vez.';
  } else if (op.entity === 'client' && reason.startsWith('bad_fields:')) {
    recovery = field === 'phone' ? 'Revisa el número de teléfono en la ficha y guarda otra vez.'
      : 'Abre la ficha en «Clientes», revisa los datos y guarda otra vez.';
  } else if (reason === 'bad_fields:factors:par') {
    recovery = 'El cambio de precios quedó incompleto. Revisa la lista guardada antes de volver a guardar.';
  } else if (reason.startsWith('bad_fields:') && !entry.record && op.entity !== 'setting') {
    // Lote 1 (veredicto de Fable, 32): it never reached the account and «Abrir y corregir» comes in lote 6, so the
    // notice says what works today, next to its «Borrar» (failedNoticeAction).
    recovery = 'No se guardó en tu cuenta. Bórralo aquí y vuelve a crearlo' + (field === 'name' ? ' con otro nombre.' : '.');
  } else if (reason.startsWith('bad_fields:')) {
    const message = describeProblem(reason);
    if (message !== `Revisa ${field}.`) recovery = message;
  }
  return recovery;
}

export const PAYMENT_REPLACEMENT_CONFLICT = 'Otra persona corrigió este pago primero. Revisa la fecha.';

export function conflictNotice({ op, current }: Conflict): string {
  if (op.entity === 'payment' && op.kind === 'append' && typeof op.fields.replaces === 'string') {
    return PAYMENT_REPLACEMENT_CONFLICT;
  }
  // The server compares revisions before it looks at the retention, so an order edited offline ends here.
  if (current && op.kind === 'update' && op.entityId === current.id && current.fields.anonymizedAt) return expired(op.entity);
  const name = subject(op.entity, op.fields, current?.fields);
  const recovery = op.entity === 'quote'
    ? 'Se guardó la versión que llegó primero. Ábrela para revisar qué quedó.'
    : 'Se guardó la versión que llegó primero. Vuelve a abrirla y revisa qué quedó antes de editar.';
  return `${name}. ${recovery}`;
}
