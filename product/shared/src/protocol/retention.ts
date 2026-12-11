// What the retention (D-019, #97) must also clear on this device (#222): the server anonymizes a record and the phone
// receives it clean, but its rejected and conflicting ops, its copy in "recuperados" and its downloaded reference
// images are kept apart. Pending ops are never touched here: only the answer of the server takes them out of the outbox.
import { anonymizeFields } from '../domain/dictionary';
import { opRecordKey, recordKey, type Conflict, type FailedOp, type LocalRecord } from './store';
import type { EntityName, Fields, Operation } from './types';

/** Reason of the server for a personal field written on an anonymized record. */
export const ANONYMIZED = 'anonymized';
/** Photos live in the local `meta`, one entry per key, and the keys still to upload in one list. */
export const IMAGE_META_PREFIX = 'img:';
export const IMAGE_QUEUE_META = 'imageQueue';

export function isAnonymized(record: { deleted: boolean; fields: Fields } | null | undefined): boolean {
  return Boolean(record && !record.deleted && record.fields.anonymizedAt);
}

/** Keys of the anonymized records among the given ones: their traces must lose the personal fields. */
export function anonymizedKeys(records: LocalRecord[]): Set<string> {
  return new Set(records.filter(isAnonymized).map((record) => recordKey(record.entity, record.id)));
}

/** A patch or a captured record without its personal fields; it does not gain an `anonymizedAt` it never had. */
function withoutPersonalFields(entity: EntityName, fields: Fields): Fields {
  const { anonymizedAt: _at, ...rest } = anonymizeFields(entity, fields, '');
  return fields.anonymizedAt ? { ...rest, anonymizedAt: fields.anonymizedAt } : rest;
}

function redactOp(op: Operation): Operation {
  return { ...op, fields: withoutPersonalFields(op.entity, op.fields) };
}

/**
 * The rejected op without personal data, or null when it does not belong to an anonymized record. What it asked for
 * can no longer be saved, so its reason becomes `anonymized`; a captured payment keeps its reason and its amount,
 * because the florist still reviews it in Pedidos.
 */
export function redactFailed(entry: FailedOp, keys: ReadonlySet<string>): FailedOp | null {
  if (!keys.has(opRecordKey(entry.op))) return null;
  const { record } = entry;
  return {
    ...entry,
    op: redactOp(entry.op),
    reason: entry.op.initialPayment ? entry.reason : ANONYMIZED,
    record: record && { ...record, fields: withoutPersonalFields(record.entity, record.fields) },
  };
}

/** A conflict also names the record that won, which can be another one (the order a quote already had). */
export function redactConflict(conflict: Conflict, keys: ReadonlySet<string>): Conflict | null {
  const { op, current } = conflict;
  if (!keys.has(opRecordKey(op)) && !keys.has(recordKey(current.entity, current.id))) return null;
  return { ...conflict, op: redactOp(op), current: { ...current, fields: withoutPersonalFields(current.entity, current.fields) } };
}

/** Reference images a record or an op lists. Catalog photos (`photoKey`, `sharePhotoKey`) are never among them. */
export function referenceImages(fields: Fields): string[] {
  try {
    const keys: unknown = JSON.parse(String(fields.imageKeys ?? '[]'));
    return Array.isArray(keys) ? keys.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

/** Every image a record still shows: its reference images and its catalog or shared photo. */
export function imagesInUse(fields: Fields): string[] {
  return [...referenceImages(fields), ...[fields.photoKey, fields.sharePhotoKey].filter((key): key is string => typeof key === 'string')];
}
