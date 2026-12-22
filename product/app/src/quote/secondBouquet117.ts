import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import type { Binding117, Catalog117 } from './openEditor117';
import { part117, sameCatalog117 } from './openEditor117';
import { pricedSize117 } from '../../../shared/src/domain/bouquet-size117';
import { safeHomePhoto117 } from '../ui/quoteHome117';
import { compare117 } from './updateEditor117';
import { changePair117 } from '../../../shared/src/domain/quote-options117';
import { resolveSeasonToday117, seasonCatalog117 } from './season117';

export type BouquetChoice117 = {scope:Scope117;catalogKey:string;modelId:string|null;sizeId:string|null;name:string;priceCents:number|null;photo:string|undefined};

const KEYS117 = ['scope','catalogKey','modelId','sizeId','name','priceCents','photo'] as const;
function isRecord117(v: unknown): v is Record<string, unknown> { return typeof v === 'object' && v !== null && !Array.isArray(v); }
function complete117(lines: readonly unknown[]): boolean { for (const line of lines) { if (!isRecord117(line) || (line as {presentationMissing?: unknown}).presentationMissing) return false; } return true; }
function shape117(v: unknown): boolean {
  if (!isRecord117(v) || Object.keys(v).length !== KEYS117.length) return false;
  for (const k of KEYS117) if (!Object.prototype.hasOwnProperty.call(v, k)) return false;
  if (!isRecord117(v.scope)) return false;
  if (typeof v.catalogKey !== 'string' || typeof v.name !== 'string') return false;
  if (v.modelId !== null && typeof v.modelId !== 'string') return false;
  if (v.sizeId !== null && typeof v.sizeId !== 'string') return false;
  if (v.priceCents !== null && (typeof v.priceCents !== 'number' || !Number.isFinite(v.priceCents))) return false;
  if (v.photo !== undefined && typeof v.photo !== 'string') return false;
  return true;
}
function sameChoice117(a: BouquetChoice117, b: BouquetChoice117): boolean { return a.scope === b.scope && a.catalogKey === b.catalogKey && a.modelId === b.modelId && a.sizeId === b.sizeId && a.name === b.name && a.priceCents === b.priceCents && a.photo === b.photo; }
function signValue117(v: unknown): string {
  if (v === undefined) return 'u';
  if (v === null) return 'null';
  if (typeof v === 'string') return 's:' + v.length + ':' + v;
  if (typeof v === 'number') return 'd:' + String(v);
  if (typeof v === 'boolean') return v ? 't' : 'f';
  if (Array.isArray(v)) return '[' + v.map(signValue117).join(',') + ']';
  if (isRecord117(v)) {
    const keys = Object.keys(v).filter((k) => k !== 'photo' && k !== 'photos').sort();
    return '{' + keys.map((k) => signValue117(k) + ':' + signValue117(v[k])).join(',') + '}';
  }
  return 'x';
}
function sealSignature117(lines: readonly unknown[], sizes: readonly unknown[], factors: unknown, season: unknown): string {
  return signValue117(lines) + '|' + signValue117(sizes) + '|' + (factors === undefined ? '' : signValue117(factors)) + '|' + (season === undefined ? '' : signValue117(season));
}
function sameFactors117(a: unknown, b: unknown): boolean {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if (!isRecord117(x) || !isRecord117(y)) return false;
    if (x.id !== y.id || x.label !== y.label || x.multiplier !== y.multiplier || x.isBase !== y.isBase || x.isPromo !== y.isPromo) return false;
  }
  return true;
}
const seals117 = new WeakMap<BouquetChoice117, { catalog: Catalog117; signature: string }>();


