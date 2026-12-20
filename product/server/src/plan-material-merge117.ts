// Capa pura Worker #609: compone el plan real de unión de fichas de material a partir de
// registros con Fields/revisión, modelos activos/archivados restaurables y el setting global
// de existencias. Reutiliza el planner puro #613 y el plan de migración de claves #117.
// No lee ni escribe almacenamiento, no conoce rutas/D1/UI y no toca cotizaciones, pedidos,
// precios ni snapshots históricos.

import type { Fields } from '../../shared/src/protocol/types';
import type { Material, MaterialColor, Model, RecipeLine, Variant } from '../../shared/src/domain/catalog';
import type { MaterialPresentation } from '../../shared/src/domain/material-presentations';
import { RECORD_MAX_BYTES, isRealInstant } from '../../shared/src/domain/dictionary';
import {
  planMaterialMerge,
  type MaterialMergePlan,
  type MergeDiagnosticCode,
  type MergeOriginMapping,
  type RewrittenRecipeLine,
} from '../../shared/src/domain/merge-presentations117';
import {
  planStockMigration117,
  type StockCatalogMaterial117,
  type StockEquivalence117,
  type StockEquivalenceInput117,
  type StockMigrationDiagnosticCode117,
  type StockMigrationPlan117,
  type StockMovedCount117,
} from '../../shared/src/domain/migrate-presentation-stock117';
import {
  encodeStock541,
  formatStockKey541,
  parseStockKey541,
  readStock541,
  type Stock541,
  type StockKey541,
} from '../../shared/src/domain/shelf117';

export type PlanMaterialMergeDiagnosticCode117 =
  | MergeDiagnosticCode
  | StockMigrationDiagnosticCode117
  | 'invalid_input'
  | 'invalid_record'
  | 'invalid_fields'
  | 'invalid_revision'
  | 'invalid_binned_at'
  | 'invalid_material_fields'
  | 'invalid_model_fields'
  | 'invalid_setting_fields'
  | 'invalid_alias'
  | 'ambiguous_current_presentation'
  | 'duplicate_model'
  | 'record_too_large'
  | 'internal_error';

export interface PlanMaterialMergeDiagnostic117 {
  code: PlanMaterialMergeDiagnosticCode117;
  message: string;
  entity?: 'material' | 'model' | 'setting';
  recordId?: string;
  field?: string;
  materialId?: string;
  presentationId?: string;
  colorId?: string;
  modelId?: string;
  variantId?: string;
  lineIndex?: number;
  key?: string;
  fromKey?: string;
  toKey?: string;
  fromKeys?: string[];
  countIndex?: number;
  equivalenceIndex?: number;
}

/** Registro mínimo de la capa Worker: identidad, revisión y Fields completos. */
export interface FieldsRevisionRecord117 {
  id: string;
  revision: number;
  fields: Fields;
  deleted?: boolean;
}

export interface PlanMaterialMergeInput117 {
  source: FieldsRevisionRecord117;
  target: FieldsRevisionRecord117;
  /** Modelos restaurables: activos o archivados (no tombstone). */
  models: readonly FieldsRevisionRecord117[];
  /** Registro del setting global que contiene `shelf117`. */
  setting: FieldsRevisionRecord117;
  /** Instante de archivo del material origen (binnedAt117), validado como instante real. */
  binnedAt117: string;
  /** Alias planos previos (clave histórica -> destino anterior), si ya existían. */
  existingAliases?: Readonly<Record<string, string>>;
  /** Sinónimo aceptado para `existingAliases`. */
  previousAliases?: Readonly<Record<string, string>>;
  /** Equivalencias tipadas previas, para encadenar destinos anteriores. */
  existingEquivalences?: readonly StockEquivalenceInput117[];
  /** Sinónimo aceptado para `existingEquivalences`. */
  previousEquivalences?: readonly StockEquivalenceInput117[];
}

/** Cambio completo de Fields con la revisión base para el almacén atómico. */
export interface PlannedRecordChange117 {
  entity: 'material' | 'model' | 'setting';
  id: string;
  baseRevision: number;
  /** Fields resultantes completos, listos para validar y sustituir atómicamente. */
  fields: Fields;
  /** Solo las claves que cambian respecto a los Fields de entrada. */
  patch: Fields;
}

export interface UnitCostPreview117 {
  packagePriceCents: number | null;
  unitsPerPackage: number;
  unit: string;
  /** Costo por unidad redondeado a centavos (mitad hacia arriba), solo para vista previa. */
  unitCostCents: number | null;
  /** Fracción exacta reducida de centavos por unidad. */
  unitCostExact: string | null;
}

export interface PresentationPreview117 {
  id: string;
  label: string;
  unitsPerPackage: number;
  recipeUnit: string;
  packagePriceCents: number | null;
  seasonPriceCents: number | null;
  active: boolean;
  base?: true;
  colorId?: string;
  size?: string;
  binnedAt117?: string;
  previousActive117?: boolean;
  unitCost: UnitCostPreview117;
}

export interface MaterialPreview117 {
  id: string;
  revision: number;
  name: string;
  kind: string;
  active: boolean;
  applyFactor: boolean;
  recipeUnit: string;
  packagePriceCents: number;
  unitsPerPackage: number;
  seasonPriceCents: number | null;
  seasonUntil117: string | null;
  costChecked117: string | null;
  presentations: PresentationPreview117[];
}

export interface TouchedModelPreview117 {
  id: string;
  name: string;
  active: boolean;
  archived: boolean;
  rewrittenLines: number;
  variantIds: string[];
}

export interface MaterialMergeStockPreview117 {
  before: Stock541;
  after: Stock541;
  beforeEncoded: string;
  afterEncoded: string;
  movedCounts: StockMovedCount117[];
  keyMap: StockEquivalence117[];
  aliases: Record<string, string>;
  equivalences: StockEquivalence117[];
  changed: boolean;
  alreadyMigrated: boolean;
}

export interface MaterialMergeSnapshotsPreview117 {
  quotes: 'unchanged';
  orders: 'unchanged';
  prices: 'unchanged';
  notes: string[];
}

export interface MaterialMergePreview117 {
  source: MaterialPreview117 & {
    resulting: {
      active: false;
      binnedAt117: string;
      mergedInto117: string;
    };
  };
  target: MaterialPreview117;
  originMap: MergeOriginMapping[];
  rewrittenLines: RewrittenRecipeLine[];
  touchedModels: TouchedModelPreview117[];
  touchedModelNames: string[];
  balances: MaterialMergeStockPreview117;
  snapshots: MaterialMergeSnapshotsPreview117;
}

export interface MaterialMergeWorkerPlan117 {
  operation: 'merge-material-presentations-117';
  changed: boolean;
  changes: PlannedRecordChange117[];
  merge: MaterialMergePlan;
  stock: StockMigrationPlan117;
  aliases: Record<string, string>;
  equivalences: StockEquivalence117[];
  preview: MaterialMergePreview117;
}

export type PlanMaterialMergeResult117 =
  | { ok: true; plan: MaterialMergeWorkerPlan117 }
  | { ok: false; diagnostics: PlanMaterialMergeDiagnostic117[] };

