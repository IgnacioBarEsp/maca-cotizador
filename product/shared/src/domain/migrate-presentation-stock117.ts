// Plan puro #609: único contrato tipado para migrar y revertir las claves de
// Stock541.counts al materializar presentaciones (#613). No escribe, no
// re-cotiza y no toca modes/bought. Reutiliza parser y codec de shelf117,
// conserva recuentos absolutos y cronología, y exige before exacto para revertir.
// Los diagnósticos no incluyen el estado crudo ni datos de compra.

import {
  encodeStock541,
  formatStockKey541,
  parseStockKey541,
  readStock541,
  type Stock541,
  type StockKey541,
} from './shelf117';

export type StockMigrationDiagnosticCode117 =
  | 'invalid_input'
  | 'invalid_stock'
  | 'invalid_catalog'
  | 'duplicate_material'
  | 'duplicate_presentation'
  | 'invalid_effective_unit'
  | 'invalid_equivalence'
  | 'invalid_key'
  | 'same_material'
  | 'target_presentation_required'
  | 'unit_mismatch'
  | 'missing_material'
  | 'missing_presentation'
  | 'duplicate_equivalence'
  | 'chained_equivalence'
  | 'missing_equivalence'
  | 'partial_state'
  | 'balance_collision'
  | 'destination_balance_conflict'
  | 'balance_order_conflict'
  | 'stock_limit_exceeded'
  | 'invalid_plan'
  | 'undo_conflict';

export interface StockMigrationDiagnostic117 {
  code: StockMigrationDiagnosticCode117;
  message: string;
  key?: string;
  fromKey?: string;
  toKey?: string;
  fromKeys?: string[];
  materialId?: string;
  presentationId?: string;
  field?: string;
  countIndex?: number;
  equivalenceIndex?: number;
}

/** Ficha mínima para comprobar la unidad efectiva de una clave. */
export interface StockCatalogPresentation117 {
  readonly id: string;
  /** Si falta, hereda `recipeUnit` del material. */
  readonly recipeUnit?: string;
  readonly [key: string]: unknown;
}

export interface StockCatalogMaterial117 {
  readonly id: string;
  readonly recipeUnit: string;
  readonly presentations?: readonly StockCatalogPresentation117[];
  readonly [key: string]: unknown;
}

export interface StockEquivalenceInput117 {
  from: StockKey541 | string;
  to: StockKey541 | string;
}

export interface StockEquivalence117 {
  from: StockKey541;
  to: StockKey541;
  fromKey: string;
  toKey: string;
}

export interface StockMovedCount117 {
  index: number;
  timestamp: number;
  total: number;
  fromKey: string;
  toKey: string;
}

export interface StockMigrationInput117 {
  /** Estado actual completo; debe ser un Stock541 canónico y caber en 16 KB. */
  stock: Stock541;
  /** Mapa explícito origen -> presentación destino; sin cadenas ni destinos null. */
  equivalences: readonly StockEquivalenceInput117[];
  /** Catálogo mínimo de los materiales/presentaciones implicados. */
  materials: readonly StockCatalogMaterial117[];
}

export interface StockMigrationPlan117 {
  operation: 'migrate-presentation-stock-117';
  before: Stock541;
  after: Stock541;
  beforeEncoded: string;
  afterEncoded: string;
  keyMap: StockEquivalence117[];
  /** Índice `clave histórica -> clave vigente` para consultar consumo. */
  keyLookup: Record<string, string>;
  movedCounts: StockMovedCount117[];
  changed: boolean;
  /** No quedaban claves origen y el estado ya estaba migrado. */
  alreadyMigrated: boolean;
}

export type StockMigrationResult117 =
  | { ok: true; plan: StockMigrationPlan117 }
  | { ok: false; diagnostics: StockMigrationDiagnostic117[] };

export interface StockUndoInput117 {
  /** Estado actual; debe coincidir exactamente con after o before del plan. */
  stock: Stock541;
  /** Plan original de la aplicación; no se admite un plan arbitrario. */
  plan: StockMigrationPlan117;
}

export interface StockUndoPlan117 {
  operation: 'undo-presentation-stock-117';
  before: Stock541;
  after: Stock541;
  beforeEncoded: string;
  afterEncoded: string;
  keyMap: StockEquivalence117[];
  keyLookup: Record<string, string>;
  revertedCounts: StockMovedCount117[];
  changed: boolean;
  alreadyRestored: boolean;
}

