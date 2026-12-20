import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { HomeFeed117, HomeRow117, Save117 } from '../ui/quoteHome117';
import type { BudgetData117 } from '../ui/budgetPanel117';
import type { Sale117 } from '../../../shared/src/domain/budget117';
import type { Material, MaterialColor } from '../../../shared/src/domain/catalog';
import type { MaterialPresentation } from '../../../shared/src/domain/material-presentations';
import type { Supply117 } from '../../../shared/src/domain/bouquet-size117';
import type { Catalog117 } from './openEditor117';
import { fromModel117 } from '../../../shared/src/domain/bouquet-size117';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { localDate } from '../../../shared/src/domain/quote';
import { readCatalog } from '../catalog/repository';

export type Workshop117 = {
  workshop: string;
  session: string;
  key: string;
  dateLabel: string;
  save: Save117;
  season: boolean;
  feed: HomeFeed117;
  sales: readonly Sale117[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isAmount117(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0;
}

function isSave117(value: unknown): value is Save117 {
  return (
    value === 'unsaved' ||
    value === 'offline' ||
    value === 'backup' ||
    value === 'local' ||
    value === 'synced'
  );
}

function trimmedNonEmpty(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function nullableNumber(value: unknown): number | null | undefined {
  if (value === null) return null;
  if (isFiniteNumber(value)) return value;
  return undefined;
}


function cloneRows117(value: unknown): HomeRow117[] | null {
  if (!Array.isArray(value)) return null;
  const rows: HomeRow117[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) return null;
    const { id, title, detail } = raw;
    if (typeof id !== 'string' || typeof title !== 'string' || typeof detail !== 'string') return null;
    const row: HomeRow117 = { id, title, detail };
    if (raw.badge !== undefined) {
      if (typeof raw.badge !== 'string') return null;
      row.badge = raw.badge;
    }
    if (raw.balance !== undefined) {
      if (typeof raw.balance !== 'string') return null;
      row.balance = raw.balance;
    }
    if (raw.delivery !== undefined) {
      if (typeof raw.delivery !== 'boolean') return null;
      row.delivery = raw.delivery;
    }
    rows.push(row);
  }
  return rows;
}

function cloneFeed117(value: unknown): HomeFeed117 | null {
  if (!isRecord(value)) return null;
  const today = cloneRows117(value.today);
  const drafts = cloneRows117(value.drafts);
  const waiting = cloneRows117(value.waiting);
  const review = cloneRows117(value.review);
  if (today === null || drafts === null || waiting === null || review === null) return null;
  const pending = value.pending;
  if (!isFiniteNumber(pending) || pending < 0) return null;
  return { today, drafts, waiting, review, pending };
}

function cloneSales117(value: unknown, workshop: string): Sale117[] | null {
  if (!Array.isArray(value)) return null;
  const sales: Sale117[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) return null;
    const saleWorkshop = raw.workshop;
    if (typeof saleWorkshop !== 'string') return null;
    if (saleWorkshop !== workshop) continue;

    const acceptedAtMs = raw.acceptedAtMs;
    const cancelled = raw.cancelled;
    const gift = raw.gift;
    if (!isFiniteNumber(acceptedAtMs) || typeof cancelled !== 'boolean' || typeof gift !== 'boolean') return null;

    const optionsRaw = raw.options;
    if (!Array.isArray(optionsRaw)) return null;
    const options: Sale117['options'][number][] = [];
    for (const rawOption of optionsRaw) {
      if (!isRecord(rawOption)) return null;
      const accepted = rawOption.accepted;
      const modelId = rawOption.modelId;
      const sizeId = rawOption.sizeId;
      const priceCents = rawOption.priceCents;
      if (
        typeof accepted !== 'boolean' ||
        typeof modelId !== 'string' ||
        (sizeId !== null && typeof sizeId !== 'string') ||
        !isAmount117(priceCents)
      ) {
        return null;
      }
      options.push({ accepted, modelId, sizeId, priceCents });
    }
    sales.push({ workshop: saleWorkshop, acceptedAtMs, cancelled, gift, options });
  }
  return sales;
}

function cloneColor117(value: unknown): MaterialColor | null {
  if (!isRecord(value)) return null;
  const { id, label, hex, active } = value;
  if (typeof id !== 'string' || typeof label !== 'string' || typeof hex !== 'string' || typeof active !== 'boolean') {
    return null;
  }
  return { id, label, hex, active };
}

function clonePresentation117(value: unknown): MaterialPresentation | null {
  if (!isRecord(value)) return null;
  const { id, label, unitsPerPackage, packagePriceCents, active } = value;
  if (
    typeof id !== 'string' ||
    typeof label !== 'string' ||
    !isFiniteNumber(unitsPerPackage) ||
    typeof active !== 'boolean'
  ) {
    return null;
  }
  if (packagePriceCents !== null && !isFiniteNumber(packagePriceCents)) return null;
  const out: MaterialPresentation = { id, label, unitsPerPackage, packagePriceCents, active };
  if (value.base !== undefined) {
    if (value.base !== true) return null;
    out.base = true;
  }
  if (value.recipeUnit !== undefined) {
    if (typeof value.recipeUnit !== 'string') return null;
    out.recipeUnit = value.recipeUnit;
  }
  if (value.size !== undefined) {
    if (typeof value.size !== 'string') return null;
    out.size = value.size;
  }
  if (value.colorId !== undefined) {
    if (typeof value.colorId !== 'string') return null;
    out.colorId = value.colorId;
  }
  if (value.seasonPriceCents !== undefined) {
    const seasonPrice = nullableNumber(value.seasonPriceCents);
    if (seasonPrice === undefined) return null;
    out.seasonPriceCents = seasonPrice;
  }
  return out;
}

function cloneMaterial117(value: unknown): Material | null {
  if (!isRecord(value)) return null;
  const { id, name, kind, recipeUnit, packagePriceCents, unitsPerPackage, applyFactor, active } = value;
  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    typeof kind !== 'string' ||
    typeof recipeUnit !== 'string' ||
    !isFiniteNumber(packagePriceCents) ||
    !isFiniteNumber(unitsPerPackage) ||
    typeof applyFactor !== 'boolean' ||
    typeof active !== 'boolean'
  ) {
    return null;
  }
  const synonymsRaw = value.synonyms;
  if (!Array.isArray(synonymsRaw)) return null;
  const synonyms: string[] = [];
  for (const synonym of synonymsRaw) {
    if (typeof synonym !== 'string') return null;
    synonyms.push(synonym);
  }
  const out: Material & { seasonActive117?: boolean } = {
    id,
    name,
    kind,
    synonyms,
    recipeUnit,
    packagePriceCents,
    unitsPerPackage,
    applyFactor,
    active,
  };
  if (value.icon !== undefined) {
    if (value.icon !== null && typeof value.icon !== 'string') return null;
    out.icon = value.icon;
  }
  if (value.color !== undefined) {
    if (value.color !== null && typeof value.color !== 'string') return null;
    out.color = value.color;
  }
  if (typeof value.family === 'string') out.family = value.family;
  if (typeof value.seasonUntil117 === 'string') {
    out.seasonUntil117 = value.seasonUntil117;
    const until = value.seasonUntil117; Object.defineProperty(out,'seasonActive117',{enumerable:true,get:()=>until>=localDate(new Date())});
  }
  if (value.seasonPriceCents !== undefined) {
    const seasonPrice = nullableNumber(value.seasonPriceCents);
    if (seasonPrice === undefined) return null;
    out.seasonPriceCents = seasonPrice;
  }
  if (value.presentations !== undefined) {
    if (!Array.isArray(value.presentations)) return null;
    const presentations: MaterialPresentation[] = [];
    for (const raw of value.presentations) {
      const presentation = clonePresentation117(raw);
      if (presentation === null) return null;
      presentations.push(presentation);
    }
    out.presentations = presentations;
  }
  if (value.colors !== undefined) {
    if (!Array.isArray(value.colors)) return null;
    const colors: MaterialColor[] = [];
    for (const raw of value.colors) {
      const color = cloneColor117(raw);
      if (color === null) return null;
      colors.push(color);
    }
    out.colors = colors;
  }
  return out;
}

