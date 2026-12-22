/** Intents declarativos de detalle de pedido (#657 Major 2). Sin clic global ni observadores DOM. */
export type OrderDetailIntentKind118 =
  | 'open'
  | 'pay'
  | 'settle'
  | 'deliver'
  | 'cancel'
  | 'correct'
  | 'editDelivery'
  | 'receipt'
  | 'reopen';

export type OrderDetailIntent118 = {
  token: number;
  orderId: string;
  kind: OrderDetailIntentKind118;
  scope: string;
};

/** Cuenta, taller y sesiA3n: cambiar cualquiera invalida el intent. */
export function alcancePedido118(value: {
  port?: { deps?: { author?: unknown } } | null;
  ctx?: { data?: { workshop?: unknown; sessionKey?: unknown } } | null;
}): string {
  const workshop = value.ctx?.data?.workshop;
  const session = value.ctx?.data?.sessionKey;
  const author = value.port?.deps?.author;
  return `${String(workshop ?? '')}\u0002${String(session ?? '')}\u0002${String(author ?? '')}`;
}
