import { describe, expect, it } from 'vitest';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import type { Model, RecipeLine, Variant } from '../../../shared/src/domain/catalog';
import type { Fields } from '../../../shared/src/protocol/types';
import {
  applySizes118,
  hasSizes118Carrier,
  hiddenSizeRefs118,
  isSizeHidden118,
  parseSizes118,
  readSizes118,
  recoverSizes118Fields,
  sizeKey118,
  sizeRefKey118,
  sizes118Problem,
  withSizeHidden118,
} from '../../../shared/src/domain/sizes118';
import { fromModel117, forSize117, pricedSize117, visibleSizes118 } from '../../../shared/src/domain/bouquet-size117';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { UnlinkedTransport } from '../sync/http-transport';
import { beginBouquet117, bouquetInput117 } from './bouquetForm117';
import { saveMaterial117 } from './materials117';
import { saveBouquet117 } from './bouquets117';
import { loadCatalog, modelFields, modelInputOf, type CatalogDeps, type ModelRecord } from './repository';

const line = (materialId: string, qty: string): RecipeLine => ({ materialId, measure: 'unidad', qty, alternatives: [] });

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

const variants = (): Variant[] => [
  { id: 'v-chico', label: 'Chico', multiplier: '1', recipe117: [line('m-rosa', '2')] },
  { id: 'v-base', label: 'Normal', multiplier: '1', recipe117: [line('m-rosa', '4')] },
];

const modelOf = (patch: Partial<Model> = {}): Model => ({
  id: 'r-1',
  name: 'Ramo ficticio',
  recipe: [line('m-rosa', '1')],
  variants: variants(),
  sizeName: 'Mediano',
  active: true,
  ...patch,
});

describe('contrato único sizes118 (#649)', () => {
  it('separa base y variante aunque la variante se llame o tenga id «base»', () => {
    expect(sizeKey118(null)).toBe('base:118');
    expect(sizeKey118('base')).not.toBe(sizeKey118(null));
    expect(sizeRefKey118({ kind: 'variant', id: 'base' })).toBe('variant:118:4:base');
    expect(sizeRefKey118({ kind: 'variant', id: 'a:b' })).not.toBe(sizeRefKey118({ kind: 'variant', id: 'a' }));
  });

  it('lee sin romper ausencia, forma inválida, versión desconocida o todo oculto', () => {
    expect(readSizes118(modelOf())).toEqual({ version: 1, hidden: [] });
    expect(parseSizes118(modelOf({
      variants: [{ ...variants()[0]!, sizes118: { version: 2, hidden: [{ kind: 'base' }] } as unknown as Variant['sizes118'] }],
    }))).toMatchObject({
      valid: false,
      contract: { version: 1, hidden: [] },
    });
    expect(readSizes118({ variants: [{ id: 'v', sizes118: { version: 1, hidden: 'x' } }] })).toEqual({ version: 1, hidden: [] });
    const allHidden = modelOf({
      variants: [
        { ...variants()[0]!, sizes118: { version: 1, hidden: [{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }, { kind: 'variant', id: 'v-base' }] } },
        variants()[1]!,
      ],
    });
    expect(readSizes118(allHidden)).toEqual({ version: 1, hidden: [] });
    expect(parseSizes118(allHidden).valid).toBe(false);
  });

  it('deduplica referencias, poda ids ausentes y nunca oculta todas las tallas', () => {
    const withRefs = modelOf({
      variants: [
        {
          ...variants()[0]!,
          sizes118: {
            version: 1,
            hidden: [
              { kind: 'variant', id: 'v-chico' },
              { kind: 'variant', id: 'v-chico' },
              { kind: 'variant', id: 'no-existe' },
              { kind: 'base' },
            ],
          },
        },
        variants()[1]!,
      ],
    });
    expect(hiddenSizeRefs118(withRefs)).toEqual([
      { kind: 'variant', id: 'v-chico' },
      { kind: 'base' },
    ]);
    expect(isSizeHidden118(withRefs, null)).toBe(true);
    expect(isSizeHidden118(withRefs, 'v-chico')).toBe(true);
    expect(isSizeHidden118(withRefs, 'v-base')).toBe(false);

    const hidden = withSizeHidden118(modelOf(), null, true);
    expect(hidden.refs).toEqual([{ kind: 'base' }]);
    expect(isSizeHidden118({ variants: hidden.variants }, null)).toBe(true);
    const tryAll = withSizeHidden118({ variants: hidden.variants }, 'v-chico', true);
    expect(tryAll.refs.length).toBeLessThan(3);
    expect(visibleSizeIds(tryAll.variants)).not.toHaveLength(0);
    const all = withSizeHidden118({ variants: tryAll.variants }, 'v-base', true);
    expect(all.refs.length).toBeLessThan(3);
    expect(visibleSizeIds(all.variants).length).toBeGreaterThan(0);
  });

  it('guarda el portador solo en la primera variante y conserva el desocultar explícito', () => {
    const withCarrier = applySizes118(variants(), [{ kind: 'base' }], { explicit: true });
    expect(withCarrier.filter((variant) => Object.hasOwn(variant, 'sizes118'))).toHaveLength(1);
    expect(withCarrier[0]?.sizes118).toEqual({ version: 1, hidden: [{ kind: 'base' }] });
    const cleared = applySizes118(withCarrier, [], { explicit: true });
    expect(hasSizes118Carrier({ variants: cleared })).toBe(true);
    expect(hiddenSizeRefs118({ variants: cleared })).toEqual([]);
    const stripped = applySizes118(withCarrier, [], { explicit: false });
    expect(hasSizes118Carrier({ variants: stripped })).toBe(false);
    const record = modelRecord(withCarrier);
    expect(validateRecord('model', completeModelFields(record, withCarrier))).toBeNull();
  });
});

