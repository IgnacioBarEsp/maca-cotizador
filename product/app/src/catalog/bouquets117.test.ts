import { describe, expect, it } from 'vitest';
import { modelsUsingMaterial, recipeLines, type Material, type RecipeLine, type Variant } from '../../../shared/src/domain/catalog';
import { linesFromModel } from '../../../shared/src/domain/quote';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { UnlinkedTransport } from '../sync/http-transport';
import { saveMaterial117 } from './materials117';
import { loadCatalog, materialInputOf, modelInputOf, type CatalogDeps, type MaterialInput, type MaterialRecord, type ModelInput, type ModelRecord } from './repository';
import { favorite117, quoteReferencesRemovedSize, saveBouquet117 } from './bouquets117';
import { beginBouquet117, bouquetInput117, type BouquetForm117 } from './bouquetForm117';

function deps(): CatalogDeps {
  const store = new MemoryRecordStore();
  let n = 0;
  const newId = () => `id-${++n}`;
  return { store, engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId), author: 'uid-ficticio', now: () => '2026-11-13T18:00:00.000Z', newId };
}

const material = (patch: Partial<MaterialInput> = {}): MaterialInput => ({ name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true, ...patch });
const line = (materialId: string, qty: string): RecipeLine => ({ materialId, measure: 'unidad', qty, alternatives: [] });

function input(recipe: RecipeLine[], variants: Variant[] = [], patch: Partial<ModelInput> = {}): ModelInput {
  return { name: 'Prueba', description: 'Ramo de laboratorio', recipe, variants, sizeName: 'Chico', photoKey: null, active: true, ...patch };
}

async function modelById(d: CatalogDeps, id: string): Promise<ModelRecord> {
  const model = (await loadCatalog(d.store)).models.find((entry) => entry.id === id);
  if (!model) throw new Error('Modelo de prueba no encontrado');
  return model;
}

function materialMap(records: readonly MaterialRecord[]): Map<string, Material> {
  const map = new Map<string, Material>();
  for (const record of records) map.set(record.id, record);
  return map;
}

async function createMaterial(d: CatalogDeps, data: MaterialInput): Promise<string> {
  await saveMaterial117(d, () => true, null, data);
  const record = (await loadCatalog(d.store)).materials.find((entry) => entry.name === data.name);
  if (!record) throw new Error('Material de prueba no encontrado');
  return record.id;
}

