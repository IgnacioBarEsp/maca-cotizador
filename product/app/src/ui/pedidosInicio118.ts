// Inicio · Agenda de hoy real (#657 P-134). Reutiliza `useOrders117`/`readAgenda117` y los mismos
// escritores/guardas que Agenda; no abre otro lector, almacén ni motor de gestos.
import { useEffect, useState } from 'react';
import { localDate } from '../../../shared/src/domain/quote';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderDetailIntentKind118 } from '../order/orderIntent118';
import { agendaAdvancePlan118, type AgendaAdvancePlan118 } from '../order/agendaAdvance118';
import { orderExtensions117Enabled } from '../order/track117';
import { money117 } from '../quote/publicCard117';
import type { HomeRow117 } from './quoteHome117';
import {
  copiarFolioPedido118,
} from './gestosAdaptadores118';
import type { AccionGestos118, MenuGestos118 } from './gestosWeb118';
import type { AccionesPedidoInicio118 } from './gestosInicio118';
import { useOrders117 } from './useOrders117';

const SIN_PEDIDOS_INACTIVO118 = {
  port: {
    deps: {
      store: {},
      engine: {},
      author: '',
      now: () => new Date(0).toISOString(),
      newId: () => '',
    },
    current: () => false,
  },
  ctx: { key: 'inicio-sin-pedidos-118', data: { workshop: '', sessionKey: '' } },
  photos: {},
  current: () => false,
  mutate: async () => null,
  home: () => undefined,
  canWrite: () => false,
  recorder: '',
  receivers: [],
} as unknown as OrdersProps117;

/** Solo pedidos no cancelados cuya fecha de entrega es hoy; archivados y Papelera ya los excluyó `readAgenda117`. */
export function filasPedidoHoy118(rows: readonly AgendaItem117[], today: string): AgendaItem117[] {
  return rows
    .filter((row) => row.order.deliveryDate === today
      && row.order.state !== 'cancelado'
      && !row.order.archivedAt118
      && !row.order.binnedAt117)
    .slice()
    .sort((a, b) => {
      const doneA = a.order.state === 'entregado' ? 1 : 0;
      const doneB = b.order.state === 'entregado' ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;
      const turnA = a.turn || a.order.deliveryTime || '';
      const turnB = b.turn || b.order.deliveryTime || '';
      const byTurn = turnA.localeCompare(turnB, 'es');
      if (byTurn !== 0) return byTurn;
      return a.order.folio.localeCompare(b.order.folio, 'es');
    });
}

export function filaPedidoInicio118(row: AgendaItem117): HomeRow117 {
  const balance = row.balance > 0
    ? money117(row.balance)
    : row.balance < 0
      ? `Pagado de más ${money117(-row.balance)}`
      : 'Pagado';
  return {
    id: row.order.id,
    title: row.order.description || row.meta.job || row.order.folio || 'Pedido',
    detail: row.meta.buyer || (row.order.origin === 'mostrador' ? 'Mostrador' : 'Sin clienta'),
    badge: row.stage || 'Pedido',
    balance,
    delivery: row.order.modality === 'envio',
    orderId: row.order.id,
    hasPayments: row.payments.length > 0,
  };
}

export function pedidosHoyInicio118(rows: readonly AgendaItem117[], today: string): HomeRow117[] {
  return filasPedidoHoy118(rows, today).map(filaPedidoInicio118);
}

/**
 * Un solo hook de pedidos para Inicio: usa el mismo `useOrders117` de Agenda (proyección, permiso,
 * sesión/taller, PIN y refresco por snapshot del SyncEngine). Sin `homeOrders` queda inerte.
 */
export function usePedidosInicio118(orders: OrdersProps117 | undefined) {
  const h = useOrders117(orders ?? SIN_PEDIDOS_INACTIVO118);
  const [today, setToday] = useState(() => localDate(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setToday(localDate(new Date())), 60_000);
    return () => clearInterval(timer);
  }, []);
  let vigente = false;
  if (orders !== undefined) {
    try {
      vigente = orders.current() && orders.port.current(orders.ctx);
    } catch {
      vigente = false;
    }
  }
  const rows = vigente ? filasPedidoHoy118(h.rows, today) : [];
  const feed = rows.map(filaPedidoInicio118);
  const canWrite = (): boolean => {
    if (!orders) return false;
    try {
      if (!orders.current() || !orders.port.current(orders.ctx)) return false;
      return orders.canWrite ? orders.canWrite('pedidos') : true;
    } catch {
      return false;
    }
  };
  return { h, rows, feed, today, vigente, canWrite };
}