export type StockUndoResult117 =
  | { ok: true; plan: StockUndoPlan117 }
  | { ok: false; diagnostics: StockMigrationDiagnostic117[] };

interface CatalogMaterial117 {
  recipeUnit: string;
  presentations: Map<string, { recipeUnit?: string }>;
}

interface NormalizedKey117 {
  key: StockKey541;
  text: string;
}

interface VerifiedPlan117 {
  before: Stock541;
  after: Stock541;
  beforeEncoded: string;
  afterEncoded: string;
  keyMap: StockEquivalence117[];
  moves: StockMovedCount117[];
}

const MIGRATE_OPERATION_117 = 'migrate-presentation-stock-117' as const;
const UNDO_OPERATION_117 = 'undo-presentation-stock-117' as const;

function isRecord117(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn117(target: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}

function isKeyPart117(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value !== value.trim()) return false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) return false;
  }
  return true;
}

function cloneKey117(key: StockKey541): StockKey541 {
  return { materialId: key.materialId, recipeUnit: key.recipeUnit, presentationId: key.presentationId };
}

/**
 * Única transición permitida dentro del mismo material: materializar la
 * compra implícita (presentationId null) en una presentación actual, sin
 * cambiar materialId ni recipeUnit. La presencia y unidad efectiva de esa
 * presentación se comprueban aparte contra el catálogo.
 */
function isImplicitPurchaseMaterialization117(from: StockKey541, to: StockKey541): boolean {
  return from.materialId === to.materialId
    && from.presentationId === null
    && to.presentationId !== null
    && from.recipeUnit === to.recipeUnit;
}

function cloneStock117(stock: Stock541): Stock541 {
  return {
    v: 1,
    modes: stock.modes.map(([timestamp, mode]): [number, typeof mode] => [timestamp, mode]),
    counts: stock.counts.map(([timestamp, key, total]): [number, string, number] => [timestamp, key, total]),
    bought: [...stock.bought],
  };
}

function diagnostic117(
  code: StockMigrationDiagnosticCode117,
  message: string,
  fields: Partial<StockMigrationDiagnostic117> = {},
): StockMigrationDiagnostic117 {
  return { code, message, ...fields };
}

function failure117(
  diagnostics: StockMigrationDiagnostic117[],
): { ok: false; diagnostics: StockMigrationDiagnostic117[] } {
  return { ok: false, diagnostics };
}

/** Valida con el codec real de shelf117, incluido el límite de 16 KB. */
function canonicalStock117(raw: unknown): { stock: Stock541; encoded: string } | null {
  try {
    const encoded = encodeStock541(raw as Stock541);
    const stock = readStock541(encoded);
    return stock === null ? null : { stock, encoded };
  } catch {
    return null;
  }
}

/** Acepta StockKey541 o su texto canónico y lo normaliza reutilizando el parser. */
function normalizeKey117(raw: unknown): NormalizedKey117 | null {
  let parsed: StockKey541 | null = null;
  if (typeof raw === 'string') {
    parsed = parseStockKey541(raw);
  } else if (isRecord117(raw)) {
    const materialId = raw['materialId'];
    const recipeUnit = raw['recipeUnit'];
    const presentationId = raw['presentationId'];
    if (typeof materialId !== 'string' || typeof recipeUnit !== 'string') return null;
    if (presentationId !== null && presentationId !== undefined && typeof presentationId !== 'string') {
      return null;
    }
    const text = formatStockKey541(materialId, recipeUnit, presentationId === undefined ? null : presentationId);
    parsed = text === null ? null : parseStockKey541(text);
  }
  if (parsed === null) return null;
  const text = formatStockKey541(parsed.materialId, parsed.recipeUnit, parsed.presentationId);
  if (text === null) return null;
  const canonical = parseStockKey541(text);
  return canonical === null ? null : { key: canonical, text };
}

