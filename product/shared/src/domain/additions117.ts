export type Ingredient545 = {
  materialId: string;
  name: string;
  recipeUnit: string;
  qty: string;
  measure: 'unidad' | 'paquete';
  unitsPerPackage: number;
  presentationId?: string;
  presentationLabel?: string;
};

export type Extra545 =
  | { kind: 'same' }
  | {
      kind: 'model';
      id: string;
      name: string;
      size: string;
      price: number;
      lines: Ingredient545[];
    }
  | {
      kind: 'detail';
      name: string;
      qty: number;
      price: number;
      free: boolean;
      materialId: string | null;
      unit: string;
    };

const MAX_ENCODED_BYTES = 16 * 1024;
const MAX_TEXT_CODE_UNITS = 16 * 1024;

const SAME_KEYS = ['kind'] as const;
const MODEL_KEYS = ['kind', 'id', 'name', 'size', 'price', 'lines'] as const;
const DETAIL_KEYS = [
  'kind',
  'name',
  'qty',
  'price',
  'free',
  'materialId',
  'unit',
] as const;
const INGREDIENT_KEYS = [
  'materialId',
  'name',
  'recipeUnit',
  'qty',
  'measure',
  'unitsPerPackage',
] as const;
const INGREDIENT_OPTIONAL_KEYS = [
  'presentationId',
  'presentationLabel',
] as const;

function hasNoControlChars(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) {
      return false;
    }
    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 >= text.length) {
        return false;
      }
      const low = text.charCodeAt(i + 1);
      if (low < 0xdc00 || low > 0xdfff) {
        return false;
      }
      i++;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function isText(value: unknown, allowEmpty = false): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  if (value.length > MAX_TEXT_CODE_UNITS) {
    return false;
  }
  if (!allowEmpty && value.length === 0) {
    return false;
  }
  if (value.trim() !== value) {
    return false;
  }
  if (!hasNoControlChars(value)) {
    return false;
  }
  return true;
}

function isMaterialId(value: unknown): value is string {
  if (!isText(value)) {
    return false;
  }
  if (value.includes('|')) {
    return false;
  }
  if (value.startsWith('gift|')) {
    return false;
  }
  return true;
}

function isPresentationId(value: unknown): value is string {
  return isText(value) && !value.includes('|');
}

function isPositiveDecimal3(value: unknown): value is string {
  if (!isText(value)) {
    return false;
  }
  if (!/^(?:0|[1-9]\d{0,8})(?:\.\d{1,3})?$/.test(value)) {
    return false;
  }
  let nonZero = false;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 49 && code <= 57) {
      nonZero = true;
      break;
    }
  }
  return nonZero;
}

