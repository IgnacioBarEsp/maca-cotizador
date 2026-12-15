// Lote 4 · P4 «Ajustar la cotización» (variante A de Fable, P-50). Lo que el editor dice, sin React: las tarifas en
// chips con su porcentaje real, la línea «Te cuesta · ganas», el anticipo de la vista de mostrador, los renglones de la
// receta y el pie. Todo en centavos enteros y con el único formateador de la app (E2).
import { activeQuotePromo } from '../../../shared/src/domain/quote';
import { lineCost } from '../../../shared/src/domain/pricing';
import { Rational } from '../../../shared/src/domain/rational';
import { PERCENT_LABEL, roundedPercentOfFactor } from '../../../shared/src/domain/workshop-pricing';
import { formatMoney } from '../catalog/format';
import type { MaterialRecord } from '../catalog/repository';
import { suggestedAdvance } from '../order/payments';
import type { QuoteDraft } from '../quote/repository';
import { referenceName, theUnit, unitPriceCents, unitWord } from './labels';

type Reference = QuoteDraft['references'][number];
type Line = QuoteDraft['lines'][number];
export type MaterialLine = Extract<Line, { type: 'material' }>;

/**
 * The rule price the final price stands on, or null when the florist wrote her own amount (P-03). An explicit choice
 * wins; an older draft without one shows the check on the first regular price that equals the final price, or on the
 * promotion the card will show, so the check and the card always agree.
 */
export function chosenReference(draft: Pick<QuoteDraft, 'references' | 'finalPriceCents'>): Reference | null {
  if (draft.finalPriceCents === null) return null;
  const explicit = draft.references.find((reference) => reference.selected === true);
  if (explicit) return explicit.priceCents === draft.finalPriceCents ? explicit : null;
  const regular = draft.references.find((reference) => !reference.isPromo && reference.priceCents === draft.finalPriceCents);
  const promo = activeQuotePromo(draft);
  return regular ?? (promo && draft.references.find((reference) => reference.isPromo && reference.factorId === promo.factorId)) ?? null;
}

/**
 * The name on a tariff chip. A percentage name says the real percentage of its multiplier against the 100 % price
 * («Al 69 %» for ×1.80 against ×2.60), never the name it was saved with (V5: «80 %» on ×1.80). A free name
 * («Mayoreo») and a promotion keep theirs, with a capital letter.
 */
