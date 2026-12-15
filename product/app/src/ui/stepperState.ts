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
 *
 * Any other character rejects the text as a whole and the field keeps `previous` (revisión #402, punto 8): stripping
 * it turned a pasted «1/2» into «12» and «-1e3» into «13». Typing «2abc» key by key still ends at «2», because each
 * letter is rejected on its own keystroke.
 *
 * Two numbers are never joined (revisión de Astra, M8): «1/2» or «1 2» typed key by key arrive as «1», «1/», «1/2», and
 * rejecting «1/» let the «2» join the «1» into 12 stems. A «/» or a space typed after a number stays as written, so the
 * field keeps «1/2» or «1 2» and marks it instead of reading 12; the same text pasted over another amount is rejected.
 */
// Astra R2 (8): the whole entry is validated, never stripped and then read: «1 2 » or «1 2 3» are not 12 or 123.
const READABLE = /^(?:\d+(?:[.,]\d*)?|[.,]\d*|\d*\s*½)$/;
const NUMBERS_ONLY = /^[\d.,½\s/]+$/;

export function stepperTyped(text: string, previous: string): string {
  const typed = text.trim();
  // A keystroke on what was there (or a deletion back from it), not a paste over another amount.
  const continuing = previous !== '' && (text.startsWith(previous) || previous.startsWith(text));
  if (typed === '') return '';
  if (READABLE.test(typed)) {
    // «2 » on its way to «2 ½» stays as typed, so the next key cannot join another digit to it.
    if (continuing && /\s$/.test(text)) return text.trimStart();
    return typed.replace(/\s/g, '').replace(',', '.').replace(/^(\d+)½$/, (_, whole: string) => `${whole}.5`).replace('½', '0.5');
  }
  // Two numbers typed key by key stay as written and the field marks them; pasted over another amount, they go.
  return continuing && NUMBERS_ONLY.test(typed) ? text.trimStart() : previous;
}