function isSafePositiveInt(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasExactKeys(obj: object, keys: readonly string[]): boolean {
  if (Reflect.ownKeys(obj).length !== keys.length) {
    return false;
  }
  for (let i = 0; i < keys.length; i++) {
    const expected = keys[i];
    if (expected === undefined) {
      return false;
    }
    const desc = Object.getOwnPropertyDescriptor(obj, expected);
    if (
      desc === undefined ||
      !desc.enumerable ||
      !('value' in desc)
    ) {
      return false;
    }
  }
  return true;
}

function hasRequiredAndOptionalKeys(
  obj: object,
  required: readonly string[],
  optional: readonly string[],
): boolean {
  const ownKeys = Reflect.ownKeys(obj);
  if (ownKeys.length < required.length || ownKeys.length > required.length + optional.length) {
    return false;
  }
  const allowed = new Set<string>([...required, ...optional]);
  for (const key of ownKeys) {
    if (typeof key !== 'string' || !allowed.has(key)) {
      return false;
    }
    const desc = Object.getOwnPropertyDescriptor(obj, key);
    if (desc === undefined || !desc.enumerable || !('value' in desc)) {
      return false;
    }
  }
  for (const key of required) {
    const desc = Object.getOwnPropertyDescriptor(obj, key);
    if (desc === undefined || !desc.enumerable || !('value' in desc)) {
      return false;
    }
  }
  return true;
}

function ownField(obj: object, key: string): unknown {
  const desc = Object.getOwnPropertyDescriptor(obj, key);
  if (desc === undefined || !('value' in desc)) {
    return undefined;
  }
  return desc.value;
}

function arrayValues(
  value: unknown,
  min: number,
  max: number,
): unknown[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const lengthDesc = Object.getOwnPropertyDescriptor(value, 'length');
  if (lengthDesc === undefined || !('value' in lengthDesc)) {
    return null;
  }
  const len: unknown = lengthDesc.value;
  if (
    typeof len !== 'number' ||
    !Number.isSafeInteger(len) ||
    len < min ||
    len > max
  ) {
    return null;
  }
  const ownKeys = Reflect.ownKeys(value);
  if (ownKeys.length !== len + 1) {
    return null;
  }
  const out: unknown[] = [];
  for (let i = 0; i < len; i++) {
    const expected = String(i);
    if (ownKeys[i] !== expected) {
      return null;
    }
    const desc = Object.getOwnPropertyDescriptor(value, expected);
    if (desc === undefined || !desc.enumerable || !('value' in desc)) {
      return null;
    }
    out.push(desc.value);
  }
  if (ownKeys[len] !== 'length') {
    return null;
  }
  return out;
}

function normalizeIngredient545(value: unknown): Ingredient545 | null {
  if (!isPlainObject(value)) {
    return null;
  }
  if (!hasRequiredAndOptionalKeys(value, INGREDIENT_KEYS, INGREDIENT_OPTIONAL_KEYS)) {
    return null;
  }
  const materialId = ownField(value, 'materialId');
  const name = ownField(value, 'name');
  const recipeUnit = ownField(value, 'recipeUnit');
  const qty = ownField(value, 'qty');
  const measure = ownField(value, 'measure');
  const unitsPerPackage = ownField(value, 'unitsPerPackage');
  const hasPresentationId = Object.getOwnPropertyDescriptor(value, 'presentationId') !== undefined;
  const hasPresentationLabel = Object.getOwnPropertyDescriptor(value, 'presentationLabel') !== undefined;
  const rawPresentationId = ownField(value, 'presentationId');
  const rawPresentationLabel = ownField(value, 'presentationLabel');

  if (!isMaterialId(materialId)) {
    return null;
  }
  if (!isText(name)) {
    return null;
  }
  if (
    !isText(recipeUnit) ||
    recipeUnit.length > 40 ||
    recipeUnit.includes('|')
  ) {
    return null;
  }
  let presentationId: string | undefined;
  if (hasPresentationId) {
    if (!isPresentationId(rawPresentationId)) {
      return null;
    }
    presentationId = rawPresentationId;
  }
  let presentationLabel: string | undefined;
  if (hasPresentationLabel) {
    if (!isText(rawPresentationLabel)) {
      return null;
    }
    presentationLabel = rawPresentationLabel;
  }
  if (
    materialId.length +
      recipeUnit.length +
      (presentationId === undefined ? 0 : presentationId.length) >
    200
  ) {
    return null;
  }
  if (!isPositiveDecimal3(qty)) {
    return null;
  }
  if (measure !== 'unidad' && measure !== 'paquete') {
    return null;
  }
  if (!isSafePositiveInt(unitsPerPackage)) {
    return null;
  }
  const multiplier = measure === 'paquete' ? unitsPerPackage : 1;
  const scaled = Number(qty) * multiplier * 100;
  if (!Number.isFinite(scaled) || scaled > Number.MAX_SAFE_INTEGER / 16000) {
    return null;
  }

  return {
    materialId,
    name,
    recipeUnit,
    qty,
    measure,
    unitsPerPackage,
    ...(presentationId === undefined ? {} : { presentationId }),
    ...(presentationLabel === undefined ? {} : { presentationLabel }),
  };
}

function normalizeExtra545(value: unknown): Extra545 | null {
  if (!isPlainObject(value)) {
    return null;
  }
  const kind = ownField(value, 'kind');

  if (kind === 'same') {
    if (!hasExactKeys(value, SAME_KEYS)) {
      return null;
    }
    return { kind: 'same' };
  }

  if (kind === 'model') {
    if (!hasExactKeys(value, MODEL_KEYS)) {
      return null;
    }
    const id = ownField(value, 'id');
    const name = ownField(value, 'name');
    const size = ownField(value, 'size');
    const price = ownField(value, 'price');
    const linesRaw = ownField(value, 'lines');

    if (!isText(id)) {
      return null;
    }
    if (!isText(name)) {
      return null;
    }
    if (!isText(size, true)) {
      return null;
    }
    if (!isSafePositiveInt(price)) {
      return null;
    }

    const rawLines = arrayValues(linesRaw, 1, 200);
    if (rawLines === null) {
      return null;
    }
    const lines: Ingredient545[] = [];
    for (const rawLine of rawLines) {
      const line = normalizeIngredient545(rawLine);
      if (line === null) {
        return null;
      }
      lines.push(line);
    }

    return {
      kind: 'model',
      id,
      name,
      size,
      price,
      lines,
    };
  }

  if (kind === 'detail') {
    if (!hasExactKeys(value, DETAIL_KEYS)) {
      return null;
    }
    const name = ownField(value, 'name');
    const qty = ownField(value, 'qty');
    const price = ownField(value, 'price');
    const free = ownField(value, 'free');
    const rawMaterialId = ownField(value, 'materialId');
    const unit = ownField(value, 'unit');

    if (!isText(name) || name.length > 64) {
      return null;
    }
    if (
      typeof qty !== 'number' ||
      !Number.isSafeInteger(qty) ||
      qty < 1 ||
      qty > 999
    ) {
      return null;
    }
    if (typeof free !== 'boolean') {
      return null;
    }

    let normalizedPrice: number;
    if (free) {
      if (price !== 0) {
        return null;
      }
      normalizedPrice = 0;
    } else {
      if (!isSafePositiveInt(price) || price > 99999900) {
        return null;
      }
      normalizedPrice = price;
    }

    if (!isText(unit) || unit.length > 40 || unit.includes('|')) {
      return null;
    }

    let materialId: string | null;
    if (rawMaterialId === null) {
      const normalizedName = name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/%/g, '%25')
        .replace(/\|/g, '%7c');
      materialId = null;
      if (('gift:' + normalizedName).length + unit.length > 200) {
        return null;
      }
    } else if (isMaterialId(rawMaterialId)) {
      materialId = rawMaterialId;
      if (rawMaterialId.length + unit.length > 200) {
        return null;
      }
    } else {
      return null;
    }

    return {
      kind: 'detail',
      name,
      qty,
      price: normalizedPrice,
      free,
      materialId,
      unit,
    };
  }

  return null;
}

