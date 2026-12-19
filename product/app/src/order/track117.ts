// Seguimiento de pedidos de la web v1.17 (#560, change connect-workshop-order-tracking-web-v117). Lecturas y escrituras
// del dispositivo: el switch del taller (`setting.trackNew117`), el de cada pedido (`order.track117`) y el enlace que se
// comparte. El código lo genera el Worker al encender; aquí solo se lee. Las reglas puras están en
// shared/src/domain/tracking117.ts.
import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { DeliveryMode, OrderState } from '../../../shared/src/domain/order';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { encodeTrack117, findOrderByFolio117, readTrack117, type Track117 } from '../../../shared/src/domain/tracking117';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import type { OrderRecord } from './repository';

/** Ruta de la página pública. El código viaja en el fragmento (`#acceso=`), que no llega al servidor web. */
export const TRACK_PATH117 = '/seguimiento';
export const NO_CATALOGO_PERMISSION117 =
  'No tienes permiso para catálogo, precios y reglas. Pide a una administradora que te lo active.';
export const TRACK_CHANGED117 = 'El pedido cambió. Revisa el último estado y vuelve a intentar.';
const SETTING_MISSING = 'No se pudieron cargar los ajustes del taller.';
const SETTING_CHANGED = 'Los ajustes cambiaron en otro teléfono. Vuelve a intentarlo.';
const SESSION_CHANGED = 'La sesión cambió. Vuelve a abrir Ajustes del taller.';
const PHOTO_KEY = /^[0-9a-f]{32}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------------------------------------------
// Ajustes del taller: «Activar en pedidos nuevos»
// ---------------------------------------------------------------------------------------------------------------

export type TrackSetting117 = {
  on: boolean;
  /** `retentionRecipientDays` de Reglas y precios: el plazo después de la entrega o la cancelación. */
  recipientDays: number | null;
  revision: number;
};

function readSetting117(record: LocalRecord | null): TrackSetting117 {
  if (!record || record.deleted) throw new Error(SETTING_MISSING);
  const days = record.fields.retentionRecipientDays;
  return {
    on: record.fields.trackNew117 === true,
    recipientDays: Number.isInteger(days) && (days as number) >= 1 ? (days as number) : null,
    revision: record.revision,
  };
}

export async function loadTrackSetting117(deps: Pick<CatalogDeps, 'store'>, live: () => boolean): Promise<TrackSetting117> {
  if (!live()) throw new Error(SESSION_CHANGED);
  const record = await deps.store.getRecord('setting', SETTING_ID);
  if (!live()) throw new Error(SESSION_CHANGED);
  return readSetting117(record);
}

/** Enciende o apaga «Activar en pedidos nuevos» sobre la revisión leída. Pide «Editar catálogo, precios y reglas». */
export async function saveTrackNew117(deps: CatalogDeps, live: () => boolean, base: TrackSetting117, on: boolean): Promise<TrackSetting117> {
  if (!live()) throw new Error(SESSION_CHANGED);
  await deps.engine.update('setting', SETTING_ID, { trackNew117: on }, (existing) => {
    if (!live()) throw new Error(SESSION_CHANGED);
    if (existing.deleted) throw new Error(SETTING_MISSING);
    if (existing.revision !== base.revision || (existing.fields.trackNew117 === true) !== base.on) throw new Error(SETTING_CHANGED);
    if (validateRecord('setting', { ...existing.fields, trackNew117: on })) throw new Error(SETTING_MISSING);
  });
  return readSetting117(await deps.store.getRecord('setting', SETTING_ID));
}

// ---------------------------------------------------------------------------------------------------------------
// Un pedido
// ---------------------------------------------------------------------------------------------------------------

export type OrderTrack117 = {
  on: boolean;
  photoKey: string | null;
  /** El código del enlace, o null mientras el Worker no lo devuelve. */
  code: string | null;
  /** El plazo terminó: ya no se puede activar y la consulta pública no abre. */
  expired: boolean;
};

/**
 * Como la consulta pública (`trackOpen117`): se retiraron los datos de entrega, o la entrega o la cancelación es más
 * vieja que el plazo de Reglas y precios. Sin plazo o sin fecha legible, un pedido entregado o cancelado ya no abre.
 */
export function trackExpired117(fields: Fields, recipientDays: number | null, now: Date): boolean {
  if (fields.anonymizedAt != null) return true;
  const ended = fields.state === 'entregado' ? fields.deliveredAt : fields.state === 'cancelado' ? fields.cancelledAt : undefined;
  if (fields.state !== 'entregado' && fields.state !== 'cancelado') return false;
  if (recipientDays === null) return true;
  const at = typeof ended === 'string' ? Date.parse(ended) : Number.NaN;
  if (!Number.isFinite(at)) return true;
  return now.getTime() - at >= recipientDays * DAY_MS;
}

