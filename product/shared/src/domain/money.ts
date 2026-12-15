// Money typed by a person to integer cents, without floating point (10-data-model §2). Mexico writes "1,250.50":
// a comma is accepted only as a thousands separator in groups of three, or as the decimal mark when it is followed by
// one or two final digits ("12,50"), which some keyboards produce. Anything else ("1,2,3", "1.250,50") is rejected
// instead of guessed, so a price can never be silently multiplied by 100. Two amounts pasted together («$4 $8»,
// «$12 $35») are rejected too, instead of joined into 48 or 1,235 (revisión de Fable, K): «$» counts only at the start
// and a space only as a thousands separator before a group of three digits («1 250.50»).

const PLAIN = /^\d{1,7}(?:\.\d{1,2})?$/;
const GROUPED = /^\d{1,3}(?:,\d{3}){1,2}(?:\.\d{1,2})?$/;
const COMMA_DECIMAL = /^\d{1,7},\d{1,2}$/;
const SPACE_GROUPED = /^\d{1,3}(?: \d{3})+(?:[.,]\d{1,2})?$/;

/** Cents for an amount in pesos with up to 2 decimals; null when the text is not such an amount. */
export function parseMoney(text: string): number | null {
  const amount = text.trim().replace(/^\$\s*/, '').replace(/\s+/g, ' ');
  if (amount.includes('$')) return null;
  if (amount.includes(' ') && !SPACE_GROUPED.test(amount)) return null;
  const clean = amount.replace(/ /g, '');
  let normalized: string;
  if (PLAIN.test(clean)) normalized = clean;
  else if (GROUPED.test(clean)) normalized = clean.replace(/,/g, '');
  else if (COMMA_DECIMAL.test(clean)) normalized = clean.replace(',', '.');
  else return null;
  const [whole = '0', fraction = ''] = normalized.split('.');
  if (whole.length > 7) return null;
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}