function indexCatalog117(raw: unknown, diagnostics: StockMigrationDiagnostic117[]): Map<string, CatalogMaterial117> {
  const catalog = new Map<string, CatalogMaterial117>();
  if (!Array.isArray(raw)) {
    diagnostics.push(diagnostic117('invalid_catalog', '`materials` debe ser una lista de materiales.', { field: 'materials' }));
    return catalog;
  }
  raw.forEach((rawMaterial, materialIndex) => {
    const field = `materials[${materialIndex}]`;
    if (!isRecord117(rawMaterial)) {
      diagnostics.push(diagnostic117('invalid_catalog', 'Un material del catálogo no es un objeto válido.', { field }));
      return;
    }
    const id = rawMaterial['id'];
    const recipeUnit = rawMaterial['recipeUnit'];
    if (!isKeyPart117(id) || !isKeyPart117(recipeUnit)) {
      diagnostics.push(diagnostic117('invalid_catalog', 'Un material del catálogo tiene id o recipeUnit inválidos.', { field }));
      return;
    }
    if (catalog.has(id)) {
      diagnostics.push(diagnostic117('duplicate_material', 'El catálogo mínimo repite un material.', { materialId: id, field: 'materials' }));
      return;
    }
    const presentations = new Map<string, { recipeUnit?: string }>();
    const rawPresentations = rawMaterial['presentations'];
    if (rawPresentations !== undefined && !Array.isArray(rawPresentations)) {
      diagnostics.push(diagnostic117('invalid_catalog', 'Las presentaciones de un material deben ser una lista.', {
        materialId: id,
        field: `${field}.presentations`,
      }));
    } else if (Array.isArray(rawPresentations)) {
      rawPresentations.forEach((rawPresentation, presentationIndex) => {
        const pField = `${field}.presentations[${presentationIndex}]`;
        if (!isRecord117(rawPresentation)) {
          diagnostics.push(diagnostic117('invalid_catalog', 'Una presentación del catálogo no es un objeto válido.', {
            materialId: id,
            field: pField,
          }));
          return;
        }
        const presentationId = rawPresentation['id'];
        const presentationUnit = rawPresentation['recipeUnit'];
        if (!isKeyPart117(presentationId)
          || (presentationUnit !== undefined && !isKeyPart117(presentationUnit))) {
          diagnostics.push(diagnostic117('invalid_catalog', 'Una presentación del catálogo tiene id o recipeUnit inválidos.', {
            materialId: id,
            ...(typeof presentationId === 'string' ? { presentationId } : {}),
            field: pField,
          }));
          return;
        }
        if (presentations.has(presentationId)) {
          diagnostics.push(diagnostic117('duplicate_presentation', 'El catálogo mínimo repite una presentación.', {
            materialId: id,
            presentationId,
            field: 'presentations',
          }));
          return;
        }
        presentations.set(presentationId, presentationUnit === undefined ? {} : { recipeUnit: presentationUnit });
      });
    }
    catalog.set(id, { recipeUnit, presentations });
  });
  return catalog;
}

function validateKeyInCatalog117(
  key: StockKey541,
  keyText: string,
  catalog: Map<string, CatalogMaterial117>,
  diagnostics: StockMigrationDiagnostic117[],
  fields: Partial<StockMigrationDiagnostic117>,
): void {
  const material = catalog.get(key.materialId);
  if (material === undefined) {
    diagnostics.push(diagnostic117('missing_material', 'Una clave referencia un material ausente del catálogo mínimo.', {
      ...fields,
      key: keyText,
      materialId: key.materialId,
    }));
    return;
  }
  if (key.presentationId === null) {
    if (key.recipeUnit !== material.recipeUnit) {
      diagnostics.push(diagnostic117('invalid_effective_unit', 'Una clave legada no coincide con la unidad base del material.', {
        ...fields,
        key: keyText,
        materialId: key.materialId,
      }));
    }
    return;
  }
  const presentation = material.presentations.get(key.presentationId);
  if (presentation === undefined) {
    diagnostics.push(diagnostic117('missing_presentation', 'Una clave referencia una presentación ausente del catálogo mínimo.', {
      ...fields,
      key: keyText,
      materialId: key.materialId,
      presentationId: key.presentationId,
    }));
    return;
  }
  if (key.recipeUnit !== (presentation.recipeUnit ?? material.recipeUnit)) {
    diagnostics.push(diagnostic117('invalid_effective_unit', 'Una clave no coincide con la unidad efectiva de la presentación.', {
      ...fields,
      key: keyText,
      materialId: key.materialId,
      presentationId: key.presentationId,
    }));
  }
}

