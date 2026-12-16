// Los renglones de Ajustes (#416, 5.2): uno por tema, con su dato real, y arriba un aviso solo si algo no se ha guardado.
import { ROLE_LABELS, type Role } from '../../../shared/src/domain/accounts';
import { DEFAULT_QUOTE_VALID_DAYS } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import type { QuoteBook } from '../quote/repository';

export type SettingsPage = 'Precios' | 'Reglas' | 'Envios' | 'Avisos' | 'Temporada' | 'Cuenta' | 'Ayuda';

export interface SettingsRow {
  page: SettingsPage;
  title: string;
  meta?: string;
  value?: string;
}

export function quoteRuleValues(book: Pick<QuoteBook, 'validDays' | 'depositPercent'> | null) {
  return {
    validDays: book?.validDays ?? DEFAULT_QUOTE_VALID_DAYS,
    depositPercent: book?.depositPercent ?? Number(SEED_SETTINGS.depositPercent),
  };
}

/** Quién está dentro (P-21, #174). */
export function accountLine(account: { name: string | null; role: Role } | null, linked: boolean): string {
  if (!linked) return 'Sin cuenta';
  return account ? [account.name, ROLE_LABELS[account.role]].filter(Boolean).join(' · ') || 'Con tu cuenta' : 'Con tu cuenta';
}

export function pendingBadge(pending: number | undefined): string | undefined {
  if (!pending) return undefined;
  return pending === 1 ? '1 por aprobar' : `${pending} por aprobar`;
}

/** Lo que de verdad va a llegar al teléfono. */
export function noticesLine({ orders, dates }: { orders: boolean; dates: boolean }): string {
  if (orders && dates) return 'De pedidos y de fechas fuertes';
  return orders ? 'De pedidos' : dates ? 'De fechas fuertes' : 'Apagados';
}

export function settingsRows({ prices, book, delivery, notices, account, pending }: {
  prices: string; book: Pick<QuoteBook, 'validDays' | 'depositPercent'> | null; delivery: string; notices: string; account: string; pending?: number;
}): SettingsRow[] {
  const { validDays, depositPercent } = quoteRuleValues(book);
  return [
    { page: 'Precios', title: 'Precios', ...(prices ? { meta: prices } : {}) },
    { page: 'Reglas', title: 'Reglas de cotización', meta: `Vigencia de ${validDays} ${validDays === 1 ? 'día' : 'días'} · anticipo de ${depositPercent} %` },
    { page: 'Envios', title: 'Envíos', meta: delivery },
    { page: 'Avisos', title: 'Avisos', meta: notices },
    { page: 'Temporada', title: 'Resultados de temporada' },
    { page: 'Cuenta', title: 'Cuenta', meta: account, ...(pending ? { value: pendingBadge(pending) } : {}) },
    { page: 'Ayuda', title: 'Ayuda' },
  ];
}
