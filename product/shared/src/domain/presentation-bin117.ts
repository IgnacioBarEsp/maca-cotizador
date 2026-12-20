// Presentation bin contract (#609). A retired presentation stays in the material's
// presentation list so existing recipes and quotes keep their identity and price,
// but it is marked as binned and is never selectable again. Legacy presentations
// (without the optional bin fields) remain valid.

import type { MaterialPresentation } from './material-presentations';

export const BINNED_AT_FIELD = 'binnedAt117' as const;
export const PREVIOUS_ACTIVE_FIELD = 'previousActive117' as const;

/** Canonical instant syntax used by the optional `binnedAt117` dictionary field. */
export const PRESENTATION_BIN_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

export interface PresentationBinFields {
  binnedAt117?: unknown;
  previousActive117?: unknown;
  active?: unknown;
}

/** True when the presentation carries bin metadata, even if that metadata is malformed. */
export function isBinnedPresentation(presentation: { binnedAt117?: unknown }): boolean {
  return presentation.binnedAt117 !== undefined;
}

/**
 * Validates the optional bin metadata of one presentation.
 * - Absent metadata is valid for ordinary presentations and legacy records.
 * - Binned metadata requires the canonical instant and the previous active boolean.
 * - A binned presentation may not be active.
 * - The previous active field is forbidden when the presentation is not binned.
 */
export function isValidPresentationBinMetadata(entry: PresentationBinFields & { active?: unknown }): boolean {
  const binnedAt = entry.binnedAt117;
  const previousActive = entry.previousActive117;
  if (binnedAt === undefined) return previousActive === undefined;
  if (!isBinInstant117(binnedAt) || typeof previousActive !== 'boolean') return false;
  return !Object.hasOwn(entry, 'active') || entry.active === false;
}

/** Full bin state validation, including the required `active: false` while binned. */
export function isValidPresentationBin(entry: PresentationBinFields & { active?: unknown }): boolean {
  if (!isValidPresentationBinMetadata(entry)) return false;
  return !isBinnedPresentation(entry) || entry.active === false;
}

export function isBinInstant117(value: unknown): value is string {
  return typeof value === 'string' && PRESENTATION_BIN_INSTANT.test(value);
}

interface BinRequest {
  id: string;
  at?: string | Date;
  binnedAt117?: string | Date;
}

type PresentationList = readonly MaterialPresentation[];
type BinTime = string | Date;

function readBinRequest(idOrRequest: string | BinRequest, atOrRequest?: BinTime | { at?: BinTime; binnedAt117?: BinTime }): { id: string; at?: BinTime } {
  if (typeof idOrRequest === 'string') {
    if (typeof atOrRequest === 'object' && atOrRequest !== null && !(atOrRequest instanceof Date)) {
      return { id: idOrRequest, at: atOrRequest.at ?? atOrRequest.binnedAt117 };
    }
    return { id: idOrRequest, at: atOrRequest instanceof Date || typeof atOrRequest === 'string' ? atOrRequest : undefined };
  }
  return { id: idOrRequest.id, at: idOrRequest.at ?? idOrRequest.binnedAt117 };
}

function readId(idOrRequest: string | { id: string }): string {
  return typeof idOrRequest === 'string' ? idOrRequest : idOrRequest.id;
}

function canonicalBinInstant(at: BinTime | undefined): string {
  const value = at === undefined ? new Date().toISOString() : at instanceof Date ? at.toISOString() : at;
  if (!isBinInstant117(value)) throw new RangeError('binnedAt117 debe ser un instante ISO canónico');
  return value;
}

/**
 * Returns a new presentation array with `id` retired to the bin.
 * Preserves every identity, cost, unit and color field, sets `active: false`,
 * and stores the prior active flag so it can be restored. Already binned or
 * unknown ids are left unchanged (save for de-duplicating ids), and the input
 * is never mutated.
 */
export function binPresentation(presentations: PresentationList, id: string, at?: BinTime): MaterialPresentation[];
export function binPresentation(presentations: PresentationList, request: BinRequest): MaterialPresentation[];
export function binPresentation(
  presentations: PresentationList,
  idOrRequest: string | BinRequest,
  atOrRequest?: BinTime | { at?: BinTime; binnedAt117?: BinTime },
): MaterialPresentation[] {
  const { id, at } = readBinRequest(idOrRequest, atOrRequest);
  const binnedAt = canonicalBinInstant(at);
  const result: MaterialPresentation[] = [];
  const seen = new Set<string>();
  for (const presentation of presentations) {
    if (seen.has(presentation.id)) continue;
    seen.add(presentation.id);
    if (presentation.id !== id || isBinnedPresentation(presentation)) {
      result.push(presentation);
      continue;
    }
    result.push({
      ...presentation,
      active: false,
      binnedAt117: binnedAt,
      previousActive117: presentation.active === true,
    });
  }
  return result;
}

/**
 * Returns a new presentation array with `id` restored from the bin, removing
 * both bin fields and returning `active` to its prior value. It never adds a
 * second entry for the same id, leaves unknown/ordinary entries untouched and
 * never mutates the input.
 */
export function restorePresentation(presentations: PresentationList, id: string | { id: string }): MaterialPresentation[] {
  const targetId = readId(id);
  const result: MaterialPresentation[] = [];
  const seen = new Set<string>();
  for (const presentation of presentations) {
    if (seen.has(presentation.id)) continue;
    seen.add(presentation.id);
    if (presentation.id !== targetId || !isBinnedPresentation(presentation)) {
      result.push(presentation);
      continue;
    }
    if (!isValidPresentationBin(presentation)) throw new RangeError('Metadato de papelera inválido');
    const previousActive = presentation.previousActive117;
    if (typeof previousActive !== 'boolean') throw new RangeError('Metadato de papelera inválido: falta el estado activo anterior');
    const restored = { ...presentation, active: previousActive };
    delete restored.binnedAt117;
    delete restored.previousActive117;
    result.push(restored);
  }
  return result;
}

// Stable alternative names for callers/tests using action-oriented wording.
export const retirePresentation = binPresentation;
export const withdrawPresentation = binPresentation;
export const removePresentation = binPresentation;
export const recoverPresentation = restorePresentation;
export const unbinPresentation = restorePresentation;
export const isPresentationBinned = isBinnedPresentation;
export const isValidPresentationBinState = isValidPresentationBin;
export const binPresentation117 = binPresentation;
export const restorePresentation117 = restorePresentation;
export const isBinnedPresentation117 = isBinnedPresentation;
