import type { Scope117, Row117 } from './recipe-edit117';
import type { Pair117, Part117 } from './quote-options117';
import { reviewPair117 } from './quote-options117';
import type { Intent117 } from './editor-price117';
import { editorPrice117 } from './editor-price117';
import { JSON_FIELD_MAX_BYTES, SHORT_TEXT_MAX, NOTE_MAX, isQuoteLine } from './dictionary';
import { isMultiplier, MAX_PRICES } from './workshop-pricing';

type JsonObject = Record<string, unknown>;
type Factor117 = Pair117['factors'][number];
type Line117 = Row117['line'];
type Owner117 = { workshop: string; proposal: string; session: string };
type PartBuild = {
  part: Part117;
  canon: JsonObject;
  lines: readonly Line117[];
  intent: Intent117;
  intentCanon: JsonObject;
};
type FactorBuild = { factors: Factor117[]; canons: JsonObject[] };

const TOP_KEYS = ['version', 'workshop', 'proposal', 'active', 'budget', 'factors', 'parts'] as const;
const PAIR_KEYS = ['scope', 'parts', 'budget', 'factors'] as const;
const SCOPE_KEYS = ['workshop', 'session', 'proposal', 'option', 'revision'] as const;
const OWNER_KEYS = ['workshop', 'proposal', 'session'] as const;
const PART_KEYS = ['id', 'model', 'size', 'recipe', 'intent', 'status', 'description', 'photoKey'] as const;
const RECIPE_KEYS = ['scope', 'rows'] as const;
const ENCODED_PART_KEYS = ['id', 'model', 'size', 'rows', 'intent', 'description', 'photoKey', 'priceCents'] as const;
const ROW_KEYS = ['id', 'line'] as const;
const FACTOR_KEYS = ['id', 'label', 'multiplier', 'isBase', 'isPromo'] as const;
const INTENT_AUTO_KEYS = ['kind', 'reason'] as const;
const INTENT_RULE_KEYS = ['kind', 'id', 'reason'] as const;
const INTENT_FIXED_KEYS = ['kind', 'cents', 'source', 'reason'] as const;
const LINE_KEYS = [
  'type', 'measure', 'qty', 'packagePriceCents', 'unitsPerPackage', 'applyFactor',
  'presentationMissing', 'materialId', 'presentationId', 'colorId', 'name', 'kind',
  'recipeUnit', 'colorLabel', 'colorHex', 'presentationLabel', 'presentationSize',
  'seasonApplied', 'otherPriceCents', 'note',
] as const;
const LINE_KINDS: readonly string[] = ['flor', 'surtido', 'follaje', 'insumo', 'adicional'];
const RECIPE_UNITS: readonly string[] = ['tallo', 'pieza', 'varita', 'manojo', 'pliego', 'cuadro', 'metro', 'paquete'];
const DECIMAL_RE = /^\d{1,9}(?:\.\d{1,7})?$/;
const PHOTO_RE = /^[0-9a-f]{32}$/;

function isRecord(v: unknown): v is JsonObject {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isDenseArray(v: unknown): v is unknown[] {
  if (!Array.isArray(v)) return false;
  if (Object.keys(v).length !== v.length) return false;
  for (const s of Object.getOwnPropertySymbols(v)) {
    if (Object.prototype.propertyIsEnumerable.call(v, s)) return false;
  }
  for (let i = 0; i < v.length; i++) {
    if (!Object.prototype.hasOwnProperty.call(v, i)) return false;
  }
  return true;
}

function hasOnlyKeys(o: JsonObject, keys: readonly string[]): boolean {
  for (const k of Object.keys(o)) {
    if (keys.indexOf(k) < 0) return false;
  }
  return true;
}

function wellFormed(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      if (i + 1 >= s.length) return false;
      const d = s.charCodeAt(i + 1);
      if (d < 0xdc00 || d > 0xdfff) return false;
      i++;
    } else if (c >= 0xdc00 && c <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function utf8Bytes(s: string): number {
  let bytes = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) {
      bytes += 1;
    } else if (c < 0x800) {
      bytes += 2;
    } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) {
        bytes += 4;
        i++;
      } else {
        bytes += 3;
      }
    } else {
      bytes += 3;
    }
  }
  return bytes;
}


function isWellFormedString(v: unknown): v is string {
  return typeof v === 'string' && wellFormed(v);
}

