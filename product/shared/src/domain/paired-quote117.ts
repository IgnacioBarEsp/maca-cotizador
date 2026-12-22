import type { Fields } from '../protocol/types';
import type { Scope117 } from './recipe-edit117';
import type { Pair117 } from './quote-options117';
import { encodeDetailed117, restoreDetailed117, type Details117, type DetailedPair117 } from './quote-details117';
import { editorPrice117 } from './editor-price117';
import { storedNumbers } from './quote';
import {
  DISCARD_117_FIELD,
  encodeDiscard117,
  hasDiscard117,
  readDiscard117,
  validateRecord,
  withoutDiscard117,
  type Discard117,
  type Discard117Input,
} from './dictionary';

export type Origin117 = { workshop: string; proposal: string; session: string };
export type Header117 = {
  createdBy: string;
  createdAt: string;
  entry: 'modelo' | 'cero' | 'presupuesto';
  useSeasonPrices: boolean;
};

type Part117 = Pair117['parts'][number];
type Factor117 = Pair117['factors'][number];
type Line117 = Part117['recipe']['rows'][number]['line'];
type Snapshot117 = Omit<Line117, 'note' | 'presentationMissing'>;

const FIELD_KEYS = [
  'createdBy',
  'createdAt',
  'entry',
  'useSeasonPrices',
  'status',
  'shareImage',
  'title',
  'draft117',
  'modelId',
  'variantId',
  'budgetCents',
  'lines',
  'references',
  'costCents',
  'finalPriceCents',
  'effectiveFactor',
] as const;

