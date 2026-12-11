import type { Conflict, FailedOp } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import { describeProblem } from '../catalog/repository';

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
  const key = entity === 'quote' ? 'title' : 'name';
  const name = saved?.[key] ?? proposed[key];
  return typeof name === 'string' && name.trim() ? `${entityNames[entity]} «${name.trim()}»` : entityNames[entity];
}

/** Her own name for the record, or what it is: «Borrar Ramo Luna», «Borrar esta clienta». */
const nameless: Record<EntityName, string> = {
  quote: 'esta cotización', client: 'esta clienta', material: 'este insumo', model: 'este ramo',
  setting: 'estos precios', order: 'este pedido', payment: 'este pago',
};

/**
 * What taking a rejected change away really does (P-07, #256). `erased` holds the fields of the record that goes with it,
 * when it never reached the account; without it, only the notice goes.
 */
export function failedNoticeAction({ op, record }: FailedOp, erased: Fields | undefined) {
  const name = (fields: Fields | undefined) => {
    const value = fields?.[op.entity === 'quote' ? 'title' : 'name'];
    return typeof value === 'string' && value.trim() ? value.trim() : '';
  };
  if (erased) {
    const title = name(erased);
    const what = !title ? nameless[op.entity] : op.entity === 'quote' ? `la cotización ${title}` : title;
    return { label: `Borrar ${what}`, datum: 'Solo está en este teléfono.', text: `Borraste ${what}.`, spoken: `conservar ${what}` };
  }
  const about = name(record?.fields) || name(op.fields) || subject(op.entity, op.fields);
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

export function failedChangeNotice({ op, reason, record }: FailedOp): string {
  if ((op.entity === 'payment' && reason === 'id_in_use') || (op.initialPayment && reason === 'payment_id_in_use')) {
    return 'Pago. Este pago ya quedó anotado. Revísalo en Pedidos.';
  }
  if ((op.entity === 'payment' && (reason === 'gone' || reason === 'unknown_order'))
    || (op.initialPayment && reason === 'missing_order_payment')) {
    return 'Pago. Este pago no se sumó. Revísalo en Pedidos.';
  }
  const name = subject(op.entity, op.fields, record?.fields);
  const [, field, detail] = reason.split(':');
  let recovery = 'Abre lo que estabas editando, revisa tus cambios y vuelve a guardar.';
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
  return `${name}. ${recovery}`;
}

export function conflictNotice({ op, current }: Conflict): string {
  const name = subject(op.entity, op.fields, current.fields);
  const recovery = op.entity === 'quote'
    ? 'Se guardó la versión que llegó primero. Ábrela para revisar qué quedó.'
    : 'Se guardó la versión que llegó primero. Vuelve a abrirla y revisa qué quedó antes de editar.';
  return `${name}. ${recovery}`;
}
