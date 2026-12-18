import type { DetailedPair117 } from './quote-details117';
import { reviewPair117 } from './quote-options117';

export type Selection117 = { option: string; size: string; source: 'none' | 'attached' | 'catalog' | 'chosen'; key: string | null };
export type Confirmation117 = { version: string; percent: number; terms: string; how: 'En el mensaje' | 'En la tarjeta' | 'No incluir'; folio: string | null; options: readonly Selection117[] };

const VERSION_RE = /^[A-Za-z0-9_-]{1,96}$/;
const FOLIO_RE = /^D\d{1,9}-(\d{4,9})$/;
const KEY_RE = /^[0-9a-f]{32}$/;
const CTRL_RE = /[\u0000-\u001F\u007F-\u009F]/;

function utf8Bytes117(text: string): number {
  let n = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length) {
      const d = text.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) { n += 4; i += 1; } else n += 3;
    } else n += 3;
  }
  return n;
}

function isRecord117(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function folioOk117(folio: string): boolean {
  const m = FOLIO_RE.exec(folio);
  const suffix = m?.[1];
  return suffix !== undefined && Number(suffix) > 0;
}

export function readConfirmation117(raw: unknown, pair: DetailedPair117): Confirmation117 | null {
  if (typeof raw !== 'string' || utf8Bytes117(raw) > 16384) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return null; }
  if (!isRecord117(parsed)) return null;
  const version = parsed.version;
  const percent = parsed.percent;
  const terms = parsed.terms;
  const how = parsed.how;
  const folio = parsed.folio;
  const rawOptions = parsed.options;
  if (typeof version !== 'string' || !VERSION_RE.test(version)) return null;
  if (typeof percent !== 'number' || !Number.isInteger(percent) || percent < 0 || percent > 100) return null;
  if (typeof terms !== 'string' || terms.trim() !== terms || terms.length > 3000) return null;
  if (how !== 'En el mensaje' && how !== 'En la tarjeta' && how !== 'No incluir') return null;
  if (folio !== null && (typeof folio !== 'string' || !folioOk117(folio))) return null;
  if (!pair || !pair.details) return null;
  const parts = pair.parts;
  if (!Array.isArray(parts) || parts.length < 1 || parts.length > 2) return null;
  if (!Array.isArray(rawOptions) || rawOptions.length !== parts.length) return null;
  const opts: readonly unknown[] = rawOptions;
  const privateKeys = new Set<string>();
  for (const part of parts) if (part.photoKey !== null) privateKeys.add(part.photoKey);
  const selections: Selection117[] = [];
  for (let i = 0; i < opts.length; i++) {
    const part = parts[i];
    const rawOpt = opts[i];
    if (!part || !isRecord117(rawOpt)) return null;
    const option = rawOpt.option;
    const size = rawOpt.size;
    const source = rawOpt.source;
    const key = rawOpt.key;
    if (typeof option !== 'string' || option !== part.id) return null;
    if (typeof size !== 'string' || size.length > 120 || CTRL_RE.test(size)) return null;
    if (source !== 'none' && source !== 'attached' && source !== 'catalog' && source !== 'chosen') return null;
    if (key !== null && (typeof key !== 'string' || !KEY_RE.test(key))) return null;
    if (source === 'none') {
      if (key !== null) return null;
    } else {
      if (typeof key !== 'string') return null;
      if (source === 'attached') {
        if (part.photoKey === null || key !== part.photoKey) return null;
      } else if (privateKeys.has(key) || (source === 'catalog' && part.model === null)) return null;
    }
    selections.push({ option, size, source, key: key === null ? null : key });
  }
  const normalized: Confirmation117 = { version, percent, terms, how, folio, options: selections };
  if (JSON.stringify(normalized) !== raw) return null;
  const sent = reviewPair117(pair, pair.scope, version);
  if (!sent || sent.options.length !== parts.length) return null;
  for (const option of sent.options) if (!(option.priceCents > 0)) return null;
  return normalized;
}

export function confirmedKeys117(pair: DetailedPair117, c: Confirmation117): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  const add = (key: string | null): void => {
    if (key !== null && !seen.has(key)) { seen.add(key); keys.push(key); }
  };
  for (const part of pair.parts) add(part.photoKey);
  for (const option of c.options) add(option.key);
  return keys;
}
