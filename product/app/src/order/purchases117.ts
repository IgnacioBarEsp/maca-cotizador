import { encodeStock541, formatStockKey541, parseStockKey541 } from '../../../shared/src/domain/shelf117';
import type { Mode541, Stock541 } from '../../../shared/src/domain/shelf117';
import {
  buildStockAliasIndex117,
  type StockAliasIndex117,
} from '../../../shared/src/domain/stock-aliases117';
import { normalizeName } from '../../../shared/src/domain/catalog';
import type { MaterialRecord } from '../catalog/repository';
import type { OrderRecord } from './repository';
import { readBooking117 } from '../../../shared/src/domain/booking-fields117';
import type { Ingredient545 } from '../../../shared/src/domain/additions117';
import type {
  Change541,
  PurchaseOrder541,
  Range541,
  ShelfRow541,
  Source541,
  View541,
} from './purchaseTypes117';

type OrderState541 = OrderRecord['state'];
type MaterialLine541 = Extract<OrderRecord['lines'][number], { type: 'material' }>;

interface PresentationDescriptor541 {
  label: string | null;
  size: string | null;
  color: string | null;
  colorId: string | null;
}

interface ItemInfo541 {
  key: string;
  name: string;
  unit: string;
  pack: number;
  active: boolean;
  presentationLabel: string | null;
  presentationSize: string | null;
  presentationColor: string | null;
  presentationColorId: string | null;
  packagePriceCents: number | null;
  catalogRank: number;
}

interface ParsedOrder541 {
  order: OrderRecord;
  index: number;
  qtyByKey: Map<string, number>;
  packByKey: Map<string, number>;
  nameByKey: Map<string, string>;
  presentationByKey: Map<string, PresentationDescriptor541>;
  priceByKey: Map<string, number | null>;
}

interface SnapshotInfo541 {
  name: string;
  pack: number;
  presentationLabel: string | null;
  presentationSize: string | null;
  presentationColor: string | null;
  presentationColorId: string | null;
  packagePriceCents: number | null;
}

interface RowDisplay541 {
  key: string;
  name: string;
  unit: string;
  pack: number;
  packagePriceCents: number | null;
  presentationId: string | null;
  stableId: string;
}

const NAME_COLLATOR = new Intl.Collator('es', { sensitivity: 'base' });
const ORDER_COLLATOR = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

function comparePlain(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function splitKey541(key: string): {
  materialId: string;
  recipeUnit: string;
  presentationId: string | null;
} {
  const parsed = parseStockKey541(key);
  if (parsed === null) {
    return { materialId: key, recipeUnit: '', presentationId: null };
  }
  return parsed;
}

function isPresentationKey541(key: string): boolean {
  const parsed = parseStockKey541(key);
  return parsed !== null && parsed.presentationId !== null;
}

function rowName541(baseName: string, presentationLabel: string | null): string {
  if (presentationLabel === null || presentationLabel.length === 0) {
    return baseName;
  }
  return `${baseName} · ${presentationLabel}`;
}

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

function colorLabelFromMaterial541(item: unknown, colorId: string | null): string | null {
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

function buildColorLabelsByMaterial541(
  items: readonly MaterialRecord[],
): Map<string, Map<string, string>> {
  const best = new Map<string, Map<string, { rank: number; label: string }>>();
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || item.id.length === 0) continue;
    const record = record541(item);
    const colors = record !== null && Array.isArray(record['colors']) ? record['colors'] : [];
    const itemActive = item.active === true;
    let byColor = best.get(item.id);
    if (byColor === undefined) {
      byColor = new Map<string, { rank: number; label: string }>();
      best.set(item.id, byColor);
    }
    for (const color of colors) {
      const entry = record541(color);
      if (entry === null || typeof entry['id'] !== 'string') continue;
      const label = colorEntryLabel541(entry);
      if (label === null) continue;
      const rank = (itemActive ? 2 : 0) + (entry['active'] === true ? 1 : 0);
      const previous = byColor.get(entry['id']);
      if (previous === undefined || rank > previous.rank) {
        byColor.set(entry['id'], { rank, label });
      }
    }
  }

  const result = new Map<string, Map<string, string>>();
  for (const [materialId, byColor] of best) {
    const labels = new Map<string, string>();
    for (const [colorId, entry] of byColor) labels.set(colorId, entry.label);
    result.set(materialId, labels);
  }
  return result;
}

function commercialPresentationText541(
  label: string,
  size: string | null,
  color: string | null,
): string {
  const rawLabel = label.trim();
  if (rawLabel.length === 0) return '';
  const parts = [rawLabel];
  const trimmedSize = (size ?? '').trim();
  if (trimmedSize.length > 0 && !rawLabel.includes(trimmedSize)) {
    parts.push(trimmedSize);
  }
  const trimmedColor = (color ?? '').trim();
  if (
    trimmedColor.length > 0 &&
    !rawLabel.includes(trimmedColor) &&
    !parts.includes(trimmedColor)
  ) {
    parts.push(trimmedColor);
  }
  return parts.join(' · ');
}

function descriptorFromLine541(line: unknown): PresentationDescriptor541 {
  const record = record541(line);
  return {
    label: firstTrimmedString541(record, ['presentationLabel']),
    size: firstTrimmedString541(record, ['presentationSize', 'size']),
    color: firstTrimmedString541(record, [
      'colorLabel',
      'presentationColorLabel',
      'colorName',
      'presentationColor',
    ]),
    colorId: firstTrimmedString541(record, ['colorId', 'presentationColorId']),
  };
}

function descriptorFromItem541(info: ItemInfo541 | undefined): PresentationDescriptor541 | null {
  if (info === undefined) return null;
  const descriptor: PresentationDescriptor541 = {
    label: info.presentationLabel,
    size: info.presentationSize,
    color: info.presentationColor,
    colorId: info.presentationColorId,
  };
  return descriptor;
}

function descriptorFromSnapshot541(
  snapshot: SnapshotInfo541 | undefined,
): PresentationDescriptor541 | null {
  if (snapshot === undefined) return null;
  return {
    label: snapshot.presentationLabel,
    size: snapshot.presentationSize,
    color: snapshot.presentationColor,
    colorId: snapshot.presentationColorId,
  };
}

