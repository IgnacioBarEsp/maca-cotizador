import {
  readCatalog,
  type CatalogDeps,
  type MaterialRecord,
} from '../catalog/repository';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { readOrders, type OrderRecord } from './repository';
import {
  encodeStock541,
  formatStockKey541,
  readStock541,
  type Stock541,
} from '../../../shared/src/domain/shelf117';
import type {
  Extra545,
  Ingredient545,
} from '../../../shared/src/domain/additions117';
import { readBooking117 } from '../../../shared/src/domain/booking-fields117';
import {
  readStockAliases117,
  type StockAliases117,
} from '../../../shared/src/domain/stock-aliases117';
import { changeStock541 } from './purchases117';
import type { Change541, Source541 } from './purchaseTypes117';

type Records541 = Awaited<ReturnType<CatalogDeps['store']['listRecords']>>;
type CheckCurrent541 = NonNullable<Parameters<CatalogDeps['engine']['update']>[3]>;

const UNAVAILABLE = 'La operación ya no está disponible.';
const INVALID_SETTING = 'El ajuste de existencias no es válido.';
const STALE = 'La información cambió. Vuelve a cargar antes de guardar.';
const MISSING_SETTING = 'El ajuste global ya no existe.';

declare const process: { env: Record<string, string | undefined> };

const source541Bindings = new WeakMap<Source541, { store: CatalogDeps['store']; author: string; settingRevision: number | null; aliasesRaw: string | null }>();

function bindSource541(source: Source541, deps: CatalogDeps, author: string, settingRevision: number | null, aliasesRaw: string | null): Source541 {
  source541Bindings.set(source, {
    store: deps.store,
    author,
    settingRevision,
    aliasesRaw,
  });
  return source;
}

function assertBound541(source: Source541, deps: CatalogDeps, author: string): { store: CatalogDeps['store']; author: string; settingRevision: number | null; aliasesRaw: string | null } {
  const binding = source541Bindings.get(source);
  if (
    binding === undefined ||
    binding.store !== deps.store ||
    binding.author !== author ||
    author.trim() === ''
  ) {
    throw new Error(UNAVAILABLE);
  }
  return binding;
}

function ensureLive(deps: CatalogDeps, current: () => boolean, author: string): void {
  if (!current() || deps.author !== author || author.trim() === '') throw new Error(UNAVAILABLE);
}

function storedShelfRaw(fields: Readonly<Record<string, unknown>>): string | null {
  const value = fields['shelf117'];
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new Error(INVALID_SETTING);
  return value;
}

function stockFromRaw(raw: string | null): Stock541 {
  const stock = readStock541(raw);
  if (stock === null) throw new Error(INVALID_SETTING);
  return stock;
}

function storedAliasesRaw(fields: Readonly<Record<string, unknown>>): string | null {
  const value = fields['stockAliases117'];
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new Error(INVALID_SETTING);
  return value;
}

function aliasesFromRaw(raw: string | null): StockAliases117 {
  const aliases = readStockAliases117(raw);
  if (aliases === null) throw new Error(INVALID_SETTING);
  return aliases;
}

function settingAliasesRaw541(records: Records541): string | null {
  const setting = records.find(
    (record) => record.entity === 'setting' && record.id === SETTING_ID && !record.deleted,
  );
  return setting === undefined ? null : storedAliasesRaw(setting.fields);
}

function withAliases541(source: Source541, aliases: StockAliases117): Source541 {
  return {
    ...source,
    stockAliases117: aliases,
  };
}

function settingRevision541(records: Records541): number | null {
  const setting = records.find(
    (record) => record.entity === 'setting' && record.id === SETTING_ID && !record.deleted,
  );
  return setting === undefined ? null : setting.revision;
}

function buildSource541(records: Records541): Source541 {
  const setting = records.find(
    (record) => record.entity === 'setting' && record.id === SETTING_ID && !record.deleted,
  );
  const raw = setting === undefined ? null : storedShelfRaw(setting.fields);
  const stock = stockFromRaw(raw);
  // Aditivo y opcional: un taller sin `stockAliases117` sigue cargando legado.
  const aliases = aliasesFromRaw(
    setting === undefined ? null : storedAliasesRaw(setting.fields),
  );
  return withAliases541(
    {
      orders: readOrders(records).orders,
      items: readCatalog(records).materials,
      stock,
      raw,
    },
    aliases,
  );
}