function normalizeEquivalences117(
  raw: unknown,
  catalog: Map<string, CatalogMaterial117>,
  diagnostics: StockMigrationDiagnostic117[],
): StockEquivalence117[] {
  const normalized: StockEquivalence117[] = [];
  if (!Array.isArray(raw)) {
    diagnostics.push(diagnostic117('invalid_equivalence', '`equivalences` debe ser una lista de pares from/to.', {
      field: 'equivalences',
    }));
    return normalized;
  }
  const seenFrom = new Map<string, string>();
  raw.forEach((rawEntry, equivalenceIndex) => {
    const field = `equivalences[${equivalenceIndex}]`;
    if (!isRecord117(rawEntry) || !hasOwn117(rawEntry, 'from') || !hasOwn117(rawEntry, 'to')) {
      diagnostics.push(diagnostic117('invalid_equivalence', 'Cada equivalencia debe declarar from y to.', { equivalenceIndex, field }));
      return;
    }
    const from = normalizeKey117(rawEntry['from']);
    const to = normalizeKey117(rawEntry['to']);
    if (from === null) {
      diagnostics.push(diagnostic117('invalid_key', 'La clave from no es válida.', { equivalenceIndex, field: `${field}.from` }));
    }
    if (to === null) {
      diagnostics.push(diagnostic117('invalid_key', 'La clave to no es válida.', { equivalenceIndex, field: `${field}.to` }));
    }
    if (from === null || to === null) return;
    const shared = { equivalenceIndex, fromKey: from.text, toKey: to.text };
    if (from.key.materialId === to.key.materialId
      && !isImplicitPurchaseMaterialization117(from.key, to.key)) {
      diagnostics.push(diagnostic117('same_material', 'Origen y destino deben ser fichas distintas salvo materializar la compra implícita del mismo material.', {
        ...shared,
        key: from.text,
        materialId: from.key.materialId,
        field: `${field}.from`,
      }));
    }
    if (to.key.presentationId === null) {
      diagnostics.push(diagnostic117('target_presentation_required', 'El destino debe ser una presentación actual, no una clave null.', {
        ...shared,
        key: to.text,
        materialId: to.key.materialId,
        field: `${field}.to`,
      }));
    }
    if (from.key.recipeUnit !== to.key.recipeUnit) {
      diagnostics.push(diagnostic117('unit_mismatch', 'La equivalencia cambia la unidad y no puede preservar la cantidad.', {
        ...shared,
        key: from.text,
        field: `${field}.to`,
      }));
    }
    validateKeyInCatalog117(from.key, from.text, catalog, diagnostics, { ...shared, field: `${field}.from` });
    validateKeyInCatalog117(to.key, to.text, catalog, diagnostics, { ...shared, field: `${field}.to` });
    const previous = seenFrom.get(from.text);
    if (previous !== undefined) {
      diagnostics.push(diagnostic117('duplicate_equivalence', 'Una clave origen está repetida o tiene dos destinos.', {
        ...shared,
        key: from.text,
        field,
      }));
    } else {
      seenFrom.set(from.text, to.text);
    }
    normalized.push({
      from: cloneKey117(from.key),
      to: cloneKey117(to.key),
      fromKey: from.text,
      toKey: to.text,
    });
  });
  const fromKeys = new Set(normalized.map((entry) => entry.fromKey));
  const reported = new Set<string>();
  for (const entry of normalized) {
    if (!fromKeys.has(entry.toKey) || reported.has(entry.toKey)) continue;
    reported.add(entry.toKey);
    diagnostics.push(diagnostic117('chained_equivalence', 'Los mapas en cascada no se admiten.', {
      key: entry.toKey,
      fromKey: entry.fromKey,
      toKey: entry.toKey,
    }));
  }
  return normalized;
}

/**
 * Determina el estado por destino: todas las equivalencias que convergen en
 * una misma clave destino forman un grupo. Grupos independientes pueden estar
 * unos pendientes y otros ya migrados; solo es parcial un mismo grupo que
 * mezcla una clave origen presente con otra ya ausente y su destino presente.
 */
function checkGroupStates117(
  counts: readonly [number, string, number][],
  equivalences: readonly StockEquivalence117[],
  diagnostics: StockMigrationDiagnostic117[],
): { hasSource: boolean; hasMoved: boolean } {
  const present = new Set(counts.map((count) => count[1]));
  const byDestination = new Map<string, StockEquivalence117[]>();
  for (const entry of equivalences) {
    const group = byDestination.get(entry.toKey);
    if (group === undefined) byDestination.set(entry.toKey, [entry]);
    else group.push(entry);
  }
  let hasSource = false;
  let hasMoved = false;
  for (const [toKey, group] of byDestination) {
    const pendingFromKeys: string[] = [];
    const movedFromKeys: string[] = [];
    for (const entry of group) {
      if (present.has(entry.fromKey)) {
        pendingFromKeys.push(entry.fromKey);
      } else if (present.has(toKey)) {
        movedFromKeys.push(entry.fromKey);
      }
    }
    if (pendingFromKeys.length > 0) hasSource = true;
    if (movedFromKeys.length > 0) hasMoved = true;
    if (pendingFromKeys.length > 0 && movedFromKeys.length > 0) {
      diagnostics.push(diagnostic117(
        'partial_state',
        'Un mismo destino mezcla claves origen pendientes con claves ya migradas; no se repara parcialmente.',
        {
          field: 'stock',
          toKey,
          fromKey: pendingFromKeys[0]!,
          fromKeys: [...pendingFromKeys, ...movedFromKeys],
        },
      ));
    }
  }
  return { hasSource, hasMoved };
}

