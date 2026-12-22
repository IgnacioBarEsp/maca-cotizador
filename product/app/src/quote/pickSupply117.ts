import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import type { Pair117, Part117 } from '../../../shared/src/domain/quote-options117';
import { changePair117 } from '../../../shared/src/domain/quote-options117';
import type { Supply117 } from '../../../shared/src/domain/bouquet-size117';
import { sameCatalog117, type Binding117, type Catalog117 } from './openEditor117';
import { resolveSeasonToday117, seasonCatalog117 } from './season117';
import { lineFromMaterial } from '../../../shared/src/domain/quote';
import { editorPrice117 } from '../../../shared/src/domain/editor-price117';
import {
  isPendingPresentation,
  isValidPresentation,
  MAX_UNITS_PER_PACKAGE,
  type MaterialPresentation,
} from '../../../shared/src/domain/material-presentations';

export type Choice117 = {
  scope: Scope117;
  catalogKey: string;
  id: string;
  name: string;
  kind: string;
  recipeUnit: string;
  packagePriceCents: number | null;
  unitsPerPackage: number | null;
  seasonApplied: boolean;
  applyFactor: boolean;
  presentationId?: string | null;
  presentationLabel?: string;
  presentationSize?: string;
  colorId?: string | null;
  pending?: boolean;
  presentationPending?: boolean;
  selectable?: boolean;
  disabled?: boolean;
  otherPriceCents?: number | null;
  presentations?: readonly Choice117[];
};


type QuoteLine117 = ReturnType<typeof lineFromMaterial>;