describe('bouquets117', () => {
  it('crea, respeta current y rechaza duplicado normalizado', async () => {
    const d = deps();
    const m1 = await createMaterial(d, material({ name: 'Rosa ficticia' }));
    await expect(saveBouquet117(d, () => false, null, input([line(m1, '1')]))).rejects.toThrow(Error);
    const id = await saveBouquet117(d, () => true, null, input([line(m1, '1')]));
    expect(id).toBeTruthy();
    const count = (await loadCatalog(d.store)).models.length;
    await expect(saveBouquet117(d, () => true, null, input([line(m1, '1')], [], { name: '  pRuEbA ' }))).rejects.toThrow('No se pudo guardar.');
    expect((await loadCatalog(d.store)).models.length).toBe(count);
    const loaded = await modelById(d, id);
    expect(loaded.name).toBe('Prueba');
    expect(loaded.sizeName).toBe('Chico');
    expect(loaded.photoKey).toBeNull();
  });

  it('rechaza una base editada obsoleta y alterna favorito', async () => {
    const d = deps();
    const m1 = await createMaterial(d, material());
    const base = await modelById(d, await saveBouquet117(d, () => true, null, input([line(m1, '1')])));
    const edit: ModelInput = { ...modelInputOf(base), name: 'Prueba editada' };
    await saveBouquet117(d, () => true, base, edit);
    await expect(saveBouquet117(d, () => true, base, { ...edit, name: 'Otra' })).rejects.toThrow(Error);
    const fresh = await modelById(d, base.id);
    expect(fresh.name).toBe('Prueba editada');
    await favorite117(d, () => true, fresh);
    expect((await modelById(d, base.id)).favorite).toBe(true);
    await favorite117(d, () => true, await modelById(d, base.id));
    expect((await modelById(d, base.id)).favorite ?? false).toBe(false);
  });

  it('actualiza solo los campos modificados y rechaza una base obsoleta', async () => {
    const d = deps();
    const m1 = await createMaterial(d, material());
    const base = await modelById(d, await saveBouquet117(d, () => true, null, input([line(m1, '1')])));
    await saveBouquet117(d, () => true, base, { ...modelInputOf(base), name: 'Prueba actualizada' });
    expect((await d.store.listPending()).at(-1)?.op.fields).toEqual({ name: 'Prueba actualizada' });
    await expect(saveBouquet117(d, () => true, base, { ...modelInputOf(base), name: 'Otra' })).rejects.toThrow(Error);
  });

  it('conserva una variante con multiplicador 1 sin recipe117 al renombrar', async () => {
    const d = deps();
    const m1 = await createMaterial(d, material());
    const created = await saveBouquet117(d, () => true, null, input([line(m1, '1')], [{ id: 'v-otro', label: 'Otro', multiplier: '1' }], { sizeName: null }));
    const base = await modelById(d, created);
    const form = beginBouquet117(base);
    await saveBouquet117(d, () => true, base, bouquetInput117({ ...form, name: 'Renombrado' }, base));
    expect((await d.store.listPending()).at(-1)?.op.fields).toEqual({ name: 'Renombrado' });
  });

  it('guarda recipe117 explícita por tamaño, protege su material y conserva la cotización previa', async () => {
    const d = deps();
    const m1 = await createMaterial(d, material({ name: 'Rosa ficticia' }));
    const m2 = await createMaterial(d, material({ name: 'Cinta ficticia', packagePriceCents: 40000 }));
    const baseRecipe = [line(m1, '1')];
    const sizeRecipe = [line(m2, '3')];
    const id = await saveBouquet117(d, () => true, null, input(baseRecipe, [{ id: 'v-grande', label: 'Grande', multiplier: '1', recipe117: sizeRecipe }]));
    const loaded = await modelById(d, id);
    expect(loaded.recipe).toEqual(baseRecipe);
    expect(loaded.variants[0]?.recipe117).toEqual(sizeRecipe);
    expect(modelsUsingMaterial([loaded], m2).map((model) => model.id)).toEqual([id]);
    const catalog = await loadCatalog(d.store);
    const materials = materialMap(catalog.materials);
    const basePriced = recipeLines(loaded, materials, null, false);
    const sizePriced = recipeLines(loaded, materials, 'v-grande', false);
    expect(Number(sizePriced[0]?.qty)).toBe(3);
    expect(Number(basePriced[0]?.qty)).toBe(1);
    expect(sizePriced[0]?.packagePriceCents).toBe(40000);
    expect(basePriced[0]?.packagePriceCents).toBe(25000);
    const baseQuote = linesFromModel(loaded, materials, null, false);
    const prior = linesFromModel(loaded, materials, 'v-grande', false);
    const first = prior[0];
    if (!first) throw new Error('Cotización sin líneas');
    expect(first.materialId).toBe(m2);
    expect(first.materialId).not.toBe(baseQuote[0]?.materialId);
    expect(first.qty).not.toEqual(baseQuote[0]?.qty);
    const retained = { ...first };
    const matBase = catalog.materials.find((entry) => entry.id === m2);
    if (!matBase) throw new Error('Material no cargado');
    await saveMaterial117(d, () => true, matBase.id, { ...materialInputOf(matBase), packagePriceCents: 50000 }, materialInputOf(matBase));
    const updated = await loadCatalog(d.store);
    const after = linesFromModel(loaded, materialMap(updated.materials), 'v-grande', false);
    expect(after[0]?.qty).toEqual(first.qty);
    expect(after[0]?.materialId).toBe(first.materialId);
    expect(after[0]).not.toEqual(first);
    expect(prior[0]).toEqual(retained);
  });

  it('bloquea variantes inválidas, incluido recipe117 con multiplicador distinto de 1', async () => {
    const d = deps();
    const m1 = await createMaterial(d, material());
    const recipe = [line(m1, '1')];
    await expect(saveBouquet117(d, () => true, null, input(recipe, [{ id: 'v', label: 'Grande', multiplier: '2', recipe117: [line(m1, '2')] }]))).rejects.toThrow(Error);
    await expect(saveBouquet117(d, () => true, null, input(recipe, [
      { id: 'v', label: 'Uno', multiplier: '1', recipe117: [line(m1, '1')] },
      { id: 'v', label: 'Dos', multiplier: '1', recipe117: [line(m1, '1')] },
    ]))).rejects.toThrow(Error);
  });

  it('edita y agrega tamaños en el formulario y convierte el multiplicador legado', async () => {
    const d = deps();
    const m1 = await createMaterial(d, material({ name: 'Rosa ficticia' }));
    const m2 = await createMaterial(d, material({ name: 'Cinta ficticia' }));
    const id = await saveBouquet117(d, () => true, null, input([line(m1, '1')], [{ id: 'v-grande', label: 'Grande', multiplier: '1', recipe117: [line(m2, '2')] }]));
    const base = await modelById(d, id);
    const form = beginBouquet117(base);
    expect(form.name).toBe('Prueba');
    expect(form.photoKey).toBeNull();
    expect(form.sizes).toHaveLength(2);
    const primary = form.sizes.find((size) => size.id === null);
    if (!primary) throw new Error('Sin tamaño principal');
    const edited: BouquetForm117 = { ...form, name: 'Prueba editada', sizes: [{ ...primary, label: 'Chico editado' }, ...form.sizes.filter((size) => size.id !== null), { id: 'v-enorme', label: 'Enorme', recipe: [line(m2, '3')] }] };
    const out = bouquetInput117(edited, base);
    expect(out.name).toBe('Prueba editada');
    expect(out.sizeName).toBe('Chico editado');
    expect(out.recipe).toEqual(primary.recipe);
    const grande = out.variants.find((variant) => variant.id === 'v-grande');
    const enorme = out.variants.find((variant) => variant.id === 'v-enorme');
    if (!grande || !enorme) throw new Error('Variantes perdidas');
    expect(grande.multiplier).toBe('1');
    expect(grande.recipe117).toEqual([line(m2, '2')]);
    expect(enorme.multiplier).toBe('1');
    expect(enorme.recipe117).toEqual([line(m2, '3')]);
    const duplicate: BouquetForm117 = { ...form, sizes: [...form.sizes, { id: 'v-grande', label: 'Repetida', recipe: [line(m1, '1')] }] };
    expect(() => bouquetInput117(duplicate, base)).toThrow(Error);
    const legacy: ModelRecord = { ...base, variants: [{ id: 'v-legacy', label: 'Doble', multiplier: '2' }] };
    const legacyForm = beginBouquet117(legacy);
    const legacySize = legacyForm.sizes.find((size) => size.id === 'v-legacy');
    if (!legacySize) throw new Error('Sin tamaño legado');
    expect(Number(legacySize.recipe[0]?.qty)).toBe(2);
    const legacyOut = bouquetInput117(legacyForm, legacy);
    const legacyVariant = legacyOut.variants.find((variant) => variant.id === 'v-legacy');
    if (!legacyVariant) throw new Error('Variante legada perdida');
    expect(legacyVariant.multiplier).toBe('2');
    expect(legacyVariant.recipe117).toBeUndefined();
    expect(Number(legacyOut.recipe[0]?.qty)).toBe(1);
  });
  it('protege tamaños referenciados por cotizaciones legacy y borradores', () => {
    const targetId = 'modelo-1';
    const removed = new Set(['v-grande']);
    const legacy = [{ entity: 'quote', deleted: false, fields: { modelId: 'modelo-1', variantId: 'v-grande' } }];
    expect(quoteReferencesRemovedSize(legacy, removed, targetId)).toBe(true);
    const secondOption = [{ entity: 'quote', deleted: false, fields: { modelId: 'modelo-1', variantId: null, draft117: JSON.stringify({ version: 1, parts: [{ model: 'modelo-1', size: null }, { model: 'modelo-1', size: 'v-grande' }] }) } }];
    expect(quoteReferencesRemovedSize(secondOption, removed, targetId)).toBe(true);
    const other = [{ entity: 'quote', deleted: false, fields: { modelId: 'modelo-1', variantId: 'v-chico', draft117: null } }];
    expect(quoteReferencesRemovedSize(other, removed, targetId)).toBe(false);
    const sameVariantDifferentModel = [{ entity: 'quote', deleted: false, fields: { modelId: 'modelo-2', variantId: 'v-grande' } }];
    expect(quoteReferencesRemovedSize(sameVariantDifferentModel, removed, targetId)).toBe(false);
    const deleted = [{ entity: 'quote', deleted: true, fields: { modelId: 'modelo-1', variantId: 'v-grande' } }];
    expect(quoteReferencesRemovedSize(deleted, removed, targetId)).toBe(false);
    const malformed = [{ entity: 'quote', deleted: false, fields: { draft117: '{"version":1,"parts":' } }];
    expect(quoteReferencesRemovedSize(malformed, removed, targetId)).toBe(true);
  });
  it('beginBouquet117 rechaza una talla incompatible con cantidad 0.125 y multiplicador 0.5', async () => {
    const d = deps();
    const m = await createMaterial(d, material({ name: 'Rosa incompatible' }));
    const id = await saveBouquet117(d, () => true, null, input([line(m, '0.125')]));
    const model = await modelById(d, id);
    const incompatible: ModelRecord = { ...model, variants: [{ id: 'v-medio', label: 'Medio', multiplier: '0.5' }] };
    expect(() => beginBouquet117(incompatible)).toThrow(Error);
  });
});
