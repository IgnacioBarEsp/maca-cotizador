import type { Conflict, FailedOp } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import { ANONYMIZED } from '../../../shared/src/protocol/retention';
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

/** The retention cleared the record: it has no name to show and saving again is not possible (#222). */
const expired = (entity: EntityName) => `${entityNames[entity]}. Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.`;

export function failedChangeNotice({ op, reason, record }: FailedOp): string {
  if ((op.entity === 'payment' && reason === 'id_in_use') || (op.initialPayment && reason === 'payment_id_in_use')) {
    return 'Pago. Este pago ya quedó anotado. Revísalo en Pedidos.';
  }
  if ((op.entity === 'payment' && (reason === 'gone' || reason === 'unknown_order'))
    || (op.initialPayment && reason === 'missing_order_payment')) {
    return 'Pago. Este pago no se sumó. Revísalo en Pedidos.';
  }
  if (reason === ANONYMIZED && op.kind === 'update') return expired(op.entity);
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
  // The server compares revisions before it looks at the retention, so an order edited offline ends here.
  if (op.kind === 'update' && op.entityId === current.id && current.fields.anonymizedAt) return expired(op.entity);
  const name = subject(op.entity, op.fields, current.fields);
  const recovery = op.entity === 'quote'
    ? 'Se guardó la versión que llegó primero. Ábrela para revisar qué quedó.'
    : 'Se guardó la versión que llegó primero. Vuelve a abrirla y revisa qué quedó antes de editar.';
  return `${name}. ${recovery}`;
}
