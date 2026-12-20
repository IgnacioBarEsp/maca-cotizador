import { describe, expect, it, vi } from 'vitest';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import type {
  Binding117,
  Catalog117,
} from './openEditor117';
import { read117 } from './readEditor117';
import { chooseBudget117, chooseHome117 } from './chooseEditor117';
import {
  workshopCatalog117,
  type Workshop117,
} from './workshopCatalog117';
import { lineFromMaterial } from '../../../shared/src/domain/quote';
import {
  budgetChoice117,
  budgetView117,
  type BudgetAction117,
} from '../ui/budgetPanel117';

type Fields = Record<string, string | boolean | number | null>;

const AUTHOR = 'synthetic-author';
const CREATED_AT = '2026-01-01T00:00:00.000Z';
const WORKSHOP = 'taller';
const SESSION = 'sesion-1';
const CATALOG_KEY = 'catalogo-1';
const MATERIAL_ID = 'rosa';
const MODEL_ID = 'ramo';

const DRAFT: Parameters<typeof read117>[3] = {
  job: 'job',
  clientName: null,
  channel: 'chat',
  channels: ['chat'],
};

const SCOPE: Scope117 = {
  workshop: WORKSHOP,
  session: SESSION,
  proposal: 'prop-1',
  option: 'opt-1',
  revision: 0,
};

const record = (
  entity: LocalRecord['entity'],
  id: string,
  fields: Fields,
): LocalRecord => ({
  entity,
  id,
  revision: 0,
  lastOpId: null,
  updatedBy: null,
  seq: 0,
  deleted: false,
  fields: {
    createdBy: AUTHOR,
    createdAt: CREATED_AT,
    ...fields,
  },
});

const settingFields = (): Fields => ({
  factors: JSON.stringify([
    { id: 'base', label: 'Base', multiplier: '2.6', isBase: true },
    { id: 'low', label: 'Low', multiplier: '1.75', isBase: false },
  ]),
  depositPercent: 20,
  leadTimeHours: 24,
  shifts: JSON.stringify([
    { id: 'day', label: 'Day', start: '08:00', end: '18:00', weekdays: [1] },
  ]),
  cancelWindowHours: 24,
  settleBeforeShipping: true,
  retentionClientMonths: 12,
  retentionRecipientDays: 30,
  retentionOpenQuoteDays: 90,
});

const materialFields = (presentationPriceCents: number | null = 400): Fields => ({
  name: 'Rosa',
  kind: 'flor',
  recipeUnit: 'pieza',
  packagePriceCents: 300,
  unitsPerPackage: 1,
  applyFactor: true,
  active: true,
  synonyms: JSON.stringify([]),
  notes: 'synthetic-notes',
  photoKey: 'synthetic-photo',
  presentations: JSON.stringify([
    {
      id: 'pack',
      label: 'Pack',
      unitsPerPackage: 2,
      packagePriceCents: presentationPriceCents,
      active: true,
    },
  ]),
});

const modelFields = (): Fields => ({
  name: 'Ramo',
  active: true,
  recipe: JSON.stringify([
    {
      materialId: MATERIAL_ID,
      presentationId: 'pack',
      measure: 'unidad',
      qty: '2',
      alternatives: [],
    },
  ]),
  variants: JSON.stringify([
    { id: 'big', label: 'Grande', multiplier: '2' },
  ]),
});

const baseRecords = (): LocalRecord[] => [
  record('setting', 'global', settingFields()),
  record('material', MATERIAL_ID, materialFields()),
  record('model', MODEL_ID, modelFields()),
];

const baseHost = (
  sales: Workshop117['sales'] = [],
): Workshop117 => ({
  workshop: WORKSHOP,
  session: SESSION,
  key: CATALOG_KEY,
  dateLabel: 'Sintetico',
  save: 'local',
  season: false,
  feed: {
    today: [],
    drafts: [],
    waiting: [],
    review: [],
    pending: 0,
  },
  sales,
});

const requireCatalog = (
  records: readonly LocalRecord[],
  host: Workshop117 = baseHost(),
): Catalog117 => {
  const catalog = workshopCatalog117(records, host);
  expect(catalog).not.toBeNull();
  if (catalog === null) throw new Error('catalog expected');
  return catalog;
};