export function secondChoices117(state: Binding117, ctx: Catalog117, expected: Scope117): readonly BouquetChoice117[] | null {
  try {
    if (!sameCatalog117(state, ctx, expected) || state.pair.parts.length !== 1 || state.pair.parts[0]?.id !== expected.option) return null;
    const pricingCtx = typeof state.useSeasonPrices === 'boolean'
      ? seasonCatalog117(ctx, state.useSeasonPrices, resolveSeasonToday117())
      : ctx;
    const data = pricingCtx.data;
    if (!data || !Array.isArray(data.bouquets) || typeof ctx.key !== 'string') return null;
    if (!sameFactors117(state.pair.factors, data.factors)) return null;
    const scope = state.pair.scope;
    if (scope !== expected) return null;
    const choices: BouquetChoice117[] = [];
    const seenModels = new Set<string>();
    const counts = new Map<string, number>();
    for (const bouquet of data.bouquets) {
      if (isRecord117(bouquet) && typeof bouquet.id === 'string') counts.set(bouquet.id, (counts.get(bouquet.id) ?? 0) + 1);
    }
    for (const bouquet of data.bouquets) {
      try {
        if (!bouquet || bouquet.active !== true || typeof bouquet.id !== 'string' || typeof bouquet.name !== 'string') continue;
        const modelId = bouquet.id.trim();
        const modelName = bouquet.name.trim();
        if (modelId.length === 0 || modelId !== bouquet.id || modelName.length === 0 || (counts.get(bouquet.id) ?? 0) !== 1) continue;
        const sizes = bouquet.sizes;
        if (!Array.isArray(sizes) || sizes.length === 0) continue;
        const seenSizes = new Set<string | null>();
        let ok = true, firstSet = false, firstSizeId: string | null = null, firstPrice = 0, firstLines: readonly unknown[] = [];
        for (const size of sizes) {
          if (!isRecord117(size) || (size.id !== null && (typeof size.id !== 'string' || size.id.length === 0 || size.id !== size.id.trim()))) { ok = false; break; }
          const sid = size.id;
          if (seenSizes.has(sid)) { ok = false; break; }
          seenSizes.add(sid);
          if (part117(pricingCtx, scope, { kind: 'bouquet', id: modelId, sizeId: sid }) === null) { ok = false; break; }
          const quoted = pricedSize117(bouquet, sid, data.supplies, data.factors, data.season);
          if (!quoted || !Array.isArray(quoted.lines) || !complete117(quoted.lines) || !Number.isSafeInteger(quoted.priceCents) || quoted.priceCents <= 0) { ok = false; break; }
          if (!firstSet) { firstSet = true; firstSizeId = sid; firstPrice = quoted.priceCents; firstLines = quoted.lines; }
        }
        if (!ok || !firstSet || seenModels.has(modelId)) continue;
        const rawPhoto = data.photos && typeof data.photos.get === 'function' ? data.photos.get(bouquet.id) : undefined;
        const photo = safeHomePhoto117(rawPhoto) ?? undefined;
        if (photo !== undefined && typeof photo !== 'string') continue;
        seenModels.add(modelId);
        const choice: BouquetChoice117 = { scope, catalogKey: ctx.key, modelId, sizeId: firstSizeId, name: modelName, priceCents: firstPrice, photo };
        choices.push(Object.freeze(choice));
        seals117.set(choice, { catalog: ctx, signature: sealSignature117(firstLines, sizes, data.factors, data.season) });
      } catch { continue; }
    }
    const startChoice: BouquetChoice117 = { scope, catalogKey: ctx.key, modelId: null, sizeId: null, name: 'Otra desde cero', priceCents: null, photo: undefined };
    choices.push(Object.freeze(startChoice));
    seals117.set(startChoice, { catalog: ctx, signature: sealSignature117([], [], data.factors, data.season) });
    return choices;
  } catch { return null; }
}

export function addSecond117(state: Binding117, ctx: Catalog117, choice: BouquetChoice117, newId: string): Binding117 | null {
  try {
    if (!shape117(choice) || typeof newId !== 'string' || newId.length === 0 || newId !== newId.trim()) return null;
    const fresh = secondChoices117(state, ctx, choice.scope);
    if (!fresh) return null;
    const oldSeal = seals117.get(choice);
    if (!oldSeal) return null;
    const matches = fresh.filter((c) => sameChoice117(c, choice));
    if (matches.length !== 1) return null;
    const selected = matches[0];
    if (!selected) return null;
    const freshSeal = seals117.get(selected);
    if (!freshSeal || oldSeal.catalog !== freshSeal.catalog || oldSeal.signature !== freshSeal.signature) return null;
    const next = compare117(state, ctx, selected.scope, newId, selected.modelId === null ? { kind: 'start' } : { kind: 'bouquet', id: selected.modelId, sizeId: selected.sizeId });
    if (!next || next.pair.parts.length !== 2) return null;
    const changed = changePair117(next.pair, next.pair.scope, { kind: 'choose', id: newId });
    if (!changed) return null;
    return { ...next, pair: changed };
  } catch { return null; }
}
