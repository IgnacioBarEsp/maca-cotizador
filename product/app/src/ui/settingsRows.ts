import { ROLE_LABELS, type Role } from '../../../shared/src/domain/accounts';
import { DEFAULT_QUOTE_VALID_DAYS } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import type { Catalog } from '../catalog/repository';
import type { DevicePreferences } from '../platform/preferences-store';
import type { QuoteBook } from '../quote/repository';
import { baseFactor } from './labels';
import { keepTogether } from '../catalog/format';
import { firstPricingExample, pricingMoney } from './pricingPreview';

export type SettingsPage = 'precios' | 'reglas' | 'preferencias' | 'cuenta' | 'ayuda';

export function preferenceSummary({ vibration, reminders, motion }: DevicePreferences, remindersReady: boolean): string {
  return [
    vibration ? 'Vibra' : 'Sin vibrar',
    reminders && remindersReady ? 'con avisos' : 'sin avisos',
    motion === 'reducido' ? 'menos movimiento' : 'según el teléfono',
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

  const value = '× ' + base.multiplier;
  const example = firstPricingExample(catalog, catalog.factors);
  const price = example?.totals.references.find((reference) => reference.factorId === base.id);
  return price && example
    ? { value, detail: keepTogether('Te cuesta ' + pricingMoney(example.totals.costCents) + ', lo vendes en ' + pricingMoney(price.priceCents)) }
    : { value };
}

/** What the «Cuenta» row says (P-21): who is inside and how saving goes; for an administrator, requests waiting. */
export function accountLine(
  account: { name: string | null; role: Role } | null, linked: boolean, saving: string,
): string {
  if (!linked) return ['Sin cuenta', saving].filter(Boolean).join(' · ');
  const who = account ? [account.name, ROLE_LABELS[account.role]].filter(Boolean).join(' · ') : 'Con tu cuenta';
  return [who, saving].filter(Boolean).join(' · ');
}

export function pendingBadge(pending: number | undefined): string | undefined {
  if (!pending) return undefined;
  return pending === 1 ? '1 por aprobar' : `${pending} por aprobar`;
}

export function settingsRows(
  catalog: Catalog | null, book: Pick<QuoteBook, 'validDays' | 'depositPercent'> | null,
  account: string, badge?: string,
): { page: SettingsPage; title: string; detail?: string; value?: string; badge?: string }[] {
  const { validDays, depositPercent } = quoteRuleValues(book);
  return [
    { page: 'precios', title: 'Precios y descuentos', ...priceExample(catalog) },
    { page: 'reglas', title: 'Reglas de tus cotizaciones', detail: `Vigencia ${validDays} días · anticipo ${depositPercent} %` },
    // P-21: the phone's own options stay folded inside; the row only says what is there.
    { page: 'preferencias', title: 'Preferencias', detail: 'Vibración, avisos y fechas especiales' },
    { page: 'cuenta', title: 'Cuenta', detail: account, ...(badge ? { badge } : {}) },
    { page: 'ayuda', title: 'Ayuda' },
  ];
}
