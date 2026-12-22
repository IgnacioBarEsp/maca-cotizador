import {
  budgetOffers117,
  type Offer117,
  type Sale117,
} from '../../../shared/src/domain/budget117';
import { parseMoney } from '../../../shared/src/domain/money';
import type { HomeData117 } from './quoteHome117';

export type BudgetData117 = HomeData117 & {
  workshop: string;
  sales: readonly Sale117[];
};

export type BudgetAction117 =
  | { kind: 'back' | 'supply' }
  | { kind: 'start'; workshop: string; amountCents: number | null }
  | {
      kind: 'bouquet';
      workshop: string;
      amountCents: number;
      id: string;
      sizeId: string | null;
      priceCents: number;
    };

export type BudgetOpen117 = (action: BudgetAction117) => void;

export type BudgetView117 = {
  amountCents: number | null;
  label: string;
  fits: Offer117[];
  closest: Offer117[];
  over: Offer117[];
};

function nonblank117(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function validAmount117(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value > 0;
}

function budgetLabel117(data: BudgetData117): string {
  for (const factor of data.factors) {
    if (!factor.isPromo) return factor.label;
  }
  return 'Normal';
}

export function budgetView117(
  data: BudgetData117,
  text: string,
): BudgetView117 {
  const label = budgetLabel117(data);
  const amountCents = parseMoney(text);

  if (
    !validAmount117(amountCents) ||
    !nonblank117(data.workshop) ||
    !nonblank117(data.sessionKey)
  ) {
    return { amountCents: null, label, fits: [], closest: [], over: [] };
  }

  const { fits, closest, over } = budgetOffers117(
    data.workshop,
    amountCents,
    data.bouquets,
    data.supplies,
    data.factors,
    data.season,
    data.sales,
  );

  return { amountCents, label, fits, closest, over };
}

export function mxn117(cents: number): string {
  const wholeCents = Number.isFinite(cents) ? Math.trunc(cents) : 0;
  const negative = wholeCents < 0;
  const raw = String(Math.abs(wholeCents)).padStart(3, '0');
  const centsPart = raw.slice(-2);
  const dollars = raw.slice(0, -2);

  let grouped = '';
  for (let i = 0; i < dollars.length; i += 1) {
    if (i > 0 && (dollars.length - i) % 3 === 0) grouped += ',';
    grouped += dollars.charAt(i);
  }

  const fraction = centsPart === '00' ? '' : `.${centsPart}`;
  return `${negative ? '-$' : '$'}${grouped}${fraction}`;
}

function sameOffer117(a: Offer117, b: Offer117): boolean {
  return (
    a.modelId === b.modelId &&
    a.sizeId === b.sizeId &&
    a.label === b.label &&
    a.normalCents === b.normalCents &&
    a.minimumCents === b.minimumCents &&
    a.suggestedCents === b.suggestedCents &&
    a.shortfallCents === b.shortfallCents &&
    a.lastSaleCents === b.lastSaleCents
  );
}

export function budgetChoice117(
  data: BudgetData117,
  text: string,
  offer: Offer117,
): BudgetAction117 | null {
  const view = budgetView117(data, text);
  if (view.amountCents === null) return null;

  const matching: Offer117[] = [];
  for (const candidate of view.fits) {
    if (
      candidate.modelId === offer.modelId &&
      candidate.sizeId === offer.sizeId
    ) {
      matching.push(candidate);
    }
  }
  for (const candidate of view.closest) {
    if (
      candidate.modelId === offer.modelId &&
      candidate.sizeId === offer.sizeId
    ) {
      matching.push(candidate);
    }
  }

  if (matching.length !== 1) return null;
  const fresh = matching[0];
  if (fresh === undefined || !sameOffer117(fresh, offer)) return null;

  return {
    kind: 'bouquet',
    workshop: data.workshop,
    amountCents: view.amountCents,
    id: fresh.modelId,
    sizeId: fresh.sizeId,
    priceCents: fresh.suggestedCents,
  };
}
