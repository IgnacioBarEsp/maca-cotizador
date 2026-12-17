import type { Fields } from '../../shared/src/protocol/types';
import { validateRecord } from '../../shared/src/domain/dictionary';
import { sha256Hex } from './backup-format';

export interface SeedRow {
  source: string;
  entity: 'material' | 'model';
  id: string;
  digest: string;
  fields: Fields;
  photo?: { key: string; type: string; bytes: Uint8Array };
}

export interface SeedPlan {
  workshop: string;
  version: string;
  approval: string;
  rows: SeedRow[];
  issues: { source: string; reason: string }[];
}

type Entity = 'material' | 'model';
type ImageType = 'image/jpeg' | 'image/png' | 'image/webp';
type MaterialStatus = 'ok' | 'pending' | 'invalid';
type ProofMap = Record<string, string>;

type ProofCheck =
  | { status: 'ok'; proofs: ProofMap }
  | { status: 'pending'; proofs: null }
  | { status: 'invalid'; proofs: null };

interface RowGroup {
  source: string;
  first: Record<string, unknown>;
  canon: string;
  count: number;
  conflict: boolean;
}

interface PresentationInfo {
  id: string;
  active: boolean;
  priceMissing: boolean;
  colorId?: string;
}

interface MaterialInfo {
  source: string;
  id: string;
  active: boolean;
  basePriceMissing: boolean;
  presentations: Map<string, PresentationInfo>;
  colors: Map<string, boolean>;
  nameNorm: string;
  synonymsNorm: string[];
}

interface ParsedPhoto {
  source: string;
  type: ImageType;
  bytes: Uint8Array;
  key: string;
}

interface RecipeLineParsed {
  source?: string;
  alias?: string;
  measure: 'unidad' | 'paquete';
  qty: string;
  presentationId?: string;
  colorId?: string;
}

interface RecipeOut {
  materialId: string;
  measure: 'unidad' | 'paquete';
  qty: string;
  presentationId?: string;
  colorId?: string;
  alternatives: [];
}

type MaterialResult =
  | { status: 'ok'; row: SeedRow; info: MaterialInfo }
  | { status: 'pending'; reason: 'pending' }
  | { status: 'invalid'; reason: 'invalid' | 'photo' };

type ModelResult =
  | { status: 'ok'; row: SeedRow }
  | { status: 'reference'; reason: 'reference' }
  | { status: 'pending'; reason: 'pending' }
  | { status: 'invalid'; reason: 'invalid' | 'photo' };

type ResolveResult =
  | { status: 'ok'; entry: RecipeOut }
  | { status: 'reference'; reason: 'reference' }
  | { status: 'pending'; reason: 'pending' }
  | { status: 'invalid'; reason: 'invalid' };

const MAX_RAW_BYTES = 40 * 1024 * 1024;
const MAX_ROWS = 2000;
const MAX_PHOTO_BYTES = 400 * 1024;
const MAX_PHOTO_B64 = Math.ceil(MAX_PHOTO_BYTES / 3) * 4;
const PLACEHOLDER_SEED_DIGEST = '0'.repeat(64);

const OPAQUE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const WORKSHOP_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const BASE64_RE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const FORBIDDEN_FIELD_KEYS = new Set(['createdBy', 'createdAt', 'seedDigest', 'photoKey', 'recipe']);
const MATERIAL_KEYS = new Set(['source', 'entity', 'fields', 'proofs', 'photo']);
const MODEL_KEYS = new Set(['source', 'entity', 'fields', 'recipe', 'photo']);
const RECIPE_LINE_KEYS = new Set(['source', 'alias', 'measure', 'qty', 'presentationId', 'colorId']);
const PHOTO_KEYS = new Set(['source', 'approved', 'type', 'base64']);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function own(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function isOpaqueId(value: unknown): value is string {
  return typeof value === 'string' && OPAQUE_ID.test(value);
}

function isSafeToken(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 64 &&
    !/[\s\u0000-\u001f\u007f]/.test(value) &&
    !UNSAFE_KEYS.has(value)
  );
}

function isBlockedFieldKey(key: string): boolean {
  return FORBIDDEN_FIELD_KEYS.has(key) || UNSAFE_KEYS.has(key);
}

