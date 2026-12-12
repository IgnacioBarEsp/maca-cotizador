// What the Stepper says beside its color when the typed quantity can't be read (re-revisión 4 en la nube, nit 6, #49):
// the red number alone is a color-only cue, so the word under it changes and a screen reader hears it too.

/** Replaces the unit under the number while the quantity can't be read. */
export const STEPPER_INVALID_WORD = 'revisa';

/** The word under the number: the unit, or «revisa» while the quantity can't be read. */
export function stepperUnitText(unit: string, invalid: boolean): string {
  return invalid ? STEPPER_INVALID_WORD : unit;
}

/** The field's label for a screen reader, with what to write when the quantity can't be read. */
export function stepperLabel(name: string, unit: string, invalid: boolean): string {
  const label = `Cantidad de ${name} en ${unit}`;
  return invalid ? `${label}, no se entiende. Escribe un número, como 2 o 1.5.` : label;
}
