// Text input and display of money and quantities. Money is stored in integer cents and quantities as decimal
// text (10-data-model §2), so parsing never goes through floating point.

export { parseMoney } from '../../../shared/src/domain/money';

const QUANTITY = /^\d{1,9}(?:\.\d{1,3})?$/;
const MULTIPLIER = /^\d{1,9}(?:\.\d{1,4})?$/;

/** 125050 → "$1,250.50". */
export function formatMoney(cents: number | bigint): string {
  const value = BigInt(cents);
  const sign = value < 0n ? '-' : '';
  const absolute = value < 0n ? -value : value;
  const whole = (absolute / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}$${whole}.${String(absolute % 100n).padStart(2, '0')}`;
}

/** Cents as the text an input shows: 125050 → "1250.50". */
export function moneyInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '';
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

/** A positive quantity with up to 3 decimals ("0.5", "3"); null otherwise. */
export function parseQuantity(text: string): string | null {
  return normalizeDecimal(text, QUANTITY);
}

/** A positive multiplier with up to 4 decimals ("2.6", "1.75"); null otherwise. */
export function parseMultiplier(text: string): string | null {
  return normalizeDecimal(text, MULTIPLIER);
}

function normalizeDecimal(text: string, pattern: RegExp): string | null {
  const clean = text.trim().replace(',', '.');
  if (!pattern.test(clean) || !/[1-9]/.test(clean)) return null;
  const [whole = '0', fraction] = clean.split('.');
  const trimmedWhole = whole.replace(/^0+(?=\d)/, '');
  const trimmedFraction = fraction?.replace(/0+$/, '') ?? '';
  return trimmedFraction ? `${trimmedWhole}.${trimmedFraction}` : trimmedWhole;
}

/** Integer from `min` through `max`; null otherwise. */
export function parseCount(text: string, max = 100_000, min = 1): number | null {
  const clean = text.trim();
  if (!/^\d{1,6}$/.test(clean)) return null;
  const value = Number(clean);
  return value >= min && value <= max ? value : null;
}
