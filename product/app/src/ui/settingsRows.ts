import { ROLE_LABELS, type Role } from '../../../shared/src/domain/accounts';
import { DEFAULT_QUOTE_VALID_DAYS } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import type { Catalog } from '../catalog/repository';
import type { DevicePreferences } from '../platform/preferences-store';
import type { QuoteBook } from '../quote/repository';
import { baseFactor } from './labels';
import { keepTogether } from '../catalog/format';
import { firstPricingExample, pricingMoney } from './pricingPreview';

export type SettingsPage = 'precios' | 'reglas' | 'preferencias' | 'cuenta' | 'guardado' | 'ayuda';

/** A row of Ajustes. `inline` rows (#174, B-R2) carry a short value beside the title that stacks under it at 200 %. */
export interface SettingsRow {
  page: SettingsPage;
  title: string;
  detail?: string;
  value?: string;
  badge?: string;
  inline?: boolean;
  /** 'warn' draws the value in the danger ink: something there needs the florist. */
  tone?: 'ok' | 'calm' | 'warn';
}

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

/**
 * What the «Cuenta» row says (P-21, #174 B-R2): who is inside. The saving state left this row for «Guardado y avisos»,
 * so the account and the phone's changes are two places (#174).
 */
export function accountLine(account: { name: string | null; role: Role } | null, linked: boolean): string {
  if (!linked) return 'Sin cuenta';
  return account ? [account.name, ROLE_LABELS[account.role]].filter(Boolean).join(' · ') || 'Con tu cuenta' : 'Con tu cuenta';
}

export function pendingBadge(pending: number | undefined): string | undefined {
  if (!pending) return undefined;
  return pending === 1 ? '1 por aprobar' : `${pending} por aprobar`;
}

export function settingsRows(
  catalog: Catalog | null, book: Pick<QuoteBook, 'validDays' | 'depositPercent'> | null,
  account: string, badge?: string, saving?: { label: string; tone: 'ok' | 'calm' | 'warn' },
): SettingsRow[] {
  const { validDays, depositPercent } = quoteRuleValues(book);
  return [
    { page: 'precios', title: 'Precios y descuentos', ...priceExample(catalog) },
    { page: 'reglas', title: 'Reglas de tus cotizaciones', detail: `Vigencia ${validDays} días · anticipo ${depositPercent} %` },
    // P-21: the phone's own options stay folded inside; the row only says what is there.
    { page: 'preferencias', title: 'Preferencias', detail: 'Vibración, avisos y fechas especiales' },
    // #174 (B-R2, P-25): «Cuenta» says who is inside; «Guardado y avisos» says how saving goes, one tap from its detail.
    { page: 'cuenta', title: 'Cuenta', value: account, inline: true, ...(badge ? { badge } : {}) },
    ...(saving ? [{ page: 'guardado' as const, title: 'Guardado y avisos', value: saving.label, inline: true, tone: saving.tone }] : []),
    { page: 'ayuda', title: 'Ayuda' },
  ];
}
