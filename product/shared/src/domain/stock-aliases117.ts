// #609: alias históricos de claves de stock. El ajuste `stockAliases117`
// guarda una lista JSON de pares [clave antigua, clave canónica]. La lista es
// plana: el planner debe entregar ya compuestas las cadenas previas, nunca
// cadenas ni ciclos. Aquí solo se validan y se resuelven una clave canónica por
// consulta; no se toca Stock541 ni los pedidos.

import {
  formatStockKey541,
  parseStockKey541,
  type StockKey541,
} from './shelf117';

export const MAX_STOCK_ALIASES_117 = 60;
export const MAX_STOCK_ALIASES_BYTES_117 = 16 * 1024;

export type StockAliasPair117 = readonly [from: string, to: string];
export type StockAliases117 = readonly StockAliasPair117[];

export interface StockAliasEntry117 {
  from: StockKey541;
  to: StockKey541;
  fromKey: string;
  toKey: string;
}

export interface StockAliasIndex117 {
  readonly aliases: StockAliases117;
  readonly entries: readonly StockAliasEntry117[];
  resolve(key: string): string;
  origins(canonicalKey: string): string[];
}

function hasOwn117(target: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}

function isRecord117(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function denseArray117(value: unknown): readonly unknown[] | null {
  if (!Array.isArray(value)) return null;
  const length = value.length;
  if (Object.keys(value).length !== length) return null;
  for (let index = 0; index < length; index += 1) {
    if (!hasOwn117(value, index)) return null;
  }
  return value;
}

function denseTuple117(value: unknown, length: number): readonly unknown[] | null {
  if (!Array.isArray(value) || value.length !== length) return null;
  if (Object.keys(value).length !== length) return null;
  for (let index = 0; index < length; index += 1) {
    if (!hasOwn117(value, index)) return null;
  }
  return value;
}

function encodedBytes117(value: string): number {
  return new TextEncoder().encode(value).length;
}

interface NormalizedKey117 {
  key: StockKey541;
  text: string;
}

function normalizeAliasKey117(value: unknown): NormalizedKey117 | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  const parsed = parseStockKey541(value);
  if (parsed === null) return null;
  const text = formatStockKey541(
    parsed.materialId,
    parsed.recipeUnit,
    parsed.presentationId,
  );
  if (text === null || text !== value) return null;
  return { key: parsed, text };
}

interface ParsedPair117 {
  from: NormalizedKey117;
  to: NormalizedKey117;
}

function parsePair117(value: unknown): ParsedPair117 | null {
  const tuple = denseTuple117(value, 2);
  if (tuple === null) return null;
  const from = normalizeAliasKey117(tuple[0]);
  const to = normalizeAliasKey117(tuple[1]);
  if (from === null || to === null) return null;
  if (from.text === to.text) return null;
  if (from.key.recipeUnit !== to.key.recipeUnit) return null;
  return { from, to };
}

function flattenPairs117(
  rawList: unknown,
  allowChains: boolean,
): ParsedPair117[] | null {
  const list = denseArray117(rawList);
  if (list === null || list.length > MAX_STOCK_ALIASES_117) return null;

  const parsed: ParsedPair117[] = [];
  const seenFrom = new Set<string>();
  for (let index = 0; index < list.length; index += 1) {
    const pair = parsePair117(list[index]);
    if (pair === null) return null;
    if (seenFrom.has(pair.from.text)) return null;
    seenFrom.add(pair.from.text);
    parsed.push(pair);
  }

  if (!allowChains) {
    const fromKeys = new Set(parsed.map((pair) => pair.from.text));
    for (const pair of parsed) {
      // Un destino que también es origen es una cadena (o un ciclo) y debe
      // llegar ya plana desde el planner.
      if (fromKeys.has(pair.to.text)) return null;
    }
    return parsed;
  }

  const byFrom = new Map(parsed.map((pair) => [pair.from.text, pair.to]));
  const finalTo = new Map<string, string>();
  for (const pair of parsed) {
    const visited = new Set<string>([pair.from.text]);
    let current = pair.to.text;
    while (byFrom.has(current)) {
      if (visited.has(current)) return null;
      visited.add(current);
      const next = byFrom.get(current);
      if (next === undefined) return null;
      current = next.text;
    }
    if (current === pair.from.text) return null;
    finalTo.set(pair.from.text, current);
  }

  const flat: ParsedPair117[] = [];
  for (const pair of parsed) {
    const targetText = finalTo.get(pair.from.text);
    if (targetText === undefined) return null;
    const to = normalizeAliasKey117(targetText);
    if (to === null) return null;
    if (to.text === pair.from.text) return null;
    if (to.key.recipeUnit !== pair.from.key.recipeUnit) return null;
    flat.push({ from: pair.from, to });
  }
  const flatFrom = new Set(flat.map((pair) => pair.from.text));
  if (flat.some((pair) => flatFrom.has(pair.to.text))) return null;
  return flat;
}

function pairsFromParsed117(parsed: readonly ParsedPair117[]): StockAliases117 {
  return parsed.map((pair): StockAliasPair117 => [pair.from.text, pair.to.text]);
}