/** Bloquea saldos incompatibles sin sumar ni borrar: un solo saldo positivo por destino. */
function checkBalances117(
  counts: readonly [number, string, number][],
  equivalences: readonly StockEquivalence117[],
  diagnostics: StockMigrationDiagnostic117[],
): void {
  const present = new Set(counts.map((count) => count[1]));
  const incomingByDestination = new Map<string, Set<string>>();
  for (const entry of equivalences) {
    if (!present.has(entry.fromKey)) continue;
    let incoming = incomingByDestination.get(entry.toKey);
    if (incoming === undefined) {
      incoming = new Set();
      incomingByDestination.set(entry.toKey, incoming);
    }
    incoming.add(entry.fromKey);
  }
  for (const [toKey, incoming] of incomingByDestination) {
    const group = new Set<string>(incoming);
    if (present.has(toKey)) group.add(toKey);
    const positives: { key: string; total: number }[] = [];
    for (const key of group) {
      let total = 0;
      for (const count of counts) if (count[1] === key) total = count[2];
      if (total > 0) positives.push({ key, total });
    }
    const incomingPositive = positives.filter((item) => item.key !== toKey);
    const destinationPositive = positives.some((item) => item.key === toKey);
    const incomingKeys = [...incoming];
    if (incomingPositive.length > 1) {
      diagnostics.push(diagnostic117('balance_collision', 'Dos o más claves con saldo confluyen en el mismo destino.', {
        toKey,
        fromKey: incomingKeys[0]!,
        fromKeys: incomingPositive.map((item) => item.key),
      }));
    }
    if (destinationPositive && incomingPositive.length > 0) {
      diagnostics.push(diagnostic117('destination_balance_conflict', 'El destino ya tiene saldo incompatible con el entrante.', {
        toKey,
        fromKey: incomingPositive[0]!.key,
        fromKeys: incomingPositive.map((item) => item.key),
      }));
    }
    if (incomingPositive.length > 1 || (destinationPositive && incomingPositive.length > 0)) continue;
    const expected = positives.length === 1 ? positives[0]?.total ?? 0 : 0;
    let latestIndex = -1;
    let latestTimestamp = -1;
    for (let index = 0; index < counts.length; index += 1) {
      const count = counts[index];
      if (count === undefined || !group.has(count[1])) continue;
      if (count[0] > latestTimestamp || (count[0] === latestTimestamp && index > latestIndex)) {
        latestTimestamp = count[0];
        latestIndex = index;
      }
    }
    if ((latestIndex >= 0 ? counts[latestIndex]?.[2] ?? 0 : 0) !== expected) {
      diagnostics.push(diagnostic117('balance_order_conflict', 'El último recuento cronológico taparía o perdería el saldo esperado.', {
        toKey,
        fromKey: incomingKeys[0]!,
        fromKeys: incomingKeys,
      }));
    }
  }
}

function buildKeyLookup117(entries: readonly StockEquivalence117[]): Record<string, string> {
  const destinations = new Map<string, Set<string>>();
  for (const entry of entries) {
    let set = destinations.get(entry.fromKey);
    if (set === undefined) {
      set = new Set();
      destinations.set(entry.fromKey, set);
    }
    set.add(entry.toKey);
  }
  const lookup: Record<string, string> = {};
  for (const [fromKey, toKeys] of destinations) {
    if (toKeys.size !== 1) continue;
    const toKey = toKeys.values().next().value;
    if (typeof toKey === 'string') lookup[fromKey] = toKey;
  }
  return lookup;
}

/**
 * Plan puro de migración. Evalúa el estado por grupo de destino: acepta grupos
 * independientes ya migrados y pendientes, y rechaza un mismo grupo que mezcla
 * ambos o que converge con saldos incompatibles. Reintentar un estado ya
 * migrado es idempotente.
 */