function resolveDescriptorColor541(
  descriptor: PresentationDescriptor541,
  materialId: string,
  colorLabelsByMaterial: Map<string, Map<string, string>>,
): string | null {
  if (descriptor.color !== null) return descriptor.color;
  if (descriptor.colorId === null) return null;
  return colorLabelsByMaterial.get(materialId)?.get(descriptor.colorId) ?? null;
}

function rowPresentationLabel541(
  parts: { materialId: string; presentationId: string | null },
  info: ItemInfo541 | undefined,
  snapshot: SnapshotInfo541 | undefined,
  colorLabelsByMaterial: Map<string, Map<string, string>>,
  parsed?: ParsedOrder541,
  key?: string,
): string | null {
  if (parts.presentationId === null) return null;
  const fromParsed = parsed !== undefined && key !== undefined
    ? parsed.presentationByKey.get(key)
    : undefined;
  const candidates = [
    descriptorFromItem541(info),
    descriptorFromSnapshot541(snapshot),
    fromParsed ?? null,
  ];

  for (const candidate of candidates) {
    if (candidate === null) continue;
    const label = candidate.label;
    if (label === null || label.trim().length === 0) continue;
    return commercialPresentationText541(
      label,
      candidate.size,
      resolveDescriptorColor541(candidate, parts.materialId, colorLabelsByMaterial),
    );
  }

  for (const candidate of candidates) {
    if (candidate === null) continue;
    const color = resolveDescriptorColor541(
      candidate,
      parts.materialId,
      colorLabelsByMaterial,
    );
    if (candidate.size !== null || color !== null) {
      return commercialPresentationText541(parts.presentationId, candidate.size, color);
    }
  }

  return parts.presentationId;
}

