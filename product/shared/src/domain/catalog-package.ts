// Whole-catalog package (#43, load-real-catalog): flowers and supplies, bouquets with their recipe and sizes, and
// bouquet photos, in one JSON file the florist loads once. The plan below validates every item with the shared
// dictionary before anything is written, skips what the catalog already has by name and reports the rest, so a
// second load never duplicates. Real packages live only in the private folder (D-048); tests use fictitious ones.

import { normalizeName } from './catalog';
import { draftFields, type MaterialDraft } from './catalog-import';
import { MATERIAL_KINDS, MEASURES, NOTE_MAX, RECIPE_UNITS, SHORT_TEXT_MAX, validateRecord } from './dictionary';

export const PACKAGE_FORMAT = 'maca-catalogo';
export const PACKAGE_VERSION = 1;
/** 22 bouquet photos of 400 KB in base64 fit with room to spare. */
export const PACKAGE_MAX_BYTES = 40 * 1024 * 1024;
export const PHOTO_MAX_BYTES = 400 * 1024;

export interface PlannedLine {
  materialName: string;
  measure: 'unidad' | 'paquete';
  qty: string;
  note: string | null;
}

export interface PlannedBouquet {
  name: string;
  description: string;
  recipe: PlannedLine[];
  variants: { id: string; label: string; multiplier: string }[];
  photo: { type: 'image/webp' | 'image/jpeg' | 'image/png'; base64: string } | null;
}

export interface CatalogPlan {
  /** Flowers and supplies to create, in the shape the supply import already uses. */
  materials: MaterialDraft[];
  bouquets: PlannedBouquet[];
  /** Names the catalog already has; they are left as they are. */
  existingMaterials: string[];
  existingBouquets: string[];
  /** Items that cannot be loaded, with the reason in florist words. Nothing of them is written. */
  problems: string[];
  /** A problem with the whole file; then nothing is planned. */
  fatal: string | null;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): string | null => (typeof value === 'string' && value.trim() !== '' && value.trim().length <= max ? value.trim() : null);
const DECIMAL3 = /^\d{1,9}(?:\.\d{1,3})?$/;
const DECIMAL4 = /^\d{1,9}(?:\.\d{1,4})?$/;

function base64Size(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/** Standard base64 with its padding, checked over the whole text: a damaged photo must never reach the photo queue. */
const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

/** The first bytes of a base64 text, decoded without platform APIs (Hermes, Node and browsers alike). */
function headBytes(base64: string, count: number): number[] {
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of base64.slice(0, Math.ceil((count * 4) / 3) + 4)) {
    const value = BASE64_ALPHABET.indexOf(char);
    if (value < 0) break;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
      if (bytes.length === count) break;
    }
  }
  return bytes;
}

