import { describe, expect, it } from 'vitest';
import type { Material, Model } from '../src/domain/catalog';
import type { Factor } from '../src/domain/pricing';
import { inconsistentNumbers, linesFromModel, storedNumbers } from '../src/domain/quote';
import type { QuoteSnapshotLine } from '../src/domain/quote';
import { orderQuoteSnapshot } from '../src/domain/order';
import { validateRecord } from '../src/domain/dictionary';
import type { Fields } from '../src/protocol/types';

const materialU: Material = {
  id: 'U',
  name: 'Material U',
  kind: 'flor',
  synonyms: [],
  recipeUnit: 'tallo',
  packagePriceCents: 1001,
  unitsPerPackage: 3,
  applyFactor: true,
  active: true,
};

const materialP: Material = {
  id: 'P',
  name: 'Material P',
  kind: 'insumo',
  synonyms: [],
  recipeUnit: 'pieza',
  packagePriceCents: 527,
  unitsPerPackage: 1,
  applyFactor: true,
  active: true,
};

const materials = new Map<string, Material>([
  [materialU.id, materialU],
  [materialP.id, materialP],
]);

const model: Model = {
  id: 'modelo-paridad',
  name: 'Modelo de paridad',
  active: true,
  recipe: [
    { materialId: 'U', measure: 'unidad', qty: '1.25', alternatives: [] },
    { materialId: 'P', measure: 'paquete', qty: '0.375', alternatives: [] },
  ],
  variants: [
    { id: 'A', label: 'Variante A', multiplier: '1' },
    { id: 'B', label: 'Variante B', multiplier: '1.5' },
  ],
};

const referenceFactor: Factor = {
  id: 'ref',
  label: 'Base',
  multiplier: '2.4',
  isBase: true,
};

const factors: Factor[] = [referenceFactor];

function withAdjustment(generated: ReturnType<typeof linesFromModel>): QuoteSnapshotLine[] {
  const adjustment: QuoteSnapshotLine = {
    type: 'ajuste',
    amountCents: 215,
    applyFactor: false,
    label: 'Ajuste sin factor',
  };
  return [...generated, adjustment];
}

type QuoteCase = {
  variantId: 'A' | 'B';
  expectedQuantities: [string, string];
  finalPriceCents: number;
  costCents: number;
  referencePriceCents: number;
  effectiveFactor: string;
  referenceDelta: number;
};

const quoteCases: QuoteCase[] = [
  {
    variantId: 'A',
    expectedQuantities: ['1.25', '0.375'],
    finalPriceCents: 1555,
    costCents: 830,
    referencePriceCents: 1690,
    effectiveFactor: '2.1799',
    referenceDelta: +1,
  },
  {
    variantId: 'B',
    expectedQuantities: ['1.875', '0.5625'],
    finalPriceCents: 2222,
    costCents: 1137,
    referencePriceCents: 2428,
    effectiveFactor: '2.1766',
    referenceDelta: -1,
  },
];

describe('paridad de presupuestos por variante', () => {
  for (const quoteCase of quoteCases) {
    it(`calcula la variante ${quoteCase.variantId} con cantidades, costo, referencia y factor manual`, () => {
      const generated = linesFromModel(model, materials, quoteCase.variantId, false);
      expect(generated).toHaveLength(2);
      expect(generated[0]?.qty).toBe(quoteCase.expectedQuantities[0]);
      expect(generated[1]?.qty).toBe(quoteCase.expectedQuantities[1]);

      const lines = withAdjustment(generated);
      expect(lines).toHaveLength(3);
      expect(lines[2]).toEqual({
        type: 'ajuste',
        amountCents: 215,
        applyFactor: false,
        label: 'Ajuste sin factor',
      });

      const stored = storedNumbers(lines, factors, quoteCase.finalPriceCents);
      expect(stored.costCents).toBe(quoteCase.costCents);
      expect(stored.references).toHaveLength(1);
      expect(stored.references[0]?.priceCents).toBe(quoteCase.referencePriceCents);
      expect(stored.effectiveFactor).toBe(quoteCase.effectiveFactor);

      const consistent = inconsistentNumbers({
        lines,
        references: stored.references,
        costCents: stored.costCents,
        finalPriceCents: quoteCase.finalPriceCents,
        effectiveFactor: stored.effectiveFactor,
      });
      expect(consistent).toBeNull();

      // Límite: alterar un solo centavo de la referencia debe marcar 'references'.
      const alteredReferences = stored.references.map((reference, index) =>
        index === 0
          ? { ...reference, priceCents: reference.priceCents + quoteCase.referenceDelta }
          : reference,
      );

      expect(
        inconsistentNumbers({
          lines,
          references: alteredReferences,
          costCents: stored.costCents,
          finalPriceCents: quoteCase.finalPriceCents,
          effectiveFactor: stored.effectiveFactor,
        }),
      ).toBe('references');
    });
  }

  it('distingue precio ausente de precio cero en dictionary', () => {
    expect(
      validateRecord('material', {
        createdBy: 'synthetic',
        createdAt: '2026-01-02T12:00:00Z',
        name: 'Material de paridad',
        kind: 'flor',
        recipeUnit: 'tallo',
        unitsPerPackage: 3,
        applyFactor: true,
        active: true,
      }),
    ).toBe('bad_fields:packagePriceCents:obligatorio');

    expect(
      validateRecord('material', {
        createdBy: 'synthetic',
        createdAt: '2026-01-02T12:00:00Z',
        name: 'Material de paridad',
        kind: 'flor',
        recipeUnit: 'tallo',
        unitsPerPackage: 3,
        applyFactor: true,
        active: true,
        packagePriceCents: 0,
      }),
    ).toBeNull();
  });

  it('proyecta explícitamente la variante B aceptada sin simular selección', () => {
    const linesB = withAdjustment(linesFromModel(model, materials, 'B', false));
    const acceptedBQuote: Fields = {
      variantId: 'B',
      lines: JSON.stringify(linesB),
      finalPriceCents: 2222,
    };

    // Límite: se consulta A, pero la proyección usa la B aceptada explícitamente.
    const consultedA = withAdjustment(linesFromModel(model, materials, 'A', false));
    const projectedB = orderQuoteSnapshot(acceptedBQuote);

    expect(projectedB.variantId).toBe('B');
    expect(projectedB.lines).toBe(JSON.stringify(linesB));
    expect(projectedB.itemsCents).toBe(2222);

    const projectedA = orderQuoteSnapshot({
      variantId: 'A',
      lines: JSON.stringify(consultedA),
      finalPriceCents: 1555,
    });

    expect(projectedA.variantId).toBe('A');
    expect(projectedA.lines).toBe(JSON.stringify(consultedA));
    expect(projectedA.itemsCents).toBe(1555);
  });
});
