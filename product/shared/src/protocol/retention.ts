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

/** The records that arrive without personal data, by key: their traces must lose it too. */
export function clearedRecords(records: LocalRecord[]): Map<string, LocalRecord> {
  return new Map(records.filter((record) => record.deleted || isAnonymized(record)).map((record) => [recordKey(record.entity, record.id), record]));
}

/** A patch or a captured record without its personal fields; it does not gain an `anonymizedAt` it never had. */
function withoutPersonalFields(entity: EntityName, fields: Fields): Fields {
  const { anonymizedAt: _at, ...rest } = anonymizeFields(entity, fields, '');
  return fields.anonymizedAt ? { ...rest, anonymizedAt: fields.anonymizedAt } : rest;
}

/** The records an op carries: its own and, in a counter sale, the quote it accepts. */
export function opRecords(op: Operation): { key: string; fields: Fields }[] {
  return [
    { key: opRecordKey(op), fields: op.fields },
    ...(op.counterQuote ? [{ key: recordKey('quote', String(op.fields.quoteId)), fields: op.counterQuote.fields }] : []),
  ];
}

/** Keys of anonymized records: a map of them or just their keys. */
type ClearedKeys = { has(key: string): boolean };

/** Only the anonymized records among the cleared ones: a deleted record never expired (#222, tercera revisión). */
function anonymizedKeys(cleared: ReadonlyMap<string, LocalRecord>): ClearedKeys {
  return { has: (key) => isAnonymized(cleared.get(key)) };
}

/** The record a trace whose own record the server never kept depends on: the winner of a conflict or, for a rejected
 * order the server never saved, its quote. */
function followedKey(trace: FailedOp | Conflict): string | null {
  if ('current' in trace) return trace.current ? recordKey(trace.current.entity, trace.current.id) : null;
  const { op, record } = trace;
  return op.entity === 'order' && op.kind === 'create' && record === null && typeof op.fields.quoteId === 'string'
    ? recordKey('quote', op.fields.quoteId) : null;
}

/**
 * Whether a trace follows an anonymized record, so its personal fields must go too (segunda revisión de #222, H1 y H2).
 * A conflict follows the record that won when that one expired, like the order a quote already had (`order_exists`).
 * A rejected order that the server never saved follows its quote: the expired quote is the only signal this phone ever
 * gets of that sale. A deleted record is no such signal: the partner deleted it and the time limit never passed, so
 * the capture keeps its data for «Recuperar en una cotización» (tercera revisión, A1, A2 y A4).
 */
export function followsCleared(trace: FailedOp | Conflict, anonymized: ClearedKeys): boolean {
  const key = followedKey(trace);
  return key !== null && anonymized.has(key);
}

/**
 * The op without the personal fields of the cleared records it carries, or of all of its own when it follows an
 * anonymized record. Then it takes that record's `anonymizedAt`, as the server would have written it: a capture with
 * delivery keeps validating without its address and stays in «Pedidos por revisar» (tercera revisión, A3).
 */
function redactOp(op: Operation, cleared: ReadonlyMap<string, LocalRecord>, followed: LocalRecord | null = null): Operation {
  const self = cleared.has(opRecordKey(op));
  const quote = op.counterQuote && cleared.has(recordKey('quote', String(op.fields.quoteId)));
  const fields = self || followed ? withoutPersonalFields(op.entity, op.fields) : null;
  return {
    ...op,
    ...(fields && { fields: !self && followed && !fields.anonymizedAt ? { ...fields, anonymizedAt: String(followed.fields.anonymizedAt) } : fields }),
    ...(op.counterQuote && quote && { counterQuote: { ...op.counterQuote, fields: withoutPersonalFields('quote', op.counterQuote.fields) } }),
  };
}

/** The anonymized record a trace follows, if any. */
function followed(trace: FailedOp | Conflict, cleared: ReadonlyMap<string, LocalRecord>): LocalRecord | null {
  return followsCleared(trace, anonymizedKeys(cleared)) ? cleared.get(followedKey(trace)!) ?? null : null;
}

/**
 * The rejected op without personal data, or null when it carries no cleared record. The server record it keeps becomes
 * the cleared one, which also tells the engine to stop holding the edits behind it. Only an op that wrote a personal
 * field becomes `anonymized`: any other reason can still be corrected, and a captured payment keeps its reason and its
 * amount because the florist still reviews it in Pedidos.
 */
export function redactFailed(entry: FailedOp, cleared: ReadonlyMap<string, LocalRecord>): FailedOp | null {
  const follows = followed(entry, cleared);
  if (!follows && !opRecords(entry.op).some(({ key }) => cleared.has(key))) return null;
  const op = redactOp(entry.op, cleared, follows);
  const server = cleared.get(opRecordKey(entry.op));
  // A rejected order that only follows its quote keeps its own reason: the server never saw a personal field there.
  const personal = cleared.has(opRecordKey(entry.op)) && JSON.stringify(op.fields) !== JSON.stringify(entry.op.fields);
  return {
    ...entry,
    op,
    reason: personal && !entry.op.initialPayment ? ANONYMIZED : entry.reason,
    record: server ?? entry.record,
  };
}

/** A conflict also names the record that won, which can be another one (the order a quote already had). */
export function redactConflict(conflict: Conflict, cleared: ReadonlyMap<string, LocalRecord>): Conflict | null {
  const { op, current } = conflict;
  if (!(current && cleared.has(recordKey(current.entity, current.id))) && !opRecords(op).some(({ key }) => cleared.has(key))) return null;
  return {
    ...conflict,
    op: redactOp(op, cleared, followed(conflict, cleared)),
    ...(current && { current: { ...current, fields: withoutPersonalFields(current.entity, current.fields) } }),
  };
}

/** Whether the server already cleared the record of a rejected op: what waits behind it has nothing to wait for. */
export function isSettled({ op, reason, record }: FailedOp): boolean {
  return (reason === ANONYMIZED && op.kind === 'update')
    || Boolean(record && isAnonymized(record) && recordKey(record.entity, record.id) === opRecordKey(op));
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
