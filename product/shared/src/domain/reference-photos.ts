import type { OrderState } from './order';
import { addDays, isExpired, localDate, type QuoteStatus } from './quote';

export const REFERENCE_PHOTO_LIMIT = 3;
export const REFERENCE_PHOTO_NOTE_LIMIT = 80;
const RETENTION_DAYS = 30;

export interface ReferencePhoto {
  key: string;
  note?: string;
}

export function canAddPhoto(photos: readonly ReferencePhoto[]) {
  return {
    canAdd: photos.length < REFERENCE_PHOTO_LIMIT,
    label: `${Math.min(photos.length, REFERENCE_PHOTO_LIMIT)} de ${REFERENCE_PHOTO_LIMIT}`,
  };
}

export function createReferencePhoto(key: string, note?: string | null): ReferencePhoto {
  const text = note?.trim();
  if (!text) return { key };
  if ([...text].length > REFERENCE_PHOTO_NOTE_LIMIT) {
    throw new RangeError(`La nota admite hasta ${REFERENCE_PHOTO_NOTE_LIMIT} caracteres.`);
  }
  return { key, note: text };
}

export function photoAltText(photo: ReferencePhoto): string {
  return photo.note || 'Foto de referencia';
}

interface PhotoHolder {
  photos?: readonly ReferencePhoto[];
}

export type ReferencePhotoEntity =
  | (PhotoHolder & { entity: 'quote'; id: string; status: QuoteStatus; validUntil?: string | null; closedAt?: string | null })
  | (PhotoHolder & { entity: 'order'; quoteId?: string | null; state?: OrderState; deliveredAt?: string | null; cancelledAt?: string | null });

/** Returns storage keys whose reference photos are due and have no remaining use in the supplied records. */
export function photosToPurge(entities: readonly ReferencePhotoEntity[], today: Date): string[] {
  const cutoff = addDays(localDate(today), -RETENTION_DAYS);
  const orderPhotoKeys = new Map<string, Set<string>>();
  for (const entity of entities) {
    if (entity.entity !== 'order' || !entity.quoteId) continue;
    const keys = orderPhotoKeys.get(entity.quoteId) ?? new Set<string>();
    for (const photo of entity.photos ?? []) keys.add(photo.key);
    orderPhotoKeys.set(entity.quoteId, keys);
  }

  const due = new Set<string>();
  const retained = new Set<string>();
  for (const entity of entities) {
    if (entity.entity === 'order') {
      const delivered = entity.deliveredAt ? new Date(entity.deliveredAt) : null;
      const cancelled = entity.state === 'cancelado' && (!entity.cancelledAt || Date.parse(entity.cancelledAt) <= today.getTime());
      const target = cancelled || (delivered && Number.isFinite(delivered.getTime()) && localDate(delivered) <= cutoff) ? due : retained;
      for (const photo of entity.photos ?? []) target.add(photo.key);
      continue;
    }

    const cancelled = (entity.status === 'cancelada' || entity.status === 'rechazada') && (!entity.closedAt || Date.parse(entity.closedAt) <= today.getTime());
    const target = cancelled || isExpired(entity, today) ? due : retained;
    const transferred = entity.status === 'aceptada' ? orderPhotoKeys.get(entity.id) : undefined;
    // A converted quote mirrors the photos that its order now owns.
    for (const photo of entity.photos ?? []) {
      if (!transferred?.has(photo.key)) target.add(photo.key);
    }
  }
  return [...due].filter((key) => !retained.has(key));
}

type ShareableInput =
  | { entity: 'quote'; title: string; finalPriceCents: number; validUntil: string }
  | { entity: 'order'; folio: string; description: string; totalCents: number };

/** Public data for the PDF, message and link. Select each field explicitly to keep photo data private. */
export function shareablePayload(record: ShareableInput): ShareableInput {
  if (record.entity === 'quote') {
    return { entity: 'quote', title: record.title, finalPriceCents: record.finalPriceCents, validUntil: record.validUntil };
  }
  return { entity: 'order', folio: record.folio, description: record.description, totalCents: record.totalCents };
}
