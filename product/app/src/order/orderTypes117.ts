import type { OrderRecord } from './repository';
import type { Payment } from './payments';
import type { PaymentReviewReason117 } from './paymentReview117';
import type { PaymentMethod } from '../../../shared/src/domain/order';
import type { Permission } from '../../../shared/src/domain/accounts';
import type { Booking117 } from '../../../shared/src/domain/booking-fields117';
import type { DeliveryEditInput117 } from '../../../shared/src/domain/delivery-edit117';
import type { Port117 } from '../quote/saveEditor117';
import type { Catalog117 } from '../quote/openEditor117';
import type { PrivatePhotos117 } from '../quote/privatePhotos117';
import type { CatalogDeps } from '../catalog/repository';
import type { AdvanceUndoReceipt118 } from './advanceReceipt118';
import type { OrderDetailIntentKind118 } from './orderIntent118';

export type AgendaItem117 = {
  order: OrderRecord;
  meta: Booking117;
  payments: Payment[];
  paid: number;
  balance: number;
  turn: string;
  stage: string;
  photoKey: string | null;
  blocked: boolean;
  size?: string;
  /** The write is queued but this is an optimistic row; actions wait for a fresh read. */
  reloading?: boolean;
  /** #657: exact opId of the advance write that produced this row, before the ACK changes its revision. */
  advanceOpId?: string;
  notice?: string;
  conflictOpId?: string;
  conflictOpIds?: string[];
};

export type OrdersProps117 = {
  port: Port117;
  ctx: Catalog117;
  photos: PrivatePhotos117;
  current: () => boolean;
  mutate: <T>(work: (deps: CatalogDeps, live?: () => boolean) => Promise<T>) => Promise<T | null>;
  home: () => void;
  initialId?: string;
  /** «Ver pedido y elegir foto» (#560): abre el pedido de `initialId` con su bloque de seguimiento abierto. */
  followOpen?: boolean;
  snapshot?: unknown;
  recorder?: string;
  receivers?: readonly string[];
  canWrite?: (permission: Permission | null) => boolean;
  /** Reabrir un pedido cancelado está reservado a administración (#555, #648). */
  isAdmin?: boolean;
  dismissConflict?: (opId: string) => Promise<boolean>;
  /** Bandeja global de Pagos por revisar abierta desde Más (#605), sin pedido seleccionado. */
  reviewInbox?: boolean;
  /** Vuelve a Más al cerrar la bandeja global; el origen recupera el foco. */
  onReviewBack?: () => void;
  /** Pedido abierto desde Avisos (F-24): al cerrar su detalle vuelve a la bandeja con el foco en el aviso. */
  onNoticeBack?: () => void;
  /** Fila concreta de Pagos por revisar abierta desde Avisos: enfoca por pedido y pago al montar la bandeja. */
  reviewTarget?: { orderId?: string; paymentId?: string };
  /** Omitir solo el foco inicial del resumen del detalle; el overlay confirmado de mostrador conserva el foco en Deshacer. */
  skipInitialDetailFocus?: boolean;
  /** #657 · Intención inicial declarativa al abrir el detalle desde otra pantalla (p. ej. comprobante). */
  initialDetailIntent?: OrderDetailIntentKind118;
};

export type EditDeliveryAction117 = DeliveryEditInput117 & {
  kind: 'editDelivery';
  /** Revision the editor opened; preferred names accepted for the exact write base. */
  baseRevision?: number;
  revision?: number;
  expectedRevision?: number;
  orderRevision?: number;
  /** Typed payload may also travel nested as `delivery`, `payload`, `fields`, `edit` or `deliveryEdit`. */
  delivery?: DeliveryEditInput117;
  payload?: DeliveryEditInput117;
  fields?: DeliveryEditInput117;
  edit?: DeliveryEditInput117;
  deliveryEdit?: DeliveryEditInput117;
};

export type OrderAction117 =
  | { kind: 'pay'; cents: number; method: PaymentMethod; at: string; receiver: string }
  | { kind: 'reverse'; paymentId: string; reason?: PaymentReviewReason117 }
  | { kind: 'flag'; paymentId: string; reason: PaymentReviewReason117 }
  | { kind: 'confirm'; paymentId: string }
  | { kind: 'correctDate'; paymentId: string; date: string }
  | { kind: 'prepare' | 'ready' | 'route' }
  | { kind: 'deliver'; day: string; time: string; name: string; relation: string; pickupByOther?: boolean }
  | { kind: 'cancel'; note: string; outcome: 'credito' | 'reembolso' | 'ninguno' }
  | { kind: 'correct'; reason: string; receipt?: AdvanceUndoReceipt118 }
  | EditDeliveryAction117;
