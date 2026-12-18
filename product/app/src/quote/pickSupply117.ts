import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import type { Pair117, Part117 } from '../../../shared/src/domain/quote-options117';
import { changePair117 } from '../../../shared/src/domain/quote-options117';
import type { Supply117 } from '../../../shared/src/domain/bouquet-size117';
import { sameCatalog117, type Binding117, type Catalog117 } from './openEditor117';
import { lineFromMaterial } from '../../../shared/src/domain/quote';
import { editorPrice117 } from '../../../shared/src/domain/editor-price117';

export type Choice117 = {
  scope: Scope117;
  catalogKey: string;
  id: string;
  name: string;
  kind: string;
  recipeUnit: string;
  packagePriceCents: number;
  unitsPerPackage: number;
  seasonApplied: boolean;
  applyFactor: boolean;
};


type QuoteLine117 = ReturnType<typeof lineFromMaterial>;

function normalize117(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function sameScope117(a: Scope117, b: Scope117): boolean {
  return (
    a.workshop === b.workshop &&
    a.session === b.session &&
    a.proposal === b.proposal &&
    a.option === b.option &&
    a.revision === b.revision
  );
}

function safeLine117(
  line: QuoteLine117 | null | undefined,
): line is QuoteLine117 {
  return (
    line !== null &&
    line !== undefined &&
    typeof line.materialId === 'string' &&
    typeof line.name === 'string' &&
    typeof line.kind === 'string' &&
    typeof line.recipeUnit === 'string' &&
    typeof line.qty === 'string' &&
    line.qty === '1' &&
    line.measure === 'unidad' &&
    typeof line.packagePriceCents === 'number' &&
    Number.isSafeInteger(line.packagePriceCents) &&
    line.packagePriceCents > 0 &&
    typeof line.unitsPerPackage === 'number' &&
    Number.isSafeInteger(line.unitsPerPackage) &&
    line.unitsPerPackage > 0 &&
    typeof line.seasonApplied === 'boolean' &&
    typeof line.applyFactor === 'boolean'
  );
}

function freshLine117(
  supply: Supply117,
  season: boolean,
): QuoteLine117 | null {
  if (!supply.active || supply.pending === true) return null;
  if (
    !Number.isSafeInteger(supply.packagePriceCents) ||
    supply.packagePriceCents < 0 ||
    (supply.seasonPriceCents != null &&
      (!Number.isSafeInteger(supply.seasonPriceCents) ||
        supply.seasonPriceCents < 0))
  ) {
    return null;
  }

  try {
    const line = lineFromMaterial(supply, 'unidad', '1', season);
    if (!safeLine117(line)) return null;
    if (line.materialId !== supply.id) return null;
    return line;
  } catch {
    return null;
  }
}

function choiceFromLine117(
  line: QuoteLine117,
  supply: Supply117,
  scope: Scope117,
  catalogKey: string,
): Choice117 {
  return {
    scope,
    catalogKey,
    id: supply.id,
    name: line.name,
    kind: line.kind,
    recipeUnit: line.recipeUnit,
    packagePriceCents: line.packagePriceCents,
    unitsPerPackage: line.unitsPerPackage,
    seasonApplied: line.seasonApplied,
    applyFactor: line.applyFactor,
  };
}

function choiceMatchesLine117(
  choice: Choice117,
  line: QuoteLine117,
): boolean {
  return (
    line.materialId === choice.id &&
    line.name === choice.name &&
    line.kind === choice.kind &&
    line.recipeUnit === choice.recipeUnit &&
    line.packagePriceCents === choice.packagePriceCents &&
    line.unitsPerPackage === choice.unitsPerPackage &&
    line.seasonApplied === choice.seasonApplied &&
    line.applyFactor === choice.applyFactor
  );
}

function id117(value: string | null | undefined): string | null {
  return value === null || value === undefined ? null : value;
}

function sameMaterialLine117(
  existing: QuoteLine117,
  fresh: QuoteLine117,
): boolean {
  return (
    existing.materialId === fresh.materialId &&
    existing.name === fresh.name &&
    existing.kind === fresh.kind &&
    existing.recipeUnit === fresh.recipeUnit &&
    existing.packagePriceCents === fresh.packagePriceCents &&
    existing.unitsPerPackage === fresh.unitsPerPackage &&
    existing.seasonApplied === fresh.seasonApplied &&
    existing.applyFactor === fresh.applyFactor &&
    existing.measure === fresh.measure &&
    existing.measure === 'unidad' &&
    id117(existing.presentationId) === id117(fresh.presentationId) &&
    id117(existing.colorId) === id117(fresh.colorId) &&
    Boolean(existing.presentationMissing) ===
      Boolean(fresh.presentationMissing) &&
    (existing.otherPriceCents ?? null) === (fresh.otherPriceCents ?? null)
  );
}

function locatePart117(pair: Pair117, scope: Scope117): Part117 | null {
  const matches = pair.parts.filter(
    (part) =>
      part.id === scope.option &&
      part.recipe.scope.workshop === scope.workshop &&
      part.recipe.scope.session === scope.session &&
      part.recipe.scope.proposal === scope.proposal &&
      part.recipe.scope.option === scope.option,
  );
  return matches.length === 1 ? (matches[0] ?? null) : null;
}

export function findSupplies117(
  state: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  query: string,
): readonly Choice117[] | null {
  if (!sameCatalog117(state, ctx, expected)) return null;
  if (expected.workshop !== ctx.data.workshop) return null;
  if (expected.session !== ctx.data.sessionKey) return null;

  const needle = normalize117(query);
  const choices: Choice117[] = [];

  for (const [key, supply] of ctx.data.supplies.entries()) {
    if (key !== supply.id) continue;
    if (!supply.active || supply.pending === true) continue;
    if (!normalize117(supply.name).includes(needle)) continue;

    const line = freshLine117(supply, ctx.data.season);
    if (line === null) continue;

    choices.push(choiceFromLine117(line, supply, expected, ctx.key));
  }

  return choices;
}

export function insertSupply117(
  state: Binding117,
  ctx: Catalog117,
  choice: Choice117,
  newRowId: string,
): Binding117 | null {
  if (!sameCatalog117(state, ctx, choice.scope)) return null;
  if (state.catalogKey !== ctx.key) return null;
  if (choice.catalogKey !== ctx.key) return null;
  if (choice.scope.workshop !== ctx.data.workshop) return null;
  if (choice.scope.session !== ctx.data.sessionKey) return null;
  if (!sameScope117(choice.scope, state.pair.scope)) return null;
  if (typeof newRowId !== 'string' || newRowId.trim().length === 0) {
    return null;
  }

  const supply = ctx.data.supplies.get(choice.id);
  if (supply === undefined) return null;
  if (supply.id !== choice.id) return null;
  if (!supply.active || supply.pending === true) return null;

  const line = freshLine117(supply, ctx.data.season);
  if (line === null) return null;
  if (!choiceMatchesLine117(choice, line)) return null;

  for (const part of state.pair.parts) {
    for (const row of part.recipe.rows) {
      if (row.id === newRowId.trim()) return null;
    }
  }

  const part = locatePart117(state.pair, choice.scope);
  if (part === null) return null;
  if (part.status !== 'ready') return null;

  const rows = part.recipe.rows;
  if (rows.length > 60) return null;

  const sameMaterial = rows.filter((row) => row.line.materialId === choice.id);
  if (sameMaterial.length > 1) return null;

  if (sameMaterial.length === 1) {
    const existing = sameMaterial[0];
    if (existing === undefined) return null;
    if (!sameMaterialLine117(existing.line, line)) return null;
  } else if (rows.length >= 60) {
    return null;
  }

  const nextPair = changePair117(state.pair, choice.scope, {
    kind: 'recipe',
    change: {
      kind: 'add',
      row: { id: newRowId.trim(), line },
    },
  });
  if (nextPair === null) return null;

  const targetIndex = state.pair.parts.indexOf(part);
  const byIndex =
    targetIndex >= 0 ? nextPair.parts[targetIndex] : undefined;
  const nextPart =
    byIndex !== undefined && byIndex.id === part.id
      ? byIndex
      : nextPair.parts.find((candidate) => candidate.id === part.id);
  if (nextPart === undefined) return null;
  if (nextPart.status !== 'ready') return null;
  if (nextPart.recipe.rows.length > 60) return null;

  const price = editorPrice117(
    nextPart.recipe.rows.map((row) => row.line),
    nextPair.factors,
    nextPair.budget,
    nextPart.intent,
    nextPart.status,
  );
  if (price === null || price === undefined) return null;

  return {
    pair: nextPair,
    catalogKey: state.catalogKey,
    typed: state.typed,
  };
}
