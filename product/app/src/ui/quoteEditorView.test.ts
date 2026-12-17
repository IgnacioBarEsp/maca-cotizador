// Lote 4 · P4 «Ajustar la cotización» (P-50): lo que dice el editor, con datos ficticios.
import { describe, expect, it } from 'vitest';
import { recoverQuoteDraft } from '../quote/repository';
import { chosenReference, gainLine, lineQuantity, seasonAvailable, tariffChips, tariffName, type MaterialLine } from './quoteEditorView';

// Seed of the workshop: ×2.6, ×1.8 and ×1.75, saved with the old names «80 %» and «75 %» (V5).
const FACTORS = [
  { id: 'f100', label: '100 %', multiplier: '2.6', isBase: true },
  { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false },
  { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false },
];

const ROSA: MaterialLine = {
  type: 'material', materialId: 'rosa', name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', measure: 'unidad', qty: '4',
  packagePriceCents: 10000, unitsPerPackage: 1, applyFactor: true, seasonApplied: false, note: null,
};

function draft(finalPriceCents: number | null, lines: MaterialLine[] = [ROSA], factors = FACTORS) {
  return recoverQuoteDraft({ entry: 'modelo', modelId: null, variantId: null, clientId: null, title: 'Ramo Luna', lines, finalPriceCents }, factors, 'independent');
}

describe('tarifas en chips (P4 A)', () => {
  it('usa el nombre que les da la florista; un precio que ella cambió conserva el suyo', () => {
    const chips = tariffChips(draft(104000));
    expect(chips.map((chip) => [chip.name, chip.price])).toEqual([
      ['100\u00a0%', '$1,040.00'], ['80\u00a0%', '$720.00'], ['75\u00a0%', '$700.00'],
    ]);
    expect(chips.map((chip) => chip.selected)).toEqual([true, false, false]);
    // Los datos guardados pueden traer ya el nombre calculado: el ×1.8 de siempre sigue siendo su «80 %».
    expect(tariffName({ factorId: 'f80', label: 'Al 69 %', multiplier: '1.80' })).toBe('80\u00a0%');
    expect(tariffName({ factorId: 'f80', label: 'Al 73 %', multiplier: '1.9' })).toBe('Al 73\u00a0%');
  });

  it('un nombre libre o una promoción conservan su nombre, con mayúscula', () => {
    expect(tariffName({ factorId: 'm', label: 'mayoreo', multiplier: '1.8' })).toBe('Mayoreo');
    expect(tariffName({ factorId: 'p', label: '50 %', multiplier: '1.3', isPromo: true })).toBe('Al 50 %');
    expect(tariffName({ factorId: 'p', label: 'Promo Madres', multiplier: '1.3', isPromo: true })).toBe('Promo Madres');
  });

  it('un precio escrito a mano no marca ningún chip', () => {
    const typed = draft(98000);
    expect(tariffChips(typed).some((chip) => chip.selected)).toBe(false);
    expect(chosenReference(typed)).toBeNull();
  });
});

describe('ganancia y anticipo', () => {
  it('«Te cuesta $400.00 · tu ganancia: $640.00» y la pérdida con su palabra', () => {
    expect(gainLine(draft(104000))).toEqual({ cost: '$400.00', verb: 'tu ganancia:', amount: '$640.00', loss: false });
    expect(gainLine(draft(36000))).toEqual({ cost: '$400.00', verb: 'pierdes', amount: '$40.00', loss: true });
    expect(gainLine(draft(null))).toBeNull();
  });

});

describe('receta', () => {
  it('la cantidad con su palabra', () => {
    expect(lineQuantity(ROSA)).toBe('4 tallos');
    expect(lineQuantity({ ...ROSA, qty: '1' })).toBe('1 tallo');
    expect(lineQuantity({ ...ROSA, measure: 'paquete', qty: '0.5' })).toBe('0.5 paquete');
  });

  it('el interruptor de temporada solo aparece si algún insumo activo tiene precio de temporada', () => {
    expect(seasonAvailable(false, [{ active: true, seasonPriceCents: null }])).toBe(false);
    expect(seasonAvailable(false, [{ active: false, seasonPriceCents: 900 }])).toBe(false);
    expect(seasonAvailable(false, [{ active: true, seasonPriceCents: 900 }])).toBe(true);
    // Encendido, se queda para poder apagarlo aunque el insumo ya no tenga precio de temporada.
    expect(seasonAvailable(true, [])).toBe(true);
  });

  it('el interruptor de temporada respeta la presentación seleccionada', () => {
    const rosaConCaja = { id: 'rosa', active: true, seasonPriceCents: null, presentations: [{ id: 'p1', label: 'Caja', active: true, unitsPerPackage: 10, packagePriceCents: 10000, seasonPriceCents: 12500 }] };
    expect(seasonAvailable(false, [rosaConCaja], [ROSA])).toBe(false);
    expect(seasonAvailable(false, [rosaConCaja], [{ ...ROSA, presentationId: 'p1' }])).toBe(true);
    const cajaSinTemporada = { ...rosaConCaja, presentations: [{ ...rosaConCaja.presentations[0]!, seasonPriceCents: null }] };
    expect(seasonAvailable(false, [cajaSinTemporada], [{ ...ROSA, presentationId: 'p1' }])).toBe(false);
  });
});