interface StockAliasProjection117 {
  aliases: Record<string, string>;
  equivalences: StockEquivalence117[];
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cloneFields(fields: Fields): Fields {
  return { ...fields };
}

function cloneStock(stock: Stock541): Stock541 {
  return {
    v: 1,
    modes: stock.modes.map(([timestamp, mode]): [number, typeof mode] => [timestamp, mode]),
    counts: stock.counts.map(([timestamp, key, total]): [number, string, number] => [timestamp, key, total]),
    bought: [...stock.bought],
  };
}

function cloneStockKey(key: StockKey541): StockKey541 {
  return { materialId: key.materialId, recipeUnit: key.recipeUnit, presentationId: key.presentationId };
}

function cloneStockEquivalence(entry: StockEquivalence117): StockEquivalence117 {
  return {
    from: cloneStockKey(entry.from),
    to: cloneStockKey(entry.to),
    fromKey: entry.fromKey,
    toKey: entry.toKey,
  };
}

function validateFieldsShape(
  value: unknown,
  path: string,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): value is Fields {
  if (!isPlainRecord(value)) {
    diagnostics.push({
      code: 'invalid_fields',
      message: `${path} debe ser un objeto Fields.`,
      field: path,
    });
    return false;
  }
  let ok = true;
  for (const [key, entry] of Object.entries(value)) {
    if (entry === null || typeof entry === 'string' || typeof entry === 'boolean') continue;
    if (typeof entry === 'number' && Number.isFinite(entry)) continue;
    ok = false;
    diagnostics.push({
      code: 'invalid_fields',
      message: `${path}.${key} no es un FieldValue válido (texto, número finito, booleano o null).`,
      field: `${path}.${key}`,
    });
  }
  return ok;
}

function validateRecordInput(
  raw: unknown,
  path: string,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): FieldsRevisionRecord117 | null {
  const before = diagnostics.length;
  if (!isPlainRecord(raw)) {
    diagnostics.push({
      code: 'invalid_record',
      message: `${path} debe ser un registro con id, revision y fields.`,
      field: path,
    });
    return null;
  }
  if (raw['deleted'] === true) {
    diagnostics.push({
      code: 'invalid_record',
      message: `${path} es un tombstone no restaurable.`,
      field: `${path}.deleted`,
    });
  } else if (raw['deleted'] !== undefined && typeof raw['deleted'] !== 'boolean') {
    diagnostics.push({
      code: 'invalid_record',
      message: `${path}.deleted debe ser booleano si está presente.`,
      field: `${path}.deleted`,
    });
  }
  const id = raw['id'];
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
    diagnostics.push({
      code: 'invalid_record',
      message: `${path}.id no es un id válido.`,
      field: `${path}.id`,
    });
  }
  const revision = raw['revision'];
  if (
    typeof revision !== 'number'
    || !Number.isSafeInteger(revision)
    || revision < 0
  ) {
    diagnostics.push({
      code: 'invalid_revision',
      message: `${path}.revision debe ser un entero seguro no negativo.`,
      field: `${path}.revision`,
    });
  }
  validateFieldsShape(raw['fields'], `${path}.fields`, diagnostics);
  if (diagnostics.length > before) return null;
  return {
    id: id as string,
    revision: revision as number,
    fields: cloneFields(raw['fields'] as Fields),
  };
}

interface DecodedMaterial {
  material: Material;
  presentations: MaterialPresentation[];
  colors: MaterialColor[];
}

function decodeMaterial(
  record: FieldsRevisionRecord117,
  role: 'source' | 'target',
  diagnostics: PlanMaterialMergeDiagnostic117[],
): DecodedMaterial | null {
  const before = diagnostics.length;
  const fields = record.fields;
  const push = (field: string, message: string): void => {
    diagnostics.push({
      code: 'invalid_material_fields',
      message: `Material ${role} ${record.id}: ${message}`,
      entity: 'material',
      recordId: record.id,
      materialId: record.id,
      field,
    });
  };
  const reqString = (key: string): string => {
    const value = fields[key];
    if (typeof value !== 'string') {
      push(key, 'debe ser texto.');
      return '';
    }
    return value;
  };
  const reqNumber = (key: string): number => {
    const value = fields[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      push(key, 'debe ser un número finito.');
      return 0;
    }
    return value;
  };
  const reqBool = (key: string): boolean => {
    const value = fields[key];
    if (typeof value !== 'boolean') {
      push(key, 'debe ser booleano.');
      return false;
    }
    return value;
  };
  const optStringOrNull = (key: string): string | null | undefined => {
    const value = fields[key];
    if (value === undefined) return undefined;
    if (value === null || typeof value === 'string') return value;
    push(key, 'debe ser texto o null.');
    return undefined;
  };
  const optNumberOrNull = (key: string): number | null | undefined => {
    const value = fields[key];
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    push(key, 'debe ser número finito o null.');
    return undefined;
  };
  const readJsonObjectArray = (key: string): Record<string, unknown>[] | undefined => {
    const value = fields[key];
    if (value === undefined || value === null) return undefined;
    if (typeof value !== 'string') {
      push(key, 'debe ser JSON de una lista de objetos.');
      return undefined;
    }
    try {
      const parsed: unknown = JSON.parse(value);
      if (!Array.isArray(parsed)) {
        push(key, 'debe ser una lista JSON.');
        return undefined;
      }
      if (parsed.some((entry) => !isPlainRecord(entry))) {
        push(key, 'cada elemento de la lista JSON debe ser un objeto.');
        return undefined;
      }
      return parsed.map((entry) => ({ ...(entry as Record<string, unknown>) }));
    } catch {
      push(key, 'JSON inválido.');
      return undefined;
    }
  };

  const name = reqString('name');
  const kind = reqString('kind');
  const recipeUnit = reqString('recipeUnit');
  const packagePriceCents = reqNumber('packagePriceCents');
  const unitsPerPackage = reqNumber('unitsPerPackage');
  const applyFactor = reqBool('applyFactor');
  const active = reqBool('active');
  const seasonPriceCents = optNumberOrNull('seasonPriceCents');
  const family = optStringOrNull('family');
  const seasonUntil117 = optStringOrNull('seasonUntil117');
  const costChecked117 = optStringOrNull('costChecked117');
  const icon = optStringOrNull('icon');
  const color = optStringOrNull('color');

  let synonyms: string[] = [];
  const synonymsValue = fields['synonyms'];
  if (synonymsValue !== undefined && synonymsValue !== null) {
    if (typeof synonymsValue !== 'string') {
      push('synonyms', 'debe ser JSON de una lista de textos.');
    } else {
      try {
        const parsed: unknown = JSON.parse(synonymsValue);
        if (!Array.isArray(parsed) || parsed.some((entry) => typeof entry !== 'string')) {
          push('synonyms', 'debe ser una lista JSON de textos.');
        } else {
          synonyms = [...parsed] as string[];
        }
      } catch {
        push('synonyms', 'JSON inválido.');
      }
    }
  }

  const presentations = readJsonObjectArray('presentations') as unknown as MaterialPresentation[] | undefined;
  const colors = readJsonObjectArray('colors') as unknown as MaterialColor[] | undefined;
  if (diagnostics.length > before) return null;

  const material: Material = {
    id: record.id,
    name,
    kind,
    synonyms,
    recipeUnit,
    packagePriceCents,
    unitsPerPackage,
    ...(seasonPriceCents === undefined ? {} : { seasonPriceCents }),
    ...(family === undefined ? {} : { family }),
    ...(seasonUntil117 === undefined ? {} : { seasonUntil117 }),
    ...(costChecked117 === undefined ? {} : { costChecked117 }),
    applyFactor,
    active,
    ...(icon === undefined ? {} : { icon }),
    ...(color === undefined ? {} : { color }),
    ...(presentations === undefined ? {} : { presentations }),
    ...(colors === undefined ? {} : { colors }),
  };
  return {
    material,
    presentations: presentations ?? [],
    colors: colors ?? [],
  };
}

