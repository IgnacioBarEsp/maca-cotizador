// Contrato único v1.18 de tamaños ocultos (#649, para #647 y #648).
// El tamaño base (`id: null`) tiene su propio centinela; las variantes se nombran por id, nunca por etiqueta.
// Se persiste como clave aditiva `sizes118` dentro de variants[0]: el lector v1.17 valida `model` estricto en
// la raíz y tolera claves extra en cada variante; su escritor reconstruye `variants`, por lo que el Worker
// recupera el contrato cuando llega una actualización legada sin la clave.
import type { Variant } from './catalog';

export const SIZES118_VERSION = 1 as const;
export const SIZES118_FIELD = 'sizes118' as const;

export type SizeRef118 = { kind: 'base' } | { kind: 'variant'; id: string };
export type Sizes118 = { version: 1; hidden: SizeRef118[] };

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyId = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.trim() === value;

export function baseSizeRef118(): SizeRef118 {
  return { kind: 'base' };
}

export function variantSizeRef118(id: string): SizeRef118 {
  return { kind: 'variant', id };
}

export function sizeRef118(sizeId: string | null): SizeRef118 {
  return sizeId === null ? baseSizeRef118() : variantSizeRef118(sizeId);
}

/** Clave canónica sin colisión entre el base y una variante llamada `base`, `Normal` o con id `base`. */
export function sizeRefKey118(ref: SizeRef118): string {
  return ref.kind === 'base' ? 'base:118' : `variant:118:${ref.id.length}:${ref.id}`;
}

export function sizeKey118(sizeId: string | null): string {
  return sizeRefKey118(sizeRef118(sizeId));
}

function variantList(input: unknown): UnknownRecord[] {
  if (Array.isArray(input)) return input.filter(isRecord);
  if (!isRecord(input)) return [];
  const raw = input.variants;
  if (Array.isArray(raw)) return raw.filter(isRecord);
  if (typeof raw !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isRecord) : [];
  } catch {
    return [];
  }
}

export function variantIds118(input: unknown): string[] {
  const ids: string[] = [];
  for (const variant of variantList(input)) {
    if (isNonEmptyId(variant.id) && !ids.includes(variant.id)) ids.push(variant.id);
  }
  return ids;
}

function parseRef118(value: unknown): SizeRef118 | null {
  if (!isRecord(value)) return null;
  const keys = Object.keys(value);
  if (value.kind === 'base' && keys.every((key) => key === 'kind')) return baseSizeRef118();
  if (
    value.kind === 'variant'
    && keys.every((key) => key === 'kind' || key === 'id')
    && isNonEmptyId(value.id)
  ) {
    return variantSizeRef118(value.id);
  }
  return null;
}

function parseContractValue118(raw: unknown): { present: boolean; refs: SizeRef118[]; valid: boolean } {
  if (raw === undefined) return { present: false, refs: [], valid: true };
  if (!isRecord(raw)) return { present: true, refs: [], valid: false };
  const keys = Object.keys(raw);
  if (
    raw.version !== SIZES118_VERSION
    || !Array.isArray(raw.hidden)
    || keys.some((key) => key !== 'version' && key !== 'hidden')
  ) {
    return { present: true, refs: [], valid: false };
  }
  const refs: SizeRef118[] = [];
  let valid = true;
  for (const item of raw.hidden) {
    const ref = parseRef118(item);
    if (ref === null) {
      valid = false;
      continue;
    }
    refs.push(ref);
  }
  return { present: true, refs, valid };
}

/** ¿Alguna variante trae la clave del contrato (aunque sea con lista vacía)? */
export function hasSizes118Carrier(input: unknown): boolean {
  return variantList(input).some((variant) => Object.prototype.hasOwnProperty.call(variant, SIZES118_FIELD));
}

