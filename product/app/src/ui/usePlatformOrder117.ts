import { useEffect, useMemo, useRef, useState } from 'react';
import type { Port117 } from '../quote/saveEditor117';
import type { Catalog117 } from '../quote/openEditor117';
import { pricedSize117 } from '../../../shared/src/domain/bouquet-size117';
import { readDeliveryRules, shownShifts } from '../../../shared/src/domain/delivery';
import type { QuoteSnapshotLine } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { Fields } from '../../../shared/src/protocol/types';
import type { Permission } from '../../../shared/src/domain/accounts';
import { readOrders, type OrderRecord } from '../order/repository';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import {
  PLATFORM_MANUAL_SHIFT_ID_117,
  assessPlatformCapture117,
  findPlatformOrderMatch117,
  isActivePlatformOrderFields117,
  normalizePlatformBuyer117,
  parsePlatformAmount117,
  platformDeliveryWarnings117,
  platformOrderBuyer117 as platformOrderBuyerFields117,
  platformOrderFields117,
  platformOrderReference117,
  startPlatformDelivery117,
  type PlatformAssessment117,
  type PlatformCapture117,
  type PlatformDeliveryRules117,
  type PlatformOrderIdentity117,
  type PlatformOrderMatch117,
} from '../../../shared/src/domain/platform-order117';

export {
  assessPlatformCapture117,
  findPlatformOrderMatch117,
  normalizePlatformBuyer117,
  normalizePlatformReference117,
  parsePlatformAmount117,
  parsePlatformFee117,
  platformOrderFields117,
} from '../../../shared/src/domain/platform-order117';

export {
  normalizePlatformBuyer117 as normalizePlatformText117,
} from '../../../shared/src/domain/platform-order117';

export {
  normalizePlatformReference117 as normalizePlatformFolio117,
} from '../../../shared/src/domain/platform-order117';

/* -------------------------------------------------------------------------- */
/* Recetas de plataforma y presentación                                        */
/* -------------------------------------------------------------------------- */

type AnyRecord = Record<string, unknown>;

function asRecord117(value: unknown): AnyRecord {
  return value !== null && typeof value === 'object' ? (value as AnyRecord) : {};
}

function text117(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function errorMessage117(error: unknown, depth = 0): string | null {
  if (depth > 3) return null;
  if (error instanceof Error) {
    if (error.message.trim() !== '') return error.message.trim();
    const cause = (error as Error & { cause?: unknown }).cause;
    if (cause !== undefined) return errorMessage117(cause, depth + 1);
    return null;
  }
  if (typeof error === 'string') return error.trim() !== '' ? error.trim() : null;
  if (error !== null && typeof error === 'object') {
    const record = error as AnyRecord;
    for (const key of ['message', 'reason', 'detail', 'details', 'error']) {
      const value = record[key];
      if (typeof value === 'string' && value.trim() !== '') return value.trim();
      if (Array.isArray(value)) {
        const parts = value
          .map((entry) => (typeof entry === 'string' ? entry.trim() : errorMessage117(entry, depth + 1) ?? ''))
          .filter((entry) => entry !== '');
        if (parts.length > 0) return parts.join(' · ');
      }
      if (value !== null && typeof value === 'object') {
        const nested = errorMessage117(value, depth + 1);
        if (nested !== null) return nested;
      }
    }
    if ('cause' in record) return errorMessage117(record.cause, depth + 1);
  }
  return null;
}

export type PlatformRecipeLine117 = {
  id: string;
  name: string;
  qty: string;
  detail: string;
};

export type PlatformRecipe117 = {
  id: string;
  modelId: string;
  sizeId: string | null;
  name: string;
  size: string;
  amountCents: number;
  lines: PlatformRecipeLine117[];
  /** Snapshot lines priced for the chosen presentation, frozen into the order. */
  snapshotLines: readonly QuoteSnapshotLine[];
};

/** Recetas elegibles: ramos activos con presentación vendible del catálogo del taller. */
export function platformRecipes117(ctx: Catalog117): PlatformRecipe117[] {
  try {
    const data = ctx.data;
    const recipes: PlatformRecipe117[] = [];
    for (const rawBouquet of data.bouquets) {
      const bouquet = asRecord117(rawBouquet);
      if (bouquet.active !== true) continue;
      const modelId = text117(bouquet.id);
      const name = text117(bouquet.name);
      if (!modelId || !name || !Array.isArray(bouquet.sizes)) continue;
      const seen = new Set<string>();
      for (const rawSize of bouquet.sizes) {
        const size = asRecord117(rawSize);
        const sizeId = typeof size.id === 'string' && size.id !== '' ? size.id : null;
        if (sizeId === null || seen.has(sizeId)) continue;
        const id = `${modelId}:${sizeId}`;
        seen.add(id);
        let priced: ReturnType<typeof pricedSize117> = null;
        try {
          priced = pricedSize117(
            rawBouquet as Parameters<typeof pricedSize117>[0],
            sizeId,
            data.supplies,
            data.factors,
            data.season,
          );
        } catch {
          priced = null;
        }
        const pricedRecord = asRecord117(priced);
        const rawLines = Array.isArray(pricedRecord.lines) ? pricedRecord.lines : [];
        const snapshotLines = rawLines.map((rawLine) => ({ ...asRecord117(rawLine) })) as unknown as QuoteSnapshotLine[];
        const lines: PlatformRecipeLine117[] = rawLines.map((rawLine, index) => {
          const line = asRecord117(rawLine);
          const lineName = [text117(line.name), text117(line.colorLabel).trim()]
            .filter((part, position, all) => part !== '' && all.indexOf(part) === position)
            .join(' · ');
          const detail = [
            text117(line.presentationLabel).trim(),
            text117(line.presentationSize).trim(),
            text117(line.recipeUnit).trim(),
          ].filter(Boolean).join(' · ');
          return {
            id: `row-${index + 1}`,
            name: lineName || 'Concepto',
            qty: line.qty !== undefined && line.qty !== null ? String(line.qty) : '',
            detail,
          };
        });
        const price = pricedRecord.priceCents;
        recipes.push({
          id,
          modelId,
          sizeId,
          name,
          size: text117(size.label),
          amountCents: typeof price === 'number' && Number.isSafeInteger(price) && price > 0 ? price : 0,
          lines,
          snapshotLines,
        });
      }
    }
    return recipes;
  } catch {
    return [];
  }
}

export function formatPlatformAmount117(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents <= 0) return '';
  return (cents / 100).toFixed(2).replace(/\.00$/, '');
}