function validateRecipeLines(
  parsed: unknown,
  field: string,
  recordId: string,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): RecipeLine[] | null {
  if (!Array.isArray(parsed)) {
    diagnostics.push({
      code: 'invalid_model_fields',
      message: `Modelo ${recordId}: ${field} debe ser una lista JSON.`,
      entity: 'model',
      recordId,
      field,
    });
    return null;
  }
  let ok = true;
  parsed.forEach((line, index) => {
    const lineField = `${field}[${index}]`;
    if (!isPlainRecord(line)) {
      diagnostics.push({
        code: 'invalid_model_fields',
        message: `Modelo ${recordId}: ${lineField} debe ser un objeto.`,
        entity: 'model',
        recordId,
        field: lineField,
      });
      ok = false;
      return;
    }
    if (typeof line['materialId'] !== 'string') {
      diagnostics.push({
        code: 'invalid_model_fields',
        message: `Modelo ${recordId}: ${lineField}.materialId debe ser texto.`,
        entity: 'model',
        recordId,
        field: `${lineField}.materialId`,
      });
      ok = false;
    }
    const alternatives = line['alternatives'];
    if (!Array.isArray(alternatives) || alternatives.some((entry) => typeof entry !== 'string')) {
      diagnostics.push({
        code: 'invalid_model_fields',
        message: `Modelo ${recordId}: ${lineField}.alternatives debe ser una lista de textos.`,
        entity: 'model',
        recordId,
        field: `${lineField}.alternatives`,
      });
      ok = false;
    }
  });
  return ok ? (parsed as unknown as RecipeLine[]) : null;
}

function readRecipeField(
  value: unknown,
  field: string,
  recordId: string,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): RecipeLine[] | null {
  if (value === undefined || value === null) {
    diagnostics.push({
      code: 'invalid_model_fields',
      message: `Modelo ${recordId}: falta ${field}.`,
      entity: 'model',
      recordId,
      field,
    });
    return null;
  }
  if (typeof value !== 'string') {
    diagnostics.push({
      code: 'invalid_model_fields',
      message: `Modelo ${recordId}: ${field} debe ser JSON de una lista.`,
      entity: 'model',
      recordId,
      field,
    });
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    diagnostics.push({
      code: 'invalid_model_fields',
      message: `Modelo ${recordId}: ${field} tiene JSON inválido.`,
      entity: 'model',
      recordId,
      field,
    });
    return null;
  }
  return validateRecipeLines(parsed, field, recordId, diagnostics);
}

function readVariantsField(
  value: unknown,
  field: string,
  recordId: string,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): Variant[] | null {
  if (value === undefined || value === null) return [];
  if (typeof value !== 'string') {
    diagnostics.push({
      code: 'invalid_model_fields',
      message: `Modelo ${recordId}: ${field} debe ser JSON de una lista.`,
      entity: 'model',
      recordId,
      field,
    });
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    diagnostics.push({
      code: 'invalid_model_fields',
      message: `Modelo ${recordId}: ${field} tiene JSON inválido.`,
      entity: 'model',
      recordId,
      field,
    });
    return null;
  }
  if (!Array.isArray(parsed)) {
    diagnostics.push({
      code: 'invalid_model_fields',
      message: `Modelo ${recordId}: ${field} debe ser una lista JSON.`,
      entity: 'model',
      recordId,
      field,
    });
    return null;
  }
  let ok = true;
  parsed.forEach((variant, index) => {
    const variantField = `${field}[${index}]`;
    if (!isPlainRecord(variant)) {
      diagnostics.push({
        code: 'invalid_model_fields',
        message: `Modelo ${recordId}: ${variantField} debe ser un objeto.`,
        entity: 'model',
        recordId,
        field: variantField,
      });
      ok = false;
      return;
    }
    if (variant['recipe117'] !== undefined) {
      if (validateRecipeLines(variant['recipe117'], `${variantField}.recipe117`, recordId, diagnostics) === null) {
        ok = false;
      }
    }
  });
  return ok ? (parsed as unknown as Variant[]) : null;
}

interface DecodedModel {
  record: FieldsRevisionRecord117;
  model: Model;
}

function decodeModel(
  record: FieldsRevisionRecord117,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): DecodedModel | null {
  const before = diagnostics.length;
  const fields = record.fields;
  const push = (field: string, message: string): void => {
    diagnostics.push({
      code: 'invalid_model_fields',
      message: `Modelo ${record.id}: ${message}`,
      entity: 'model',
      recordId: record.id,
      field,
    });
  };
  const name = fields['name'];
  if (typeof name !== 'string') push('name', 'debe ser texto.');
  const active = fields['active'];
  if (typeof active !== 'boolean') push('active', 'debe ser booleano.');
  const sizeNameValue = fields['sizeName'];
  let sizeName: string | null | undefined;
  if (sizeNameValue === undefined) sizeName = undefined;
  else if (sizeNameValue === null || typeof sizeNameValue === 'string') sizeName = sizeNameValue;
  else push('sizeName', 'debe ser texto o null.');
  const recipe = readRecipeField(fields['recipe'], 'recipe', record.id, diagnostics);
  const variants = readVariantsField(fields['variants'], 'variants', record.id, diagnostics);
  if (diagnostics.length > before) return null;
  const model: Model = {
    id: record.id,
    name: name as string,
    recipe: recipe ?? [],
    variants: variants ?? [],
    active: active as boolean,
    ...(sizeName === undefined ? {} : { sizeName }),
  };
  return { record, model };
}

interface DecodedSetting {
  record: FieldsRevisionRecord117;
  stock: Stock541;
}

function decodeSetting(
  record: FieldsRevisionRecord117,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): DecodedSetting | null {
  const stock = readStock541(record.fields['shelf117']);
  if (stock === null) {
    diagnostics.push({
      code: 'invalid_setting_fields',
      message: `Setting ${record.id}: shelf117 no es un Stock541 canónico válido dentro de 16 KB.`,
      entity: 'setting',
      recordId: record.id,
      field: 'shelf117',
    });
    return null;
  }
  return { record, stock };
}

function normalizeStockKeyInput(raw: unknown): { key: StockKey541; text: string } | null {
  if (typeof raw === 'string') {
    const parsed = parseStockKey541(raw);
    if (parsed === null) return null;
    const text = formatStockKey541(parsed.materialId, parsed.recipeUnit, parsed.presentationId);
    return text === null ? null : { key: parsed, text };
  }
  if (isPlainRecord(raw)) {
    const materialId = raw['materialId'];
    const recipeUnit = raw['recipeUnit'];
    const presentationId = raw['presentationId'];
    if (typeof materialId !== 'string' || typeof recipeUnit !== 'string') return null;
    if (presentationId !== undefined && presentationId !== null && typeof presentationId !== 'string') return null;
    const text = formatStockKey541(materialId, recipeUnit, presentationId ?? null);
    if (text === null) return null;
    const parsed = parseStockKey541(text);
    return parsed === null ? null : { key: parsed, text };
  }
  return null;
}

function readExistingAliases(
  rawInput: Record<string, unknown>,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): Map<string, string> | null {
  const before = diagnostics.length;
  const existing = new Map<string, string>();
  const addPair = (rawFrom: unknown, rawTo: unknown, field: string): void => {
    const from = normalizeStockKeyInput(rawFrom);
    const to = normalizeStockKeyInput(rawTo);
    if (from === null || to === null) {
      diagnostics.push({
        code: 'invalid_alias',
        message: 'Un alias debe enlazar dos claves de existencias válidas.',
        field,
      });
      return;
    }
    const previous = existing.get(from.text);
    if (previous !== undefined && previous !== to.text) {
      diagnostics.push({
        code: 'invalid_alias',
        message: `La clave ${from.text} tiene dos destinos previos distintos.`,
        field,
        key: from.text,
        fromKey: from.text,
        toKey: to.text,
      });
      return;
    }
    existing.set(from.text, to.text);
  };
  const addObject = (value: unknown, field: string): void => {
    if (value === undefined || value === null) return;
    if (!isPlainRecord(value)) {
      diagnostics.push({
        code: 'invalid_alias',
        message: `${field} debe ser un mapa plano clave -> clave.`,
        field,
      });
      return;
    }
    for (const [key, target] of Object.entries(value)) {
      if (typeof target !== 'string') {
        diagnostics.push({
          code: 'invalid_alias',
          message: `${field}.${key} debe ser una clave de existencias en texto.`,
          field: `${field}.${key}`,
        });
        continue;
      }
      addPair(key, target, `${field}.${key}`);
    }
  };
  const addEquivalences = (value: unknown, field: string): void => {
    if (value === undefined || value === null) return;
    if (!Array.isArray(value)) {
      diagnostics.push({
        code: 'invalid_alias',
        message: `${field} debe ser una lista de equivalencias from/to.`,
        field,
      });
      return;
    }
    value.forEach((entry, index) => {
      const itemField = `${field}[${index}]`;
      if (!isPlainRecord(entry) || !Object.hasOwn(entry, 'from') || !Object.hasOwn(entry, 'to')) {
        diagnostics.push({
          code: 'invalid_alias',
          message: `${itemField} debe declarar from y to.`,
          field: itemField,
        });
        return;
      }
      addPair(entry['from'], entry['to'], itemField);
    });
  };
  addObject(rawInput['existingAliases'], 'existingAliases');
  addObject(rawInput['previousAliases'], 'previousAliases');
  addEquivalences(rawInput['existingEquivalences'], 'existingEquivalences');
  addEquivalences(rawInput['previousEquivalences'], 'previousEquivalences');
  return diagnostics.length > before ? null : existing;
}