function normalize117(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function matchesComposite117(parts: readonly (string | null | undefined)[], query: string): boolean {
  const tokens = normalize117(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = normalize117(parts.filter((part): part is string => typeof part === 'string').join(' '));
  return tokens.every((token) => haystack.includes(token));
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

function explicitPresentation117(line: QuoteLine117): boolean {
  return (
    typeof line.presentationId === 'string' &&
    line.presentationId.trim().length > 0 &&
    line.presentationId.trim() === line.presentationId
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
    line.packagePriceCents >= 0 &&
    (line.packagePriceCents > 0 || explicitPresentation117(line)) &&
    typeof line.unitsPerPackage === 'number' &&
    Number.isSafeInteger(line.unitsPerPackage) &&
    line.unitsPerPackage > 0 &&
    line.unitsPerPackage <= MAX_UNITS_PER_PACKAGE &&
    typeof line.seasonApplied === 'boolean' &&
    typeof line.applyFactor === 'boolean' &&
    line.presentationMissing !== true &&
    (line.presentationId === undefined ||
      line.presentationId === null ||
      typeof line.presentationId === 'string') &&
    (line.presentationLabel === undefined ||
      typeof line.presentationLabel === 'string') &&
    (line.presentationSize === undefined ||
      typeof line.presentationSize === 'string') &&
    (line.colorId === undefined ||
      line.colorId === null ||
      typeof line.colorId === 'string') &&
    (line.otherPriceCents === undefined ||
      line.otherPriceCents === null ||
      (typeof line.otherPriceCents === 'number' &&
        Number.isSafeInteger(line.otherPriceCents) &&
        line.otherPriceCents >= 0))
  );
}

function configuredPresentations117(supply: Supply117): MaterialPresentation[] {
  return Array.isArray(supply.presentations) ? supply.presentations : [];
}

function matchingPresentations117(
  supply: Supply117,
  presentationId: string,
): MaterialPresentation[] {
  return configuredPresentations117(supply).filter(
    (presentation) =>
      presentation !== null &&
      presentation !== undefined &&
      presentation.id === presentationId,
  );
}

function validPresentationUnits117(presentation: MaterialPresentation): boolean {
  return (
    Number.isSafeInteger(presentation.unitsPerPackage) &&
    presentation.unitsPerPackage >= 1 &&
    presentation.unitsPerPackage <= MAX_UNITS_PER_PACKAGE
  );
}

function activePresentationColor117(
  supply: Supply117,
  presentation: MaterialPresentation,
): boolean {
  if (presentation.colorId == null) return true;
  return (
    Array.isArray(supply.colors) &&
    supply.colors.some(
      (color) =>
        color !== null &&
        color !== undefined &&
        color.id === presentation.colorId &&
        color.active === true,
    )
  );
}

function visiblePresentation117(
  supply: Supply117,
  presentation: MaterialPresentation,
): boolean {
  if (presentation.active !== true) return false;
  if (!activePresentationColor117(supply, presentation)) return false;
  if (isValidPresentation(presentation)) return true;
  return isPendingPresentation(presentation) && validPresentationUnits117(presentation);
}

function freshLine117(
  supply: Supply117,
  season: boolean,
  presentationId: string | null = null,
  colorId: string | null = null,
): QuoteLine117 | null {
  if (!supply.active || supply.pending === true) return null;

  const hasPresentations = configuredPresentations117(supply).length > 0;
  let selectedPresentation: MaterialPresentation | null = null;
  let effectiveColorId: string | null = colorId;

  if (presentationId !== null) {
    const matches = matchingPresentations117(supply, presentationId);
    if (matches.length !== 1) return null;
    const presentation = matches[0];
    if (presentation === undefined) return null;
    if (!visiblePresentation117(supply, presentation)) return null;
    if (!isValidPresentation(presentation)) return null;
    const expectedColor = presentation.colorId ?? null;
    if (effectiveColorId !== expectedColor) return null;
    selectedPresentation = presentation;
    effectiveColorId = expectedColor;
  } else {
    if (hasPresentations) return null;
    if (colorId !== null) return null;
    if (
      !Number.isSafeInteger(supply.packagePriceCents) ||
      supply.packagePriceCents < 0 ||
      (supply.seasonPriceCents != null &&
        (!Number.isSafeInteger(supply.seasonPriceCents) ||
          supply.seasonPriceCents < 0))
    ) {
      return null;
    }
  }

  try {
    const line = lineFromMaterial(
      supply,
      'unidad',
      '1',
      season,
      null,
      presentationId,
      effectiveColorId,
    );
    if (!safeLine117(line)) return null;
    if (line.materialId !== supply.id) return null;

    if (selectedPresentation !== null) {
      if (line.presentationId !== selectedPresentation.id) return null;
      if (line.presentationLabel !== selectedPresentation.label) return null;
      if ((line.presentationSize ?? null) !== (selectedPresentation.size ?? null)) {
        return null;
      }
      if ((line.colorId ?? null) !== (selectedPresentation.colorId ?? null)) {
        return null;
      }
    } else if (line.presentationId != null) {
      return null;
    }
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
  const presentationId = line.presentationId ?? null;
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
    presentationId,
    ...(line.presentationLabel === undefined
      ? {}
      : { presentationLabel: line.presentationLabel }),
    ...(line.presentationSize === undefined
      ? {}
      : { presentationSize: line.presentationSize }),
    ...(presentationId === null ? {} : { colorId: line.colorId ?? null }),
    otherPriceCents: line.otherPriceCents ?? null,
    pending: false,
    selectable: true,
  };
}

function pendingChoice117(
  supply: Supply117,
  presentation: MaterialPresentation,
  scope: Scope117,
  catalogKey: string,
): Choice117 {
  return {
    scope,
    catalogKey,
    id: supply.id,
    name: supply.name,
    kind: supply.kind,
    recipeUnit: supply.recipeUnit,
    packagePriceCents: null,
    unitsPerPackage: presentation.unitsPerPackage,
    seasonApplied: false,
    applyFactor: supply.applyFactor,
    presentationId: presentation.id,
    presentationLabel: presentation.label,
    ...(presentation.size === undefined ? {} : { presentationSize: presentation.size }),
    colorId: presentation.colorId ?? null,
    otherPriceCents: null,
    pending: true,
    presentationPending: true,
    selectable: false,
    disabled: true,
  };
}

function presentationRow117(
  supply: Supply117,
  presentations: readonly Choice117[],
  scope: Scope117,
  catalogKey: string,
): Choice117 {
  return {
    scope,
    catalogKey,
    id: supply.id,
    name: supply.name,
    kind: supply.kind,
    recipeUnit: supply.recipeUnit,
    packagePriceCents: null,
    unitsPerPackage: null,
    seasonApplied: false,
    applyFactor: supply.applyFactor,
    presentationId: null,
    pending: false,
    presentationPending: false,
    selectable: false,
    presentations,
  };
}

function choiceMatchesLine117(
  choice: Choice117,
  line: QuoteLine117,
): boolean {
  if (choice.pending === true || choice.presentationPending === true) return false;
  if (choice.selectable === false || choice.disabled === true) return false;
  if (typeof choice.packagePriceCents !== 'number') return false;
  if (typeof choice.unitsPerPackage !== 'number') return false;
  return (
    line.materialId === choice.id &&
    line.name === choice.name &&
    line.kind === choice.kind &&
    line.recipeUnit === choice.recipeUnit &&
    line.packagePriceCents === choice.packagePriceCents &&
    line.unitsPerPackage === choice.unitsPerPackage &&
    line.seasonApplied === choice.seasonApplied &&
    line.applyFactor === choice.applyFactor &&
    id117(line.presentationId) === id117(choice.presentationId) &&
    (line.presentationLabel ?? null) === (choice.presentationLabel ?? null) &&
    (line.presentationSize ?? null) === (choice.presentationSize ?? null) &&
    (line.colorId ?? null) === (choice.colorId ?? null) &&
    (choice.otherPriceCents === undefined ||
      (line.otherPriceCents ?? null) === (choice.otherPriceCents ?? null))
  );
}

function id117(value: string | null | undefined): string | null {
  return value === null || value === undefined ? null : value;
}

function sameIdentity117(
  a: Pick<QuoteLine117, 'materialId' | 'presentationId' | 'colorId'>,
  b: Pick<QuoteLine117, 'materialId' | 'presentationId' | 'colorId'>,
): boolean {
  return (
    a.materialId === b.materialId &&
    id117(a.presentationId) === id117(b.presentationId) &&
    id117(a.colorId) === id117(b.colorId)
  );
}

function existingIdentityAllowed117(
  supply: Supply117,
  line: QuoteLine117,
): boolean {
  const presentationId = id117(line.presentationId);
  const colorId = id117(line.colorId);
  if (presentationId === null) return colorId === null;
  const matches = matchingPresentations117(supply, presentationId);
  const presentation = matches[0];
  return (
    matches.length === 1 &&
    presentation !== undefined &&
    (presentation.colorId ?? null) === colorId
  );
}

function sameMaterialLine117(
  existing: QuoteLine117,
  fresh: QuoteLine117,
): boolean {
  return (
    sameIdentity117(existing, fresh) &&
    existing.name === fresh.name &&
    existing.kind === fresh.kind &&
    existing.recipeUnit === fresh.recipeUnit &&
    existing.packagePriceCents === fresh.packagePriceCents &&
    existing.unitsPerPackage === fresh.unitsPerPackage &&
    existing.seasonApplied === fresh.seasonApplied &&
    existing.applyFactor === fresh.applyFactor &&
    existing.measure === fresh.measure &&
    existing.measure === 'unidad' &&
    (existing.presentationLabel ?? null) === (fresh.presentationLabel ?? null) &&
    (existing.presentationSize ?? null) === (fresh.presentationSize ?? null) &&
    (existing.colorLabel ?? null) === (fresh.colorLabel ?? null) &&
    (existing.colorHex ?? null) === (fresh.colorHex ?? null) &&
    Boolean(existing.presentationMissing) ===
      Boolean(fresh.presentationMissing) &&
    (existing.otherPriceCents ?? null) === (fresh.otherPriceCents ?? null)
  );
}

function onlyZeroRows117(
  rows: readonly { readonly line: QuoteLine117 }[],
): boolean {
  return (
    rows.length > 0 &&
    rows.every((row) => row.line.packagePriceCents === 0)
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

  const choices: Choice117[] = [];
  const pricingCtx = typeof state.useSeasonPrices === 'boolean'
    ? seasonCatalog117(ctx, state.useSeasonPrices, resolveSeasonToday117())
    : ctx;

  for (const [key, supply] of pricingCtx.data.supplies.entries()) {
    if (key !== supply.id) continue;
    if (!supply.active || supply.pending === true) continue;

    const configured = configuredPresentations117(supply);
    if (configured.length > 0) {
      const options: Choice117[] = [];
      const seen = new Set<string>();
      for (const presentation of configured) {
        if (
          presentation === null ||
          presentation === undefined ||
          typeof presentation.id !== 'string' ||
          presentation.id.trim().length === 0 ||
          seen.has(presentation.id)
        ) {
          continue;
        }
        if (!visiblePresentation117(supply, presentation)) continue;
        seen.add(presentation.id);
        if (
          !matchesComposite117(
            [supply.name, presentation.label, presentation.size],
            query,
          )
        ) {
          continue;
        }

        if (isPendingPresentation(presentation)) {
          options.push(pendingChoice117(supply, presentation, expected, ctx.key));
          continue;
        }
        if (!isValidPresentation(presentation)) continue;

        const line = freshLine117(
          supply,
          ctx.data.season,
          presentation.id,
          presentation.colorId ?? null,
        );
        if (line === null) continue;
        options.push(choiceFromLine117(line, supply, expected, ctx.key));
      }

      if (options.length === 0) continue;
      if (options.length === 1) {
        const only = options[0];
        if (only === undefined) continue;
        choices.push({ ...only, presentations: [only] });
      } else {
        choices.push(presentationRow117(supply, options, expected, ctx.key));
      }
      continue;
    }

    if (!matchesComposite117([supply.name], query)) continue;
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
  qty?: string,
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

  const pricingCtx = typeof state.useSeasonPrices === 'boolean'
    ? seasonCatalog117(ctx, state.useSeasonPrices, resolveSeasonToday117())
    : ctx;
  const supply = pricingCtx.data.supplies.get(choice.id);
  if (supply === undefined) return null;
  if (supply.id !== choice.id) return null;
  if (!supply.active || supply.pending === true) return null;

  if (choice.pending === true || choice.presentationPending === true) return null;
  if (choice.selectable === false || choice.disabled === true) return null;
  if (choice.presentations !== undefined && choice.presentations.length > 1) {
    return null;
  }

  const configured = configuredPresentations117(supply);
  let line: QuoteLine117 | null = null;

  if (configured.length > 0) {
    if (
      typeof choice.presentationId !== 'string' ||
      choice.presentationId.trim().length === 0
    ) {
      return null;
    }
    if (choice.presentationId.trim() !== choice.presentationId) return null;
    const matches = matchingPresentations117(supply, choice.presentationId);
    if (matches.length !== 1) return null;
    const presentation = matches[0];
    if (presentation === undefined) return null;
    if (!visiblePresentation117(supply, presentation)) return null;
    if (!isValidPresentation(presentation)) return null;
    if ((choice.colorId ?? null) !== (presentation.colorId ?? null)) return null;
    line = freshLine117(
      supply,
      ctx.data.season,
      presentation.id,
      presentation.colorId ?? null,
    );
  } else {
    if (choice.presentationId !== undefined && choice.presentationId !== null) {
      return null;
    }
    if (choice.colorId !== undefined && choice.colorId !== null) return null;
    line = freshLine117(supply, ctx.data.season);
  }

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

  const sameMaterial = rows.filter((row) => row.line.materialId === line.materialId);
  const sameIdentity = sameMaterial.filter((row) => sameIdentity117(row.line, line));
  if (sameIdentity.length > 1) return null;

  const existing = sameIdentity[0];
  if (existing !== undefined) {
    if (!sameMaterialLine117(existing.line, line)) return null;
  } else if (rows.length >= 60) {
    return null;
  }
  if (
    sameMaterial.some(
      (row) => row !== existing && !existingIdentityAllowed117(supply, row.line),
    )
  ) {
    return null;
  }

  const nextPair = changePair117(state.pair, choice.scope, {
    kind: 'recipe',
    change: {
      kind: 'add',
      row: { id: newRowId.trim(), line },
      ...(qty === undefined ? {} : { qty }),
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
  if (
    (price === null || price === undefined) &&
    !onlyZeroRows117(nextPart.recipe.rows)
  ) {
    return null;
  }

  return {
    ...state,
    pair: nextPair,
    catalogKey: state.catalogKey,
    typed: state.typed,
  };
}
