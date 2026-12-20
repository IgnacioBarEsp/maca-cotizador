// Seguimiento de pedidos de la web v1.17 (#560, change connect-workshop-order-tracking-web-v117). Lecturas y escrituras
// del dispositivo: el switch del taller (`setting.trackNew117`), el de cada pedido (`order.track117`) y el enlace que se
// comparte. El código lo genera el Worker al encender; aquí solo se lee. Las reglas puras están en
// shared/src/domain/tracking117.ts.
import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { DeliveryMode, OrderState } from '../../../shared/src/domain/order';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import {
  allowedTrackPhoto117,
  encodeTrack117,
  findOrderByFolio117,
  readTrack117,
  trackExpired117,
  trackImageKeys117,
  trackPhotoSources117,
  type Track117,
} from '../../../shared/src/domain/tracking117';

export { trackExpired117 };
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
 * The same rule as the public query (`trackOpen117`): the tracking data was removed, or the delivery or cancellation
 * is older than the Reglas y precios period. Without a period or a readable date, a delivered or cancelled order no
 * longer opens.
 */
export function orderTrack117(fields: Fields, recipientDays: number | null, now: Date, received: unknown = null): OrderTrack117 {
  const track = readTrack117(fields.track117);
  const code = typeof fields.trackCode117 === 'string' && fields.trackCode117.length > 0 ? fields.trackCode117 : null;
  return {
    on: track?.on === true,
    photoKey: track?.photoKey ?? null,
    code,
    expired: trackExpired117(fields, recipientDays, now, received),
  };
}

/** Valor de `track117` para encender o apagar conservando la foto elegida, si existe. */
export function trackChoice117(on: boolean, photoKey: string | null): Track117 {
  return photoKey ? { on, photoKey } : { on };
}

/** El enlace solo se muestra o copia con seguimiento encendido y código devuelto por el Worker para este encendido. */
export function trackCanShare117(track: Pick<OrderTrack117, 'on' | 'code'>): boolean {
  return track.on && track.code !== null;
}

/** Encendido localmente, esperando el código nuevo del Worker. */
export function trackPending117(track: Pick<OrderTrack117, 'on' | 'code'>): boolean {
  return track.on && track.code === null;
}

/** Enlace listo para compartir, o null mientras falte el código del Worker. */
export function trackShareLink117(origin: string, track: Pick<OrderTrack117, 'on' | 'code'>): string | null {
  const code = track.code;
  return track.on && code !== null ? trackLink117(origin, code) : null;
}

/** Enciende o apaga el seguimiento de un pedido, o cambia su foto. Pide «Gestionar pedidos y pagos». */
export async function saveOrderTrack117(deps: CatalogDeps, live: () => boolean, order: OrderRecord, next: Track117): Promise<true> {
  if (!live()) throw new Error(SESSION_CHANGED);
  // The app never sends a photo that the server would refuse (#560 review M3).
  const safe: Track117 = next.photoKey !== undefined && (await trackPhotos117(deps, order.fields)).allowed.has(next.photoKey)
    ? next
    : { on: next.on };
  const value = encodeTrack117(safe);
  const seen = order.fields.track117 ?? null;
  await deps.engine.update('order', order.id, { track117: value }, (existing) => {
    if (!live()) throw new Error(SESSION_CHANGED);
    if (existing.deleted) throw new Error(TRACK_CHANGED117);
    if ((existing.fields.track117 ?? null) !== seen) throw new Error(TRACK_CHANGED117);
    if (validateRecord('order', { ...existing.fields, track117: value })) throw new Error(TRACK_CHANGED117);
  });
  return true;
}

export type TrackPhotos117 = {
  /** La foto preferida del ramo (modelo y luego tarjeta compartida), o null. */
  bouquet: string | null;
  /** Todas las llaves permitidas ahora mismo para el seguimiento de este pedido. */
  allowed: ReadonlySet<string>;
};

/**
 * Estado de las fotos permitidas del seguimiento con la regla compartida: la del ramo del catálogo o la de la
 * tarjeta compartida, nunca una foto de referencia del pedido, de su cotización o de otro registro (D-022).
 */
export async function trackPhotos117(deps: Pick<CatalogDeps, 'store'>, fields: Fields): Promise<TrackPhotos117> {
  const references = new Set<string>(trackImageKeys117(fields));
  const quoteId = typeof fields.quoteId === 'string' ? fields.quoteId : null;
  const modelId = typeof fields.modelId === 'string' ? fields.modelId : null;
  const records = typeof deps.store.listRecords === 'function' ? deps.store.listRecords() : Promise.resolve([]);
  const [quote, model, all] = await Promise.all([
    quoteId ? deps.store.getRecord('quote', quoteId) : Promise.resolve(null),
    modelId ? deps.store.getRecord('model', modelId) : Promise.resolve(null),
    records,
  ]);
  const quoteFields = quote && !quote.deleted ? quote.fields : null;
  const modelFields = model && !model.deleted ? model.fields : null;
  if (quoteFields) for (const key of trackImageKeys117(quoteFields)) references.add(key);
  for (const record of all) {
    if (record.entity !== 'quote' && record.entity !== 'order') continue;
    for (const key of trackImageKeys117(record.fields)) references.add(key);
  }
  const sources = trackPhotoSources117(quoteFields, modelFields);
  const allowed = new Set<string>();
  for (const key of sources) if (allowedTrackPhoto117(key, sources, references)) allowed.add(key);
  const candidates = [
    modelFields?.photoKey,
    quoteFields?.shareImage === true ? quoteFields.sharePhotoKey : null,
  ];
  const bouquet = candidates.find((key): key is string => allowedTrackPhoto117(key, allowed, references)) ?? null;
  return { bouquet, allowed };
}

/** La foto del ramo que el seguimiento puede mostrar, con la misma regla que el Worker. */
export async function bouquetPhoto117(deps: Pick<CatalogDeps, 'store'>, fields: Fields): Promise<string | null> {
  return (await trackPhotos117(deps, fields)).bouquet;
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