function isRec(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function nonBlank(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0 && v.trim() === v;
}

function cents(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

function centsOrNull(v: unknown): v is number | null {
  return v === null || cents(v);
}

function readScope(v: unknown): Scope117 | null {
  if (!isRec(v)) return null;
  const workshop = v.workshop;
  const proposal = v.proposal;
  const session = v.session;
  const option = v.option;
  const revision = v.revision;
  if (
    !nonBlank(workshop) ||
    !nonBlank(proposal) ||
    !nonBlank(session) ||
    !nonBlank(option)
  ) {
    return null;
  }
  if (
    typeof revision !== 'number' ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  ) {
    return null;
  }
  return { workshop, proposal, session, option, revision };
}

function readOrigin(v: unknown): Origin117 | null {
  if (!isRec(v)) return null;
  const workshop = v.workshop;
  const proposal = v.proposal;
  const session = v.session;
  if (!nonBlank(workshop) || !nonBlank(proposal) || !nonBlank(session)) {
    return null;
  }
  return { workshop, proposal, session };
}

function readHeader(v: unknown): Header117 | null {
  if (!isRec(v)) return null;
  const createdBy = v.createdBy;
  const createdAt = v.createdAt;
  const entry = v.entry;
  const useSeasonPrices = v.useSeasonPrices;
  if (!nonBlank(createdBy) || !nonBlank(createdAt)) return null;
  if (entry !== 'modelo' && entry !== 'cero' && entry !== 'presupuesto') {
    return null;
  }
  if (typeof useSeasonPrices !== 'boolean') return null;
  return { createdBy, createdAt, entry, useSeasonPrices };
}

function sameScope(a: Scope117, b: Scope117): boolean {
  return (
    a.workshop === b.workshop &&
    a.proposal === b.proposal &&
    a.session === b.session &&
    a.option === b.option &&
    a.revision === b.revision
  );
}

function sameBase(a: Scope117, b: Scope117): boolean {
  return (
    a.workshop === b.workshop &&
    a.proposal === b.proposal &&
    a.session === b.session &&
    a.revision === b.revision
  );
}

function sameOrigin(scope: Scope117, owner: Origin117): boolean {
  return (
    scope.workshop === owner.workshop &&
    scope.proposal === owner.proposal &&
    scope.session === owner.session
  );
}

function baseFactorOk(v: unknown): boolean {
  if (!isRec(v) || v.isBase !== true) return false;
  if ('regular' in v && v.regular !== true) return false;
  if ('isRegular' in v && v.isRegular !== true) return false;
  if ('kind' in v && v.kind !== 'regular') return false;
  return true;
}

function exactFieldKeys(f: Record<string, unknown>): boolean {
  const keys = Object.keys(f);
  const hasImageKeys = Object.prototype.hasOwnProperty.call(f, 'imageKeys');
  const hasImageNotes = Object.prototype.hasOwnProperty.call(f, 'imageNotes');
  if (hasImageKeys !== hasImageNotes) return false;
  const hasClientId = Object.prototype.hasOwnProperty.call(f, 'clientId');
  if (hasClientId) {
    const clientId = f.clientId;
    if (clientId !== null && (typeof clientId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(clientId))) return false;
  }
  const expected = FIELD_KEYS.length + (hasImageKeys ? 2 : 0) + (hasClientId ? 1 : 0);
  if (keys.length !== expected) return false;
  for (const key of keys) {
    if (key !== 'imageKeys' && key !== 'imageNotes' && key !== 'clientId' && !(FIELD_KEYS as readonly string[]).includes(key)) return false;
  }
  for (const key of FIELD_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(f, key)) return false;
  }
  return true;
}

function jsonText(value: unknown): string | null {
  try {
    const text = JSON.stringify(value);
    return typeof text === 'string' ? text : null;
  } catch {
    return null;
  }
}

function projectAll(
  pair: Pair117,
  header: Header117,
  draft: string,
  expected: Scope117 | null,
  owner: Origin117 | null,
  pendingReview = false,
): Fields | null {
  const h = readHeader(header);
  if (h === null || typeof draft !== 'string' || draft.length === 0) {
    return null;
  }

  const pRec: unknown = pair;
  if (!isRec(pRec)) return null;

  const scope = readScope(pRec.scope);
  if (scope === null) return null;
  if (expected !== null && !sameScope(scope, expected)) return null;
  if (owner !== null && !sameOrigin(scope, owner)) return null;

  const factorsRaw = pRec.factors;
  if (
    !Array.isArray(factorsRaw) ||
    factorsRaw.length === 0 ||
    !factorsRaw.every(isRec)
  ) {
    return null;
  }
  if (!baseFactorOk(factorsRaw[0])) return null;
  const factors = pair.factors.slice();

  const budget = pRec.budget;
  if (!centsOrNull(budget)) return null;

  const partsRaw = pRec.parts;
  if (!Array.isArray(partsRaw) || partsRaw.length === 0) return null;

  const seen = new Set<string>();
  const photoKeys = new Set<string>();
  let active: Fields | null = null;

  for (const partRaw of partsRaw) {
    if (!isRec(partRaw)) return null;
    if (!nonBlank(partRaw.id)) return null;

    const model = partRaw.model;
    if (model !== null && typeof model !== 'string') return null;
    const size = partRaw.size;
    if (size !== null && typeof size !== 'string') return null;
    if (typeof partRaw.description !== 'string') return null;
    if (partRaw.photoKey !== null) {
      if (typeof partRaw.photoKey !== 'string' || !/^[0-9a-f]{32}$/.test(partRaw.photoKey)) return null;
      photoKeys.add(partRaw.photoKey);
    }
    if (partRaw.intent === null || partRaw.intent === undefined) return null;

    const status = partRaw.status;
    if (status !== 'ready' && status !== 'pending' && status !== 'stale') {
      return null;
    }

    const recipe = partRaw.recipe;
    if (!isRec(recipe)) return null;
    const recipeScope = readScope(recipe.scope);
    if (recipeScope === null || !sameBase(recipeScope, scope)) return null;
    if (seen.has(recipeScope.option)) return null;
    seen.add(recipeScope.option);

    const rowsRaw = recipe.rows;
    if (!Array.isArray(rowsRaw)) return null;
    const lines: Snapshot117[] = [];
    for (const rowRaw of rowsRaw) {
      if (!isRec(rowRaw) || !nonBlank(rowRaw.id)) return null;
      const lineRaw = rowRaw.line;
      if (!isRec(lineRaw)) return null;
      if (lineRaw.presentationMissing === true) return null;
      const { note: _note, presentationMissing: _pm, ...rest } = lineRaw;
      lines.push(rest as unknown as Snapshot117);
    }

    const priceRaw: unknown = editorPrice117(
      lines,
      factors,
      budget,
      partRaw.intent as Part117['intent'],
      status,
    );
    if (!isRec(priceRaw)) return null;
    const priceCents = priceRaw.priceCents;
    const canAccept = priceRaw.canAccept;
    const editorCost = priceRaw.costCents;
    if (!cents(priceCents) || canAccept !== true || !cents(editorCost)) {
      return null;
    }

    const activePart = recipeScope.option === scope.option;
    const pendingHere = pendingReview && activePart;
    if (pendingHere) {
      // Rama estricta de pendiente R1: solo la proyección v2 de revisión (fijo typed base).
      // Nunca se guarda 0; el importe real queda null hasta corregir o quitar.
      const intentRaw: unknown = partRaw.intent;
      if (!isRec(intentRaw) || intentRaw['kind'] !== 'fixed' || intentRaw['source'] !== 'typed') return null;
    }
    const numbersRaw: unknown = storedNumbers(lines, factors, pendingHere ? null : priceCents);
    if (!isRec(numbersRaw)) return null;
    const costCents = numbersRaw.costCents;
    const references = numbersRaw.references;
    const effectiveFactor = numbersRaw.effectiveFactor;
    if (!cents(costCents) || editorCost !== costCents || !Array.isArray(references)) return null;
    if (effectiveFactor !== null && typeof effectiveFactor !== 'string') {
      return null;
    }

    const linesText = jsonText(lines);
    const referencesText = jsonText(references);
    if (linesText === null || referencesText === null) return null;

    const projected: Fields = {
      createdBy: h.createdBy,
      createdAt: h.createdAt,
      entry: h.entry,
      useSeasonPrices: h.useSeasonPrices,
      status: 'borrador',
      shareImage: false,
      title: 'Cotización',
      draft117: draft,
      modelId: model,
      variantId: size,
      budgetCents: budget,
      lines: linesText,
      references: referencesText,
      costCents,
      finalPriceCents: pendingHere ? null : priceCents,
      effectiveFactor,
    };

    if (validateRecord('quote', projected) !== null) return null;

    if (recipeScope.option === scope.option) {
      if (active !== null || status !== 'ready' || canAccept !== true) {
        return null;
      }
      active = projected;
    }
  }

  if (active !== null && photoKeys.size > 0) {
    active.imageKeys = JSON.stringify([...photoKeys]);
    active.imageNotes = '{}';
    if (validateRecord('quote', active) !== null) return null;
  }

  return active;
}

export function pairedFields117(
  pair: Pair117,
  expected: Scope117,
  header: Header117,
  details?: Details117,
  options?: { pending?: boolean },
): Fields | null {
  try {
  const exp = readScope(expected);
  const h = readHeader(header);
  const pRec: unknown = pair;
  if (exp === null || h === null || !isRec(pRec)) return null;

  const pScope = readScope(pRec.scope);
  if (pScope === null || !sameScope(pScope, exp)) return null;

  if (details === undefined && pRec.details !== undefined) return null;
  const encoded = encodeDetailed117(pair, expected, details);
  if (typeof encoded !== 'string' || encoded.length === 0) return null;

  const owner: Origin117 = {
    workshop: exp.workshop,
    proposal: exp.proposal,
    session: exp.session,
  };
  const restored = restoreDetailed117(encoded, owner);
  if (restored === null) return null;

  const rRec: unknown = restored;
  if (!isRec(rRec)) return null;
  const rScope = readScope(rRec.scope);
  if (rScope === null) return null;

  const canonical = encodeDetailed117(restored, rScope, restored.details);
  if (typeof canonical !== 'string' || canonical.length === 0) return null;

  return projectAll(restored, h, canonical, rScope, null, options?.pending === true);
  } catch {
    return null;
  }
}

export function readPaired117(
  fields: Fields,
  owner: Origin117,
): DetailedPair117 | null {
  try {
  let f: unknown = fields;
  if (!isRec(f)) return null;

  if (f[DISCARD_117_FIELD] !== undefined && f[DISCARD_117_FIELD] !== null) return null;
  if (Object.prototype.hasOwnProperty.call(f, DISCARD_117_FIELD) && f[DISCARD_117_FIELD] === null) {
    const rest = { ...f };
    delete rest[DISCARD_117_FIELD];
    f = rest;
  }

  const org = readOrigin(owner);
  if (org === null) return null;
  if (!isRec(f)) return null;
  if (Object.prototype.hasOwnProperty.call(f, 'answer117') && f.answer117 !== null) return null;
  if (f.status === 'borrador' && f.sent117 === null && f.sentAt === null && f.validUntil === null) {
    const rest = { ...f };
    delete rest.sent117;
    delete rest.sentAt;
    delete rest.validUntil;
    if (Object.prototype.hasOwnProperty.call(rest, 'answer117') && rest.answer117 === null) delete rest.answer117;
    f = rest;
  }
  if (!isRec(f) || !exactFieldKeys(f)) return null;

  const header = readHeader(f);
  if (header === null) return null;

  if (f.status !== 'borrador' || f.shareImage !== false || f.title !== 'Cotización') {
    return null;
  }

  const draft = f.draft117;
  if (typeof draft !== 'string' || draft.length === 0) return null;

  const modelId = f.modelId;
  if (modelId !== null && typeof modelId !== 'string') return null;
  const variantId = f.variantId;
  if (variantId !== null && typeof variantId !== 'string') return null;

  const budgetCents = f.budgetCents;
  if (!centsOrNull(budgetCents)) return null;

  if (typeof f.lines !== 'string' || typeof f.references !== 'string') return null;

  const costCents = f.costCents;
  if (!cents(costCents)) return null;
  const finalPriceCents = f.finalPriceCents;
  const pendingReview = finalPriceCents === null;
  if (!pendingReview && !cents(finalPriceCents)) return null;

  const effectiveFactor = f.effectiveFactor;
  if (effectiveFactor !== null && typeof effectiveFactor !== 'string') return null;

  const restored = restoreDetailed117(draft, org);
  if (restored === null) return null;

  const rRec: unknown = restored;
  if (!isRec(rRec)) return null;
  const rScope = readScope(rRec.scope);
  if (rScope === null) return null;

  const canonical = encodeDetailed117(restored, rScope, restored.details);
  if (typeof canonical !== 'string' || canonical.length === 0) return null;

  const rebuilt = projectAll(restored, header, canonical, null, org, pendingReview);
  if (rebuilt === null) return null;

  for (const key of FIELD_KEYS) {
    if (rebuilt[key] !== f[key]) return null;
  }

  const rebuiltHasImageKeys = Object.prototype.hasOwnProperty.call(rebuilt, 'imageKeys');
  const rebuiltHasImageNotes = Object.prototype.hasOwnProperty.call(rebuilt, 'imageNotes');
  const fieldsHasImageKeys = Object.prototype.hasOwnProperty.call(f, 'imageKeys');
  const fieldsHasImageNotes = Object.prototype.hasOwnProperty.call(f, 'imageNotes');
  if (rebuiltHasImageKeys || rebuiltHasImageNotes) {
    if (rebuiltHasImageKeys !== rebuiltHasImageNotes || !fieldsHasImageKeys || !fieldsHasImageNotes) return null;
    if (rebuilt['imageKeys'] !== f['imageKeys'] || rebuilt['imageNotes'] !== f['imageNotes']) return null;
  } else {
    if (fieldsHasImageKeys !== fieldsHasImageNotes) return null;
    if (fieldsHasImageKeys && (f['imageKeys'] !== '[]' || f['imageNotes'] !== '{}')) return null;
  }

  return restored;
  } catch {
    return null;
  }
}

export type DiscardOwner117 = Origin117 & {
  actor?: string;
  author?: string;
  createdBy?: string;
  revision?: number;
  expectedRevision?: number;
};

/**
 * #635 · validates that `fields` are the caller's current paired v1.17 draft: canonical paired draft, own
 * author when given, optional revision, no existing discard mark, and still editable.
 */
export function readOwnCurrentPairedDraft117(
  fields: Fields | null | undefined,
  owner: DiscardOwner117,
): ReturnType<typeof readPaired117> {
  try {
    if (!isRec(fields) || !isRec(owner)) return null;
    if (hasDiscard117(fields)) return null;
    const actor = owner.actor ?? owner.author ?? owner.createdBy;
    if (actor !== undefined && (typeof actor !== 'string' || fields.createdBy !== actor)) return null;
    const revision = owner.revision ?? owner.expectedRevision;
    if (revision !== undefined && (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0)) return null;
    const pair = readPaired117(fields, owner);
    if (pair === null) return null;
    if (revision !== undefined && pair.scope.revision !== revision) return null;
    return pair;
  } catch {
    return null;
  }
}

export const readOwnPairedDraft117 = readOwnCurrentPairedDraft117;
export const validateOwnCurrentPairedDraft117 = readOwnCurrentPairedDraft117;
export const isOwnCurrentPairedDraft117 = (fields: Fields | null | undefined, owner: DiscardOwner117): boolean =>
  readOwnCurrentPairedDraft117(fields, owner) !== null;
export const isOwnPairedDraft117 = isOwnCurrentPairedDraft117;

/** #635 · adds the reversible discard mark to an own current paired draft, preserving every field. */
export function markDiscardDraft117(
  fields: Fields | null | undefined,
  owner: DiscardOwner117,
  mark: Discard117Input | Discard117 | string,
  discardedAt?: string,
): Fields | null {
  try {
    if (!isRec(fields)) return null;
    if (readOwnCurrentPairedDraft117(fields, owner) === null) return null;
    const raw: Record<string, unknown> | null = typeof mark === 'object' && mark !== null && !Array.isArray(mark)
      ? mark as unknown as Record<string, unknown>
      : null;
    const input: Discard117Input = typeof mark === 'string'
      ? { discardId: mark, discardedAt: discardedAt ?? '' }
      : {
          discardId: typeof raw?.discardId === 'string' ? raw.discardId : '',
          discardedAt: typeof raw?.discardedAt === 'string' ? raw.discardedAt : '',
        };
    const encoded = encodeDiscard117(input);
    if (encoded === null) return null;
    const next: Fields = { ...fields, [DISCARD_117_FIELD]: encoded };
    return validateRecord('quote', next) === null ? next : null;
  } catch {
    return null;
  }
}

export const markDiscard117 = markDiscardDraft117;
export const discardDraft117 = markDiscardDraft117;
export const discardDraftFields117 = markDiscardDraft117;

/** #635 · withdraws a valid discard mark; with `owner`, also validates the own current paired draft. */
export function withdrawDiscard117(
  fields: Fields | null | undefined,
  owner?: DiscardOwner117,
): Fields | null {
  try {
    if (!isRec(fields)) return null;
    if (readDiscard117(fields) === null) return null;
    const stripped = withoutDiscard117(fields);
    if (owner !== undefined && readOwnCurrentPairedDraft117(stripped, owner) === null) return null;
    return validateRecord('quote', stripped) === null ? stripped : null;
  } catch {
    return null;
  }
}

export const clearDiscard117 = withdrawDiscard117;
export const removeDiscard117 = withdrawDiscard117;
export const clearDiscardDraft117 = withdrawDiscard117;

export {
  DISCARD_117_FIELD,
  DISCARD_117_MAX_BYTES,
  DISCARD_117_VERSION,
  discard117Problem,
  discardMarkerFields117,
  encodeDiscard117,
  hasDiscard117,
  parseDiscard117,
  readDiscard117,
  readDiscardMarker117,
  withoutDiscard117,
} from './dictionary';
export type { Discard117, Discard117Input, DiscardDraftMarker117 } from './dictionary';
