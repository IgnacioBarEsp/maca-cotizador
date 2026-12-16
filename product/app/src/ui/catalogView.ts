// Lo que dice Catálogo, sin React, para probarlo entero: el precio de la tarjeta de un ramo, el renglón de una flor o un
// insumo, lo que ya no se ofrece y cuántos ramos cambian al editar un precio.
import type { Factor } from '../../../shared/src/domain/pricing';
import { formatMoney, keepTogether } from '../catalog/format';
import { modelCost, type BouquetPriceImpact, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import { baseFactor, unitPriceCents } from './labels';
import { spacing } from './system/tokens';

/** Igual a `TOAST_MAX_CHARS` de system/Toast, sin importar react-native aquí; lo compara system/Toast.test. */
export const TOAST_ROOM = 44;

/** El precio al 100 % de la receta y de cada tamaño; `null` donde la receta no se puede costear. */
export function ramoPrices(model: ModelRecord, materials: MaterialRecord[], factors: Factor[]): (number | null)[] {
  const base = baseFactor(factors);
  return [null, ...model.variants.map((variant) => variant.id)].map((variantId) => {
    const result = modelCost(model, materials, factors, variantId);
    if (!result.ok) return null;
    return result.totals.references.find((reference) => reference.factorId === base?.id)?.priceCents ?? null;
  });
}

/** Un solo precio, o «Desde» el menor si los tamaños cambian. Si alguno no se puede calcular, la tarjeta pide revisarlo. */
export function ramoPriceLine(prices: readonly (number | null)[]): string | null {
  if (prices.length === 0 || prices.some((price) => price === null)) return null;
  const known = prices as number[];
  const lowest = Math.min(...known);
  return known.some((price) => price !== lowest) ? keepTogether(`Desde ${formatMoney(lowest)}`) : formatMoney(lowest);
}

/** Un precio guardado de 0 es válido (un regalo, un sobrante): solo falta si el número no existe o está roto. */
export function hasPackagePrice(material: Pick<MaterialRecord, 'packagePriceCents'>): boolean {
  return Number.isFinite(material.packagePriceCents) && material.packagePriceCents >= 0;
}

export interface InsumoRowView { title: string; value?: string; meta: string[]; spoken: string }

/** «Rosa roja · $10.83», y debajo «Por tallo · Paquete de 24, $260.00». Lo que falta o es nuevo va primero. */
export function insumoRow(material: MaterialRecord, fresh = false): InsumoRowView {
  const priced = hasPackagePrice(material);
  const status = !priced ? 'Falta el precio' : !material.active ? 'No disponible' : fresh ? 'Nuevo' : null;
  const bought = priced && material.unitsPerPackage > 1 ? keepTogether(`Paquete de ${material.unitsPerPackage}, ${formatMoney(material.packagePriceCents)}`) : null;
  const meta = [[status, `Por ${material.recipeUnit}`, bought].filter(Boolean).join(' · ')];
  if (material.seasonPriceCents !== null && material.seasonPriceCents !== undefined) meta.push(`En temporada ${formatMoney(material.seasonPriceCents)}`);
  const value = priced ? formatMoney(unitPriceCents(material)) : undefined;
  return { title: material.name, value, meta, spoken: [material.name, value, ...meta].filter(Boolean).join(', ') };
}

/** Lo que cabe en el aviso de 5 segundos; con un nombre muy largo, la frase corta. */
export function shortToast(text: string, short: string): string {
  return text.length <= TOAST_ROOM ? text : short;
}

/** «Al guardar cambia el precio de 2 ramos.», antes de guardar; nada si no cambia ninguno. */
export function impactLine(impact: BouquetPriceImpact): string | null {
  const count = impact.priceChanges + impact.seasonalPriceChanges;
  if (count === 0) return null;
  return `Al guardar cambia el precio de ${count} ${count === 1 ? 'ramo' : 'ramos'}.`;
}

export type CatalogTab = 'ramos' | 'insumos';

/** Lo que se ofrece primero; al buscar, también lo que ya no se ofrece, al final, para no crearlo dos veces. */
export function offeredFirst<T extends { active: boolean }>(items: readonly T[], searching: boolean): T[] {
  const offered = items.filter(({ active }) => active);
  return searching ? [...offered, ...items.filter(({ active }) => !active)] : offered;
}

export function catalogColumns(width: number, fontScale = 1): number {
  const effectiveWidth = width / Math.max(fontScale, 1);
  if (effectiveWidth >= 900) return 4;
  if (effectiveWidth >= 600) return 3;
  if (fontScale > 1 && effectiveWidth < 340) return 1;
  return 2;
}

/** Dos columnas con 12 entre ellas: a 360 de ancho y 20 de margen, cada tarjeta mide 154. */
export function catalogCardWidth(innerWidth: number, columns: number): number {
  return innerWidth > 0 ? Math.floor((innerWidth - spacing.s12 * (columns - 1)) / columns) : 0;
}

export function nextCatalogTab(current: CatalogTab, key: string): CatalogTab | null {
  if (key === 'Home') return 'ramos';
  if (key === 'End') return 'insumos';
  if (key === 'ArrowLeft' || key === 'ArrowRight') return current === 'ramos' ? 'insumos' : 'ramos';
  return null;
}