function projectAliases(
  existing: ReadonlyMap<string, string>,
  newEntries: readonly StockEquivalence117[],
  diagnostics: PlanMaterialMergeDiagnostic117[],
): StockAliasProjection117 | null {
  const adjacency = new Map<string, string>(existing);
  for (const entry of newEntries) adjacency.set(entry.fromKey, entry.toKey);
  const starts = new Set<string>(existing.keys());
  for (const entry of newEntries) starts.add(entry.fromKey);

  const aliases: Record<string, string> = {};
  const equivalences: StockEquivalence117[] = [];
  for (const start of starts) {
    let current = start;
    const seen = new Set<string>([current]);
    for (;;) {
      const next = adjacency.get(current);
      if (next === undefined) break;
      if (seen.has(next)) {
        diagnostics.push({
          code: 'invalid_alias',
          message: `Los alias de existencias forman un ciclo alrededor de ${start}.`,
          field: 'aliases',
          key: start,
          fromKey: start,
          toKey: next,
        });
        return null;
      }
      seen.add(next);
      current = next;
    }
    if (current === start) continue;
    const from = parseStockKey541(start);
    const to = parseStockKey541(current);
    if (from === null || to === null) {
      diagnostics.push({
        code: 'invalid_alias',
        message: `El alias ${start} -> ${current} no contiene claves de existencias válidas.`,
        field: 'aliases',
        key: start,
      });
      return null;
    }
    aliases[start] = current;
    equivalences.push({
      from: cloneStockKey(from),
      to: cloneStockKey(to),
      fromKey: start,
      toKey: current,
    });
  }
  return { aliases, equivalences };
}

function presentationUnit(materialUnit: string, presentation: { recipeUnit?: unknown }): string | null {
  if (presentation.recipeUnit === undefined) return materialUnit;
  return typeof presentation.recipeUnit === 'string' && presentation.recipeUnit.length > 0
    ? presentation.recipeUnit
    : null;
}

function actualMirrorsRootPurchase(material: Material, presentation: MaterialPresentation): boolean {
  if (presentation.base !== true) return false;
  if (presentation.packagePriceCents === null) return false;
  if (presentation.packagePriceCents !== material.packagePriceCents) return false;
  if (presentation.unitsPerPackage !== material.unitsPerPackage) return false;
  if ((presentation.recipeUnit ?? material.recipeUnit) !== material.recipeUnit) return false;
  if (presentation.active !== material.active) return false;
  if (presentation.colorId != null) return false;
  return true;
}

function validateUniqueCurrent(
  material: Material,
  role: 'source' | 'target',
  diagnostics: PlanMaterialMergeDiagnostic117[],
): boolean {
  const bases = (material.presentations ?? []).filter((presentation) => presentation.base === true);
  if (bases.length <= 1) return true;
  diagnostics.push({
    code: 'ambiguous_current_presentation',
    message: `Material ${role} ${material.id}: hay ${bases.length} presentaciones «Actual» (base:true); se requiere una única actual para resolver la base implícita.`,
    entity: 'material',
    recordId: material.id,
    materialId: material.id,
    field: 'presentations',
  });
  return false;
}

interface StockMapping117 {
  sourceEquivalences: StockEquivalenceInput117[];
  targetImplicitEquivalence?: StockEquivalenceInput117;
  sourceBasePresentationId: string;
  targetImplicitRedirectId?: string;
}

