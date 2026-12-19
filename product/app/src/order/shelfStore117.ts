import {
  readCatalog,
  type CatalogDeps,
  type MaterialRecord,
} from '../catalog/repository';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { readOrders, type OrderRecord } from './repository';
import {
  encodeStock541,
  readStock541,
  type Stock541,
} from '../../../shared/src/domain/shelf117';
import { changeStock541 } from './purchases117';
import type { Change541, Source541 } from './purchaseTypes117';

type Records541 = Awaited<ReturnType<CatalogDeps['store']['listRecords']>>;
type CheckCurrent541 = NonNullable<Parameters<CatalogDeps['engine']['update']>[3]>;

const UNAVAILABLE = 'La operación ya no está disponible.';
const INVALID_SETTING = 'El ajuste de existencias no es válido.';
const STALE = 'La información cambió. Vuelve a cargar antes de guardar.';
const MISSING_SETTING = 'El ajuste global ya no existe.';

const source541Bindings = new WeakMap<Source541, { store: CatalogDeps['store']; author: string; settingRevision: number | null }>();

function bindSource541(source: Source541, deps: CatalogDeps, author: string, settingRevision: number | null): Source541 {
  source541Bindings.set(source, {
    store: deps.store,
    author,
    settingRevision,
  });
  return source;
}

function assertBound541(source: Source541, deps: CatalogDeps, author: string): { store: CatalogDeps['store']; author: string; settingRevision: number | null } {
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
  return {
    orders: readOrders(records).orders,
    items: readCatalog(records).materials,
    stock,
    raw,
  };
}

function byId(a: { id: string }, b: { id: string }): number {
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

function orderFingerprint(orders: readonly OrderRecord[]): string {
  const rows = orders.map((order) => ({
    id: order.id,
    lines: order.lines,
    stateHistory: order.stateHistory,
    state: order.state,
    deliveryDate: order.deliveryDate,
  }));
  rows.sort(byId);
  return JSON.stringify(rows);
}

function itemFingerprint(items: readonly MaterialRecord[]): string {
  const rows = items.map((item) => ({
    id: item.id,
    name: item.name,
    recipeUnit: item.recipeUnit,
    unitsPerPackage: item.unitsPerPackage,
    active: item.active,
  }));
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
  return bindSource541(buildSource541(records), deps, author, settingRevision541(records));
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

  const freshOrders = readOrders(records).orders;
  const freshItems = readCatalog(records).materials;
  if (!sameFresh(base, freshOrders, freshItems)) throw new Error(STALE);

  const freshStock = stockFromRaw(freshRaw);
  const at = Date.parse(deps.now());
  if (!Number.isInteger(at)) throw new Error('La fecha de guardado no es válida.');

  const nextStock = changeStock541(
    {
      orders: freshOrders,
      items: freshItems,
      stock: freshStock,
      raw: freshRaw,
    },
    change,
    at,
  );
  const encoded = encodeStock541(nextStock);

  const checkCurrent: CheckCurrent541 = (existing) => {
    ensureLive(deps, current, author);
    if (existing.deleted) throw new Error(MISSING_SETTING);
    if (existing.revision !== baseBinding.settingRevision) throw new Error(STALE);
    if (storedShelfRaw(existing.fields) !== base.raw) throw new Error(STALE);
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
    return bindSource541(buildSource541(reloaded), deps, author, settingRevision541(reloaded));
  } catch {
    let settingRevision = baseBinding.settingRevision;
    try {
      const currentSetting = await deps.store.getRecord('setting', SETTING_ID);
      if (currentSetting !== null) settingRevision = currentSetting.revision;
    } catch {
      // Keep the previous revision known to the binding; never bind the fallback source to the old records snapshot.
    }
    return bindSource541(
      { orders: freshOrders, items: freshItems, stock: nextStock, raw: encoded },
      deps,
      author,
      settingRevision,
    );
  }
}