export function centsToPlatformInput117(cents: number): string {
  return Number.isFinite(cents) ? (cents / 100).toFixed(2) : '';
}

/* -------------------------------------------------------------------------- */
/* Pedido de plataforma (#94 · E-094) sobre el dominio compartido              */
/* -------------------------------------------------------------------------- */

export type PlatformDeliveryForm117 = {
  /** The v1.17 form names the external reference `externalId`. */
  externalId: string;
  buyer: string;
  job: string;
  driver: string;
  surprise: boolean;
  day: string;
  ship: boolean;
  pickup: string;
  shift: string;
  zone: string;
  fee: string;
  addr: string;
  details: string;
  dest: string;
  phone: string;
  card: string;
  reason: string;
};

export function platformOrderFolio117(order: OrderRecord): string {
  return platformOrderReference117(order.fields);
}

export function platformOrderBuyer117(order: OrderRecord): string {
  return platformOrderBuyerFields117(order.fields);
}

export function platformOrderIsActive117(order: OrderRecord): boolean {
  return isActivePlatformOrderFields117(order.fields, false);
}

export type PlatformDuplicateOrder117 = {
  id: string;
  folio: string;
  buyer: string;
  name: string;
  delivery: string;
  day: string;
  totalCents: number;
  externalId: string;
};

export type PlatformDuplicateCandidate117 = {
  externalId?: string;
  reference?: string;
  day?: string;
  deliveryDate?: string;
  buyer: string;
  totalCents: number;
};

export type PlatformDuplicate117 = {
  kind: 'exact' | 'generic';
  order: PlatformDuplicateOrder117;
};

export function platformDuplicateOrder117(order: OrderRecord): PlatformDuplicateOrder117 {
  const ship = order.modality === 'envio';
  const buyer = platformOrderBuyerFields117(order.fields);
  const externalId = platformOrderReference117(order.fields);
  return {
    id: order.id,
    folio: order.folio,
    buyer: buyer || 'Sin cliente',
    name: order.description,
    delivery: ship ? 'A domicilio' : 'Recoge en tienda',
    day: order.deliveryDate,
    totalCents: order.totalCents,
    externalId,
  };
}

function duplicateFromSaved117(order: PlatformOrderSaved117): PlatformDuplicateOrder117 {
  return {
    id: order.id,
    folio: order.folio,
    buyer: order.buyer || 'Sin cliente',
    name: order.name,
    delivery: order.delivery,
    day: order.day,
    totalCents: order.totalCents,
    externalId: order.externalId,
  };
}

function duplicateFromMatch117(match: PlatformOrderMatch117<OrderRecord>): PlatformDuplicate117 {
  return {
    kind: match.kind === 'exact' ? 'exact' : 'generic',
    order: platformDuplicateOrder117(match.order),
  };
}

/** Compatibility wrapper over the shared matcher: exact active reference first, generic second. */
export function findPlatformDuplicate117(
  orders: readonly OrderRecord[],
  candidate: PlatformDuplicateCandidate117,
): { kind: 'exact' | 'generic'; order: OrderRecord } | null {
  const match = findPlatformOrderMatch117(orders, {
    reference: candidate.reference ?? candidate.externalId ?? '',
    buyer: candidate.buyer,
    deliveryDate: candidate.deliveryDate ?? candidate.day ?? '',
    totalCents: candidate.totalCents,
  });
  if (match === null) return null;
  return { kind: match.kind === 'exact' ? 'exact' : 'generic', order: match.order };
}

export type PlatformOrderCreateInput117 = {
  capture: PlatformCapture117;
  assessment?: PlatformAssessment117;
  rules?: PlatformDeliveryRules117;
};