function buildStockMappings(
  plan: MaterialMergePlan,
  source: Material,
  target: Material,
  sourcePresentations: readonly MaterialPresentation[],
  targetPresentations: readonly MaterialPresentation[],
  diagnostics: PlanMaterialMergeDiagnostic117[],
): StockMapping117 | null {
  const destinationPresentations = plan.target.presentations ?? [];
  const destinationById = new Map(destinationPresentations.map((presentation) => [presentation.id, presentation]));
  const before = diagnostics.length;

  const explicitPresentationMap = new Map<string, string>();
  for (const mapping of plan.originMap) {
    if (mapping.from.materialId !== source.id || mapping.from.presentationId == null) continue;
    if (mapping.to.materialId !== target.id || mapping.to.presentationId == null) {
      diagnostics.push({
        code: 'missing_equivalence',
        message: `La presentación origen ${mapping.from.presentationId} de ${source.id} no tiene una presentación destino válida.`,
        materialId: source.id,
        presentationId: mapping.from.presentationId,
        field: 'originMap',
      });
      return null;
    }
    const previous = explicitPresentationMap.get(mapping.from.presentationId);
    if (previous !== undefined && previous !== mapping.to.presentationId) {
      diagnostics.push({
        code: 'missing_equivalence',
        message: `La presentación origen ${mapping.from.presentationId} de ${source.id} tiene dos destinos distintos.`,
        materialId: source.id,
        presentationId: mapping.from.presentationId,
        field: 'originMap',
      });
      return null;
    }
    explicitPresentationMap.set(mapping.from.presentationId, mapping.to.presentationId);
  }

  const sourceActualBases = sourcePresentations.filter((presentation) => presentation.base === true);
  const sourceActualBase = sourceActualBases.length === 1 ? sourceActualBases[0] : undefined;
  const sourceActualMirrorsRoot = sourceActualBase !== undefined
    && actualMirrorsRootPurchase(source, sourceActualBase);

  const baseMappings = plan.originMap.filter((mapping) =>
    mapping.from.materialId === source.id
    && mapping.from.presentationId == null
    && mapping.from.colorId == null);
  let baseToPresentationId: string | null | undefined;
  if (baseMappings.length === 1) {
    baseToPresentationId = baseMappings[0]?.to.presentationId;
    if (baseToPresentationId == null || baseMappings[0]?.to.materialId !== target.id) {
      diagnostics.push({
        code: 'missing_equivalence',
        message: `La compra base implícita de ${source.id} no se puede resolver a una presentación de ${target.id}.`,
        materialId: source.id,
        field: 'originMap',
      });
      return null;
    }
  } else if (
    baseMappings.length === 0
    && sourceActualMirrorsRoot
    && sourceActualBase !== undefined
    && explicitPresentationMap.has(sourceActualBase.id)
  ) {
    // La «Actual» explícita del origen materializa la compra base implícita: el plan puede
    // traer solo el mapeo de la presentación y aquí se enlaza también la clave legada null.
    baseToPresentationId = explicitPresentationMap.get(sourceActualBase.id);
  } else {
    diagnostics.push({
      code: 'missing_equivalence',
      message: `El plan de unión no contiene una única equivalencia para la compra base implícita de ${source.id}.`,
      materialId: source.id,
      field: 'originMap',
    });
    return null;
  }
  if (baseToPresentationId == null) {
    diagnostics.push({
      code: 'missing_equivalence',
      message: `La compra base implícita de ${source.id} no se puede resolver a una presentación de ${target.id}.`,
      materialId: source.id,
      field: 'originMap',
    });
    return null;
  }
  if (sourceActualMirrorsRoot && sourceActualBase !== undefined) {
    const explicitDestination = explicitPresentationMap.get(sourceActualBase.id);
    if (explicitDestination !== undefined && explicitDestination !== baseToPresentationId) {
      diagnostics.push({
        code: 'missing_equivalence',
        message: `La presentación «Actual» ${sourceActualBase.id} de ${source.id} y su compra base implícita tienen destinos distintos.`,
        materialId: source.id,
        presentationId: sourceActualBase.id,
        field: 'originMap',
      });
      return null;
    }
    if (explicitDestination === undefined) {
      // La «Actual» explícita del origen es la misma compra que la clave legada null; si el
      // plan solo trae el mapeo implícito, se conserva también su equivalencia explícita para
      // que cualquier colisión de saldos entre ambas se siga diagnosticando.
      explicitPresentationMap.set(sourceActualBase.id, baseToPresentationId);
    }
  }
  const destinationBase = destinationById.get(baseToPresentationId);
  if (destinationBase === undefined) {
    diagnostics.push({
      code: 'missing_presentation',
      message: `La presentación destino ${baseToPresentationId} de la compra base de ${source.id} no existe en el catálogo resultante.`,
      materialId: target.id,
      presentationId: baseToPresentationId,
      field: 'presentations',
    });
    return null;
  }
  const sourceBaseUnit = source.recipeUnit;
  const destinationBaseUnit = presentationUnit(target.recipeUnit, destinationBase);
  if (destinationBaseUnit === null || destinationBaseUnit !== sourceBaseUnit) {
    diagnostics.push({
      code: 'unit_mismatch',
      message: `La compra base de ${source.id} usa ${sourceBaseUnit}, pero su presentación destino ${baseToPresentationId} usaría ${destinationBaseUnit ?? 'una unidad inválida'}. No se inventa ni convierte la unidad.`,
      materialId: target.id,
      presentationId: baseToPresentationId,
      field: 'recipeUnit',
    });
    return null;
  }

  for (const presentation of sourcePresentations) {
    if (!explicitPresentationMap.has(presentation.id)) {
      diagnostics.push({
        code: 'missing_equivalence',
        message: `La presentación origen ${presentation.id} de ${source.id} no tiene equivalencia en el plan de unión.`,
        materialId: source.id,
        presentationId: presentation.id,
        field: 'originMap',
      });
      return null;
    }
  }

  const sourceBaseKey = formatStockKey541(source.id, sourceBaseUnit, null);
  const destinationBaseKey = formatStockKey541(target.id, sourceBaseUnit, baseToPresentationId);
  if (sourceBaseKey === null || destinationBaseKey === null) {
    diagnostics.push({
      code: 'invalid_key',
      message: `No se pudo formar la clave de existencias de la compra base ${source.id}.`,
      materialId: source.id,
      field: 'recipeUnit',
    });
    return null;
  }
  const sourceEquivalences: StockEquivalenceInput117[] = [{
    from: { materialId: source.id, recipeUnit: sourceBaseUnit, presentationId: null },
    to: { materialId: target.id, recipeUnit: sourceBaseUnit, presentationId: baseToPresentationId },
  }];

  for (const presentation of sourcePresentations) {
    const mappedPresentationId = explicitPresentationMap.get(presentation.id);
    if (mappedPresentationId === undefined) continue;
    const destination = destinationById.get(mappedPresentationId);
    if (destination === undefined) {
      diagnostics.push({
        code: 'missing_presentation',
        message: `La presentación destino ${mappedPresentationId} para ${presentation.id} de ${source.id} no existe en el catálogo resultante.`,
        materialId: target.id,
        presentationId: mappedPresentationId,
        field: 'presentations',
      });
      return null;
    }
    const sourceUnit = presentationUnit(source.recipeUnit, presentation);
    if (sourceUnit === null) {
      diagnostics.push({
        code: 'invalid_effective_unit',
        message: `La presentación origen ${presentation.id} de ${source.id} tiene una unidad propia inválida.`,
        materialId: source.id,
        presentationId: presentation.id,
        field: 'recipeUnit',
      });
      return null;
    }
    const destinationUnit = presentationUnit(target.recipeUnit, destination);
    if (destinationUnit === null || destinationUnit !== sourceUnit) {
      diagnostics.push({
        code: 'unit_mismatch',
        message: `La presentación origen ${presentation.id} de ${source.id} usa ${sourceUnit}, pero su destino ${mappedPresentationId} usaría ${destinationUnit ?? 'una unidad inválida'}. No se inventa ni convierte la unidad.`,
        materialId: source.id,
        presentationId: presentation.id,
        field: 'recipeUnit',
      });
      return null;
    }
    const fromKey = formatStockKey541(source.id, sourceUnit, presentation.id);
    const toKey = formatStockKey541(target.id, sourceUnit, mappedPresentationId);
    if (fromKey === null || toKey === null) {
      diagnostics.push({
        code: 'invalid_key',
        message: `No se pudo formar la clave de existencias de la presentación ${presentation.id} de ${source.id}.`,
        materialId: source.id,
        presentationId: presentation.id,
        field: 'presentations',
      });
      return null;
    }
    sourceEquivalences.push({
      from: { materialId: source.id, recipeUnit: sourceUnit, presentationId: presentation.id },
      to: { materialId: target.id, recipeUnit: sourceUnit, presentationId: mappedPresentationId },
    });
  }

  const originalTargetBases = targetPresentations.filter((presentation) => presentation.base === true);
  if (originalTargetBases.length > 1) {
    diagnostics.push({
      code: 'ambiguous_current_presentation',
      message: `Material destino ${target.id}: hay ${originalTargetBases.length} presentaciones «Actual» (base:true).`,
      materialId: target.id,
      field: 'presentations',
    });
    return null;
  }
  let targetImplicitRedirectId: string | undefined;
  if (originalTargetBases.length === 0) {
    const createdBases = destinationPresentations.filter((presentation) => presentation.base === true);
    if (createdBases.length !== 1 || createdBases[0] === undefined) {
      diagnostics.push({
        code: 'missing_presentation',
        message: `El plan de unión no dejó una única presentación «Actual» creada para la base implícita de ${target.id}.`,
        materialId: target.id,
        field: 'presentations',
      });
      return null;
    }
    targetImplicitRedirectId = createdBases[0].id;
  } else if (originalTargetBases[0] !== undefined && actualMirrorsRootPurchase(target, originalTargetBases[0])) {
    targetImplicitRedirectId = originalTargetBases[0].id;
  }

  let targetImplicitEquivalence: StockEquivalenceInput117 | undefined;
  if (targetImplicitRedirectId !== undefined) {
    const destinationActual = destinationById.get(targetImplicitRedirectId);
    if (destinationActual === undefined) {
      diagnostics.push({
        code: 'missing_presentation',
        message: `La presentación «Actual» ${targetImplicitRedirectId} de ${target.id} no existe en el catálogo resultante.`,
        materialId: target.id,
        presentationId: targetImplicitRedirectId,
        field: 'presentations',
      });
      return null;
    }
    const actualUnit = presentationUnit(target.recipeUnit, destinationActual);
    if (actualUnit === null || actualUnit !== target.recipeUnit) {
      diagnostics.push({
        code: 'unit_mismatch',
        message: `La base implícita de ${target.id} usa ${target.recipeUnit}, pero la «Actual» ${targetImplicitRedirectId} usaría ${actualUnit ?? 'una unidad inválida'}.`,
        materialId: target.id,
        presentationId: targetImplicitRedirectId,
        field: 'recipeUnit',
      });
      return null;
    }
    const fromKey = formatStockKey541(target.id, target.recipeUnit, null);
    const toKey = formatStockKey541(target.id, target.recipeUnit, targetImplicitRedirectId);
    if (fromKey === null || toKey === null) {
      diagnostics.push({
        code: 'invalid_key',
        message: `No se pudo formar la clave de existencias de la base implícita de ${target.id}.`,
        materialId: target.id,
        field: 'recipeUnit',
      });
      return null;
    }
    targetImplicitEquivalence = {
      from: { materialId: target.id, recipeUnit: target.recipeUnit, presentationId: null },
      to: { materialId: target.id, recipeUnit: target.recipeUnit, presentationId: targetImplicitRedirectId },
    };
  }

  if (diagnostics.length > before) return null;
  return {
    sourceEquivalences,
    ...(targetImplicitEquivalence === undefined ? {} : { targetImplicitEquivalence }),
    sourceBasePresentationId: baseToPresentationId,
    ...(targetImplicitRedirectId === undefined ? {} : { targetImplicitRedirectId }),
  };
}

