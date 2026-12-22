import type { Scope117 } from "../../../shared/src/domain/recipe-edit117";
import type { BudgetAction117 } from "../ui/budgetPanel117";
import type { HomeAction117 } from "../ui/quoteHome117";
import { open117 } from "./openEditor117";
import type { Binding117, Catalog117, Pick117, SeasonMode117, Source117 } from "./openEditor117";

const isObjectRecord = (value: unknown): value is object =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isUsableId = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isUsableSize = (value: unknown): value is string | null =>
  value === null || isUsableId(value);

const isPositiveSafeCents = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

const hasExtraBudgetKeys = (action: object): boolean =>
  "workshop" in action || "amountCents" in action || "priceCents" in action;

const hasPriceKey = (action: object): boolean => "priceCents" in action;

const catalogMatches = (current: Catalog117, shown: Catalog117): boolean => {
  const currentValue: unknown = current;
  const shownValue: unknown = shown;
  if (currentValue === null || currentValue === undefined) return false;
  if (shownValue === null || shownValue === undefined) return false;
  if (currentValue !== shownValue) return false;
  if (!isObjectRecord(currentValue)) return false;

  const data: unknown = current.data;
  if (!isObjectRecord(data)) return false;
  if (typeof current.data.workshop !== "string") return false;
  if (typeof current.data.sessionKey !== "string") return false;
  return typeof current.key === "string";
};

const scopeMatches = (current: Catalog117, scope: Scope117): boolean => {
  const rawScope: unknown = scope;
  if (!isObjectRecord(rawScope)) return false;
  return (
    scope.revision === 0 &&
    scope.workshop === current.data.workshop &&
    scope.session === current.data.sessionKey
  );
};

const finish = (
  current: Catalog117,
  scope: Scope117,
  pick: Pick117,
  amountCents: number | null,
  priceCents: number | null,
  seasonMode?: SeasonMode117,
): Binding117 | null => {
  if (!scopeMatches(current, scope)) return null;

  const source: Source117 = {
    workshop: current.data.workshop,
    session: current.data.sessionKey,
    catalogKey: current.key,
    pick,
    amountCents,
    priceCents,
  };

  try {
    return open117(current, scope, source, seasonMode) ?? null;
  } catch {
    return null;
  }
};

export function chooseHome117(
  current: Catalog117,
  shown: Catalog117,
  scope: Scope117,
  action: HomeAction117,
  seasonMode?: SeasonMode117,
): Binding117 | null {
  if (!catalogMatches(current, shown)) return null;
  if (!isObjectRecord(action)) return null;
  if (hasExtraBudgetKeys(action)) return null;

  if (action.kind === "start") {
    return finish(current, scope, { kind: "start" }, null, null, seasonMode);
  }

  if (action.kind === "bouquet") {
    if (!isUsableId(action.id) || !isUsableSize(action.sizeId)) return null;
    return finish(
      current,
      scope,
      { kind: "bouquet", id: action.id, sizeId: action.sizeId },
      null,
      null,
      seasonMode,
    );
  }

  return null;
}

export function chooseBudget117(
  current: Catalog117,
  shown: Catalog117,
  scope: Scope117,
  action: BudgetAction117,
  seasonMode?: SeasonMode117,
): Binding117 | null {
  if (!catalogMatches(current, shown)) return null;
  if (!isObjectRecord(action)) return null;

  if (action.kind === "start") {
    if (action.workshop !== current.data.workshop) return null;
    if (hasPriceKey(action)) return null;
    if (action.amountCents !== null && !isPositiveSafeCents(action.amountCents)) {
      return null;
    }
    return finish(current, scope, { kind: "start" }, action.amountCents, null, seasonMode);
  }

  if (action.kind === "bouquet") {
    if (action.workshop !== current.data.workshop) return null;
    if (!isPositiveSafeCents(action.amountCents)) return null;
    if (!isPositiveSafeCents(action.priceCents)) return null;
    if (!isUsableId(action.id) || !isUsableSize(action.sizeId)) return null;
    return finish(
      current,
      scope,
      { kind: "bouquet", id: action.id, sizeId: action.sizeId },
      action.amountCents,
      action.priceCents,
      seasonMode,
    );
  }

  return null;
}
