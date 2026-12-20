export type Mode541 = 'Al entregar' | 'Al marcar listo' | 'Manual';

export type Stock541 = {
  v: 1;
  modes: [number, Mode541][];
  counts: [number, string, number][];
  bought: string[];
};

const MAX_TIMESTAMP_541 = 8640000000000000;
const MAX_COUNT_541 = 9999900;
const MAX_BYTES_541 = 16384;
const MAX_KEY_COMBINED_541 = 200;
const SAVE_ERROR_541 =
  'No se pudo guardar el recuento. Revisa las cantidades y el espacio disponible.';
const TOKEN_RE_541 = /^[0-9a-f]{16}$/;

export type StockKey541 = {
  materialId: string;
  recipeUnit: string;
  presentationId: string | null;
};

function hasOwn541(target: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}

function isRecord541(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isMode541(value: unknown): value is Mode541 {
  return (
    value === 'Al entregar' ||
    value === 'Al marcar listo' ||
    value === 'Manual'
  );
}

function isTimestamp541(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= MAX_TIMESTAMP_541
  );
}

function isCount541(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= MAX_COUNT_541
  );
}

function hasControlChars541(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) {
      return true;
    }
  }
  return false;
}

function isKeyPart541(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0) {
    return false;
  }
  if (value !== value.trim()) {
    return false;
  }
  return !hasControlChars541(value);
}

/**
 * Parses a stock key. The legacy format has one separator (`material|unit`),
 * while a presentation key adds its stable id as a third segment
 * (`material|unit|presentationId`), so both forms are unambiguous.
 */
export function parseStockKey541(value: unknown): StockKey541 | null {
  if (typeof value !== 'string' || value.length === 0) {
    return null;
  }

  const parts = value.split('|');
  if (parts.length !== 2 && parts.length !== 3) {
    return null;
  }

  const materialId = parts[0];
  const recipeUnit = parts[1];
  if (!isKeyPart541(materialId) || !isKeyPart541(recipeUnit)) {
    return null;
  }

  let presentationId: string | null = null;
  if (parts.length === 3) {
    const rawPresentationId = parts[2];
    if (!isKeyPart541(rawPresentationId)) {
      return null;
    }
    presentationId = rawPresentationId;
  }

  const combined =
    materialId.length +
    recipeUnit.length +
    (presentationId === null ? 0 : presentationId.length);
  if (combined > MAX_KEY_COMBINED_541) {
    return null;
  }

  return { materialId, recipeUnit, presentationId };
}

export function formatStockKey541(
  materialId: string,
  recipeUnit: string,
  presentationId: string | null | undefined = null,
): string | null {
  const key =
    presentationId === null || presentationId === undefined
      ? materialId + '|' + recipeUnit
      : materialId + '|' + recipeUnit + '|' + presentationId;
  const parsed = parseStockKey541(key);
  if (parsed === null) {
    return null;
  }
  if (
    parsed.materialId !== materialId ||
    parsed.recipeUnit !== recipeUnit ||
    parsed.presentationId !== (presentationId ?? null)
  ) {
    return null;
  }
  return key;
}

function isKey541(value: unknown): value is string {
  return parseStockKey541(value) !== null;
}

function denseArray541(value: unknown): readonly unknown[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const length = value.length;
  if (Object.keys(value).length !== length) {
    return null;
  }

  for (let index = 0; index < length; index += 1) {
    if (!hasOwn541(value, index)) {
      return null;
    }
  }

  return value;
}

function denseTuple541(
  value: unknown,
  length: number,
): readonly unknown[] | null {
  if (!Array.isArray(value) || value.length !== length) {
    return null;
  }

  if (Object.keys(value).length !== length) {
    return null;
  }

  for (let index = 0; index < length; index += 1) {
    if (!hasOwn541(value, index)) {
      return null;
    }
  }

  return value;
}

