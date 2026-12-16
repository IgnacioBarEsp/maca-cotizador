// Lo que se ve de un pedido (#416, F4): siete estados internos, cuatro etapas visibles y un solo paso siguiente.
import type { DeliveryEvent, DeliveryMode, OrderState } from '../../../shared/src/domain/order';
import { NOT_RECORDED } from './advance';
import type { OrderRecord } from './repository';

export const STAGES = ['Apartado', 'Armando', 'Listo', 'Entregado'] as const;
const STAGE_OF: Record<Exclude<OrderState, 'cancelado'>, 0 | 1 | 2 | 3> = {
  pendiente_anticipo: 0, confirmado: 0, en_produccion: 1, listo: 2, en_camino: 2, entregado: 3,
};

/** En qué etapa va, de 0 a 3; -1 si se canceló. */
export const stageIndex = (state: OrderState): number => (state === 'cancelado' ? -1 : STAGE_OF[state]);

export const stageLabel = (state: OrderState): string => (state === 'cancelado' ? 'Cancelado' : STAGES[STAGE_OF[state]]);

/** Para las listas y el comprobante: la etapa, o que el envío ya salió. */
export const stageDetail = (state: OrderState): string => (state === 'en_camino' ? 'Ya salió' : stageLabel(state));

export type NextStep = 'armar' | 'listo' | 'entregar';

export const NEXT_LABEL: Record<NextStep, string> = { armar: 'Empezar a armar', listo: 'Ya está listo', entregar: 'Entregado' };

export function nextStep(state: OrderState): NextStep | null {
  if (state === 'pendiente_anticipo' || state === 'confirmado') return 'armar';
  if (state === 'en_produccion') return 'listo';
  return state === 'listo' || state === 'en_camino' ? 'entregar' : null;
}

/** Los estados a los que puede regresar, sin repetir etapa: de «Listo» se regresa a «Armando» o a «Apartado». */
export function correctionStages(states: readonly OrderState[], current: OrderState): { state: OrderState; label: string }[] {
  const seen = new Map<string, OrderState>();
  for (const state of states) if (stageLabel(state) !== stageLabel(current)) seen.set(stageLabel(state), state);
  return [...seen].map(([label, state]) => ({ state, label }));
}

const firstName = (name: string | null | undefined): string | null => name?.trim().split(/\s+/)[0] || null;

export type Receiver = { name: string; relation: string };

/** Los botones de «¿Quién lo recibió?». Con «Otra persona» se escribe el nombre. */
export function receiverChoices(modality: DeliveryMode, expected: string | null): { label: string; receiver: Receiver | null }[] {
  const known = expected ? [{ label: expected, receiver: { name: expected, relation: 'Quien lo esperaba' } }] : [];
  const others = modality === 'envio' ? ['Un familiar', 'Vecino o recepción'].map((label) => ({ label, receiver: { name: label, relation: label } })) : [];
  return [...known, ...others, { label: 'Otra persona', receiver: null }];
}

/** Quién recibió, para el historial: sin el relleno de la app y sin repetir lo mismo dos veces. */
export function receiverLine(event: Pick<DeliveryEvent, 'receiverName' | 'receiverRelation'>): string | null {
  const parts = [event.receiverName, event.receiverRelation].filter((part): part is string => Boolean(part) && part !== NOT_RECORDED);
  return [...new Set(parts)].join(' · ') || null;
}

/** El aviso para la clienta: ya está listo, o ya se entregó. Nunca dice el saldo ni quién lo recibió. */
export function clientNews(order: Pick<OrderRecord, 'state' | 'modality' | 'description'>, client: string | null): string {
  const hello = firstName(client) ? `Hola, ${firstName(client)}. ` : 'Hola. ';
  if (order.state !== 'entregado') return `${hello}Tu pedido «${order.description}» ya está listo. Te esperamos en la tienda.`;
  return order.modality === 'envio' ? `${hello}Tu pedido «${order.description}» ya se entregó. ¡Gracias por tu compra!`
    : `${hello}¡Gracias por tu compra! Esperamos que te guste tu pedido «${order.description}».`;
}

/** «Avisarle a Rosa»; sin clienta no hay a quién avisar. */
export const newsLabel = (client: string | null): string | null => (firstName(client) ? `Avisarle a ${firstName(client)}` : null);
