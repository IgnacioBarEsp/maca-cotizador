import { describe, expect, it } from 'vitest';
import { fromModel117, type Supply117 } from '../../../shared/src/domain/bouquet-size117';
import {
  assessPlatformCapture117,
  platformOrderFields117,
  startPlatformDelivery117,
  type PlatformDeliveryRules117,
} from '../../../shared/src/domain/platform-order117';
import type { Factor } from '../../../shared/src/domain/pricing';
import type { Catalog117 } from '../quote/openEditor117';
import { platformOrderDraftFromFields117, platformRecipes117 } from './usePlatformOrder117';

const FACTORS: Factor[] = [{ id: 'normal', label: 'Normal', multiplier: '2.5', isBase: true, isPromo: false }];
const SUPPLIES = new Map<string, Supply117>([
  ['mat-flor-ficticia', {
    id: 'mat-flor-ficticia',
    name: 'Rosa base ficticia',
    kind: 'flor',
    recipeUnit: 'tallo',
    packagePriceCents: 1200,
    unitsPerPackage: 10,
    applyFactor: true,
    active: true,
    synonyms: [],
    notes: '',
    createdAt: '2026-12-01T00:00:00Z',
    createdBy: 'uid-ficticio',
  } as unknown as Supply117],
]);
const RULES: PlatformDeliveryRules117 = {
  leadHours: 0,
  delivery: {
    shifts: [{ id: 's1', label: 'Turno 1', start: '11:00', end: '14:00', weekdays: [0, 1, 2, 3, 4, 5, 6] }],
    zones: [{ id: 'z1', name: 'Centro', suggestedCents: 0 }],
    noDeliveryDates: [],
  },
};

function modelo(patch: Record<string, unknown> = {}) {
  return {
    id: 'modelo-base-ficticio',
    name: 'Ramo base ficticio',
    description: 'Ramo ficticio de prueba',
    recipe: [{ materialId: 'mat-flor-ficticia', measure: 'unidad', qty: '4', alternatives: [] }],
    variants: [],
    active: true,
    favorite: false,
    ...patch,
  };
}

function catalogo(models: ReturnType<typeof modelo>[]): Catalog117 {
  const bouquets = models.map((model) => fromModel117(model as never));
  return {
    key: 'catalogo-ficticio',
    data: {
      workshop: 'taller-ficticio',
      sessionKey: 'sesion-ficticia',
      bouquets,
      supplies: SUPPLIES,
      factors: FACTORS,
      season: false,
      sales: [],
    },
  } as unknown as Catalog117;
}

describe('#657 · recetas de plataforma incluyen el tamaño base vendible', () => {
  it('ofrece el ramo base aunque variants=[] y lo puede cobrar con el importe acordado', () => {
    const recipes = platformRecipes117(catalogo([modelo()]));
    expect(recipes).toHaveLength(1);
    expect(recipes[0]).toMatchObject({
      id: 'modelo-base-ficticio:',
      modelId: 'modelo-base-ficticio',
      sizeId: null,
      name: 'Ramo base ficticio',
      size: 'Normal',
    });
    expect(recipes[0]!.amountCents).toBeGreaterThan(0);
    expect(recipes[0]!.lines.length).toBeGreaterThan(0);
    expect(recipes[0]!.snapshotLines.length).toBeGreaterThan(0);
  });

  it('conserva variantes explícitas (incluida id literal base) y descarta ramos inactivos (negativo)', () => {
    const recipes = platformRecipes117(catalogo([
      modelo({ variants: [{ id: 'grande', label: 'Grande', multiplier: '1.5' }] }),
      modelo({ id: 'modelo-inactivo', name: 'Ramo inactivo ficticio', active: false }),
    ]));
    expect(recipes.map((recipe) => recipe.id)).toEqual([
      'modelo-base-ficticio:',
      'modelo-base-ficticio:grande',
    ]);
    expect(recipes.map((recipe) => recipe.sizeId)).toEqual([null, 'grande']);

    const conBaseLiteral = platformRecipes117(catalogo([
      modelo({ variants: [{ id: 'base', label: 'Variante base ficticia', multiplier: '1.5' }] }),
    ]));
    expect(conBaseLiteral.map((recipe) => recipe.id)).toEqual([
      'modelo-base-ficticio:',
      'modelo-base-ficticio:base',
    ]);
    expect(conBaseLiteral.map((recipe) => recipe.sizeId)).toEqual([null, 'base']);
  });

  it('conserva Solo para el taller al hidratar el borrador desde deliveryJob117', () => {
    const recipe = platformRecipes117(catalogo([modelo()]))[0]!;
    const start = startPlatformDelivery117(RULES, '2026-12-20T18:00:00Z');
    const capture = {
      ...start,
      description: recipe.name,
      lines: recipe.snapshotLines,
      modelId: recipe.modelId,
      amount: '450.00',
      buyer: 'Compradora Ficticia',
      reference: 'PLT-FICTICIO-1',
      job: 'Nota interna ficticia',
    };
    const assessment = assessPlatformCapture117(capture, RULES, '2026-12-20T18:00:00Z');
    expect(assessment.error).toBe('');
    const fields = platformOrderFields117(capture, assessment, 'uid-ficticio', '2026-12-20T18:00:00Z');
    expect(fields.deliveryJob117).toBe('Nota interna ficticia');
    const draft = platformOrderDraftFromFields117(fields, {
      rules: RULES,
      recipes: [recipe],
      scope: { account: 'uid-ficticio', workshop: 'taller-ficticio', session: 'sesion-ficticia' },
    });
    expect(draft?.delivery.job).toBe('Nota interna ficticia');
    expect(draft?.recipe?.id).toBe('modelo-base-ficticio:');
  });
});