function equivalenceText(raw: StockEquivalenceInput117['from'] | StockEquivalenceInput117['to']): string | null {
  if (typeof raw === 'string') return raw;
  return formatStockKey541(raw.materialId, raw.recipeUnit, raw.presentationId ?? null);
}

function computeAlreadyMigrated(
  counts: readonly [number, string, number][],
  keyMap: readonly StockEquivalence117[],
): boolean {
  let hasSource = false;
  let hasMoved = false;
  for (const entry of keyMap) {
    const sourcePresent = counts.some((count) => count[1] === entry.fromKey);
    const targetPresent = counts.some((count) => count[1] === entry.toKey);
    if (sourcePresent) hasSource = true;
    if (!sourcePresent && targetPresent) hasMoved = true;
  }
  return hasMoved && !hasSource;
}

function runStockMigration(
  stock: Stock541,
  materials: readonly StockCatalogMaterial117[],
  sourceEquivalences: readonly StockEquivalenceInput117[],
  targetImplicitEquivalence: StockEquivalenceInput117 | undefined,
  targetId: string,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): StockMigrationPlan117 | null {
  const mixed: StockEquivalenceInput117[] = targetImplicitEquivalence === undefined
    ? [...sourceEquivalences]
    : [...sourceEquivalences, targetImplicitEquivalence];
  const combined = planStockMigration117({ stock, equivalences: mixed, materials });
  if (combined.ok) return combined.plan;

  const coveredKeys = new Set<string>();
  for (const entry of mixed) {
    const from = equivalenceText(entry.from);
    const to = equivalenceText(entry.to);
    if (from !== null) coveredKeys.add(from);
    if (to !== null) coveredKeys.add(to);
  }
  // planStockMigration117 trata todo material que aparece como `from` como material origen
  // completamente migrado. Al incluir la base implícita del propio destino, sus demás
  // presentaciones (que no se tocan) pueden disparar un missing_equivalence falso. En ese
  // caso se valida en dos tramos las mismas equivalencias, sin perder ninguna comprobación.
  const onlyFalseTargetMissing = targetImplicitEquivalence !== undefined
    && combined.diagnostics.length > 0
    && combined.diagnostics.every((diagnostic) =>
      diagnostic.code === 'missing_equivalence'
      && diagnostic.materialId === targetId
      && typeof diagnostic.key === 'string'
      && !coveredKeys.has(diagnostic.key));
  if (!onlyFalseTargetMissing) {
    for (const diagnostic of combined.diagnostics) diagnostics.push({ ...diagnostic });
    return null;
  }

  const sourceResult = planStockMigration117({ stock, equivalences: sourceEquivalences, materials });
  if (!sourceResult.ok) {
    for (const diagnostic of sourceResult.diagnostics) diagnostics.push({ ...diagnostic });
    return null;
  }
  const sourcePlan = sourceResult.plan;
  if (targetImplicitEquivalence === undefined) return sourcePlan;

  const targetFromText = equivalenceText(targetImplicitEquivalence.from);
  const targetToText = equivalenceText(targetImplicitEquivalence.to);
  if (targetFromText === null || targetToText === null) {
    diagnostics.push({
      code: 'invalid_key',
      message: 'La equivalencia de la base implícita del destino no tiene claves válidas.',
      materialId: targetId,
      field: 'equivalences',
    });
    return null;
  }
  const filteredStock: Stock541 = {
    v: 1,
    modes: sourcePlan.after.modes.map(([timestamp, mode]): [number, typeof mode] => [timestamp, mode]),
    counts: sourcePlan.after.counts
      .filter(([, key]) => key === targetFromText || key === targetToText)
      .map(([timestamp, key, total]): [number, string, number] => [timestamp, key, total]),
    bought: [...sourcePlan.after.bought],
  };
  const targetResult = planStockMigration117({
    stock: filteredStock,
    equivalences: [targetImplicitEquivalence],
    materials,
  });
  if (!targetResult.ok) {
    for (const diagnostic of targetResult.diagnostics) diagnostics.push({ ...diagnostic });
    return null;
  }
  const targetPlan = targetResult.plan;
  const extraMap = new Map(targetPlan.keyMap.map((entry) => [entry.fromKey, entry.toKey]));
  const finalCandidate: Stock541 = {
    v: 1,
    modes: sourcePlan.after.modes.map(([timestamp, mode]): [number, typeof mode] => [timestamp, mode]),
    counts: sourcePlan.after.counts.map(([timestamp, key, total]): [number, string, number] => [
      timestamp,
      extraMap.get(key) ?? key,
      total,
    ]),
    bought: [...sourcePlan.after.bought],
  };
  let finalEncoded: string;
  try {
    finalEncoded = encodeStock541(finalCandidate);
  } catch {
    diagnostics.push({
      code: 'stock_limit_exceeded',
      message: 'El estado resultante supera los 16 KB reales de encodeStock541.',
      field: 'after',
    });
    return null;
  }
  const finalAfter = readStock541(finalEncoded);
  if (finalAfter === null) {
    diagnostics.push({
      code: 'stock_limit_exceeded',
      message: 'El estado resultante no se pudo releer como Stock541 canónico.',
      field: 'after',
    });
    return null;
  }
  const keyMap: StockEquivalence117[] = [
    ...sourcePlan.keyMap.map(cloneStockEquivalence),
    ...targetPlan.keyMap.map(cloneStockEquivalence),
  ];
  const keyLookup: Record<string, string> = {};
  for (const entry of keyMap) keyLookup[entry.fromKey] = entry.toKey;
  const mappedFromTo = new Map<string, string>();
  for (const entry of keyMap) mappedFromTo.set(entry.fromKey, entry.toKey);
  const movedCounts: StockMovedCount117[] = [];
  stock.counts.forEach(([timestamp, key, total], index) => {
    const toKey = mappedFromTo.get(key);
    if (toKey !== undefined && toKey !== key) {
      movedCounts.push({ index, timestamp, total, fromKey: key, toKey });
    }
  });
  return {
    operation: 'migrate-presentation-stock-117',
    before: cloneStock(sourcePlan.before),
    after: finalAfter,
    beforeEncoded: sourcePlan.beforeEncoded,
    afterEncoded: finalEncoded,
    keyMap,
    keyLookup,
    movedCounts,
    changed: movedCounts.length > 0,
    alreadyMigrated: computeAlreadyMigrated(stock.counts, keyMap),
  };
}

function gcd117(a: bigint, b: bigint): bigint {
  let left = a < 0n ? -a : a;
  let right = b < 0n ? -b : b;
  while (right !== 0n) {
    const rest = left % right;
    left = right;
    right = rest;
  }
  return left === 0n ? 1n : left;
}

function exactUnitCost(
  packagePriceCents: number | null,
  unitsPerPackage: number,
  unit: string,
): UnitCostPreview117 {
  if (
    packagePriceCents === null
    || !Number.isSafeInteger(packagePriceCents)
    || packagePriceCents < 0
    || !Number.isSafeInteger(unitsPerPackage)
    || unitsPerPackage < 1
  ) {
    return {
      packagePriceCents: null,
      unitsPerPackage,
      unit,
      unitCostCents: null,
      unitCostExact: null,
    };
  }
  const numerator = BigInt(packagePriceCents);
  const denominator = BigInt(unitsPerPackage);
  const divisor = gcd117(numerator, denominator);
  const reducedNumerator = numerator / divisor;
  const reducedDenominator = denominator / divisor;
  const rounded = (2n * numerator + denominator) / (2n * denominator);
  return {
    packagePriceCents,
    unitsPerPackage,
    unit,
    unitCostCents: Number(rounded),
    unitCostExact: `${reducedNumerator.toString()}/${reducedDenominator.toString()}`,
  };
}