function optionalPresentationId541(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function optionalPresentationLabel541(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function copyPresentationFields541(
  target: Record<string, unknown>,
  source: unknown,
): void {
  const record = record541(source);
  if (record === null) return;
  const presentationId = optionalPresentationId541(record['presentationId']);
  const presentationLabel = optionalPresentationLabel541(record['presentationLabel']);
  if (presentationId !== null) target['presentationId'] = presentationId;
  if (presentationLabel !== undefined) target['presentationLabel'] = presentationLabel;
  for (const key of [
    'presentationSize',
    'size',
    'colorId',
    'colorLabel',
    'presentationColorLabel',
    'colorName',
    'presentationColor',
    'presentationColorId',
  ]) {
    const value = optionalTrimmedString541(record[key]);
    if (value !== null) target[key] = value;
  }
}

function copyIngredient545(line: Ingredient545): Ingredient545 {
  const copy: Record<string, unknown> = {
    materialId: line.materialId,
    name: line.name,
    recipeUnit: line.recipeUnit,
    qty: line.qty,
    measure: line.measure,
    unitsPerPackage: line.unitsPerPackage,
  };
  copyPresentationFields541(copy, line);
  return copy as unknown as Ingredient545;
}

function ingredientFromOrderLine541(line: MaterialLine541): Ingredient545 {
  const copy: Record<string, unknown> = {
    materialId: line.materialId,
    name: line.name,
    recipeUnit: line.recipeUnit,
    qty: line.qty,
    measure: line.measure,
    unitsPerPackage: line.unitsPerPackage,
  };
  copyPresentationFields541(copy, line);
  return copy as unknown as Ingredient545;
}

function parseItem541(item: MaterialRecord): ItemInfo541[] {
  if (item.id.length === 0 || item.recipeUnit.length === 0) return [];

  const name = item.name.length > 0 ? item.name : item.id;
  const baseKey = formatStockKey541(item.id, item.recipeUnit);
  if (baseKey === null) return [];
  const basePack = item.unitsPerPackage > 0 ? item.unitsPerPackage : 1;
  const itemRecord = record541(item);
  const result: ItemInfo541[] = [
    {
      key: baseKey,
      name,
      unit: item.recipeUnit,
      pack: basePack,
      active: item.active,
      presentationLabel: null,
      presentationSize: null,
      presentationColor: null,
      presentationColorId: null,
      packagePriceCents: optionalNonNegativeCents541(itemRecord?.['packagePriceCents']),
      catalogRank: item.active ? 3 : 1,
    },
  ];

  const presentations = Array.isArray(item.presentations) ? item.presentations : [];
  for (const presentation of presentations) {
    if (!presentation || typeof presentation !== 'object') continue;
    const presentationId = typeof presentation.id === 'string' ? presentation.id : '';
    const unit =
      typeof presentation.recipeUnit === 'string' && presentation.recipeUnit.length > 0
        ? presentation.recipeUnit
        : item.recipeUnit;
    const key = formatStockKey541(item.id, unit, presentationId);
    if (key === null) continue;
    const rawPack = presentation.unitsPerPackage;
    const pack = typeof rawPack === 'number' && Number.isFinite(rawPack) && rawPack > 0 ? rawPack : 1;
    const label =
      typeof presentation.label === 'string' && presentation.label.length > 0
        ? presentation.label
        : null;
    const presentationRecord = record541(presentation);
    const colorId = firstTrimmedString541(presentationRecord, ['colorId']);
    const directColor = firstTrimmedString541(presentationRecord, [
      'colorLabel',
      'presentationColorLabel',
      'colorName',
      'presentationColor',
    ]);
    const color = directColor ?? colorLabelFromMaterial541(item, colorId);
    const activePresentation = presentation.active === true;
    result.push({
      key,
      name,
      unit,
      pack,
      active: item.active && activePresentation,
      presentationLabel: label,
      presentationSize: firstTrimmedString541(presentationRecord, ['size', 'presentationSize']),
      presentationColor: color,
      presentationColorId: colorId,
      packagePriceCents: optionalNonNegativeCents541(
        presentationRecord?.['packagePriceCents'],
      ),
      catalogRank: item.active
        ? activePresentation
          ? 4
          : 3
        : activePresentation
          ? 2
          : 1,
    });
  }

  return result;
}

function piecesDescriptor541(pack: number): string {
  const count = Number.isFinite(pack) && pack > 0 ? pack : 1;
  return `${count} ${count === 1 ? 'pieza' : 'piezas'}`;
}

function moneyText541(cents: number): string {
  const rounded = Math.round(cents);
  const whole = Math.floor(rounded / 100);
  const fraction = rounded % 100;
  const wholeText = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (fraction === 0) return `$${wholeText}`;
  return `$${wholeText}.${String(fraction).padStart(2, '0')}`;
}

function costDescriptor541(cents: number | null): string {
  return cents === null ? 'costo pendiente' : `costo ${moneyText541(cents)}`;
}

function visualRowIdentity541(entry: RowDisplay541): string {
  return `${normalizeName(entry.name)}\u0000${normalizeName(entry.unit)}`;
}

function groupRowDisplays541(
  entries: readonly RowDisplay541[],
): RowDisplay541[][] {
  const groups = new Map<string, RowDisplay541[]>();
  for (const entry of entries) {
    const identity = visualRowIdentity541(entry);
    const group = groups.get(identity);
    if (group === undefined) {
      groups.set(identity, [entry]);
    } else {
      group.push(entry);
    }
  }
  return Array.from(groups.values());
}

function disambiguateRowDisplays541(entries: readonly RowDisplay541[]): void {
  if (entries.length <= 1) return;

  for (const group of groupRowDisplays541(entries)) {
    if (group.length <= 1) continue;
    const packs = new Set(group.map((entry) => entry.pack));
    const prices = new Set(
      group.map((entry) =>
        entry.packagePriceCents === null ? 'pending' : `cents:${entry.packagePriceCents}`,
      ),
    );
    if (packs.size <= 1 && prices.size <= 1) continue;
    for (const entry of group) {
      const parts: string[] = [];
      if (packs.size > 1) parts.push(piecesDescriptor541(entry.pack));
      if (prices.size > 1) parts.push(costDescriptor541(entry.packagePriceCents));
      entry.name = `${entry.name} · ${parts.join(' · ')}`;
    }
  }

  for (let pass = 0; pass < entries.length + 1; pass += 1) {
    let changed = false;
    for (const group of groupRowDisplays541(entries)) {
      if (group.length <= 1) continue;
      const stableIds = new Set(group.map((entry) => entry.stableId));
      const useStableId = stableIds.size === group.length;
      for (const entry of group) {
        const suffix = useStableId ? entry.stableId : entry.key;
        entry.name = `${entry.name} · ${suffix}`;
        changed = true;
      }
    }
    if (!changed) break;
  }
}

function decimalFraction541(value: string): { num: bigint; den: bigint } | null {
  let text = value.trim().replace(',', '.');
  if (text.startsWith('+')) text = text.slice(1);
  if (text.startsWith('-')) return null;
  if (!/^\d+(?:\.\d+)?$/.test(text)) return null;

  const dot = text.indexOf('.');
  const whole = dot >= 0 ? text.slice(0, dot) : text;
  const frac = dot >= 0 ? text.slice(dot + 1) : '';
  if (whole.length === 0) return null;

  const num = BigInt(whole + frac);
  const den = 10n ** BigInt(frac.length);
  return { num, den };
}

function parseQtyHundredths541(qty: string, multiplier: number): number {
  if (!Number.isFinite(multiplier) || multiplier <= 0) {
    throw new Error('La unidad de paquete no es válida.');
  }
  const qtyFraction = decimalFraction541(qty);
  if (qtyFraction === null) {
    throw new Error('La cantidad del pedido no es válida.');
  }
  const multFraction = decimalFraction541(String(multiplier));
  if (multFraction === null) {
    throw new Error('La unidad de paquete no es válida.');
  }

  const numerator = qtyFraction.num * multFraction.num * 100n;
  const denominator = qtyFraction.den * multFraction.den;
  const rounded = (2n * numerator + denominator) / (2n * denominator);

  if (rounded > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error('La cantidad del pedido es demasiado grande.');
  }
  return Number(rounded);
}

function isMaterialLine541(line: OrderRecord['lines'][number]): line is MaterialLine541 {
  return line.type === 'material';
}

function parseOrder541(
  order: OrderRecord,
  index: number,
  aliases: StockAliasIndex117,
): ParsedOrder541 {
  const qtyByKey = new Map<string, number>();
  const packByKey = new Map<string, number>();
  const nameByKey = new Map<string, string>();
  const presentationByKey = new Map<string, PresentationDescriptor541>();
  const priceByKey = new Map<string, number | null>();

  const original: Ingredient545[] = order.lines
    .filter(isMaterialLine541)
    .map(ingredientFromOrderLine541);

  const ingredients: Ingredient545[] = original.map(copyIngredient545);
  const extras = readBooking117(order.fields?.booking117)?.extras ?? [];
  for (const extra of extras) {
    if (extra.kind === 'same') {
      for (const line of original) {
        ingredients.push(copyIngredient545(line));
      }
    } else if (extra.kind === 'model') {
      for (const line of extra.lines) {
        ingredients.push(copyIngredient545(line));
      }
    } else {
      let materialId = extra.materialId;
      if (materialId === null) {
        const normalized = extra.name
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim()
          .replace(/\s+/g, ' ');
        const escaped = normalized.replace(/%/g, '%25').replace(/\|/g, '%7c');
        materialId = 'gift:' + escaped;
      }
      ingredients.push({
        materialId,
        name: extra.name,
        recipeUnit: extra.unit,
        qty: String(extra.qty),
        measure: 'unidad',
        unitsPerPackage: 1,
      });
    }
  }

  for (const line of ingredients) {
    const presentationId = optionalPresentationId541(line.presentationId);
    const rawKey = formatStockKey541(line.materialId, line.recipeUnit, presentationId);
    if (rawKey === null) {
      throw new Error('El insumo del pedido no es válido.');
    }
    // Las líneas congeladas y los extras conservan su unidad, cantidad y
    // precio; solo se resuelven al bucket canónico de su clave de stock.
    const key = aliases.resolve(rawKey);
    const rawPack = line.unitsPerPackage;
    const pack = Number.isFinite(rawPack) && rawPack > 0 ? rawPack : 1;
    const multiplier = line.measure === 'paquete' ? pack : 1;
    const qty = parseQtyHundredths541(line.qty, multiplier);
    if (qty <= 0) continue;

    const previous = qtyByKey.get(key) ?? 0;
    const next = previous + qty;
    if (!Number.isSafeInteger(next)) {
      throw new Error('La cantidad del pedido es demasiado grande.');
    }
    qtyByKey.set(key, next);

    if (!nameByKey.has(key) && line.name.length > 0) {
      nameByKey.set(key, line.name);
    }
    const descriptor = descriptorFromLine541(line);
    if (
      presentationId !== null &&
      (descriptor.label !== null ||
        descriptor.size !== null ||
        descriptor.color !== null ||
        descriptor.colorId !== null) &&
      !presentationByKey.has(key)
    ) {
      presentationByKey.set(key, descriptor);
    }
    if (!packByKey.has(key)) {
      packByKey.set(key, pack);
    }
    if (!priceByKey.has(key)) {
      priceByKey.set(
        key,
        optionalNonNegativeCents541(record541(line)?.['packagePriceCents']),
      );
    }
  }

  return {
    order,
    index,
    qtyByKey,
    packByKey,
    nameByKey,
    presentationByKey,
    priceByKey,
  };
}

function parseTimestamp541(at: string): number {
  const ms = Date.parse(at);
  if (!Number.isFinite(ms) || !Number.isSafeInteger(ms)) {
    throw new Error('La fecha del historial del pedido no es válida.');
  }
  return ms;
}

function isReadyState541(state: OrderState541): boolean {
  return state === 'listo' || state === 'en_camino' || state === 'entregado';
}

function isHeldState541(state: OrderState541): boolean {
  return state === 'listo' || state === 'en_camino';
}

function modeAt541(modes: readonly [number, Mode541][], time: number): Mode541 {
  let mode: Mode541 = 'Al entregar';
  let bestTime = Number.NEGATIVE_INFINITY;

  for (const entry of modes) {
    const entryTime = entry[0];
    const entryMode = entry[1];
    if (entryTime <= time && (entryTime > bestTime || entryTime === bestTime)) {
      bestTime = entryTime;
      mode = entryMode;
    }
  }
  return mode;
}

function addHeld541(map: Map<string, number>, key: string, delta: number): void {
  const next = (map.get(key) ?? 0) + delta;
  map.set(key, next < 0 ? 0 : next);
}

function recordTaken541(
  takenByOrder: Map<string, Map<string, number>>,
  orderId: string,
  key: string,
  amount: number,
): void {
  if (amount <= 0) return;
  let orderTaken = takenByOrder.get(orderId);
  if (orderTaken === undefined) {
    orderTaken = new Map<string, number>();
    takenByOrder.set(orderId, orderTaken);
  }
  if (!orderTaken.has(key)) {
    orderTaken.set(key, amount);
  }
}

function restoreTaken541(
  totalByKey: Map<string, number>,
  takenByOrder: Map<string, Map<string, number>>,
  orderId: string,
  key: string,
): void {
  const orderTaken = takenByOrder.get(orderId);
  if (orderTaken === undefined) return;
  const amount = orderTaken.get(key);
  if (amount === undefined) return;
  if (amount > 0) {
    totalByKey.set(key, (totalByKey.get(key) ?? 0) + amount);
  }
  orderTaken.delete(key);
}

function matchesRange541(day: string, range: Range541): boolean {
  if (range.from.length > 0 && day < range.from) return false;
  if (range.to.length > 0 && day > range.to) return false;
  return true;
}

function fnv1a64_541(input: string): string {
  const offset = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;

  let hash = offset;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    hash ^= BigInt(code);
    hash = (hash * prime) & mask;
  }
  return hash.toString(16).padStart(16, '0');
}

function token541(
  key: string,
  orders: readonly { id: string; qty: number }[],
  need: number,
): string {
  const pairs = orders.map((item) => item.id + ':' + item.qty).join(',');
  return fnv1a64_541(key + '|' + pairs + '|' + need);
}

function sourceAliasIndex541(source: Source541): StockAliasIndex117 {
  return buildStockAliasIndex117(source.stockAliases117);
}

function equivalentTokens541(
  rowKey: string,
  orders: readonly { id: string; qty: number }[],
  need: number,
  aliases: StockAliasIndex117,
): string[] {
  const tokens = [token541(rowKey, orders, need)];
  for (const origin of aliases.origins(rowKey)) {
    if (origin === rowKey) continue;
    const token = token541(origin, orders, need);
    if (!tokens.includes(token)) tokens.push(token);
  }
  return tokens;
}

function buildView541(source: Source541, range: Range541): View541 {
  const stock = source.stock;
  const aliases = sourceAliasIndex541(source);
  const colorLabelsByMaterial = buildColorLabelsByMaterial541(source.items);

  const itemByKey = new Map<string, ItemInfo541>();
  const directCatalogKey = new Map<string, boolean>();
  for (const material of source.items) {
    if (!material) continue;
    for (const parsedInfo of parseItem541(material)) {
      const key = aliases.resolve(parsedInfo.key);
      const info = key === parsedInfo.key ? parsedInfo : { ...parsedInfo, key };
      const direct = key === parsedInfo.key;
      const previous = itemByKey.get(key);
      const previousDirect = directCatalogKey.get(key) === true;
      if (
        previous === undefined ||
        (direct !== previousDirect
          ? direct
          : info.catalogRank > previous.catalogRank)
      ) {
        itemByKey.set(key, info);
        directCatalogKey.set(key, direct);
      }
    }
  }

  const parsedOrders: ParsedOrder541[] = [];
  for (let index = 0; index < source.orders.length; index += 1) {
    const order = source.orders[index];
    if (!order) continue;
    if (order.practice) continue;
    parsedOrders.push(parseOrder541(order, index, aliases));
  }

  const mode = modeAt541(stock.modes, Number.POSITIVE_INFINITY);

  const orderSnapshotByKey = new Map<string, SnapshotInfo541>();
  for (const parsed of parsedOrders) {
    for (const [key, name] of parsed.nameByKey) {
      if (!orderSnapshotByKey.has(key)) {
        const descriptor = parsed.presentationByKey.get(key);
        orderSnapshotByKey.set(key, {
          name,
          pack: parsed.packByKey.get(key) ?? 1,
          presentationLabel: descriptor?.label ?? null,
          presentationSize: descriptor?.size ?? null,
          presentationColor: descriptor?.color ?? null,
          presentationColorId: descriptor?.colorId ?? null,
          packagePriceCents: parsed.priceByKey.get(key) ?? null,
        });
      }
    }
  }

  type CountEvent541 = {
    kind: 0;
    time: number;
    index: number;
    key: string;
    value: number;
    direct: boolean;
  };
  type TransitionEvent541 = {
    kind: 1;
    time: number;
    transIndex: number;
    parsed: ParsedOrder541;
    from: OrderState541;
    to: OrderState541;
  };
  type ReplayEvent541 = CountEvent541 | TransitionEvent541;

  const events: ReplayEvent541[] = [];

  for (let i = 0; i < stock.counts.length; i += 1) {
    const entry = stock.counts[i];
    if (!entry) continue;
    const rawKey = entry[1];
    const key = aliases.resolve(rawKey);
    events.push({
      kind: 0,
      time: entry[0],
      index: i,
      key,
      value: entry[2],
      // El stock físico ya migrado vive en la clave canónica; un evento
      // heredado en la clave antigua nunca se suma al canónico. Si ambos
      // coinciden en el instante, el recuento canónico directo es el vigente.
      direct: rawKey === key,
    });
  }

  for (const parsed of parsedOrders) {
    const history = parsed.order.stateHistory;
    let previousEffectiveTime = 0;
    for (let j = 0; j < history.length; j += 1) {
      const change = history[j];
      if (!change) continue;
      const effectiveTime = Math.max(
        previousEffectiveTime,
        parseTimestamp541(change.at),
      );
      previousEffectiveTime = effectiveTime;
      events.push({
        kind: 1,
        time: effectiveTime,
        transIndex: j,
        parsed,
        from: change.from,
        to: change.to,
      });
    }
  }

  events.sort((a, b) => {
    if (a.time !== b.time) return a.time - b.time;
    if (a.kind !== b.kind) return a.kind - b.kind;
    if (a.kind === 0 && b.kind === 0) {
      if (a.key === b.key && a.direct !== b.direct) {
        return a.direct ? 1 : -1;
      }
      return a.index - b.index;
    }
    if (a.kind === 1 && b.kind === 1) {
      return (
        comparePlain(a.parsed.order.id, b.parsed.order.id) ||
        a.transIndex - b.transIndex
      );
    }
    return 0;
  });

  const totalByKey = new Map<string, number>();
  const heldByKey = new Map<string, number>();
  const lockedByOrder = new Map<string, Mode541>();
  const takenByOrder = new Map<string, Map<string, number>>();
  const finalStateByOrder = new Map<string, OrderState541>();

  for (const parsed of parsedOrders) {
    finalStateByOrder.set(parsed.order.id, parsed.order.state);
  }

  for (const event of events) {
    if (event.kind === 0) {
      totalByKey.set(event.key, event.value);
      continue;
    }

    const parsed = event.parsed;
    const order = parsed.order;
    const orderId = order.id;
    finalStateByOrder.set(orderId, event.to);

    const previousState = event.from;
    const nextState = event.to;
    const wasReady = isReadyState541(previousState);
    const isReady = isReadyState541(nextState);

    if (!wasReady && isReady) {
      const lockedMode = modeAt541(stock.modes, event.time);
      lockedByOrder.set(orderId, lockedMode);

      if (lockedMode === 'Al marcar listo') {
        for (const [key, qty] of parsed.qtyByKey) {
          const total = totalByKey.get(key) ?? 0;
          const actual = Math.min(total, qty);
          if (actual > 0) {
            totalByKey.set(key, total - actual);
            recordTaken541(takenByOrder, orderId, key, actual);
          }
        }
      } else if (lockedMode === 'Al entregar') {
        if (isHeldState541(nextState)) {
          for (const [key, qty] of parsed.qtyByKey) {
            addHeld541(heldByKey, key, qty);
          }
        } else if (nextState === 'entregado') {
          for (const [key, qty] of parsed.qtyByKey) {
            const total = totalByKey.get(key) ?? 0;
            const actual = Math.min(total, qty);
            if (actual > 0) {
              totalByKey.set(key, total - actual);
              recordTaken541(takenByOrder, orderId, key, actual);
            }
          }
        }
      }
    } else if (wasReady && !isReady) {
      const lockedMode = lockedByOrder.get(orderId) ?? modeAt541(stock.modes, event.time);
      for (const [key, qty] of parsed.qtyByKey) {
        if (lockedMode === 'Al entregar' && isHeldState541(previousState)) {
          addHeld541(heldByKey, key, -qty);
        }
        if (nextState !== 'cancelado') restoreTaken541(totalByKey, takenByOrder, orderId, key);
      }
      lockedByOrder.delete(orderId);
      takenByOrder.delete(orderId);
    } else if (wasReady && isReady) {
      const lockedMode = lockedByOrder.get(orderId) ?? modeAt541(stock.modes, event.time);
      if (lockedMode === 'Al entregar') {
        const wasHeld = isHeldState541(previousState);
        const nowHeld = isHeldState541(nextState);

        if (wasHeld && !nowHeld) {
          for (const [key, qty] of parsed.qtyByKey) {
            addHeld541(heldByKey, key, -qty);
            const total = totalByKey.get(key) ?? 0;
            const actual = Math.min(total, qty);
            if (actual > 0) {
              totalByKey.set(key, total - actual);
              recordTaken541(takenByOrder, orderId, key, actual);
            }
          }
        } else if (!wasHeld && nowHeld) {
          for (const [key, qty] of parsed.qtyByKey) {
            restoreTaken541(totalByKey, takenByOrder, orderId, key);
            addHeld541(heldByKey, key, qty);
          }
        }
      }
    }
  }

  const requiredOrdersByKey = new Map<string, { id: string; qty: number }[]>();
  const requiredSumByKey = new Map<string, number>();
  const viewOrderEntries: {
    po: PurchaseOrder541;
    day: string;
    folio: string;
    id: string;
  }[] = [];

  const rowKeys = new Set<string>();
  for (const info of itemByKey.values()) {
    if (info.active) rowKeys.add(aliases.resolve(info.key));
  }
  for (const entry of stock.counts) {
    const key = aliases.resolve(entry[1]);
    if (key.length > 0) rowKeys.add(key);
  }
  for (const parsed of parsedOrders) {
    const state = finalStateByOrder.get(parsed.order.id) ?? parsed.order.state;
    if (
      state === 'confirmado' ||
      state === 'en_produccion' ||
      state === 'listo' ||
      state === 'en_camino'
    ) {
      for (const key of parsed.qtyByKey.keys()) rowKeys.add(key);
    }
  }

  const displayByKey = new Map<string, RowDisplay541>();
  for (const key of rowKeys) {
    const info = itemByKey.get(key);
    const snapshot = orderSnapshotByKey.get(key);
    const parts = splitKey541(key);
    const baseName = info?.name ?? snapshot?.name ?? parts.materialId ?? key;
    const presentationLabel = rowPresentationLabel541(
      parts,
      info,
      snapshot,
      colorLabelsByMaterial,
    );
    const name = rowName541(baseName, presentationLabel);
    const unit = info?.unit ?? parts.recipeUnit;
    const pack = info?.pack ?? snapshot?.pack ?? 1;
    displayByKey.set(key, {
      key,
      name,
      unit,
      pack,
      packagePriceCents: info?.packagePriceCents ?? snapshot?.packagePriceCents ?? null,
      presentationId: parts.presentationId,
      stableId: parts.presentationId ?? key,
    });
  }
  disambiguateRowDisplays541(Array.from(displayByKey.values()));

  const displayForOrderItem541 = (
    parsed: ParsedOrder541,
    key: string,
  ): { name: string; unit: string } => {
    const display = displayByKey.get(key);
    if (display !== undefined) return display;
    const info = itemByKey.get(key);
    const snapshot = orderSnapshotByKey.get(key);
    const parts = splitKey541(key);
    const baseName =
      info?.name ??
      snapshot?.name ??
      parsed.nameByKey.get(key) ??
      parts.materialId;
    const presentationLabel = rowPresentationLabel541(
      parts,
      info,
      snapshot,
      colorLabelsByMaterial,
      parsed,
      key,
    );
    return {
      name: rowName541(baseName, presentationLabel),
      unit: info?.unit ?? parts.recipeUnit,
    };
  };

  const makeTaken = (parsed: ParsedOrder541): { key: string; name: string; unit: string; qty: number }[] => {
    const orderTaken = takenByOrder.get(parsed.order.id);
    const list: { key: string; name: string; unit: string; qty: number }[] = [];
    if (orderTaken === undefined) return list;

    for (const [key, qty] of orderTaken) {
      if (qty <= 0) continue;
      const { name, unit } = displayForOrderItem541(parsed, key);
      list.push({ key, name, unit, qty });
    }

    list.sort((a, b) => {
      const byName = NAME_COLLATOR.compare(a.name, b.name);
      if (byName !== 0) return byName;
      return comparePlain(a.key, b.key);
    });
    return list;
  };

  const makeIngredients = (parsed: ParsedOrder541): { key: string; name: string; unit: string; qty: number }[] => {
    const list: { key: string; name: string; unit: string; qty: number }[] = [];

    for (const [key, qty] of parsed.qtyByKey) {
      if (qty <= 0) continue;
      const { name, unit } = displayForOrderItem541(parsed, key);
      list.push({ key, name, unit, qty });
    }

    list.sort((a, b) => {
      const byName = NAME_COLLATOR.compare(a.name, b.name);
      if (byName !== 0) return byName;
      return comparePlain(a.key, b.key);
    });
    return list;
  };

  const makePurchaseOrder = (
    parsed: ParsedOrder541,
    ready: boolean,
  ): PurchaseOrder541 => {
    const order = parsed.order;
    return {
      id: order.id,
      title: order.description,
      day: order.deliveryDate,
      folio: order.folio,
      mode: lockedByOrder.get(order.id) ?? mode,
      ready,
      taken: makeTaken(parsed),
      ingredients: makeIngredients(parsed),
    };
  };

  for (const parsed of parsedOrders) {
    const order = parsed.order;
    const state = finalStateByOrder.get(order.id) ?? order.state;
    const inRange = matchesRange541(order.deliveryDate, range);

    if (state === 'confirmado' || state === 'en_produccion') {
      if (!inRange) continue;

      for (const [key, qty] of parsed.qtyByKey) {
        if (qty <= 0) continue;
        rowKeys.add(key);

        let orders = requiredOrdersByKey.get(key);
        if (orders === undefined) {
          orders = [];
          requiredOrdersByKey.set(key, orders);
        }
        orders.push({ id: order.id, qty });
        requiredSumByKey.set(key, (requiredSumByKey.get(key) ?? 0) + qty);
      }

      viewOrderEntries.push({
        po: makePurchaseOrder(parsed, false),
        day: order.deliveryDate,
        folio: order.folio,
        id: order.id,
      });
    } else if (state === 'listo' || state === 'en_camino') {
      if (!inRange) continue;
      viewOrderEntries.push({
        po: makePurchaseOrder(parsed, true),
        day: order.deliveryDate,
        folio: order.folio,
        id: order.id,
      });
    }
  }

  viewOrderEntries.sort((a, b) => {
    const byDay = ORDER_COLLATOR.compare(a.day, b.day);
    if (byDay !== 0) return byDay;
    const byFolio = ORDER_COLLATOR.compare(a.folio, b.folio);
    if (byFolio !== 0) return byFolio;
    return ORDER_COLLATOR.compare(a.id, b.id);
  });

  const rows: ShelfRow541[] = [];
  const acceptedTokenToRow = new Map<string, string>();

  for (const key of rowKeys) {
    const display = displayByKey.get(key);
    const info = itemByKey.get(key);
    const snapshot = orderSnapshotByKey.get(key);
    const parts = splitKey541(key);

    const baseName = info?.name ?? snapshot?.name ?? parts.materialId ?? key;
    const presentationLabel = display
      ? null
      : rowPresentationLabel541(parts, info, snapshot, colorLabelsByMaterial);
    const name = display?.name ?? rowName541(baseName, presentationLabel);
    const unit = display?.unit ?? info?.unit ?? parts.recipeUnit;
    const pack = display?.pack ?? info?.pack ?? snapshot?.pack ?? 1;

    const total = totalByKey.get(key) ?? 0;
    const held = heldByKey.get(key) ?? 0;
    const available = Math.max(0, total - held);

    const requiredOrders = requiredOrdersByKey.get(key) ?? [];
    requiredOrders.sort((a, b) => {
      const byId = comparePlain(a.id, b.id);
      if (byId !== 0) return byId;
      return a.qty - b.qty;
    });

    const required =
      requiredSumByKey.get(key) ??
      requiredOrders.reduce((sum, order) => sum + order.qty, 0);
    const need = Math.max(0, required - available);
    const token = token541(key, requiredOrders, need);
    const equivalentTokens = equivalentTokens541(
      key,
      requiredOrders,
      need,
      aliases,
    );
    for (const equivalent of equivalentTokens) {
      if (!acceptedTokenToRow.has(equivalent)) {
        acceptedTokenToRow.set(equivalent, token);
      }
    }

    rows.push({
      key,
      name,
      unit,
      pack,
      total,
      held,
      available,
      required,
      need,
      token,
      orders: requiredOrders,
    });
  }

  rows.sort((a, b) => {
    const byName = NAME_COLLATOR.compare(a.name, b.name);
    if (byName !== 0) return byName;
    return comparePlain(a.key, b.key);
  });

  const bought: string[] = [];
  const seenBought = new Set<string>();
  for (const token of stock.bought) {
    // Una marca guardada con la clave antigua sigue cubriendo la misma
    // lista/need de su fila canónica; se expone una sola vez con su token vivo.
    const canonicalToken = acceptedTokenToRow.get(token);
    if (canonicalToken === undefined) continue;
    if (seenBought.has(canonicalToken)) continue;
    seenBought.add(canonicalToken);
    bought.push(canonicalToken);
  }

  return {
    rows,
    orders: viewOrderEntries.map((entry) => entry.po),
    mode,
    bought,
  };
}

export function purchases117(source: Source541, range: Range541): View541 {
  return buildView541(source, range);
}

function transitionTimes541(orders: readonly OrderRecord[]): number[] {
  const times: number[] = [];
  for (const order of orders) {
    if (order.practice) continue;
    let previousEffectiveTime = 0;
    for (const change of order.stateHistory) {
      const effectiveTime = Math.max(
        previousEffectiveTime,
        parseTimestamp541(change.at),
      );
      previousEffectiveTime = effectiveTime;
      times.push(effectiveTime);
    }
  }
  times.sort((a, b) => a - b);
  return times;
}

function hasTransitionBetween541(
  times: readonly number[],
  start: number,
  end: number,
): boolean {
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const value = times[mid];
    if (value === undefined || value < start) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  if (lo >= times.length) return false;
  const found = times[lo];
  return found !== undefined && found < end;
}

function compactCounts541(
  counts: [number, string, number][],
  orders: readonly OrderRecord[],
  holdPresentations = false,
): [number, string, number][] {
  if (counts.length <= 1) return counts;

  const transitions = transitionTimes541(orders);
  const groups = new Map<
    string,
    { entry: [number, string, number]; index: number }[]
  >();
  const keep = new Set<number>();

  for (let index = 0; index < counts.length; index += 1) {
    const entry = counts[index];
    if (!entry) continue;
    const key = entry[1];
    if (holdPresentations && isPresentationKey541(key)) {
      keep.add(index);
      continue;
    }
    const item = { entry, index };
    const existing = groups.get(key);
    if (existing === undefined) {
      groups.set(key, [item]);
    } else {
      existing.push(item);
    }
  }

  for (const list of groups.values()) {
    list.sort((a, b) => a.entry[0] - b.entry[0] || a.index - b.index);

    for (let i = 0; i < list.length; i += 1) {
      const current = list[i];
      if (!current) continue;

      if (i === list.length - 1) {
        keep.add(current.index);
        continue;
      }

      const next = list[i + 1];
      if (!next) continue;

      const start = current.entry[0];
      const end = next.entry[0];
      if (hasTransitionBetween541(transitions, start, end)) {
        keep.add(current.index);
      }
    }
  }

  return counts.filter((_, index) => keep.has(index));
}

function normalizeCounts541(
  counts: [number, string, number][],
): [number, string, number][] {
  const decorated = counts.map((entry, index) => ({ entry, index }));
  decorated.sort((a, b) => {
    if (a.entry[0] !== b.entry[0]) return a.entry[0] - b.entry[0];
    return a.index - b.index;
  });
  return decorated.map((item) => item.entry);
}

function normalizeModes541(
  modes: [number, Mode541][],
): [number, Mode541][] {
  const decorated = modes.map((entry, index) => ({ entry, index }));
  decorated.sort((a, b) => {
    if (a.entry[0] !== b.entry[0]) return a.entry[0] - b.entry[0];
    return a.index - b.index;
  });
  return decorated.map((item) => item.entry);
}

function lastTimestamp541(
  entries: readonly (readonly [number, ...unknown[]])[],
  limit = Number.POSITIVE_INFINITY,
): number | null {
  let last: number | null = null;
  for (const entry of entries) {
    const timestamp = entry[0];
    if (typeof timestamp === 'number' && timestamp <= limit) {
      if (last === null || timestamp > last) last = timestamp;
    }
  }
  return last;
}

/**
 * How far past this device's clock a stored count or mode may sit before it is
 * pulled back to "now". It matches the server's FUTURE_DATE_MARGIN_MS (6 h), so
 * one phone with a clock running ahead cannot push the shelf timeline into the
 * future for longer than that.
 */
export const FUTURE_TRIM_MS_541 = 6 * 60 * 60 * 1000;

/**
 * Pulls entries stamped too far ahead of `now` back to `now`, keeping the list
 * non-decreasing as the codec requires. Explicit future entries kept by
 * `preserve` stay exact but do not move the in-window `previous` floor.
 */
function trimFuture541<T extends [number, ...unknown[]]>(
  entries: readonly T[],
  now: number,
  preserve?: (entry: T) => boolean,
): T[] {
  const limit = now + FUTURE_TRIM_MS_541;
  let previous = -1;
  const trimmed = entries.map((entry, index) => {
    const original = entry[0];
    const preserved = preserve?.(entry) ?? false;
    const keptFuture = original > limit && preserved;
    let timestamp = original;
    if (original > limit && !preserved) {
      timestamp = Math.max(now, previous);
    }
    if (!keptFuture) previous = timestamp;
    const next = (
      timestamp === original ? [...entry] : [timestamp, ...entry.slice(1)]
    ) as T;
    return { entry: next, index };
  });
  trimmed.sort((a, b) => a.entry[0] - b.entry[0] || a.index - b.index);
  return trimmed.map((item) => item.entry);
}

/**
 * Time to stamp a new count or mode with. Device clocks differ, so a change is
 * never refused for being "before" the last movement: it is placed right after
 * it instead (M3 of the Web v1.17 review).
 *
 * Cap: callers run `trimFuture541` first, so non-preserved movements sit within
 * `at + FUTURE_TRIM_MS_541`. Explicit future presentation tuples may stay exact
 * beyond that window, but are excluded from the stamp floor. The stamp is
 * therefore at most `at + FUTURE_TRIM_MS_541 + 1`. Chaining on a future floor
 * cannot climb past that: the next change trims the movement that sits 1 ms
 * over the limit back to "now" before stamping again. The shelf keeps the
 * server's 6 h margin on purpose, so one phone ahead by up to 6 h still orders
 * the shelf like the server does.
 */
function stampAfter541(
  modes: readonly [number, Mode541][],
  counts: readonly [number, string, number][],
  at: number,
): number {
  const limit = at + FUTURE_TRIM_MS_541;
  const lastCount = lastTimestamp541(counts, limit);
  const lastMode = lastTimestamp541(modes, limit);
  const floor = Math.max(lastCount ?? -1, lastMode ?? -1);
  return at > floor ? at : floor + 1;
}

export function changeStock541(
  base: Source541,
  change: Change541,
  at: number,
  holdPresentations = false,
): Stock541 {
  if (!Number.isSafeInteger(at) || at < 0) {
    throw new Error('La hora del cambio no es válida.');
  }

  let modes: [number, Mode541][] = base.stock.modes.map((entry) => [
    entry[0],
    entry[1],
  ]);
  let counts: [number, string, number][] = base.stock.counts.map((entry) => [
    entry[0],
    entry[1],
    entry[2],
  ]);
  let bought: string[] = base.stock.bought.slice();

  // Marks carry no time, so only counts and modes need a place on the timeline.
  let stamp = at;
  if (change.kind === 'mode' || change.kind === 'count') {
    modes = trimFuture541(modes, at);
    counts = trimFuture541(counts, at, (entry) =>
      holdPresentations ? isPresentationKey541(entry[1]) : false,
    );
    stamp = stampAfter541(modes, counts, at);
    if (!Number.isSafeInteger(stamp)) {
      throw new Error('La hora del cambio no es válida.');
    }
  }

  if (change.kind === 'mode') {
    if (
      change.mode !== 'Al entregar' &&
      change.mode !== 'Al marcar listo' &&
      change.mode !== 'Manual'
    ) {
      throw new Error('El modo de descuento no es válido.');
    }
    modes.push([stamp, change.mode]);
    modes = normalizeModes541(modes);
  } else if (change.kind === 'count') {
    if (!Array.isArray(change.values) || change.values.length === 0) {
      throw new Error('No hay cantidades para guardar en el recuento.');
    }

    const knownRows = buildView541(base, { from: '', to: '' }).rows;
    const knownKeys = new Set<string>();
    for (const row of knownRows) knownKeys.add(row.key);

    const seen = new Set<string>();
    const incoming: [number, string, number][] = [];

    for (const value of change.values) {
      const key = value.key;
      const total = value.total;

      if (typeof key !== 'string' || key.length === 0) {
        throw new Error('El insumo del recuento no es válido.');
      }
      if (seen.has(key)) {
        throw new Error('El recuento tiene un insumo duplicado.');
      }
      seen.add(key);

      if (holdPresentations && isPresentationKey541(key)) {
        throw new Error(
          'Las existencias con presentación están en pausa. No se guardaron cambios.',
        );
      }

      if (!knownKeys.has(key)) {
        throw new Error('El insumo del recuento no existe en el estante.');
      }

      if (!Number.isSafeInteger(total) || total < 0) {
        throw new Error('La cantidad contada no es válida.');
      }

      for (const entry of counts) {
        if (entry[0] === stamp && entry[1] === key) {
          throw new Error('Ya existe un recuento de ese insumo en ese instante.');
        }
      }

      incoming.push([stamp, key, total]);
    }

    counts.push(...incoming);
    counts = normalizeCounts541(counts);
    counts = compactCounts541(counts, base.orders, holdPresentations);
    counts = normalizeCounts541(counts);
  } else if (change.kind === 'mark') {
    const token = change.token;
    if (typeof token !== 'string' || !/^[0-9a-f]{16}$/.test(token)) {
      throw new Error('La marca del insumo no es válida.');
    }
    if (typeof change.on !== 'boolean') {
      throw new Error('La marca del insumo no es válida.');
    }

    const aliases = sourceAliasIndex541(base);
    const viewRows = buildView541(base, { from: '', to: '' }).rows;
    let matchedRow = viewRows.find((row) => row.token === token);
    if (matchedRow === undefined) {
      matchedRow = viewRows.find((row) =>
        equivalentTokens541(row.key, row.orders, row.need, aliases).includes(token),
      );
    }
    const canonicalToken = matchedRow?.token ?? token;
    const equivalentSet = new Set<string>(
      matchedRow === undefined
        ? [token]
        : equivalentTokens541(
            matchedRow.key,
            matchedRow.orders,
            matchedRow.need,
            aliases,
          ),
    );
    equivalentSet.add(canonicalToken);

    if (change.on) {
      // Marcar con la clave antigua o canónica deja una sola marca viva; las
      // equivalencias previas que cubren la misma lista/need no se duplican.
      const hadCanonical = bought.includes(canonicalToken);
      bought = bought.filter(
        (item) =>
          !equivalentSet.has(item) ||
          (hadCanonical && item === canonicalToken),
      );
      if (!bought.includes(canonicalToken)) {
        bought.push(canonicalToken);
      }
    } else {
      // Desmarcar retira también las marcas equivalentes aplicables para que
      // un token heredado no haga reaparecer la compra.
      bought = bought.filter((item) => !equivalentSet.has(item));
    }

    if (bought.length > 180) {
      bought = bought.slice(bought.length - 180);
    }
  } else {
    throw new Error('El cambio de existencias no es válido.');
  }

  const next: Stock541 = {
    v: 1,
    modes,
    counts,
    bought,
  };

  try {
    encodeStock541(next);
  } catch {
    throw new Error('No se pudo validar el estado de existencias.');
  }

  return next;
}