function normalizeText(value: string): string {
  return value.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
}

function copyFields(fields: Fields): Fields {
  const out: Fields = {};
  for (const key of Object.keys(fields)) {
    const value = fields[key];
    if (value === undefined) continue;
    out[key] = value;
  }
  return out;
}

function coerceFields(value: unknown): Fields | null {
  if (!isPlainRecord(value)) return null;
  const nestedKeys: Record<string, readonly string[]> = {
    presentations: ['id', 'label', 'size', 'colorId', 'unitsPerPackage', 'packagePriceCents', 'seasonPriceCents', 'active'],
    colors: ['id', 'label', 'hex', 'active'],
    variants: ['id', 'label', 'multiplier'],
  };
  const out: Fields = {};
  for (const key of Object.keys(value)) {
    if (isBlockedFieldKey(key)) return null;
    const fieldValue = value[key];
    if (typeof fieldValue === 'string' && own(nestedKeys, key)) {
      const allowed = nestedKeys[key];
      if (allowed === undefined) return null;
      let parsed: unknown;
      try {
        parsed = JSON.parse(fieldValue);
      } catch {
        return null;
      }
      if (!Array.isArray(parsed)) return null;
      for (const item of parsed) {
        if (!isPlainRecord(item)) return null;
        for (const itemKey of Object.keys(item)) {
          if (!allowed.includes(itemKey)) return null;
        }
      }
    }
    if (fieldValue === null || typeof fieldValue === 'string' || typeof fieldValue === 'boolean') {
      out[key] = fieldValue;
    } else if (typeof fieldValue === 'number' && Number.isFinite(fieldValue)) {
      out[key] = fieldValue;
    } else {
      return null;
    }
  }
  return out;
}

function addAudit(fields: Fields): Fields {
  const out = copyFields(fields);
  out.createdBy = 'seed';
  out.createdAt = '2026-12-01T00:00:00.000Z';
  return out;
}

function dictionaryValid(entity: Entity, fields: Fields): boolean {
  try {
    return validateRecord(entity, addAudit(fields)) === null;
  } catch {
    return false;
  }
}

function stableStringify(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value === 'string' || typeof value === 'boolean') {
    const json = JSON.stringify(value);
    return json === undefined ? 'null' : json;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 'null';
    const json = JSON.stringify(value);
    return json === undefined ? 'null' : json;
  }
  if (Array.isArray(value)) {
    let out = '[';
    for (let i = 0; i < value.length; i += 1) {
      if (i > 0) out += ',';
      out += stableStringify(value[i]);
    }
    return `${out}]`;
  }
  if (isPlainRecord(value)) {
    const keys = Object.keys(value).sort();
    let out = '{';
    let first = true;
    for (const key of keys) {
      const item = value[key];
      if (item === undefined) continue;
      if (!first) out += ',';
      first = false;
      const keyJson = JSON.stringify(key);
      out += `${keyJson === undefined ? '""' : keyJson}:${stableStringify(item)}`;
    }
    return `${out}}`;
  }
  return 'null';
}

function parsePresentations(fields: Fields): Map<string, PresentationInfo> | null {
  if (!own(fields, 'presentations')) return new Map();
  const raw = fields.presentations;
  if (typeof raw !== 'string') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const items = parsed as unknown[];
  const map = new Map<string, PresentationInfo>();
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!isPlainRecord(item)) return null;
    if (!own(item, 'id')) return null;
    const idVal = item.id;
    if (typeof idVal !== 'string' || !isSafeToken(idVal) || idVal === 'base') return null;
    if (map.has(idVal)) return null;
    if (!own(item, 'active')) return null;
    const activeVal = item.active;
    if (typeof activeVal !== 'boolean') return null;
    const colorId =
      own(item, 'colorId') && typeof item.colorId === 'string'
        ? item.colorId
        : undefined;
    const priceMissing =
      !own(item, 'packagePriceCents') ||
      item.packagePriceCents === null ||
      item.packagePriceCents === undefined;
    if (!priceMissing && typeof item.packagePriceCents !== 'number') return null;
    map.set(
      idVal,
      colorId === undefined
        ? { id: idVal, active: activeVal, priceMissing }
        : { id: idVal, active: activeVal, priceMissing, colorId },
    );
  }
  return map;
}

