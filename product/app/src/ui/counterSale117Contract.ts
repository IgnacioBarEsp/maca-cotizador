/**
 * #624 · P-129 (v1.17): nombres públicos de la hoja real de venta en mostrador y de sus acciones.
 * El renderer responsive y las pruebas de UI usan estos identificadores; no son datos de dominio.
 */
export const COUNTER_SALE_117_SCREEN = 'CounterSale117' as const;

/** #624: la entrada P-129 permanece oculta hasta #628 salvo el interruptor exacto de entorno. */
export function counterSale117EntryEnabled(): boolean {
  return process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED === 'true';
}

export const COUNTER_SALE_117_ACTIONS = {
  open: 'counterSale117.open',
  confirm: 'counterSale117.confirm',
  reviewAck: 'counterSale117.reviewAck',
  undo: 'counterSale117.undo',
  returnToMenu: 'counterSale117.returnToMenu',
} as const;

export const COUNTER_SALE_117_SCREEN_NAMES = [COUNTER_SALE_117_SCREEN] as const;
export const COUNTER_SALE_117_ACTION_NAMES = [
  COUNTER_SALE_117_ACTIONS.open,
  COUNTER_SALE_117_ACTIONS.confirm,
  COUNTER_SALE_117_ACTIONS.reviewAck,
  COUNTER_SALE_117_ACTIONS.undo,
  COUNTER_SALE_117_ACTIONS.returnToMenu,
] as const;

export const COUNTER_SALE_117_MENU = 'quote-menu-117' as const;

export const COUNTER_SALE_117_LABELS = {
  title: 'Venta en mostrador',
  menuButton: 'Más opciones de cotización',
  menuLabel: 'Más opciones de cotización',
  menuEntry: 'Venta en mostrador',
  close: 'Volver al menú',
  confirmDeliver: 'Sí, cobrar y entregar',
  confirmReady: 'No, cobrar y dejar listo',
  question: '¿Se lleva el ramo ahora?',
  noteText: 'Registra el pago recibido en caja. MACA no mueve dinero.',
  reviewAck: 'Revisar cobro',
  undo: 'Deshacer',
  returnToMenu: 'Volver al menú',
  total: 'Total',
  bouquet: 'Ramo',
  size: 'Tamaño',
  method: 'Pago completo recibido por',
  busy: 'Registrando venta…',
  reviewingAck: 'Revisando cobro…',
  undoing: 'Deshaciendo venta…',
  loading: 'Cargando venta en mostrador…',
} as const;

/** Visual order of the payment selector in the v1.17 reference sheet. */
export const COUNTER_SALE_117_METHOD_ORDER = ['efectivo', 'tarjeta', 'transferencia', 'deposito'] as const;
