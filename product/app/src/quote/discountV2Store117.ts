// Puente entre la metadata v2 en memoria y el lateral sincronizado quoteDiscount118.
import {
  QUOTE_DISCOUNT_ENTITY118,
  quoteDiscountFields118,
  readQuoteDiscount118,
  type QuoteDiscountBase118,
  type QuoteDiscountEntry118,
} from '../../../shared/src/domain/discount-sidecar118';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { Fields } from '../../../shared/src/protocol/types';
import type { Pair117 } from '../../../shared/src/domain/quote-options117';
import type { Catalog117 } from './openEditor117';
import {
  discountFingerprint117,
  type DiscountBase117,
  type DiscountBook117,
  type DiscountV2Meta117,
} from './discountV2_117';
import type { Port117 } from './saveEditor117';

function blankMap117<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>;
}

function wireBase117(base: DiscountBase117): QuoteDiscountBase118 {
  if (base.kind === 'manual') return { kind: 'manual', cents: base.cents };
  if (base.kind === 'rule') return { kind: 'rule', id: base.id };
  return { kind: 'auto' };
}

function appBase117(base: QuoteDiscountBase118): DiscountBase117 {
  if (base.kind === 'manual') return { kind: 'manual', cents: base.cents };
  if (base.kind === 'rule') return { kind: 'rule', id: base.id };
  return { kind: 'auto' };
}

export function discountBookEntries117(book: DiscountBook117 | undefined): QuoteDiscountEntry118[] {
  if (!book) return [];
  const out: QuoteDiscountEntry118[] = [];
  for (const meta of Object.values(book.v2 ?? {})) {
    out.push({
      option: meta.option,
      mode: 'v2',
      amountCents: meta.discountCents,
      reason: meta.reason,
      base: wireBase117(meta.base),
      fingerprint: meta.fingerprint,
    });
  }
  for (const choice of Object.values(book.legacy ?? {})) {
    out.push({
      option: choice.option,
      mode: 'legacy',
      target: wireBase117(choice.target),
      fingerprint: choice.fingerprint,
    });
  }
  return out;
}

export function discountBookFromEntries117(entries: readonly QuoteDiscountEntry118[]): DiscountBook117 | undefined {
  const v2 = blankMap117<DiscountV2Meta117>();
  const legacy = blankMap117<{ option: string; target: DiscountBase117; fingerprint: string }>();
  for (const entry of entries) {
    if (entry.mode === 'v2') {
      v2[entry.option] = {
        option: entry.option,
        discountCents: entry.amountCents,
        reason: entry.reason,
        base: appBase117(entry.base),
        fingerprint: entry.fingerprint,
      };
    } else {
      legacy[entry.option] = {
        option: entry.option,
        target: appBase117(entry.target),
        fingerprint: entry.fingerprint,
      };
    }
  }
  if (Object.keys(v2).length === 0 && Object.keys(legacy).length === 0) return undefined;
  return {
    ...(Object.keys(v2).length > 0 ? { v2 } : {}),
    ...(Object.keys(legacy).length > 0 ? { legacy } : {}),
  };
}

/** Solo conserva entradas cuyo fingerprint coincide con el borrador leído; si un Android viejo editó, se degrada. */
export function discountBookForPair117(
  book: DiscountBook117 | undefined,
  pair: Pair117,
): DiscountBook117 | undefined {
  if (!book) return undefined;
  const v2 = blankMap117<DiscountV2Meta117>();
  const legacy = blankMap117<{ option: string; target: DiscountBase117; fingerprint: string }>();
  for (const meta of Object.values(book.v2 ?? {})) {
    const part = pair.parts.find((entry) => entry.id === meta.option);
    if (!part) continue;
    const fingerprint = discountFingerprint117(pair, part);
    if (fingerprint !== meta.fingerprint) continue;
    v2[meta.option] = meta;
  }
  for (const choice of Object.values(book.legacy ?? {})) {
    const part = pair.parts.find((entry) => entry.id === choice.option);
    if (!part) continue;
    const fingerprint = discountFingerprint117(pair, part);
    if (fingerprint !== choice.fingerprint) continue;
    legacy[choice.option] = choice;
  }
  if (Object.keys(v2).length === 0 && Object.keys(legacy).length === 0) return undefined;
  return {
    ...(Object.keys(v2).length > 0 ? { v2 } : {}),
    ...(Object.keys(legacy).length > 0 ? { legacy } : {}),
  };
}

function sameFields117(a: Fields, b: Fields): boolean {
  const ak = Object.keys(a);
  if (ak.length !== Object.keys(b).length) return false;
  return ak.every((key) => Object.prototype.hasOwnProperty.call(b, key) && a[key] === b[key]);
}

/** Campos del lateral que viajan como compañero atómico de la operación de quote. */
export async function quoteDiscountCompanionFields117(
  port: Port117,
  proposal: string,
  book: DiscountBook117 | undefined,
  author: string,
  now: string,
): Promise<Fields | null | undefined> {
  try {
    const entries = discountBookEntries117(book);
    const existing = await port.deps.store.getRecord(QUOTE_DISCOUNT_ENTITY118, proposal);
    const live = existing && !existing.deleted ? existing : null;
    if (entries.length === 0 && live === null) return undefined;
    const createdBy = live && typeof live.fields['createdBy'] === 'string' ? live.fields['createdBy'] : author;
    const createdAt = live && typeof live.fields['createdAt'] === 'string' ? live.fields['createdAt'] : now;
    const fields = quoteDiscountFields118({
      quoteId: proposal,
      createdBy,
      createdAt,
      entries,
    });
    if (fields === null || validateRecord(QUOTE_DISCOUNT_ENTITY118, fields) !== null) return null;
    return fields;
  } catch {
    return null;
  }
}

export async function loadDiscountBook117(
  port: Port117,
  ctx: Catalog117,
  proposal: string,
  pair: Pair117,
): Promise<DiscountBook117 | undefined> {
  try {
    const record = await port.deps.store.getRecord(QUOTE_DISCOUNT_ENTITY118, proposal);
    if (!record || record.deleted) return undefined;
    const parsed = readQuoteDiscount118(record.fields, proposal);
    if (!parsed) return undefined;
    return discountBookForPair117(discountBookFromEntries117(parsed.entries), pair);
  } catch {
    return undefined;
  }
}
