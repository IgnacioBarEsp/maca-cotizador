import { describe, expect, it } from 'vitest';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { importCatalog } from '../../../shared/src/domain/catalog-import';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import { LEGACY_PRICING_V3 } from '../../scripts/fixtures/legacy-pricing-v3';
import { saveMaterial117 } from './materials117';
import {
  ValidationError,
  deactivateMaterial,
  importMaterials,
  importMaterialsWithIds,
  loadCatalog,
  materialInputOf,
  materialPriceImpact,
  modelInputOf,
  modelCost,
  readCatalog,
  removeMaterial,
  saveFactors,
  saveMaterial,
  saveModel,
  setActive,
  undoImport,
  type CatalogDeps,
  type MaterialInput,
} from './repository';

// Fictitious catalog only: no MACA prices or recipes (D-031).
function deps(): CatalogDeps {
  const store = new MemoryRecordStore();
  let n = 0;
  const newId = () => `id-${++n}`;
  return {
    store,
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author: 'uid-ficticio',
    now: () => '2026-11-13T18:00:00.000Z',
    newId,
  };
}

const material = (patch: Partial<MaterialInput> = {}): MaterialInput => ({
  name: 'Rosa ficticia',
  kind: 'flor',
  recipeUnit: 'tallo',
  packagePriceCents: 25000,
  unitsPerPackage: 10,
  seasonPriceCents: null,
  applyFactor: true,
  synonyms: [],
  notes: '',
  active: true,
  ...patch,
});
it('material 117: vigencia, duplicados y base obsoleta', async () => {
  const d = deps();
  await expect(
    saveMaterial117(d, () => false, null, material({ name: 'Stale 117' })),
  ).rejects.toThrow();

  const input = {
    ...material({ name: 'Rosa 117', seasonPriceCents: 12900 }),
    recipeUnit: 'caja',
    family: 'familia-117',
    seasonUntil117: '2027-01-15',
  };
  await saveMaterial117(d, () => true, null, input);

  const initial = await loadCatalog(d.store);
  const created = initial.materials.find((m) => m.name === input.name);
  if (!created) throw new Error('material 117 no encontrado');
  expect(created).toMatchObject({
    recipeUnit: 'caja',
    family: 'familia-117',
    seasonUntil117: '2027-01-15',
    seasonPriceCents: 12900,
  });

  await expect(
    saveMaterial117(d, () => true, null, material({ name: 'rosa 117' })),
  ).rejects.toThrow();

  const load = async () => {
    const catalog = await loadCatalog(d.store);
    const record = catalog.materials.find((m) => m.id === created.id);
    if (!record) throw new Error('material 117 no encontrado');
    return record;
  };

  const base = materialInputOf(created);
  await saveMaterial117(d, () => true, created.id, { ...base, packagePriceCents: 31000 }, base);
  await expect(
    saveMaterial117(d, () => true, created.id, { ...base, packagePriceCents: 39000 }, base),
  ).rejects.toThrow();
  const updated = await load();
  expect(updated.packagePriceCents).toBe(31000);

  const currentBase = materialInputOf(updated);
  let checks = 0;
  const current = () => ++checks === 1;
  await expect(
    saveMaterial117(
      d,
      current,
      updated.id,
      { ...currentBase, packagePriceCents: 42000 },
      currentBase,
    ),
  ).rejects.toThrow();
  const unchanged = await load();
  expect(unchanged.packagePriceCents).toBe(31000);
});
const line = (materialId: string, qty = '3', measure: 'unidad' | 'paquete' = 'unidad') => ({ materialId, measure, qty, alternatives: [] as string[] });