function isNonBlankText(v: unknown): v is string {
  return typeof v === 'string' && wellFormed(v) && v.trim().length > 0;
}

function isId(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0 && v === v.trim() && wellFormed(v);
}

function isNonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

function isPosInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
}

function isBudget(v: unknown): v is number | null {
  return v === null || isNonNegInt(v);
}

function isPositiveDecimal(v: unknown): v is string {
  if (typeof v !== 'string' || v.length === 0 || v !== v.trim() || !wellFormed(v)) return false;
  if (!DECIMAL_RE.test(v)) return false;
  const n = Number(v);
  return Number.isFinite(n) && n > 0;
}

function isNullableString(v: unknown): v is string | null {
  return v === null || isWellFormedString(v);
}

function isDescription(v: unknown): v is string {
  return typeof v === 'string' && wellFormed(v) && v.length <= NOTE_MAX;
}

function isOptionalReason(v: unknown): v is string | null | undefined {
  if (v === undefined || v === null) return true;
  return typeof v === 'string' && wellFormed(v) && v.length <= NOTE_MAX;
}

function isPhotoKey(v: unknown): v is string | null {
  return v === null || (typeof v === 'string' && PHOTO_RE.test(v));
}

function validateScope(raw: unknown): Scope117 | null {
  if (!isRecord(raw) || !hasOnlyKeys(raw, SCOPE_KEYS)) return null;
  const workshop = raw['workshop'];
  const session = raw['session'];
  const proposal = raw['proposal'];
  const option = raw['option'];
  const revision = raw['revision'];
  if (!isId(workshop) || !isId(session) || !isId(proposal) || !isId(option) || !isNonNegInt(revision)) return null;
  return { workshop, session, proposal, option, revision };
}

function sameScope(a: Scope117, b: Scope117): boolean {
  return a.workshop === b.workshop
    && a.session === b.session
    && a.proposal === b.proposal
    && a.option === b.option
    && a.revision === b.revision;
}

function parseOwner(raw: unknown): Owner117 | null {
  if (!isRecord(raw) || !hasOnlyKeys(raw, OWNER_KEYS)) return null;
  const workshop = raw['workshop'];
  const proposal = raw['proposal'];
  const session = raw['session'];
  if (!isId(workshop) || !isId(proposal) || !isId(session)) return null;
  return { workshop, proposal, session };
}

function validateFactors(raw: unknown): FactorBuild | null {
  if (!isDenseArray(raw) || raw.length < 1 || raw.length > MAX_PRICES) return null;
  const factors: Factor117[] = [];
  const canons: JsonObject[] = [];
  const ids = new Set<string>();
  let baseCount = 0;
  for (const item of raw) {
    if (!isRecord(item) || !hasOnlyKeys(item, FACTOR_KEYS)) return null;
    const id = item['id'];
    const label = item['label'];
    const multiplier = item['multiplier'];
    const isBase = item['isBase'];
    const isPromo = item['isPromo'];
    if (!isId(id) || ids.has(id)) return null;
    if (!isNonBlankText(label) || label.length > SHORT_TEXT_MAX) return null;
    if (!isMultiplier(multiplier)) return null;
    if (typeof isBase !== 'boolean') return null;
    if (isPromo !== undefined && typeof isPromo !== 'boolean') return null;
    if (isPromo === true && isBase) return null;
    ids.add(id);
    if (isBase) baseCount++;
    const canon: JsonObject = {};
    canon['id'] = id;
    canon['label'] = label;
    canon['multiplier'] = multiplier;
    canon['isBase'] = isBase;
    if (isPromo !== undefined) canon['isPromo'] = isPromo;
    canons.push(canon);
    factors.push(canon as unknown as Factor117);
  }
  if (baseCount !== 1) return null;
  return { factors, canons };
}