function byId(a: { id: string }, b: { id: string }): number {
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

function sortCanonical541<T>(rows: T[]): T[] {
  return rows.sort((a, b) => {
    const left = JSON.stringify(a) ?? '';
    const right = JSON.stringify(b) ?? '';
    if (left < right) return -1;
    if (left > right) return 1;
    return 0;
  });
}

type EffectivePresentation541 = {
  id: string;
  recipeUnit: string;
  unitsPerPackage: number;
  label: string | null;
  size: string | null;
  colorId: string | null;
  color: string | null;
  packagePriceCents: number | null;
  active: boolean;
};

type EffectiveColor541 = {
  id: string;
  label: string;
};

function record541(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function optionalTrimmedString541(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function optionalNonNegativeCents541(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;
}

function firstTrimmedString541(
  record: Record<string, unknown> | null,
  keys: readonly string[],
): string | null {
  if (record === null) return null;
  for (const key of keys) {
    const value = optionalTrimmedString541(record[key]);
    if (value !== null) return value;
  }
  return null;
}

function colorEntryLabel541(value: unknown): string | null {
  return firstTrimmedString541(record541(value), [
    'label',
    'name',
    'colorLabel',
    'presentationColorLabel',
    'nombre',
  ]);
}

function colorLabelFromMaterial541(item: MaterialRecord, colorId: string | null): string | null {
  if (colorId === null) return null;
  const record = record541(item);
  const colors = record !== null && Array.isArray(record['colors']) ? record['colors'] : [];
  let archived: string | null = null;
  for (const color of colors) {
    const entry = record541(color);
    if (entry === null || entry['id'] !== colorId) continue;
    const label = colorEntryLabel541(entry);
    if (label === null) continue;
    if (entry['active'] === true) return label;
    if (archived === null) archived = label;
  }
  return archived;
}

function effectiveColorLabels541(item: MaterialRecord): EffectiveColor541[] {
  const record = record541(item);
  const colors = record !== null && Array.isArray(record['colors']) ? record['colors'] : [];
  const itemActive = item.active === true;
  const best = new Map<string, { rank: number; label: string }>();
  for (const color of colors) {
    const entry = record541(color);
    if (entry === null || typeof entry['id'] !== 'string') continue;
    const label = colorEntryLabel541(entry);
    if (label === null) continue;
    const rank = (itemActive ? 2 : 0) + (entry['active'] === true ? 1 : 0);
    const previous = best.get(entry['id']);
    if (previous === undefined || rank > previous.rank) {
      best.set(entry['id'], { rank, label });
    }
  }
  return sortCanonical541(
    Array.from(best, ([id, entry]) => ({ id, label: entry.label })),
  );
}

function effectivePresentation541(
  item: MaterialRecord,
  presentation: NonNullable<MaterialRecord['presentations']>[number],
): EffectivePresentation541 | null {
  const presentationId = typeof presentation.id === 'string' ? presentation.id : '';
  const recipeUnit =
    typeof presentation.recipeUnit === 'string' && presentation.recipeUnit.length > 0
      ? presentation.recipeUnit
      : item.recipeUnit;
  if (formatStockKey541(item.id, recipeUnit, presentationId) === null) return null;
  const rawPack = presentation.unitsPerPackage;
  const pack =
    typeof rawPack === 'number' && Number.isFinite(rawPack) && rawPack > 0
      ? rawPack
      : 1;
  const label =
    typeof presentation.label === 'string' && presentation.label.length > 0
      ? presentation.label
      : null;
  const record = record541(presentation);
  const size = firstTrimmedString541(record, ['size', 'presentationSize']);
  const colorId = firstTrimmedString541(record, ['colorId']);
  const directColor = firstTrimmedString541(record, [
    'colorLabel',
    'presentationColorLabel',
    'colorName',
    'presentationColor',
  ]);
  const color = directColor ?? colorLabelFromMaterial541(item, colorId);
  const packagePriceCents = optionalNonNegativeCents541(record?.['packagePriceCents']);
  return {
    id: presentationId,
    recipeUnit,
    unitsPerPackage: pack,
    label,
    size,
    colorId,
    color,
    packagePriceCents,
    active: presentation.active === true,
  };
}

function effectiveLinePresentation541(line: unknown) {
  const record = record541(line);
  return {
    presentationSize: firstTrimmedString541(record, ['presentationSize', 'size']),
    presentationColor: firstTrimmedString541(record, [
      'colorLabel',
      'presentationColorLabel',
      'colorName',
      'presentationColor',
    ]),
    presentationColorId: firstTrimmedString541(record, ['colorId', 'presentationColorId']),
  };
}

function effectiveOrderLine541(line: Extract<OrderRecord['lines'][number], { type: 'material' }>) {
  const presentationId =
    typeof line.presentationId === 'string' && line.presentationId.length > 0
      ? line.presentationId
      : null;
  const presentationLabel =
    typeof line.presentationLabel === 'string' && line.presentationLabel.length > 0
      ? line.presentationLabel
      : null;
  return {
    materialId: line.materialId,
    name: line.name,
    recipeUnit: line.recipeUnit,
    qty: line.qty,
    measure: line.measure,
    unitsPerPackage: line.unitsPerPackage,
    presentationId,
    presentationLabel,
    ...effectiveLinePresentation541(line),
    packagePriceCents: optionalNonNegativeCents541(record541(line)?.['packagePriceCents']),
  };
}

function effectiveIngredient541(line: Ingredient545) {
  const presentationId =
    typeof line.presentationId === 'string' && line.presentationId.length > 0
      ? line.presentationId
      : null;
  const presentationLabel =
    typeof line.presentationLabel === 'string' && line.presentationLabel.length > 0
      ? line.presentationLabel
      : null;
  return {
    materialId: line.materialId,
    name: line.name,
    recipeUnit: line.recipeUnit,
    qty: line.qty,
    measure: line.measure,
    unitsPerPackage: line.unitsPerPackage,
    presentationId,
    presentationLabel,
    ...effectiveLinePresentation541(line),
  };
}

function effectiveExtra541(extra: Extra545) {
  if (extra.kind === 'same') {
    return { kind: 'same' as const };
  }
  if (extra.kind === 'detail') {
    return {
      kind: 'detail' as const,
      materialId: extra.materialId,
      name: extra.name,
      unit: extra.unit,
      qty: extra.qty,
    };
  }
  return {
    kind: 'model' as const,
    lines: extra.lines.map(effectiveIngredient541),
  };
}

function orderFingerprint(orders: readonly OrderRecord[]): string {
  const rows = orders.map((order) => {
    const extras = readBooking117(order.fields?.booking117)?.extras ?? [];
    return {
      id: order.id,
      practice: order.practice === true,
      deliveryDate: order.deliveryDate,
      state: order.state,
      stateHistory: order.stateHistory.map((change) => ({
        from: change.from,
        to: change.to,
        at: change.at,
      })),
      lines: order.lines
        .filter((line): line is Extract<OrderRecord['lines'][number], { type: 'material' }> =>
          line.type === 'material',
        )
        .map(effectiveOrderLine541),
      extras: sortCanonical541(extras.map(effectiveExtra541)),
    };
  });
  rows.sort(byId);
  return JSON.stringify(rows);
}

function itemFingerprint(items: readonly MaterialRecord[]): string {
  const rows = items.map((item) => {
    const baseValid = formatStockKey541(item.id, item.recipeUnit) !== null;
    const presentations = Array.isArray(item.presentations) ? item.presentations : [];
    const effectivePresentations = baseValid
      ? presentations
          .filter((presentation) => presentation && typeof presentation === 'object')
          .map((presentation) => effectivePresentation541(item, presentation))
          .filter(
            (presentation): presentation is EffectivePresentation541 =>
              presentation !== null,
          )
      : [];
    return {
      id: item.id,
      name: typeof item.name === 'string' && item.name.length > 0 ? item.name : item.id,
      recipeUnit: item.recipeUnit,
      unitsPerPackage: item.unitsPerPackage > 0 ? item.unitsPerPackage : 1,
      packagePriceCents: optionalNonNegativeCents541(record541(item)?.['packagePriceCents']),
      active: item.active === true,
      colors: effectiveColorLabels541(item),
      presentations: sortCanonical541(effectivePresentations),
    };
  });
  rows.sort(byId);
  return JSON.stringify(rows);
}

function sameFresh(
  base: Source541,
  orders: readonly OrderRecord[],
  items: readonly MaterialRecord[],
): boolean {
  return (
    orderFingerprint(base.orders) === orderFingerprint(orders) &&
    itemFingerprint(base.items) === itemFingerprint(items)
  );
}

export async function loadPurchases117(
  deps: CatalogDeps,
  current: () => boolean,
): Promise<Source541> {
  const author = deps.author;
  ensureLive(deps, current, author);
  const records = await deps.store.listRecords();
  ensureLive(deps, current, author);
  const source = bindSource541(
    buildSource541(records),
    deps,
    author,
    settingRevision541(records),
    settingAliasesRaw541(records),
  );
  ensureLive(deps, current, author);
  return source;
}

export async function savePurchases117(
  deps: CatalogDeps,
  current: () => boolean,
  base: Source541,
  change: Change541,
): Promise<Source541> {
  const author = deps.author;
  const baseBinding = assertBound541(base, deps, author);
  ensureLive(deps, current, author);

  const records = await deps.store.listRecords();
  ensureLive(deps, current, author);

  const setting = records.find(
    (record) => record.entity === 'setting' && record.id === SETTING_ID && !record.deleted,
  );
  if (setting === undefined) throw new Error(MISSING_SETTING);
  if (setting.revision !== baseBinding.settingRevision) throw new Error(STALE);

  const freshRaw = storedShelfRaw(setting.fields);
  if (freshRaw !== base.raw) throw new Error(STALE);

  const freshAliasesRaw = storedAliasesRaw(setting.fields);
  if (freshAliasesRaw !== baseBinding.aliasesRaw) throw new Error(STALE);
  const freshAliases = aliasesFromRaw(freshAliasesRaw);

  const freshOrders = readOrders(records).orders;
  const freshItems = readCatalog(records).materials;
  if (!sameFresh(base, freshOrders, freshItems)) throw new Error(STALE);

  const freshStock = stockFromRaw(freshRaw);
  const at = Date.parse(deps.now());
  if (!Number.isInteger(at)) throw new Error('La fecha de guardado no es válida.');

  const nextStock = changeStock541(
    withAliases541(
      {
        orders: freshOrders,
        items: freshItems,
        stock: freshStock,
        raw: freshRaw,
      },
      freshAliases,
    ),
    change,
    at,
    process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true',
  );
  const encoded = encodeStock541(nextStock);

  const checkCurrent: CheckCurrent541 = (existing) => {
    ensureLive(deps, current, author);
    if (existing.deleted) throw new Error(MISSING_SETTING);
    if (existing.revision !== baseBinding.settingRevision) throw new Error(STALE);
    if (storedShelfRaw(existing.fields) !== base.raw) throw new Error(STALE);
    if (storedAliasesRaw(existing.fields) !== baseBinding.aliasesRaw) throw new Error(STALE);
  };

  const beforeCommit = async (): Promise<void> => {
    ensureLive(deps, current, author);
    const latest = await deps.store.listRecords();
    ensureLive(deps, current, author);

    const latestSetting = latest.find(
      (record) => record.entity === 'setting' && record.id === SETTING_ID && !record.deleted,
    );
    if (latestSetting === undefined) throw new Error(MISSING_SETTING);
    if (latestSetting.revision !== baseBinding.settingRevision) throw new Error(STALE);
    if (storedShelfRaw(latestSetting.fields) !== base.raw) throw new Error(STALE);
    if (storedAliasesRaw(latestSetting.fields) !== baseBinding.aliasesRaw) throw new Error(STALE);

    const latestOrders = readOrders(latest).orders;
    const latestItems = readCatalog(latest).materials;
    if (!sameFresh(base, latestOrders, latestItems)) throw new Error(STALE);

    ensureLive(deps, current, author);
  };

  ensureLive(deps, current, author);
  await deps.engine.update(
    'setting',
    SETTING_ID,
    { shelf117: encoded },
    checkCurrent,
    undefined,
    beforeCommit,
  );

  // Once the write is queued it is already saved: a later live check or reload failure must not report a false
  // error (the florist would retry and duplicate the inventory change). Return the fresh source when it is safe,
  // or the already linked next source and let the page reload.
  try {
    const reloaded = await deps.store.listRecords();
    return bindSource541(
      buildSource541(reloaded),
      deps,
      author,
      settingRevision541(reloaded),
      settingAliasesRaw541(reloaded),
    );
  } catch {
    let settingRevision = baseBinding.settingRevision;
    try {
      const currentSetting = await deps.store.getRecord('setting', SETTING_ID);
      if (currentSetting !== null) settingRevision = currentSetting.revision;
    } catch {
      // Keep the previous revision known to the binding; never bind the fallback source to the old records snapshot.
    }
    return bindSource541(
      withAliases541(
        { orders: freshOrders, items: freshItems, stock: nextStock, raw: encoded },
        freshAliases,
      ),
      deps,
      author,
      settingRevision,
      freshAliasesRaw,
    );
  }
}
