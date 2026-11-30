import { DEFAULT_QUOTE_VALID_DAYS } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import type { Catalog } from '../catalog/repository';
import type { DevicePreferences } from '../platform/preferences-store';
import type { QuoteBook } from '../quote/repository';
import { baseFactor } from './labels';
import { PRICING_NAMES, firstPricingExample, pricingMoney } from './pricingPreview';

export type SettingsPage = 'precios' | 'reglas' | 'preferencias' | 'cuenta' | 'ayuda';

export function preferenceSummary({ vibration, reminders, motion }: DevicePreferences, remindersReady: boolean): string {
  return [
    vibration ? 'Vibra' : 'Sin vibrar',
    reminders && remindersReady ? 'con avisos' : 'sin avisos',
    motion === 'reducido' ? 'menos movimiento' : 'movimiento como el teléfono',
  ].join(' · ');
}

export function quoteRuleValues(book: Pick<QuoteBook, 'validDays' | 'depositPercent'> | null) {
  return {
    validDays: book?.validDays ?? DEFAULT_QUOTE_VALID_DAYS,
    depositPercent: book?.depositPercent ?? Number(SEED_SETTINGS.depositPercent),
  };
}

function priceExample(catalog: Catalog | null) {
  const base = baseFactor(catalog?.factors ?? []);
  if (!catalog || !base) return { detail: 'Define tu costo ×' };

  const mode = catalog.pricing.mode;
  const modeName = mode === 'independent' ? 'Porcentajes de antes' : PRICING_NAMES[mode];
  const value = '× ' + base.multiplier + ' · ' + modeName.toLowerCase();
  const example = firstPricingExample(catalog, catalog.factors);
  const price = example?.totals.references.find((reference) => reference.factorId === base.id);
  return price && example
    ? { value, detail: pricingMoney(example.totals.costCents) + ' de costo → ' + pricingMoney(price.priceCents) }
    : { value };
}

export function settingsRows(
  catalog: Catalog | null, book: Pick<QuoteBook, 'validDays' | 'depositPercent'> | null,
  preferenceSummary: string, saving: string,
): { page: SettingsPage; title: string; detail?: string; value?: string }[] {
  const { validDays, depositPercent } = quoteRuleValues(book);
  return [
    { page: 'precios', title: 'Precios y descuentos', ...priceExample(catalog) },
    { page: 'reglas', title: 'Reglas de tus cotizaciones', detail: `Vigencia ${validDays} días · anticipo ${depositPercent} %` },
    { page: 'preferencias', title: 'Preferencias', detail: preferenceSummary },
    { page: 'cuenta', title: 'Tu cuenta y este teléfono', detail: saving },
    { page: 'ayuda', title: 'Ayuda' },
  ];
}
