import { encodeStock541 } from '../../../shared/src/domain/shelf117';
import type { Mode541, Stock541 } from '../../../shared/src/domain/shelf117';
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

interface ItemInfo541 {
  key: string;
  name: string;
  unit: string;
  pack: number;
  active: boolean;
}

interface ParsedOrder541 {
  order: OrderRecord;
  index: number;
  qtyByKey: Map<string, number>;
  packByKey: Map<string, number>;
  nameByKey: Map<string, string>;
}

interface SnapshotInfo541 {
  name: string;
  pack: number;
}

const NAME_COLLATOR = new Intl.Collator('es', { sensitivity: 'base' });
const ORDER_COLLATOR = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

function comparePlain(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function splitKey541(key: string): { materialId: string; recipeUnit: string } {
  const pos = key.indexOf('|');
  if (pos < 0) return { materialId: key, recipeUnit: '' };
  return {
    materialId: key.slice(0, pos),
    recipeUnit: key.slice(pos + 1),
  };
}

function parseItem541(item: MaterialRecord): ItemInfo541 | null {
  if (item.id.length === 0 || item.recipeUnit.length === 0) return null;

  const name = item.name.length > 0 ? item.name : item.id;
  const pack = item.unitsPerPackage > 0 ? item.unitsPerPackage : 1;

  return {
    key: item.id + '|' + item.recipeUnit,
    name,
    unit: item.recipeUnit,
    pack,
    active: item.active,
  };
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

function parseOrder541(order: OrderRecord, index: number): ParsedOrder541 {
  const qtyByKey = new Map<string, number>();
  const packByKey = new Map<string, number>();
  const nameByKey = new Map<string, string>();

  const original: Ingredient545[] = order.lines.filter(isMaterialLine541).map((line) => ({
    materialId: line.materialId,
    name: line.name,
    recipeUnit: line.recipeUnit,
    qty: line.qty,
    measure: line.measure,
    unitsPerPackage: line.unitsPerPackage,
  }));

  const ingredients: Ingredient545[] = original.map((line) => ({
    materialId: line.materialId,
    name: line.name,
    recipeUnit: line.recipeUnit,
    qty: line.qty,
    measure: line.measure,
    unitsPerPackage: line.unitsPerPackage,
  }));
  const extras = readBooking117(order.fields?.booking117)?.extras ?? [];
  for (const extra of extras) {
    if (extra.kind === 'same') {
      for (const line of original) {
        ingredients.push({
          materialId: line.materialId,
          name: line.name,
          recipeUnit: line.recipeUnit,
          qty: line.qty,
          measure: line.measure,
          unitsPerPackage: line.unitsPerPackage,
        });
      }
    } else if (extra.kind === 'model') {
      for (const line of extra.lines) {
        ingredients.push({
          materialId: line.materialId,
          name: line.name,
          recipeUnit: line.recipeUnit,
          qty: line.qty,
          measure: line.measure,
          unitsPerPackage: line.unitsPerPackage,
        });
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
    const key = line.materialId + '|' + line.recipeUnit;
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
    if (!packByKey.has(key)) {
      packByKey.set(key, pack);
    }
  }

  return {
    order,
    index,
    qtyByKey,
    packByKey,
    nameByKey,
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

function buildView541(source: Source541, range: Range541): View541 {
  const stock = source.stock;

  const itemByKey = new Map<string, ItemInfo541>();
  for (const material of source.items) {
    if (!material) continue;
    const info = parseItem541(material);
    if (info === null) continue;
    const previous = itemByKey.get(info.key);
    if (previous === undefined || (!previous.active && info.active)) {
      itemByKey.set(info.key, info);
    }
  }

  const parsedOrders: ParsedOrder541[] = [];
  for (let index = 0; index < source.orders.length; index += 1) {
    const order = source.orders[index];
    if (!order) continue;
    if (order.practice) continue;
    parsedOrders.push(parseOrder541(order, index));
  }

  const mode = modeAt541(stock.modes, Number.POSITIVE_INFINITY);

  const orderSnapshotByKey = new Map<string, SnapshotInfo541>();
  for (const parsed of parsedOrders) {
    for (const [key, name] of parsed.nameByKey) {
      if (!orderSnapshotByKey.has(key)) {
        orderSnapshotByKey.set(key, {
          name,
          pack: parsed.packByKey.get(key) ?? 1,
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
    events.push({
      kind: 0,
      time: entry[0],
      index: i,
      key: entry[1],
      value: entry[2],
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
    if (a.kind === 0 && b.kind === 0) return a.index - b.index;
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
    if (info.active) rowKeys.add(info.key);
  }
  for (const entry of stock.counts) {
    const key = entry[1];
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

  const makeTaken = (parsed: ParsedOrder541): { key: string; name: string; unit: string; qty: number }[] => {
    const orderTaken = takenByOrder.get(parsed.order.id);
    const list: { key: string; name: string; unit: string; qty: number }[] = [];
    if (orderTaken === undefined) return list;

    for (const [key, qty] of orderTaken) {
      if (qty <= 0) continue;
      const info = itemByKey.get(key);
      const snapshot = orderSnapshotByKey.get(key);
      const parts = splitKey541(key);
      const name =
        info?.name ??
        snapshot?.name ??
        parsed.nameByKey.get(key) ??
        parts.materialId;
      const unit = info?.unit ?? parts.recipeUnit;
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
      const info = itemByKey.get(key);
      const snapshot = orderSnapshotByKey.get(key);
      const parts = splitKey541(key);
      const name =
        info?.name ??
        snapshot?.name ??
        parsed.nameByKey.get(key) ??
        parts.materialId;
      const unit = info?.unit ?? parts.recipeUnit;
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
  const rowTokenSet = new Set<string>();

  for (const key of rowKeys) {
    const info = itemByKey.get(key);
    const snapshot = orderSnapshotByKey.get(key);
    const parts = splitKey541(key);

    const name = info?.name ?? snapshot?.name ?? parts.materialId ?? key;
    const unit = info?.unit ?? parts.recipeUnit;
    const pack = info?.pack ?? snapshot?.pack ?? 1;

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
    rowTokenSet.add(token);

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
    if (seenBought.has(token)) continue;
    if (rowTokenSet.has(token)) {
      seenBought.add(token);
      bought.push(token);
    }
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
): [number, string, number][] {
  if (counts.length <= 1) return counts;

  const transitions = transitionTimes541(orders);
  const groups = new Map<
    string,
    { entry: [number, string, number]; index: number }[]
  >();

  for (let index = 0; index < counts.length; index += 1) {
    const entry = counts[index];
    if (!entry) continue;
    const key = entry[1];
    const item = { entry, index };
    const existing = groups.get(key);
    if (existing === undefined) {
      groups.set(key, [item]);
    } else {
      existing.push(item);
    }
  }

  const keep = new Set<number>();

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
): number | null {
  let last: number | null = null;
  for (const entry of entries) {
    const timestamp = entry[0];
    if (typeof timestamp === 'number') {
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
 * non-decreasing as the codec requires. Input must already be sorted by time.
 */
function trimFuture541<T extends [number, ...unknown[]]>(
  entries: readonly T[],
  now: number,
): T[] {
  const limit = now + FUTURE_TRIM_MS_541;
  let previous = -1;
  return entries.map((entry) => {
    let timestamp = entry[0];
    if (timestamp > limit) timestamp = Math.max(now, previous);
    previous = timestamp;
    return (timestamp === entry[0] ? [...entry] : [timestamp, ...entry.slice(1)]) as T;
  });
}

/**
 * Time to stamp a new count or mode with. Device clocks differ, so a change is
 * never refused for being "before" the last movement: it is placed right after
 * it instead (M3 of the Web v1.17 review).
 *
 * Cap: callers run `trimFuture541` first, so no stored movement sits past
 * `at + FUTURE_TRIM_MS_541`. The stamp is therefore at most
 * `at + FUTURE_TRIM_MS_541 + 1`. Chaining on a future floor cannot climb past
 * that: the next change trims the movement that sits 1 ms over the limit back
 * to "now" before stamping again. The shelf keeps the server's 6 h margin on
 * purpose, so one phone ahead by up to 6 h still orders the shelf like the
 * server does.
 */
function stampAfter541(
  modes: readonly [number, Mode541][],
  counts: readonly [number, string, number][],
  at: number,
): number {
  const lastCount = lastTimestamp541(counts);
  const lastMode = lastTimestamp541(modes);
  const floor = Math.max(lastCount ?? -1, lastMode ?? -1);
  return at > floor ? at : floor + 1;
}

export function changeStock541(
  base: Source541,
  change: Change541,
  at: number,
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
    counts = trimFuture541(counts, at);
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
    counts = compactCounts541(counts, base.orders);
    counts = normalizeCounts541(counts);
  } else if (change.kind === 'mark') {
    const token = change.token;
    if (typeof token !== 'string' || !/^[0-9a-f]{16}$/.test(token)) {
      throw new Error('La marca del insumo no es válida.');
    }
    if (typeof change.on !== 'boolean') {
      throw new Error('La marca del insumo no es válida.');
    }

    if (change.on) {
      if (!bought.includes(token)) {
        bought.push(token);
      }
    } else {
      bought = bought.filter((item) => item !== token);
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
