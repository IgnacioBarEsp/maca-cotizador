// Lote 4 · P4 «Ajustar la cotización» (P-50): lo que dice el editor, con datos ficticios.
import { describe, expect, it } from 'vitest';
import { recoverQuoteDraft } from '../quote/repository';
import {
  chosenReference, counterDeposit, editorFooter, gainLine, lineQuantity, lineSubtotal, lineUnitPrice, manualPriceNote, seasonAvailable,
  tariffChips, tariffName, type MaterialLine,
} from './quoteEditorView';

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
  it('nombra el porcentaje real del multiplicador, no el nombre guardado', () => {
    const chips = tariffChips(draft(104000));
    expect(chips.map((chip) => [chip.name, chip.price])).toEqual([
      ['Al 100 %', '$1,040.00'], ['Al 69 %', '$720.00'], ['Al 67 %', '$700.00'],
    ]);
    expect(chips.map((chip) => chip.selected)).toEqual([true, false, false]);
  });

  it('un nombre libre o una promoción conservan su nombre, con mayúscula', () => {
    expect(tariffName({ label: 'mayoreo', multiplier: '1.8' }, { multiplier: '2.6' })).toBe('Mayoreo');
    expect(tariffName({ label: '50 %', multiplier: '1.3', isPromo: true }, { multiplier: '2.6' })).toBe('Al 50 %');
    expect(tariffName({ label: 'Promo Madres', multiplier: '1.3', isPromo: true }, { multiplier: '2.6' })).toBe('Promo Madres');
  });

  it('un precio escrito a mano no marca ningún chip y dice la regla al 100 %', () => {
    const typed = draft(98000);
    expect(tariffChips(typed).some((chip) => chip.selected)).toBe(false);
    expect(chosenReference(typed)).toBeNull();
    expect(manualPriceNote(typed)).toBe('Precio ajustado a mano (regla al 100 %: $1,040.00)');
    expect(manualPriceNote(draft(104000))).toBeNull();
    expect(manualPriceNote(draft(null))).toBeNull();
  });
});

describe('ganancia y anticipo', () => {
  it('«Te cuesta $400.00 · ganas $640.00» y la pérdida con su palabra', () => {
    expect(gainLine(draft(104000))).toEqual({ cost: '$400.00', verb: 'ganas', amount: '$640.00', loss: false });
    expect(gainLine(draft(36000))).toEqual({ cost: '$400.00', verb: 'pierdes', amount: '$40.00', loss: true });
    expect(gainLine(draft(null))).toBeNull();
  });

  it('el anticipo de mostrador sale del porcentaje del taller, redondeado a la mitad hacia arriba', () => {
    expect(counterDeposit(104000, 50)).toEqual({ percent: 50, amount: '$520.00', cents: 52000 });
    expect(counterDeposit(104001, 50)?.amount).toBe('$520.01');
    expect(counterDeposit(104000, 0)).toBeNull();
    expect(counterDeposit(null, 50)).toBeNull();
  });

  it('el pie dice el precio con la ganancia, o con el anticipo en mostrador; nunca un signo menos', () => {
    expect(editorFooter(draft(104000), false, 50)).toEqual({ figure: '$1,040.00', detail: 'Ganas $640.00', tone: 'salvia' });
    expect(editorFooter(draft(36000), false, 50)).toEqual({ figure: '$360.00', detail: 'Pierdes $40.00', tone: 'terracota' });
    expect(editorFooter(draft(104000), true, 50)).toEqual({ figure: '$1,040.00', detail: 'Anticipo $520.00', tone: 'meta' });
    expect(editorFooter(draft(104000), true, 0).detail).toBeNull();
    expect(JSON.stringify(editorFooter(draft(36000), false, 50))).not.toContain('-$');
  });
});

describe('receta', () => {
  it('precio por unidad, cantidad y subtotal de cada renglón', () => {
    expect(lineUnitPrice(ROSA)).toBe('$100.00 el tallo');
    expect(lineSubtotal(ROSA)).toBe('4 tallos · $400.00');
    expect(lineQuantity({ ...ROSA, qty: '1' })).toBe('1 tallo');
    const paquete: MaterialLine = { ...ROSA, measure: 'paquete', qty: '0.5', packagePriceCents: 12000, unitsPerPackage: 10, seasonApplied: true };
    expect(lineUnitPrice(paquete)).toBe('$120.00 el paquete · temporada');
    expect(lineSubtotal(paquete)).toBe('0.5 paquete · $60.00');
  });

  it('el interruptor de temporada solo aparece si algún insumo activo tiene precio de temporada', () => {
    expect(seasonAvailable(false, [{ active: true, seasonPriceCents: null }])).toBe(false);
    expect(seasonAvailable(false, [{ active: false, seasonPriceCents: 900 }])).toBe(false);
    expect(seasonAvailable(false, [{ active: true, seasonPriceCents: 900 }])).toBe(true);
    // Encendido, se queda para poder apagarlo aunque el insumo ya no tenga precio de temporada.
    expect(seasonAvailable(true, [])).toBe(true);
  });
});
