// Lo que el editor de la cotización dice, sin React (#416, paso 3): las tarifas con el nombre que les da la florista, la
// línea «Te cuesta · ganas» de la hoja del precio y la cantidad de cada renglón. Todo en centavos enteros.
import { activeQuotePromo } from '../../../shared/src/domain/quote';
import type { Factor } from '../../../shared/src/domain/pricing';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { formatMoney } from '../catalog/format';
import type { MaterialRecord } from '../catalog/repository';
import type { QuoteDraft } from '../quote/repository';
import { referenceName, unitWord } from './labels';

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

/** The names she gave the workshop's starting prices: ×1.8 is «80 %» and ×1.75 is «75 %», whatever the division says. */
const OWN_NAMES = new Map((JSON.parse(String(SEED_SETTINGS.factors)) as Factor[]).map(({ id, label, multiplier }) => [`${id}:${Number(multiplier)}`, label]));

/** The name on a tariff chip, as the florist calls that price (#416, 5.3). A price she made or changed keeps its own. */
export function tariffName(reference: Pick<Reference, 'factorId' | 'label' | 'multiplier' | 'isPromo'>): string {
  const own = reference.isPromo ? undefined : OWN_NAMES.get(`${reference.factorId}:${Number(reference.multiplier)}`);
  // «%» never starts a line apart from its number.
  const name = (own ?? (reference.isPromo ? referenceName(reference) : reference.label.trim())).replace(/\s*%/g, '\u00a0%');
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
  return draft.references.map((reference) => ({
    key: `${reference.factorId}-${reference.isPromo ? 'promo' : 'regular'}`,
    factorId: reference.factorId,
    name: tariffName(reference),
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

/** The season switch appears only when it can change something (lote 1, V6): some active supply has a season price. */
export function seasonAvailable(useSeasonPrices: boolean, materials: readonly Pick<MaterialRecord, 'active' | 'seasonPriceCents'>[]): boolean {
  return useSeasonPrices || materials.some((material) => material.active && typeof material.seasonPriceCents === 'number');
}

/** «4 tallos», «1 paquete», «½ paquete» spoken and written as the florist counts. */
export function lineQuantity(line: MaterialLine, qty: string = line.qty): string {
  const unit = line.measure === 'paquete' ? 'paquete' : line.recipeUnit;
  const amount = Number(qty);
  return `${qty} ${unitWord(unit, Number.isFinite(amount) ? amount : 1)}`;
}

/** The steps of − and +: half a package, one unit. */
export function quantityStep(line: MaterialLine): number {
  return line.measure === 'paquete' ? 0.5 : 1;
}