function normalizeModes541(value: unknown): [number, Mode541][] | null {
  const list = denseArray541(value);
  if (list === null) {
    return null;
  }

  const modes: [number, Mode541][] = [];
  let previousTimestamp = -1;

  for (const item of list) {
    const tuple = denseTuple541(item, 2);
    if (tuple === null) {
      return null;
    }

    const timestamp = tuple[0];
    const mode = tuple[1];

    if (!isTimestamp541(timestamp) || !isMode541(mode)) {
      return null;
    }
    if (timestamp < previousTimestamp) {
      return null;
    }

    previousTimestamp = timestamp;
    modes.push([timestamp, mode]);
  }

  return modes;
}

function normalizeCounts541(value: unknown): [number, string, number][] | null {
  const list = denseArray541(value);
  if (list === null) {
    return null;
  }

  const counts: [number, string, number][] = [];
  let previousTimestamp = -1;

  for (const item of list) {
    const tuple = denseTuple541(item, 3);
    if (tuple === null) {
      return null;
    }

    const timestamp = tuple[0];
    const key = tuple[1];
    const total = tuple[2];

    if (
      !isTimestamp541(timestamp) ||
      !isKey541(key) ||
      !isCount541(total)
    ) {
      return null;
    }
    if (timestamp < previousTimestamp) {
      return null;
    }

    previousTimestamp = timestamp;
    counts.push([timestamp, key, total]);
  }

  return counts;
}

function normalizeBought541(value: unknown): string[] | null {
  const list = denseArray541(value);
  if (list === null) {
    return null;
  }

  const seen = new Set<string>();
  const bought: string[] = [];

  for (const item of list) {
    if (typeof item !== 'string' || !TOKEN_RE_541.test(item)) {
      return null;
    }
    if (seen.has(item)) {
      return null;
    }

    seen.add(item);
    bought.push(item);
  }

  return bought;
}

function normalizeStock541(value: unknown): Stock541 | null {
  if (!isRecord541(value)) {
    return null;
  }

  const keys = Object.keys(value);
  if (
    keys.length !== 4 ||
    !hasOwn541(value, 'v') ||
    !hasOwn541(value, 'modes') ||
    !hasOwn541(value, 'counts') ||
    !hasOwn541(value, 'bought')
  ) {
    return null;
  }

  if (value['v'] !== 1) {
    return null;
  }

  const modes = normalizeModes541(value['modes']);
  if (modes === null) {
    return null;
  }

  const counts = normalizeCounts541(value['counts']);
  if (counts === null) {
    return null;
  }

  const bought = normalizeBought541(value['bought']);
  if (bought === null) {
    return null;
  }

  return {
    v: 1,
    modes,
    counts,
    bought,
  };
}

function serializeStock541(state: Stock541): string | null {
  const normalized = normalizeStock541(state);
  if (normalized === null) {
    return null;
  }

  const encoded = JSON.stringify(normalized);
  if (typeof encoded !== 'string') {
    return null;
  }

  if (new TextEncoder().encode(encoded).length > MAX_BYTES_541) {
    return null;
  }

  return encoded;
}

export function readStock541(raw: unknown): Stock541 | null {
  if (raw === null || raw === undefined) {
    return {
      v: 1,
      modes: [],
      counts: [],
      bought: [],
    };
  }

  if (typeof raw !== 'string') {
    return null;
  }

  try {
    if (new TextEncoder().encode(raw).length > MAX_BYTES_541) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    const normalized = normalizeStock541(parsed);
    if (normalized === null) {
      return null;
    }

    const canonical = JSON.stringify(normalized);
    if (typeof canonical !== 'string' || canonical !== raw) {
      return null;
    }

    return normalized;
  } catch {
    return null;
  }
}

export function encodeStock541(state: Stock541): string {
  let encoded: string | null = null;

  try {
    encoded = serializeStock541(state);
  } catch {
    encoded = null;
  }

  if (encoded === null) {
    throw new Error(SAVE_ERROR_541);
  }

  return encoded;
}
