import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { Fields } from '../../../shared/src/protocol/types';
import { materialFields, readCatalog, type CatalogDeps, type MaterialRecord } from './repository';
import { reviewSheet117, type SheetRow117 } from './sheet117';
import { unitCostCents } from '../../../shared/src/domain/material-presentations';

declare const undoBrand117: unique symbol;
export type UndoSheet117 = { readonly [undoBrand117]: true };

export type SheetPort117 = {
  load: () => Promise<SheetRow117[] | null>;
  save: (rows: SheetRow117[] | null, onlyEmpty?: boolean) => Promise<void>;
  apply: (rows: SheetRow117[], items: readonly MaterialRecord[]) => Promise<UndoSheet117>;
  undo: (receipt: UndoSheet117) => Promise<void>;
};

const MAX_TEXT117 = 500;
const ROW_KEYS117 = ['name', 'unit', 'base', 'kind', 'skip'] as const;
type Plan117 = { id: string; create: boolean; fields: Fields };
type Before117 = { packagePriceCents: number; costChecked117: string | null };
type Change117 = { id: string; created: boolean; before: Before117 | null; expected: Fields; active: boolean };
type UndoData117 = { key: string; rows: SheetRow117[]; changes: Change117[] };

function isRow117(value: unknown): value is SheetRow117 {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length !== ROW_KEYS117.length) return false;
  for (const key of keys) if (!(ROW_KEYS117 as readonly string[]).includes(key)) return false;
  for (const key of ['name', 'unit', 'base', 'kind'] as const) {
    const text = obj[key];
    if (typeof text !== 'string' || text.length > MAX_TEXT117) return false;
  }
  return typeof obj.skip === 'boolean';
}

function isRows117(value: unknown): value is SheetRow117[] {
  return Array.isArray(value) && value.length >= 1 && value.length <= 250 && value.every(isRow117);
}

function cloneRows117(rows: readonly SheetRow117[]): SheetRow117[] {
  return rows.map((row) => ({ name: row.name, unit: row.unit, base: row.base, kind: row.kind, skip: row.skip }));
}

function cloneFields117(fields: Fields): Fields {
  return { ...fields };
}

function canonical117(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (Array.isArray(value)) return `[${value.map((entry) => canonical117(entry)).join(',')}]`;
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return `{${Object.keys(obj).sort().map((key) => `${JSON.stringify(key)}:${canonical117(obj[key])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? String(value);
}

function assertValid117(fields: Fields): void {
  const verdict = validateRecord('material', fields);
  if (verdict !== null) {
    throw new Error('El material resultante no es válido.');
  }
}

function context117(deps: CatalogDeps, current: () => boolean, workshop: string): string {
  if (typeof workshop !== 'string' || workshop.trim() === '') throw new Error('El taller es obligatorio.');
  if (typeof deps.author !== 'string' || deps.author.trim() === '') throw new Error('El autor es obligatorio.');
  if (!current()) throw new Error('La operación ya no está vigente.');
  return `sheet117:${JSON.stringify([workshop, deps.author])}`;
}


function decodeRows117(raw: string): SheetRow117[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error('La revisión guardada no contiene JSON válido.');
  }
  if (parsed === null) return null;
  if (!isRows117(parsed)) throw new Error('La revisión guardada no tiene el formato esperado.');
  return cloneRows117(parsed);
}

function makeUndo117(data: UndoData117): UndoSheet117 {
  return data as unknown as UndoSheet117;
}

function readUndo117(receipt: UndoSheet117): UndoData117 | null {
  const value = receipt as unknown as Partial<UndoData117>;
  if (typeof value !== 'object' || value === null) return null;
  if (typeof value.key !== 'string' || !Array.isArray(value.rows) || !Array.isArray(value.changes)) return null;
  if (!isRows117(value.rows)) return null;
  for (const entry of value.changes as unknown[]) {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return null;
    const change = entry as Partial<Change117>;
    if (typeof change.id !== 'string' || typeof change.created !== 'boolean' || typeof change.active !== 'boolean') return null;
    if (change.expected === null || typeof change.expected !== 'object' || Array.isArray(change.expected)) return null;
    if (change.before !== null && (typeof change.before !== 'object' || Array.isArray(change.before))) return null;
  }
  return value as UndoData117;
}

