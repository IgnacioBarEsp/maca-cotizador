// P-54 (lote 5, #413): lo que Catálogo · Ramos e Insumos dice, sin React, para probarlo entero. El dibujo vive en
// CatalogScreen e InsumoScreen sobre el sistema base; aquí solo las palabras y las cifras: «Desde $520.00», la fila de
// dos renglones del insumo, los archivados y el aviso de cuántos ramos cambian al editar un precio (R3 2.9).
import type { Factor } from '../../../shared/src/domain/pricing';
import { formatMoney, keepTogether } from '../catalog/format';
import { modelCost, type BouquetPriceImpact, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import { baseFactor, unitPriceCents, unitWord } from './labels';
import { spacing } from './system/tokens';

/** Igual a `TOAST_MAX_CHARS` de system/Toast (sin importar react-native en un módulo puro; lo compara catalogView.test). */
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

/**
 * Un tamaño dice su precio; varios, «Desde» el menor (veredicto lote 5, Catálogo 1). Si algún tamaño no se puede costear
 * no se inventa un «Desde»: la tarjeta pide revisar la receta.
 */
export function ramoPriceLine(prices: readonly (number | null)[]): string | null {
  if (prices.length === 0 || prices.some((price) => price === null)) return null;
  const known = prices as number[];
  const lowest = Math.min(...known);
  return known.length > 1 && known.some((price) => price !== lowest) ? keepTogether(`Desde ${formatMoney(lowest)}`) : formatMoney(lowest);
}

/** «Rosa ficticia, Desde $520.00»: lo que oye el lector en la tarjeta. */
export function ramoSpoken(name: string, priceLine: string | null): string {
  return `${name}, ${priceLine ?? 'Revisa la receta'}`;
}

/** Un precio guardado de 0 es válido (un regalo, un sobrante): solo falta si el número no existe o está roto (R-03). */
export function hasPackagePrice(material: Pick<MaterialRecord, 'packagePriceCents'>): boolean {
  return Number.isFinite(material.packagePriceCents) && material.packagePriceCents >= 0;
}

/** «paquete de 24 tallos» o «por varita»: cómo se compra, en una frase. */
export function insumoDetail(material: MaterialRecord): string {
  return material.unitsPerPackage === 1
    ? `por ${material.recipeUnit}`
    : `paquete de ${material.unitsPerPackage} ${unitWord(material.recipeUnit, material.unitsPerPackage)}`;
}

export interface InsumoRowView {
  title: string;
  /** El precio por pieza, el que ella usa, a la derecha. */
  value?: string;
  /** «c/tallo», bajo el precio. */
  valueMeta?: string;
  /** «Nuevo», «No disponible» o «Falta precio»: una palabra de estado en tinta, sin caja (§2.9). */
  status?: string;
  /** «Paquete de 3 · $300.00» y, si la tiene, su temporada. */
  meta: string[];
  spoken: string;
}

/** La fila de dos renglones de Insumos (veredicto lote 5, Insumos 1 y 2). */
export function insumoRow(material: MaterialRecord, fresh = false): InsumoRowView {
  const priced = hasPackagePrice(material);
  const status = !priced ? 'Falta precio' : !material.active ? 'No disponible' : fresh ? 'Nuevo' : undefined;
  const parts: string[] = [];
  if (priced && material.unitsPerPackage > 1) parts.push(keepTogether(`Paquete de ${material.unitsPerPackage}`), formatMoney(material.packagePriceCents));
  if (material.seasonPriceCents !== null && material.seasonPriceCents !== undefined) parts.push(keepTogether(`En temporada ${formatMoney(material.seasonPriceCents)}`));
  const meta = parts.length > 0 ? [parts.join(' · ')] : [];
  const value = priced ? formatMoney(unitPriceCents(material)) : undefined;
  const valueMeta = priced ? `c/${material.recipeUnit}` : undefined;
  const spoken = [material.name, status, value ? `${value} cada ${material.recipeUnit}` : null, ...meta].filter(Boolean).join(', ');
  return { title: material.name, value, valueMeta, status, meta, spoken };
}

/** Lo archivado (lo que ya no se ofrece al cotizar), por nombre. */
export function archivedModels(models: readonly ModelRecord[]): ModelRecord[] {
  return models.filter((model) => !model.active).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function archivedLabel(count: number): string {
  return `Archivados (${count})`;
}

/** El aviso de archivar cabe en dos renglones (`TOAST_ROOM`); con un nombre muy largo dice solo «Ramo archivado». */
export function archiveToast(name: string): string {
  const text = `${name.trim()} archivado`;
  return text.length <= TOAST_ROOM ? text : 'Ramo archivado';
}

export function restoreToast(name: string): string {
  const text = `${name.trim()} restaurado`;
  return text.length <= TOAST_ROOM ? text : 'Ramo restaurado';
}

/** «Cambiar el precio ajusta 2 ramos del catálogo.» antes de guardar (R3 2.9); nada si no cambia ninguno. */
export function impactLine(impact: BouquetPriceImpact): string | null {
  const count = impact.priceChanges + impact.seasonalPriceChanges;
  if (count === 0) return null;
  return `Cambiar el precio ajusta ${count} ${count === 1 ? 'ramo' : 'ramos'} del catálogo.`;
}

/** La línea bajo «+ Crear «…»» cuando la búsqueda no encuentra nada (R3 4: una sola forma). */
export function searchEmptyLine(tab: 'ramos' | 'insumos', query: string): string {
  return tab === 'ramos'
    ? `Ningún ramo del catálogo coincide con «${query.trim()}».`
    : `Ningún insumo del catálogo coincide con «${query.trim()}».`;
}

/** Qué pedazo de una superficie partida entre filas de lista es cada fila. */
export function surfacePart(index: number, count: number): 'whole' | 'top' | 'middle' | 'bottom' {
  if (count <= 1) return 'whole';
  if (index === 0) return 'top';
  return index === count - 1 ? 'bottom' : 'middle';
}

export type CatalogTab = 'ramos' | 'insumos';

export function catalogColumns(width: number, fontScale = 1): number {
  const effectiveWidth = width / Math.max(fontScale, 1);
  if (effectiveWidth >= 900) return 4;
  if (effectiveWidth >= 600) return 3;
  if (fontScale > 1 && effectiveWidth < 340) return 1;
  return 2;
}

/** Dos columnas con 12 entre ellas: a 360 de ancho y 20 de margen, cada tarjeta mide 154 (`CATALOG_CARD`). */
export function catalogCardWidth(innerWidth: number, columns: number): number {
  return innerWidth > 0 ? Math.floor((innerWidth - spacing.s12 * (columns - 1)) / columns) : 0;
}

export function catalogPageForOffset(offsetX: number, pageWidth: number): CatalogTab {
  if (pageWidth <= 0) return 'ramos';
  return offsetX >= pageWidth / 2 ? 'insumos' : 'ramos';
}

export function nextCatalogTab(current: CatalogTab, key: string): CatalogTab | null {
  if (key === 'Home') return 'ramos';
  if (key === 'End') return 'insumos';
  if (key === 'ArrowLeft' || key === 'ArrowRight') return current === 'ramos' ? 'insumos' : 'ramos';
  return null;
}