function previewPresentation(
  presentation: MaterialPresentation,
  materialUnit: string,
): PresentationPreview117 {
  const unit = presentationUnit(materialUnit, presentation) ?? materialUnit;
  const packagePriceCents = typeof presentation.packagePriceCents === 'number'
    ? presentation.packagePriceCents
    : null;
  const seasonPriceCents = typeof presentation.seasonPriceCents === 'number'
    ? presentation.seasonPriceCents
    : null;
  return {
    id: presentation.id,
    label: presentation.label,
    unitsPerPackage: presentation.unitsPerPackage,
    recipeUnit: unit,
    packagePriceCents: presentation.packagePriceCents,
    seasonPriceCents,
    active: presentation.active,
    ...(presentation.base === true ? { base: true as const } : {}),
    ...(presentation.colorId === undefined ? {} : { colorId: presentation.colorId }),
    ...(presentation.size === undefined ? {} : { size: presentation.size }),
    ...(presentation.binnedAt117 === undefined ? {} : { binnedAt117: presentation.binnedAt117 }),
    ...(presentation.previousActive117 === undefined
      ? {}
      : { previousActive117: presentation.previousActive117 }),
    unitCost: exactUnitCost(packagePriceCents, presentation.unitsPerPackage, unit),
  };
}

function previewMaterial(
  material: Material,
  revision: number,
  presentations: readonly MaterialPresentation[],
): MaterialPreview117 {
  return {
    id: material.id,
    revision,
    name: material.name,
    kind: material.kind,
    active: material.active,
    applyFactor: material.applyFactor,
    recipeUnit: material.recipeUnit,
    packagePriceCents: material.packagePriceCents,
    unitsPerPackage: material.unitsPerPackage,
    seasonPriceCents: material.seasonPriceCents ?? null,
    seasonUntil117: material.seasonUntil117 ?? null,
    costChecked117: material.costChecked117 ?? null,
    presentations: presentations.map((presentation) => previewPresentation(presentation, material.recipeUnit)),
  };
}

function cloneRecipeLine117(line: RecipeLine): RecipeLine {
  return { ...line, alternatives: [...line.alternatives] };
}

function cloneOriginMap117(mapping: MergeOriginMapping): MergeOriginMapping {
  return { from: { ...mapping.from }, to: { ...mapping.to } };
}

function cloneRewrittenLine117(line: RewrittenRecipeLine): RewrittenRecipeLine {
  return {
    ...line,
    before: cloneRecipeLine117(line.before),
    after: cloneRecipeLine117(line.after),
  };
}

function appendChange(
  changes: PlannedRecordChange117[],
  entity: PlannedRecordChange117['entity'],
  id: string,
  baseRevision: number,
  beforeFields: Fields,
  patch: Fields,
  diagnostics: PlanMaterialMergeDiagnostic117[],
): void {
  const keys = Object.keys(patch).filter((key) => patch[key] !== beforeFields[key]);
  if (keys.length === 0) return;
  const effectivePatch: Fields = {};
  for (const key of keys) effectivePatch[key] = patch[key] ?? null;
  const fields: Fields = { ...beforeFields, ...effectivePatch };
  validateFieldsShape(fields, `${entity}.${id}.fields`, diagnostics);
  const bytes = new TextEncoder().encode(JSON.stringify(fields)).length;
  if (bytes > RECORD_MAX_BYTES) {
    diagnostics.push({
      code: 'record_too_large',
      message: `${entity} ${id} resultante ocupa ${bytes} bytes y supera el máximo de ${RECORD_MAX_BYTES} bytes del registro.`,
      entity,
      recordId: id,
      field: 'fields',
    });
    return;
  }
  changes.push({
    entity,
    id,
    baseRevision,
    fields,
    patch: effectivePatch,
  });
}

/**
 * Compone el plan real y puro para unir `source` en `target`, migrar existencias y devolver
 * los cambios completos de Fields/baseRevision para el almacén atómico. Cualquier ausencia,
 * colisión, ambigüedad o error de validación devuelve `{ ok: false }` sin cambios.
 */