function createFields117(deps: CatalogDeps, row: SheetRow117, cents: number, checkedAt: string): Fields {
  const source = materialFields({
    name: row.name.trim(), kind: row.kind, recipeUnit: row.unit, packagePriceCents: cents,
    unitsPerPackage: 1, seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
    costChecked117: checkedAt,
  });
  const fields: Fields = { ...source };
  for (const key of Object.keys(fields)) if (fields[key] === null || fields[key] === undefined) delete fields[key];
  fields.createdBy = deps.author;
  fields.createdAt = checkedAt;
  assertValid117(fields);
  return fields;
}

export async function loadSheet117(
  deps: CatalogDeps, current: () => boolean, workshop: string,
): Promise<SheetRow117[] | null> {
  const key = context117(deps, current, workshop);
  const raw = await deps.engine.sheetDraft117(key, current);
  if (!current()) throw new Error('La operación ya no está vigente.');
  return raw === null ? null : decodeRows117(raw);
}

export async function saveSheet117(
  deps: CatalogDeps, current: () => boolean, workshop: string, rows: SheetRow117[] | null,
  onlyEmpty: boolean = false,
): Promise<void> {
  const key = context117(deps, current, workshop);
  let payload: string | null = null;
  if (rows !== null) {
    if (!isRows117(rows)) throw new Error('La revisión de la hoja no es válida.');
    payload = JSON.stringify(cloneRows117(rows));
  }
  if (!current()) throw new Error('La operación ya no está vigente.');
  await deps.engine.sheetDraft117(key, current, { value: payload, onlyEmpty });
}