function validateIntent(raw: unknown): { intent: Intent117; canon: JsonObject } | null {
  if (!isRecord(raw)) return null;
  const kind = raw['kind'];
  if (kind === 'auto') {
    if (!hasOnlyKeys(raw, INTENT_AUTO_KEYS)) return null;
    const reason = raw['reason'];
    if (!isOptionalReason(reason)) return null;
    const canon: JsonObject = {};
    canon['kind'] = 'auto';
    if (reason !== undefined) canon['reason'] = reason;
    return { intent: canon as unknown as Intent117, canon };
  }
  if (kind === 'rule') {
    if (!hasOnlyKeys(raw, INTENT_RULE_KEYS)) return null;
    const id = raw['id'];
    const reason = raw['reason'];
    if (!isId(id) || !isOptionalReason(reason)) return null;
    const canon: JsonObject = {};
    canon['kind'] = 'rule';
    canon['id'] = id;
    if (reason !== undefined) canon['reason'] = reason;
    return { intent: canon as unknown as Intent117, canon };
  }
  if (kind === 'fixed') {
    if (!hasOnlyKeys(raw, INTENT_FIXED_KEYS)) return null;
    const cents = raw['cents'];
    const source = raw['source'];
    const reason = raw['reason'];
    if (!isNonNegInt(cents)) return null;
    if (source !== 'typed' && source !== 'discount' && source !== 'promo') return null;
    if (!isOptionalReason(reason)) return null;
    const canon: JsonObject = {};
    canon['kind'] = 'fixed';
    canon['cents'] = cents;
    canon['source'] = source;
    if (reason !== undefined) canon['reason'] = reason;
    return { intent: canon as unknown as Intent117, canon };
  }
  return null;
}

function validateLine(raw: unknown): { line: Line117; canon: JsonObject } | null {
  if (!isRecord(raw) || !hasOnlyKeys(raw, LINE_KEYS)) return null;
  const type = raw['type'];
  if (type !== 'material') return null;
  if (!isQuoteLine(raw)) return null;
  const measure = raw['measure'];
  if (measure !== 'unidad' && measure !== 'paquete') return null;
  const qty = raw['qty'];
  if (!isPositiveDecimal(qty)) return null;
  const packagePriceCents = raw['packagePriceCents'];
  if (!isNonNegInt(packagePriceCents)) return null;
  const unitsPerPackage = raw['unitsPerPackage'];
  if (!isPosInt(unitsPerPackage)) return null;
  const applyFactor = raw['applyFactor'];
  if (typeof applyFactor !== 'boolean') return null;
  const presentationMissing = raw['presentationMissing'];
  if (presentationMissing !== undefined && presentationMissing !== true) return null;
  const materialId = raw['materialId'];
  if (!isId(materialId)) return null;
  const presentationId = raw['presentationId'];
  if (presentationId !== undefined && !isId(presentationId)) return null;
  const colorId = raw['colorId'];
  if (colorId !== undefined && !isId(colorId)) return null;
  const name = raw['name'];
  if (!isNonBlankText(name)) return null;
  const kind = raw['kind'];
  if (typeof kind !== 'string' || LINE_KINDS.indexOf(kind) < 0) return null;
  const recipeUnit = raw['recipeUnit'];
  if (typeof recipeUnit !== 'string' || RECIPE_UNITS.indexOf(recipeUnit) < 0) return null;
  const colorLabel = raw['colorLabel'];
  if (colorLabel !== undefined && !isWellFormedString(colorLabel)) return null;
  const colorHex = raw['colorHex'];
  if (colorHex !== undefined && !isWellFormedString(colorHex)) return null;
  const presentationLabel = raw['presentationLabel'];
  if (presentationLabel !== undefined && !isWellFormedString(presentationLabel)) return null;
  const presentationSize = raw['presentationSize'];
  if (presentationSize !== undefined && !isWellFormedString(presentationSize)) return null;
  const seasonApplied = raw['seasonApplied'];
  if (typeof seasonApplied !== 'boolean') return null;
  const otherPriceCents = raw['otherPriceCents'];
  if (otherPriceCents !== undefined && otherPriceCents !== null && !isNonNegInt(otherPriceCents)) return null;
  const note = raw['note'];
  if (note !== undefined && note !== null && !isWellFormedString(note)) return null;

  const canon: JsonObject = {};
  canon['type'] = 'material';
  canon['measure'] = measure;
  canon['qty'] = qty;
  canon['packagePriceCents'] = packagePriceCents;
  canon['unitsPerPackage'] = unitsPerPackage;
  canon['applyFactor'] = applyFactor;
  if (presentationMissing !== undefined) canon['presentationMissing'] = true;
  canon['materialId'] = materialId;
  if (presentationId !== undefined) canon['presentationId'] = presentationId;
  if (colorId !== undefined) canon['colorId'] = colorId;
  canon['name'] = name;
  canon['kind'] = kind;
  canon['recipeUnit'] = recipeUnit;
  if (colorLabel !== undefined) canon['colorLabel'] = colorLabel;
  if (colorHex !== undefined) canon['colorHex'] = colorHex;
  if (presentationLabel !== undefined) canon['presentationLabel'] = presentationLabel;
  if (presentationSize !== undefined) canon['presentationSize'] = presentationSize;
  canon['seasonApplied'] = seasonApplied;
  if (otherPriceCents !== undefined) canon['otherPriceCents'] = otherPriceCents;
  if (note !== undefined) canon['note'] = note;
  return { line: canon as unknown as Line117, canon };
}

