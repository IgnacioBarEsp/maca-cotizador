import { describe, expect, it } from 'vitest';
import { optionLines117 } from './readEditor117';

type Rows117 = Parameters<typeof optionLines117>[0];
type QuoteMaterialLine = NonNullable<Rows117[number]['line']>;

function line(overrides: Partial<QuoteMaterialLine> = {}): QuoteMaterialLine {
  const base: QuoteMaterialLine = {
    type: 'material',
    materialId: 'rosa',
    kind: 'flor',
    seasonApplied: false,
    applyFactor: true,
    name: 'Ramo de rosas',
    measure: 'unidad',
    recipeUnit: 'caja',
    qty: '2',
    packagePriceCents: 26400,
    unitsPerPackage: 12,
  };
  return { ...base, ...overrides };
}

function rows(...items: QuoteMaterialLine[]): Rows117 {
  return items.map((item, index) => ({
    id: `row-${index + 1}`,
    line: item,
  })) as unknown as Rows117;
}

describe('optionLines117', () => {
  it('keeps the original name and shows two presentations with their exact units', () => {
    const result = optionLines117(
      rows(
        line({
          presentationLabel: 'Grande',
          presentationSize: '50 cm',
          recipeUnit: 'caja',
          qty: '2',
        }),
        line({
          presentationLabel: 'Pequeño',
          presentationSize: '30 cm',
          recipeUnit: 'pieza',
          qty: '1',
          packagePriceCents: 13200,
        }),
      ),
    );

    expect(result).not.toBeNull();
    expect(result).toEqual([
      {
        id: 'row-1',
        name: 'Ramo de rosas · Grande · 50 cm',
        qty: '2',
        detail: '$22 / caja · $44',
        recipeName: 'Ramo de rosas',
        recipeDetail: '$22 / caja · Grande · 50 cm · $44',
      },
      {
        id: 'row-2',
        name: 'Ramo de rosas · Pequeño · 30 cm',
        qty: '1',
        detail: '$11 / pieza · $11',
        recipeName: 'Ramo de rosas',
        recipeDetail: '$11 / pieza · Pequeño · 30 cm · $11',
      },
    ]);
  });

  it('does not duplicate a presentation label or size', () => {
    const result = optionLines117(
      rows(
        line({
          presentationLabel: 'Grande',
          presentationSize: 'Grande',
          recipeUnit: 'caja',
        }),
        line({
          presentationLabel: 'caja',
          presentationSize: 'Grande',
          recipeUnit: 'caja',
        }),
      ),
    );

    expect(result).toEqual([
      {
        id: 'row-1',
        name: 'Ramo de rosas · Grande',
        qty: '2',
        detail: '$22 / caja · $44',
        recipeName: 'Ramo de rosas',
        recipeDetail: '$22 / caja · Grande · $44',
      },
      {
        id: 'row-2',
        name: 'Ramo de rosas · caja · Grande',
        qty: '2',
        detail: '$22 / caja · $44',
        recipeName: 'Ramo de rosas',
        recipeDetail: '$22 / caja · Grande · $44',
      },
    ]);
  });

  it('keeps color and avoids repeating the recipe label', () => {
    const result = optionLines117(
      rows(
        line({
          name: 'Rosa',
          colorLabel: 'Roja',
          presentationLabel: 'Bolsa',
          presentationSize: '10',
          recipeUnit: 'caja',
        }),
      ),
    );

    expect(result).toEqual([
      {
        id: 'row-1',
        name: 'Rosa · Roja · Bolsa · 10',
        qty: '2',
        detail: '$22 / caja · $44',
        recipeName: 'Rosa · Roja',
        recipeDetail: '$22 / caja · Bolsa · 10 · $44',
      },
    ]);
  });

  it('distinguishes presentations with the same label and different size', () => {
    const result = optionLines117(
      rows(
        line({
          presentationLabel: 'Bolsa',
          presentationSize: '10',
        }),
        line({
          presentationLabel: 'Bolsa',
          presentationSize: '20',
        }),
      ),
    );

    expect(result).toEqual([
      {
        id: 'row-1',
        name: 'Ramo de rosas · Bolsa · 10',
        qty: '2',
        detail: '$22 / caja · $44',
        recipeName: 'Ramo de rosas',
        recipeDetail: '$22 / caja · Bolsa · 10 · $44',
      },
      {
        id: 'row-2',
        name: 'Ramo de rosas · Bolsa · 20',
        qty: '2',
        detail: '$22 / caja · $44',
        recipeName: 'Ramo de rosas',
        recipeDetail: '$22 / caja · Bolsa · 20 · $44',
      },
    ]);
  });

  it('preserves legacy rows without presentation fields', () => {
    const result = optionLines117(
      rows(
        line({
          colorLabel: 'Rojo',
          recipeUnit: 'caja',
          qty: '2',
        }),
      ),
    );

    expect(result).toEqual([
      {
        id: 'row-1',
        name: 'Ramo de rosas · Rojo',
        qty: '2',
        detail: '$22 / caja · $44',
      },
    ]);
  });
});
