import type { CatalogDeps, MaterialInput } from './repository';
import { materialFields, materialInputOf, readCatalog } from './repository';
import type { Fields } from '../../../shared/src/protocol/types';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { normalizeName } from '../../../shared/src/domain/catalog';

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
): Promise<void> {
  const fail = (): never => {
    throw new Error('No se pudo guardar.');
  };

  if (!current()) return fail();
  if (deps.author.trim().length === 0) return fail();

  if (id === null) {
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

    await deps.engine.create('material', newId, fields, asyncCheck, syncCurrentCheck);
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
  const savedPresentations = material.presentations ?? [];
  let effectiveInput = input;
  if (input.presentations !== undefined && savedPresentations.length > 0) {
    const incomingIds = new Set(input.presentations.map((presentation) => presentation.id));
    const kept = savedPresentations.filter((presentation) => !incomingIds.has(presentation.id));
    if (kept.length > 0) {
      effectiveInput = { ...input, presentations: [...input.presentations, ...kept] };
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
    undefined,
    asyncCheck,
  );
}