/** Valida la forma del contrato tal como viaja en una variante; null cuando es utilizable. */
export function sizes118Problem(raw: unknown): string | null {
  if (!isRecord(raw)) return 'objeto';
  const keys = Object.keys(raw);
  if (keys.some((key) => key !== 'version' && key !== 'hidden')) return 'campos';
  if (raw.version !== SIZES118_VERSION) return 'version';
  if (!Array.isArray(raw.hidden)) return 'lista';
  const seen = new Set<string>();
  for (const item of raw.hidden) {
    const ref = parseRef118(item);
    if (ref === null) return 'elemento';
    const key = sizeRefKey118(ref);
    if (seen.has(key)) return 'duplicado';
    seen.add(key);
  }
  return null;
}

export interface ParsedSizes118 {
  contract: Sizes118;
  /** Una variante traía la clave, incluso si estaba malformada. */
  present: boolean;
  valid: boolean;
  carrierIndex: number | null;
}

/**
 * Lee el contrato de un modelo (registro `ModelRecord`/`Model` o `fields` crudos con `variants` JSON).
 * Tolera ausencia, versión desconocida o forma inválida: nunca rompe la lectura; los ocultos inválidos se
 * descartan y una lista que ocultaría todas las tallas se lee como todas visibles (al menos una a la venta).
 */
export function parseSizes118(input: unknown): ParsedSizes118 {
  const variants = variantList(input);
  const ids = new Set(variantIds118(variants));
  let present = false;
  let valid = true;
  let carrierIndex: number | null = null;
  const refs: SizeRef118[] = [];
  variants.forEach((variant, index) => {
    if (!Object.prototype.hasOwnProperty.call(variant, SIZES118_FIELD)) return;
    present = true;
    if (carrierIndex === null) carrierIndex = index;
    const parsed = parseContractValue118(variant[SIZES118_FIELD]);
    if (carrierIndex === index) {
      if (!parsed.valid) valid = false;
      refs.push(...parsed.refs);
    }
  });
  const seen = new Set<string>();
  const hidden: SizeRef118[] = [];
  for (const ref of refs) {
    if (ref.kind === 'variant' && !ids.has(ref.id)) continue;
    const key = sizeRefKey118(ref);
    if (seen.has(key)) continue;
    seen.add(key);
    hidden.push(ref);
  }
  const total = 1 + ids.size;
  if (hidden.length >= total) {
    // Un contrato que ocultaría el base y todas las variantes degrada a «todas visibles».
    return { contract: { version: SIZES118_VERSION, hidden: [] }, present, valid: false, carrierIndex };
  }
  return {
    contract: { version: SIZES118_VERSION, hidden },
    present,
    valid,
    carrierIndex,
  };
}

/** Contrato normalizado y siempre con al menos un tamaño visible. */
export function readSizes118(input: unknown): Sizes118 {
  return parseSizes118(input).contract;
}

export function hiddenSizeRefs118(input: unknown): SizeRef118[] {
  return readSizes118(input).hidden;
}

export function isSizeHidden118(input: unknown, sizeId: string | null): boolean {
  const key = sizeKey118(sizeId);
  return hiddenSizeRefs118(input).some((ref) => sizeRefKey118(ref) === key);
}

export function visibleSizeIds118(input: unknown, sizeIds: readonly (string | null)[]): (string | null)[] {
  const hidden = new Set(hiddenSizeRefs118(input).map(sizeRefKey118));
  return sizeIds.filter((id) => !hidden.has(sizeKey118(id)));
}