function buildPartCore(
  fields: {
    id: unknown;
    model: unknown;
    size: unknown;
    rows: unknown;
    intent: unknown;
    description: unknown;
    photoKey: unknown;
  },
  recipeScope: Scope117,
): PartBuild | null {
  const id = fields.id;
  if (!isId(id)) return null;
  const model = fields.model;
  if (!isNullableString(model)) return null;
  const size = fields.size;
  if (!isNullableString(size)) return null;
  const rowsRaw = fields.rows;
  if (!isDenseArray(rowsRaw) || rowsRaw.length < 1 || rowsRaw.length > 60) return null;

  const rows: Row117[] = [];
  const rowCanons: JsonObject[] = [];
  const lines: Line117[] = [];
  const rowIds = new Set<string>();
  for (const rawRow of rowsRaw) {
    if (!isRecord(rawRow) || !hasOnlyKeys(rawRow, ROW_KEYS)) return null;
    const rowId = rawRow['id'];
    if (!isId(rowId) || rowIds.has(rowId)) return null;
    const lineBuild = validateLine(rawRow['line']);
    if (lineBuild === null) return null;
    rowIds.add(rowId);
    rows.push({ id: rowId, line: lineBuild.line });
    lines.push(lineBuild.line);
    const rowCanon: JsonObject = {};
    rowCanon['id'] = rowId;
    rowCanon['line'] = lineBuild.canon;
    rowCanons.push(rowCanon);
  }

  const intentBuild = validateIntent(fields.intent);
  if (intentBuild === null) return null;
  const description = fields.description;
  if (!isDescription(description)) return null;
  const photoKey = fields.photoKey;
  if (!isPhotoKey(photoKey)) return null;

  const recipe: { scope: Scope117; rows: Row117[] } = { scope: recipeScope, rows };
  const part: Part117 = {
    id,
    model,
    size,
    recipe,
    intent: intentBuild.intent,
    status: 'ready',
    description,
    photoKey,
  };

  const canon: JsonObject = {};
  canon['id'] = id;
  canon['model'] = model;
  canon['size'] = size;
  canon['rows'] = rowCanons;
  canon['intent'] = intentBuild.canon;
  canon['description'] = description;
  canon['photoKey'] = photoKey;

  return {
    part,
    canon,
    lines,
    intent: intentBuild.intent,
    intentCanon: intentBuild.canon,
  };
}

function decodePairFromEncoded(raw: JsonObject, owner: Owner117): Pair117 | null {
  if (!hasOnlyKeys(raw, TOP_KEYS)) return null;
  if (raw['version'] !== 1) return null;
  const workshop = raw['workshop'];
  const proposal = raw['proposal'];
  const active = raw['active'];
  const budget = raw['budget'];
  if (!isId(workshop) || !isId(proposal) || !isId(active)) return null;
  if (workshop !== owner.workshop || proposal !== owner.proposal) return null;
  if (!isBudget(budget)) return null;
  const factorBuild = validateFactors(raw['factors']);
  if (factorBuild === null) return null;
  const partsRaw = raw['parts'];
  if (!isDenseArray(partsRaw) || partsRaw.length < 1 || partsRaw.length > 2) return null;

  const parts: Part117[] = [];
  const partIds = new Set<string>();
  for (const item of partsRaw) {
    if (!isRecord(item) || !hasOnlyKeys(item, ENCODED_PART_KEYS)) return null;
    if (!isNonNegInt(item['priceCents'])) return null;
    const itemId = item['id'];
    if (!isId(itemId)) return null;
    const recipeScope: Scope117 = {
      workshop,
      session: owner.session,
      proposal,
      option: itemId,
      revision: 0,
    };
    const build = buildPartCore({
      id: item['id'],
      model: item['model'],
      size: item['size'],
      rows: item['rows'],
      intent: item['intent'],
      description: item['description'],
      photoKey: item['photoKey'],
    }, recipeScope);
    if (build === null) return null;
    if (partIds.has(build.part.id)) return null;
    partIds.add(build.part.id);
    parts.push(build.part);
  }

  const pairScope: Scope117 = {
    workshop,
    session: owner.session,
    proposal,
    option: active,
    revision: 0,
  };
  return { scope: pairScope, parts, budget, factors: factorBuild.factors };
}