function utf8Bytes(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i++;
      } else {
        bytes += 3;
      }
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

export function normalizeExtras545(value: unknown): Extra545[] | null {
  try {
    const rawExtras = arrayValues(value, 0, 80);
    if (rawExtras === null) {
      return null;
    }
    const normalized: Extra545[] = [];
    let encodedBytes = 2;

    for (const rawExtra of rawExtras) {
      const extra = normalizeExtra545(rawExtra);
      if (extra === null) {
        return null;
      }
      const encoded = JSON.stringify(extra);
      if (typeof encoded !== 'string') {
        return null;
      }
      if (encoded.length > MAX_ENCODED_BYTES) {
        return null;
      }
      const partBytes = utf8Bytes(encoded);
      const separator = normalized.length === 0 ? 0 : 1;
      const addition = partBytes + separator;
      if (addition > MAX_ENCODED_BYTES - encodedBytes) {
        return null;
      }
      encodedBytes += addition;
      normalized.push(extra);
    }

    return normalized;
  } catch {
    return null;
  }
}

export function extrasCents545(
  extras: readonly Extra545[],
  base: number,
): number {
  try {
    if (
      typeof base !== 'number' ||
      !Number.isSafeInteger(base) ||
      base < 0
    ) {
      return NaN;
    }
    const normalized = normalizeExtras545(extras);
    if (normalized === null) {
      return NaN;
    }

    let total = 0;
    for (const extra of normalized) {
      let amount: number;
      if (extra.kind === 'same') {
        amount = base;
      } else if (extra.kind === 'model') {
        amount = extra.price;
      } else {
        if (extra.price > Math.floor(Number.MAX_SAFE_INTEGER / extra.qty)) {
          return NaN;
        }
        amount = extra.price * extra.qty;
        if (!Number.isSafeInteger(amount)) {
          return NaN;
        }
      }
      if (amount > Number.MAX_SAFE_INTEGER - total) {
        return NaN;
      }
      total += amount;
    }
    return total;
  } catch {
    return NaN;
  }
}