export type OpcionesAccionesPedidoInicio118 = {
  fila: AgendaItem117;
  vivo: () => boolean;
  puedeEscribir: () => boolean;
  abrir: (orderId: string, kind: OrderDetailIntentKind118) => void;
  avanzar: (fila: AgendaItem117, plan: Extract<AgendaAdvancePlan118, { kind: 'apply' }>) => void;
  archivar: (fila: AgendaItem117) => void;
  copiarFolio?: (folio: string) => void;
  extensiones?: boolean;
};

/** Mismo menú y bandeja que la fila de Agenda, siempre ligado al id exacto de esta fila. */
export function accionesPedidoInicioReal118(opts: OpcionesAccionesPedidoInicio118): AccionesPedidoInicio118 {
  if (!opts.vivo()) return { izq: [], menu: null };
  const { fila } = opts;
  const id = fila.order.id;
  const state = fila.order.state;
  const activo = state !== 'cancelado' && state !== 'entregado';
  const plan = agendaAdvancePlan118(fila);
  const extensiones = opts.extensiones ?? orderExtensions117Enabled();
  const can = opts.puedeEscribir();
  const vivo = (): boolean => opts.vivo();
  const puedeEscribir = (): boolean => vivo() && opts.puedeEscribir();
  const copiar = opts.copiarFolio ?? ((folio: string) => { void copiarFolioPedido118(folio); });
  const abrir = (kind: OrderDetailIntentKind118): void => {
    if (vivo()) opts.abrir(id, kind);
  };
  const abrirEscritura = (kind: OrderDetailIntentKind118): void => {
    if (puedeEscribir()) abrir(kind);
  };
  const avanzar = (): void => {
    const currentPlan = agendaAdvancePlan118(fila);
    if (!puedeEscribir() || currentPlan.kind === 'blocked' || currentPlan.kind === 'closed') return;
    if (currentPlan.kind === 'apply') {
      opts.avanzar(fila, currentPlan);
      return;
    }
    abrir(currentPlan.mode ?? 'open');
  };

  const izq: AccionGestos118[] = [];
  if (can && vivo() && activo && fila.balance > 0) {
    izq.push({
      t: 'Cobrar', ico: 'cobrar', tono: 'oro',
      puede: () => puedeEscribir(),
      run: () => abrirEscritura('pay'),
    });
  }
  if (can && vivo() && activo && extensiones) {
    izq.push({
      t: 'Entrega', ico: 'entrega', tono: 'azul',
      puede: () => puedeEscribir() && opts.extensiones !== false,
      run: () => abrirEscritura('editDelivery'),
    });
  }
  if (can && vivo() && state === 'entregado') {
    izq.push({
      t: 'Archivar', ico: 'archivar', tono: 'tinta',
      puede: () => puedeEscribir(),
      run: () => {
        if (puedeEscribir()) opts.archivar(fila);
      },
    });
  }

  const items: AccionGestos118[] = [];
  if (can && vivo() && activo && (plan.kind === 'apply' || plan.kind === 'detail')) {
    items.push({
      t: plan.label, ico: 'check', tono: 'verde',
      puede: () => puedeEscribir(),
      run: () => avanzar(),
    });
  }
  if (can && vivo() && activo && fila.balance > 0) {
    items.push({
      t: 'Anotar pago', ico: 'cobrar', tono: 'oro',
      puede: () => puedeEscribir(),
      run: () => abrirEscritura('pay'),
    });
  }
  if (can && vivo() && activo && extensiones) {
    items.push({
      t: 'Cambiar la entrega', ico: 'entrega',
      puede: () => puedeEscribir() && opts.extensiones !== false,
      run: () => abrirEscritura('editDelivery'),
    });
  }
  items.push({
    t: 'Ver la receta', ico: 'receta',
    puede: () => vivo(),
    run: () => abrir('open'),
  });
  if (fila.payments.length > 0) {
    items.push({
      t: 'Ver el comprobante', ico: 'comprobante',
      puede: () => vivo(),
      run: () => abrir('receipt'),
    });
  }
  items.push({
    t: 'Copiar folio', ico: 'copiar',
    puede: () => vivo(),
    run: () => {
      if (vivo()) copiar(fila.order.folio);
    },
  });
  if (can && vivo() && state === 'entregado') {
    items.push({
      t: 'Archivar', ico: 'archivar', tono: 'tinta',
      puede: () => puedeEscribir(),
      run: () => {
        if (puedeEscribir()) opts.archivar(fila);
      },
    });
  }
  if (can && vivo() && activo) {
    items.push({
      t: 'Cancelar pedido', ico: 'cancelar', tono: 'rojo',
      puede: () => puedeEscribir(),
      run: () => abrirEscritura('cancel'),
    });
  }

  const menu: MenuGestos118 = {
    t: `Pedido ${fila.order.folio}`,
    s: fila.meta.buyer || fila.order.description || 'Agenda de hoy',
    items,
  };
  return { izq, menu };
}
