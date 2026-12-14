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

/**
 * Whether the screen's mark is for an amount that really can't be read, not one on its way: empty, «.», «1.» and 0
 * keep only the red the screen already gives them, as «Ramo especial» does with its own rule (unreadableQty). «Ramo»
 * and the editor mark those too, and the word and the label would then say «no se entiende» of an amount being typed
 * (re-revisión de los nits de la ronda 4, m-1).
 */
export function stepperUnreadable(value: string, invalid: boolean): boolean {
  const typed = value.trim();
  return invalid && typed !== '' && !/^\d*\.$/.test(typed) && !/^0*\.?0*$/.test(typed);
}

/**
 * What the quantity field keeps of what was typed (lote 1, punto 8): only what parseQuoteQuantity reads (digits and «.»
 * or «,») and the «½» the field shows, so a physical keyboard or the web can't put letters in it. «,» becomes «.» and
 * «½» (alone or after a whole number) becomes «.5».
 */
export function stepperTyped(text: string): string {
  return text.replace(/[^\d.,½]/g, '').replace(',', '.').replace(/^(\d+)½$/, (_, whole: string) => `${whole}.5`).replace('½', '0.5');
}
