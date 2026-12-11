import { opRecordKey, recordKey, type Conflict, type FailedOp } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import type { RecoveredRecord } from '../../../shared/src/protocol/engine';
import { describeProblem } from '../catalog/repository';
import { formatMoney } from '../catalog/format';
import { isRejectedOrder, paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';

const entityNames: Record<EntityName, string> = {
  quote: 'Cotización', client: 'Ficha', material: 'Flor o insumo', model: 'Ramo',
  setting: 'Precios y descuentos', order: 'Pedido', payment: 'Pago',
};

function subject(entity: EntityName, proposed: Fields, saved?: Fields): string {
  if (entity === 'setting') {
    const names = Object.keys(proposed);
    if (names.length > 0 && names.every((key) => key === 'quoteValidDays' || key === 'depositPercent')) return 'Reglas de tus cotizaciones';
    return entityNames.setting;
  }
  // An order has no name: its folio is what the florist sees in Pedidos (sync-perdidas, M1).
  if (entity === 'order') {
    const folio = saved?.folio ?? proposed.folio;
    return typeof folio === 'string' && folio.trim() ? `${entityNames.order} ${folio.trim()}` : entityNames.order;
  }
  const key = entity === 'quote' ? 'title' : 'name';
  const name = saved?.[key] ?? proposed[key];
  return typeof name === 'string' && name.trim() ? `${entityNames[entity]} «${name.trim()}»` : entityNames[entity];
}

/** Her own name for the record, or what it is: «Borrar Ramo Luna», «Borrar esta clienta». */
const nameless: Partial<Record<EntityName, string>> = {
  quote: 'esta cotización', client: 'esta clienta', material: 'este insumo', model: 'este ramo',
  order: 'este pedido', payment: 'este pago',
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
  const about = name(record?.fields) || entries.map((entry) => name(entry.op.fields)).filter(Boolean).at(-1) || subject(op.entity, op.fields);
  return { label: 'Quitar aviso', datum: record ? 'Se quedó lo que ya estaba guardado.' : '',
    text: `Quitaste el aviso de ${about}.`, spoken: `volver a poner el aviso de ${about}` };
}

export function conflictNoticeAction({ op, current }: Conflict) {
  const value = current.fields[op.entity === 'quote' ? 'title' : 'name'];
  const about = typeof value === 'string' && value.trim() ? value.trim() : subject(op.entity, op.fields);
  return { text: `Quitaste el aviso de ${about}.`, spoken: `volver a poner el aviso de ${about}` };
}

export function quoteProblem(reason: string): string | undefined {
  const [, field, detail] = reason.split(':');
  if (field === 'lines' && detail === 'tamaño') return 'La receta ocupa más de 16 KB. Quita algunas líneas o acorta las notas.';
  if (field === 'registro' && detail === 'tamaño') return 'La cotización es demasiado grande. Quita algunas líneas o acorta las notas.';
  switch (field) {
    case 'clientId': return 'Primero elige para quién es la cotización.';
    case 'finalReason': return 'Escribe el motivo de ese precio antes de continuar.';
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
  if (reason === 'gone') return 'Se borró la cotización de este pedido.';
  if (reason === 'quote_not_accepted') return 'Tu socia cambió la cotización de este pedido antes de que llegara a tu cuenta.';
  return 'Este pedido no se pudo guardar en tu cuenta.';
}

export function failedChangeNotice(entry: FailedOp): string {
  const { op, reason, record } = entry;
  if (isRejectedOrder(entry)) {
    const description = typeof op.fields.description === 'string' && op.fields.description ? ` «${op.fields.description}»` : '';
    return `Pedido${description}. ${rejectedOrderReason(reason)} ${op.initialPayment ? 'El pedido y su pago siguen' : 'El pedido sigue'} en este teléfono.`;
  }
  if ((op.entity === 'payment' && reason === 'id_in_use') || (op.initialPayment && reason === 'payment_id_in_use')) {
    return 'Pago. Este pago ya quedó anotado. Revísalo en Pedidos.';
  }
  if ((op.entity === 'payment' && op.kind === 'append')
    || (op.initialPayment && reason === 'missing_order_payment')) {
    return 'Pago. Este pago no se sumó. Revísalo en Pedidos.';
  }
  return `${subject(op.entity, op.fields, record?.fields)}. ${failedRecovery(entry)}`;
}

function failedRecovery({ op, reason }: FailedOp): string {
  const [, field, detail] = reason.split(':');
  let recovery = SAVE_AGAIN;
  if (reason.startsWith('frozen_quote:') || (op.entity === 'quote' && reason === 'bad_state_transition')) {
    recovery = 'La cotización ya cambió de estado. Ábrela para ver cómo quedó. Si necesitas cambiar el precio o la receta, haz otra versión.';
  } else if (op.entity === 'quote' && reason.startsWith('bad_fields:')) {
    recovery = detail === 'calculo'
      ? 'Vuelve a abrir la cotización y revisa la receta y el precio final antes de guardar.'
      : quoteProblem(reason) ?? 'Vuelve a abrir la cotización, revisa los datos y guarda otra vez.';
  } else if (op.entity === 'client' && reason.startsWith('bad_fields:')) {
    recovery = field === 'phone' ? 'Revisa el número de teléfono en la ficha y guarda otra vez.'
      : 'Abre la ficha en «Clientes», revisa los datos y guarda otra vez.';
  } else if (reason === 'bad_fields:factors:par') {
    recovery = 'El cambio de precios quedó incompleto. Revisa la lista guardada antes de volver a guardar.';
  } else if (reason.startsWith('bad_fields:')) {
    const message = describeProblem(reason);
    if (message !== `Revisa ${field}.`) recovery = message;
  }
  return recovery;
}

export function conflictNotice({ op, current }: Conflict): string {
  const name = subject(op.entity, op.fields, current.fields);
  const recovery = op.entity === 'quote'
    ? 'Se guardó la versión que llegó primero. Ábrela para revisar qué quedó.'
    : 'Se guardó la versión que llegó primero. Vuelve a abrirla y revisa qué quedó antes de editar.';
  return `${name}. ${recovery}`;
}

/** What the engine kept in «recuperados» after the account was restored (D-019); an unreadable list counts as empty. */
export function readRecovered(raw: string | null | undefined): RecoveredRecord[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter((entry): entry is RecoveredRecord =>
      typeof entry === 'object' && entry !== null && typeof entry.entity === 'string' && typeof entry.id === 'string'
      && typeof entry.fields === 'object' && entry.fields !== null) : [];
  } catch {
    return [];
  }
}

/**
 * The «recuperados» still on the list: the ones marked «Ya lo capturé» are hidden, but stay in META.recovered (sync-perdidas).
 * An unreadable list of hidden keys hides nothing.
 */
export function visibleRecovered(raw: string | null | undefined, hiddenRaw: string | null | undefined): RecoveredRecord[] {
  let hidden: unknown = [];
  try {
    hidden = JSON.parse(hiddenRaw ?? '[]');
  } catch {
    hidden = [];
  }
  const keys = new Set(Array.isArray(hidden) ? hidden.filter((key): key is string => typeof key === 'string') : []);
  return readRecovered(raw).filter(({ entity, id }) => !keys.has(recordKey(entity, id)));
}

/**
 * One line per record the restore took from the account, so the florist can capture it again (sync-perdidas, M3).
 * A record that was already deleted has nothing to recapture.
 */
export function recoveredNotice({ entity, fields, deleted }: RecoveredRecord): string | null {
  if (deleted) return null;
  const text = (key: string) => typeof fields[key] === 'string' && String(fields[key]).trim() ? String(fields[key]).trim() : null;
  if (entity === 'order') {
    const parts = [text('folio') && `Pedido ${text('folio')}`, text('description') && `«${text('description')}»`, text('deliveryDate') && `entrega ${text('deliveryDate')}`];
    return parts.filter(Boolean).join(', ') || entityNames.order;
  }
  if (entity === 'payment') {
    const amount = Number(fields.amountCents);
    const parts = [Number.isSafeInteger(amount) ? `Pago de ${formatMoney(amount)}` : entityNames.payment, text('effectiveDate') && `del ${text('effectiveDate')}`];
    return parts.filter(Boolean).join(' ');
  }
  return subject(entity, fields);
}