export function tariffName(reference: Pick<Reference, 'label' | 'multiplier' | 'isPromo'>, base: Pick<Reference, 'multiplier'> | undefined): string {
  const label = reference.label.trim();
  // The same rounding as the rest of the app after lote 1 (`roundedPercentOfFactor`, #402).
  const percent = !reference.isPromo && PERCENT_LABEL.test(label) && base ? roundedPercentOfFactor(base.multiplier, reference.multiplier) : null;
  if (percent !== null) return `Al ${percent} %`;
  // «%» never starts a line apart from its number.
  const name = referenceName(reference).replace(/\s+%/g, ' %');
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export interface TariffChip {
  key: string;
  factorId: string;
  name: string;
  price: string;
  selected: boolean;
}

/** One chip per rule price, the chosen one marked; none is marked while the price was written by hand. */
export function tariffChips(draft: Pick<QuoteDraft, 'references' | 'finalPriceCents'>): TariffChip[] {
  const chosen = chosenReference(draft);
  const base = draft.references[0];
  return draft.references.map((reference) => ({
    key: `${reference.factorId}-${reference.isPromo ? 'promo' : 'regular'}`,
    factorId: reference.factorId,
    name: tariffName(reference, base),
    price: formatMoney(reference.priceCents),
    selected: reference === chosen,
  }));
}

/** «Precio ajustado a mano (regla al 100 %: $1,040.00)» when the price is not one of the rule's. */
export function manualPriceNote(draft: Pick<QuoteDraft, 'references' | 'finalPriceCents'>): string | null {
  const base = draft.references[0];
  if (draft.finalPriceCents === null || !base || chosenReference(draft) !== null) return null;
  return `Precio ajustado a mano (regla al 100 %: ${formatMoney(base.priceCents)})`;
}

export interface GainLine {
  cost: string;
  /** «ganas $640.00» or «pierdes $40.00»: a loss is said with its word, never with a minus sign. */
  verb: 'ganas' | 'pierdes';
  amount: string;
  loss: boolean;
}

/** «Te cuesta $400.00 · ganas $640.00» under the price; null while there is no price. */
export function gainLine(draft: Pick<QuoteDraft, 'costCents' | 'finalPriceCents'>): GainLine | null {
  if (draft.finalPriceCents === null) return null;
  const gain = draft.finalPriceCents - draft.costCents;
  const loss = gain < 0;
  return { cost: formatMoney(draft.costCents), verb: loss ? 'pierdes' : 'ganas', amount: formatMoney(Math.abs(gain)), loss };
}

/** The deposit the counter view shows, «Anticipo para apartar (50 %): $520.00»; null without price or percentage. */
export function counterDeposit(finalPriceCents: number | null, depositPercent: number): { percent: number; amount: string; cents: number } | null {
  if (finalPriceCents === null || depositPercent <= 0) return null;
  const cents = suggestedAdvance(finalPriceCents, depositPercent);
  return { percent: depositPercent, amount: formatMoney(cents), cents };
}

/** The season switch appears only when it can change something (lote 1, V6): some active supply has a season price. */
export function seasonAvailable(useSeasonPrices: boolean, materials: readonly Pick<MaterialRecord, 'active' | 'seasonPriceCents'>[]): boolean {
  return useSeasonPrices || materials.some((material) => material.active && typeof material.seasonPriceCents === 'number');
}

/** What one unit of the line costs, in the words of «Ramo»: «$8.00 el tallo» or «$120.00 el paquete» (A-18). */
export function lineUnitPrice(line: MaterialLine): string {
  const price = line.measure === 'paquete' ? `${formatMoney(line.packagePriceCents)} el paquete` : `${formatMoney(unitPriceCents(line))} ${theUnit(line.recipeUnit)}`;
  return line.seasonApplied ? `${price} · temporada` : price;
}

/** «4 tallos», «1 paquete», «½ paquete» spoken and written as the florist counts. */
export function lineQuantity(line: MaterialLine, qty: string = line.qty): string {
  const unit = line.measure === 'paquete' ? 'paquete' : line.recipeUnit;
  const amount = Number(qty);
  return `${qty} ${unitWord(unit, Number.isFinite(amount) ? amount : 1)}`;
}

/**
 * The cents each line shows, so that the subtotals on screen add up to «Te cuesta» (E1): each line keeps its floor and
 * the cents the rounding of the total leaves go to the lines whose remainders are largest (the first one on a tie). A
 * line whose cost cannot be read is null and adds nothing.
 */
export function recipeSubtotalCents(lines: readonly Line[]): (number | null)[] {
  const exact = lines.map((line) => { try { return lineCost(line); } catch { return null; } });
  const floors = exact.map((value) => {
    if (!value) return null;
    const whole = value.num / value.den;
    return value.num < 0n && whole * value.den !== value.num ? whole - 1n : whole;
  });
  const sum = exact.filter((value): value is NonNullable<typeof value> => value !== null)
    .reduce((acc, value) => acc.add(value), Rational.of(0));
  let extra = Number(sum.roundHalfUp() - floors.reduce<bigint>((acc, value) => acc + (value ?? 0n), 0n));
  const order = exact
    .map((value, index) => ({ index, rest: value ? Rational.of(value.num - (floors[index] ?? 0n) * value.den, value.den) : null }))
    .filter((item): item is { index: number; rest: Rational } => item.rest !== null && !item.rest.isZero())
    .sort((a, b) => b.rest.compare(a.rest) || a.index - b.index);
  const cents = floors.map((value) => value === null ? null : Number(value));
  for (const item of order) {
    if (extra <= 0) break;
    cents[item.index] = (cents[item.index] ?? 0) + 1;
    extra -= 1;
  }
  return cents;
}

/** «4 tallos · $400.00»: the quantity and what it costs, the subtotal of the line (from `recipeSubtotalCents`). */
export function lineSubtotal(line: MaterialLine, cents?: number | null): string {
  let shown: string;
  try {
    shown = formatMoney(cents ?? Number(lineCost(line).roundHalfUp()));
  } catch {
    return lineQuantity(line);
  }
  return `${lineQuantity(line)} · ${shown}`;
}

export interface EditorFooter {
  figure: string;
  detail: string | null;
  /** The gain is sage while it is a gain, terracotta when it is a loss; the deposit is plain. */
  tone: 'salvia' | 'terracota' | 'meta';
}

/** The footer: the price and, under it, the gain, or the deposit in the counter view (P4, «pie tipo 1»). */
export function editorFooter(draft: Pick<QuoteDraft, 'costCents' | 'finalPriceCents'>, counter: boolean, depositPercent: number): EditorFooter {
  const figure = draft.finalPriceCents === null ? '' : formatMoney(draft.finalPriceCents);
  if (counter) {
    const deposit = counterDeposit(draft.finalPriceCents, depositPercent);
    return { figure, detail: deposit ? `Anticipo ${deposit.amount}` : null, tone: 'meta' };
  }
  const gain = gainLine(draft);
  if (!gain) return { figure, detail: null, tone: 'meta' };
  return { figure, detail: `${gain.verb === 'ganas' ? 'Ganas' : 'Pierdes'} ${gain.amount}`, tone: gain.loss ? 'terracota' : 'salvia' };
}

/** The steps of − and +: half a package, one unit. */
export function quantityStep(line: MaterialLine): number {
  return line.measure === 'paquete' ? 0.5 : 1;
}

/** Why «Venta en tienda» is off, so the button never stays off without a cause (§2.7, E9); undefined while it can go. */
export function counterSaleReason(invalid: { title: boolean; price: boolean; quantity: boolean; reason: boolean }): string | undefined {
  if (invalid.title) return 'Escribe el nombre del ramo.';
  if (invalid.price) return 'Escribe el precio.';
  if (invalid.quantity) return 'Revisa las cantidades de la receta.';
  if (invalid.reason) return 'Elige el motivo del precio.';
  return undefined;
}