/** Aplica el contrato sobre una lista nueva de variantes, dejando el portador solo en la primera. */
export function applySizes118(
  variants: readonly Variant[],
  refs: readonly SizeRef118[],
  options: { explicit?: boolean } = {},
): Variant[] {
  const ids = new Set(variants.map((variant) => variant.id));
  const seen = new Set<string>();
  const hidden: SizeRef118[] = [];
  for (const ref of refs) {
    if (ref.kind === 'variant' && !ids.has(ref.id)) continue;
    const key = sizeRefKey118(ref);
    if (seen.has(key)) continue;
    seen.add(key);
    hidden.push(ref);
  }
  const total = 1 + ids.size;
  if (hidden.length >= total && total > 0) {
    // Nunca dejar cero tallas visibles: se conserva el base visible y se sueltan ocultos hasta que quede uno.
    while (hidden.length >= total) hidden.pop();
  }
  const explicit = options.explicit === true || hidden.length > 0;
  const stripCarrier = (variant: Variant): Variant => {
    if (!Object.prototype.hasOwnProperty.call(variant, SIZES118_FIELD)) return variant;
    const { [SIZES118_FIELD]: _removed, ...rest } = variant as Variant & Record<string, unknown>;
    return rest as Variant;
  };
  if (variants.length === 0) return variants.map(stripCarrier);
  return variants.map((variant, index) => {
    const clean = stripCarrier(variant);
    if (index !== 0) return clean;
    if (!explicit) return clean;
    return {
      ...clean,
      [SIZES118_FIELD]: { version: SIZES118_VERSION, hidden },
    } as Variant;
  });
}

export function withSizeHidden118(
  input: unknown,
  sizeId: string | null,
  hidden: boolean,
  _options: { explicit?: boolean } = {},
): { variants: Variant[]; refs: SizeRef118[] } {
  const variants = variantList(input) as unknown as Variant[];
  if (sizeId !== null && !variants.some((variant) => variant.id === sizeId)) {
    throw new RangeError('Unknown size');
  }
  const refs = hiddenSizeRefs118(variants);
  const key = sizeKey118(sizeId);
  const next = refs.filter((ref) => sizeRefKey118(ref) !== key);
  if (hidden) next.push(sizeRef118(sizeId));
  // Todo cambio de visibilidad escrito desde v1.18 es explícito (incluido desocultar con lista vacía).
  const kept = ensureOneVisible118(variants, next);
  return { variants: applySizes118(variants, kept, { explicit: true }), refs: kept };
}

function ensureOneVisible118(variants: readonly Variant[], refs: readonly SizeRef118[]): SizeRef118[] {
  const ids = new Set(variants.map((variant) => variant.id));
  const valid = refs.filter((ref) => ref.kind === 'base' || ids.has(ref.id));
  const total = 1 + ids.size;
  const next = [...valid];
  while (next.length >= total && total > 0) {
    // Primero se suelta el base; si no estaba oculto, se suelta la última variante oculta.
    const baseIndex = next.findIndex((ref) => ref.kind === 'base');
    if (baseIndex >= 0) next.splice(baseIndex, 1);
    else next.pop();
  }
  return next;
}

/**
 * Guarda de compatibilidad del Worker: si el registro anterior tenía ocultos y la actualización legada
 * reconstruyó `variants` sin la clave `sizes118`, reaplica el contrato previo mapeando base e ids, poda
 * referencias ausentes, mantiene al menos una talla visible y no toca receta, `sizeName` ni multiplicadores.
 * Si el escrito entrante sí trae la clave (incluida `hidden: []`), manda el valor entrante.
 */
export function recoverSizes118Fields(
  beforeFields: UnknownRecord | null | undefined,
  afterFields: UnknownRecord,
): UnknownRecord {
  if (!beforeFields) return afterFields;
  const beforeRaw = beforeFields.variants;
  const afterRaw = afterFields.variants;
  if (beforeRaw === undefined || afterRaw === undefined) return afterFields;
  const before = parseSizes118({ variants: beforeRaw });
  if (before.contract.hidden.length === 0) return afterFields;
  const afterVariants = variantList({ variants: afterRaw }) as unknown as Variant[];
  if (afterVariants.length === 0) {
    // Sin variantes no hay portador; el base debe quedar visible.
    return afterFields;
  }
  if (hasSizes118Carrier({ variants: afterRaw })) return afterFields;
  const recovered = ensureOneVisible118(afterVariants, before.contract.hidden);
  if (recovered.length === 0) return afterFields;
  const variants = applySizes118(afterVariants, recovered, { explicit: true });
  return { ...afterFields, variants: JSON.stringify(variants) };
}