function entriesFromParsed117(
  parsed: readonly ParsedPair117[],
): StockAliasEntry117[] {
  return parsed.map((pair) => ({
    from: {
      materialId: pair.from.key.materialId,
      recipeUnit: pair.from.key.recipeUnit,
      presentationId: pair.from.key.presentationId,
    },
    to: {
      materialId: pair.to.key.materialId,
      recipeUnit: pair.to.key.recipeUnit,
      presentationId: pair.to.key.presentationId,
    },
    fromKey: pair.from.text,
    toKey: pair.to.text,
  }));
}

function rawListFromValue117(value: unknown): unknown {
  if (typeof value === 'string') {
    if (encodedBytes117(value) > MAX_STOCK_ALIASES_BYTES_117) return null;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return null;
    }
  }
  if (value instanceof Map) {
    const list: unknown[] = [];
    for (const [from, to] of value) list.push([from, to]);
    return list;
  }
  if (isRecord117(value)) {
    if (
      Object.keys(value).length === 2 &&
      hasOwn117(value, 'from') &&
      hasOwn117(value, 'to')
    ) {
      return [[value['from'], value['to']]];
    }
    if (
      Object.keys(value).length === 2 &&
      hasOwn117(value, 'fromKey') &&
      hasOwn117(value, 'toKey')
    ) {
      return [[value['fromKey'], value['toKey']]];
    }
    return Object.entries(value).map(([from, to]) => [from, to]);
  }
  return value;
}

/**
 * Lee el ajuste `stockAliases117` (texto JSON) o su ausencia como lista vacía.
 * Rechaza cualquier forma no canónica, cambios de unidad, duplicados, cadenas,
 * ciclos y listas fuera de límite.
 */
export function readStockAliases117(raw: unknown): StockAliases117 | null {
  if (raw === null || raw === undefined) return [];
  if (typeof raw !== 'string') return null;
  if (encodedBytes117(raw) > MAX_STOCK_ALIASES_BYTES_117) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
  const parsed = flattenPairs117(value, false);
  return parsed === null ? null : pairsFromParsed117(parsed);
}

/** Normaliza texto JSON, lista de pares, Map u objeto indexado. */
export function normalizeStockAliases117(value: unknown): StockAliases117 | null {
  if (value === null || value === undefined) return [];
  if (typeof value === 'string') return readStockAliases117(value);
  const rawList = rawListFromValue117(value);
  if (rawList === null || rawList === undefined) return null;
  const parsed = flattenPairs117(rawList, false);
  return parsed === null ? null : pairsFromParsed117(parsed);
}

export function encodeStockAliases117(value: unknown): string | null {
  const aliases = normalizeStockAliases117(value);
  if (aliases === null) return null;
  const encoded = JSON.stringify(aliases);
  if (typeof encoded !== 'string') return null;
  return encodedBytes117(encoded) > MAX_STOCK_ALIASES_BYTES_117 ? null : encoded;
}

/**
 * Compone cadenas de alias en un mapa plano (para el planner). Una cadena
 * previa A->B más B->C entra como A->C y B->C.
 */
export function flattenStockAliases117(value: unknown): StockAliases117 | null {
  if (value === null || value === undefined) return [];
  let rawList: unknown;
  if (typeof value === 'string') {
    if (encodedBytes117(value) > MAX_STOCK_ALIASES_BYTES_117) return null;
    try {
      rawList = JSON.parse(value) as unknown;
    } catch {
      return null;
    }
  } else {
    rawList = rawListFromValue117(value);
  }
  const parsed = flattenPairs117(rawList, true);
  if (parsed === null) return null;
  const flat = pairsFromParsed117(parsed);
  const encoded = JSON.stringify(flat);
  if (typeof encoded !== 'string') return null;
  return encodedBytes117(encoded) > MAX_STOCK_ALIASES_BYTES_117 ? null : flat;
}

export function planStockAliases117(value: unknown): StockAliases117 | null {
  return flattenStockAliases117(value);
}

export function buildStockAliasIndex117(value: unknown): StockAliasIndex117 {
  const aliases = normalizeStockAliases117(value) ?? [];
  const parsed = flattenPairs117(aliases, false) ?? [];
  const entries = entriesFromParsed117(parsed);
  const byFrom = new Map<string, string>();
  const originsByTo = new Map<string, string[]>();
  for (const entry of entries) {
    byFrom.set(entry.fromKey, entry.toKey);
    let origins = originsByTo.get(entry.toKey);
    if (origins === undefined) {
      origins = [];
      originsByTo.set(entry.toKey, origins);
    }
    origins.push(entry.fromKey);
  }
  return {
    aliases: pairsFromParsed117(parsed),
    entries,
    resolve(key: string): string {
      let current = key;
      const seen = new Set<string>();
      while (byFrom.has(current)) {
        if (seen.has(current)) return key;
        seen.add(current);
        const next = byFrom.get(current);
        if (next === undefined) break;
        current = next;
      }
      return current;
    },
    origins(canonicalKey: string): string[] {
      const origins = originsByTo.get(canonicalKey);
      return origins === undefined ? [] : origins.slice();
    },
  };
}

export function resolveStockAlias117(key: string, aliases: unknown): string {
  return buildStockAliasIndex117(aliases).resolve(key);
}