describe('catálogo de la app', () => {
  it('precio por color, receta estable e inactivo', async () => {
    const d = deps();
    const rosa = (await saveMaterial(d, null, material({
      packagePriceCents: 25000,
      colors: [{ id: 'c-rojo', label: 'Rojo', hex: '#ff0000', active: true }, { id: 'c-blanco', label: 'Blanco', hex: '#ffffff', active: true }],
      presentations: [{ id: 'p-rojo', label: 'Rojo', unitsPerPackage: 10, active: true, colorId: 'c-rojo', packagePriceCents: 10000 }, { id: 'p-comun', label: 'Común', unitsPerPackage: 10, active: true, packagePriceCents: 10000 }],
    }))).id;
    const rojo = { ...line(rosa, '2'), presentationId: 'p-rojo', colorId: 'c-rojo' };
    const blanco = { ...line(rosa, '2'), presentationId: 'p-comun', colorId: 'c-blanco' };
    await saveModel(d, null, { name: 'Rojo', description: '', recipe: [rojo], variants: [], active: true });
    await saveModel(d, null, { name: 'Blanco', description: '', recipe: [blanco], variants: [], active: true });
    const catalog = await loadCatalog(d.store);
    const base = materialInputOf(catalog.materials[0]!);
    expect(materialPriceImpact(catalog, rosa, base, material({ name: 'Solo nombre' }))).toEqual({ priceChanges: 0, seasonalPriceChanges: 0, needsReview: 0 });
    await saveMaterial(d, rosa, material({ name: 'Solo nombre' }), base);
    const renamedCatalog = await loadCatalog(d.store);
    expect(renamedCatalog.materials[0]!.colors).toEqual(catalog.materials[0]!.colors);
    expect(renamedCatalog.materials[0]!.presentations).toEqual(catalog.materials[0]!.presentations);
    await expect(saveModel(d, null, { name: 'Mezcla', description: '', recipe: [{ ...rojo, colorId: 'c-blanco' }], variants: [], active: true })).rejects.toBeInstanceOf(ValidationError);
    await saveMaterial(d, rosa, material({
      name: 'Rosa renombrada',
      packagePriceCents: 25000,
      colors: [{ id: 'c-rojo', label: 'Carmesí', hex: '#ff0000', active: true }, { id: 'c-blanco', label: 'Blanco', hex: '#ffffff', active: false }],
      presentations: [{ id: 'p-rojo', label: 'Carmesí', unitsPerPackage: 10, active: true, colorId: 'c-rojo', packagePriceCents: 10000 }, { id: 'p-comun', label: 'Común', unitsPerPackage: 10, active: true, packagePriceCents: 10000 }],
    }));
    const costos = async () => {
      const { models, materials, factors } = await loadCatalog(d.store);
      return models.map((model) => {
        const result = modelCost(model, materials, factors);
        return result.ok ? result.totals.costCents : null;
      });
    };
    expect(await costos()).toEqual([2000, 2000]);
    await expect(saveModel(d, null, { name: 'Inactivo', description: '', recipe: [blanco], variants: [], active: true })).rejects.toBeInstanceOf(ValidationError);
  });

  it('rechaza pendiente y acepta cero explícito', async () => {
    const d = deps();
    const rosa = (await saveMaterial(d, null, material({
      packagePriceCents: 25000,
      presentations: [{ id: 'p-pendiente', label: 'Pendiente', unitsPerPackage: 10, active: true, packagePriceCents: null }, { id: 'p-gratis', label: 'Gratis', unitsPerPackage: 10, active: true, packagePriceCents: 0 }],
    }))).id;
    await expect(saveModel(d, null, { name: 'Pendiente', description: '', recipe: [{ ...line(rosa, '2'), presentationId: 'p-pendiente' }], variants: [], active: true })).rejects.toBeInstanceOf(ValidationError);
    await saveModel(d, null, { name: 'Gratis', description: '', recipe: [{ ...line(rosa, '2'), presentationId: 'p-gratis' }], variants: [], active: true });
    const { models, materials, factors } = await loadCatalog(d.store);
    expect(models.map((model) => {
      const result = modelCost(model, materials, factors);
      return result.ok ? result.totals.costCents : null;
    })).toEqual([0]);
  });
  it('un ramo con una presentación colgante se carga y cuesta como la compra base', async () => {
    const d = deps();
    const rose = (await saveMaterial(d, null, material())).id;
    await saveModel(d, null, { name: 'Ramo colgante', description: '', recipe: [line(rose, '2')], variants: [], active: true });
    await saveModel(d, null, {
      name: 'Ramo con id colgante', description: '', recipe: [{ ...line(rose, '2'), presentationId: 'p-borrada' }], variants: [], active: true,
    });
    const { models, materials, factors } = await loadCatalog(d.store);
    const [plain, dangling] = models.map((model) => modelCost(model, materials, factors));
    expect(plain?.ok && dangling?.ok).toBe(true);
    expect(dangling).toEqual(plain);
  });

  it('guarda el autor y el instante de creación y valida antes de escribir', async () => {
    const d = deps();
    const { id } = await saveMaterial(d, null, material());
    const record = await d.store.getRecord('material', id);
    expect(record?.fields).toMatchObject({ createdBy: 'uid-ficticio', createdAt: '2026-11-13T18:00:00.000Z', packagePriceCents: 25000 });
    expect(record?.fields).not.toHaveProperty('seasonPriceCents');
    await expect(saveMaterial(d, null, material({ unitsPerPackage: 0 }))).rejects.toThrow(ValidationError);
    await expect(saveMaterial(d, null, material({ name: '  ' }))).rejects.toThrow('Revisa el nombre.');
    expect(await d.store.listPending()).toHaveLength(1);
  });

  it('avisa de un nombre repetido sin bloquearlo (CA-CAT-01)', async () => {
    const d = deps();
    await saveMaterial(d, null, material({ name: 'Rosa Roja' }));
    const second = await saveMaterial(d, null, material({ name: '  rosa   roja ' }));
    expect(second.duplicates).toEqual(['Rosa Roja']);
    expect((await loadCatalog(d.store)).materials).toHaveLength(2);
  });

  it('encuentra un material por sinónimo sin distinguir acentos', async () => {
    const d = deps();
    await saveMaterial(d, null, material({ name: 'Follaje ficticio', kind: 'follaje', synonyms: ['Eucalípto baby'] }));
    const { materials } = await loadCatalog(d.store);
    expect(searchMaterials(materials, 'eucalipto').map((entry) => entry.name)).toEqual(['Follaje ficticio']);
  });

  it('una edición envía solo los campos que cambiaron', async () => {
    const d = deps();
    const { id } = await saveMaterial(d, null, material({ notes: 'nota' }));
    await saveMaterial(d, id, material({ packagePriceCents: 30000, notes: 'nota' }));
    const pending = await d.store.listPending();
    expect(pending.at(-1)?.op.fields).toEqual({ packagePriceCents: 30000 });
    await saveMaterial(d, id, material({ packagePriceCents: 30000, notes: '' }));
    expect((await d.store.listPending()).at(-1)?.op.fields).toEqual({ notes: null });
  });

  it('guardar un formulario abierto no pisa lo que la otra cuenta cambió mientras tanto (revisión M1)', async () => {
    const d = deps();
    const { id } = await saveMaterial(d, null, material());
    const opened = (await loadCatalog(d.store)).materials[0];
    if (!opened) throw new Error('material no guardado');
    const base = materialInputOf(opened);
    // A pull brings the other device's new price while the form is still open with the old one.
    const record = await d.store.getRecord('material', id);
    if (!record) throw new Error('registro no encontrado');
    await d.store.applyPullPage([{ ...record, revision: 2, seq: 2, fields: { ...record.fields, packagePriceCents: 30000 } }], {});
    await saveMaterial(d, id, { ...base, name: 'Rosa ficticia roja' }, base);
    const pending = await d.store.listPending();
    expect(pending.at(-1)?.op.fields).toEqual({ name: 'Rosa ficticia roja' });
    expect((await d.store.getRecord('material', id))?.fields).toMatchObject({ name: 'Rosa ficticia roja', packagePriceCents: 30000 });
  });

  it('un formulario abierto de un registro que otra cuenta borró no crea uno nuevo', async () => {
    const d = deps();
    const { id } = await saveMaterial(d, null, material());
    const record = await d.store.getRecord('material', id);
    if (!record) throw new Error('registro no encontrado');
    await d.store.applyPullPage([{ ...record, deleted: true, fields: {} }], {});
    await expect(saveMaterial(d, id, material({ name: 'Otra' }), material())).rejects.toThrow('ya no existe');
    expect((await loadCatalog(d.store)).materials).toHaveLength(0);
  });

  it('edita y desactiva un modelo enviando solo lo que cambió', async () => {
    const d = deps();
    const rose = (await saveMaterial(d, null, material())).id;
    const { id } = await saveModel(d, null, { name: 'Ramo ficticio', description: '', recipe: [line(rose, '3')], variants: [], active: true });
    const opened = (await loadCatalog(d.store)).models[0];
    if (!opened) throw new Error('modelo no guardado');
    const base = modelInputOf(opened);
    await saveModel(d, id, { ...base, recipe: [line(rose, '5')] }, base);
    expect(Object.keys((await d.store.listPending()).at(-1)?.op.fields ?? {})).toEqual(['recipe']);
    await setActive(d, 'model', id, false);
    const after = (await loadCatalog(d.store)).models[0];
    expect(after).toMatchObject({ active: false, recipe: [expect.objectContaining({ qty: '5' })] });
  });

  it('el nombre del tamaño de la receta va y vuelve, y un ramo anterior sin él sigue igual (#359)', async () => {
    const d = deps();
    const rose = (await saveMaterial(d, null, material())).id;
    // A bouquet saved before #359 has no sizeName: it reads as null and an unrelated edit does not write it.
    const { id } = await saveModel(d, null, { name: 'Ramo ficticio', description: '', recipe: [line(rose, '3')], variants: [], active: true });
    expect((await d.store.getRecord('model', id))?.fields).not.toHaveProperty('sizeName');
    const before = (await loadCatalog(d.store)).models[0];
    if (!before) throw new Error('modelo no guardado');
    expect(before.sizeName).toBeNull();
    const base = modelInputOf(before);
    await saveModel(d, id, { ...base, recipe: [line(rose, '4')] }, base);
    expect(Object.keys((await d.store.listPending()).at(-1)?.op.fields ?? {})).toEqual(['recipe']);
    // Naming the recipe's size sends only that field and reads back the same.
    const named = modelInputOf((await loadCatalog(d.store)).models[0]!);
    await saveModel(d, id, { ...named, sizeName: ' Grande ' }, named);
    expect((await d.store.listPending()).at(-1)?.op.fields).toEqual({ sizeName: 'Grande' });
    const after = (await loadCatalog(d.store)).models[0]!;
    expect(after.sizeName).toBe('Grande');
    // Clearing it writes null, and the bouquet is «Normal» again.
    await saveModel(d, id, { ...modelInputOf(after), sizeName: null }, modelInputOf(after));
    expect((await d.store.listPending()).at(-1)?.op.fields).toEqual({ sizeName: null });
    expect((await loadCatalog(d.store)).models[0]?.sizeName).toBeNull();
  });

  it('un material en una receta solo se desactiva (CA-CAT-06)', async () => {
    const d = deps();
    const used = (await saveMaterial(d, null, material())).id;
    const free = (await saveMaterial(d, null, material({ name: 'Listón ficticio', kind: 'insumo', recipeUnit: 'metro' }))).id;
    await saveModel(d, null, { name: 'Ramo ficticio', description: '', recipe: [line(used)], variants: [], active: true });
    expect(await removeMaterial(d, used)).toEqual({ status: 'in_use', models: ['Ramo ficticio'] });
    expect((await d.store.getRecord('material', used))?.deleted).toBe(false);
    await setActive(d, 'material', used, false);
    expect((await d.store.getRecord('material', used))?.fields.active).toBe(false);
    expect(await removeMaterial(d, free)).toEqual({ status: 'deleted' });
    expect((await d.store.getRecord('material', free))?.deleted).toBe(true);
  });

  it('el costo de los modelos sigue al precio del material sin editarlos (CA-CAT-04)', async () => {
    const d = deps();
    const rose = (await saveMaterial(d, null, material())).id;
    await saveModel(d, null, { name: 'Ramo A', description: '', recipe: [line(rose, '3')], variants: [], active: true });
    await saveModel(d, null, { name: 'Ramo B', description: '', recipe: [line(rose, '0.5', 'paquete')], variants: [], active: true });
    const cost = async () => {
      const catalog = await loadCatalog(d.store);
      return catalog.models.map((model) => {
        const result = modelCost(model, catalog.materials, catalog.factors);
        return result.ok ? result.totals.costCents : null;
      });
    };
    expect(await cost()).toEqual([7500, 12500]);
    await saveMaterial(d, rose, material({ packagePriceCents: 30000 }));
    expect(await cost()).toEqual([9000, 15000]);
  });

  it('cuenta los tres ramos cuyo precio cambia y distingue el precio de temporada', async () => {
    const d = deps();
    const rose = (await saveMaterial(d, null, material())).id;
    const backup = (await saveMaterial(d, null, material({ name: 'Clavel ficticio' }))).id;
    for (const qty of ['1', '2', '3']) {
      await saveModel(d, null, { name: `Ramo ${qty}`, description: '', recipe: [line(rose, qty), line(rose, '1')], variants: [], active: true });
    }
    await saveModel(d, null, {
      name: 'Ramo con alternativa', description: '', recipe: [{ ...line(backup, '1'), alternatives: [rose] }], variants: [], active: true,
    });

    const priceAt100 = async () => {
      const { models, materials, factors } = await loadCatalog(d.store);
      return models.map((model) => {
        const result = modelCost(model, materials, factors);
        return result.ok ? result.totals.references.find((reference) => reference.factorId === 'f100')?.priceCents : null;
      });
    };
    const pricesBefore = await priceAt100();
    const regular = material({ packagePriceCents: 30000 });
    expect((await saveMaterial(d, rose, regular)).impact).toEqual({ priceChanges: 3, seasonalPriceChanges: 0, needsReview: 0 });
    const pricesAfter = await priceAt100();
    expect(pricesAfter.filter((value, index) => value !== pricesBefore[index])).toHaveLength(3);

    const seasonal = { ...regular, seasonPriceCents: 24000 };
    expect((await saveMaterial(d, rose, seasonal)).impact).toEqual({ priceChanges: 0, seasonalPriceChanges: 3, needsReview: 0 });
    expect(await priceAt100()).toEqual(pricesAfter);
    expect((await saveMaterial(d, rose, { ...seasonal, notes: 'nota' })).impact).toEqual({ priceChanges: 0, seasonalPriceChanges: 0, needsReview: 0 });
    expect((await saveMaterial(d, backup, material({ name: 'Clavel ficticio', packagePriceCents: 25001 }))).impact.priceChanges).toBe(0);

    const recipes = (await loadCatalog(d.store)).models.map((model) => model.recipe);
    expect((await saveMaterial(d, rose, { ...seasonal, active: false })).impact).toEqual({ priceChanges: 0, seasonalPriceChanges: 0, needsReview: 3 });
    expect(await priceAt100()).toEqual(pricesAfter);
    expect((await loadCatalog(d.store)).models.map((model) => model.recipe)).toEqual(recipes);

    await setActive(d, 'material', rose, true);
    expect(await deactivateMaterial(d, rose)).toEqual({ priceChanges: 0, seasonalPriceChanges: 0, needsReview: 3 });
    expect(await deactivateMaterial(d, rose)).toEqual({ priceChanges: 0, seasonalPriceChanges: 0, needsReview: 0 });
    expect(await priceAt100()).toEqual(pricesAfter);
    expect((await loadCatalog(d.store)).models.map((model) => model.recipe)).toEqual(recipes);
  });

  it('una variante jumbo ×2 duplica las cantidades y un adicional suma su precio (CA-CAT-03, CA-CAT-05)', async () => {
    const d = deps();
    const rose = (await saveMaterial(d, null, material({ packagePriceCents: 10000, unitsPerPackage: 1 }))).id;
    const card = (await saveMaterial(d, null, material({ name: 'Tarjeta ficticia', kind: 'adicional', recipeUnit: 'pieza', packagePriceCents: 5000, unitsPerPackage: 1, applyFactor: false }))).id;
    const { id } = await saveModel(d, null, {
      name: 'Ramo con tarjeta',
      description: '',
      recipe: [line(rose, '1'), line(card, '1')],
      variants: [{ id: 'jumbo', label: 'Jumbo', multiplier: '2' }],
      active: true,
    });
    const catalog = await loadCatalog(d.store);
    const model = catalog.models.find((entry) => entry.id === id);
    if (!model) throw new Error('modelo no guardado');
    const base = modelCost(model, catalog.materials, catalog.factors);
    expect(base.ok && base.totals.references.map((reference) => reference.priceCents)).toEqual([31000, 23000, 22500]);
    const jumbo = modelCost(model, catalog.materials, catalog.factors, 'jumbo');
    expect(jumbo.ok && jumbo.totals.costCents).toBe(30000);
  });

  it('rechaza una receta con un material inexistente o vacía', async () => {
    const d = deps();
    await expect(saveModel(d, null, { name: 'Ramo', description: '', recipe: [line('no-existe')], variants: [], active: true })).rejects.toThrow('ya no está en tu catálogo');
    await expect(saveModel(d, null, { name: 'Ramo', description: '', recipe: [], variants: [], active: true })).rejects.toThrow('de 1 a 60 líneas');
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('sin ajustes sincronizados muestra los factores sembrados y no deja editarlos', async () => {
    const d = deps();
    const catalog = await loadCatalog(d.store);
    expect(catalog.settingsEditable).toBe(false);
    expect(catalog.factors.map((factor) => factor.multiplier)).toEqual(['2.6', '1.8', '1.75']);
    await expect(saveFactors(d, catalog.pricing)).rejects.toThrow('Entra con tu cuenta');
  });

  it('importa una lista pegada: crea los materiales válidos con su autor y reporta lo demás (CA-CAT-07)', async () => {
    const d = deps();
    await saveMaterial(d, null, material({ name: 'Tarjeta ficticia', kind: 'adicional', applyFactor: false }));
    const pasted = 'nombre\ttipo\tunidad\tprecio_paquete\nTarjeta ficticia\tadicional\tpieza\t15\nGerbera ficticia\tflor\ttallo\t180\nSin precio\tflor\ttallo\t\n';
    const report = importCatalog(pasted, (await loadCatalog(d.store)).materials.map((entry) => entry.name));
    expect(report.invalid).toEqual([{ line: 4, reason: expect.stringContaining('precio') }]);
    expect(report.duplicates).toEqual([{ line: 2, name: 'Tarjeta ficticia', firstLine: null }]);
    expect(await importMaterials(d, report.drafts)).toBe(2);
    const { materials } = await loadCatalog(d.store);
    expect(materials.map((entry) => entry.name)).toEqual(['Gerbera ficticia', 'Tarjeta ficticia', 'Tarjeta ficticia']);
    expect(materials.every((entry) => entry.createdBy === 'uid-ficticio')).toBe(true);
  });

  it('«Deshacer» de una carga quita solo lo que sigue igual y no usa ningún ramo; lo demás se queda activo (#245, M1)', async () => {
    const d = deps();
    const { id: before } = await saveMaterial(d, null, material({ name: 'Clavel de antes' }));
    const pasted = 'nombre,tipo,unidad,precio_paquete\nGerbera ficticia,flor,tallo,180\nListón ficticio,insumo,metro,12\nRosa ficticia,flor,tallo,300\nLirio ficticio,flor,tallo,400\n';
    const { created, failure } = await importMaterialsWithIds(d, importCatalog(pasted, []).drafts);
    expect(failure).toBeNull();
    expect(created).toHaveLength(4);
    const [gerbera, liston, rosa, lirio] = created.map((entry) => entry.id);
    // In a bouquet after the load.
    await saveModel(d, null, { name: 'Ramo ficticio', description: '', photoKey: null, recipe: [line(gerbera!)], variants: [], active: true });
    // Edited after the load: price and photo the florist wrote.
    await saveMaterial(d, rosa!, material({ name: 'Rosa ficticia', packagePriceCents: 32000, unitsPerPackage: 1 }));
    await setActive(d, 'material', lirio!, false);
    await d.engine.remove('material', liston!);
    const result = await undoImport(d, [...created, { id: 'ya-no-existe', fields: {} }]);
    expect(result).toEqual({ removed: 0, kept: ['Gerbera ficticia', 'Rosa ficticia', 'Lirio ficticio'] });
    const { materials } = await loadCatalog(d.store);
    // Nothing is deactivated: what stays is visible, so loading the sheet again never hides a twin behind it.
    expect(materials.map((entry) => [entry.name, entry.active, entry.packagePriceCents])).toEqual([
      ['Clavel de antes', true, 25000], ['Gerbera ficticia', true, 18000], ['Lirio ficticio', false, 40000], ['Rosa ficticia', true, 32000],
    ]);
    expect(materials.some((entry) => entry.id === before)).toBe(true);
  });

  it('«Deshacer» quita lo intacto, y cargar la misma hoja otra vez lo devuelve igual (#245, M1)', async () => {
    const d = deps();
    const pasted = 'nombre,tipo,unidad,precio_paquete\nGerbera ficticia,flor,tallo,180\nRosa ficticia,flor,tallo,300\n';
    const first = await importMaterialsWithIds(d, importCatalog(pasted, []).drafts);
    await saveMaterial(d, first.created[1]!.id, material({ name: 'Rosa ficticia', packagePriceCents: 30000, unitsPerPackage: 1, photoKey: 'foto-ficticia' }));
    expect(await undoImport(d, first.created)).toEqual({ removed: 1, kept: ['Rosa ficticia'] });
    const after = await loadCatalog(d.store);
    expect(after.materials.map((entry) => [entry.name, entry.photoKey])).toEqual([['Rosa ficticia', 'foto-ficticia']]);
    const again = await importMaterialsWithIds(d, importCatalog('nombre,tipo,unidad,precio_paquete\nGerbera ficticia,flor,tallo,180\n', after.materials.map((entry) => entry.name)).drafts);
    expect((await loadCatalog(d.store)).materials.find((entry) => entry.id === again.created[0]!.id)?.packagePriceCents).toBe(18000);
  });

  it('una carga que se detiene a media hoja entrega lo que entró, para marcarlo y deshacerlo (#245, Minor 1)', async () => {
    const d = deps();
    const drafts = importCatalog('nombre,tipo,unidad,precio_paquete\nGerbera ficticia,flor,tallo,180\nRosa ficticia,flor,tallo,300\n', []).drafts;
    const broken = [drafts[0]!, { ...drafts[1]!, kind: 'no-es-un-tipo' }];
    const { created, failure } = await importMaterialsWithIds(d, broken);
    expect(created.map((entry) => entry.fields.name)).toEqual(['Gerbera ficticia']);
    expect(failure?.message).toContain('Se importaron 1 antes de ella.');
    await expect(importMaterials(d, broken)).rejects.toThrow('no se pudo importar');
    expect(await undoImport(d, created)).toEqual({ removed: 1, kept: [] });
  });

  it('«Guardar» de un ramo devuelve el ramo tal como quedó guardado, para cotizarlo (#245, Minor 3)', async () => {
    const d = deps();
    const { id: rosa } = await saveMaterial(d, null, material());
    const saved = await saveModel(d, null, { name: '  Ramo ficticio  ', description: '  Para probar  ', photoKey: null, recipe: [line(rosa)], variants: [], active: true });
    expect(saved.model).toMatchObject({ id: saved.id, name: 'Ramo ficticio', description: 'Para probar', active: true, createdBy: 'uid-ficticio' });
    expect(saved.model.recipe.map((entry) => entry.materialId)).toEqual([rosa]);
  });

  it('edita los factores y exige exactamente un factor base', async () => {
    const d = deps();
    await d.store.applyPullPage([{ entity: 'setting', id: SETTING_ID, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false, fields: { ...SEED_SETTINGS } }], {});
    const { pricing } = await loadCatalog(d.store);
    expect(pricing.mode).toBe('independent');
    expect((await loadCatalog(d.store)).pricing).toEqual(pricing);
    expect(await d.store.listPending()).toHaveLength(0);
    await expect(saveFactors(d, { ...pricing, prices: pricing.prices.map((price) => ({ ...price, isBase: true })) })).rejects.toThrow('uno de ellos el principal');
    const prices = pricing.prices.map((price) => price.isBase ? { ...price, multiplier: '2.7' } : price);
    await saveFactors(d, { mode: 'percentage', prices });
    const legacyMode = await loadCatalog(d.store);
    expect(legacyMode.storedPricing?.mode).toBe('percentage');
    expect(legacyMode.pricing.mode).toBe('independent');
    expect(legacyMode.factors.map((factor) => factor.multiplier)).toEqual(['2.7', '1.8', '1.75']);
    expect(await d.store.listPending()).toHaveLength(1);
    expect((await d.store.listPending())[0]?.op.fields).toEqual({ factors: JSON.stringify(prices), pricingMode: 'percentage' });
    await saveFactors(d, { mode: 'independent', prices });
    const switched = readCatalog(await d.store.listRecords());
    expect(switched.pricing.prices).toEqual(prices);
    expect(switched.factors.map((factor) => factor.multiplier)).toEqual(['2.7', '1.8', '1.75']);
    await expect(saveFactors(d, { mode: 'percentage', prices }, {}, pricing)).rejects.toThrow('cambiaron mientras los editabas');
    expect((await loadCatalog(d.store)).pricing).toEqual(switched.pricing);
  });

  it('proyecta los nombres de la semilla v3 sin escribir ni tocar los nombres elegidos', async () => {
    const d = deps();
    const fields = { ...SEED_SETTINGS, ...LEGACY_PRICING_V3 };
    const setting = { entity: 'setting', id: SETTING_ID, revision: 2, lastOpId: null, updatedBy: null, seq: 2, deleted: false, fields } as const;
    await d.store.applyPullPage([setting], {});
    const historical = JSON.parse(fields.factors);
    const catalog = await loadCatalog(d.store);
    expect(catalog.storedPricing).toEqual({ mode: 'percentage', prices: historical });
    expect(catalog.pricing.prices).toEqual([
      historical[0], { ...historical[1], label: 'Al 69 %' }, { ...historical[2], label: 'Al 67 %' },
      historical[3], historical[4],
    ]);
    expect(await loadCatalog(d.store)).toEqual(catalog);
    expect((await d.store.getRecord('setting', SETTING_ID))?.fields).toEqual(fields);
    expect(await d.store.listPending()).toEqual([]);

    const chosen = { ...historical[1], label: 'Al 80 %' };
    const custom = readCatalog([{ ...setting, fields: { ...fields, factors: JSON.stringify([historical[0], chosen]) } }]);
    expect(custom.pricing.prices[1]).toEqual(chosen);
  });

  it('guardar solo la vigencia conserva un cambio de precios de la otra cuenta', async () => {
    const d = deps();
    const remoteFactors = JSON.stringify(JSON.parse(SEED_SETTINGS.factors as string)
      .map((factor: { id: string; multiplier: string }) => factor.id === 'f100' ? { ...factor, multiplier: '3.2' } : factor));
    await d.store.applyPullPage([{
      entity: 'setting', id: SETTING_ID, revision: 2, lastOpId: null, updatedBy: null, seq: 2, deleted: false,
      fields: { ...SEED_SETTINGS, factors: remoteFactors },
    }], {});
    await saveFactors(d, undefined, { quoteValidDays: 8 });
    expect((await d.store.getRecord('setting', SETTING_ID))?.fields).toMatchObject({ factors: remoteFactors, quoteValidDays: 8 });
    expect((await d.store.listPending())[0]?.op.fields).toEqual({ quoteValidDays: 8 });
    await expect(saveFactors(d, undefined, { quoteValidDays: 61 })).rejects.toMatchObject({ reason: 'bad_fields:quoteValidDays:entero' });
    expect((await d.store.listPending())).toHaveLength(1);
  });

  it('lee icon y color como null por ausencia y conserva decoración, presentaciones y unidad al editar (#607)', async () => {
    const d = deps();
    await d.store.applyPullPage([{
      entity: 'material', id: 'mat-previo', revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false,
      fields: {
        createdBy: 'florista', createdAt: '2026-11-01T00:00:00Z',
        name: 'Listón previo', kind: 'insumo', recipeUnit: 'metro',
        packagePriceCents: 9000, unitsPerPackage: 30, applyFactor: true, active: true,
      },
    }], {});
    const legacy = (await loadCatalog(d.store)).materials.find((item) => item.id === 'mat-previo');
    expect(legacy).toMatchObject({ icon: null, color: null });
    if (!legacy) throw new Error('material previo no encontrado');
    const legacyInput = materialInputOf(legacy);
    await saveMaterial(d, legacy.id, { ...legacyInput, packagePriceCents: 9500 }, legacyInput);
    expect((await d.store.listPending()).at(-1)?.op.fields).toEqual({ packagePriceCents: 9500 });
    const legacyEdited = (await loadCatalog(d.store)).materials.find((item) => item.id === legacy.id);
    expect(legacyEdited).toMatchObject({ icon: null, color: null, packagePriceCents: 9500 });

    const presentations = [{ id: 'p-caja', label: 'Caja ficticia', unitsPerPackage: 10, recipeUnit: 'caja', packagePriceCents: 10000, active: true }];
    const created = await saveMaterial(d, null, material({ name: 'Rosa decorada', icon: 'flor', color: '#AABBCC', presentations }));
    const saved = (await loadCatalog(d.store)).materials.find((item) => item.id === created.id)!;
    expect(saved).toMatchObject({ icon: 'flor', color: '#AABBCC', presentations });

    const input = materialInputOf(saved);
    await saveMaterial(d, created.id, { ...input, packagePriceCents: 30000 }, input);
    const updated = (await loadCatalog(d.store)).materials.find((item) => item.id === created.id)!;
    expect(updated).toMatchObject({ icon: 'flor', color: '#AABBCC', packagePriceCents: 30000, presentations });
    expect(updated.presentations?.[0]?.recipeUnit).toBe('caja');

    await saveMaterial(d, created.id, material({ name: 'Rosa decorada', packagePriceCents: 31000 }));
    const kept = (await loadCatalog(d.store)).materials.find((item) => item.id === created.id)!;
    expect(kept).toMatchObject({ icon: 'flor', color: '#AABBCC', presentations });

    const current = materialInputOf(kept);
    await expect(saveMaterial(d, created.id, {
      ...current,
      presentations: [{ ...presentations[0]!, recipeUnit: 'kilo' }],
    })).rejects.toBeInstanceOf(ValidationError);
    expect((await loadCatalog(d.store)).materials.find((item) => item.id === created.id)).toEqual(kept);
  });

  it('guarda, cambia y quita la foto opcional de un insumo sin romper registros previos', async () => {
    const d = deps();
    await d.store.applyPullPage([{
      entity: 'material', id: 'mat-previo', revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false,
      fields: {
        createdBy: 'florista', createdAt: '2026-11-01T00:00:00Z',
        name: 'Listón previo', kind: 'insumo', recipeUnit: 'metro',
        packagePriceCents: 9000, unitsPerPackage: 30, applyFactor: true, active: true,
      },
    }], {});
    const before = await loadCatalog(d.store);
    const legacy = before.materials.find((item) => item.id === 'mat-previo');
    expect(legacy?.photoKey).toBeNull();

    const firstKey = '0123456789abcdef0123456789abcdef';
    const nextKey = 'fedcba9876543210fedcba9876543210';
    const created = await saveMaterial(d, null, {
      name: 'Rosa pastel', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 24000, unitsPerPackage: 24,
      seasonPriceCents: null, applyFactor: true, synonyms: ['rosa suave'], notes: '', photoKey: firstKey, active: true,
    });
    const afterCreate = await loadCatalog(d.store);
    const saved = afterCreate.materials.find((item) => item.id === created.id)!;
    expect(saved.photoKey).toBe(firstKey);

    await saveMaterial(d, created.id, { ...materialInputOf(saved), photoKey: nextKey }, materialInputOf(saved));
    const afterSwap = (await loadCatalog(d.store)).materials.find((item) => item.id === created.id)!;
    expect(afterSwap.photoKey).toBe(nextKey);

    await saveMaterial(d, created.id, { ...materialInputOf(afterSwap), photoKey: null }, materialInputOf(afterSwap));
    const afterClear = (await loadCatalog(d.store)).materials.find((item) => item.id === created.id)!;
    expect(afterClear.photoKey).toBeNull();
  });
});
