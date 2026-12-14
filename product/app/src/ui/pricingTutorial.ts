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
/** Only a loss is said again: the row already shows «ganas», and rule 8 asks for nothing repeated. */
const loss = (priceCents: number, costCents: number) =>
  priceCents < costCents ? ` y pierdes ${pricingMoney(costCents - priceCents)}` : '';
/** How a price stands against the first one, in her words: «31 % menos», «20 % más» or «lo mismo». */
const against = (multiplier: string, baseMultiplier: string) => {
  const percent = Math.round((1 - Number(multiplier) / Number(baseMultiplier)) * 100);
  return percent > 0 ? `${percent} % menos que tu primer precio` : percent < 0 ? `${-percent} % más que tu primer precio`
    : 'lo mismo que tu primer precio';
};

export interface TutorialRow {
  isBase: boolean;
  multiplier: string;
  priceCents: number;
}

/**
 * What the line says when she touches a row: where the price comes from. P-39 round 2 (INFORME-GEMINI-380-real,
 * Blocker): the row's name is her data and can be anything («Al 69 %», «Mayoreo»), so the line never puts it inside the
 * sentence. It says «aquí» for the chosen row and «tu primer precio» for the base, which always comes first, and it
 * speaks with the row's own verbs («vendes», «ganas»).
 */
export function tutorialTapLine({ row, base, costCents, editable }: {
  row: TutorialRow; base: TutorialRow; costCents: number; editable: boolean;
}): string {
  const slide = editable ? ' Desliza para cambiarlo.' : '';
  if (row.isBase) {
    return `Te cuesta ${pricingMoney(costCents)} y aquí lo vendes en ${factorWord(row.multiplier)} veces eso: `
      + `${pricingMoney(row.priceCents)}${loss(row.priceCents, costCents)}.${slide}`;
  }
  return `Aquí es ${against(row.multiplier, base.multiplier)}, que es ${pricingMoney(base.priceCents)}: `
    + `lo vendes en ${pricingMoney(row.priceCents)}${loss(row.priceCents, costCents)}.${slide}`;
}

/**
 * What the line says when she lets go of the ruler. It never saves for her. A discount says its real percentage again,
 * so a row still named «Al 69 %» after a move does not teach a false sum.
 */
export function tutorialReleaseLine({ row, base, costCents }: { row: TutorialRow; base: TutorialRow; costCents: number }): string {
  const what = row.isBase ? `${factorWord(row.multiplier)} veces lo que te cuesta` : against(row.multiplier, base.multiplier);
  return `Ahora es ${what}: lo vendes en ${pricingMoney(row.priceCents)}${loss(row.priceCents, costCents)}.`;
}

/** Calcular porcentaje while the tutorial of Precios is on (same mark, no step of its own): the live result in her words. */
export function tutorialCalculatorLine({ percent, saleCents, costCents }: {
  percent: number; saleCents: number; costCents: number;
}): string {
  const less = 100 - percent;
  const what = less > 0 ? `${less} % menos que tu primer precio` : less < 0 ? `${-less} % más que tu primer precio`
    : 'lo mismo que tu primer precio';
  // «Vendes en $X» is already right above it (INFORME-GEMINI-387, Minor 5): the line adds only how it stands.
  return `Es ${what}${loss(saleCents, costCents)}.`;
}
