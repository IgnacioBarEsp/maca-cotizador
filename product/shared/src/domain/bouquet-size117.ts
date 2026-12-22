import type { Material, Model, RecipeLine } from './catalog';
import { linesFromModel } from './quote';
import type { QuoteMaterialLine } from './quote';
import { totals } from './pricing';
import type { Factor } from './pricing';
import { isSizeHidden118 } from './sizes118';

export type Supply117 = Material & { family?: string | null; pending?: boolean };

export interface Size117 {
  id: string | null;
  label: string;
  recipe: RecipeLine[];
  multiplier: string;
  source?: 'legacy' | 'explicit';
  /**
   * Derived v1.18 visibility assigned by `fromModel117` from #649's `sizes118` contract. It is never persisted
   * by #647; `forSize117`/`pricedSize117` still resolve hidden sizes for historical quotes and the editor.
   */
  hidden?: boolean;
}

/**
 * Single v1.18 visibility projection for new selection (catalog cards, counts, filters and Por monto offers).
 * It consumes the derived `Size117.hidden` property assigned by #649's `fromModel117`; it never adds stored
 * fields, rewrites sizes or removes them from `Bouquet117.sizes`.
 */
export function visibleSizes118(bouquet: Bouquet117): Size117[] {
  const sizes = Array.isArray(bouquet?.sizes) ? bouquet.sizes : [];
  return sizes.filter((size) => size.hidden !== true);
}

export interface Bouquet117 {
  id: string;
  name: string;
  group?: string;
  favorite?: boolean;
  active: boolean;
  sizes: Size117[];
}

const DECIMAL_PATTERN = /^\d{1,9}(?:\.\d+)?$/;

function isPositiveDecimal(value: unknown, maxDecimals: number): value is string {
  if (typeof value !== 'string' || !DECIMAL_PATTERN.test(value)) return false;
  const dot = value.indexOf('.');
  if (dot !== -1 && value.length - dot - 1 > maxDecimals) return false;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0;
}

function requireMultiplier(value: unknown, isBase: boolean): string {
  if (!isPositiveDecimal(value, 4)) throw new RangeError('Invalid multiplier');
  if (isBase && Number(value) !== 1) throw new RangeError('Base multiplier must be 1');
  return value;
}

function requireQty(value: unknown): string {
  if (!isPositiveDecimal(value, 3)) throw new RangeError('Invalid qty');
  return value;
}

function validateLine(line: RecipeLine): void {
  if (!line || typeof line !== 'object') throw new RangeError('Invalid recipe line');
  if (typeof line.materialId !== 'string' || line.materialId.trim().length === 0) {
    throw new RangeError('Empty material ID');
  }
  if (line.measure !== 'unidad' && line.measure !== 'paquete') {
    throw new RangeError('Invalid measure');
  }
  requireQty(line.qty);
  if (!Array.isArray(line.alternatives)) throw new RangeError('Invalid alternatives');
  for (const alternative of line.alternatives) {
    if (typeof alternative !== 'string' || alternative.trim().length === 0) {
      throw new RangeError('Empty alternative ID');
    }
  }
  if (line.note !== undefined && line.note !== null && typeof line.note !== 'string') {
    throw new RangeError('Invalid note');
  }
  if (
    line.presentationId !== undefined &&
    line.presentationId !== null &&
    typeof line.presentationId !== 'string'
  ) {
    throw new RangeError('Invalid presentation ID');
  }
  if (line.colorId !== undefined && line.colorId !== null && typeof line.colorId !== 'string') {
    throw new RangeError('Invalid color ID');
  }
}

function validateRecipe(recipe: RecipeLine[]): void {
  if (!Array.isArray(recipe) || recipe.length === 0) throw new RangeError('Empty recipe');
  for (const line of recipe) validateLine(line);
}

function copyLine(line: RecipeLine): RecipeLine {
  const copy: RecipeLine = {
    materialId: line.materialId,
    measure: line.measure,
    qty: line.qty,
    alternatives: line.alternatives.slice(),
  };
  if (line.note !== undefined) copy.note = line.note;
  if (line.presentationId !== undefined) copy.presentationId = line.presentationId;
  if (line.colorId !== undefined) copy.colorId = line.colorId;
  return copy;
}

function cloneRecipe(recipe: RecipeLine[]): RecipeLine[] {
  validateRecipe(recipe);
  return recipe.map((line) => copyLine(line));
}

function validateSize(size: Size117): void {
  if (!size || typeof size !== 'object') throw new RangeError('Invalid size');
  if (size.id !== null) {
    if (typeof size.id !== 'string' || size.id.trim().length === 0) {
      throw new RangeError('Empty size ID');
    }
  }
  if (typeof size.label !== 'string') throw new RangeError('Invalid size label');
  requireMultiplier(size.multiplier, size.source !== 'legacy' || size.id === null);
  validateRecipe(size.recipe);
}

function validatedSizes(bouquet: Bouquet117): Size117[] {
  if (!bouquet || typeof bouquet !== 'object') throw new RangeError('Invalid bouquet');
  if (!Array.isArray(bouquet.sizes) || bouquet.sizes.length === 0) {
    throw new RangeError('Empty sizes');
  }
  const seen = new Set<string | null>();
  for (const size of bouquet.sizes) {
    validateSize(size);
    if (seen.has(size.id)) throw new RangeError('Duplicated size');
    seen.add(size.id);
  }
  return bouquet.sizes;
}

