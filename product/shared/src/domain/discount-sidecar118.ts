// Lateral sincronizado de descuento v2 (P-134). El registro canónico `quote` y su
// `draft117` conservan SOLO la proyección legacy exacta; la metadata v2 (base, monto,
// motivo real y margen elegido para legacy) vive aquí, una fila por cotización.
// Lectores v1.17 ignoran esta entidad y siguen abriendo la proyección fija.
import type { Fields } from '../protocol/types';

export const QUOTE_DISCOUNT_ENTITY118 = 'quoteDiscount118' as const;
export const QUOTE_DISCOUNT_VERSION118 = 1 as const;
export const QUOTE_DISCOUNT_MAX_ENTRIES118 = 2;
export const QUOTE_DISCOUNT_JSON_MAX_BYTES118 = 16 * 1024;

export type QuoteDiscountBase118 =
  | { kind: 'manual'; cents: number }
  | { kind: 'auto' }
  | { kind: 'rule'; id: string };

export type QuoteDiscountEntry118 =
  | {
      option: string;
      mode: 'v2';
      amountCents: number;
      reason: string;
      base: QuoteDiscountBase118;
      fingerprint: string;
    }
  | {
      option: string;
      mode: 'legacy';
      target: QuoteDiscountBase118;
      fingerprint: string;
    };

export type QuoteDiscountBook118 = {
  quoteId: string;
  version: 1;
  entries: readonly QuoteDiscountEntry118[];
};

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const FINGERPRINT_RE = /^[0-9a-f]{8,32}$/;
const NOTE_MAX = 500;
const UTF8 = new TextEncoder();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  if (Object.keys(value).length !== keys.length) return false;
  return keys.every((key) => Object.prototype.hasOwnProperty.call(value, key));
}

function wellFormed(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 >= text.length) return false;
      const next = text.charCodeAt(i + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function isOption(value: unknown): value is string {
  return typeof value === 'string' && ID_RE.test(value)
    && value !== '__proto__' && value !== 'prototype' && value !== 'constructor';
}

function isFingerprint(value: unknown): value is string {
  return typeof value === 'string' && FINGERPRINT_RE.test(value);
}

function isReason(value: unknown): value is string {
  return typeof value === 'string' && value.length <= NOTE_MAX && wellFormed(value);
}

function readBase(value: unknown): QuoteDiscountBase118 | null {
  if (!isRecord(value)) return null;
  if (exactKeys(value, ['kind', 'cents']) && value['kind'] === 'manual') {
    const cents = value['cents'];
    if (typeof cents !== 'number' || !Number.isSafeInteger(cents) || cents <= 0) return null;
    return { kind: 'manual', cents };
  }
  if (exactKeys(value, ['kind']) && value['kind'] === 'auto') return { kind: 'auto' };
  if (exactKeys(value, ['kind', 'id']) && value['kind'] === 'rule' && isOption(value['id'])) {
    return { kind: 'rule', id: value['id'] as string };
  }
  return null;
}

function cloneEntry(value: unknown): QuoteDiscountEntry118 | null {
  if (!isRecord(value)) return null;
  const mode = value['mode'];
  if (mode === 'v2') {
    if (!exactKeys(value, ['option', 'mode', 'amountCents', 'reason', 'base', 'fingerprint'])) return null;
    const option = value['option'];
    const amountCents = value['amountCents'];
    const reason = value['reason'];
    const base = readBase(value['base']);
    const fingerprint = value['fingerprint'];
    if (!isOption(option) || typeof amountCents !== 'number' || !Number.isSafeInteger(amountCents) || amountCents <= 0) return null;
    if (!isReason(reason) || !base || !isFingerprint(fingerprint)) return null;
    return { option, mode: 'v2', amountCents, reason, base, fingerprint };
  }
  if (mode === 'legacy') {
    if (!exactKeys(value, ['option', 'mode', 'target', 'fingerprint'])) return null;
    const option = value['option'];
    const target = readBase(value['target']);
    const fingerprint = value['fingerprint'];
    if (!isOption(option) || !target || target.kind === 'manual' || !isFingerprint(fingerprint)) return null;
    return { option, mode: 'legacy', target, fingerprint };
  }
  return null;
}

function utf8Bytes(text: string): number {
  return UTF8.encode(text).length;
}

/** Canonical entries JSON exactly as stored and validated. */
export function encodeQuoteDiscountEntries118(entries: readonly QuoteDiscountEntry118[]): string | null {
  try {
    if (!Array.isArray(entries) || entries.length > QUOTE_DISCOUNT_MAX_ENTRIES118) return null;
    const seen = new Set<string>();
    const ordered = [...entries].sort((a, b) => a.option.localeCompare(b.option));
    const out: QuoteDiscountEntry118[] = [];
    for (const entry of ordered) {
      const cloned = cloneEntry(entry);
      if (!cloned || seen.has(cloned.option)) return null;
      seen.add(cloned.option);
      out.push(cloned);
    }
    const text = JSON.stringify(out);
    return utf8Bytes(text) <= QUOTE_DISCOUNT_JSON_MAX_BYTES118 ? text : null;
  } catch {
    return null;
  }
}

export function parseQuoteDiscountEntries118(raw: unknown): QuoteDiscountEntry118[] | null {
  if (typeof raw !== 'string' || utf8Bytes(raw) > QUOTE_DISCOUNT_JSON_MAX_BYTES118) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length > QUOTE_DISCOUNT_MAX_ENTRIES118) return null;
  const entries: QuoteDiscountEntry118[] = [];
  const seen = new Set<string>();
  for (const value of parsed) {
    const entry = cloneEntry(value);
    if (!entry || seen.has(entry.option)) return null;
    seen.add(entry.option);
    entries.push(entry);
  }
  const canonical = encodeQuoteDiscountEntries118(entries);
  return canonical !== null && canonical === raw ? entries : null;
}