function parseSynonyms(fields: Fields): string[] | null {
  if (!own(fields, 'synonyms')) return [];
  const raw = fields.synonyms;
  if (typeof raw !== 'string') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const items = parsed as unknown[];
  const out: string[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (typeof item !== 'string') return null;
    const norm = normalizeText(item);
    if (norm.length === 0) return null;
    out.push(norm);
  }
  return out;
}

function parseColorMap(fields: Fields): Map<string, boolean> | null {
  if (!own(fields, 'colors')) return new Map();
  const raw = fields.colors;
  if (typeof raw !== 'string') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const items = parsed as unknown[];
  const map = new Map<string, boolean>();
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    let idVal: string;
    let activeVal = true;
    if (typeof item === 'string') {
      idVal = item;
    } else if (isPlainRecord(item)) {
      if (!own(item, 'id')) return null;
      const idRaw = item.id;
      if (typeof idRaw !== 'string') return null;
      idVal = idRaw;
      if (own(item, 'active')) {
        const activeRaw = item.active;
        if (typeof activeRaw !== 'boolean') return null;
        activeVal = activeRaw;
      }
    } else {
      return null;
    }
    if (!isSafeToken(idVal)) return null;
    if (map.has(idVal)) return null;
    map.set(idVal, activeVal);
  }
  return map;
}

function checkProofs(
  row: Record<string, unknown>,
  fields: Fields,
  presentations: Map<string, PresentationInfo>,
): ProofCheck {
  if (!own(row, 'proofs') || row.proofs === null) {
    return { status: 'pending', proofs: null };
  }
  const proofsRaw = row.proofs;
  if (!isPlainRecord(proofsRaw)) return { status: 'invalid', proofs: null };

  const allowed = new Set<string>(['base']);
  for (const id of presentations.keys()) allowed.add(id);

  const copied: ProofMap = {};
  for (const key of Object.keys(proofsRaw)) {
    if (!allowed.has(key)) return { status: 'invalid', proofs: null };
    const value = proofsRaw[key];
    if (value === null || value === '') {
      copied[key] = '';
      continue;
    }
    if (typeof value !== 'string' || !OPAQUE_ID.test(value)) {
      return { status: 'invalid', proofs: null };
    }
    copied[key] = value;
  }

  const basePriceMissing =
    !own(fields, 'packagePriceCents') ||
    fields.packagePriceCents === null ||
    fields.packagePriceCents === undefined;

  const hasProof = (key: string): boolean => {
    if (!own(copied, key)) return false;
    const value = copied[key];
    return value !== undefined && value !== '';
  };

  if (basePriceMissing || !hasProof('base')) {
    return { status: 'pending', proofs: null };
  }

  for (const [id, info] of presentations) {
    if (info.priceMissing || !hasProof(id)) {
      return { status: 'pending', proofs: null };
    }
  }

  return { status: 'ok', proofs: copied };
}

