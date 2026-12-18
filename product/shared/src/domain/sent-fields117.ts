import type { Fields } from '../protocol/types';
import { readPaired117, type Origin117 } from './paired-quote117';
import { restoreDetailed117 } from './quote-details117';
import { readConfirmation117, confirmedKeys117, type Confirmation117 } from './confirmation117';
import { localDate } from './quote';

function utf8Bytes(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff) { n += 4; i += 1; }
    else n += 3;
  }
  return n;
}
function dayNumber(s: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const dt = new Date(0);
  dt.setUTCHours(0, 0, 0, 0);
  dt.setUTCFullYear(y, mo - 1, d);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return Math.round(dt.getTime() / 86400000);
}

export function readSentFields117(fields: Fields, owner: Origin117) {
  try {
    const { status, shareImage, imageNotes, sent117, sentAt, validUntil, draft117, imageKeys } = fields;
    if (status !== 'enviada' || shareImage !== false || imageNotes !== '{}') return null;
    if (typeof sent117 !== 'string' || typeof draft117 !== 'string' || typeof sentAt !== 'string' || typeof validUntil !== 'string' || typeof imageKeys !== 'string') return null;
    if (utf8Bytes(sent117) > 16384) return null;
    const d = new Date(sentAt);
    if (d.toISOString() !== sentAt) return null;
    const start = dayNumber(localDate(d)), end = dayNumber(validUntil);
    if (start === null || end === null || end - start < 1 || end - start > 60) return null;
    const pair = restoreDetailed117(draft117, owner);
    if (!pair) return null;
    const confirmation = readConfirmation117(sent117, pair);
    if (!confirmation || JSON.stringify(confirmation) !== sent117) return null;
    if (imageKeys !== JSON.stringify(confirmedKeys117(pair, confirmation))) return null;
    const keys: string[] = [];
    for (const part of pair.parts) { const k = part.photoKey; if (typeof k === 'string' && !keys.includes(k)) keys.push(k); }
    const draft: Fields = { ...fields, status: 'borrador', sent117: null, sentAt: null, validUntil: null, shareImage: false, imageKeys: JSON.stringify(keys) };
    if (!readPaired117(draft, owner)) return null;
    return { pair, confirmation, draft };
  } catch { return null; }
}

export function confirmFields117(draft: Fields, owner: Origin117, c: Confirmation117, sentAt: string, validUntil: string): Fields | null {
  try {
    const pair = readPaired117(draft, owner);
    if (!pair) return null;
    const sent: Fields = { ...draft, status: 'enviada', shareImage: false, imageNotes: '{}', sent117: JSON.stringify(c), sentAt, validUntil, imageKeys: JSON.stringify(confirmedKeys117(pair, c)) };
    const read = readSentFields117(sent, owner);
    if (!read || !matchesDraft117(read.draft, draft)) return null;
    return sent;
  } catch { return null; }
}

export function undoFields117(fields: Fields, owner: Origin117): Fields | null {
  return readSentFields117(fields, owner)?.draft ?? null;
}

export function matchesDraft117(a: Fields, b: Fields): boolean {
  const has = (o: Fields, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const av = has(a, k) ? a[k] : undefined, bv = has(b, k) ? b[k] : undefined;
    if (k === 'sent117' || k === 'sentAt' || k === 'validUntil') {
      if ((has(a, k) ? a[k] : null) !== (has(b, k) ? b[k] : null)) return false;
    } else if (k === 'imageKeys') {
      if ((has(a, k) ? a[k] : '[]') !== (has(b, k) ? b[k] : '[]')) return false;
    } else if (k === 'imageNotes') {
      if ((has(a, k) ? a[k] : '{}') !== (has(b, k) ? b[k] : '{}')) return false;
    } else if (av !== bv) return false;
  }
  return true;
}
