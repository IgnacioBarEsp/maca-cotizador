// Los textos de un ramo cotizado «Por presupuesto» (#48, P-09).
import type { BudgetOption } from '../../../shared/src/domain/budget';

/** «Ramo Luna · Grande»: the size goes in the name, because MACA defined it (P-09, round 2). */
export function budgetOptionName(name: string, option: Pick<BudgetOption, 'variantLabel'>): string {
  return option.variantLabel ? `${name} · ${option.variantLabel}` : name;
}

/**
 * True when the text is a well-written amount that only fails for being over the top, $9,999,999.99 (eight or more
 * figures before the point): the screen says the top instead of «No entiendo ese monto» (re-revisión 4 de #48, nit 4).
 */
export function budgetOverTop(text: string): boolean {
  const clean = text.replace(/[\s$]/g, '');
  // The same three forms parseMoney reads: plain, grouped by thousands and with a decimal comma («12345678,50»).
  const whole = /^\d+(?:\.\d{0,2})?$/.test(clean) || /^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(clean)
    ? clean.split('.')[0]!.replace(/,/g, '')
    : /^\d+,\d{1,2}$/.test(clean) ? clean.split(',')[0]! : null;
  return whole !== null && whole.replace(/^0+(?=\d)/, '').length > 7;
}