/** Dictionary check for the `entries` field. */
export function checkQuoteDiscountEntries118(value: unknown): string | null {
  return parseQuoteDiscountEntries118(value) === null ? 'json' : null;
}

export function checkQuoteDiscountVersion118(value: unknown): string | null {
  return value === QUOTE_DISCOUNT_VERSION118 ? null : 'version';
}

/** Canonical field map for create/update of the lateral row. */
export function quoteDiscountFields118(
  input: { quoteId: string; createdBy: string; createdAt: string; entries: readonly QuoteDiscountEntry118[] },
): Fields | null {
  if (!isOption(input.quoteId) || typeof input.createdBy !== 'string' || input.createdBy.length === 0
    || typeof input.createdAt !== 'string' || input.createdAt.length === 0) return null;
  const entries = encodeQuoteDiscountEntries118(input.entries);
  if (entries === null) return null;
  return {
    createdBy: input.createdBy,
    createdAt: input.createdAt,
    quoteId: input.quoteId,
    version: QUOTE_DISCOUNT_VERSION118,
    entries,
  };
}

/** Reads/validates a stored lateral row; malformed or foreign rows return null. */
export function readQuoteDiscount118(fields: Fields | null | undefined, expectedQuoteId?: string): QuoteDiscountBook118 | null {
  if (!fields || !isRecord(fields)) return null;
  const quoteId = fields['quoteId'];
  if (!isOption(quoteId) || (expectedQuoteId !== undefined && quoteId !== expectedQuoteId)) return null;
  if (fields['version'] !== QUOTE_DISCOUNT_VERSION118) return null;
  const entries = parseQuoteDiscountEntries118(fields['entries']);
  if (entries === null) return null;
  return { quoteId, version: QUOTE_DISCOUNT_VERSION118, entries };
}

import type { Pair117, Part117 } from './quote-options117';
function tempHash118(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 0x01000193) >>> 0;
    b = Math.imul(b + code, 0x85ebca6b) >>> 0;
    b = (b ^ (b >>> 13)) >>> 0;
  }
  return `${a.toString(16).padStart(8, '0')}${b.toString(16).padStart(8, '0')}${text.length.toString(16)}`;
}
function stable118(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable118);
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) out[key] = stable118((value as Record<string, unknown>)[key]);
    return out;
  }
  return value;
}
/** Huella canónica compartida con W7 para validar el lateral contra la proyección legacy. */
export function quoteDiscountPartFingerprint118(pair: Pair117, part: Part117): string {
  const text = JSON.stringify(stable118({
    intent: part.intent,
    status: part.status,
    rows: part.recipe.rows,
    budget: pair.budget,
    factors: pair.factors,
  }));
  return tempHash118(text);
}
