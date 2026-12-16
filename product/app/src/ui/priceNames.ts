// Cómo se llama cada precio, como lo dicen las floristas (#416, 5.2): «100 %», «80 %» y «75 %», no «Al 69 %». El nombre
// guardado no cambia; esto es solo lo que se lee.
import type { Factor } from '../../../shared/src/domain/pricing';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { PERCENT_LABEL } from '../../../shared/src/domain/workshop-pricing';

/** Los nombres con que empezó el taller: ×1.8 es «80 %» y ×1.75 es «75 %», diga lo que diga la división. */
const OWN_NAMES = new Map((JSON.parse(String(SEED_SETTINGS.factors)) as Factor[]).map(({ id, label, multiplier }) => [`${id}:${Number(multiplier)}`, label]));

export function shownPriceName(price: Pick<Factor, 'id' | 'label' | 'multiplier'> & { isPromo?: boolean }): string {
  const own = price.isPromo ? undefined : OWN_NAMES.get(`${price.id}:${Number(price.multiplier)}`);
  const label = own ?? price.label.trim();
  const name = PERCENT_LABEL.test(label) ? label.replace(/^al\s+/i, '') : label;
  // «%» nunca empieza un renglón separado de su número.
  return name.replace(/(\d)\s*%/g, '$1 %');
}

/** «100 %, 80 % y 75 %»; con más de tres, cuántos son. */
export function priceNamesLine(prices: readonly Parameters<typeof shownPriceName>[0][]): string {
  if (prices.length > 3) return `${prices.length} precios`;
  const names = prices.map(shownPriceName);
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
}
