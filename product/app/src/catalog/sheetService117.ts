import { validateRecord } from '../../../shared/src/domain/dictionary';
import { normalizeName } from '../../../shared/src/domain/catalog';
import type { Fields } from '../../../shared/src/protocol/types';
import {
  materialFields,
  readCatalog,
  type CatalogDeps,
  type MaterialInput,
  type MaterialRecord,
} from './repository';
import {
  canonicalSheetKind117,
  isPresentationRow117,
  reviewSheet117,
  type SheetRow117,
} from './sheet117';
import { seasonPriceForUnits, unitCostCents } from '../../../shared/src/domain/material-presentations';

declare const undoBrand117: unique symbol;
export type UndoSheet117 = { readonly [undoBrand117]: true };

export type SheetPort117 = {
  load: () => Promise<SheetRow117[] | null>;
  save: (rows: SheetRow117[] | null, onlyEmpty?: boolean) => Promise<void>;
  apply: (rows: SheetRow117[], items: readonly MaterialRecord[]) => Promise<UndoSheet117>;
  undo: (receipt: UndoSheet117) => Promise<void>;
};

const MAX_TEXT117 = 500;
const LEGACY_ROW_KEYS117 = ['name', 'unit', 'base', 'kind', 'skip'] as const;
const PRESENTATION_ROW_KEYS117 = [
  'name',
  'unit',
  'base',
  'kind',
  'skip',
  'presentation',
  'pieces',
  'packageCost',
] as const;
type Plan117 = { id: string; create: boolean; fields: Fields };
type BeforeLegacy117 = { packagePriceCents: number; costChecked117: string | null };
type BeforePresentation117 = { presentations: string | null };
type Before117 = BeforeLegacy117 | BeforePresentation117;
type Change117 = {
  id: string;
  created: boolean;
  before: Before117 | null;
  expected: Fields;
  active: boolean;
};
type UndoData117 = { key: string; rows: SheetRow117[]; changes: Change117[] };

function isRow117(value: unknown): value is SheetRow117 {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj);
  const isPresentation = keys.some(
    (key) =>
      key === 'presentation' || key === 'pieces' || key === 'packageCost',
  );

  if (isPresentation) {
    if (keys.length !== PRESENTATION_ROW_KEYS117.length) return false;
    for (const key of keys) {
      if (!(PRESENTATION_ROW_KEYS117 as readonly string[]).includes(key)) {
        return false;
      }
    }
    for (const key of [
      'name',
      'unit',
      'base',
      'kind',
      'presentation',
      'pieces',
      'packageCost',
    ] as const) {
      const text = obj[key];
      if (typeof text !== 'string' || text.length > MAX_TEXT117) return false;
    }
    return typeof obj.skip === 'boolean';
  }

  if (keys.length !== LEGACY_ROW_KEYS117.length) return false;
  for (const key of keys) {
    if (!(LEGACY_ROW_KEYS117 as readonly string[]).includes(key)) return false;
  }
  for (const key of ['name', 'unit', 'base', 'kind'] as const) {
    const text = obj[key];
    if (typeof text !== 'string' || text.length > MAX_TEXT117) return false;
  }
  return typeof obj.skip === 'boolean';
}

function isRows117(value: unknown): value is SheetRow117[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 250) {
    return false;
  }
  if (!value.every(isRow117)) return false;
  const first = value[0] as SheetRow117;
  const presentation = isPresentationRow117(first);
  return value.every(
    (entry) => isPresentationRow117(entry as SheetRow117) === presentation,
  );
}