export function planStockMigration117(input: StockMigrationInput117): StockMigrationResult117 {
  const rawInput: unknown = input;
  if (!isRecord117(rawInput)) {
    return failure117([diagnostic117('invalid_input', 'La entrada de migración debe ser un objeto.')]);
  }
  if (!hasOwn117(rawInput, 'stock') || rawInput['stock'] === undefined) {
    return failure117([diagnostic117('invalid_input', 'Falta el Stock541 de entrada.', { field: 'stock' })]);
  }
  const diagnostics: StockMigrationDiagnostic117[] = [];
  const current = canonicalStock117(rawInput['stock']);
  if (current === null) {
    diagnostics.push(diagnostic117('invalid_stock', 'El estado no es un Stock541 canónico dentro de los límites de 16 KB.', {
      field: 'stock',
    }));
  }
  const catalog = indexCatalog117(rawInput['materials'], diagnostics);
  const equivalences = normalizeEquivalences117(rawInput['equivalences'], catalog, diagnostics);
  if (diagnostics.length > 0 || current === null) return failure117(diagnostics);

  const before = current.stock;
  const counts = before.counts;
  const fromKeys = new Set(equivalences.map((entry) => entry.fromKey));
  const toKeys = new Set(equivalences.map((entry) => entry.toKey));
  const sourceMaterials = new Set(equivalences.map((entry) => entry.from.materialId));
  counts.forEach((count, countIndex) => {
    const keyText = count[1];
    if (fromKeys.has(keyText) || toKeys.has(keyText)) return;
    const parsed = parseStockKey541(keyText);
    if (parsed !== null && sourceMaterials.has(parsed.materialId)) {
      diagnostics.push(diagnostic117('missing_equivalence', 'Un recuento del material origen no tiene equivalencia explícita.', {
        key: keyText,
        materialId: parsed.materialId,
        countIndex,
        field: `counts[${countIndex}].key`,
      }));
    }
  });
  if (diagnostics.length > 0) return failure117(diagnostics);

  const groupState = checkGroupStates117(counts, equivalences, diagnostics);
  if (diagnostics.length > 0) return failure117(diagnostics);
  checkBalances117(counts, equivalences, diagnostics);
  if (diagnostics.length > 0) return failure117(diagnostics);

  const fromTo = new Map(equivalences.map((entry) => [entry.fromKey, entry.toKey]));
  const afterCounts: [number, string, number][] = counts.map(
    ([timestamp, key, total]): [number, string, number] => [timestamp, fromTo.get(key) ?? key, total],
  );
  const candidate: Stock541 = {
    v: 1,
    modes: before.modes.map(([timestamp, mode]): [number, typeof mode] => [timestamp, mode]),
    counts: afterCounts,
    bought: [...before.bought],
  };
  let afterEncoded: string;
  try {
    afterEncoded = encodeStock541(candidate);
  } catch {
    return failure117([diagnostic117('stock_limit_exceeded', 'El estado resultante supera los 16 KB reales de encodeStock541.', {
      field: 'after',
    })]);
  }
  const after = readStock541(afterEncoded);
  if (after === null) {
    return failure117([diagnostic117('stock_limit_exceeded', 'El estado resultante no se pudo releer como Stock541 canónico.', {
      field: 'after',
    })]);
  }

  const movedCounts: StockMovedCount117[] = [];
  counts.forEach(([timestamp, key, total], index) => {
    const toKey = fromTo.get(key);
    if (toKey !== undefined) movedCounts.push({ index, timestamp, total, fromKey: key, toKey });
  });
  const keyMap: StockEquivalence117[] = equivalences.map((entry) => ({
    from: cloneKey117(entry.from),
    to: cloneKey117(entry.to),
    fromKey: entry.fromKey,
    toKey: entry.toKey,
  }));
  return {
    ok: true,
    plan: {
      operation: MIGRATE_OPERATION_117,
      before: cloneStock117(before),
      after: cloneStock117(after),
      beforeEncoded: current.encoded,
      afterEncoded,
      keyMap,
      keyLookup: buildKeyLookup117(keyMap),
      movedCounts,
      changed: movedCounts.length > 0,
      alreadyMigrated: groupState.hasMoved && !groupState.hasSource,
    },
  };
}

function sameMoved117(raw: unknown, expected: StockMovedCount117): boolean {
  return isRecord117(raw)
    && raw['index'] === expected.index
    && raw['timestamp'] === expected.timestamp
    && raw['total'] === expected.total
    && raw['fromKey'] === expected.fromKey
    && raw['toKey'] === expected.toKey;
}