const completeModelFields = (base: ModelRecord, variantList?: Variant[]): Fields => ({
  ...modelFields({ ...modelInputOf(base), variants: variantList ?? base.variants }),
  createdBy: base.createdBy,
  createdAt: base.createdAt,
});

async function seedMaterial(d: CatalogDeps): Promise<string> {
  await saveMaterial117(d, () => true, null, {
    name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1000,
    unitsPerPackage: 1, seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const created = (await loadCatalog(d.store)).materials.find((entry) => entry.name === 'Rosa ficticia');
  if (!created) throw new Error('Material de prueba no encontrado');
  return created.id;
}

function visibleSizeIds(variantList: Variant[]): (string | null)[] {
  return [null, ...variantList.map((variant) => variant.id)].filter(
    (id) => !isSizeHidden118({ variants: variantList }, id),
  );
}

function modelRecord(variantList: Variant[]): ModelRecord {
  return {
    ...modelOf({ variants: variantList }),
    description: null,
    photoKey: null,
    createdBy: 'f',
    createdAt: '2026-12-01T00:00:00Z',
  };
}

describe('proyección, formulario y escritores v1.17 con sizes118', () => {
  it('marca ocultos en fromModel117 pero conserva la talla para historial y precios', () => {
    const model = modelOf({
      variants: applySizes118(variants(), [{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }], { explicit: true }),
    });
    const bouquet = fromModel117(model);
    expect(bouquet.sizes.map((size) => [size.id, size.hidden === true])).toEqual([
      [null, true],
      ['v-chico', true],
      ['v-base', false],
    ]);
    expect(visibleSizes118(bouquet).map((size) => size.id)).toEqual(['v-base']);
    // La lectura histórica resuelve la talla oculta con su receta intacta.
    expect(forSize117(bouquet, null).recipe).toEqual([line('m-rosa', '1')]);
    expect(forSize117(bouquet, 'v-chico').recipe).toEqual([line('m-rosa', '2')]);
    expect(bouquet.sizes.find((size) => size.id === 'v-base')?.recipe).toEqual([line('m-rosa', '4')]);
    const supplies = new Map([
      ['m-rosa', {
        id: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1000,
        unitsPerPackage: 1, seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
      }],
    ]);
    const factors = [{ id: 'f100', label: '100 %', multiplier: '2.6', isBase: true }];
    expect(pricedSize117(bouquet, 'v-chico', supplies as never, factors as never, false)?.priceCents).toBe(5200);
  });

  it('el formulario conserva receta, tamaño, multiplicador y recipe117; desocultar es explícito', async () => {
    const d = deps();
    const mid = await seedMaterial(d);
    const created = await saveBouquet117(d, () => true, null, {
      name: 'Prueba', description: '', recipe: [line(mid, '1')],
      variants: [
        { id: 'v-grande', label: 'Grande', multiplier: '1', recipe117: [line(mid, '3')] },
        { id: 'v-base', label: 'Base falsa', multiplier: '1', recipe117: [line(mid, '5')] },
      ],
      sizeName: 'Chico', photoKey: null, active: true,
    });
    const base = (await loadCatalog(d.store)).models.find((model) => model.id === created)!;
    expect(base).toBeTruthy();
    const form = beginBouquet117(base);
    const withHidden = {
      ...form,
      sizes: form.sizes.map((size) => size.id === null || size.id === 'v-base' ? { ...size, hidden: true } : size),
    };
    const out = bouquetInput117(withHidden, base);
    const first = out.variants[0]!;
    expect(first.id).toBe('v-grande');
    expect(first.label).toBe('Grande');
    expect(first.multiplier).toBe('1');
    expect(first.recipe117).toEqual([line(mid, '3')]);
    expect(first.sizes118).toEqual({
      version: 1,
      hidden: [{ kind: 'base' }, { kind: 'variant', id: 'v-base' }],
    });
    expect(out.variants.filter((variant) => variant.sizes118 !== undefined)).toHaveLength(1);
    expect(out.sizeName).toBe('Chico');
    expect(out.recipe).toEqual([line(mid, '1')]);

    await saveBouquet117(d, () => true, base, out);
    const saved = (await loadCatalog(d.store)).models.find((model) => model.id === created)!;
    expect(fromModel117(saved).sizes.filter((size) => size.hidden).map((size) => size.id)).toEqual([null, 'v-base']);
    expect(saved.variants[0]?.recipe117).toEqual([line(mid, '3')]);

    const savedForm = beginBouquet117(saved);
    expect(savedForm.sizes.map((size) => size.hidden === true)).toEqual([true, false, true]);
    expect(() => bouquetInput117({
      ...savedForm,
      sizes: savedForm.sizes.map((size) => ({ ...size, hidden: true })),
    }, saved)).toThrow('Siempre queda una talla a la venta.');

    const unhidden = bouquetInput117({
      ...savedForm,
      sizes: savedForm.sizes.map((size) => ({ ...size, hidden: false })),
    }, saved);
    expect(unhidden.variants[0]?.sizes118).toEqual({ version: 1, hidden: [] });
    await saveBouquet117(d, () => true, saved, unhidden);
    const after = (await loadCatalog(d.store)).models.find((model) => model.id === created)!;
    expect(hasSizes118Carrier({ variants: after.variants })).toBe(true);
    expect(hiddenSizeRefs118(after)).toEqual([]);
    expect(fromModel117(after).sizes.every((size) => !size.hidden)).toBe(true);
    expect(sizes118Problem(after.variants[0]?.sizes118)).toBeNull();
  });

  it('modelFields no agrega campo raíz, conserva receta y recupera al escritor legado', () => {
    const base = modelRecord(
      applySizes118(variants(), [{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }], { explicit: true }),
    );
    const fields = completeModelFields(base);
    expect(Object.hasOwn(fields, 'sizes118')).toBe(false);
    expect(fields.recipe).toBe(JSON.stringify([line('m-rosa', '1')]));
    expect(validateRecord('model', fields)).toBeNull();

    // Escritor v1.17: reconstruye variants con id, label, multiplier y recipe117, sin sizes118.
    const legacyVariants = JSON.parse(String(fields.variants)) as Variant[];
    const stripped = JSON.stringify(legacyVariants.map(({ id, label, multiplier, recipe117 }) => ({
      id, label, multiplier, ...(recipe117 !== undefined ? { recipe117 } : {}),
    })));
    const after = { ...fields, variants: stripped, name: 'Nombre legado', sizeName: 'Chico editado', active: false };
    const recovered = recoverSizes118Fields(fields, after);
    const recoveredVariants = JSON.parse(String(recovered.variants)) as Variant[];
    expect(recoveredVariants[0]?.sizes118).toEqual({
      version: 1,
      hidden: [{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }],
    });
    expect(recoveredVariants[0]?.recipe117).toEqual([line('m-rosa', '2')]);
    expect(recoveredVariants[1]?.recipe117).toEqual([line('m-rosa', '4')]);
    expect(recovered.name).toBe('Nombre legado');
    expect(recovered.sizeName).toBe('Chico editado');
    expect(recovered.active).toBe(false);
    expect(validateRecord('model', recovered as Fields)).toBeNull();

    // Un escrito v1.18 con lista vacía manda: desocultar es explícito.
    const explicitClear = JSON.stringify(applySizes118(legacyVariants, [], { explicit: true }));
    expect(recoverSizes118Fields(fields, { ...fields, variants: explicitClear }).variants).toBe(explicitClear);

    // Si el escritor legado borra todas las variantes con el base oculto, el base vuelve a estar visible.
    const baseOnlyHidden = modelRecord(
      applySizes118(variants(), [{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }, { kind: 'variant', id: 'v-base' }], { explicit: true }),
    );
    const baseFields = completeModelFields(baseOnlyHidden);
    const recoveredEmpty = recoverSizes118Fields(baseFields, { ...baseFields, variants: '[]' });
    expect(recoveredEmpty.variants).toBe('[]');
    expect(readSizes118(recoveredEmpty)).toEqual({ version: 1, hidden: [] });
  });

  it('rechaza el contrato todo oculto y las referencias inválidas al validar', () => {
    const model = modelRecord(variants());
    const allHidden = {
      ...completeModelFields(model),
      variants: JSON.stringify([
        {
          ...variants()[0]!,
          sizes118: {
            version: 1,
            hidden: [{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }, { kind: 'variant', id: 'v-base' }],
          },
        },
        variants()[1]!,
      ]),
    };
    expect(validateRecord('model', allHidden)).toBe('bad_fields:variants:sizes118');
    expect(validateRecord('model', {
      ...completeModelFields(model),
      variants: JSON.stringify([{ ...variants()[0]!, sizes118: { version: 1, hidden: [{ kind: 'variant', id: '' }] } }]),
    })).toMatch(/bad_fields:variants/);
    // v1.17 lee el contrato como clave extra en la variante y tolera el registro.
    expect(validateRecord('model', completeModelFields(model))).toBeNull();
  });
});