export function planMaterialMerge117(input: PlanMaterialMergeInput117): PlanMaterialMergeResult117 {
  const diagnostics: PlanMaterialMergeDiagnostic117[] = [];
  const fail = (): PlanMaterialMergeResult117 => ({ ok: false, diagnostics });
  try {
    if (!isPlainRecord(input)) {
      diagnostics.push({
        code: 'invalid_input',
        message: 'La entrada del plan debe ser un objeto.',
        field: 'input',
      });
      return fail();
    }
    const rawInput = input as unknown as Record<string, unknown>;
    const binnedAtRaw = rawInput['binnedAt117'];
    if (!isRealInstant(binnedAtRaw)) {
      diagnostics.push({
        code: 'invalid_binned_at',
        message: 'binnedAt117 debe ser un instante ISO real en UTC.',
        field: 'binnedAt117',
      });
    }
    const sourceRecord = validateRecordInput(rawInput['source'], 'source', diagnostics);
    const targetRecord = validateRecordInput(rawInput['target'], 'target', diagnostics);
    const settingRecord = validateRecordInput(rawInput['setting'], 'setting', diagnostics);

    const modelRecords: FieldsRevisionRecord117[] = [];
    const rawModels = rawInput['models'];
    if (!Array.isArray(rawModels)) {
      diagnostics.push({
        code: 'invalid_input',
        message: 'models debe ser una lista de registros.',
        field: 'models',
      });
    } else {
      const seenModelIds = new Set<string>();
      rawModels.forEach((entry, index) => {
        // Un modelo en tombstone no es restaurable: no se incluye ni se reescribe.
        if (isPlainRecord(entry) && entry['deleted'] === true) return;
        const record = validateRecordInput(entry, `models[${index}]`, diagnostics);
        if (record === null) return;
        if (seenModelIds.has(record.id)) {
          diagnostics.push({
            code: 'duplicate_model',
            message: `La lista de modelos repite el id ${record.id}.`,
            entity: 'model',
            recordId: record.id,
            modelId: record.id,
            field: 'models',
          });
          return;
        }
        seenModelIds.add(record.id);
        modelRecords.push(record);
      });
    }
    if (
      diagnostics.length > 0
      || sourceRecord === null
      || targetRecord === null
      || settingRecord === null
    ) {
      return fail();
    }

    const sourceDecoded = decodeMaterial(sourceRecord, 'source', diagnostics);
    const targetDecoded = decodeMaterial(targetRecord, 'target', diagnostics);
    const settingDecoded = decodeSetting(settingRecord, diagnostics);
    const modelsDecoded: DecodedModel[] = [];
    for (const record of modelRecords) {
      const decoded = decodeModel(record, diagnostics);
      if (decoded !== null) modelsDecoded.push(decoded);
    }
    const existingAliases = readExistingAliases(rawInput, diagnostics);
    if (
      diagnostics.length > 0
      || sourceDecoded === null
      || targetDecoded === null
      || settingDecoded === null
      || existingAliases === null
    ) {
      return fail();
    }

    validateUniqueCurrent(sourceDecoded.material, 'source', diagnostics);
    validateUniqueCurrent(targetDecoded.material, 'target', diagnostics);
    if (diagnostics.length > 0) return fail();

    const mergeResult = planMaterialMerge({
      source: sourceDecoded.material,
      target: targetDecoded.material,
      models: modelsDecoded.map((entry) => entry.model),
    });
    if (!mergeResult.ok) {
      for (const diagnostic of mergeResult.diagnostics) diagnostics.push({ ...diagnostic });
      return fail();
    }
    const mergePlan = mergeResult.plan;

    const mapping = buildStockMappings(
      mergePlan,
      sourceDecoded.material,
      targetDecoded.material,
      sourceDecoded.presentations,
      targetDecoded.presentations,
      diagnostics,
    );
    if (mapping === null) return fail();

    const catalogMaterials: StockCatalogMaterial117[] = [
      {
        id: sourceDecoded.material.id,
        recipeUnit: sourceDecoded.material.recipeUnit,
        presentations: sourceDecoded.presentations.map((presentation) => ({
          id: presentation.id,
          ...(presentation.recipeUnit === undefined ? {} : { recipeUnit: presentation.recipeUnit }),
        })),
      },
      {
        id: mergePlan.target.id,
        recipeUnit: mergePlan.target.recipeUnit,
        presentations: (mergePlan.target.presentations ?? []).map((presentation) => ({
          id: presentation.id,
          ...(presentation.recipeUnit === undefined ? {} : { recipeUnit: presentation.recipeUnit }),
        })),
      },
    ];
    const stockPlan = runStockMigration(
      settingDecoded.stock,
      catalogMaterials,
      mapping.sourceEquivalences,
      mapping.targetImplicitEquivalence,
      targetDecoded.material.id,
      diagnostics,
    );
    if (stockPlan === null) return fail();

    const aliasProjection = projectAliases(existingAliases, stockPlan.keyMap, diagnostics);
    if (aliasProjection === null) return fail();

    const binnedAt = binnedAtRaw as string;
    const changes: PlannedRecordChange117[] = [];

    const targetPatch: Fields = {};
    if (mergePlan.target.colors !== undefined) {
      if (JSON.stringify(mergePlan.target.colors) !== JSON.stringify(targetDecoded.colors)) {
        targetPatch.colors = JSON.stringify(mergePlan.target.colors);
      }
    }
    const resultingTargetPresentations = mergePlan.target.presentations ?? [];
    if (JSON.stringify(resultingTargetPresentations) !== JSON.stringify(targetDecoded.presentations)) {
      targetPatch.presentations = JSON.stringify(resultingTargetPresentations);
    }
    appendChange(
      changes,
      'material',
      targetRecord.id,
      targetRecord.revision,
      targetRecord.fields,
      targetPatch,
      diagnostics,
    );

    for (let index = 0; index < modelsDecoded.length; index += 1) {
      const decoded = modelsDecoded[index];
      const resultingModel = mergePlan.models[index];
      if (decoded === undefined || resultingModel === undefined) {
        diagnostics.push({
          code: 'internal_error',
          message: 'El plan de unión no conservó la correspondencia de modelos.',
          field: 'models',
        });
        continue;
      }
      const modelPatch: Fields = {};
      if (JSON.stringify(resultingModel.recipe) !== JSON.stringify(decoded.model.recipe)) {
        modelPatch.recipe = JSON.stringify(resultingModel.recipe);
      }
      if (JSON.stringify(resultingModel.variants) !== JSON.stringify(decoded.model.variants)) {
        modelPatch.variants = JSON.stringify(resultingModel.variants);
      }
      appendChange(
        changes,
        'model',
        decoded.record.id,
        decoded.record.revision,
        decoded.record.fields,
        modelPatch,
        diagnostics,
      );
    }

    if (stockPlan.changed && settingRecord.fields['shelf117'] !== stockPlan.afterEncoded) {
      appendChange(
        changes,
        'setting',
        settingRecord.id,
        settingRecord.revision,
        settingRecord.fields,
        { shelf117: stockPlan.afterEncoded },
        diagnostics,
      );
    }

    // #609/#613: el origen se archiva con active=false y binnedAt117, y queda vinculado al
    // destino con mergedInto117 en el mismo plan atómico que stock, alias y recetas. Sync/UI:
    // mientras mergedInto117 exista no se recupera en genérico ni se edita el origen; se deshace
    // desde el recibo, cuyo rollback restaura el snapshot original sin marcador.
    const sourcePatch: Fields = {};
    if (sourceRecord.fields['active'] !== false) sourcePatch.active = false;
    if (sourceRecord.fields['binnedAt117'] !== binnedAt) sourcePatch.binnedAt117 = binnedAt;
    if (sourceRecord.fields['mergedInto117'] !== targetRecord.id) {
      sourcePatch.mergedInto117 = targetRecord.id;
    }
    appendChange(
      changes,
      'material',
      sourceRecord.id,
      sourceRecord.revision,
      sourceRecord.fields,
      sourcePatch,
      diagnostics,
    );

    if (diagnostics.length > 0) return fail();

    const linesByModel = new Map<string, { count: number; variantIds: Set<string> }>();
    for (const line of mergePlan.rewrittenLines) {
      let entry = linesByModel.get(line.modelId);
      if (entry === undefined) {
        entry = { count: 0, variantIds: new Set<string>() };
        linesByModel.set(line.modelId, entry);
      }
      entry.count += 1;
      if (line.variantId !== undefined) entry.variantIds.add(line.variantId);
    }
    const touchedModels: TouchedModelPreview117[] = [];
    for (const decoded of modelsDecoded) {
      const touched = linesByModel.get(decoded.model.id);
      if (touched === undefined || touched.count === 0) continue;
      touchedModels.push({
        id: decoded.model.id,
        name: decoded.model.name,
        active: decoded.model.active,
        archived: decoded.model.active === false || typeof decoded.record.fields['binnedAt117'] === 'string',
        rewrittenLines: touched.count,
        variantIds: [...touched.variantIds],
      });
    }

    const stockPreview: MaterialMergeStockPreview117 = {
      before: cloneStock(stockPlan.before),
      after: cloneStock(stockPlan.after),
      beforeEncoded: stockPlan.beforeEncoded,
      afterEncoded: stockPlan.afterEncoded,
      movedCounts: stockPlan.movedCounts.map((move) => ({ ...move })),
      keyMap: stockPlan.keyMap.map(cloneStockEquivalence),
      aliases: { ...aliasProjection.aliases },
      equivalences: aliasProjection.equivalences.map(cloneStockEquivalence),
      changed: stockPlan.changed,
      alreadyMigrated: stockPlan.alreadyMigrated,
    };

    const preview: MaterialMergePreview117 = {
      source: {
        ...previewMaterial(sourceDecoded.material, sourceRecord.revision, sourceDecoded.presentations),
        resulting: { active: false, binnedAt117: binnedAt, mergedInto117: targetRecord.id },
      },
      target: previewMaterial(mergePlan.target, targetRecord.revision, resultingTargetPresentations),
      originMap: mergePlan.originMap.map(cloneOriginMap117),
      rewrittenLines: mergePlan.rewrittenLines.map(cloneRewrittenLine117),
      touchedModels,
      touchedModelNames: touchedModels.map((model) => model.name),
      balances: stockPreview,
      snapshots: {
        quotes: 'unchanged',
        orders: 'unchanged',
        prices: 'unchanged',
        notes: [
          'Los snapshots históricos de cotizaciones y pedidos no se reescriben.',
          'Los precios del catálogo y los renglones congelados se conservan; la unión solo reescribe referencias de presentación.',
        ],
      },
    };

    return {
      ok: true,
      plan: {
        operation: 'merge-material-presentations-117',
        changed: changes.length > 0,
        changes,
        merge: mergePlan,
        stock: stockPlan,
        aliases: { ...aliasProjection.aliases },
        equivalences: aliasProjection.equivalences.map(cloneStockEquivalence),
        preview,
      },
    };
  } catch (error) {
    diagnostics.push({
      code: 'internal_error',
      message: `No se pudo componer el plan: ${error instanceof Error ? error.message : 'error desconocido'}.`,
      field: 'input',
    });
    return fail();
  }
}

export default planMaterialMerge117;