const requireBinding = (binding: Binding117 | null): Binding117 => {
  expect(binding).not.toBeNull();
  if (binding === null) throw new Error('binding expected');
  return binding;
};


const findBigOffer = (view: ReturnType<typeof budgetView117>) =>
  view.fits.find((fit) => fit.sizeId === 'big');

const bigAction = (ctx: Catalog117): BudgetAction117 => {
  const offer = findBigOffer(budgetView117(ctx.data, '15'));
  expect(offer).toBeDefined();
  if (offer === undefined) throw new Error('big offer expected');
  const action = budgetChoice117(ctx.data, '15', offer);
  expect(action).not.toBeNull();
  if (action === null) throw new Error('budget action expected');
  return action;
};

const editorFor = (
  binding: Binding117,
  ctx: Catalog117,
) => read117(binding, ctx, binding.pair.scope, DRAFT);

it('lineFromMaterial', () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2026-12-21T05:30:00Z'));
    const rows = baseRecords().map((row) =>
      row.entity === 'material' && row.id === MATERIAL_ID
        ? {
            ...row,
            fields: {
              ...row.fields,
              recipeUnit: 'caja',
              family: 'Rosa',
              seasonPriceCents: 700,
              seasonUntil117: '2026-12-20',
            },
          }
        : row,
    );
    const supply = requireCatalog(rows).data.supplies.get(MATERIAL_ID);
    expect(supply).toBeDefined();
    if (supply === undefined) throw new Error('supply expected');
    expect(supply).toMatchObject({ family: 'Rosa' });
    const line = lineFromMaterial(supply, 'unidad', '1', false);
    expect(line.packagePriceCents).toBe(700);
    expect(line.seasonApplied).toBe(true);

    vi.setSystemTime(new Date('2026-12-21T06:05:00Z'));
    expect(lineFromMaterial(supply, 'unidad', '1', false).packagePriceCents).toBe(300);
    const nextSupply = requireCatalog(rows).data.supplies.get(MATERIAL_ID);
    expect(nextSupply).toBeDefined();
    if (nextSupply === undefined) throw new Error('supply expected');
    const nextLine = lineFromMaterial(nextSupply, 'unidad', '1', false);
    expect(nextLine.packagePriceCents).toBe(300);
    expect(line.packagePriceCents).toBe(700);

    const invalidRows = rows.map((row) =>
      row.entity === 'material' && row.id === MATERIAL_ID
        ? { ...row, fields: { ...row.fields, seasonUntil117: '2026-02-30' } }
        : row,
    );
    expect(workshopCatalog117(invalidRows, baseHost())).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

describe('workshopCatalog117', () => {
  it('builds the catalog, filters foreign sales and leaks no local fields', () => {
    const sales: Workshop117['sales'] = [
      {
        workshop: WORKSHOP,
        acceptedAtMs: 1000,
        cancelled: false,
        gift: false,
        options: [
          {
            accepted: true,
            modelId: MODEL_ID,
            sizeId: 'big',
            priceCents: 1500,
          },
        ],
      },
      {
        workshop: 'ajeno',
        acceptedAtMs: 2000,
        cancelled: false,
        gift: false,
        options: [],
      },
    ];
    const ctx = requireCatalog(baseRecords(), baseHost(sales));
    expect(ctx.key).toBe(CATALOG_KEY);
    expect(ctx.data.workshop).toBe(WORKSHOP);
    expect(ctx.data.sales).toHaveLength(1);
    expect(ctx.data.sales[0]?.workshop).toBe(WORKSHOP);
    const serialized = JSON.stringify({
      catalog: ctx,
      supplies: [...ctx.data.supplies.values()],
    });
    expect(serialized).not.toContain(AUTHOR);
    expect(serialized).not.toContain('synthetic-notes');
    expect(serialized).not.toContain('synthetic-photo');
    expect(serialized).not.toContain('lastOpId');
    expect(serialized).not.toContain('updatedBy');
  });

  it('conserva unidad propia de la presentación y decoración al convertir el catálogo (#607)', () => {
    const legacy = requireCatalog(baseRecords());
    const oldSupply = legacy.data.supplies.get(MATERIAL_ID)!;
    expect(oldSupply.presentations?.[0]).not.toHaveProperty('recipeUnit');
    expect(oldSupply).toMatchObject({ icon: null, color: null });
    expect(lineFromMaterial(oldSupply, 'unidad', '1', false, null, 'pack').recipeUnit).toBe('pieza');

    const records = baseRecords();
    const material = records.find((item) => item.entity === 'material' && item.id === MATERIAL_ID);
    if (material === undefined) throw new Error('material expected');
    material.fields = {
      ...material.fields,
      icon: 'flor',
      color: '#AABBCC',
      presentations: JSON.stringify([{
        id: 'pack', label: 'Pack', unitsPerPackage: 2, packagePriceCents: 400, active: true, recipeUnit: 'caja',
      }]),
    };
    const ctx = requireCatalog(records);
    const supply = ctx.data.supplies.get(MATERIAL_ID)!;
    expect(supply).toMatchObject({ icon: 'flor', color: '#AABBCC' });
    expect(supply.presentations?.[0]).toMatchObject({ id: 'pack', recipeUnit: 'caja' });
    expect(lineFromMaterial(supply, 'unidad', '1', false, null, 'pack')).toMatchObject({
      recipeUnit: 'caja', presentationId: 'pack', unitsPerPackage: 2, packagePriceCents: 400,
    });
  });

  it('isolates converted data from later source mutations', () => {
    const records = baseRecords();
    const ctx = requireCatalog(records);
    const before = JSON.stringify(ctx);
    const material = records.find(
      (item) => item.entity === 'material' && item.id === MATERIAL_ID,
    );
    if (material === undefined) throw new Error('material expected');
    material.fields.name = 'Mutado';
    material.fields.presentations = '[]';
    material.deleted = true;
    records.push(record('model', 'otro', modelFields()));
    expect(JSON.stringify(ctx)).toBe(before);
    const supply = ctx.data.supplies.get(MATERIAL_ID)!;
    expect(supply?.name).toBe('Rosa');
    expect(supply?.presentations?.[0]?.packagePriceCents).toBe(400);
    expect(
      findBigOffer(budgetView117(ctx.data, '15'))?.suggestedCents,
    ).toBe(1500);
    expect(Object.isFrozen(ctx)).toBe(true);
    expect(Object.isFrozen(ctx.data)).toBe(true);
  });

  it('rejects missing settings and duplicate models', () => {
    const withoutSetting = baseRecords().filter(
      (item) => item.entity !== 'setting',
    );
    expect(workshopCatalog117(withoutSetting, baseHost())).toBeNull();
    const duplicate = baseRecords();
    duplicate.push(record('model', MODEL_ID, modelFields()));
    expect(workshopCatalog117(duplicate, baseHost())).toBeNull();
  });

  it('does not offer a deleted model', () => {
    const records = baseRecords();
    const model = records.find(
      (item) => item.entity === 'model' && item.id === MODEL_ID,
    );
    if (model === undefined) throw new Error('model expected');
    model.deleted = true;
    const ctx = requireCatalog(records);
    expect(findBigOffer(budgetView117(ctx.data, '15'))).toBeUndefined();
  });

  it('rejects duplicate model size ids', () => {
    const records = baseRecords();
    const model = records.find(
      (item) => item.entity === 'model' && item.id === MODEL_ID,
    );
    if (model === undefined) throw new Error('model expected');
    model.fields.variants = JSON.stringify([
      { id: 'big', label: 'Grande', multiplier: '2' },
      { id: 'big', label: 'Grande bis', multiplier: '2' },
    ]);
    expect(workshopCatalog117(records, baseHost())).toBeNull();
  });
});

describe('chooseEditor117 and read117', () => {
  it('opens the big bouquet with cost 800 and final 1500', () => {
    const ctx = requireCatalog(baseRecords());
    const action = bigAction(ctx);
    const binding = requireBinding(
      chooseBudget117(ctx, ctx, SCOPE, action),
    );
    const editor = editorFor(binding, ctx);
    expect(editor).not.toBeNull();
    if (editor === null) throw new Error('editor expected');
    expect(editor.options[0]).toBeDefined();
    expect(editor.options[0]!.cost).toBe(800);
    expect(editor.options[0]!.final).toBe(1500);
  });

  it('opens the home base bouquet with cost 400 and final 1040', () => {
    const ctx = requireCatalog(baseRecords());
    const binding = requireBinding(
      chooseHome117(ctx, ctx, SCOPE, {
        kind: 'bouquet',
        id: MODEL_ID,
        sizeId: null,
      }),
    );
    const editor = editorFor(binding, ctx);
    expect(editor).not.toBeNull();
    if (editor === null) throw new Error('editor expected');
    expect(editor.options[0]).toBeDefined();
    expect(editor.options[0]!.cost).toBe(400);
    expect(editor.options[0]!.final).toBe(1040);
  });

  it('starts a 1500 budget with empty rows', () => {
    const ctx = requireCatalog(baseRecords());
    const binding = requireBinding(
      chooseBudget117(ctx, ctx, SCOPE, {
        kind: 'start',
        workshop: WORKSHOP,
        amountCents: 1500,
      }),
    );
    expect(editorFor(binding, ctx)).not.toBeNull();
    expect(binding.pair.budget).toBe(1500);
    expect(binding.pair.parts[0]!.recipe.rows).toEqual([]);
  });

  it('rejects stale shown, mismatched scope and forged prices', () => {
    const ctx = requireCatalog(baseRecords());
    const stale = { ...ctx };
    const homePick = {
      kind: 'bouquet' as const,
      id: MODEL_ID,
      sizeId: null,
    };
    const start = {
      kind: 'start' as const,
      workshop: WORKSHOP,
      amountCents: 1500,
    };
    expect(chooseHome117(ctx, stale, SCOPE, homePick)).toBeNull();
    expect(chooseBudget117(ctx, stale, SCOPE, start)).toBeNull();
    expect(
      chooseHome117(ctx, ctx, { ...SCOPE, workshop: 'otro' }, homePick),
    ).toBeNull();
    expect(
      chooseHome117(ctx, ctx, { ...SCOPE, session: 'otra' }, homePick),
    ).toBeNull();
    expect(
      chooseBudget117(ctx, ctx, { ...SCOPE, workshop: 'otro' }, start),
    ).toBeNull();
    expect(
      chooseBudget117(ctx, ctx, { ...SCOPE, session: 'otra' }, start),
    ).toBeNull();
    expect(
      chooseBudget117(ctx, ctx, { ...SCOPE, revision: 1 }, start),
    ).toBeNull();
    const action = bigAction(ctx);
    if (action.kind !== 'bouquet') throw new Error('bouquet action expected');
    const forged: BudgetAction117 = {
      ...action,
      priceCents: action.priceCents + 1,
    };
    expect(chooseBudget117(ctx, ctx, SCOPE, forged)).toBeNull();
  });

  it('blocks selection when a presentation price is pending', () => {
    const records = baseRecords();
    const material = records.find(
      (item) => item.entity === 'material' && item.id === MATERIAL_ID,
    );
    if (material === undefined) throw new Error('material expected');
    material.fields = {
      createdBy: AUTHOR,
      createdAt: CREATED_AT,
      ...materialFields(null),
    };
    const ctx = workshopCatalog117(records, baseHost());
    expect(ctx).not.toBeNull();
    if (ctx === null) throw new Error('catalog expected');
    const pendingBinding = chooseHome117(ctx, ctx, SCOPE, {
      kind: 'bouquet',
      id: MODEL_ID,
      sizeId: 'big',
    });
    const blockedHome =
      pendingBinding === null ||
      editorFor(pendingBinding, ctx) === null;
    expect(blockedHome).toBe(true);
    const offer = findBigOffer(budgetView117(ctx.data, '15'));
    if (offer !== undefined) {
      const action = budgetChoice117(ctx.data, '15', offer);
      const blockedBudget =
        action === null || chooseBudget117(ctx, ctx, SCOPE, action) === null;
      expect(blockedBudget).toBe(true);
    } else {
      expect(offer).toBeUndefined();
    }
  });
});
