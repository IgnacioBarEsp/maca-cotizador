import type { Conflict, FailedOp } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import { describeProblem } from '../catalog/repository';
import { futurePaymentDate, isRejectedOrder, paymentAttempt } from '../order/payments';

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
  // #262 (M1): an order has no name; its folio says which one it is.
  if (entity === 'order') {
    const folio = saved?.folio ?? proposed.folio;
    if (typeof folio === 'string' && folio.trim()) return `${entityNames.order} ${folio.trim()}`;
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

/** Why the account did not take an order that stays whole in this phone (F-16). */
export function rejectedOrderReason(reason: string): string {
  if (reason === 'gone') return 'Se borró la cotización de este pedido.';
  if (reason === 'quote_not_accepted') return 'Tu socia cambió la cotización de este pedido antes de que llegara a tu cuenta.';
  return 'Este pedido no se pudo guardar en tu cuenta.';
}

/** «Pago de $350.00, del 8 de diciembre, en efectivo»: which payment, from what she tried to save (#262). */
function paymentSubject(fields: Fields, now: Date): string {
  const attempt = paymentAttempt(fields, now);
  return attempt ? `Pago de ${attempt}` : 'Pago';
}

export function failedChangeNotice(failed: FailedOp, now = new Date()): string {
  const { op, reason, record } = failed;
  if (isRejectedOrder(failed)) {
    const description = typeof op.fields.description === 'string' && op.fields.description ? ` «${op.fields.description}»` : '';
    return `Pedido${description}. ${rejectedOrderReason(reason)} ${op.initialPayment ? 'El pedido y su pago siguen' : 'El pedido sigue'} en este teléfono.`;
  }
  const payment = op.entity === 'payment' ? op.fields : op.initialPayment?.fields;
  if ((op.entity === 'payment' && reason === 'id_in_use') || (op.initialPayment && reason === 'payment_id_in_use')) {
    return `${paymentSubject(payment!, now)}. Este pago ya quedó anotado. Revísalo en Pedidos.`;
  }
  if ((op.entity === 'payment' && (reason === 'gone' || reason === 'unknown_order'))
    || (op.initialPayment && reason === 'missing_order_payment')) {
    return `${paymentSubject(payment!, now)}. Este pago no se sumó. Revísalo en Pedidos.`;
  }
  // #262 (M2): any other refused payment waits in Pedidos, with what she tried to save.
  if (op.entity === 'payment') {
    const why = futurePaymentDate(op.fields, now) || reason === 'bad_fields:effectiveDate:futuro'
      ? 'Tu cuenta no acepta pagos con fecha futura. Corrige la fecha en Pedidos.'
      : 'Este pago no se sumó. Revísalo en Pedidos.';
    return `${paymentSubject(op.fields, now)}. ${why}`;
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