export type PlatformOrderSaved117 = {
  id: string;
  folio: string;
  buyer: string;
  name: string;
  delivery: string;
  day: string;
  totalCents: number;
  itemsCents: number;
  shippingCents: number;
  paidCents: number;
  balanceCents: number;
  externalId: string;
  origin: 'plataforma';
  order: OrderRecord;
};

export type PlatformOrderCreateResult117 =
  | { kind: 'created'; order: PlatformOrderSaved117 }
  | { kind: 'existing'; order: PlatformOrderSaved117 };

/** Typed port of the flow. The single adapter lives at the bottom of this file. */
export type PlatformOrderPort117 = {
  current: () => boolean;
  now: () => string;
  newId: () => string;
  listOrders: () => Promise<readonly OrderRecord[]>;
  loadRules: () => Promise<PlatformDeliveryRules117>;
  createOrder: (input: PlatformOrderCreateInput117) => Promise<PlatformOrderCreateResult117>;
};

export type PlatformOrderService117 = PlatformOrderPort117;

export type PlatformOrderProps117 = {
  port: Port117 | PlatformOrderPort117;
  ctx: Catalog117;
  platformPort?: PlatformOrderPort117;
  service?: PlatformOrderPort117;
  photos?: unknown;
  current?: () => boolean;
  canWrite?: (permission: Permission | null) => boolean;
  close?: () => void;
  onClose?: () => void;
  onOpenOrder?: (id: string) => void;
  onSaved?: (order: PlatformOrderSaved117) => void;
};

export function isPlatformOrderPort117(value: unknown): value is PlatformOrderPort117 {
  const candidate = asRecord117(value);
  return typeof candidate.current === 'function'
    && typeof candidate.now === 'function'
    && typeof candidate.newId === 'function'
    && typeof candidate.listOrders === 'function'
    && typeof candidate.loadRules === 'function'
    && typeof candidate.createOrder === 'function';
}

/** Same delivery rules used by the Worker: the current setting and the same fallbacks. */
export function readPlatformRules117(
  records: readonly { entity?: string; id?: string; deleted?: boolean; fields?: Fields }[],
): PlatformDeliveryRules117 {
  const settings = records.filter((record) => record.entity === 'setting' && !record.deleted);
  const chosen = settings.find((record) => record.id === SETTING_ID)
    ?? settings.find((record) => {
      const fields = asRecord117(record.fields);
      return 'shifts' in fields || 'zones' in fields || 'noDeliveryDates' in fields;
    })
    ?? settings[0];
  const raw = asRecord117(chosen?.fields);
  const ruleFields: AnyRecord = { ...raw };
  for (const key of ['shifts', 'zones', 'noDeliveryDates']) {
    if (Array.isArray(ruleFields[key])) ruleFields[key] = JSON.stringify(ruleFields[key]);
  }
  const source = (chosen !== undefined ? ruleFields : SEED_SETTINGS) as Fields;
  const delivery = readDeliveryRules(source);
  const leadRaw = chosen !== undefined
    ? (ruleFields.leadTimeHours ?? ruleFields.leadHours ?? ruleFields.deliveryLeadHours)
    : SEED_SETTINGS.leadTimeHours;
  const leadHours = typeof leadRaw === 'number' && Number.isInteger(leadRaw) && leadRaw >= 0
    ? leadRaw
    : Number((SEED_SETTINGS.leadTimeHours as unknown) ?? 0);
  return { delivery, leadHours };
}

function startPlatformForm117(rules: PlatformDeliveryRules117, now: string): PlatformDeliveryForm117 {
  const start = startPlatformDelivery117(rules, now);
  return {
    externalId: '',
    buyer: '',
    job: '',
    driver: '',
    surprise: false,
    day: start.day,
    ship: start.ship,
    pickup: start.pickup,
    shift: start.shift,
    zone: start.zone,
    fee: start.fee,
    addr: start.addr,
    details: start.details,
    dest: start.dest,
    phone: start.phone ?? '',
    card: start.card,
    reason: start.reason,
  };
}

function platformCapture117(
  recipe: PlatformRecipe117 | null,
  amount: string,
  form: PlatformDeliveryForm117,
): PlatformCapture117 {
  return {
    description: recipe?.name ?? '',
    lines: recipe?.snapshotLines ?? [],
    ...(recipe !== null ? { modelId: recipe.modelId } : {}),
    amount,
    buyer: form.buyer,
    reference: form.externalId ?? '',
    day: form.day,
    ship: form.ship === true,
    pickup: form.pickup,
    shift: form.shift,
    zone: form.zone,
    fee: form.fee,
    addr: form.addr,
    details: form.details,
    dest: form.dest,
    phone: form.phone ?? '',
    card: form.card,
    reason: form.reason,
  };
}

