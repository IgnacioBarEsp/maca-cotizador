// Words of the florist for the catalog data (plan de experiencia §3): kinds, units in plural, prices per piece or per
// package, and the reference prices named as MACA names them («al 100 %»).
import { MATERIAL_KINDS, RECIPE_UNITS } from '../../../shared/src/domain/dictionary';
import { PERCENT_LABEL, roundedPercentOfFactor } from '../../../shared/src/domain/workshop-pricing';
import type { Factor } from '../../../shared/src/domain/pricing';
import { Rational } from '../../../shared/src/domain/rational';
import { formatMoney, keepTogether } from '../catalog/format';
import { modelCost, type MaterialRecord, type ModelRecord } from '../catalog/repository';

export type Kind = (typeof MATERIAL_KINDS)[number];
export type Unit = (typeof RECIPE_UNITS)[number];

export const KIND_NAMES: Record<Kind, string> = { flor: 'Flor', surtido: 'Surtido', follaje: 'Follaje', insumo: 'Insumo', adicional: 'Regalo o adicional' };
export const KIND_GROUPS: { title: string; kinds: Kind[] }[] = [
  { title: 'Flores', kinds: ['flor'] },
  { title: 'Surtido y follaje', kinds: ['surtido', 'follaje'] },
  { title: 'Insumos', kinds: ['insumo'] },
  { title: 'Regalos y adicionales', kinds: ['adicional'] },
];

const PLURAL: Record<string, string> = { tallo: 'tallos', pieza: 'piezas', varita: 'varitas', manojo: 'manojos', pliego: 'pliegos', cuadro: 'cuadros', metro: 'metros', paquete: 'paquetes' };

export function unitWord(unit: string, qty: number): string {
  return qty <= 1 ? unit : (PLURAL[unit] ?? `${unit}s`);
}

const FEMININE_UNITS = new Set(['pieza', 'varita']);

/** «el tallo», «la varita»: the article a florist would say (rule 8). */
export function theUnit(unit: string): string {
  return `${FEMININE_UNITS.has(unit) ? 'la' : 'el'} ${unit}`;
}

export function unitPriceCents(material: Pick<MaterialRecord, 'packagePriceCents' | 'unitsPerPackage'>): number {
  return Number(Rational.of(material.packagePriceCents, Math.max(1, material.unitsPerPackage)).roundHalfUp());
}

/** «$25.00 el tallo», or «$120.00 · 12 tallos» for what is bought by package (A-18). */
export function priceLine(material: MaterialRecord): string {
  if (material.unitsPerPackage === 1) return keepTogether(`${formatMoney(material.packagePriceCents)} ${theUnit(material.recipeUnit)}`);
  return keepTogether(`${formatMoney(material.packagePriceCents)} · ${material.unitsPerPackage} ${unitWord(material.recipeUnit, material.unitsPerPackage)}`);
}

/** Who made a quote, in the florist's words. `localAuthor` is the author of the unlinked local mode. */
export function authorLabel(createdBy: string, sessionAuthor: string | undefined, localAuthor: string): string {
  if (createdBy === sessionAuthor) return 'La hiciste tú';
  if (createdBy === localAuthor) return 'Hecha antes de entrar con tu cuenta';
  return 'La hizo tu socia';
}

/** «+525550000001» → «55 5000 0001»; other countries keep the stored E.164 number. */
export function phoneForDisplay(phone: string): string {
  const match = /^\+52(\d{10})$/.exec(phone);
  if (!match?.[1]) return phone;
  const digits = match[1];
  // Mexico City, Guadalajara and Monterrey use 2-digit area codes; the rest use 3.
  return /^(55|56|33|81)/.test(digits)
    ? `${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`
    : `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export function describeInsumo(material: MaterialRecord): string {
  return `${priceLine(material)}${material.applyFactor ? '' : ' · se cobra a su precio'}`;
}

export function baseFactor(factors: Factor[]): Factor | undefined {
  return factors.find((factor) => factor.isBase) ?? factors[0];
}

/** «al 100 %» from the factor label «100 %», or the label as is when it has another form. */
export function referenceName(factor: Pick<Factor, 'label'>): string {
  const label = factor.label.trim();
  return PERCENT_LABEL.test(label) ? `al ${label.replace(/^(?:al\s+)?/i, '')}` : label;
}

/**
 * How far a percentage price is from the full price: «−31 %» for ×1.8 against ×2.6, «+20 %» for ×3.12. Computed from the
 * multipliers, never from the stored «Al N %» name (V5). Null for 100 %, for a name that is not a percentage and without
 * a full price. «al 69 %» alone read as a 69 % discount (#353).
 */
export function percentDifference(price: Pick<Factor, 'label' | 'multiplier'>, base: Pick<Factor, 'multiplier'> | undefined): string | null {
  if (!base || !PERCENT_LABEL.test(price.label.trim())) return null;
  const percent = roundedPercentOfFactor(base.multiplier, price.multiplier);
  const value = percent === null ? NaN : Number(percent);
  if (!Number.isFinite(value) || value === 100) return null;
  const difference = `${value < 100 ? '\u2212' : '+'}${Math.abs(100 - value)}\u00a0%`;
  // A saved name that no longer says its percentage («Al 68 %» on ×1.768 against ×2.55, revisión D) is explained with
  // the real one instead of being contradicted: «−31 %, es el 69 %». Settings no longer saves such names; old quotes may.
  const named = Number(PERCENT_LABEL.exec(price.label.trim())![1]!.replace(',', '.'));
  return Math.round(named) === value ? difference : `${difference}, es el ${value}\u00a0%`;
}

export function basePriceOf(model: ModelRecord, materials: MaterialRecord[], factors: Factor[]): number | null {
  const result = modelCost(model, materials, factors);
  if (!result.ok) return null;
  const base = baseFactor(factors);
  return result.totals.references.find((reference) => reference.factorId === base?.id)?.priceCents ?? null;
}

/** «24 rosas · follaje»: the first two lines of the recipe, as the deck showed them. */
export function recipeSummary(model: ModelRecord, materials: MaterialRecord[]): string {
  const byId = new Map(materials.map((material) => [material.id, material]));
  return model.recipe.slice(0, 2).map((line) => {
    const material = byId.get(line.materialId);
    if (!material) return null;
    const name = material.name.toLowerCase();
    const qty = Number(line.qty);
    // Names are the florist's own (they cannot be put in plural safely), so the amount follows the name.
    if (line.measure === 'paquete') return qty === 1 ? name : `${name} ×${qty === 0.5 ? '½' : line.qty}`;
    return qty > 1 ? `${name} ×${line.qty}` : name;
  }).filter(Boolean).join(' · ');
}

/** What to tell the florist when a quote arrived that this version of the app cannot show. */
export function unreadableText(count: number): string {
  return count === 1
    ? 'Hay 1 cotización que esta versión de la app no puede mostrar. Actualiza la app para verla.'
    : `Hay ${count} cotizaciones que esta versión de la app no puede mostrar. Actualiza la app para verlas.`;
}
