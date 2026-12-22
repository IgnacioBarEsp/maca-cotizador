/** Siguiente paso real de una fila de Agenda (#648/#657), sin DOM ni escritores. */
import type { AgendaItem117 } from './orderTypes117';

export type AgendaAdvancePlan118 =
  | { kind: 'blocked'; label: string }
  | { kind: 'closed'; label: string }
  | { kind: 'apply'; action: 'prepare' | 'ready' | 'route'; label: string }
  | { kind: 'detail'; mode: 'pay' | 'settle' | 'deliver' | null; label: string };

/**
 * Preparar y marcar listo siguen el flujo existente (tambiAn con saldo pendiente, como en la comanda).
 * Salir a ruta con envío y saldo pendiente solo abre el cobro existente; nunca ejecuta `route` directo.
 */
export function agendaAdvancePlan118(row: AgendaItem117): AgendaAdvancePlan118 {
  if (row.blocked) return { kind: 'blocked', label: 'Pedido bloqueado' };
  const state = row.order.state;
  if (state === 'cancelado' || state === 'entregado') return { kind: 'closed', label: 'Pedido cerrado' };
  if (state === 'confirmado') return { kind: 'apply', action: 'prepare', label: 'Empezar a preparar' };
  if (state === 'en_produccion') return { kind: 'apply', action: 'ready', label: 'Marcar listo' };
  if (state === 'listo') {
    if (row.order.modality === 'envio') {
      if (row.balance > 0) return { kind: 'detail', mode: 'settle', label: 'Cobrar' };
      return { kind: 'apply', action: 'route', label: 'Salir a ruta' };
    }
    return { kind: 'detail', mode: 'deliver', label: 'Confirmar recolección' };
  }
  if (state === 'en_camino') return { kind: 'detail', mode: 'deliver', label: 'Confirmar entrega' };
  if (state === 'pendiente_anticipo') {
    return { kind: 'detail', mode: row.balance > 0 ? 'pay' : null, label: 'Confirmar pedido' };
  }
  return { kind: 'closed', label: 'Pedido cerrado' };
}