function validCalendarDay117(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function previewShiftId117(rules: PlatformDeliveryRules117, label: string): string | null {
  const wanted = normalizePlatformBuyer117(label);
  if (!wanted) return null;
  const active = shownShifts(rules.delivery.shifts).filter((shift) => !shift.off);
  return active.find((shift) => normalizePlatformBuyer117(shift.label) === wanted)?.id ?? PLATFORM_MANUAL_SHIFT_ID_117;
}

function previewZoneId117(rules: PlatformDeliveryRules117, name: string): string | null {
  const wanted = normalizePlatformBuyer117(name);
  if (!wanted) return null;
  return rules.delivery.zones.find((zone) => normalizePlatformBuyer117(zone.name) === wanted)?.id ?? null;
}

/** Live delivery warnings for the form; the final assessment still comes from assessPlatformCapture117. */
function previewWarnings117(
  form: PlatformDeliveryForm117,
  rules: PlatformDeliveryRules117,
  now: string,
): string[] {
  if (!validCalendarDay117(form.day)) return [];
  const shipping = form.ship === true;
  const shiftId = shipping ? previewShiftId117(rules, form.shift) : null;
  const zoneId = shipping ? previewZoneId117(rules, form.zone) : null;
  return platformDeliveryWarnings117(
    {
      modality: shipping ? 'envio' : 'recoleccion',
      deliveryDate: form.day,
      shiftId,
      zoneId,
    },
    rules,
    now,
  );
}

function parseSnapshotLines117(raw: unknown): QuoteSnapshotLine[] {
  if (Array.isArray(raw)) return raw as QuoteSnapshotLine[];
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuoteSnapshotLine[]) : [];
  } catch {
    return [];
  }
}

function parseStateHistory117(raw: unknown): OrderRecord['stateHistory'] {
  if (Array.isArray(raw)) return raw as OrderRecord['stateHistory'];
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OrderRecord['stateHistory']) : [];
  } catch {
    return [];
  }
}

function numberField117(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const converted = Number(value);
  return Number.isFinite(converted) ? converted : 0;
}

