import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STEPPER_INVALID_WORD, stepperLabel, stepperUnitText, stepperUnreadable } from './stepperState';

// Re-revisión 4 en la nube, nit 6 (#49): an unreadable quantity was marked only by the red of the number. Now the
// word under the number changes and a screen reader hears it, so color is never the only cue (WCAG 1.4.1).
describe('cantidad que no se entiende en el Stepper (re-revisión 4, nit 6)', () => {
  it('debajo del número dice «revisa» en lugar de la unidad, y vuelve a la unidad cuando se entiende', () => {
    expect(STEPPER_INVALID_WORD).toBe('revisa');
    expect(stepperUnitText('tallos', true)).toBe('revisa');
    expect(stepperUnitText('tallos', false)).toBe('tallos');
  });

  it('el lector de pantalla oye que la cantidad no se entiende', () => {
    expect(stepperLabel('Rosa roja', 'tallos', false)).toBe('Cantidad de Rosa roja en tallos');
    expect(stepperLabel('Rosa roja', 'tallos', true)).toBe('Cantidad de Rosa roja en tallos, no se entiende. Escribe un número, como 2 o 1.5.');
  });

  it('el Stepper de kit.tsx usa los dos textos y marca aria-invalid', () => {
    const kit = readFileSync(join(__dirname, 'kit.tsx'), 'utf8');
    const stepper = kit.slice(kit.indexOf('export function Stepper('), kit.indexOf('export function RecipeRow('));
    expect(stepper).toContain('const unreadable = stepperUnreadable(value, invalid === true);');
    expect(stepper).toContain('accessibilityLabel={stepperLabel(name, unit, unreadable)}');
    expect(stepper).toContain('aria-invalid={unreadable}');
    expect(stepper).toContain('{stepperUnitText(unit, unreadable)}');
    expect(stepper).toMatch(/style=\{\[styles\.stepUnit, invalid && styles\.stepInvalid\]\}/);
  });

  it('lo que va en camino (vacío, «.», «1.», 0) no dice «revisa» aunque la pantalla lo marque (revisión de los nits, m-1)', () => {
    for (const value of ['', '  ', '.', '1.', '12.', '0', '0.', '0.0', '00']) expect(stepperUnreadable(value, true), value).toBe(false);
    for (const value of ['abc', '1.23456789', '1234567890', '-1', '1,5', '1..']) expect(stepperUnreadable(value, true), value).toBe(true);
    expect(stepperUnreadable('abc', false)).toBe(false);
  });
});

// Lote 1, punto 8: from a physical keyboard or the web the quantity took letters. Only what parseQuoteQuantity reads
// (digits, «.» or «,») and the «½» the field shows get in.
describe('la cantidad solo acepta números (lote 1, punto 8)', () => {
  it('no deja entrar letras ni signos y conserva el punto, la coma y ½', async () => {
    const { stepperTyped } = await import('./stepperState');
    expect(stepperTyped('abc', '')).toBe('');
    expect(stepperTyped('2a', '2')).toBe('2');
    expect(stepperTyped('a2', '2')).toBe('2');
    expect(stepperTyped('1,5', '')).toBe('1.5');
    expect(stepperTyped('1.25', '')).toBe('1.25');
    expect(stepperTyped('½', '')).toBe('0.5');
    expect(stepperTyped('2 ½', '')).toBe('2.5');
    expect(stepperTyped('', '')).toBe('');
  });

  it('escribir «2abc» tecla por tecla termina en «2»: las letras nunca entran', async () => {
    const { stepperTyped } = await import('./stepperState');
    let value = '';
    for (const key of '2abc') value = stepperTyped(value + key, value);
    expect(value).toBe('2');
  });

  // Revisión Astra #402, punto 8: pegar «1/2» daba 12 tallos y $3,120.00 porque se quitaba la «/» y quedaba «12».
  // Lo que no es un número entero como se escribió se rechaza entero y la cantidad se queda como estaba.
  it('lo pegado que no se entiende entero se rechaza y conserva la cantidad anterior (revisión #402, punto 8)', async () => {
    const { stepperTyped } = await import('./stepperState');
    expect(stepperTyped('1/2', '3')).toBe('3');
    expect(stepperTyped('1/2', '')).toBe('');
    expect(stepperTyped('-1e3', '2')).toBe('2');
    expect(stepperTyped('-2', '')).toBe('');
    expect(stepperTyped('2 tallos', '1')).toBe('1');
    expect(stepperTyped('1,5', '3')).toBe('1.5');
    expect(stepperTyped('½', '3')).toBe('0.5');
    expect(stepperTyped('2', '')).toBe('2');
  });

  it('el Stepper pasa lo escrito por ese filtro con la cantidad anterior', () => {
    const kit = readFileSync(join(__dirname, 'kit.tsx'), 'utf8');
    expect(kit).toContain('onChangeText={(text) => onChange(stepperTyped(text, value))}');
  });
});
