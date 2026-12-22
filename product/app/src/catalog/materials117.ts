import type { CatalogDeps, MaterialInput } from './repository';
import { materialFields, materialInputOf, readCatalog } from './repository';
import type { Fields } from '../../../shared/src/protocol/types';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { normalizeName } from '../../../shared/src/domain/catalog';
import type { MaterialPresentation } from '../../../shared/src/domain/material-presentations';
import {
  binPresentation,
  isBinnedPresentation,
  isValidPresentationBin,
  restorePresentation,
} from '../../../shared/src/domain/presentation-bin117';

const withoutNulls = (fields: Fields): Fields =>
  Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null));

const same = (a: unknown, b: unknown): boolean => (a ?? null) === (b ?? null);

const sameFields = (a: Fields, b: Fields): boolean => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (!same(a[key], b[key])) return false;
  }
  return true;
};

const isDuplicate = (
  materials: readonly { id: string; name: string; active: boolean }[],
  targetName: string,
  exceptId: string | null,
): boolean =>
  materials.some(
    (material) =>
      material.id !== exceptId &&
      material.active &&
      normalizeName(material.name) === targetName,
  );

export async function saveMaterial117(
  deps: CatalogDeps,
  current: () => boolean,
  id: string | null,
  input: MaterialInput,
  base?: MaterialInput,
  photos?: ReadonlyMap<string, string>,
): Promise<void> {
  const fail = (): never => {
    throw new Error('No se pudo guardar.');
  };

  if (!current()) return fail();
  if (deps.author.trim().length === 0) return fail();

  if (id === null) {
    // Direct creation only adds ordinary presentations: bin marks belong to an explicit update.
    if (input.presentations?.some((presentation) =>
      presentation.binnedAt117 !== undefined || presentation.previousActive117 !== undefined)) {
      return fail();
    }
    const inputFields = materialFields(input);
    inputFields.costChecked117 = deps.now();
    const fields = {
      createdBy: deps.author,
      createdAt: deps.now(),
      ...withoutNulls(inputFields),
    };
    const problem = validateRecord('material', fields);
    if (problem !== null) return fail();

    const newId = deps.newId();
    const targetName = normalizeName(input.name.trim());

    const asyncCheck = async (): Promise<void> => {
      const materials = readCatalog(await deps.store.listRecords()).materials;
      if (!current()) return fail();
      if (isDuplicate(materials, targetName, newId)) return fail();
    };

    const syncCurrentCheck = (): boolean => {
      if (!current()) return fail();
      return true;
    };

    await deps.engine.create('material', newId, fields, asyncCheck, syncCurrentCheck, photos);
    return;
  }

  if (base === undefined) return fail();
  const baseFields = materialFields(base);

  const catalog = readCatalog(await deps.store.listRecords());
  if (!current()) return fail();

  const material = catalog.materials.find((entry) => entry.id === id);
  if (!material || !material.active) return fail();
  if (!sameFields(materialFields(materialInputOf(material)), baseFields)) return fail();

  // Deleting a saved presentation belongs to #609: keep any saved one the caller omitted.
  // Rows already retired to the bin stay exactly as stored in ordinary edits, including their mark.
  const savedPresentations = material.presentations ?? [];
  let effectiveInput = input;
  if (input.presentations !== undefined && savedPresentations.length > 0) {
    const savedById = new Map(savedPresentations.map((presentation) => [presentation.id, presentation]));
    const incomingIds = new Set<string>();
    let preservedRetired = false;
    const incoming = input.presentations.map((presentation) => {
      incomingIds.add(presentation.id);
      const saved = savedById.get(presentation.id);
      if (saved && isBinnedPresentation(saved)) {
        preservedRetired = true;
        return saved;
      }
      return presentation;
    });
    const kept = savedPresentations.filter((presentation) => !incomingIds.has(presentation.id));
    if (kept.length > 0 || preservedRetired) {
      effectiveInput = { ...input, presentations: [...incoming, ...kept] };
    }
  }
  const inputFields = materialFields(effectiveInput);
  inputFields.costChecked117 = deps.now();

  const patch: Fields = {};
  for (const key of Object.keys(inputFields)) {
    const value = inputFields[key];
    if (value !== undefined && !same(baseFields[key], value)) {
      patch[key] = value;
    }
  }

  const targetName = normalizeName(
    typeof patch.name === 'string' ? patch.name : material.name,
  );

  const asyncCheck = async (): Promise<void> => {
    const materials = readCatalog(await deps.store.listRecords()).materials;
    if (!current()) return fail();

    const found = materials.find((entry) => entry.id === id);
    if (!found || !found.active) return fail();
    if (!sameFields(materialFields(materialInputOf(found)), baseFields)) return fail();
    if (isDuplicate(materials, targetName, id)) return fail();
  };

  if (Object.keys(patch).length === 0) {
    await asyncCheck();
    return;
  }

  await deps.engine.update(
    'material',
    id,
    patch,
    (record) => {
      if (!current()) return fail();
      if ('deleted' in record && record.deleted === true) return fail();
      if (record.fields.active === false) return fail();

      const merged = { ...record.fields, ...patch };
      if (validateRecord('material', merged) !== null) return fail();
    },
    Object.prototype.hasOwnProperty.call(patch, 'photoKey') ? photos : undefined,
    asyncCheck,
  );
}

