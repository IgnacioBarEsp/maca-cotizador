// Web-only season pricing for paired quote drafts (P-134). Presence of `useSeasonPrices` on
// Binding117 is the explicit opt-in; when absent every existing Android/caller path keeps its old behavior.
import type { Material } from '../../../shared/src/domain/catalog';
import type { Supply117 } from '../../../shared/src/domain/bouquet-size117';
import { purchaseFor } from '../../../shared/src/domain/material-presentations';
import { isBinnedPresentation } from '../../../shared/src/domain/presentation-bin117';
import { lineFromMaterial, localDate, type QuoteMaterialLine } from '../../../shared/src/domain/quote';
import type { Pair117 } from '../../../shared/src/domain/quote-options117';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import type { Binding117, Catalog117 } from './openEditor117';
import type { Workspace117 } from './workspace117';

export type SeasonOpts117 = { today?: string };
export type StepOptions117 = { seasonOptIn117?: boolean } & SeasonOpts117;

type SeasonedSupply117 = Supply117 & { seasonActive117?: boolean };

function isCalendarDate117(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Local workshop day in America/Mexico_City (same source as shared localDate). */
export function workshopToday117(now: Date = new Date()): string {
  return localDate(now);
}

export function resolveSeasonToday117(options?: SeasonOpts117): string {
  return options?.today !== undefined && isCalendarDate117(options.today)
    ? options.today
    : workshopToday117();
}

/**
 * Season date window. A legacy stored season price without an end date has no known expiry
 * (open). A malformed non-empty date is conservatively closed (habitual price). The last
 * stored day is inclusive.
 */
export function seasonWindowOpen117(
  material: Pick<Material, 'seasonUntil117'>,
  today: string,
): boolean {
  const until = material.seasonUntil117;
  if (until === null || until === undefined || until === '') return true;
  if (!isCalendarDate117(until)) return false;
  return until >= today;
}

function sameScopeValue117(a: Scope117, b: Scope117): boolean {
  return a.workshop === b.workshop && a.session === b.session && a.proposal === b.proposal
    && a.option === b.option && a.revision === b.revision;
}

function usableMaterial117(
  line: QuoteMaterialLine,
  ctx: Catalog117,
): SeasonedSupply117 | null {
  const supply = ctx.data.supplies.get(line.materialId) as SeasonedSupply117 | undefined;
  if (!supply || supply.id !== line.materialId || !supply.active || supply.pending === true) return null;
  if ((supply as SeasonedSupply117 & { binnedAt117?: unknown }).binnedAt117 !== undefined) return null;
  if (line.presentationMissing === true) return null;
  if (line.colorId != null && !supply.colors?.some((color) => color.id === line.colorId)) return null;
  if (line.presentationId != null) {
    const matches = (supply.presentations ?? []).filter((presentation) => presentation.id === line.presentationId);
    if (matches.length !== 1) return null;
    const presentation = matches[0];
    if (!presentation || typeof presentation.packagePriceCents !== 'number') return null;
    if (isBinnedPresentation(presentation)) return null;
    if (presentation.colorId != null && presentation.colorId !== line.colorId) return null;
    if (line.colorId != null && !supply.colors?.some((color) => color.id === line.colorId)) return null;
  }
  return supply;
}

/**
 * Explicit material normalization for purchaseFor: base purchases read material.seasonActive117
 * instead of the passed flag, so OFF/expired must carry an explicit boolean. Non-base
 * presentations use the passed flag and are gated by the same material date window.
 */
function normalizedSupply117(material: SeasonedSupply117, on: boolean, today: string): SeasonedSupply117 {
  const windowOpen = seasonWindowOpen117(material, today);
  const active = on === true && windowOpen;
  const { seasonActive117: _inherited, ...rest } = material;
  return { ...rest, seasonActive117: active } as SeasonedSupply117;
}

function lineForSeason117(
  material: SeasonedSupply117,
  line: QuoteMaterialLine,
  on: boolean,
  today: string,
): QuoteMaterialLine | null {
  const normalized = normalizedSupply117(material, on, today);
  const applySeason = on === true && seasonWindowOpen117(material, today);
  try {
    const updated = lineFromMaterial(
      normalized,
      line.measure,
      line.qty,
      applySeason,
      line.note ?? null,
      line.presentationId,
      line.colorId,
    );
    if (!Object.prototype.hasOwnProperty.call(line, 'note')) {
      delete (updated as { note?: string | null }).note;
    }
    return updated;
  } catch {
    return null;
  }
}

function repricePair117(
  pair: Pick<Pair117, 'parts'>,
  ctx: Catalog117,
  on: boolean,
  today: string,
): Pick<Pair117, 'parts'> {
  const parts = pair.parts.map((part) => {
    let changed = false;
    const rows = part.recipe.rows.map((row) => {
      const material = usableMaterial117(row.line, ctx);
      if (!material) return row;
      const updated = lineForSeason117(material, row.line, on, today);
      if (!updated) return row;
      changed = true;
      return { ...row, line: updated };
    });
    return changed ? { ...part, recipe: { ...part.recipe, rows } } : part;
  });
  return { ...pair, parts };
}

/**
 * Availability of the switch for the visible/active option: at least one line in the active
 * option's recipe has a stored seasonal price valid today (last day inclusive; legacy undated
 * with price has no known expiry). Hidden/alternative options do not enable the switch while
 * another option is active. Expired/malformed dates, missing prices, inactive/missing/pending/
 * binned materials and invalid presentations do not count.
 */
export function pairSeasonAvailable117(
  pair: Pick<Pair117, 'parts'> & { scope: Scope117 },
  ctx: Catalog117,
  options?: SeasonOpts117,
): boolean {
  try {
    const today = resolveSeasonToday117(options);
    const active = pair.parts.find((part) => part.id === pair.scope.option);
    if (!active) return false;
    for (const row of active.recipe.rows) {
      const line = row.line;
      const material = usableMaterial117(line, ctx);
      if (!material || !seasonWindowOpen117(material, today)) continue;
      const normalized = normalizedSupply117(material, true, today);
      try {
        const purchase = purchaseFor(normalized, line.presentationId, true);
        if (purchase.seasonApplied) return true;
      } catch {
        // Invalid presentation/price cannot enable the switch.
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function seasonAvailable117(
  binding: Binding117 | null,
  ctx: Catalog117,
  options?: SeasonOpts117,
): boolean {
  if (!binding || !ctx || binding.catalogKey !== ctx.key) return false;
  return pairSeasonAvailable117(binding.pair, ctx, options);
}

/**
 * Controlled season props for EditorScreen117.web (same props W3 already exposes).
 * Only an opt-in workspace/binding can report active season mode; legacy/Android stays false.
 */
export function editorSeason117(
  state: Pick<Workspace117, 'page' | 'binding' | 'seasonOptIn117'>,
  ctx: Catalog117,
  options?: SeasonOpts117,
): { season: boolean; seasonAvailable: boolean } {
  try {
    const binding = state.page === 'editor' ? state.binding : null;
    const optIn = state.seasonOptIn117 === true || typeof binding?.useSeasonPrices === 'boolean';
    if (!optIn || !binding || !ctx || binding.catalogKey !== ctx.key) {
      return { season: false, seasonAvailable: false };
    }
    const season = binding.useSeasonPrices === true;
    return { season, seasonAvailable: seasonAvailable117(binding, ctx, options) };
  } catch {
    return { season: false, seasonAvailable: false };
  }
}

/**
 * Set/toggle the season mode of an editable paired draft. The preference is quote-level
 * (one boolean header), the switch guard checks the active option's visible recipe; every
 * option/line is then repriced from the stored catalog for the workshop date. Broken/missing
 * lines keep their snapshot. Grouped prices, intentions and the typed map stay intact
 * (manual/fixed final remains exact).
 */
export function toggleSeasonPrices117(
  binding: Binding117,
  ctx: Catalog117,
  expected: Scope117,
  on: boolean,
  options?: SeasonOpts117,
): Binding117 | null {
  try {
    if (!binding || !ctx || typeof on !== 'boolean') return null;
    if (typeof binding.useSeasonPrices !== 'boolean') return null; // explicit web opt-in only
    if (binding.catalogKey !== ctx.key) return null;
    const scope = binding.pair.scope;
    if (!sameScopeValue117(scope, expected) || !sameScopeValue117(scope, binding.pair.scope)) return null;
    if (scope.workshop !== ctx.data.workshop || scope.session !== ctx.data.sessionKey) return null;
    const today = resolveSeasonToday117(options);
    if (on === true && binding.useSeasonPrices !== true && !pairSeasonAvailable117(binding.pair, ctx, { today })) {
      return null;
    }
    const pair: Pair117 = {
      ...binding.pair,
      ...repricePair117(binding.pair, ctx, on, today),
    };
    return {
      ...binding,
      pair,
      useSeasonPrices: on,
      typed: new Map<string, string>(binding.typed),
    };
  } catch {
    return null;
  }
}

/**
 * Internal/domestic helper for new lines, resizes, picks and second options with mode opt-in.
 * Keeps the old ctx object/identity for Android; only the derived view is passed to pricing.
 */
export function seasonCatalog117(
  ctx: Catalog117,
  on: boolean,
  today: string = workshopToday117(),
): Catalog117 {
  const supplies = new Map<string, Supply117>();
  for (const [id, raw] of ctx.data.supplies) {
    const material = raw as SeasonedSupply117;
    const windowOpen = seasonWindowOpen117(material, today);
    const active = on === true && windowOpen;
    const { seasonActive117: _inherited, presentations, ...rest } = material;
    const derived: SeasonedSupply117 = { ...rest, seasonActive117: active };
    if (presentations !== undefined) {
      derived.presentations = presentations.map((presentation) => {
        if (!on || active || presentation.base === true || presentation.seasonPriceCents === undefined) {
          return presentation;
        }
        const { seasonPriceCents: _seasonPrice, ...regularPresentation } = presentation;
        return regularPresentation;
      });
    }
    supplies.set(id, derived);
  }
  return {
    ...ctx,
    data: {
      ...ctx.data,
      season: on,
      supplies,
    },
  };
}

/** Reprice a persisted draft (reopen) when opt-in mode is true; false keeps the stored snapshot. */
export function syncPersistedSeason117(
  pair: Pair117,
  ctx: Catalog117,
  mode: boolean,
  options?: SeasonOpts117,
): Pair117 {
  if (mode !== true) return pair;
  const today = resolveSeasonToday117(options);
  return { ...pair, ...repricePair117(pair, ctx, true, today) };
}