function cloneRows117(rows: readonly SheetRow117[]): SheetRow117[] {
  return rows.map((row) => {
    const base: SheetRow117 = {
      name: row.name,
      unit: row.unit,
      base: row.base,
      kind: row.kind,
      skip: row.skip,
    };
    if (!isPresentationRow117(row)) return base;
    return {
      ...base,
      presentation: row.presentation ?? '',
      pieces: row.pieces ?? '',
      packageCost: row.packageCost ?? '',
    };
  });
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
    if (change.before !== null) {
      if (typeof change.before !== 'object' || Array.isArray(change.before)) return null;
      const before = change.before as Record<string, unknown>;
      if (Object.prototype.hasOwnProperty.call(before, 'presentations')) {
        if (before.presentations !== null && typeof before.presentations !== 'string') return null;
      } else if (
        typeof before.packagePriceCents !== 'number' ||
        (before.costChecked117 !== null && typeof before.costChecked117 !== 'string')
      ) {
        return null;
      }
    }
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

function createPresentationFields117(
  deps: CatalogDeps,
  name: string,
  kind: string,
  unit: string,
  pieces: number,
  packageCents: number,
  presentations: NonNullable<MaterialInput['presentations']>,
  checkedAt: string,
): Fields {
  const source = materialFields({
    name,
    kind,
    recipeUnit: unit,
    packagePriceCents: packageCents,
    unitsPerPackage: pieces,
    seasonPriceCents: null,
    applyFactor: true,
    synonyms: [],
    notes: '',
    active: true,
    costChecked117: checkedAt,
    presentations,
  });
  const fields: Fields = { ...source };
  for (const key of Object.keys(fields)) {
    if (fields[key] === null || fields[key] === undefined) delete fields[key];
  }
  fields.createdBy = deps.author;
  fields.createdAt = checkedAt;
  assertValid117(fields);
  return fields;
}

function allocateMaterialId117(
  deps: CatalogDeps,
  usedIds: Set<string>,
  records: readonly { id: string }[],
): string {
  const id = deps.newId();
  if (
    typeof id !== 'string' ||
    id.trim() === '' ||
    usedIds.has(id) ||
    records.some((entry) => entry.id === id)
  ) {
    throw new Error('No se pudo generar un identificador único.');
  }
  usedIds.add(id);
  return id;
}

function allocatePresentationId117(
  deps: CatalogDeps,
  usedIds: Set<string>,
  existingPresentationIds: Set<string>,
  records: readonly { id: string }[],
): string {
  const id = deps.newId();
  if (
    typeof id !== 'string' ||
    !/^[A-Za-z0-9_-]{1,64}$/.test(id) ||
    usedIds.has(id) ||
    existingPresentationIds.has(id) ||
    records.some((entry) => entry.id === id)
  ) {
    throw new Error('No se pudo generar un identificador único.');
  }
  usedIds.add(id);
  return id;
}

function collectPresentationIds117(records: readonly { entity: string; deleted: boolean; fields: Fields }[]): Set<string> {
  const ids = new Set<string>();
  for (const record of records) {
    if (record.entity !== 'material' || record.deleted) continue;
    const raw = record.fields.presentations;
    if (typeof raw !== 'string') continue;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) continue;
      for (const entry of parsed) {
        if (
          entry !== null &&
          typeof entry === 'object' &&
          !Array.isArray(entry) &&
          typeof (entry as Record<string, unknown>).id === 'string'
        ) {
          ids.add((entry as Record<string, unknown>).id as string);
        }
      }
    } catch {
      // Records reaching this point already passed validation.
    }
  }
  return ids;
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
  const reviewProblem = reviewed.find((entry) => entry.error !== '');
  if (reviewed.length !== snapshot.length || reviewProblem !== undefined) {
    throw new Error(
      reviewProblem === undefined
        ? 'La hoja contiene errores de revisión.'
        : 'La hoja contiene errores de revisión: ' + reviewProblem.error,
    );
  }
  const presentationMode = snapshot.some((row) => isPresentationRow117(row));
  const active = reviewed.filter((entry, index) => {
    const row = snapshot[index];
    return row !== undefined && !row.skip;
  });
  if (active.length === 0) throw new Error('La hoja no contiene materiales para aplicar.');
  if (!presentationMode) {
    const targets = new Set<string>();
    for (const entry of active) {
      if (entry.existing === null) continue;
      if (targets.has(entry.existing.id)) throw new Error('La hoja contiene materiales duplicados.');
      targets.add(entry.existing.id);
    }
  }
  const checkedAt = deps.now();
  let receipt: UndoData117 | null = null;
  await deps.engine.materialBatch117((records) => {
    if (!current()) throw new Error('La operación ya no está vigente.');
    const fresh = reviewSheet117(snapshot, readCatalog(records).materials);
    if (JSON.stringify(fresh) !== JSON.stringify(reviewed)) {
      throw new Error('La hoja está desactualizada; vuelva a revisarla.');
    }
    if (presentationMode) {
      const plan: Plan117[] = [];
      const changes: Change117[] = [];
      const usedIds = new Set<string>();
      const groups = new Map<string, number[]>();
      for (let index = 0; index < snapshot.length; index += 1) {
        const row = snapshot[index];
        const result = fresh[index];
        if (row === undefined || result === undefined) {
          throw new Error('La revisión de la hoja cambió.');
        }
        if (result.error !== '') throw new Error('La hoja contiene errores de revisión.');
        if (row.skip) continue;
        const groupKey = result.group;
        if (typeof groupKey !== 'string' || groupKey === '') {
          throw new Error('La hoja está desactualizada; vuelva a revisarla.');
        }
        const list = groups.get(groupKey);
        if (list) list.push(index);
        else groups.set(groupKey, [index]);
      }
      if (groups.size === 0) throw new Error('La hoja no contiene materiales para aplicar.');
      const existingPresentationIds = collectPresentationIds117(records);

      for (const indices of groups.values()) {
        const firstIndex = indices[0];
        if (firstIndex === undefined) continue;
        const firstRow = snapshot[firstIndex];
        const firstResult = fresh[firstIndex];
        if (firstRow === undefined || firstResult === undefined) {
          throw new Error('La revisión de la hoja cambió.');
        }
        const existing = firstResult.existing;

        if (existing === null) {
          const id = allocateMaterialId117(deps, usedIds, records);
          const presentations: NonNullable<MaterialInput['presentations']> = [];
          for (const index of indices) {
            const row = snapshot[index];
            const result = fresh[index];
            if (row === undefined || result === undefined) {
              throw new Error('La revisión de la hoja cambió.');
            }
            const presentationId = allocatePresentationId117(
              deps,
              usedIds,
              existingPresentationIds,
              records,
            );
            const label = result.presentation ?? (row.presentation ?? '');
            const unit = result.recipeUnit ?? row.unit;
            const pieces = result.unitsPerPackage;
            const packageCents = result.packagePriceCents;
            if (
              label.trim() === '' ||
              pieces === undefined ||
              !Number.isSafeInteger(pieces) ||
              pieces < 1 ||
              packageCents === undefined ||
              !Number.isSafeInteger(packageCents) ||
              packageCents <= 0
            ) {
              throw new Error('La revisión de la hoja cambió.');
            }
            presentations.push({
              id: presentationId,
              label,
              unitsPerPackage: pieces,
              recipeUnit: unit,
              packagePriceCents: packageCents,
              active: true,
            });
          }
          const kind = canonicalSheetKind117(firstRow.kind);
          const basePieces = firstResult.unitsPerPackage;
          const baseCents = firstResult.packagePriceCents;
          const baseUnit = firstResult.recipeUnit ?? firstRow.unit;
          if (
            kind === null ||
            basePieces === undefined ||
            baseCents === undefined
          ) {
            throw new Error('La revisión de la hoja cambió.');
          }
          const fields = createPresentationFields117(
            deps,
            firstRow.name.trim(),
            kind,
            baseUnit,
            basePieces,
            baseCents,
            presentations,
            checkedAt,
          );
          plan.push({ id, create: true, fields });
          changes.push({
            id,
            created: true,
            before: null,
            expected: cloneFields117(fields),
            active: true,
          });
          continue;
        }

        const record = records.find(
          (entry) =>
            entry.entity === 'material' &&
            !entry.deleted &&
            entry.id === existing.id,
        );
        if (record === undefined) {
          throw new Error('La hoja está desactualizada; vuelva a revisarla.');
        }
        const beforeFields = cloneFields117(record.fields);
        let rawPresentations: unknown[] = [];
        if (typeof beforeFields.presentations === 'string' && beforeFields.presentations !== '') {
          try {
            const parsed = JSON.parse(beforeFields.presentations) as unknown;
            if (!Array.isArray(parsed)) {
              throw new Error('Las presentaciones guardadas no son válidas.');
            }
            rawPresentations = parsed.map((entry) =>
              entry !== null && typeof entry === 'object' && !Array.isArray(entry)
                ? { ...(entry as Record<string, unknown>) }
                : entry,
            );
          } catch {
            throw new Error('Las presentaciones guardadas no son válidas.');
          }
        }

        let legacyActualId: string | null = null;
        if (rawPresentations.length === 0) {
          const baseUnit = beforeFields.recipeUnit;
          const basePieces = beforeFields.unitsPerPackage;
          const baseCents = beforeFields.packagePriceCents;
          if (
            typeof baseUnit !== 'string' ||
            baseUnit.trim() === '' ||
            typeof basePieces !== 'number' ||
            !Number.isSafeInteger(basePieces) ||
            basePieces < 1 ||
            basePieces > 100_000 ||
            typeof baseCents !== 'number' ||
            !Number.isSafeInteger(baseCents) ||
            baseCents < 0
          ) {
            throw new Error('La compra actual no es válida para conservarla como Actual.');
          }
          const actualId = allocatePresentationId117(
            deps,
            usedIds,
            existingPresentationIds,
            records,
          );
          existingPresentationIds.add(actualId);
          const baseSeason = beforeFields.seasonPriceCents;
          rawPresentations.push({
            id: actualId,
            label: 'Actual',
            unitsPerPackage: basePieces,
            recipeUnit: baseUnit,
            packagePriceCents: baseCents,
            ...(typeof baseSeason === 'number' &&
            Number.isSafeInteger(baseSeason) &&
            baseSeason >= 0
              ? { seasonPriceCents: baseSeason }
              : {}),
            active: beforeFields.active !== false,
            base: true,
          });
          legacyActualId = actualId;
        }

        for (const index of indices) {
          const row = snapshot[index];
          const result = fresh[index];
          if (row === undefined || result === undefined) {
            throw new Error('La revisión de la hoja cambió.');
          }
          const label = result.presentation ?? (row.presentation ?? '');
          const unit = result.recipeUnit ?? row.unit;
          const pieces = result.unitsPerPackage;
          const packageCents = result.packagePriceCents;
          if (
            label.trim() === '' ||
            pieces === undefined ||
            !Number.isSafeInteger(pieces) ||
            pieces < 1 ||
            packageCents === undefined ||
            !Number.isSafeInteger(packageCents) ||
            packageCents <= 0
          ) {
            throw new Error('La revisión de la hoja cambió.');
          }

          const resolvedPresentationId =
            result.presentationId != null
              ? result.presentationId
              : legacyActualId !== null &&
                  normalizeName(label) === normalizeName('Actual')
                ? legacyActualId
                : null;

          if (resolvedPresentationId != null) {
            const foundIndex = rawPresentations.findIndex(
              (entry) =>
                entry !== null &&
                typeof entry === 'object' &&
                !Array.isArray(entry) &&
                (entry as Record<string, unknown>).id ===
                  resolvedPresentationId,
            );
            if (foundIndex < 0) {
              throw new Error('La hoja está desactualizada; vuelva a revisarla.');
            }
            const original = rawPresentations[foundIndex] as Record<string, unknown>;
            const originalUnit =
              typeof original.recipeUnit === 'string'
                ? original.recipeUnit
                : beforeFields.recipeUnit;
            if (originalUnit !== unit) {
              throw new Error(
                'No se puede cambiar la unidad de la presentación «' +
                  String(original.label ?? '') +
                  '» (usa ' +
                  String(originalUnit ?? '') +
                  '). Conserva las compras previas.',
              );
            }
            rawPresentations[foundIndex] = {
              ...original,
              label,
              ...(typeof original.recipeUnit === 'string'
                ? { recipeUnit: original.recipeUnit }
                : {}),
              unitsPerPackage: pieces,
              packagePriceCents: packageCents,
            };
          } else {
            const presentationId = allocatePresentationId117(
              deps,
              usedIds,
              existingPresentationIds,
              records,
            );
            existingPresentationIds.add(presentationId);
            rawPresentations.push({
              id: presentationId,
              label,
              unitsPerPackage: pieces,
              recipeUnit: unit,
              packagePriceCents: packageCents,
              active: true,
            });
          }
        }

        const baseUnits = beforeFields.unitsPerPackage;
        const baseSeason = beforeFields.seasonPriceCents;
        for (let index = 0; index < rawPresentations.length; index += 1) {
          const entry = rawPresentations[index];
          if (
            entry === null ||
            typeof entry !== 'object' ||
            Array.isArray(entry) ||
            (entry as Record<string, unknown>).base !== true
          ) {
            continue;
          }
          const aligned: Record<string, unknown> = { ...(entry as Record<string, unknown>) };
          delete aligned.seasonPriceCents;
          if (
            typeof aligned.packagePriceCents === 'number' &&
            typeof baseSeason === 'number' &&
            typeof baseUnits === 'number' &&
            typeof aligned.unitsPerPackage === 'number'
          ) {
            const alignedSeason = seasonPriceForUnits(
              baseSeason,
              baseUnits,
              aligned.unitsPerPackage,
            );
            if (alignedSeason !== null) aligned.seasonPriceCents = alignedSeason;
          }
          rawPresentations[index] = aligned;
        }

        const patch: Fields = { presentations: JSON.stringify(rawPresentations) };
        const merged: Fields = { ...beforeFields, ...patch };
        assertValid117(merged);
        plan.push({ id: existing.id, create: false, fields: patch });
        changes.push({
          id: existing.id,
          created: false,
          before: {
            presentations:
              typeof beforeFields.presentations === 'string'
                ? beforeFields.presentations
                : null,
          },
          expected: cloneFields117(merged),
          active: beforeFields.active === true,
        });
      }

      if (plan.length === 0) throw new Error('La hoja no contiene materiales para aplicar.');
      receipt = { key, rows: cloneRows117(snapshot), changes };
      return plan;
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
      } else if (
        change.before !== null &&
        Object.prototype.hasOwnProperty.call(change.before, 'presentations')
      ) {
        const before = change.before as BeforePresentation117;
        patch = before.presentations === null
          ? { presentations: null }
          : { presentations: before.presentations };
      } else {
        if (change.before === null) throw new Error('El recibo no contiene el estado anterior.');
        const before = change.before as BeforeLegacy117;
        patch = { packagePriceCents: before.packagePriceCents, costChecked117: before.costChecked117 };
      }
      assertValid117({ ...currentFields, ...patch });
      plan.push({ id: change.id, create: false, fields: patch });
    }
    if (plan.length === 0) throw new Error('El recibo no contiene cambios para deshacer.');
    return plan;
  }, { [key]: restored }, current, { key, value: null });
}