function decodeBase64Image(value: string): Uint8Array | null {
  if (value.length === 0 || value.length > MAX_PHOTO_B64 || value.length % 4 !== 0) return null;
  if (!BASE64_RE.test(value)) return null;
  let binary: string;
  try {
    binary = atob(value);
  } catch {
    return null;
  }
  if (binary.length === 0 || binary.length > MAX_PHOTO_BYTES) return null;
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function magicMatches(type: ImageType, bytes: Uint8Array): boolean {
  if (type === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (type === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  return (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

async function scopedPhotoKey(
  workshop: string,
  source: string,
  bytes: Uint8Array,
  encoder: TextEncoder,
): Promise<string> {
  const prefix = encoder.encode(`${workshop}\u0000${source}\u0000`);
  const data = new Uint8Array(prefix.length + bytes.length);
  data.set(prefix, 0);
  data.set(bytes, prefix.length);
  const hash = await sha256Hex(data);
  return hash.slice(0, 32);
}

async function validatePhoto(
  input: unknown,
  workshop: string,
  encoder: TextEncoder,
): Promise<ParsedPhoto | null> {
  if (!isPlainRecord(input)) return null;
  for (const key of Object.keys(input)) {
    if (!PHOTO_KEYS.has(key)) return null;
  }
  if (!own(input, 'source') || !own(input, 'approved') || !own(input, 'type') || !own(input, 'base64')) {
    return null;
  }
  const sourceVal = input.source;
  if (!isOpaqueId(sourceVal)) return null;
  if (input.approved !== true) return null;
  const typeVal = input.type;
  if (typeVal !== 'image/jpeg' && typeVal !== 'image/png' && typeVal !== 'image/webp') {
    return null;
  }
  const base64Val = input.base64;
  if (typeof base64Val !== 'string') return null;
  const bytes = decodeBase64Image(base64Val);
  if (bytes === null) return null;
  if (!magicMatches(typeVal, bytes)) return null;
  const key = await scopedPhotoKey(workshop, sourceVal, bytes, encoder);
  return { source: sourceVal, type: typeVal, bytes, key };
}

async function computeSeedId(
  workshop: string,
  entity: Entity,
  source: string,
  encoder: TextEncoder,
): Promise<string> {
  const tuple = JSON.stringify([workshop, entity, source]) ?? 'null';
  return sha256Hex(encoder.encode(tuple));
}

async function computeDigest(
  workshop: string,
  entity: Entity,
  source: string,
  proofs: ProofMap | null,
  fieldsForDigest: Fields,
  resolvedRecipe: RecipeOut[] | null,
  photo: ParsedPhoto | null,
  encoder: TextEncoder,
): Promise<string> {
  const payload = {
    workshop,
    entity,
    source,
    proofs,
    fields: fieldsForDigest,
    recipe: resolvedRecipe,
    photo: photo === null ? null : { source: photo.source, key: photo.key },
  };
  return sha256Hex(encoder.encode(stableStringify(payload)));
}

function parseRecipeLine(value: unknown): RecipeLineParsed | null {
  if (!isPlainRecord(value)) return null;
  for (const key of Object.keys(value)) {
    if (!RECIPE_LINE_KEYS.has(key)) return null;
  }

  const hasSource = own(value, 'source');
  const hasAlias = own(value, 'alias');
  if (hasSource === hasAlias) return null;

  let source: string | undefined;
  let alias: string | undefined;
  if (hasSource) {
    const sourceVal = value.source;
    if (!isOpaqueId(sourceVal)) return null;
    source = sourceVal;
  } else {
    const aliasVal = value.alias;
    if (typeof aliasVal !== 'string') return null;
    const norm = normalizeText(aliasVal);
    if (norm.length === 0) return null;
    alias = norm;
  }

  if (!own(value, 'measure')) return null;
  const measureVal = value.measure;
  if (measureVal !== 'unidad' && measureVal !== 'paquete') return null;

  if (!own(value, 'qty')) return null;
  const qtyVal = value.qty;
  if (typeof qtyVal !== 'string') return null;

  let presentationId: string | undefined;
  if (own(value, 'presentationId')) {
    const presentationVal = value.presentationId;
    if (!isSafeToken(presentationVal)) return null;
    presentationId = presentationVal;
  }

  let colorId: string | undefined;
  if (own(value, 'colorId')) {
    const colorVal = value.colorId;
    if (!isSafeToken(colorVal)) return null;
    colorId = colorVal;
  }

  const out: RecipeLineParsed = { measure: measureVal, qty: qtyVal };
  if (source !== undefined) out.source = source;
  if (alias !== undefined) out.alias = alias;
  if (presentationId !== undefined) out.presentationId = presentationId;
  if (colorId !== undefined) out.colorId = colorId;
  return out;
}

function resolveRecipeLine(
  line: RecipeLineParsed,
  materialMap: Map<string, MaterialInfo>,
  aliasMap: Map<string, Set<string>>,
  materialStatus: Map<string, MaterialStatus>,
): ResolveResult {
  let targetSource: string;
  if (line.source !== undefined) {
    targetSource = line.source;
  } else {
    const alias = line.alias;
    if (alias === undefined) return { status: 'invalid', reason: 'invalid' };
    const matches = aliasMap.get(alias);
    if (matches === undefined || matches.size === 0 || matches.size !== 1) {
      return { status: 'reference', reason: 'reference' };
    }
    const iterator = matches.values().next();
    if (iterator.done || typeof iterator.value !== 'string') {
      return { status: 'reference', reason: 'reference' };
    }
    targetSource = iterator.value;
  }

  const target = materialMap.get(targetSource);
  if (target === undefined) {
    if (materialStatus.get(targetSource) === 'pending') {
      return { status: 'pending', reason: 'pending' };
    }
    return { status: 'reference', reason: 'reference' };
  }

  if (!target.active) return { status: 'invalid', reason: 'invalid' };

  if (line.presentationId !== undefined) {
    const selected = target.presentations.get(line.presentationId);
    if (selected === undefined) return { status: 'reference', reason: 'reference' };
    if (selected.colorId !== undefined && selected.colorId !== line.colorId) {
      return { status: 'invalid', reason: 'invalid' };
    }
    if (!selected.active) return { status: 'invalid', reason: 'invalid' };
    if (selected.priceMissing) return { status: 'pending', reason: 'pending' };
  } else if (target.basePriceMissing) {
    return { status: 'pending', reason: 'pending' };
  }

  if (line.colorId !== undefined) {
    if (!target.colors.has(line.colorId)) return { status: 'invalid', reason: 'invalid' };
    if (target.colors.get(line.colorId) !== true) return { status: 'invalid', reason: 'invalid' };
  }

  const entry: RecipeOut = {
    materialId: target.id,
    measure: line.measure,
    qty: line.qty,
    ...(line.presentationId !== undefined ? { presentationId: line.presentationId } : {}),
    ...(line.colorId !== undefined ? { colorId: line.colorId } : {}),
    alternatives: [],
  };
  return { status: 'ok', entry };
}

async function processMaterial(
  source: string,
  row: Record<string, unknown>,
  workshop: string,
  encoder: TextEncoder,
): Promise<MaterialResult> {
  for (const key of Object.keys(row)) {
    if (!MATERIAL_KEYS.has(key)) return { status: 'invalid', reason: 'invalid' };
  }
  if (!own(row, 'fields')) return { status: 'invalid', reason: 'invalid' };
  const fields = coerceFields(row.fields);
  if (fields === null) return { status: 'invalid', reason: 'invalid' };

  if (!own(fields, 'name')) return { status: 'invalid', reason: 'invalid' };
  const nameVal = fields.name;
  if (typeof nameVal !== 'string') return { status: 'invalid', reason: 'invalid' };
  const nameNorm = normalizeText(nameVal);
  if (nameNorm.length === 0) return { status: 'invalid', reason: 'invalid' };

  const synonyms = parseSynonyms(fields);
  if (synonyms === null) return { status: 'invalid', reason: 'invalid' };
  const presentations = parsePresentations(fields);
  if (presentations === null) return { status: 'invalid', reason: 'invalid' };
  const colors = parseColorMap(fields);
  if (colors === null) return { status: 'invalid', reason: 'invalid' };

  const proofCheck = checkProofs(row, fields, presentations);

  let photo: ParsedPhoto | null = null;
  if (own(row, 'photo')) {
    photo = await validatePhoto(row.photo, workshop, encoder);
    if (photo === null) return { status: 'invalid', reason: 'photo' };
  }

  const shape = copyFields(fields);
  if (photo !== null) shape.photoKey = photo.key;
  shape.seedDigest = PLACEHOLDER_SEED_DIGEST;
  if (proofCheck.status === 'invalid') return { status: 'invalid', reason: 'invalid' };
  if (proofCheck.status === 'pending') return { status: 'pending', reason: 'pending' };
  if (!dictionaryValid('material', shape)) return { status: 'invalid', reason: 'invalid' };

  const id = await computeSeedId(workshop, 'material', source, encoder);

  const fieldsForDigest = copyFields(fields);
  if (photo !== null) fieldsForDigest.photoKey = photo.key;
  const digest = await computeDigest(
    workshop,
    'material',
    source,
    proofCheck.proofs,
    fieldsForDigest,
    null,
    photo,
    encoder,
  );

  const finalFields = copyFields(fields);
  if (photo !== null) finalFields.photoKey = photo.key;
  finalFields.seedDigest = digest;

  const seedRow: SeedRow = {
    source,
    entity: 'material',
    id,
    digest,
    fields: finalFields,
  };
  if (photo !== null) {
    seedRow.photo = { key: photo.key, type: photo.type, bytes: photo.bytes };
  }

  const active = own(fields, 'active') && fields.active === true;
  const basePriceMissing =
    !own(fields, 'packagePriceCents') ||
    fields.packagePriceCents === null ||
    fields.packagePriceCents === undefined;

  const info: MaterialInfo = {
    source,
    id,
    active,
    basePriceMissing,
    presentations,
    colors,
    nameNorm,
    synonymsNorm: synonyms,
  };
  return { status: 'ok', row: seedRow, info };
}

async function processModel(
  source: string,
  row: Record<string, unknown>,
  workshop: string,
  encoder: TextEncoder,
  materialMap: Map<string, MaterialInfo>,
  aliasMap: Map<string, Set<string>>,
  materialStatus: Map<string, MaterialStatus>,
): Promise<ModelResult> {
  for (const key of Object.keys(row)) {
    if (!MODEL_KEYS.has(key)) return { status: 'invalid', reason: 'invalid' };
  }
  if (!own(row, 'fields') || !own(row, 'recipe')) {
    return { status: 'invalid', reason: 'invalid' };
  }
  const fields = coerceFields(row.fields);
  if (fields === null) return { status: 'invalid', reason: 'invalid' };

  const recipeRaw = row.recipe;
  if (!Array.isArray(recipeRaw)) return { status: 'invalid', reason: 'invalid' };
  const recipeItems = recipeRaw as unknown[];
  const resolved: RecipeOut[] = [];
  for (let i = 0; i < recipeItems.length; i += 1) {
    const parsed = parseRecipeLine(recipeItems[i]);
    if (parsed === null) return { status: 'invalid', reason: 'invalid' };
    const resolution = resolveRecipeLine(parsed, materialMap, aliasMap, materialStatus);
    if (resolution.status !== 'ok') return resolution;
    resolved.push(resolution.entry);
  }

  let photo: ParsedPhoto | null = null;
  if (own(row, 'photo')) {
    photo = await validatePhoto(row.photo, workshop, encoder);
    if (photo === null) return { status: 'invalid', reason: 'photo' };
  }

  const recipeString = JSON.stringify(resolved) ?? '[]';
  const fieldsForDigest = copyFields(fields);
  fieldsForDigest.recipe = recipeString;
  if (photo !== null) fieldsForDigest.photoKey = photo.key;

  const shape = copyFields(fieldsForDigest);
  shape.seedDigest = PLACEHOLDER_SEED_DIGEST;
  if (!dictionaryValid('model', shape)) return { status: 'invalid', reason: 'invalid' };

  const id = await computeSeedId(workshop, 'model', source, encoder);
  const digest = await computeDigest(
    workshop,
    'model',
    source,
    null,
    fieldsForDigest,
    resolved,
    photo,
    encoder,
  );

  const finalFields = copyFields(fields);
  finalFields.recipe = recipeString;
  if (photo !== null) finalFields.photoKey = photo.key;
  finalFields.seedDigest = digest;

  const seedRow: SeedRow = {
    source,
    entity: 'model',
    id,
    digest,
    fields: finalFields,
  };
  if (photo !== null) {
    seedRow.photo = { key: photo.key, type: photo.type, bytes: photo.bytes };
  }
  return { status: 'ok', row: seedRow };
}

function addAlias(map: Map<string, Set<string>>, key: string, source: string): void {
  const existing = map.get(key);
  if (existing !== undefined) {
    existing.add(source);
  } else {
    map.set(key, new Set([source]));
  }
}

export async function planSeed(raw: string): Promise<SeedPlan> {
  const encoder = new TextEncoder();
  if (typeof raw !== 'string') throw new Error('Invalid seed manifest');
  const rawBytes = encoder.encode(raw);
  if (rawBytes.byteLength > MAX_RAW_BYTES) throw new Error('Seed manifest too large');

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Invalid seed manifest');
  }
  if (!isPlainRecord(parsed)) throw new Error('Invalid seed manifest');

  const topKeys = Object.keys(parsed);
  if (
    topKeys.length !== 3 ||
    !own(parsed, 'workshop') ||
    !own(parsed, 'version') ||
    !own(parsed, 'rows')
  ) {
    throw new Error('Invalid seed manifest');
  }

  const workshopVal = parsed.workshop;
  const versionVal = parsed.version;
  if (
    typeof workshopVal !== 'string' ||
    workshopVal.length > 64 ||
    !WORKSHOP_ID.test(workshopVal)
  ) {
    throw new Error('Invalid seed manifest');
  }
  if (!isOpaqueId(versionVal)) throw new Error('Invalid seed manifest');

  const rowsVal = parsed.rows;
  if (!Array.isArray(rowsVal)) throw new Error('Invalid seed manifest');
  const rows = rowsVal as unknown[];
  if (rows.length > MAX_ROWS) throw new Error('Too many seed rows');

  const approval = await sha256Hex(rawBytes);
  const issues: { source: string; reason: string }[] = [];
  const groups = new Map<string, RowGroup>();

  for (let i = 0; i < rows.length; i += 1) {
    const item = rows[i];
    if (!isPlainRecord(item)) {
      issues.push({ source: `#${i}`, reason: 'invalid' });
      continue;
    }
    if (!own(item, 'source')) {
      issues.push({ source: `#${i}`, reason: 'invalid' });
      continue;
    }
    const sourceVal = item.source;
    if (!isOpaqueId(sourceVal)) {
      issues.push({ source: `#${i}`, reason: 'invalid' });
      continue;
    }

    const canon = stableStringify(item);
    const existing = groups.get(sourceVal);
    if (existing === undefined) {
      groups.set(sourceVal, {
        source: sourceVal,
        first: item,
        canon,
        count: 1,
        conflict: false,
      });
    } else if (!existing.conflict) {
      if (existing.canon !== canon) {
        existing.conflict = true;
      } else {
        existing.count += 1;
      }
    }
  }

  const materialMap = new Map<string, MaterialInfo>();
  const materialStatus = new Map<string, MaterialStatus>();
  const aliasMap = new Map<string, Set<string>>();
  const materialRows: SeedRow[] = [];
  const modelGroups: RowGroup[] = [];

  for (const group of groups.values()) {
    if (group.conflict) {
      issues.push({ source: group.source, reason: 'conflict' });
      continue;
    }

    const row = group.first;
    if (!own(row, 'entity')) {
      issues.push({ source: group.source, reason: 'invalid' });
      continue;
    }
    const entityVal = row.entity;

    if (entityVal === 'material') {
      const result = await processMaterial(group.source, row, workshopVal, encoder);
      if (result.status === 'ok') {
        materialStatus.set(group.source, 'ok');
        materialRows.push(result.row);
        materialMap.set(group.source, result.info);
        addAlias(aliasMap, result.info.nameNorm, group.source);
        for (const synonym of result.info.synonymsNorm) {
          addAlias(aliasMap, synonym, group.source);
        }
        if (group.count > 1) {
          issues.push({ source: group.source, reason: 'repeat' });
        }
      } else {
        materialStatus.set(group.source, result.status);
        issues.push({ source: group.source, reason: result.reason });
      }
    } else if (entityVal === 'model') {
      modelGroups.push(group);
    } else {
      issues.push({ source: group.source, reason: 'invalid' });
    }
  }

  const modelRows: SeedRow[] = [];
  for (const group of modelGroups) {
    const result = await processModel(
      group.source,
      group.first,
      workshopVal,
      encoder,
      materialMap,
      aliasMap,
      materialStatus,
    );
    if (result.status === 'ok') {
      modelRows.push(result.row);
      if (group.count > 1) {
        issues.push({ source: group.source, reason: 'repeat' });
      }
    } else {
      issues.push({ source: group.source, reason: result.reason });
    }
  }

  return {
    workshop: workshopVal,
    version: versionVal,
    approval,
    rows: [...materialRows, ...modelRows],
    issues,
  };
}