/** The real type of a photo from its first bytes, never from what the file says. */
function photoType(base64: string): 'image/webp' | 'image/jpeg' | 'image/png' | null {
  const b = headBytes(base64, 12);
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

function slug(value: string): string {
  return normalizeName(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'tamano';
}

export const TOO_LARGE = 'El archivo pasa de 40 MB.';

/** A plan that loads nothing and says why. */
export function rejectedPlan(fatal: string): CatalogPlan {
  return { materials: [], bouquets: [], existingMaterials: [], existingBouquets: [], problems: [], fatal };
}

export function planCatalogPackage(raw: string, existingMaterialNames: string[], existingBouquetNames: string[]): CatalogPlan {
  const plan: CatalogPlan = { materials: [], bouquets: [], existingMaterials: [], existingBouquets: [], problems: [], fatal: null };
  if (new TextEncoder().encode(raw).length > PACKAGE_MAX_BYTES) return rejectedPlan(TOO_LARGE);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...plan, fatal: 'Ese archivo no es un catálogo de MACA.' };
  }
  if (!isObject(parsed) || parsed.formato !== PACKAGE_FORMAT || parsed.version !== PACKAGE_VERSION) {
    return { ...plan, fatal: 'Ese archivo no es un catálogo de MACA, o es de otra versión.' };
  }
  const materials = Array.isArray(parsed.materiales) ? parsed.materiales : [];
  const bouquets = Array.isArray(parsed.ramos) ? parsed.ramos : [];
  if (materials.length === 0 && bouquets.length === 0) return { ...plan, fatal: 'El catálogo no trae flores, insumos ni ramos.' };

  const known = new Set(existingMaterialNames.map(normalizeName));
  const available = new Set(known);
  const seen = new Set<string>();
  materials.forEach((entry, index) => {
    const line = index + 1;
    if (!isObject(entry)) return plan.problems.push(`Flor o insumo ${line}: no se pudo leer.`);
    const name = text(entry.nombre, SHORT_TEXT_MAX);
    if (!name) return plan.problems.push(`Flor o insumo ${line}: falta el nombre.`);
    const key = normalizeName(name);
    if (known.has(key)) {
      plan.existingMaterials.push(name);
      return undefined;
    }
    if (seen.has(key)) return plan.problems.push(`«${name}» viene dos veces en el archivo; se carga solo la primera.`);
    const kind = typeof entry.tipo === 'string' && (MATERIAL_KINDS as readonly string[]).includes(entry.tipo) ? entry.tipo : null;
    const unit = typeof entry.unidad === 'string' && (RECIPE_UNITS as readonly string[]).includes(entry.unidad) ? entry.unidad : null;
    const price = Number.isInteger(entry.precioPaqueteCentavos) && (entry.precioPaqueteCentavos as number) >= 0 ? (entry.precioPaqueteCentavos as number) : null;
    const units = Number.isInteger(entry.unidadesPorPaquete) && (entry.unidadesPorPaquete as number) >= 1 ? (entry.unidadesPorPaquete as number) : null;
    const season = entry.precioTemporadaCentavos == null ? null
      : Number.isInteger(entry.precioTemporadaCentavos) && (entry.precioTemporadaCentavos as number) >= 0 ? (entry.precioTemporadaCentavos as number) : undefined;
    if (!kind || !unit || price === null || units === null || season === undefined) {
      return plan.problems.push(`«${name}»: revisa el tipo, la unidad, el precio o cuántos trae el paquete.`);
    }
    const synonyms = Array.isArray(entry.sinonimos) ? entry.sinonimos.filter((item): item is string => typeof item === 'string' && item.trim() !== '').map((item) => item.trim()).slice(0, 20) : [];
    const draft: MaterialDraft = {
      line, name, kind, recipeUnit: unit, packagePriceCents: price, unitsPerPackage: units, seasonPriceCents: season,
      applyFactor: entry.aplicaFactor !== false, synonyms, notes: text(entry.nota, NOTE_MAX),
    };
    const problem = validateRecord('material', { createdBy: 'carga', createdAt: '2026-01-01T00:00:00Z', ...draftFields(draft) });
    if (problem) return plan.problems.push(`«${name}»: no cumple las reglas del catálogo (${problem}).`);
    seen.add(key);
    available.add(key);
    plan.materials.push(draft);
    return undefined;
  });

  const knownBouquets = new Set(existingBouquetNames.map(normalizeName));
  const seenBouquets = new Set<string>();
  bouquets.forEach((entry, index) => {
    const position = index + 1;
    if (!isObject(entry)) return plan.problems.push(`Ramo ${position}: no se pudo leer.`);
    const name = text(entry.nombre, SHORT_TEXT_MAX);
    if (!name) return plan.problems.push(`Ramo ${position}: falta el nombre.`);
    const key = normalizeName(name);
    if (knownBouquets.has(key)) {
      plan.existingBouquets.push(name);
      return undefined;
    }
    if (seenBouquets.has(key)) return plan.problems.push(`El ramo «${name}» viene dos veces; se carga solo el primero.`);
    const lines = Array.isArray(entry.receta) ? entry.receta : [];
    if (lines.length === 0 || lines.length > 60) return plan.problems.push(`«${name}»: la receta debe tener de 1 a 60 líneas.`);
    const recipe: PlannedLine[] = [];
    for (const line of lines) {
      const material = isObject(line) ? text(line.material, SHORT_TEXT_MAX) : null;
      const measure = isObject(line) && typeof line.medida === 'string' && (MEASURES as readonly string[]).includes(line.medida) ? (line.medida as 'unidad' | 'paquete') : null;
      const qty = isObject(line) && typeof line.cantidad === 'string' && DECIMAL3.test(line.cantidad) && /[1-9]/.test(line.cantidad) ? line.cantidad : null;
      if (!material || !measure || !qty) return plan.problems.push(`«${name}»: una línea de la receta no se pudo leer.`);
      if (!available.has(normalizeName(material))) return plan.problems.push(`«${name}» usa «${material}», que no está en el catálogo ni en el archivo.`);
      const note = isObject(line) ? text(line.nota, SHORT_TEXT_MAX) : null;
      recipe.push({ materialName: material, measure, qty, note });
    }
    const sizes = Array.isArray(entry.tamanos) ? entry.tamanos : [];
    if (sizes.length > 10) return plan.problems.push(`«${name}» trae ${sizes.length} tamaños; un ramo tiene 10 como máximo.`);
    const variants: PlannedBouquet['variants'] = [];
    for (const size of sizes) {
      const label = isObject(size) ? text(size.nombre, SHORT_TEXT_MAX) : null;
      const multiplier = isObject(size) && typeof size.multiplicador === 'string' && DECIMAL4.test(size.multiplicador) && /[1-9]/.test(size.multiplicador) ? size.multiplicador : null;
      if (!label || !multiplier) return plan.problems.push(`«${name}»: un tamaño no se pudo leer.`);
      const id = slug(label);
      if (variants.some((variant) => variant.id === id)) return plan.problems.push(`«${name}»: dos tamaños se llaman casi igual («${label}»); cámbiale el nombre a uno.`);
      variants.push({ id, label, multiplier });
    }
    let photo: PlannedBouquet['photo'] = null;
    if (typeof entry.fotoWebpBase64 === 'string' && entry.fotoWebpBase64 !== '') {
      const type = photoType(entry.fotoWebpBase64);
      if (!BASE64.test(entry.fotoWebpBase64)) plan.problems.push(`«${name}»: la foto está dañada; el ramo se carga sin foto.`);
      else if (!type) plan.problems.push(`«${name}»: la foto no es JPEG, WebP ni PNG; el ramo se carga sin foto.`);
      else if (base64Size(entry.fotoWebpBase64) > PHOTO_MAX_BYTES) plan.problems.push(`«${name}»: la foto pasa de 400 KB; el ramo se carga sin foto.`);
      else photo = { type, base64: entry.fotoWebpBase64 };
    }
    const description = text(entry.descripcion, NOTE_MAX) ?? '';
    const problem = validateRecord('model', {
      createdBy: 'carga', createdAt: '2026-01-01T00:00:00Z', name, ...(description ? { description } : {}),
      recipe: JSON.stringify(recipe.map((line) => ({ materialId: 'plan', measure: line.measure, qty: line.qty, alternatives: [], note: line.note }))),
      variants: JSON.stringify(variants), active: true,
    });
    if (problem) return plan.problems.push(`«${name}»: no cumple las reglas del catálogo (${problem}).`);
    seenBouquets.add(key);
    plan.bouquets.push({ name, description, recipe, variants, photo });
    return undefined;
  });
  return plan;
}