export function fromModel117(model: Model): Bouquet117 {
  if (!model || typeof model !== 'object') throw new RangeError('Invalid model');
  if (!Array.isArray(model.variants)) throw new RangeError('Invalid variants');
  if (
    model.sizeName !== undefined &&
    model.sizeName !== null &&
    typeof model.sizeName !== 'string'
  ) {
    throw new RangeError('Invalid sizeName');
  }

  const baseLabel =
    model.sizeName !== undefined && model.sizeName !== null && model.sizeName !== ''
      ? model.sizeName
      : 'Normal';

  const sizes: Size117[] = [
    {
      id: null,
      label: baseLabel,
      recipe: cloneRecipe(model.recipe),
      multiplier: '1',
      ...(isSizeHidden118(model, null) ? { hidden: true as const } : {}),
    },
  ];

  for (const variant of model.variants) {
    if (!variant || typeof variant !== 'object') throw new RangeError('Invalid variant');
    const id = variant.id;
    const label = variant.label;
    const multiplierValue = variant.multiplier;
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new RangeError('Empty size ID');
    }
    if (typeof label !== 'string') throw new RangeError('Invalid size label');
    const explicitRecipe = variant.recipe117;
    const normalizedMultiplier = requireMultiplier(multiplierValue, explicitRecipe !== undefined);
    sizes.push({
      id,
      label,
      recipe: cloneRecipe(explicitRecipe ?? model.recipe),
      multiplier: normalizedMultiplier,
      ...(explicitRecipe !== undefined
        ? { source: 'explicit' as const }
        : Number(normalizedMultiplier) !== 1
          ? { source: 'legacy' as const }
          : {}),
      ...(isSizeHidden118(model, id) ? { hidden: true as const } : {}),
    });
  }

  const bouquet: Bouquet117 = {
    id: model.id,
    name: model.name,
    ...(model.favorite !== undefined ? { favorite: model.favorite } : {}),
    active: model.active,
    sizes,
  };
  validatedSizes(bouquet);
  return bouquet;
}

export function forSize117(bouquet: Bouquet117, id: string | null): Model {
  if (id !== null && (typeof id !== 'string' || id.trim().length === 0)) {
    throw new RangeError('Empty size ID');
  }

  const sizes = validatedSizes(bouquet);
  let selected: Size117 | undefined;
  for (const size of sizes) {
    if (size.id === id) {
      selected = size;
      break;
    }
  }
  if (selected === undefined) throw new RangeError('Unknown size');

  const recipe = cloneRecipe(selected.recipe);
  const selectedId = selected.id;
  if (selectedId === null) {
    return {
      id: bouquet.id,
      name: bouquet.name,
      recipe,
      variants: [],
      sizeName: selected.label,
      active: bouquet.active,
    };
  }

  return {
    id: bouquet.id,
    name: bouquet.name,
    recipe,
    variants: [
      {
        id: selectedId,
        label: selected.label,
        multiplier: selected.multiplier,
      },
    ],
    active: bouquet.active,
  };
}

function presentationOk(supply: Supply117, line: RecipeLine): boolean {
  const pid = line.presentationId;
  if (pid == null) return true;
  const ps = supply.presentations;
  if (!Array.isArray(ps)) return false;
  let n = 0;
  for (const p of ps) if (p.id === pid) {
    if (++n > 1 || (p.colorId != null && p.colorId !== line.colorId)) return false;
  }
  return n === 1;
}

function suppliesAvailable(recipe: RecipeLine[], supplies: Map<string, Supply117>): boolean {
  for (const line of recipe) {
    const s = supplies.get(line.materialId);
    if (!s || s.id !== line.materialId || s.active !== true || s.pending) return false;
    if (!presentationOk(s, line)) return false;
  }
  return true;
}

function validLines(lines: QuoteMaterialLine[]): boolean {
  for (const line of lines) {
    if (!line || line.presentationMissing || typeof line.qty !== 'string' || !/^\d{1,9}(?:\.\d{1,7})?$/.test(line.qty)) return false;
    const qty = Number(line.qty), ppc = line.packagePriceCents, upp = line.unitsPerPackage;
    if (!Number.isFinite(qty) || qty <= 0) return false;
    if (typeof ppc !== 'number' || !Number.isSafeInteger(ppc) || ppc <= 0) return false;
    if (typeof upp !== 'number' || !Number.isSafeInteger(upp) || upp <= 0) return false;
    const effective = (qty * ppc) / upp;
    if (!Number.isFinite(effective) || effective <= 0) return false;
  }
  return true;
}

function normalFactor(factors: Factor[]): Factor | null {
  for (const factor of factors) {
    if (factor.isPromo === true) continue;
    if (typeof factor.id !== 'string' || !factor.id.trim()) return null;
    return isPositiveDecimal(factor.multiplier, 4) ? factor : null;
  }
  return null;
}

export function pricedSize117(bouquet: Bouquet117, id: string | null, supplies: Map<string, Supply117>, factors: Factor[], season: boolean): { lines: QuoteMaterialLine[]; priceCents: number; costCents: number } | null {
  try {
    if (!bouquet || bouquet.active !== true) return null;
    const model = forSize117(bouquet, id);
    if (model.active !== true || !Array.isArray(factors) || factors.length === 0) return null;
    if (!supplies || typeof supplies.get !== 'function' || !suppliesAvailable(model.recipe, supplies)) return null;
    const lines = linesFromModel(model, supplies, id, season);
    if (!Array.isArray(lines) || lines.length === 0 || !validLines(lines)) return null;
    const normal = normalFactor(factors); if (!normal) return null;
    const summary = totals(lines, [normal]);
    if (!summary || !Array.isArray(summary.references)) return null;
    const costCents = summary.costCents, priceCents = summary.references[0]?.priceCents;
    if (typeof costCents !== 'number' || !Number.isSafeInteger(costCents) || costCents < 0 || typeof priceCents !== 'number' || !Number.isSafeInteger(priceCents) || priceCents <= 0) return null;
    return { lines, priceCents, costCents };
  } catch { return null; }
}