function optionalText117(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

export function platformOrderRecord117(fields: Fields, id: string, pending = false): OrderRecord {
  const folio = text117(fields.folio);
  return {
    id,
    quoteId: typeof fields.quoteId === 'string' ? fields.quoteId : '',
    clientId: optionalText117(fields.clientId),
    modelId: optionalText117(fields.modelId),
    origin: 'plataforma',
    description: text117(fields.description),
    folio,
    folioReview: fields.folioReview === true,
    itemsCents: numberField117(fields.itemsCents),
    shippingCents: numberField117(fields.shippingCents),
    totalCents: numberField117(fields.totalCents),
    state: (text117(fields.state) || 'confirmado') as OrderRecord['state'],
    stateHistory: parseStateHistory117(fields.stateHistory),
    modality: (fields.modality === 'envio' ? 'envio' : 'recoleccion') as OrderRecord['modality'],
    deliveryDate: text117(fields.deliveryDate),
    shiftId: optionalText117(fields.shiftId),
    deliveryTime: optionalText117(fields.deliveryTime),
    createdAt: text117(fields.createdAt),
    createdBy: text117(fields.createdBy),
    pending,
    practice: false,
    lines: parseSnapshotLines117(fields.lines),
    fields,
  };
}

export function platformSaved117(record: OrderRecord, _input?: PlatformOrderCreateInput117): PlatformOrderSaved117 {
  const ship = record.modality === 'envio';
  return {
    id: record.id,
    folio: record.folio,
    buyer: platformOrderBuyerFields117(record.fields) || record.description,
    name: record.description,
    delivery: ship ? 'A domicilio' : 'Recoge en tienda',
    day: record.deliveryDate,
    totalCents: record.totalCents,
    itemsCents: record.itemsCents,
    shippingCents: record.shippingCents,
    paidCents: 0,
    balanceCents: record.totalCents,
    externalId: platformOrderReference117(record.fields),
    origin: 'plataforma',
    order: record,
  };
}

/* -------------------------------------------------------------------------- */
/* Adaptador único (UI + port tipado, sobre dominio compartido)                */
/* -------------------------------------------------------------------------- */

type EngineCreateResult117 = {
  opId?: string;
  fields?: Fields;
  record?: { fields?: Fields };
};

type EngineCreate117 = {
  create?: (
    entity: 'order',
    entityId: string,
    fields: Fields,
    assert?: () => void | Promise<void>,
    current?: () => void | Promise<void>,
    staged?: ReadonlyMap<string, string>,
  ) => Promise<EngineCreateResult117 | undefined | null>;
};

function fieldsFromEngineResult117(result: EngineCreateResult117 | undefined | null): Fields | null {
  if (result === undefined || result === null || typeof result !== 'object') return null;
  if (result.fields !== undefined && result.fields !== null && typeof result.fields === 'object') return result.fields;
  const nested = result.record?.fields;
  if (nested !== undefined && nested !== null && typeof nested === 'object') return nested;
  return null;
}

type PlatformAdapterGuard117 = {
  allowed?: () => boolean;
};

export function createPlatformOrderPort117(
  port: Port117,
  ctx: Catalog117,
  guard?: PlatformAdapterGuard117,
): PlatformOrderPort117 {
  const deps = port.deps;
  const alive = (): boolean => {
    try {
      return port.current(ctx);
    } catch {
      return false;
    }
  };
  const allowed = (): boolean => {
    try {
      return guard?.allowed ? guard.allowed() : true;
    } catch {
      return false;
    }
  };
  const ensureAllowed = (): void => {
    if (!allowed()) throw new Error(NO_PEDIDOS_PERMISSION117);
    if (!alive()) throw new Error('La sesión cambió.');
  };
  const readAllOrders = async (): Promise<OrderRecord[]> => {
    ensureAllowed();
    const records = ((await deps.store.listRecords()) ?? []) as unknown as {
      id?: string;
      entity?: string;
      deleted?: boolean;
      fields?: Fields;
    }[];
    ensureAllowed();
    return readOrders(records as unknown as Parameters<typeof readOrders>[0], [], null).orders;
  };
  const readRules = async (): Promise<PlatformDeliveryRules117> => {
    ensureAllowed();
    const records = ((await deps.store.listRecords()) ?? []) as unknown as Parameters<typeof readPlatformRules117>[0];
    ensureAllowed();
    return readPlatformRules117(records);
  };
  return {
    current: alive,
    now: () => deps.now(),
    newId: () => deps.newId(),
    async listOrders(): Promise<readonly OrderRecord[]> {
      return readAllOrders();
    },
    async loadRules(): Promise<PlatformDeliveryRules117> {
      return readRules();
    },
    async createOrder(input: PlatformOrderCreateInput117): Promise<PlatformOrderCreateResult117> {
      ensureAllowed();
      const rules = input.rules ?? await readRules();
      ensureAllowed();
      const capture = input.capture;
      const assessment = input.assessment ?? assessPlatformCapture117(capture, rules, deps.now());
      if (assessment.error !== '') throw new Error(assessment.error);
      const identity: PlatformOrderIdentity117 = {
        reference: assessment.reference,
        buyer: assessment.buyerName,
        deliveryDate: assessment.day,
        totalCents: assessment.totalCents,
      };
      const orders = await readAllOrders();
      const match = findPlatformOrderMatch117(orders, identity);
      if (match !== null && match.kind === 'exact') {
        ensureAllowed();
        return { kind: 'existing', order: platformSaved117(match.order) };
      }
      const id = deps.newId();
      const now = deps.now();
      const author = deps.author;
      const built = platformOrderFields117(capture, assessment, author, now);
      const engine = deps.engine as unknown as EngineCreate117;
      if (typeof engine.create !== 'function') {
        throw new Error('No se pudo guardar el pedido. Inténtalo de nuevo.');
      }
      const transactionGuard = (): void => {
        if (!allowed()) throw new Error(NO_PEDIDOS_PERMISSION117);
        if (!alive()) throw new Error('La sesión cambió.');
      };
      let operation: EngineCreateResult117 | undefined | null = undefined;
      try {
        operation = await engine.create('order', id, built, transactionGuard, transactionGuard);
      } catch (cause) {
        const message = errorMessage117(cause);
        throw cause instanceof Error ? cause : new Error(message ?? 'No se pudo guardar el pedido. Inténtalo de nuevo.');
      }
      ensureAllowed();
      let savedFields = fieldsFromEngineResult117(operation);
      const hasSavedFields = (): boolean => savedFields !== null
        && typeof savedFields.folio === 'string'
        && savedFields.folio !== '';
      if (!hasSavedFields()) {
        const getRecord = (deps.store as unknown as {
          getRecord?: (entity: string, recordId: string) => Promise<unknown>;
        }).getRecord;
        if (typeof getRecord === 'function') {
          try {
            const row = await getRecord.call(deps.store, 'order', id);
            ensureAllowed();
            const rowFields = row !== null && typeof row === 'object' ? (row as AnyRecord).fields : null;
            if (rowFields !== null && typeof rowFields === 'object') {
              savedFields = { ...(savedFields ?? built), ...(rowFields as Fields) };
            }
          } catch (cause) {
            if (cause instanceof Error && (cause.message === NO_PEDIDOS_PERMISSION117 || cause.message === 'La sesión cambió.')) {
              throw cause;
            }
          }
        }
      }
      if (!hasSavedFields()) {
        try {
          const records = ((await deps.store.listRecords()) ?? []) as unknown as {
            id?: string;
            entity?: string;
            deleted?: boolean;
            fields?: Fields;
          }[];
          ensureAllowed();
          const row = records.find((record) => record.entity === 'order' && record.id === id && record.deleted !== true);
          if (row !== undefined && row.fields !== null && typeof row.fields === 'object') {
            savedFields = { ...(savedFields ?? built), ...row.fields };
          }
        } catch (cause) {
          if (cause instanceof Error && (cause.message === NO_PEDIDOS_PERMISSION117 || cause.message === 'La sesión cambió.')) {
            throw cause;
          }
        }
      }
      ensureAllowed();
      const recordFields: Fields = { ...built, ...(savedFields ?? {}) };
      const record = platformOrderRecord117(recordFields, id);
      return { kind: 'created', order: platformSaved117(record) };
    },
  };
}

export function resolvePlatformOrderPort117(
  props: PlatformOrderProps117,
  permission?: () => boolean,
): PlatformOrderPort117 {
  if (props.service !== undefined) return props.service;
  if (props.platformPort !== undefined) return props.platformPort;
  if (isPlatformOrderPort117(props.port)) return props.port;
  return createPlatformOrderPort117(
    props.port as Port117,
    props.ctx,
    permission !== undefined ? { allowed: permission } : undefined,
  );
}

/* -------------------------------------------------------------------------- */
/* Hook del recorrido                                                         */
/* -------------------------------------------------------------------------- */

const MESSAGES117 = {
  rules: 'No se pudieron cargar las reglas de compra.',
  orders: 'No se pudieron revisar los pedidos del taller. Inténtalo de nuevo.',
  save: 'No se pudo guardar el pedido. Inténtalo de nuevo.',
  invalid: 'Revisa los datos del pedido.',
  notReady: 'El pedido aún no está listo.',
} as const;

const REASON_ERROR117 = 'Escribe el motivo de la excepción para continuar.';
const DELIVERY_ERROR117 = 'Completa la fecha y los datos de entrega.';
const REFERENCE_REQUIRED_ERROR117 = 'Falta el folio de la plataforma.';

export type PlatformOrderFocus117 = { id: string; nonce: number };

function isValidTime117(value: string): boolean {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function firstDeliveryField117(form: PlatformDeliveryForm117): string {
  if (!validCalendarDay117(form.day)) return 'b.day';
  if (form.ship) {
    if (!form.shift.trim()) return 'b.shift';
    if (!form.dest.trim()) return 'b.dest';
    if (!form.addr.trim()) return 'b.addr';
    if (!form.zone.trim()) return 'b.zone';
  } else if (!isValidTime117(form.pickup)) {
    return 'b.pickup';
  }
  return 'err';
}

function fieldForAssessError117(error: string, form: PlatformDeliveryForm117): string {
  if (error === DELIVERY_ERROR117) return firstDeliveryField117(form);
  if (error === REASON_ERROR117 || error.startsWith('El motivo de la excepción') || error.startsWith('El motivo del pedido')) {
    return error === REASON_ERROR117 ? 'b.reason' : (error.startsWith('El motivo del pedido') ? 'b.job' : 'b.reason');
  }
  if (error.startsWith('Completa la receta') || error.startsWith('Elige una receta') || error.startsWith('El nombre de la receta')) {
    return 'p.recipe';
  }
  if (error.startsWith('Falta el folio') || error.startsWith('El folio de la plataforma')) return 'b.externalId';
  if (error.startsWith('Revisa el costo del envío') || error.startsWith('El total excede')) return form.ship ? 'b.fee' : 'p.amount';
  if (error.startsWith('Revisa el importe de la plataforma')) return 'p.amount';
  if (error.startsWith('Indica quién encarga') || error.startsWith('El nombre de quien encarga')) return 'b.buyer';
  if (error.startsWith('El destinatario')) return 'b.dest';
  if (error.startsWith('El turno')) return 'b.shift';
  if (error.startsWith('La zona')) return 'b.zone';
  if (error.startsWith('El repartidor')) return 'b.driver';
  if (error.startsWith('La dirección')) return 'b.addr';
  if (error.startsWith('Los detalles')) return 'b.details';
  if (error.startsWith('La tarjeta')) return 'b.card';
  return 'err';
}

function messageForAssessError117(error: string): string {
  return error === 'El folio de la plataforma es obligatorio.' ? REFERENCE_REQUIRED_ERROR117 : error;
}

export function usePlatformOrder117(props: PlatformOrderProps117) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const port = useMemo(
    () => resolvePlatformOrderPort117(
      props,
      () => {
        const latest = propsRef.current;
        return latest.canWrite ? latest.canWrite('pedidos') : true;
      },
    ),
    [props.port, props.ctx, props.service, props.platformPort],
  );
  const portRef = useRef(port);
  portRef.current = port;

  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  const rulesRequestRef = useRef(0);
  const focusSeqRef = useRef(0);
  const autoAmountRef = useRef<string | null>(null);

  const [stage, setStage] = useState<'capture' | 'delivery'>('capture');
  const [recipeId, setRecipeId] = useState('');
  const [amount, setAmount] = useState('');
  const [deliveryState, setDeliveryState] = useState<PlatformDeliveryForm117 | null>(null);
  const [rules, setRulesState] = useState<PlatformDeliveryRules117 | null>(null);
  const [rulesLoading, setRulesLoading] = useState(true);
  const [rulesFailed, setRulesFailed] = useState(false);
  const [error, setError] = useState('');
  const [errorField, setErrorField] = useState('');
  const [focusTarget, setFocusTarget] = useState<PlatformOrderFocus117 | null>(null);
  const [duplicate, setDuplicate] = useState<PlatformDuplicate117 | null>(null);
  const [saved, setSaved] = useState<PlatformOrderSaved117 | null>(null);
  const [busy, setBusyState] = useState(false);

  const rulesRef = useRef<PlatformDeliveryRules117 | null>(null);
  const deliveryRef = useRef<PlatformDeliveryForm117 | null>(null);

  const setBusy = (next: boolean): void => {
    busyRef.current = next;
    if (mountedRef.current) setBusyState(next);
  };

  const requestFocus = (id: string): void => {
    focusSeqRef.current += 1;
    const next = { id, nonce: focusSeqRef.current };
    if (mountedRef.current) setFocusTarget(next);
  };

  const clearFailure = (): void => {
    if (mountedRef.current) {
      setError('');
      setErrorField('');
    }
  };

  const fail = (message: string, target = 'err'): void => {
    if (!mountedRef.current) return;
    setError(message);
    setErrorField(target === 'err' ? '' : target);
    requestFocus(target);
  };

  const canCaptureOrders = (): boolean => {
    try {
      const canWrite = propsRef.current.canWrite;
      return canWrite ? canWrite('pedidos') : true;
    } catch {
      return false;
    }
  };

  const recipes = useMemo(() => platformRecipes117(props.ctx), [props.ctx]);
  const recipe = recipes.find((entry) => entry.id === recipeId) ?? null;

  const reloadRules = async (): Promise<PlatformDeliveryRules117 | null> => {
    const request = rulesRequestRef.current + 1;
    rulesRequestRef.current = request;
    if (!mountedRef.current || !portRef.current.current()) return null;
    if (mountedRef.current) {
      setRulesLoading(true);
      setRulesFailed(false);
    }
    const portNow = portRef.current;
    try {
      const next = await portNow.loadRules();
      if (!mountedRef.current || request !== rulesRequestRef.current || !portNow.current()) return null;
      rulesRef.current = next;
      setRulesState(next);
      setRulesLoading(false);
      setRulesFailed(false);
      return next;
    } catch {
      if (!mountedRef.current || request !== rulesRequestRef.current || !portNow.current()) return null;
      setRulesLoading(false);
      setRulesFailed(true);
      return null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      rulesRequestRef.current += 1;
      busyRef.current = false;
    };
  }, []);

  useEffect(() => {
    void reloadRules();
    // El puerto tipado es la única dependencia: al cambiar de taller/sesión se releen las reglas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [port]);

  useEffect(() => {
    if (deliveryRef.current !== null || rulesRef.current === null) return;
    const next = startPlatformForm117(rulesRef.current, portRef.current.now());
    deliveryRef.current = next;
    setDeliveryState(next);
  }, [rules]);

  const delivery = deliveryState !== null ? deliveryState : deliveryRef.current;
  const amountCents = parsePlatformAmount117(amount) ?? 0;
  const activeRules = rules ?? rulesRef.current;
  const calc = useMemo(() => {
    if (delivery === null || activeRules === null) return null;
    try {
      return assessPlatformCapture117(
        platformCapture117(recipe, amount, delivery),
        activeRules,
        port.now(),
      );
    } catch {
      return null;
    }
  }, [delivery, recipe, amount, activeRules, port]);
  const warnings = useMemo(() => {
    if (delivery === null || activeRules === null) return [];
    if (calc !== null && calc.warnings.length > 0) return calc.warnings;
    try {
      return previewWarnings117(delivery, activeRules, port.now());
    } catch {
      return [];
    }
  }, [delivery, activeRules, calc, port]);
  const totalCents = calc !== null ? calc.totalCents : amountCents;

  const chooseRecipe = (id: string): void => {
    setRecipeId(id);
    const found = recipes.find((entry) => entry.id === id);
    if (found && (autoAmountRef.current === amount || amount.trim() === '')) {
      const nextAmount = formatPlatformAmount117(found.amountCents);
      autoAmountRef.current = nextAmount;
      setAmount(nextAmount);
    }
    clearFailure();
  };

  const changeAmount = (value: string): void => {
    autoAmountRef.current = null;
    setAmount(value);
    clearFailure();
  };

  const editDelivery = (patch: Partial<PlatformDeliveryForm117>): void => {
    const current = deliveryRef.current;
    if (current === null) return;
    const next: PlatformDeliveryForm117 = { ...current, ...patch };
    deliveryRef.current = next;
    setDeliveryState(next);
    if (duplicate !== null) setDuplicate(null);
    clearFailure();
  };

  const continueToDelivery = async (): Promise<void> => {
    if (busyRef.current || saved !== null) return;
    if (!mountedRef.current || !portRef.current.current()) return;
    if (!canCaptureOrders()) {
      fail(NO_PEDIDOS_PERMISSION117, 'err');
      return;
    }
    const selected = recipes.find((entry) => entry.id === recipeId);
    if (selected === null || selected === undefined) {
      fail('Elige una receta para el pedido de plataforma.', 'p.recipe');
      return;
    }
    const cents = parsePlatformAmount117(amount);
    if (cents === null || cents <= 0) {
      fail('Revisa el importe de la plataforma.', 'p.amount');
      return;
    }
    let currentRules = rulesRef.current;
    if (currentRules === null) {
      currentRules = await reloadRules();
      if (!mountedRef.current || !portRef.current.current()) return;
      if (!canCaptureOrders()) {
        fail(NO_PEDIDOS_PERMISSION117, 'err');
        return;
      }
      if (currentRules === null) {
        fail(MESSAGES117.rules, 'err');
        return;
      }
    }
    if (deliveryRef.current === null) {
      const next = {
        ...startPlatformForm117(currentRules, portRef.current.now()),
        job: '',
      };
      deliveryRef.current = next;
      setDeliveryState(next);
    }
    clearFailure();
    setDuplicate(null);
    setStage('delivery');
  };

  const save = async (allowGeneric = false): Promise<PlatformOrderCreateResult117 | null> => {
    if (busyRef.current || saved !== null) return null;
    if (!mountedRef.current || !portRef.current.current()) return null;
    if (!canCaptureOrders()) {
      fail(NO_PEDIDOS_PERMISSION117, 'err');
      return null;
    }
    const current = deliveryRef.current;
    const currentRules = rulesRef.current;
    const selected = recipes.find((entry) => entry.id === recipeId) ?? null;
    const cents = parsePlatformAmount117(amount);
    if (stage !== 'delivery' || current === null || currentRules === null || selected === null || cents === null || cents <= 0) {
      fail(MESSAGES117.notReady, stage === 'delivery' ? 'err' : 'p.recipe');
      return null;
    }
    const capture = platformCapture117(selected, amount, current);
    let assessment: PlatformAssessment117;
    try {
      assessment = assessPlatformCapture117(capture, currentRules, portRef.current.now());
    } catch {
      fail(MESSAGES117.invalid, 'err');
      return null;
    }
    if (assessment.error !== '') {
      fail(messageForAssessError117(assessment.error), fieldForAssessError117(assessment.error, current));
      return null;
    }

    setBusy(true);
    clearFailure();
    if (allowGeneric) setDuplicate(null);
    try {
      let orders: readonly OrderRecord[];
      try {
        orders = await portRef.current.listOrders();
      } catch (cause) {
        if (!mountedRef.current || !portRef.current.current()) return null;
        if (!canCaptureOrders()) {
          fail(NO_PEDIDOS_PERMISSION117, 'err');
          return null;
        }
        fail(errorMessage117(cause) ?? MESSAGES117.orders, 'err');
        return null;
      }
      if (!mountedRef.current || !portRef.current.current()) return null;
      if (!canCaptureOrders()) {
        fail(NO_PEDIDOS_PERMISSION117, 'err');
        return null;
      }

      const identity: PlatformOrderIdentity117 = {
        reference: assessment.reference,
        buyer: assessment.buyerName,
        deliveryDate: assessment.day,
        totalCents: assessment.totalCents,
      };
      const duplicateFound = findPlatformOrderMatch117(orders, identity);
      if (duplicateFound !== null) {
        const mapped = duplicateFromMatch117(duplicateFound);
        if (mapped.kind === 'exact' || !allowGeneric) {
          setDuplicate(mapped);
          return null;
        }
      }

      const result = await portRef.current.createOrder({
        capture,
        assessment,
        rules: currentRules,
      });
      if (!mountedRef.current || !portRef.current.current()) return null;
      if (!canCaptureOrders()) {
        fail(NO_PEDIDOS_PERMISSION117, 'err');
        return null;
      }
      if (result.kind === 'existing') {
        setDuplicate({ kind: 'exact', order: duplicateFromSaved117(result.order) });
        return result;
      }
      setDuplicate(null);
      setSaved(result.order);
      clearFailure();
      const callbacks = propsRef.current;
      try {
        if (callbacks.onSaved !== undefined) callbacks.onSaved(result.order);
        else if (callbacks.onOpenOrder !== undefined) callbacks.onOpenOrder(result.order.id);
      } catch {
        /* El pedido ya quedó guardado; un fallo del aviso no cambia el resultado. */
      }
      return result;
    } catch (cause) {
      if (!mountedRef.current) return null;
      const denied = !canCaptureOrders();
      if (!portRef.current.current() && !denied) return null;
      const message = errorMessage117(cause) ?? MESSAGES117.save;
      fail(denied ? NO_PEDIDOS_PERMISSION117 : message, 'err');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const openExisting = (id: string): void => {
    setDuplicate(null);
    const callbacks = propsRef.current;
    if (callbacks.onOpenOrder !== undefined) callbacks.onOpenOrder(id);
    else if (callbacks.close !== undefined) callbacks.close();
    else if (callbacks.onClose !== undefined) callbacks.onClose();
  };

  const correctFolio = (): void => {
    setDuplicate(null);
    clearFailure();
    requestFocus('b.externalId');
  };

  const goBack = (): void => {
    if (busyRef.current) return;
    if (duplicate !== null) {
      setDuplicate(null);
      clearFailure();
      return;
    }
    if (stage === 'delivery') {
      clearFailure();
      setStage('capture');
      return;
    }
    const callbacks = propsRef.current;
    if (callbacks.close !== undefined) callbacks.close();
    else if (callbacks.onClose !== undefined) callbacks.onClose();
  };

  return {
    stage,
    recipes,
    recipeId,
    recipe,
    amount,
    amountCents,
    delivery,
    rules,
    rulesLoading,
    rulesFailed,
    warnings,
    calc,
    totalCents,
    error,
    errorField,
    focusTarget,
    duplicate,
    saved,
    busy,
    chooseRecipe,
    changeAmount,
    editDelivery,
    continueToDelivery,
    save,
    confirmAnother: () => save(true),
    openExisting,
    correctFolio,
    goBack,
    retryRules: () => {
      void reloadRules().then((next) => {
        if (next === null && mountedRef.current && portRef.current.current()) fail(MESSAGES117.rules, 'err');
      });
    },
    requestFocus,
    clearFailure,
  };
}

export type UsePlatformOrder117 = ReturnType<typeof usePlatformOrder117>;
export type PlatformOrderHook117 = UsePlatformOrder117;
export default usePlatformOrder117;