export type PresentationBinState117 = 'binned' | 'restored';

export interface ChangePresentationBin117Request {
  materialId: string;
  presentationId: string;
  action: 'retire' | 'restore';
  expectedRevision?: number;
  expectedFingerprint?: string;
}

export interface PresentationBinChangeResult117 {
  /** New outbox operation, or null when the presentation already had the requested state. */
  opId: string | null;
  /** Idempotent presentation bin state. */
  state: PresentationBinState117;
  /** Canonical presentation-list fingerprint after this call, ready for ACK or undo. */
  fingerprint: string;
}

function parseStoredPresentations117(value: unknown): MaterialPresentation[] | null {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value as MaterialPresentation[];
  if (typeof value !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as MaterialPresentation[]) : null;
  } catch {
    return null;
  }
}

/**
 * Retires or restores one presentation of an insumo in its ficha without touching any other field.
 * Reads the fresh stored ficha before writing, optionally enforces the caller's revision and
 * presentation-list fingerprint, validates the active component scope, and only updates `presentations`.
 * Repeating the same request when the presentation already has the desired state is a no-op.
 */
export async function changePresentationBin117(
  deps: CatalogDeps,
  live: () => boolean,
  request: ChangePresentationBin117Request,
): Promise<PresentationBinChangeResult117> {
  const fail = (message = 'No se pudo guardar.'): never => {
    throw new Error(message);
  };
  const stale = (): never => fail('La lista de presentaciones cambió; vuelve a abrir la ficha antes de reintentar.');
  const ensureLive = (): void => {
    if (typeof deps.engine.assertWritable === 'function') deps.engine.assertWritable();
    if (!live()) fail();
  };

  ensureLive();
  if (deps.author.trim().length === 0) return fail();

  const { materialId, presentationId, action, expectedRevision, expectedFingerprint } = request;
  if (materialId.trim().length === 0 || presentationId.trim().length === 0) {
    return fail('Falta el insumo o la presentación.');
  }
  if (action !== 'retire' && action !== 'restore') {
    return fail('Indica si la presentación se retira o se recupera.');
  }
  const wantsRetire = action === 'retire';

  const records = await deps.store.listRecords();
  ensureLive();
  const ficha = records.find((record) => record.entity === 'material' && record.id === materialId && !record.deleted);
  if (!ficha) return fail('El insumo ya no existe.');
  if (ficha.fields.active === false) return fail('El insumo está inactivo.');

  const freshRaw = ficha.fields.presentations;
  const fresh = parseStoredPresentations117(freshRaw);
  if (fresh === null) return fail('La lista de presentaciones guardada no es válida.');
  const rawFingerprint = typeof freshRaw === 'string' ? freshRaw : JSON.stringify(fresh);
  const fingerprint = JSON.stringify(fresh);
  const revision = ficha.revision;
  const target = fresh.find((presentation) => presentation && typeof presentation === 'object' && presentation.id === presentationId);
  if (!target) return fail('La presentación ya no existe en el insumo.');
  if (!isValidPresentationBin(target)) return fail('El metadato de la presentación no es válido.');

  const state: PresentationBinState117 = wantsRetire ? 'binned' : 'restored';
  const binned = isBinnedPresentation(target);
  if (binned === wantsRetire) {
    return {
      opId: null,
      state,
      fingerprint,
    };
  }

  if (expectedRevision !== undefined && expectedRevision !== revision) stale();
  if (
    expectedFingerprint !== undefined
    && expectedFingerprint !== fingerprint
    && expectedFingerprint !== rawFingerprint
  ) stale();

  const next = wantsRetire
    ? binPresentation(fresh, presentationId, deps.now())
    : restorePresentation(fresh, presentationId);
  const nextFingerprint = JSON.stringify(next);
  const nextPresentation = next.find((presentation) => presentation.id === presentationId);
  if (!nextPresentation || !isValidPresentationBin(nextPresentation)) return fail('El metadato de la presentación no es válido.');
  if (nextFingerprint === fingerprint) {
    return {
      opId: null,
      state,
      fingerprint,
    };
  }

  const op = await deps.engine.update(
    'material',
    materialId,
    { presentations: nextFingerprint },
    (existing) => {
      ensureLive();
      if (existing.deleted) return fail('El insumo ya no existe.');
      if (existing.revision !== revision) stale();
      const existingList = parseStoredPresentations117(existing.fields.presentations);
      if (existingList === null) return fail('La lista de presentaciones guardada no es válida.');
      const existingCanonical = JSON.stringify(existingList);
      const existingRaw = typeof existing.fields.presentations === 'string'
        ? existing.fields.presentations
        : existingCanonical;
      if (existingCanonical !== fingerprint && existingRaw !== rawFingerprint) stale();
    },
  );

  return {
    opId: op.opId,
    state,
    fingerprint: nextFingerprint,
  };
}
