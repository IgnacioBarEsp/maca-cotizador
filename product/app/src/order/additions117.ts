import type { Catalog117 } from '../quote/openEditor117';
import { pricedSize117 } from '../../../shared/src/domain/bouquet-size117';
import { normalizeExtras545, type Extra545 } from '../../../shared/src/domain/additions117';

const normalizeName545 = (value: string): string =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function choices545(ctx: Catalog117): Array<Extract<Extra545, { kind: 'model' }>> {
  const choices: Array<Extract<Extra545, { kind: 'model' }>> = [];
  for (const bouquet of ctx.data.bouquets) {
    if (!bouquet.active) continue;
    const size = bouquet.sizes[0];
    if (!size) continue;
    const priced = pricedSize117(
      bouquet,
      size.id,
      ctx.data.supplies,
      ctx.data.factors,
      ctx.data.season,
    );
    if (!priced || priced.lines.some((line) => line.presentationMissing)) continue;
    const lines = priced.lines.map(
      ({ materialId, name, recipeUnit, qty, measure, unitsPerPackage }) => ({
        materialId,
        name,
        recipeUnit,
        qty,
        measure,
        unitsPerPackage,
      }),
    );
    const choice: Extract<Extra545, { kind: 'model' }> = {
      kind: 'model',
      id: bouquet.id,
      name: bouquet.name,
      size: size.label,
      price: priced.priceCents,
      lines,
    };
    const normalized = normalizeExtras545([choice]);
    const value = normalized?.[0];
    if (value?.kind === 'model') choices.push(value);
  }
  return choices;
}

export function detailSource545(
  ctx: Catalog117,
  name: string,
): { materialId: string | null; unit: string } {
  const target = normalizeName545(name);
  let match: { materialId: string; unit: string } | null = null;
  for (const supply of ctx.data.supplies.values()) {
    if (!supply.active || supply.pending || supply.applyFactor !== false) continue;
    if (normalizeName545(supply.name) !== target) continue;
    if (match) return { materialId: null, unit: 'pieza' };
    match = { materialId: supply.id, unit: supply.recipeUnit };
  }
  return match ?? { materialId: null, unit: 'pieza' };
}

export function checkChoices545(ctx: Catalog117, extras: readonly Extra545[]): boolean {
  if (extras.length === 0) return true;
  const current = choices545(ctx);
  for (const extra of extras) {
    if (extra.kind === 'detail') {
      const source = detailSource545(ctx, extra.name);
      if (source.materialId !== extra.materialId || source.unit !== extra.unit) return false;
      continue;
    }
    if (extra.kind !== 'model') continue;
    const normalized = normalizeExtras545([extra]);
    const model = normalized?.[0];
    if (!model || model.kind !== 'model') return false;
    const matches = current.filter((choice) => choice.id === model.id);
    if (matches.length !== 1) return false;
    const match = matches[0];
    if (!match || JSON.stringify(match) !== JSON.stringify(model)) return false;
  }
  return true;
}
