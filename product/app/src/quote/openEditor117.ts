import { pricedSize117 } from "../../../shared/src/domain/bouquet-size117";
import type { Bouquet117 } from "../../../shared/src/domain/bouquet-size117";
import type { Scope117, Recipe117, Row117 } from "../../../shared/src/domain/recipe-edit117";
import type { Part117, Pair117 } from "../../../shared/src/domain/quote-options117";
import type { Intent117 } from "../../../shared/src/domain/editor-price117";
import { editorPrice117 } from "../../../shared/src/domain/editor-price117";
import { byBudget117 } from "../../../shared/src/domain/budget117";
import { isMultiplier } from "../../../shared/src/domain/workshop-pricing";
import type { BudgetData117 } from "../ui/budgetPanel117";
import { resolveSeasonToday117, seasonCatalog117, type SeasonOpts117 } from "./season117";
import type { DiscountBook117 } from "./discountV2_117";

export type SeasonMode117 = { on: boolean } & SeasonOpts117;

export type Catalog117 = { data: BudgetData117; key: string };
export type Pick117 =
  | { kind: "start" }
  | { kind: "bouquet"; id: string; sizeId: string | null };
export type Source117 = {
  workshop: string;
  session: string;
  catalogKey: string;
  pick: Pick117;
  amountCents: number | null;
  priceCents: number | null;
};
export type Binding117 = {
  pair: Pair117;
  catalogKey: string;
  typed: ReadonlyMap<string, string>;
  /** Web opt-in season mode; absence preserves the legacy/Android global behavior. */
  useSeasonPrices?: boolean;
  /** Metadata v2 aparte (nunca viaja dentro de quote/draft117/intent). */
  discountV2?: DiscountBook117;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCanonical(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

function isSafeNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isPositiveSafe(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function validScope(value: unknown): value is Scope117 {
  if (!isRecord(value)) return false;
  if (!isCanonical(value.workshop)) return false;
  if (!isCanonical(value.session)) return false;
  if (!isCanonical(value.proposal)) return false;
  if (!isCanonical(value.option)) return false;
  return (
    typeof value.revision === "number" &&
    Number.isSafeInteger(value.revision) &&
    value.revision >= 0
  );
}

function copyScope(scope: Scope117): Scope117 {
  return {
    workshop: scope.workshop,
    session: scope.session,
    proposal: scope.proposal,
    option: scope.option,
    revision: scope.revision,
  };
}

function validPick(value: unknown): value is Pick117 {
  if (!isRecord(value)) return false;
  if (value.kind === "start") return true;
  if (value.kind !== "bouquet") return false;
  if (!isCanonical(value.id)) return false;
  return value.sizeId === null || isCanonical(value.sizeId);
}

function validFactors(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  let bases = 0;
  for (const raw of value as unknown[]) {
    if (!isRecord(raw)) return false;
    if (!isCanonical(raw.id)) return false;
    if (ids.has(raw.id)) return false;
    ids.add(raw.id);
    if (typeof raw.label !== "string") return false;
    if (typeof raw.multiplier !== "string" || !isMultiplier(raw.multiplier)) return false;
    if (typeof raw.isBase !== "boolean") return false;
    if (raw.isBase) bases += 1;
    if (raw.isPromo !== undefined && typeof raw.isPromo !== "boolean") return false;
    if (raw.isBase && raw.isPromo === true) return false;
  }
  return bases === 1;
}

function validCatalog(ctx: unknown): ctx is Catalog117 {
  if (!isRecord(ctx)) return false;
  if (!isCanonical(ctx.key)) return false;
  if (!isRecord(ctx.data)) return false;
  const data = ctx.data;
  if (!isCanonical(data.workshop)) return false;
  if (!isCanonical(data.sessionKey)) return false;
  if (!Array.isArray(data.bouquets)) return false;
  if (!(data.supplies instanceof Map)) return false;
  if (!validFactors(data.factors)) return false;
  if (typeof data.season !== "boolean") return false;
  if (!Array.isArray(data.sales)) return false;
  return true;
}

function isBinding(value: unknown): value is Binding117 {
  if (!isRecord(value)) return false;
  if (!isCanonical(value.catalogKey)) return false;
  if (!isRecord(value.pair)) return false;
  const pair = value.pair;
  if (!validScope(pair.scope)) return false;
  if (!Array.isArray(pair.parts)) return false;
  if (!Array.isArray(pair.factors)) return false;
  if (!validFactors(pair.factors)) return false;
  if (
    !(
      pair.budget === null ||
      isPositiveSafe(pair.budget)
    )
  ) {
    return false;
  }
  if (
    typeof value.typed !== "object" ||
    value.typed === null ||
    typeof (value.typed as { get?: unknown }).get !== "function"
  ) {
    return false;
  }
  return true;
}


export function sameCatalog117(
  state: Binding117,
  ctx: Catalog117,
  expected: Scope117,
): boolean {
  try {
    if (!isBinding(state)) return false;
    if (!validCatalog(ctx)) return false;
    if (!validScope(expected)) return false;
    if (state.catalogKey !== ctx.key) return false;
    if (expected.workshop !== ctx.data.workshop) return false;
    if (expected.session !== ctx.data.sessionKey) return false;
    const scope = state.pair.scope;
    return (
      expected === scope && // reject events after reopening same proposal/session/revision
      scope.workshop === expected.workshop &&
      scope.session === expected.session &&
      scope.proposal === expected.proposal &&
      scope.option === expected.option &&
      scope.revision === expected.revision
    );
  } catch {
    return false;
  }
}

export function part117(
  ctx: Catalog117,
  scope: Scope117,
  pick: Pick117,
  seasonMode?: SeasonMode117,
): Part117 | null {
  try {
    if (!validCatalog(ctx)) return null;
    if (!validScope(scope)) return null;
    if (!validPick(pick)) return null;
    if (scope.workshop !== ctx.data.workshop) return null;
    if (scope.session !== ctx.data.sessionKey) return null;
    const pricingCtx = seasonMode
      ? seasonCatalog117(ctx, seasonMode.on, resolveSeasonToday117(seasonMode))
      : ctx;

    const intent: Intent117 = { kind: "auto" };

    if (pick.kind === "start") {
      const recipe: Recipe117 = {
        scope: copyScope(scope),
        rows: [],
      };
      return {
      id: scope.option,
        model: null,
        size: null,
        recipe,
        intent,
        status: "ready",
        description: "",
        photoKey: null,
      };
    }

    const matches: Bouquet117[] = [];
    for (const bouquet of ctx.data.bouquets) {
      if (isRecord(bouquet) && bouquet.id === pick.id) {
        matches.push(bouquet);
      }
    }
    if (matches.length !== 1) return null;
    const bouquet = matches[0];
    if (bouquet === undefined) return null;
    if (bouquet.active !== true) return null;
    if (!Array.isArray(bouquet.sizes)) return null;

    const sizeMatches: Bouquet117["sizes"] = [];
    for (const size of bouquet.sizes) {
      if (isRecord(size) && size.id === pick.sizeId) {
        sizeMatches.push(size);
      }
    }
    if (sizeMatches.length !== 1) return null;
    const size = sizeMatches[0];
    if (size === undefined) return null;

    const priced = pricedSize117(
      bouquet,
      pick.sizeId,
      pricingCtx.data.supplies,
      pricingCtx.data.factors,
      pricingCtx.data.season,
    );
    if (priced === null || !isRecord(priced)) return null;
    if (!Array.isArray(priced.lines)) return null;
    if (!isSafeNonNegative(priced.priceCents)) return null;
    if (!isSafeNonNegative(priced.costCents)) return null;

    const rows: Row117[] = priced.lines.map((line, index) => {
      const clonedLine: Row117["line"] = { ...line };
      return { id: `row-${index + 1}`, line: clonedLine };
    });

    const pricedCheck = editorPrice117(
      rows.map((row) => row.line),
      ctx.data.factors,
      null,
      intent,
      "ready",
    );
    if (pricedCheck === null) return null;
    if (!isSafeNonNegative(pricedCheck.priceCents)) return null;

    const recipe: Recipe117 = {
      scope: copyScope(scope),
      rows,
    };
    return {
      id: scope.option,
      model: pick.id,
      size: pick.sizeId,
      recipe,
      intent,
      status: "ready",
      description: "",
      photoKey: null,
    };
  } catch {
    return null;
  }
}

export function open117(
  ctx: Catalog117,
  scope: Scope117,
  source: Source117,
  seasonMode?: SeasonMode117,
): Binding117 | null {
  try {
    if (!validCatalog(ctx)) return null;
    if (!validScope(scope)) return null;
    if (scope.revision !== 0) return null;
    if (!isRecord(source)) return null;
    if (!isCanonical(source.workshop)) return null;
    if (!isCanonical(source.session)) return null;
    if (!isCanonical(source.catalogKey)) return null;
    if (!validPick(source.pick)) return null;
    if (
      !(
        source.amountCents === null ||
        isPositiveSafe(source.amountCents)
      )
    ) {
      return null;
    }
    if (
      !(
        source.priceCents === null ||
        isSafeNonNegative(source.priceCents)
      )
    ) {
      return null;
    }
    if (source.catalogKey !== ctx.key) return null;
    if (source.workshop !== ctx.data.workshop) return null;
    if (source.session !== ctx.data.sessionKey) return null;
    if (scope.workshop !== ctx.data.workshop) return null;
    if (scope.session !== ctx.data.sessionKey) return null;
    if (scope.workshop !== source.workshop) return null;
    if (scope.session !== source.session) return null;

    const pick = source.pick;
    const budget = source.amountCents;
    const pricingCtx = seasonMode
      ? seasonCatalog117(ctx, seasonMode.on, resolveSeasonToday117(seasonMode))
      : ctx;

    if (pick.kind === "start" || budget === null) {
      if (source.priceCents !== null) return null;
    } else {
      if (source.priceCents === null) return null;
    }

    const part = part117(pricingCtx, scope, pick);
    if (part === null) return null;

    const factors = pricingCtx.data.factors.map((factor) => ({ ...factor }));

    if (pick.kind !== "start" && budget !== null) {
      const offers = byBudget117(
        pricingCtx.data.workshop,
        budget,
        pricingCtx.data.bouquets,
        pricingCtx.data.supplies,
        pricingCtx.data.factors,
        pricingCtx.data.season,
        pricingCtx.data.sales,
      );
      if (!isRecord(offers)) return null;
      if (!Array.isArray(offers.fits)) return null;
      if (!Array.isArray(offers.closest)) return null;

      const exact: Record<string, unknown>[] = [];
      for (const group of [offers.fits, offers.closest]) {
        for (const offer of group as unknown[]) {
          if (
            isRecord(offer) &&
            offer.modelId === pick.id &&
            offer.sizeId === pick.sizeId
          ) {
            exact.push(offer);
          }
        }
      }
      if (exact.length !== 1) return null;
      const offer = exact[0];
      if (offer === undefined) return null;
      if (!isSafeNonNegative(offer.suggestedCents)) return null;
      if (offer.suggestedCents !== source.priceCents) return null;

      const priceCheck = editorPrice117(
        part.recipe.rows.map((row) => row.line),
        pricingCtx.data.factors,
        budget,
        part.intent,
        part.status,
      );
      if (priceCheck === null) return null;
      if (!isSafeNonNegative(priceCheck.priceCents)) return null;
      if (priceCheck.priceCents !== source.priceCents) return null;
    }

    const pair: Pair117 = {
      scope: copyScope(scope),
      parts: [part],
      budget,
      factors,
    };
    return {
      pair,
      catalogKey: ctx.key,
      typed: new Map<string, string>(),
      ...(seasonMode ? { useSeasonPrices: seasonMode.on } : {}),
    };
  } catch {
    return null;
  }
}