function buildEncoded117(pair: Pair117, expected: Scope117): JsonObject | null {
  const rawPair: unknown = pair;
  if (!isRecord(rawPair) || !hasOnlyKeys(rawPair, PAIR_KEYS)) return null;
  const rawExpected: unknown = expected;
  const exp = validateScope(rawExpected);
  if (exp === null) return null;
  const pairScope = validateScope(rawPair['scope']);
  if (pairScope === null || !sameScope(pairScope, exp)) return null;

  const budget = rawPair['budget'];
  if (!isBudget(budget)) return null;
  const factorBuild = validateFactors(rawPair['factors']);
  if (factorBuild === null) return null;
  const partsRaw = rawPair['parts'];
  if (!isDenseArray(partsRaw) || partsRaw.length < 1 || partsRaw.length > 2) return null;

  const builds: PartBuild[] = [];
  const partIds = new Set<string>();
  for (const item of partsRaw) {
    if (!isRecord(item) || !hasOnlyKeys(item, PART_KEYS)) return null;
    if (item['status'] !== 'ready') return null;
    const recipe = item['recipe'];
    if (!isRecord(recipe) || !hasOnlyKeys(recipe, RECIPE_KEYS)) return null;
    const recipeScope = validateScope(recipe['scope']);
    const itemId = item['id'];
    if (!isId(itemId)) return null;
    if (recipeScope === null
      || recipeScope.workshop !== pairScope.workshop
      || recipeScope.session !== pairScope.session
      || recipeScope.proposal !== pairScope.proposal
      || recipeScope.option !== itemId) return null;
    const build = buildPartCore({
      id: item['id'],
      model: item['model'],
      size: item['size'],
      rows: recipe['rows'],
      intent: item['intent'],
      description: item['description'],
      photoKey: item['photoKey'],
    }, recipeScope);
    if (build === null) return null;
    if (partIds.has(build.part.id)) return null;
    partIds.add(build.part.id);
    builds.push(build);
  }

  const reviewed = reviewPair117(pair, exp, 'check');
  if (reviewed === null) return null;

  const partCanons: JsonObject[] = [];
  for (const build of builds) {
    const result = editorPrice117(build.lines, factorBuild.factors, budget, build.intent, 'ready');
    if (!result) return null;
    if (result.canAccept !== true) return null;
    if (result.needsReason) {
      const reason = build.intentCanon['reason'];
      if (!(typeof reason === 'string' && reason.trim().length > 0)) return null;
    }
    const priceCents = result.priceCents;
    if (!isNonNegInt(priceCents)) return null;
    build.canon['priceCents'] = priceCents;
    partCanons.push(build.canon);
  }

  const encoded: JsonObject = {};
  encoded['version'] = 1;
  encoded['workshop'] = exp.workshop;
  encoded['proposal'] = exp.proposal;
  encoded['active'] = exp.option;
  encoded['budget'] = budget;
  encoded['factors'] = factorBuild.canons;
  encoded['parts'] = partCanons;
  return encoded;
}

export function encodeDraft117(pair: Pair117, expected: Scope117): string | null {
  try {
    const encoded = buildEncoded117(pair, expected);
    if (encoded === null) return null;
    const text = JSON.stringify(encoded);
    if (typeof text !== 'string') return null;
    if (utf8Bytes(text) > JSON_FIELD_MAX_BYTES) return null;
    return text;
  } catch {
    return null;
  }
}

export function restoreDraft117(
  text: string,
  owner: { workshop: string; proposal: string; session: string },
): Pair117 | null {
  try {
    const own = parseOwner(owner);
    if (own === null) return null;
    if (typeof text !== 'string' || utf8Bytes(text) > JSON_FIELD_MAX_BYTES) return null;
    const parsed: unknown = JSON.parse(text);
    if (!isRecord(parsed)) return null;
    const pair = decodePairFromEncoded(parsed, own);
    if (pair === null) return null;
    const encoded = buildEncoded117(pair, pair.scope);
    if (encoded === null) return null;
    const canonical = JSON.stringify(encoded);
    if (typeof canonical !== 'string' || canonical !== text) return null;
    return pair;
  } catch {
    return null;
  }
}
