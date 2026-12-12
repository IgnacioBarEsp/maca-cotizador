import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STEPPER_INVALID_WORD, stepperLabel, stepperUnitText } from './stepperState';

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
    expect(stepper).toContain('accessibilityLabel={stepperLabel(name, unit, invalid === true)}');
    expect(stepper).toContain('aria-invalid={invalid === true}');
    expect(stepper).toContain('{stepperUnitText(unit, invalid === true)}');
    expect(stepper).toMatch(/style=\{\[styles\.stepUnit, invalid && styles\.stepInvalid\]\}/);
  });
});