/** Valida el recibo original y que after se derive exactamente de before + keyMap. */
function verifyPlan117(
  rawPlan: unknown,
  diagnostics: StockMigrationDiagnostic117[],
): VerifiedPlan117 | null {
  const fail = (message: string, fields: Partial<StockMigrationDiagnostic117> = {}): null => {
    diagnostics.push(diagnostic117('invalid_plan', message, { field: 'plan', ...fields }));
    return null;
  };
  if (!isRecord117(rawPlan) || rawPlan['operation'] !== MIGRATE_OPERATION_117) {
    return fail('El plan no es un recibo de migración de presentaciones.');
  }
  const before = canonicalStock117(rawPlan['before']);
  const after = canonicalStock117(rawPlan['after']);
  if (before === null || after === null) return fail('before o after del plan no son Stock541 canónicos.');
  if (rawPlan['beforeEncoded'] !== before.encoded || rawPlan['afterEncoded'] !== after.encoded) {
    return fail('beforeEncoded o afterEncoded no coinciden con el estado exacto del plan.');
  }
  if (JSON.stringify(before.stock.modes) !== JSON.stringify(after.stock.modes)
    || JSON.stringify(before.stock.bought) !== JSON.stringify(after.stock.bought)
    || before.stock.counts.length !== after.stock.counts.length) {
    return fail('El plan no conserva modes, bought, instantes ni cantidad de recuentos.');
  }
  const moves: StockMovedCount117[] = [];
  for (let index = 0; index < before.stock.counts.length; index += 1) {
    const b = before.stock.counts[index];
    const a = after.stock.counts[index];
    if (b === undefined || a === undefined || b[0] !== a[0] || b[2] !== a[2]) {
      return fail('El plan cambió el instante o la cantidad de un recuento.', { countIndex: index });
    }
    if (b[1] !== a[1]) moves.push({ index, timestamp: b[0], total: b[2], fromKey: b[1], toKey: a[1] });
  }
  if (rawPlan['changed'] !== (moves.length > 0) || typeof rawPlan['alreadyMigrated'] !== 'boolean') {
    return fail('Los campos changed o alreadyMigrated no coinciden con el plan.');
  }
  if (rawPlan['alreadyMigrated'] === true) {
    return fail('Un plan de reintento ya migrado no conserva procedencia; usa el recibo original.');
  }
  const rawMoved = rawPlan['movedCounts'];
  if (!Array.isArray(rawMoved) || rawMoved.length !== moves.length
    || moves.some((move, index) => !sameMoved117(rawMoved[index], move))) {
    return fail('movedCounts no coincide con los recuentos movidos del plan.');
  }
  const rawKeyMap = rawPlan['keyMap'];
  if (!Array.isArray(rawKeyMap)) return fail('El plan no conserva keyMap.');
  const keyMap: StockEquivalence117[] = [];
  const seenFrom = new Set<string>();
  for (let index = 0; index < rawKeyMap.length; index += 1) {
    const rawEntry = rawKeyMap[index];
    if (!isRecord117(rawEntry) || !hasOwn117(rawEntry, 'from') || !hasOwn117(rawEntry, 'to')) {
      return fail('keyMap contiene una entrada no válida.', { equivalenceIndex: index });
    }
    const from = normalizeKey117(rawEntry['from']);
    const to = normalizeKey117(rawEntry['to']);
    if (from === null || to === null
      || (from.key.materialId === to.key.materialId
        && !isImplicitPurchaseMaterialization117(from.key, to.key))
      || to.key.presentationId === null || from.key.recipeUnit !== to.key.recipeUnit
      || seenFrom.has(from.text)) {
      return fail('keyMap contiene una equivalencia no válida, repetida o de otro material.', { equivalenceIndex: index });
    }
    seenFrom.add(from.text);
    keyMap.push({ from: cloneKey117(from.key), to: cloneKey117(to.key), fromKey: from.text, toKey: to.text });
  }
  if (keyMap.some((entry) => seenFrom.has(entry.toKey))) {
    return fail('keyMap contiene equivalencias en cascada.');
  }
  const fromTo = new Map(keyMap.map((entry) => [entry.fromKey, entry.toKey]));
  for (let index = 0; index < before.stock.counts.length; index += 1) {
    const b = before.stock.counts[index];
    const a = after.stock.counts[index];
    if (b === undefined || a === undefined || (fromTo.get(b[1]) ?? b[1]) !== a[1]) {
      return fail('after no se deriva exactamente de before y keyMap.', { countIndex: index });
    }
  }
  return {
    before: before.stock,
    after: after.stock,
    beforeEncoded: before.encoded,
    afterEncoded: after.encoded,
    keyMap,
    moves,
  };
}