function cloneSupply117(value: unknown): Supply117 | null {
  return cloneMaterial117(value);
}

function validRecords117(records: readonly LocalRecord[]): LocalRecord[] | null {
  if (!Array.isArray(records)) return null;
  const rows: readonly LocalRecord[] = records;
  const seen: Record<'setting' | 'material' | 'model', Set<string>> = {
    setting: new Set<string>(),
    material: new Set<string>(),
    model: new Set<string>(),
  };
  const out: LocalRecord[] = [];
  let settings = 0;

  for (const raw of rows) {
    if (typeof raw !== 'object' || raw === null) return null;
    const entity = raw.entity;
    if (entity !== 'setting' && entity !== 'material' && entity !== 'model') continue;
    if (raw.deleted === true) continue;
    if (raw.deleted !== false) return null;

    const id = raw.id;
    if (typeof id !== 'string' || id.length === 0 || id.trim() !== id) return null;
    if (entity === 'setting' && id !== 'global') return null;
    if (seen[entity].has(id)) return null;
    if (validateRecord(entity, raw.fields) !== null) return null;

    seen[entity].add(id);
    if (entity === 'setting') settings += 1;
    out.push(raw);
  }

  if (settings !== 1) return null;
  return out;
}

export function workshopCatalog117(records: readonly LocalRecord[], host: Workshop117): Catalog117 | null {
  try {
    const valid = validRecords117(records);
    if (valid === null) return null;

    const rawHost: unknown = host;
    if (!isRecord(rawHost)) return null;

    const workshopRaw = rawHost.workshop;
    const sessionRaw = rawHost.session;
    const keyRaw = rawHost.key;
    const dateLabel = trimmedNonEmpty(rawHost.dateLabel);
    if (typeof workshopRaw !== 'string' || workshopRaw.length === 0 || workshopRaw.trim() !== workshopRaw) return null;
    if (typeof sessionRaw !== 'string' || sessionRaw.length === 0 || sessionRaw.trim() !== sessionRaw) return null;
    if (typeof keyRaw !== 'string' || keyRaw.length === 0 || keyRaw.trim() !== keyRaw) return null;
    const workshop = workshopRaw;
    const session = sessionRaw;
    const key = keyRaw;
    if (dateLabel === null) return null;

    const saveRaw = rawHost.save;
    if (!isSave117(saveRaw)) return null;
    const save: Save117 = saveRaw;

    const season = rawHost.season;
    if (typeof season !== 'boolean') return null;

    const feed = cloneFeed117(rawHost.feed);
    if (feed === null) return null;

    const sales = cloneSales117(rawHost.sales, workshop);
    if (sales === null) return null;

    const base = readCatalog(valid);
    if (!isRecord(base) || base.settingsEditable !== true) return null;
    if (!Array.isArray(base.materials) || !Array.isArray(base.models) || !Array.isArray(base.factors)) return null;

    const supplies = new Map<string, Supply117>();
    for (const rawMaterial of base.materials) {
      const supply = cloneSupply117(rawMaterial);
      if (supply === null) return null;
      if (!supply.active) continue;
      if (supplies.has(supply.id)) return null;
      supplies.set(supply.id, supply);
    }

    type BouquetItem = BudgetData117['bouquets'][number];
    const bouquets: BouquetItem[] = [];
    for (const model of base.models) {
      const rawModel: unknown = model;
      if (!isRecord(rawModel)) return null;
      const active = rawModel.active;
      if (active !== undefined) {
        if (typeof active !== 'boolean') return null;
        if (!active) continue;
      }
      bouquets.push(fromModel117(model));
    }

    const baseFactors = base.factors.filter((factor) => factor.isBase);
    if (baseFactors.length !== 1 || base.factors.some((factor) => factor.isBase && factor.isPromo)) return null;
    const factors = [...baseFactors, ...base.factors.filter((factor) => !factor.isBase && !factor.isPromo), ...base.factors.filter((factor) => factor.isPromo)];
    const data: BudgetData117 = {
      workshop,
      sessionKey: session,
      dateLabel,
      save,
      feed,
      bouquets,
      factors,
      season,
      supplies,
      sales,
    };
    // Host must replace catalog object on data or identity change.
    return Object.freeze({ data: Object.freeze(data), key });
  } catch {
    return null;
  }
}