export async function applySheet117(
  deps: CatalogDeps, current: () => boolean, workshop: string,
  rows: SheetRow117[], items: readonly MaterialRecord[],
): Promise<UndoSheet117> {
  const key = context117(deps, current, workshop);
  if (!isRows117(rows)) throw new Error('La revisión de la hoja no es válida.');
  const snapshot = cloneRows117(rows);
  const reviewed = reviewSheet117(snapshot, items);
  if (reviewed.length !== snapshot.length || reviewed.some((entry) => entry.error !== '')) {
    throw new Error('La hoja contiene errores de revisión.');
  }
  const active = reviewed.filter((entry, index) => {
    const row = snapshot[index];
    return row !== undefined && !row.skip;
  });
  if (active.length === 0) throw new Error('La hoja no contiene materiales para aplicar.');
  const targets = new Set<string>();
  for (const entry of active) {
    if (entry.existing === null) continue;
    if (targets.has(entry.existing.id)) throw new Error('La hoja contiene materiales duplicados.');
    targets.add(entry.existing.id);
  }
  const checkedAt = deps.now();
  let receipt: UndoData117 | null = null;
  await deps.engine.materialBatch117((records) => {
    if (!current()) throw new Error('La operación ya no está vigente.');
    const fresh = reviewSheet117(snapshot, readCatalog(records).materials);
    if (JSON.stringify(fresh) !== JSON.stringify(reviewed)) {
      throw new Error('La hoja está desactualizada; vuelva a revisarla.');
    }
    const plan: Plan117[] = [];
    const changes: Change117[] = [];
    const ids = new Set<string>();
    for (let index = 0; index < snapshot.length; index += 1) {
      const row = snapshot[index];
      const result = fresh[index];
      if (row === undefined || result === undefined) throw new Error('La revisión de la hoja cambió.');
      if (result.error !== '') throw new Error('La hoja contiene errores de revisión.');
      if (row.skip) continue;
      if (!Number.isSafeInteger(result.cents) || result.cents <= 0) throw new Error('El costo revisado no es válido.');
      const existing = result.existing;
      if (existing === null) {
        const id = deps.newId();
        if (typeof id !== 'string' || id.trim() === '' || ids.has(id) || records.some((entry) => entry.id === id)) {
          throw new Error('No se pudo generar un identificador único.');
        }
        ids.add(id);
        const fields = createFields117(deps, row, result.cents, checkedAt);
        plan.push({ id, create: true, fields });
        changes.push({ id, created: true, before: null, expected: cloneFields117(fields), active: true });
        continue;
      }
      if (ids.has(existing.id)) throw new Error('La hoja contiene materiales duplicados.');
      ids.add(existing.id);
      const record = records.find((entry) => entry.entity === 'material' && !entry.deleted && entry.id === existing.id);
      if (record === undefined) throw new Error('La hoja está desactualizada; vuelva a revisarla.');
      const before = cloneFields117(record.fields);
      const units = typeof before.unitsPerPackage === 'number' ? before.unitsPerPackage : existing.unitsPerPackage;
      if (!Number.isSafeInteger(units) || units < 1) throw new Error('Las unidades por paquete no son válidas.');
      const previousPrice = typeof before.packagePriceCents === 'number' ? before.packagePriceCents : existing.packagePriceCents;
      const price = result.cents === unitCostCents(existing) ? previousPrice : result.cents * units;
      if (!Number.isSafeInteger(price)) throw new Error('El precio por paquete no es válido.');
      const previousCost = typeof before.costChecked117 === 'string' ? before.costChecked117 : null;
      const patch: Fields = { packagePriceCents: price, costChecked117: checkedAt };
      const merged: Fields = { ...before, ...patch };
      assertValid117(merged);
      plan.push({ id: existing.id, create: false, fields: patch });
      changes.push({
        id: existing.id, created: false,
        before: { packagePriceCents: previousPrice, costChecked117: previousCost },
        expected: cloneFields117(merged), active: before.active === true,
      });
    }
    if (plan.length === 0) throw new Error('La hoja no contiene materiales para aplicar.');
    receipt = { key, rows: cloneRows117(snapshot), changes };
    return plan;
  }, { [key]: null }, current, {
    key,
    value: JSON.stringify(cloneRows117(snapshot)),
    allowEmpty: true,
  });
  if (receipt === null) throw new Error('La aplicación no produjo un recibo.');
  return makeUndo117(receipt);
}

export async function undoSheet117(
  deps: CatalogDeps, current: () => boolean, workshop: string, receipt: UndoSheet117,
): Promise<void> {
  const key = context117(deps, current, workshop);
  const data = readUndo117(receipt);
  if (data === null || data.key !== key) throw new Error('El recibo de deshacer no pertenece a esta hoja.');
  const restored = JSON.stringify(data.rows);
  if (!current()) throw new Error('La operación ya no está vigente.');
  await deps.engine.materialBatch117((records) => {
    if (!current()) throw new Error('La operación ya no está vigente.');
    const plan: Plan117[] = [];
    const ids = new Set<string>();
    for (const change of data.changes) {
      if (ids.has(change.id)) throw new Error('El recibo contiene materiales duplicados.');
      ids.add(change.id);
      const record = records.find((entry) => entry.entity === 'material' && !entry.deleted && entry.id === change.id);
      if (record === undefined) throw new Error('El material ya no existe; no se puede deshacer.');
      const currentFields = cloneFields117(record.fields);
      if (currentFields.active !== change.active || canonical117(currentFields) !== canonical117(change.expected)) {
        throw new Error('El material cambió después de aplicar la hoja; no se puede deshacer.');
      }
      let patch: Fields;
      if (change.created) {
        patch = { active: false };
      } else {
        if (change.before === null) throw new Error('El recibo no contiene el estado anterior.');
        patch = { packagePriceCents: change.before.packagePriceCents, costChecked117: change.before.costChecked117 };
      }
      assertValid117({ ...currentFields, ...patch });
      plan.push({ id: change.id, create: false, fields: patch });
    }
    if (plan.length === 0) throw new Error('El recibo no contiene cambios para deshacer.');
    return plan;
  }, { [key]: restored }, current, { key, value: null });
}