/**
 * Plan puro de reversión. Solo acepta el recibo original de una aplicación
 * completa y un estado actual idéntico a su after (o ya restaurado a before).
 * Un reintento completo es idempotente; un estado parcial o posterior falla.
 */
export function planStockUndo117(input: StockUndoInput117): StockUndoResult117 {
  const rawInput: unknown = input;
  if (!isRecord117(rawInput)) {
    return failure117([diagnostic117('invalid_input', 'La entrada de undo debe ser un objeto.')]);
  }
  if (!hasOwn117(rawInput, 'stock') || rawInput['stock'] === undefined) {
    return failure117([diagnostic117('invalid_input', 'Falta el Stock541 actual.', { field: 'stock' })]);
  }
  const diagnostics: StockMigrationDiagnostic117[] = [];
  const verified = verifyPlan117(rawInput['plan'], diagnostics);
  if (verified === null) return failure117(diagnostics);
  const current = canonicalStock117(rawInput['stock']);
  if (current === null) {
    return failure117([diagnostic117('invalid_stock', 'El estado actual no es un Stock541 canónico.', { field: 'stock' })]);
  }
  const reverseKeyMap: StockEquivalence117[] = verified.keyMap.map((entry) => ({
    from: cloneKey117(entry.to),
    to: cloneKey117(entry.from),
    fromKey: entry.toKey,
    toKey: entry.fromKey,
  }));
  const keyLookup = buildKeyLookup117(reverseKeyMap);

  if (current.encoded === verified.beforeEncoded) {
    return {
      ok: true,
      plan: {
        operation: UNDO_OPERATION_117,
        before: cloneStock117(current.stock),
        after: cloneStock117(current.stock),
        beforeEncoded: current.encoded,
        afterEncoded: verified.beforeEncoded,
        keyMap: reverseKeyMap,
        keyLookup,
        revertedCounts: [],
        changed: false,
        alreadyRestored: true,
      },
    };
  }
  if (current.encoded !== verified.afterEncoded) {
    return failure117([diagnostic117('undo_conflict', 'El estado actual no coincide exactamente con el after del plan ni con el before restaurado.', {
      field: 'stock',
    })]);
  }

  const moveByIndex = new Map(verified.moves.map((move) => [move.index, move]));
  const restoredCounts: [number, string, number][] = current.stock.counts.map(
    ([timestamp, key, total], index): [number, string, number] => {
      const move = moveByIndex.get(index);
      return move !== undefined && key === move.toKey ? [timestamp, move.fromKey, total] : [timestamp, key, total];
    },
  );
  const candidate: Stock541 = {
    v: 1,
    modes: current.stock.modes.map(([timestamp, mode]): [number, typeof mode] => [timestamp, mode]),
    counts: restoredCounts,
    bought: [...current.stock.bought],
  };
  let restoredEncoded: string;
  try {
    restoredEncoded = encodeStock541(candidate);
  } catch {
    return failure117([diagnostic117('stock_limit_exceeded', 'El estado restaurado no cabe en los 16 KB reales de encodeStock541.', {
      field: 'after',
    })]);
  }
  const restored = readStock541(restoredEncoded);
  if (restored === null || restoredEncoded !== verified.beforeEncoded) {
    return failure117([diagnostic117('undo_conflict', 'El estado actual no se puede restaurar al before exacto del plan.', {
      field: 'stock',
    })]);
  }
  const revertedCounts: StockMovedCount117[] = verified.moves.map((move) => ({
    index: move.index,
    timestamp: move.timestamp,
    total: move.total,
    fromKey: move.toKey,
    toKey: move.fromKey,
  }));
  return {
    ok: true,
    plan: {
      operation: UNDO_OPERATION_117,
      before: cloneStock117(current.stock),
      after: cloneStock117(restored),
      beforeEncoded: current.encoded,
      afterEncoded: restoredEncoded,
      keyMap: reverseKeyMap,
      keyLookup,
      revertedCounts,
      changed: revertedCounts.length > 0,
      alreadyRestored: false,
    },
  };
}

/** Consulta una clave histórica en el índice devuelto por el plan. */
export function resolveStockKey117(
  key: string,
  keyLookup: Readonly<Record<string, string>>,
): string {
  if (!isRecord117(keyLookup) || !hasOwn117(keyLookup, key)) return key;
  const target = keyLookup[key];
  return typeof target === 'string' ? target : key;
}
