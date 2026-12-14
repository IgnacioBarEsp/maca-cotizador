// #352 (P-39, variant B): the one line that teaches Precios y descuentos with her own bouquet. Pure, so its words are tested.
import { modelCost, type Catalog } from '../catalog/repository';
import type { Factor, Totals } from '../../../shared/src/domain/pricing';
import { pricingMoney } from './pricingPreview';

export const PRICING_EXAMPLE_LIMIT = 5;

type Example = { model: Catalog['models'][number]; totals: Totals };

/**
 * Her bouquets with a cost, the most recently quoted first (then in catalog order), at most five: «Cambiar» lists them
 * in place and the first one is the example.
 */
export function pricingExamples(catalog: Catalog, factors: Factor[], quotes: readonly { modelId: string | null; createdAt: string }[],
  limit = PRICING_EXAMPLE_LIMIT): Example[] {
  const lastQuoted = new Map<string, string>();
  for (const quote of quotes) {
    if (!quote.modelId) continue;
    const before = lastQuoted.get(quote.modelId);
    if (!before || quote.createdAt > before) lastQuoted.set(quote.modelId, quote.createdAt);
  }
  const examples: Example[] = [];
  catalog.models.forEach((model) => {
    const cost = modelCost(model, catalog.materials, factors);
    if (cost.ok) examples.push({ model, totals: cost.totals });
  });
  return examples
    .map((example, index) => ({ example, index, at: lastQuoted.get(example.model.id) ?? '' }))
    .sort((left, right) => (right.at > left.at ? 1 : right.at < left.at ? -1 : left.index - right.index))
    .slice(0, limit)
    .map(({ example }) => example);
}

const factorWord = (multiplier: string) => String(Number(multiplier));
const keep = (priceCents: number, costCents: number) => {
  const gain = priceCents - costCents;
  return gain < 0 ? `y pierdes ${pricingMoney(-gain)}` : `y te quedan ${pricingMoney(gain)}`;
};

export interface TutorialRow {
  name: string;
  isBase: boolean;
  multiplier: string;
  priceCents: number;
}

/** What the line says when she touches a row: where the price comes from and what she keeps. */
export function tutorialTapLine({ row, base, costCents, editable }: {
  row: TutorialRow; base: TutorialRow; costCents: number; editable: boolean;
}): string {
  const slide = editable ? ' Desliza para cambiarlo.' : '';
  if (row.isBase) {
    return `Te cuesta ${pricingMoney(costCents)} y ${row.name} lo multiplica por ${factorWord(row.multiplier)}: `
      + `lo das en ${pricingMoney(row.priceCents)} ${keep(row.priceCents, costCents)}.${slide}`;
  }
  const percent = Math.round((1 - Number(row.multiplier) / Number(base.multiplier)) * 100);
  const change = percent > 0 ? `le baja ${percent} %` : percent < 0 ? `le sube ${-percent} %` : 'lo deja igual';
  return `${base.name} lo das en ${pricingMoney(base.priceCents)}; ${row.name} ${change}: `
    + `lo das en ${pricingMoney(row.priceCents)} ${keep(row.priceCents, costCents)}.${slide}`;
}

/** What the line says when she lets go of the ruler. It never saves for her. */
export function tutorialReleaseLine(priceCents: number, costCents: number): string {
  return `Queda en ${pricingMoney(priceCents)} ${keep(priceCents, costCents)}.`;
}

/** Calcular porcentaje while the tutorial of Precios is on (same mark, no step of its own): the live result in her words. */
export function tutorialCalculatorLine({ baseName, percent, saleCents, costCents }: {
  baseName: string; percent: number; saleCents: number; costCents: number;
}): string {
  const less = 100 - percent;
  const what = less > 0 ? `es ${baseName} con ${less} % menos` : less < 0 ? `es ${baseName} con ${-less} % más` : `es ${baseName} tal cual`;
  return `Lo das en ${pricingMoney(saleCents)}: ${what} ${keep(saleCents, costCents)}.`;
}
