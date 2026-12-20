import type { Catalog117 } from '../quote/openEditor117';
import { pricedSize117 } from '../../../shared/src/domain/bouquet-size117';
import { sameEffectivePresentation545 } from '../../../shared/src/domain/addition-catalog117';
import {
  normalizeExtras545,
  type Extra545,
  type Ingredient545,
} from '../../../shared/src/domain/additions117';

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
      ({
        materialId,
        name,
        recipeUnit,
        qty,
        measure,
        unitsPerPackage,
        presentationId,
        presentationLabel,
      }) => ({
        materialId,
        name,
        recipeUnit,
        qty,
        measure,
        unitsPerPackage,
        ...(typeof presentationId === 'string' && presentationId.length > 0
          ? { presentationId }
          : {}),
        ...(typeof presentationLabel === 'string' && presentationLabel.length > 0
          ? { presentationLabel }
          : {}),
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

function sameIngredientBase545(
  snapshot: Ingredient545,
  current: Ingredient545,
): boolean {
  return (
    snapshot.materialId === current.materialId &&
    snapshot.name === current.name &&
    snapshot.recipeUnit === current.recipeUnit &&
    snapshot.qty === current.qty &&
    snapshot.measure === current.measure &&
    snapshot.unitsPerPackage === current.unitsPerPackage
  );
}

function sameIngredient545(
  snapshot: Ingredient545,
  current: Ingredient545,
): boolean {
  if (!sameIngredientBase545(snapshot, current)) return false;
  return sameEffectivePresentation545(snapshot, current);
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
    if (
      !match ||
      match.kind !== 'model' ||
      match.id !== model.id ||
      match.name !== model.name ||
      match.size !== model.size ||
      match.price !== model.price ||
      match.lines.length !== model.lines.length
    ) {
      return false;
    }
    for (let index = 0; index < match.lines.length; index += 1) {
      const currentLine = match.lines[index];
      const snapshotLine = model.lines[index];
      if (
        !currentLine ||
        !snapshotLine ||
        !sameIngredient545(snapshotLine, currentLine)
      ) {
        return false;
      }
    }
  }
  return true;
}
