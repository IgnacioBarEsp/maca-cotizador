import type { Pair117 } from './quote-options117';
import type { Scope117 } from './recipe-edit117';
import { JSON_FIELD_MAX_BYTES } from './dictionary';
import { encodeDraft117, restoreDraft117 } from './quote-draft117';
export type Details117 = {
  job: string;
  channel: 'WhatsApp' | 'Instagram' | 'Mostrador' | 'Teléfono';
  names: readonly { option: string; name: string }[];
  withdrawn?: string;
};
export type DetailedPair117 = Pair117 & { details?: Details117 };
function utf8Bytes117(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i += 1;
      } else {
        bytes += 3;
      }
    } else {
      bytes += 3;
    }
  }
  return bytes;
}
function isRecord117(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function exactKeys117(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  if (Object.getOwnPropertySymbols(obj).some((symbol) => Object.prototype.propertyIsEnumerable.call(obj, symbol))) return false;
  if (Object.keys(obj).length !== keys.length) return false;
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) return false;
  }
  return true;
}
function isChannel117(value: unknown): value is Details117['channel'] {
  return value === 'WhatsApp' || value === 'Instagram' || value === 'Mostrador' || value === 'Teléfono';
}
function cloneDetails117(value: unknown, pair: Pair117): Details117 | null {
  if (!isRecord117(value) || !(exactKeys117(value, ['job', 'channel', 'names']) || exactKeys117(value, ['job', 'channel', 'names', 'withdrawn']))) return null;
  const job = value['job'];
  const channel = value['channel'];
  const rawNames = value['names'];
  if (typeof job !== 'string' || job.length > 60 || /[\uD800-\uDFFF]/u.test(job) || !isChannel117(channel) || !Array.isArray(rawNames) || rawNames.length > 2) return null;
  if (
    Object.keys(rawNames).length !== rawNames.length ||
    Array.from({ length: rawNames.length }, (_, index) => index).some((index) => !Object.prototype.hasOwnProperty.call(rawNames, index)) ||
    Object.getOwnPropertySymbols(rawNames).some((symbol) => Object.prototype.propertyIsEnumerable.call(rawNames, symbol))
  ) return null;
  const names: { option: string; name: string }[] = [];
  const seen = new Set<string>();
  let previous = -1;
  for (let i = 0; i < rawNames.length; i += 1) {
    const item: unknown = rawNames[i];
    if (!isRecord117(item) || !exactKeys117(item, ['option', 'name'])) return null;
    const option = item['option'];
    const name = item['name'];
    if (typeof option !== 'string' || typeof name !== 'string' || name.length === 0 || name.length > JSON_FIELD_MAX_BYTES || /[\uD800-\uDFFF]/u.test(name) || seen.has(option)) return null;
    const index = pair.parts.findIndex((part) => part.model === null && part.id === option);
    if (index < 0 || index <= previous) return null;
    seen.add(option);
    previous = index;
    names.push({ option, name });
  }
  let withdrawn: string | undefined;
  if (Object.prototype.hasOwnProperty.call(value, 'withdrawn')) {
    const rawWithdrawn = value['withdrawn'];
    if (typeof rawWithdrawn !== 'string' || rawWithdrawn.length === 0 || rawWithdrawn !== rawWithdrawn.trim() || /[\uD800-\uDFFF]/u.test(rawWithdrawn) || pair.parts.some((part) => part.id === rawWithdrawn) || pair.parts.length !== 1) return null;
    withdrawn = rawWithdrawn;
  }
  return withdrawn === undefined ? { job, channel, names } : { job, channel, names, withdrawn };
}
export function transition117(previous: Pair117 | null, next: Pair117, details?: Details117): boolean {
  const withdrawn = details?.withdrawn;
  if (previous === null) return withdrawn === undefined;
  const previousIds = previous.parts.map((part) => part.id);
  const nextIds = next.parts.map((part) => part.id);
  if (previousIds.every((id) => nextIds.includes(id))) return withdrawn === undefined;
  if (previousIds.length !== 2 || nextIds.length !== 1) return false;
  const first = previousIds[0];
  const second = previousIds[1];
  const only = nextIds[0];
  if (first === undefined || second === undefined || only === undefined || first === second) return false;
  if (only !== first && only !== second) return false;
  return withdrawn === (only === first ? second : first);
}
export function encodeDetailed117(pair: Pair117, expected: Scope117, details?: Details117): string | null {
  try {
    const { details: prior, ...clean } = pair as DetailedPair117;
    if (details === undefined && prior !== undefined) return null;
    const base = encodeDraft117(clean, expected);
    if (base === null) return null;
    if (details === undefined) return utf8Bytes117(base) <= JSON_FIELD_MAX_BYTES ? base : null;
    const cloned = cloneDetails117(details, pair);
    if (cloned === null || !base.endsWith('}')) return null;
    const text = base.slice(0, -1) + ',"details":' + JSON.stringify(cloned) + '}';
    return utf8Bytes117(text) <= JSON_FIELD_MAX_BYTES ? text : null;
  } catch {
    return null;
  }
}
export function restoreDetailed117(text: string, owner: { workshop: string; proposal: string; session: string }): DetailedPair117 | null {
  try {
    if (typeof text !== 'string' || text.length > JSON_FIELD_MAX_BYTES || utf8Bytes117(text) > JSON_FIELD_MAX_BYTES) return null;
    const parsed: unknown = JSON.parse(text);
    if (!isRecord117(parsed)) return null;
    if (!Object.prototype.hasOwnProperty.call(parsed, 'details')) {
      const restored = restoreDraft117(text, owner);
      if (restored === null) return null;
      const canonical = encodeDraft117(restored, restored.scope);
      return canonical !== null && canonical === text ? restored : null;
    }
    const marker = ',"details":';
    const index = text.lastIndexOf(marker);
    if (index <= 0 || !text.endsWith('}')) return null;
    const base = text.slice(0, index) + '}';
    const restored = restoreDraft117(base, owner);
    if (restored === null) return null;
    const details = cloneDetails117(parsed['details'], restored);
    if (details === null) return null;
    const canonical = encodeDetailed117(restored, restored.scope, details);
    return canonical !== null && canonical === text ? { ...restored, details } : null;
  } catch {
    return null;
  }
}