export function orderTrack117(fields: Fields, recipientDays: number | null, now: Date): OrderTrack117 {
  const track = readTrack117(fields.track117);
  const code = typeof fields.trackCode117 === 'string' && fields.trackCode117.length > 0 ? fields.trackCode117 : null;
  return {
    on: track?.on === true,
    photoKey: track?.photoKey ?? null,
    code,
    expired: trackExpired117(fields, recipientDays, now),
  };
}

/** Enciende o apaga el seguimiento de un pedido, o cambia su foto. Pide «Gestionar pedidos y pagos». */
export async function saveOrderTrack117(deps: CatalogDeps, live: () => boolean, order: OrderRecord, next: Track117): Promise<true> {
  if (!live()) throw new Error(SESSION_CHANGED);
  const value = encodeTrack117(next);
  const seen = order.fields.track117 ?? null;
  await deps.engine.update('order', order.id, { track117: value }, (existing) => {
    if (!live()) throw new Error(SESSION_CHANGED);
    if (existing.deleted) throw new Error(TRACK_CHANGED117);
    if ((existing.fields.track117 ?? null) !== seen) throw new Error(TRACK_CHANGED117);
    if (validateRecord('order', { ...existing.fields, track117: value })) throw new Error(TRACK_CHANGED117);
  });
  return true;
}

/**
 * La foto del ramo que el seguimiento puede mostrar: la del ramo del catálogo o, si no hay, la de la tarjeta que se
 * compartió. Nunca una foto de referencia del pedido o de su cotización (D-022); el Worker lo vuelve a comprobar.
 */
export async function bouquetPhoto117(deps: Pick<CatalogDeps, 'store'>, fields: Fields): Promise<string | null> {
  const references = new Set<string>([...imageKeys(fields.imageKeys)]);
  const quoteId = typeof fields.quoteId === 'string' ? fields.quoteId : null;
  const modelId = typeof fields.modelId === 'string' ? fields.modelId : null;
  const [quote, model] = await Promise.all([
    quoteId ? deps.store.getRecord('quote', quoteId) : Promise.resolve(null),
    modelId ? deps.store.getRecord('model', modelId) : Promise.resolve(null),
  ]);
  if (quote && !quote.deleted) for (const key of imageKeys(quote.fields.imageKeys)) references.add(key);
  const candidates = [
    model && !model.deleted ? model.fields.photoKey : null,
    quote && !quote.deleted && quote.fields.shareImage === true ? quote.fields.sharePhotoKey : null,
  ];
  for (const key of candidates) {
    if (typeof key === 'string' && PHOTO_KEY.test(key) && !references.has(key)) return key;
  }
  return null;
}

function imageKeys(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

/** El valor de `track117` de un pedido nuevo con «Activar en pedidos nuevos» encendido, con la foto del ramo si hay. */
export function newTrack117(settingOn: boolean, photoKey: string | null): string | undefined {
  if (!settingOn) return undefined;
  return encodeTrack117(photoKey ? { on: true, photoKey } : { on: true });
}

// ---------------------------------------------------------------------------------------------------------------
// Folio, etiqueta y enlace
// ---------------------------------------------------------------------------------------------------------------

/** «Folio de un pedido anterior»: el pedido del taller activo con ese folio, sin mayúsculas ni espacios. */
export function findTrackOrder117(input: string, orders: readonly OrderRecord[]): OrderRecord | null {
  return findOrderByFolio117(input, orders);
}

/** El estado como lo nombra Ajustes del taller de v1.17: «Recogido» en una recolección entregada. */
export function trackStateLabel117(state: OrderState, modality: DeliveryMode): string {
  if (state === 'cancelado') return 'Cancelado';
  if (state === 'entregado') return modality === 'recoleccion' ? 'Recogido' : 'Entregado';
  const names: Record<Exclude<OrderState, 'cancelado' | 'entregado'>, string> = {
    pendiente_anticipo: 'Aceptada · Falta apartar',
    confirmado: 'Apartado',
    en_produccion: 'En preparación',
    listo: 'Listo',
    en_camino: 'En camino',
  };
  return names[state];
}

/** El enlace que se comparte: la página pública con el código en el fragmento. */
export function trackLink117(origin: string, code: string): string {
  return `${origin.replace(/\/+$/, '')}${TRACK_PATH117}#acceso=${encodeURIComponent(code)}`;
}

/** La página pública con el folio escrito y, si se conoce, el código: «Ver seguimiento de …». */
export function trackViewLink117(origin: string, folio: string | null, code: string | null): string {
  const hash = new URLSearchParams();
  if (code) hash.set('acceso', code);
  if (folio) hash.set('folio', folio);
  const tail = hash.toString();
  return `${origin.replace(/\/+$/, '')}${TRACK_PATH117}${tail ? `#${tail}` : ''}`;
}
