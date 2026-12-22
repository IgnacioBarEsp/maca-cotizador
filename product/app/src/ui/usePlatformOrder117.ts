import { useEffect, useMemo, useRef, useState } from 'react';
import type { Port117 } from '../quote/saveEditor117';
import type { Catalog117 } from '../quote/openEditor117';
import { pricedSize117 } from '../../../shared/src/domain/bouquet-size117';
import { readDeliveryRules, shownShifts } from '../../../shared/src/domain/delivery';
import type { QuoteSnapshotLine } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { Fields } from '../../../shared/src/protocol/types';
import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import type { Permission } from '../../../shared/src/domain/accounts';
import { readOrders, type OrderRecord } from '../order/repository';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import {
  PLATFORM_MANUAL_SHIFT_ID_117,
  assessPlatformCapture117,
  findPlatformOrderMatch117,
  isActivePlatformOrderFields117,
  isPlatformOrderFields117,
  normalizePlatformBuyer117,
  normalizePlatformReference117,
  parsePlatformAmount117,
  platformDeliveryWarnings117,
  platformExceptionReason117,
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
        const id = `${modelId}:${sizeId ?? ''}`;
        if (seen.has(id)) continue;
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
  /** Local projection queued in the outbox; false once read from the synced store. */
  pending: boolean;
  /** Exact operation acknowledgement that created this queued projection. */
  opId?: string;
  order: OrderRecord;
};

export type PlatformOrderCreateResult117 =
  | { kind: 'created'; order: PlatformOrderSaved117; opId: string }
  | { kind: 'existing'; order: PlatformOrderSaved117 };

export type PlatformOrderFollowQuery117 = {
  opId: string;
  orderId: string;
  reference: string;
};

/** Safe draft recoverable from the existing outbox/failed/conflict operation, never from a second copy. */
export type PlatformOrderStoredDraft117 = {
  status: 'pending' | 'failed' | 'conflict';
  opId: string;
  orderId: string;
  reference: string;
  fields: Fields;
  reason?: string;
};

export type PlatformOrderDraftQuery117 = PlatformOrderFollowQuery117 & {
  scope?: PlatformOrderScope117;
};

/** Real ACK of a queued platform order, read by its exact opId from the session store. */
export type PlatformOrderFollowResult117 =
  | { kind: 'pending'; opId: string; order?: PlatformOrderSaved117 }
  | { kind: 'saved'; opId: string; order: PlatformOrderSaved117 }
  | { kind: 'existing'; opId: string; order: PlatformOrderSaved117 }
  | { kind: 'rejected'; opId: string; reason: string }
  | { kind: 'stale' };

/** Typed port of the flow. The single adapter lives at the bottom of this file. */
export type PlatformOrderPort117 = {
  current: () => boolean;
  now: () => string;
  newId: () => string;
  listOrders: () => Promise<readonly OrderRecord[]>;
  loadRules: () => Promise<PlatformDeliveryRules117>;
  createOrder: (input: PlatformOrderCreateInput117) => Promise<PlatformOrderCreateResult117>;
  followOrder?: (query: PlatformOrderFollowQuery117) => Promise<PlatformOrderFollowResult117>;
  discardRejected?: (query: PlatformOrderFollowQuery117) => Promise<boolean>;
  readDraftOrder?: (query: PlatformOrderDraftQuery117) => Promise<PlatformOrderStoredDraft117 | null>;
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
  snapshot?: unknown;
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
    job: form.job,
    reason: form.reason,
  };
}

export type PlatformOrderRecoveredDraft117 = {
  reference: string;
  recipeId: string;
  recipe: PlatformRecipe117 | null;
  recipeFromCatalog: boolean;
  amount: string;
  delivery: PlatformDeliveryForm117;
};

export type PlatformOrderDraftOptions117 = {
  rules?: PlatformDeliveryRules117 | null;
  recipes?: readonly PlatformRecipe117[];
  scope?: PlatformOrderScope117;
};

function samePlatformSnapshot117(a: readonly QuoteSnapshotLine[], b: readonly QuoteSnapshotLine[]): boolean {
  if (a.length === 0 || a.length !== b.length) return false;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function platformSnapshotLines117(rawLines: readonly QuoteSnapshotLine[]): PlatformRecipeLine117[] {
  return rawLines.map((rawLine, index) => {
    const line = asRecord117(rawLine);
    const name = [text117(line.name), text117(line.colorLabel).trim()]
      .filter((part, position, all) => part !== '' && all.indexOf(part) === position)
      .join(' · ');
    const detail = [
      text117(line.presentationLabel).trim(),
      text117(line.presentationSize).trim(),
      text117(line.recipeUnit).trim(),
    ].filter(Boolean).join(' · ');
    return {
      id: `row-${index + 1}`,
      name: name || 'Concepto',
      qty: line.qty !== undefined && line.qty !== null ? String(line.qty) : '',
      detail,
    };
  });
}

function snapshotHash117(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Rebuilds the checkout/delivery draft from the platform fields already persisted in the outbox/failed/conflict op.
 * No personal data is copied to another storage: the snapshot stays in memory and a missing catalog recipe keeps
 * its frozen lines so the user can review or pick another option before retrying.
 */
export function platformOrderDraftFromFields117(
  fields: Fields,
  options: PlatformOrderDraftOptions117 = {},
): PlatformOrderRecoveredDraft117 | null {
  if (!isPlatformOrderFields117(fields)) return null;
  if (options.scope !== undefined && text117(fields.createdBy) !== options.scope.account) return null;
  const reference = platformOrderReference117(fields);
  const modelId = text117(fields.modelId);
  const description = text117(fields.description);
  const snapshotLines = parseSnapshotLines117(fields.lines);
  const rawItemsCents = numberField117(fields.itemsCents);
  const itemsCents = Number.isSafeInteger(rawItemsCents) && rawItemsCents > 0 ? rawItemsCents : 0;
  const catalog = options.recipes ?? [];

  let matched: PlatformRecipe117 | null = null;
  const preferredId = optionalText117(fields.recipeId);
  if (preferredId !== null) {
    matched = catalog.find((entry) => entry.id === preferredId) ?? null;
  }
  if (matched === null) {
    const pool = catalog.filter((entry) =>
      (modelId === '' || entry.modelId === modelId)
      && (description === '' || normalizePlatformBuyer117(entry.name) === normalizePlatformBuyer117(description)));
    matched = pool.find((entry) => samePlatformSnapshot117(entry.snapshotLines, snapshotLines)) ?? null;
    if (matched === null) {
      const byAmount = pool.filter((entry) => entry.amountCents === itemsCents);
      if (byAmount.length === 1) matched = byAmount[0] ?? null;
      else if (pool.length === 1) matched = pool[0] ?? null;
    }
  }

  let recipeId = matched?.id ?? '';
  let recipe: PlatformRecipe117 | null = matched;
  const recipeFromCatalog = matched !== null;
  if (recipe === null && (description.trim() !== '' || snapshotLines.length > 0)) {
    const name = description.trim() || 'Receta guardada';
    const fallbackId = `platform-snapshot117:${modelId || 'sin-modelo'}:${itemsCents}:${snapshotLines.length}:${snapshotHash117(`${description}\u0002${JSON.stringify(snapshotLines)}`)}`;
    recipeId = fallbackId;
    recipe = {
      id: fallbackId,
      modelId,
      sizeId: null,
      name,
      size: '',
      amountCents: itemsCents,
      lines: platformSnapshotLines117(snapshotLines),
      snapshotLines,
    };
  }

  const amount = itemsCents > 0 ? formatPlatformAmount117(itemsCents) : '';
  const ship = fields.modality === 'envio';
  const shiftId = optionalText117(fields.shiftId) ?? '';
  const zoneId = optionalText117(fields.zoneId) ?? '';
  const rules = options.rules ?? null;
  const shiftLabel = ship && rules !== null
    ? rules.delivery.shifts.find((shift) => shift.id === shiftId)?.label ?? ''
    : '';
  const zoneName = ship && rules !== null
    ? rules.delivery.zones.find((zone) => zone.id === zoneId)?.name ?? ''
    : '';
  const rawShippingCents = numberField117(fields.shippingCents);
  const shippingCents = Number.isSafeInteger(rawShippingCents) && rawShippingCents > 0 ? rawShippingCents : 0;
  const fee = ship && shippingCents > 0 ? formatPlatformAmount117(shippingCents) : '0';
  const delivery: PlatformDeliveryForm117 = {
    externalId: text117(fields.originRef) || reference,
    buyer: platformOrderBuyerFields117(fields),
    driver: text117(fields.driver),
    surprise: fields.surprise === true,
    day: text117(fields.deliveryDate),
    ship,
    pickup: ship ? '' : (text117(fields.deliveryTime) || text117(fields.pickup) || '12:00'),
    shift: ship ? (shiftLabel || shiftId) : '',
    zone: ship ? (zoneName || zoneId) : '',
    fee,
    addr: text117(fields.address),
    details: text117(fields.addressRefs),
    dest: text117(fields.recipientName),
    phone: text117(fields.recipientPhone),
    card: text117(fields.cardMessage),
    job: text117(fields.deliveryJob117),
    reason: platformExceptionReason117(fields) || text117(fields.reason),
  };

  return { reference, recipeId, recipe, recipeFromCatalog, amount, delivery };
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

export function platformSaved117(
  record: OrderRecord,
  _input?: PlatformOrderCreateInput117,
  opId?: string,
): PlatformOrderSaved117 {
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
    pending: record.pending,
    ...(opId !== undefined && opId !== '' ? { opId } : {}),
    order: record,
  };
}

/* -------------------------------------------------------------------------- */
/* Seguimiento del mismo opId por cuenta/taller/sesión (patrón ACK E622)       */
/* -------------------------------------------------------------------------- */

export type PlatformOrderScope117 = {
  account: string;
  workshop: string;
  session: string;
};

function portAccount117(port: unknown): string {
  const candidate = asRecord117(port);
  const deps = asRecord117(candidate.deps);
  return text117(deps.author);
}

export function platformOrderScopeOf117(props: Pick<PlatformOrderProps117, 'ctx' | 'port' | 'service' | 'platformPort'>): PlatformOrderScope117 {
  let data: AnyRecord = {};
  try {
    data = asRecord117((props.ctx as { data?: unknown } | undefined)?.data);
  } catch {
    data = {};
  }
  return {
    account: portAccount117(props.service) || portAccount117(props.platformPort) || portAccount117(props.port),
    workshop: text117(data.workshop),
    session: text117(data.sessionKey),
  };
}

export function samePlatformOrderScope117(a: PlatformOrderScope117, b: PlatformOrderScope117): boolean {
  return a.account === b.account && a.workshop === b.workshop && a.session === b.session;
}

function scopeKeyOf117(scope: PlatformOrderScope117): string {
  return `${scope.account}\u0002${scope.workshop}\u0002${scope.session}`;
}

const PLATFORM_ORDER_PENDING_PREFIX = 'maca.platformOrder117:pending:';
const memoryPlatformPending117 = new Map<string, string>();

function platformPendingStorage117(): Storage | null {
  try {
    const candidate = (globalThis as { sessionStorage?: Storage }).sessionStorage;
    return candidate ?? null;
  } catch {
    return null;
  }
}

function platformPendingKey117(scope: PlatformOrderScope117, reference: string): string {
  return `${PLATFORM_ORDER_PENDING_PREFIX}${encodeURIComponent(scope.account)}\u0002${encodeURIComponent(scope.workshop)}\u0002${encodeURIComponent(scope.session)}\u0002${encodeURIComponent(normalizePlatformReference117(reference))}`;
}

function readPlatformPendingRaw117(key: string): string | null {
  try {
    const storage = platformPendingStorage117();
    if (storage) return storage.getItem(key);
  } catch {
    /* La copia en memoria conserva el mismo opId durante esta sesión. */
  }
  return memoryPlatformPending117.get(key) ?? null;
}

function writePlatformPendingRaw117(key: string, value: string): void {
  try {
    const storage = platformPendingStorage117();
    if (storage) {
      storage.setItem(key, value);
      return;
    }
  } catch {
    /* La copia en memoria sigue disponible. */
  }
  memoryPlatformPending117.set(key, value);
}

function removePlatformPendingRaw117(key: string): void {
  memoryPlatformPending117.delete(key);
  try {
    platformPendingStorage117()?.removeItem(key);
  } catch {
    /* Nada más que limpiar. */
  }
}

/** Follows one queued platform-order op across closing/reopening, tied to account, workshop and session. */
export function writePlatformOrderPending117(
  scope: PlatformOrderScope117,
  reference: string,
  orderId: string,
  opId: string,
): void {
  if (!opId || !orderId || normalizePlatformReference117(reference) === '') return;
  writePlatformPendingRaw117(platformPendingKey117(scope, reference), JSON.stringify({
    version: 1,
    account: scope.account,
    workshop: scope.workshop,
    session: scope.session,
    reference: normalizePlatformReference117(reference),
    orderId,
    opId,
  }));
}

export function readPlatformOrderPending117(
  scope: PlatformOrderScope117,
  reference: string,
): { orderId: string; opId: string } | null {
  const key = platformPendingKey117(scope, reference);
  const raw = readPlatformPendingRaw117(key);
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      parsed === null
      || typeof parsed !== 'object'
      || parsed.version !== 1
      || parsed.account !== scope.account
      || parsed.workshop !== scope.workshop
      || parsed.session !== scope.session
      || parsed.reference !== normalizePlatformReference117(reference)
      || typeof parsed.orderId !== 'string'
      || parsed.orderId.length === 0
      || typeof parsed.opId !== 'string'
      || parsed.opId.length === 0
    ) {
      return null;
    }
    return { orderId: parsed.orderId, opId: parsed.opId };
  } catch {
    return null;
  }
}

export function clearPlatformOrderPending117(scope: PlatformOrderScope117, reference: string): void {
  removePlatformPendingRaw117(platformPendingKey117(scope, reference));
}

function readPlatformOrderPendingForScope117(
  scope: PlatformOrderScope117,
): { orderId: string; opId: string; reference: string } | null {
  const prefix = `${PLATFORM_ORDER_PENDING_PREFIX}${encodeURIComponent(scope.account)}\u0002${encodeURIComponent(scope.workshop)}\u0002${encodeURIComponent(scope.session)}\u0002`;
  const keys = new Set<string>();
  try {
    const storage = platformPendingStorage117();
    if (storage) {
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (typeof key === 'string' && key.startsWith(prefix)) keys.add(key);
      }
    }
  } catch {
    /* La copia en memoria sigue disponible. */
  }
  for (const key of memoryPlatformPending117.keys()) {
    if (key.startsWith(prefix)) keys.add(key);
  }
  for (const key of keys) {
    let reference = '';
    try {
      reference = decodeURIComponent(key.slice(prefix.length));
    } catch {
      continue;
    }
    const entry = readPlatformOrderPending117(scope, reference);
    if (entry !== null) return { ...entry, reference: normalizePlatformReference117(reference) };
  }
  return null;
}

export type PlatformOrderAck117 =
  | { status: 'pending'; opId: string }
  | { status: 'acknowledged'; opId: string; order: LocalRecord }
  | { status: 'conflict'; opId: string; current: LocalRecord | null }
  | { status: 'rejected'; opId: string; reason: string; current: LocalRecord | null }
  | { status: 'stale' };

function platformLocalOrderRecord117(record: unknown): LocalRecord | null {
  if (record === null || typeof record !== 'object') return null;
  const raw = record as Partial<LocalRecord> & { fields?: unknown; entity?: unknown; id?: unknown };
  if (typeof raw.entity !== 'string' || typeof raw.id !== 'string' || raw.fields === null || typeof raw.fields !== 'object') return null;
  return {
    entity: raw.entity as LocalRecord['entity'],
    id: raw.id,
    revision: typeof raw.revision === 'number' ? raw.revision : 0,
    lastOpId: typeof raw.lastOpId === 'string' ? raw.lastOpId : null,
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : null,
    seq: typeof raw.seq === 'number' ? raw.seq : 0,
    deleted: raw.deleted === true,
    fields: raw.fields as LocalRecord['fields'],
  };
}

function platformEntryOpId117(entry: unknown): string | null {
  if (entry === null || typeof entry !== 'object') return null;
  const raw = entry as { op?: { opId?: unknown }; opId?: unknown };
  if (raw.op && typeof raw.op.opId === 'string') return raw.op.opId;
  return typeof raw.opId === 'string' ? raw.opId : null;
}

function platformOrderMatchesApplied117(fields: Fields, reference: string): boolean {
  if (!isPlatformOrderFields117(fields)) return false;
  const wanted = normalizePlatformReference117(reference);
  return wanted === '' || platformOrderReference117(fields) === wanted;
}

function platformOrderIsLiveForReference117(fields: Fields, reference: string): boolean {
  const wanted = normalizePlatformReference117(reference);
  if (wanted === '') return false;
  return isActivePlatformOrderFields117(fields, false) && platformOrderReference117(fields) === wanted;
}

function liveExistingForReference117(
  records: readonly LocalRecord[],
  orderId: string,
  reference: string,
): LocalRecord | null {
  for (const record of records) {
    if (record.entity !== 'order' || record.deleted || record.id === orderId) continue;
    if (platformOrderIsLiveForReference117(record.fields, reference)) return record;
  }
  return null;
}

/**
 * Mirrors the E622 delivery ACK: the outbox opId keeps the capture pending; a rejection or conflict wins with
 * its canonical state; only the canonical record (or the local write on a phone without an account) acknowledges it.
 * A late `order_exists` conflict acknowledges the live canonical order of the same provider and reference.
 */
export function platformOrderAckState117(
  records: readonly LocalRecord[],
  pending: readonly PendingOp[],
  failed: readonly FailedOp[],
  conflicts: readonly Conflict[],
  orderId: string,
  opId: string,
  { local = false, reference = '' }: { local?: boolean; reference?: string } = {},
): Exclude<PlatformOrderAck117, { status: 'stale' }> {
  const order = records.find((record) => record.entity === 'order' && record.id === orderId) ?? null;
  const failure = failed.find((entry) => platformEntryOpId117(entry) === opId);
  if (failure) {
    const reason = failure.reason || 'invalid';
    if (isOccupiedFolioResponse117(reason)) {
      const current = platformLocalOrderRecord117((failure as unknown as { record?: unknown }).record);
      const existing = (current && current.id !== orderId && !current.deleted
        && platformOrderIsLiveForReference117(current.fields, reference))
        ? current
        : liveExistingForReference117(records, orderId, reference);
      if (existing) return { status: 'acknowledged', opId, order: existing };
    }
    const canonical = platformLocalOrderRecord117((failure as unknown as { record?: unknown }).record)
      ?? (order && !order.deleted ? order : null);
    return { status: 'rejected', opId, reason, current: canonical };
  }
  const conflict = conflicts.find((entry) => platformEntryOpId117(entry) === opId);
  if (conflict) {
    const current = platformLocalOrderRecord117((conflict as unknown as { current?: unknown }).current);
    if (current && current.id !== orderId && !current.deleted
      && platformOrderIsLiveForReference117(current.fields, reference)) {
      return { status: 'acknowledged', opId, order: current };
    }
    const existing = liveExistingForReference117(records, orderId, reference);
    if (existing) return { status: 'acknowledged', opId, order: existing };
    return { status: 'conflict', opId, current: current ?? (order && !order.deleted ? order : null) };
  }
  if (pending.some((entry) => platformEntryOpId117(entry) === opId)) {
    if (local && order && !order.deleted && platformOrderMatchesApplied117(order.fields, reference)) {
      return { status: 'acknowledged', opId, order };
    }
    return { status: 'pending', opId };
  }
  if (order && !order.deleted && platformOrderMatchesApplied117(order.fields, reference)) {
    return { status: 'acknowledged', opId, order };
  }
  const applied = records.find((record) =>
    record.entity === 'order'
    && !record.deleted
    && record.lastOpId === opId
    && platformOrderMatchesApplied117(record.fields, reference));
  if (applied) return { status: 'acknowledged', opId, order: applied };
  if (!order || order.deleted) return { status: 'rejected', opId, reason: 'gone', current: null };
  // A local record that no longer matches the reference is not an ACK for this capture.
  return { status: 'rejected', opId, reason: 'missing', current: null };
}

type PlatformOrderAckStore117 = {
  listRecords: () => Promise<LocalRecord[]>;
  listPending: () => Promise<PendingOp[]>;
  listFailed: () => Promise<FailedOp[]>;
  listConflicts: () => Promise<Conflict[]>;
  getMeta?: (key: string) => Promise<string | null>;
};

/** Reads the real ACK state for one queued platform order from the session store. */
export async function readPlatformOrderAck117(
  store: PlatformOrderAckStore117,
  orderId: string,
  opId: string,
  options: { reference?: string; local?: boolean } = {},
): Promise<PlatformOrderAck117> {
  try {
    const [records, pending, failed, conflicts] = await Promise.all([
      store.listRecords(),
      store.listPending(),
      store.listFailed(),
      store.listConflicts(),
    ]);
    return platformOrderAckState117(
      records ?? [],
      pending ?? [],
      failed ?? [],
      conflicts ?? [],
      orderId,
      opId,
      {
        reference: options.reference ?? '',
        local: options.local === true,
      },
    );
  } catch {
    return { status: 'pending', opId };
  }
}

function draftFieldsFromOperation117(
  op: PendingOp['op'] | undefined,
  scope: PlatformOrderScope117,
  query: PlatformOrderFollowQuery117,
): Fields | null {
  if (op === undefined) return null;
  if (
    op.opId !== query.opId
    || op.entity !== 'order'
    || op.kind !== 'create'
    || op.entityId !== query.orderId
    || !isPlatformOrderFields117(op.fields)
  ) return null;
  const reference = normalizePlatformReference117(query.reference);
  if (reference === '' || platformOrderReference117(op.fields) !== reference) return null;
  if (text117(op.fields.createdBy) !== scope.account) return null;
  return { ...op.fields };
}

/**
 * Reads the recoverable capture only from the exact queued/failed/conflicting operation of this scope.
 * Other account, order, opId, reference or origin never match, and no personal copy is persisted here.
 */
export function platformOrderDraftFromStore117(
  pending: readonly PendingOp[],
  failed: readonly FailedOp[],
  conflicts: readonly Conflict[],
  scope: PlatformOrderScope117,
  query: PlatformOrderFollowQuery117,
): PlatformOrderStoredDraft117 | null {
  const reference = normalizePlatformReference117(query.reference);
  if (query.opId === '' || query.orderId === '' || reference === '') return null;

  const failure = failed.find((entry) => platformEntryOpId117(entry) === query.opId);
  if (failure !== undefined) {
    const fields = draftFieldsFromOperation117(failure.op, scope, query);
    if (fields === null) return null;
    return {
      status: 'failed',
      opId: query.opId,
      orderId: query.orderId,
      reference,
      fields,
      reason: failure.reason || 'invalid',
    };
  }

  const conflict = conflicts.find((entry) => platformEntryOpId117(entry) === query.opId);
  if (conflict !== undefined) {
    const fields = draftFieldsFromOperation117(conflict.op, scope, query);
    if (fields === null) return null;
    return {
      status: 'conflict',
      opId: query.opId,
      orderId: query.orderId,
      reference,
      fields,
    };
  }

  const queued = pending.find((entry) => platformEntryOpId117(entry) === query.opId);
  if (queued !== undefined) {
    const fields = draftFieldsFromOperation117(queued.op, scope, query);
    if (fields === null) return null;
    return {
      status: 'pending',
      opId: query.opId,
      orderId: query.orderId,
      reference,
      fields,
    };
  }
  return null;
}

export async function readPlatformOrderDraft117(
  store: Pick<PlatformOrderAckStore117, 'listPending' | 'listFailed' | 'listConflicts'>,
  scope: PlatformOrderScope117,
  query: PlatformOrderFollowQuery117,
): Promise<PlatformOrderStoredDraft117 | null> {
  try {
    const [pending, failed, conflicts] = await Promise.all([
      store.listPending(),
      store.listFailed(),
      store.listConflicts(),
    ]);
    return platformOrderDraftFromStore117(pending ?? [], failed ?? [], conflicts ?? [], scope, query);
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Adaptador único (UI + port tipado, sobre dominio compartido)                */
/* -------------------------------------------------------------------------- */

type QueuedAttempt117 = {
  id: string;
  fields: Fields;
  folio: string;
};

type QueuedReference117 = {
  order: PlatformOrderSaved117;
  opId: string;
  sourceKey: string;
};

function isRecordValue117(value: unknown): value is AnyRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function copyFields117(value: unknown): Fields | null {
  if (!isRecordValue117(value)) return null;
  const fields: Fields = {};
  for (const [key, raw] of Object.entries(value)) {
    if (raw === null || typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') {
      fields[key] = raw;
      continue;
    }
    return null;
  }
  return fields;
}

function collectOutcomeText117(
  value: unknown,
  out: string[] = [],
  seen: Set<object> = new Set(),
  depth = 0,
): string[] {
  if (depth > 5) return out;
  if (typeof value === 'string') {
    if (value.trim() !== '') out.push(value.trim());
    return out;
  }
  if (!isRecordValue117(value) || seen.has(value)) return out;
  seen.add(value);
  for (const key of ['reason', 'code', 'message', 'error', 'detail', 'details', 'description', 'name']) {
    const raw = value[key];
    if (typeof raw === 'string' && raw.trim() !== '') out.push(raw.trim());
    else if (Array.isArray(raw) || isRecordValue117(raw)) collectOutcomeText117(raw, out, seen, depth + 1);
  }
  for (const key of ['cause', 'result', 'response', 'data', 'output']) {
    collectOutcomeText117(value[key], out, seen, depth + 1);
  }
  return out;
}

function outcomeStatus117(value: unknown, seen: Set<object> = new Set(), depth = 0): string {
  if (depth > 5 || !isRecordValue117(value) || seen.has(value)) return '';
  seen.add(value);
  if (typeof value.status === 'string' && value.status.trim() !== '') return value.status.trim().toLowerCase();
  for (const key of ['cause', 'result', 'response', 'data', 'output', 'error', 'conflict']) {
    const status = outcomeStatus117(value[key], seen, depth + 1);
    if (status !== '') return status;
  }
  return '';
}

function isOccupiedFolioResponse117(value: unknown): boolean {
  const text = collectOutcomeText117(value).join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/(^|[^a-z0-9])(order_exists|folio_exists|folio_in_use|folio_occupied|folio_collision|folio_ocupado|folio_ocupada|occupied_folio|duplicate_reference|duplicate_folio|reference_exists)([^a-z0-9]|$)/.test(text)) {
    return true;
  }
  return /folio\s+(?:ocupado|ocupada|en uso|ya existe)|folio de la plataforma[^.]*(?:existe|ocupado|ocupada)|referencia[^.]*(?:existe|ocupada|duplicada)|pedido existente con ese folio/.test(text);
}

function isRejectedOutcome117(value: unknown): boolean {
  return ['conflict', 'invalid', 'rejected', 'failed', 'gone', 'error'].includes(outcomeStatus117(value));
}

function queuedOpId117(value: unknown): string | null {
  if (!isRecordValue117(value)) return null;
  const direct = value.opId;
  if (typeof direct === 'string' && direct.trim() !== '') return direct.trim();
  const nested = isRecordValue117(value.op) ? value.op.opId : undefined;
  return typeof nested === 'string' && nested.trim() !== '' ? nested.trim() : null;
}

function fieldsFromOperation117(value: unknown): Fields | null {
  if (!isRecordValue117(value)) return null;
  return copyFields117(value.fields)
    ?? (isRecordValue117(value.op) ? copyFields117(value.op.fields) : null)
    ?? (isRecordValue117(value.record) ? copyFields117(value.record.fields) : null);
}

function orderCandidateFromUnknown117(value: unknown): OrderRecord | null {
  if (!isRecordValue117(value)) return null;
  const id = typeof value.id === 'string' && value.id !== '' ? value.id : '';
  if (id === '') return null;
  const fields = copyFields117(value.fields);
  if (fields === null || !isPlatformOrderFields117(fields)) return null;
  return platformOrderRecord117(fields, id);
}

function orderFromOutcome117(value: unknown, seen: Set<object> = new Set(), depth = 0): OrderRecord | null {
  if (depth > 6 || !isRecordValue117(value) || seen.has(value)) return null;
  seen.add(value);
  for (const key of ['record', 'current', 'existing', 'order']) {
    const found = orderFromOutcome117(value[key], seen, depth + 1);
    if (found !== null) return found;
  }
  for (const key of ['conflict', 'result', 'response', 'data', 'cause', 'error']) {
    const found = orderFromOutcome117(value[key], seen, depth + 1);
    if (found !== null) return found;
  }
  return orderCandidateFromUnknown117(value);
}

function exactExistingFromOutcome117(value: unknown, reference: string): OrderRecord | null {
  const candidate = orderFromOutcome117(value);
  if (candidate === null) return null;
  const wanted = normalizePlatformReference117(reference);
  if (wanted === '' || !isActivePlatformOrderFields117(candidate.fields, false)) return null;
  return platformOrderReference117(candidate.fields) === wanted ? candidate : null;
}

function padLocalFolio117(value: number): string {
  return String(value).padStart(4, '0');
}

/** Folio local para la proyección encolada; el Worker conserva o ajusta el definitivo al confirmar. */
function nextLocalFolio117(orders: readonly OrderRecord[]): string {
  const taken = new Set(orders.map((order) => order.folio).filter((folio) => folio !== ''));
  const prefixes = new Map<string, { count: number; next: number }>();
  let localNext = 1;
  for (const order of orders) {
    const device = /^(D\d+)-(\d{4,9})(?:-[B-Z])?$/.exec(order.folio);
    if (device !== null) {
      const prefix = device[1];
      const digits = device[2];
      if (prefix === undefined || digits === undefined) continue;
      const number = Number(digits);
      const current = prefixes.get(prefix) ?? { count: 0, next: 1 };
      current.count += 1;
      if (Number.isSafeInteger(number) && number >= current.next) current.next = number + 1;
      prefixes.set(prefix, current);
      continue;
    }
    const local = /^L0-(\d{4,9})$/.exec(order.folio);
    if (local !== null) {
      const number = Number(local[1]);
      if (Number.isSafeInteger(number) && number >= localNext) localNext = number + 1;
    }
  }
  let prefix = '';
  let next = localNext;
  let bestCount = -1;
  for (const [key, stat] of prefixes) {
    if (stat.count > bestCount) {
      prefix = key;
      next = stat.next;
      bestCount = stat.count;
    }
  }
  const base = prefix === '' ? 'L0' : prefix;
  let candidate = next;
  let folio = `${base}-${padLocalFolio117(candidate)}`;
  while (taken.has(folio)) {
    candidate += 1;
    folio = `${base}-${padLocalFolio117(candidate)}`;
  }
  return folio;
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
    const records = (await deps.store.listRecords()) ?? [];
    ensureAllowed();
    return readOrders(records, [], null).orders;
  };
  const readRules = async (): Promise<PlatformDeliveryRules117> => {
    ensureAllowed();
    const records = (await deps.store.listRecords()) ?? [];
    ensureAllowed();
    return readPlatformRules117(records);
  };
  const scopeData = asRecord117((ctx as { data?: unknown } | undefined)?.data);
  const scope: PlatformOrderScope117 = {
    account: text117(deps.author),
    workshop: text117(scopeData.workshop),
    session: text117(scopeData.sessionKey),
  };
  const scopePrefix = `${scope.account}\u0002${scope.workshop}\u0002${scope.session}`;
  const queueKey = (reference: string): string => `${scopePrefix}\u0002${normalizePlatformReference117(reference)}`;
  const followKey = (opId: string): string => `${scopePrefix}\u0002${opId}`;
  const queuedByReference = new Map<string, QueuedReference117>();
  const queuedAttempts = new Map<string, QueuedAttempt117>();
  const inflightCreates = new Map<string, Promise<PlatformOrderCreateResult117>>();
  const resolvedFollows = new Map<string, PlatformOrderFollowResult117>();

  const pendingSavedFromOp = (
    fields: Fields,
    id: string,
    opId: string,
  ): PlatformOrderSaved117 => {
    const record = platformOrderRecord117(fields, id, true);
    const saved = platformSaved117(record, undefined, opId);
    return { ...saved, pending: true, opId };
  };

  const canonicalSavedFromRecord = (
    record: LocalRecord,
    opId?: string,
  ): PlatformOrderSaved117 => {
    const mapped = platformOrderRecord117(record.fields, record.id, false);
    const saved = platformSaved117(mapped, undefined, opId);
    return { ...saved, pending: false, ...(opId !== undefined && opId !== '' ? { opId } : {}) };
  };

  const isOurPendingOp = (op: PendingOp['op'], reference: string): boolean =>
    op.entity === 'order'
    && op.kind === 'create'
    && isPlatformOrderFields117(op.fields)
    && platformOrderReference117(op.fields) === reference
    && text117(op.fields.createdBy) === deps.author
    && text117(op.opId) !== '';

  const deleteQueuedForOp = (opId: string): void => {
    for (const [key, entry] of queuedByReference) {
      if (entry.opId === opId) queuedByReference.delete(key);
    }
  };

  const existingForRejectedResponse = async (
    response: unknown,
    identity: PlatformOrderIdentity117,
  ): Promise<OrderRecord | null> => {
    if (!isRejectedOutcome117(response) && !isOccupiedFolioResponse117(response)) return null;
    const fromResponse = exactExistingFromOutcome117(response, identity.reference);
    if (fromResponse !== null) {
      ensureAllowed();
      return fromResponse;
    }
    const orders = await readAllOrders();
    ensureAllowed();
    const match = findPlatformOrderMatch117(orders, identity);
    return match !== null && match.kind === 'exact' ? match.order : null;
  };

  const followOrder = async (query: PlatformOrderFollowQuery117): Promise<PlatformOrderFollowResult117> => {
    if (!allowed() || !alive()) return { kind: 'stale' };
    const key = followKey(query.opId);
    const cached = resolvedFollows.get(key);
    if (cached !== undefined) return cached;
    const cachedEntry = [...queuedByReference.values()].find((entry) => entry.opId === query.opId);
    try {
      const [records, pending, failed, conflicts] = await Promise.all([
        deps.store.listRecords(),
        deps.store.listPending(),
        deps.store.listFailed(),
        deps.store.listConflicts(),
      ]);
      if (!allowed() || !alive()) return { kind: 'stale' };
      const engineIdentity = asRecord117(asRecord117(deps.engine).identity);
      const localDevice = text117(engineIdentity.deviceCode) === 'L0';
      const ack = platformOrderAckState117(
        records ?? [],
        pending ?? [],
        failed ?? [],
        conflicts ?? [],
        query.orderId,
        query.opId,
        { reference: query.reference, local: localDevice },
      );
      if (ack.status === 'pending') {
        const pendingEntry = (pending ?? []).find((entry) => entry.op.opId === query.opId);
        if (pendingEntry) {
          const localRecord = (records ?? []).find((record) => record.entity === 'order' && record.id === pendingEntry.op.entityId) ?? null;
          const order = pendingSavedFromOp(
            localRecord && !localRecord.deleted ? localRecord.fields : pendingEntry.op.fields,
            pendingEntry.op.entityId,
            query.opId,
          );
          return { kind: 'pending', opId: query.opId, order };
        }
        return cachedEntry !== undefined
          ? { kind: 'pending', opId: query.opId, order: cachedEntry.order }
          : { kind: 'pending', opId: query.opId };
      }
      if (ack.status === 'acknowledged') {
        const existing = ack.order.id !== query.orderId;
        if (existing) {
          const hasConflict = (conflicts ?? []).some((entry) => platformEntryOpId117(entry) === query.opId);
          const hasFailure = (failed ?? []).some((entry) => platformEntryOpId117(entry) === query.opId);
          if (hasConflict && typeof deps.store.clearConflict === 'function') {
            try { await deps.store.clearConflict(query.opId); } catch { /* El conflicto visible se resuelve al abrir el existente. */ }
          }
          if (hasFailure && typeof deps.store.discardFailed === 'function') {
            try { await deps.store.discardFailed(query.opId, null); } catch { /* El aviso fallido no oculta el existente vivo. */ }
          }
          if (!allowed() || !alive()) return { kind: 'stale' };
        }
        const saved = canonicalSavedFromRecord(ack.order, existing ? undefined : query.opId);
        const result: PlatformOrderFollowResult117 = existing
          ? { kind: 'existing', opId: query.opId, order: saved }
          : { kind: 'saved', opId: query.opId, order: saved };
        resolvedFollows.set(key, result);
        deleteQueuedForOp(query.opId);
        return result;
      }
      deleteQueuedForOp(query.opId);
      if (ack.status === 'conflict') {
        return { kind: 'rejected', opId: query.opId, reason: 'conflict' };
      }
      return { kind: 'rejected', opId: query.opId, reason: ack.reason || 'invalid' };
    } catch {
      if (!allowed() || !alive()) return { kind: 'stale' };
      return cachedEntry !== undefined
        ? { kind: 'pending', opId: query.opId, order: cachedEntry.order }
        : { kind: 'pending', opId: query.opId };
    }
  };

  const readDraftOrder = async (query: PlatformOrderDraftQuery117): Promise<PlatformOrderStoredDraft117 | null> => {
    if (!allowed() || !alive()) return null;
    if (query.scope !== undefined && !samePlatformOrderScope117(query.scope, scope)) return null;
    try {
      const [pending, failed, conflicts] = await Promise.all([
        deps.store.listPending(),
        deps.store.listFailed(),
        deps.store.listConflicts(),
      ]);
      if (!allowed() || !alive()) return null;
      if (query.scope !== undefined && !samePlatformOrderScope117(query.scope, scope)) return null;
      return platformOrderDraftFromStore117(pending ?? [], failed ?? [], conflicts ?? [], scope, query);
    } catch {
      return null;
    }
  };

  const createOrder = async (input: PlatformOrderCreateInput117): Promise<PlatformOrderCreateResult117> => {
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
    const sourceKey = `${JSON.stringify(capture)}\u0002${JSON.stringify(assessment)}`;
    const referenceKey = queueKey(identity.reference);
    const inflight = inflightCreates.get(referenceKey);
    if (inflight !== undefined) return inflight;
    const work = (async (): Promise<PlatformOrderCreateResult117> => {
      ensureAllowed();
      const records = (await deps.store.listRecords()) ?? [];
      const pendingOps = typeof deps.store.listPending === 'function' ? (await deps.store.listPending()) ?? [] : [];
      const failedOps = typeof deps.store.listFailed === 'function' ? (await deps.store.listFailed()) ?? [] : [];
      const conflictOps = typeof deps.store.listConflicts === 'function' ? (await deps.store.listConflicts()) ?? [] : [];
      ensureAllowed();
      const orders = readOrders(records, [], null).orders;

      // Reopen/reload or double submit: follow the exact queued op already stored for this scope/reference.
      const pendingEntry = pendingOps.find(({ op }) => isOurPendingOp(op, identity.reference));
      if (pendingEntry !== undefined) {
        const opId = text117(pendingEntry.op.opId);
        const localRecord = records.find((record) => record.entity === 'order' && record.id === pendingEntry.op.entityId) ?? null;
        const order = pendingSavedFromOp(
          localRecord && !localRecord.deleted ? localRecord.fields : pendingEntry.op.fields,
          pendingEntry.op.entityId,
          opId,
        );
        queuedByReference.set(referenceKey, { order, opId, sourceKey });
        ensureAllowed();
        return { kind: 'created', order, opId };
      }

      const queued = queuedByReference.get(referenceKey);
      if (queued !== undefined) {
        const queuedFailed = failedOps.some((entry) => platformEntryOpId117(entry) === queued.opId);
        const queuedConflict = conflictOps.some((entry) => platformEntryOpId117(entry) === queued.opId);
        if (!queuedFailed && !queuedConflict) {
          const cachedMatch = findPlatformOrderMatch117(orders, identity);
          if (cachedMatch !== null && cachedMatch.kind === 'exact' && !cachedMatch.order.pending) {
            queuedByReference.delete(referenceKey);
            ensureAllowed();
            return { kind: 'existing', order: platformSaved117(cachedMatch.order) };
          }
          ensureAllowed();
          return queued.sourceKey === sourceKey
            ? { kind: 'created', order: queued.order, opId: queued.opId }
            : { kind: 'existing', order: queued.order };
        }
        queuedByReference.delete(referenceKey);
      }

      const match = findPlatformOrderMatch117(orders, identity);
      if (match !== null && match.kind === 'exact') {
        ensureAllowed();
        return { kind: 'existing', order: platformSaved117(match.order) };
      }

      const attemptKey = `${identity.reference}\u0002${sourceKey}`;
      let attempt = queuedAttempts.get(attemptKey);
      if (attempt === undefined) {
        attempt = {
          id: deps.newId(),
          fields: platformOrderFields117(capture, assessment, deps.author, deps.now()),
          folio: nextLocalFolio117(orders),
        };
        queuedAttempts.set(attemptKey, attempt);
      }
      const id = attempt.id;
      const built = attempt.fields;
      const localFields: Fields = { ...built, folio: attempt.folio };
      const transactionGuard = async (): Promise<void> => {
        if (!allowed()) throw new Error(NO_PEDIDOS_PERMISSION117);
        if (!alive()) throw new Error('La sesión cambió.');
      };

      let operation: unknown;
      try {
        if (typeof deps.engine.createOrder === 'function') {
          const queued: unknown = await deps.engine.createOrder(id, built, undefined, undefined);
          operation = queued;
          if (queued === undefined || queued === null) {
            operation = await deps.engine.create('order', id, localFields, transactionGuard, transactionGuard);
          }
        } else {
          operation = await deps.engine.create('order', id, localFields, transactionGuard, transactionGuard);
        }
      } catch (cause) {
        if (cause instanceof Error && (cause.message === NO_PEDIDOS_PERMISSION117 || cause.message === 'La sesión cambió.')) {
          throw cause;
        }
        ensureAllowed();
        const existing = await existingForRejectedResponse(cause, identity);
        if (existing !== null) {
          queuedAttempts.delete(attemptKey);
          ensureAllowed();
          return { kind: 'existing', order: platformSaved117(existing) };
        }
        if (isRejectedOutcome117(cause) || isOccupiedFolioResponse117(cause)) {
          throw new Error(errorMessage117(cause) ?? 'No se pudo guardar el pedido. Inténtalo de nuevo.');
        }
        const message = errorMessage117(cause);
        throw cause instanceof Error ? cause : new Error(message ?? 'No se pudo guardar el pedido. Inténtalo de nuevo.');
      }

      ensureAllowed();
      const existingOutcome = await existingForRejectedResponse(operation, identity);
      if (existingOutcome !== null) {
        queuedAttempts.delete(attemptKey);
        ensureAllowed();
        return { kind: 'existing', order: platformSaved117(existingOutcome) };
      }
      if (isRejectedOutcome117(operation) || isOccupiedFolioResponse117(operation)) {
        throw new Error(errorMessage117(operation) ?? 'No se pudo guardar el pedido. Inténtalo de nuevo.');
      }
      const opId = queuedOpId117(operation);
      if (opId === null) {
        throw new Error('No se pudo confirmar el pedido. Inténtalo de nuevo.');
      }
      const operationFields = fieldsFromOperation117(operation);
      const recordFields: Fields = { ...built, folio: attempt.folio, ...(operationFields ?? {}) };
      if (text117(recordFields.folio).trim() === '') recordFields.folio = attempt.folio;
      const pendingOrder = pendingSavedFromOp(recordFields, id, opId);
      queuedByReference.set(referenceKey, { order: pendingOrder, opId, sourceKey });
      queuedAttempts.delete(attemptKey);
      ensureAllowed();
      return { kind: 'created', order: pendingOrder, opId };
    })();
    inflightCreates.set(referenceKey, work);
    try {
      return await work;
    } finally {
      if (inflightCreates.get(referenceKey) === work) inflightCreates.delete(referenceKey);
    }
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
    createOrder,
    followOrder,
    readDraftOrder,
    async discardRejected(query: PlatformOrderFollowQuery117): Promise<boolean> {
      if (!allowed() || !alive()) return false;
      const reference = normalizePlatformReference117(query.reference);
      try {
        const failed = typeof deps.store.listFailed === 'function' ? (await deps.store.listFailed()) ?? [] : [];
        if (!allowed() || !alive()) return false;
        const failure = failed.find((entry) => platformEntryOpId117(entry) === query.opId);
        if (failure === undefined) return false;
        const op = failure.op;
        if (
          op.entity !== 'order'
          || op.kind !== 'create'
          || op.entityId !== query.orderId
          || !isPlatformOrderFields117(op.fields)
          || platformOrderReference117(op.fields) !== reference
          || text117(op.fields.createdBy) !== deps.author
        ) return false;
        const engine = deps.engine as unknown as { discardFailed?: (opIds: string | readonly string[], erases?: boolean) => Promise<void> };
        if (typeof engine.discardFailed === 'function') {
          await engine.discardFailed(query.opId, false);
        } else if (typeof deps.store.discardFailed === 'function') {
          await deps.store.discardFailed(query.opId, null);
        } else {
          return false;
        }
        if (!allowed() || !alive()) return false;
        const stillFailed = typeof deps.store.listFailed === 'function' ? (await deps.store.listFailed()) ?? [] : [];
        if (!allowed() || !alive()) return false;
        return !stillFailed.some((entry) => platformEntryOpId117(entry) === query.opId);
      } catch {
        return false;
      }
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

export const PLATFORM_ORDER_PENDING_NOTICE_117 = 'Guardando pedido…';
export const PLATFORM_ORDER_LOCAL_NOTICE_117 = 'El borrador sigue aquí; no hace falta capturarlo otra vez.';
export const PLATFORM_ORDER_REJECTED_NOTICE_117 = 'No se guardó el pedido. Revisa los datos y vuelve a intentarlo.';
export const PLATFORM_ORDER_REJECTED_CHECKING_NOTICE_117 = 'No se guardó el pedido. El intento fallido sigue en Guardado; revísalo para reintentar.';
export const PLATFORM_ORDER_PENDING_RECOVER_ERROR_117 = 'No se pudo quitar el intento fallido. Revísalo en Guardado e inténtalo otra vez.';

type PlatformOrderPending117 = {
  order: PlatformOrderSaved117;
  opId: string;
  orderId: string;
  reference: string;
};

type PlatformOrderRejected117 = {
  opId: string;
  orderId: string;
  reference: string;
  reason: string;
};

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

async function followPlatformOrder117(
  target: PlatformOrderPort117,
  query: PlatformOrderFollowQuery117,
): Promise<PlatformOrderFollowResult117> {
  if (typeof target.followOrder === 'function') return target.followOrder(query);
  try {
    const orders = await target.listOrders();
    const byId = orders.find((order) => order.id === query.orderId && !order.pending);
    if (byId !== undefined && isPlatformOrderFields117(byId.fields)) {
      const order = platformOrderRecord117(byId.fields, byId.id, false);
      return { kind: 'saved', opId: query.opId, order: { ...platformSaved117(order, undefined, query.opId), pending: false } };
    }
    const reference = normalizePlatformReference117(query.reference);
    const existing = orders.find((order) =>
      order.id !== query.orderId
      && !order.pending
      && order.origin === 'plataforma'
      && order.state !== 'cancelado'
      && platformOrderReference117(order.fields) === reference);
    if (existing !== undefined) {
      const order = platformOrderRecord117(existing.fields, existing.id, false);
      return { kind: 'existing', opId: query.opId, order: { ...platformSaved117(order), pending: false } };
    }
    return { kind: 'pending', opId: query.opId };
  } catch {
    return target.current() ? { kind: 'pending', opId: query.opId } : { kind: 'stale' };
  }
}

async function readPlatformOrderDraftFromPort117(
  target: PlatformOrderPort117,
  fallbackPort: unknown,
  scope: PlatformOrderScope117,
  query: PlatformOrderFollowQuery117,
): Promise<PlatformOrderStoredDraft117 | null> {
  if (typeof target.readDraftOrder === 'function') {
    try {
      const draft = await target.readDraftOrder({ ...query, scope });
      if (draft !== null) return draft;
    } catch {
      /* Fall through to the same store of the supplied port. */
    }
  }
  for (const candidate of [target as unknown, fallbackPort]) {
    const deps = asRecord117(asRecord117(candidate).deps);
    const store = asRecord117(deps.store);
    if (
      typeof store.listPending === 'function'
      && typeof store.listFailed === 'function'
      && typeof store.listConflicts === 'function'
    ) {
      const draft = await readPlatformOrderDraft117(
        store as unknown as Pick<PlatformOrderAckStore117, 'listPending' | 'listFailed' | 'listConflicts'>,
        scope,
        query,
      );
      if (draft !== null) return draft;
    }
  }
  return null;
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
  const orderScope = platformOrderScopeOf117(props);
  const sessionScope = scopeKeyOf117(orderScope);
  const sessionScopeRef = useRef(sessionScope);
  sessionScopeRef.current = sessionScope;
  const orderScopeRef = useRef(orderScope);
  orderScopeRef.current = orderScope;

  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  const saveAttemptRef = useRef(0);
  const rulesRequestRef = useRef(0);
  const followSeqRef = useRef(0);
  const followInFlightRef = useRef(false);
  const focusSeqRef = useRef(0);
  const autoAmountRef = useRef<string | null>(null);
  const identityRef = useRef<string | null>(null);
  const previousPortRef = useRef(port);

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
  const [pendingOrder, setPendingOrder] = useState<PlatformOrderPending117 | null>(null);
  const [busy, setBusyState] = useState(false);
  const [restoredRecipe, setRestoredRecipe] = useState<PlatformRecipe117 | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);

  const rulesRef = useRef<PlatformDeliveryRules117 | null>(null);
  const deliveryRef = useRef<PlatformDeliveryForm117 | null>(null);
  const savedRef = useRef<PlatformOrderSaved117 | null>(null);
  const pendingRef = useRef<PlatformOrderPending117 | null>(null);
  const rejectedRef = useRef<PlatformOrderRejected117 | null>(null);
  const dirtyCaptureRef = useRef(false);
  const userBackRef = useRef(false);
  const restoredFieldsRef = useRef<Fields | null>(null);
  const restoreSeqRef = useRef(0);

  const portCurrent = (target: PlatformOrderPort117): boolean => {
    try {
      return target.current();
    } catch {
      return false;
    }
  };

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
      setRejectionReason(null);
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

  const catalogRecipes = useMemo(() => platformRecipes117(props.ctx), [props.ctx]);
  const catalogRecipesRef = useRef(catalogRecipes);
  catalogRecipesRef.current = catalogRecipes;
  const recipes = useMemo(() => {
    if (restoredRecipe === null) return catalogRecipes;
    return catalogRecipes.some((entry) => entry.id === restoredRecipe.id)
      ? catalogRecipes
      : [...catalogRecipes, restoredRecipe];
  }, [catalogRecipes, restoredRecipe]);
  const recipe = recipes.find((entry) => entry.id === recipeId) ?? null;

  const pendingEntryForStored = (
    stored: { orderId: string; opId: string; reference: string },
    fields: Fields | null,
  ): PlatformOrderPending117 => {
    const storedFields: Fields = fields !== null && isPlatformOrderFields117(fields)
      ? { ...fields }
      : {
        origin: 'plataforma',
        originRef: stored.reference,
        state: 'confirmado',
        description: '',
        buyer: '',
        createdBy: orderScopeRef.current.account,
      };
    const record = platformOrderRecord117(storedFields, stored.orderId, true);
    const base = platformSaved117(record, undefined, stored.opId);
    return {
      order: { ...base, pending: true, opId: stored.opId },
      opId: stored.opId,
      orderId: stored.orderId,
      reference: stored.reference,
    };
  };

  const hydrateDraftFromFields = (fields: Fields, options: { forceStage?: boolean } = {}): boolean => {
    if (dirtyCaptureRef.current || savedRef.current !== null) return false;
    if (!isPlatformOrderFields117(fields)) return false;
    if (text117(fields.createdBy) !== orderScopeRef.current.account) return false;
    const draft = platformOrderDraftFromFields117(fields, {
      rules: rulesRef.current,
      recipes: catalogRecipesRef.current,
    });
    if (draft === null) return false;
    restoredFieldsRef.current = { ...fields };
    if (draft.recipe !== null) {
      setRestoredRecipe(draft.recipeFromCatalog ? null : draft.recipe);
      setRecipeId(draft.recipeId);
    } else {
      setRestoredRecipe(null);
      setRecipeId('');
    }
    setAmount(draft.amount);
    autoAmountRef.current = draft.amount !== '' ? draft.amount : null;
    deliveryRef.current = draft.delivery;
    setDeliveryState(draft.delivery);
    if (options.forceStage === true) setStage('delivery');
    return true;
  };

  const restorePendingForScope = async (): Promise<void> => {
    if (pendingRef.current !== null || savedRef.current !== null) return;
    if (!mountedRef.current || !canCaptureOrders()) return;
    const scope = orderScopeRef.current;
    const scopeKey = scopeKeyOf117(scope);
    const stored = readPlatformOrderPendingForScope117(scope);
    if (stored === null) return;
    const token = restoreSeqRef.current + 1;
    restoreSeqRef.current = token;
    const baseline = pendingEntryForStored(stored, null);
    pendingRef.current = baseline;
    setPendingOrder(baseline);
    try {
      const draft = await readPlatformOrderDraftFromPort117(
        portRef.current,
        propsRef.current.port,
        scope,
        { opId: stored.opId, orderId: stored.orderId, reference: stored.reference },
      );
      if (draft === null) return;
      if (!mountedRef.current || restoreSeqRef.current !== token) return;
      if (sessionScopeRef.current !== scopeKey) return;
      if (!samePlatformOrderScope117(orderScopeRef.current, scope)) return;
      if (savedRef.current !== null) return;
      const still = readPlatformOrderPending117(scope, stored.reference);
      if (still === null || still.opId !== stored.opId || still.orderId !== stored.orderId) return;
      if (!isPlatformOrderFields117(draft.fields)) return;
      if (text117(draft.fields.createdBy) !== scope.account) return;
      if (platformOrderReference117(draft.fields) !== normalizePlatformReference117(stored.reference)) return;
      const restoredReason = draft.status === 'failed'
        ? (draft.reason ?? 'invalid')
        : draft.status === 'conflict'
          ? 'conflict'
          : null;
      if (mountedRef.current) setRejectionReason(restoredReason);
      const fields: Fields = { ...draft.fields };
      hydrateDraftFromFields(fields, { forceStage: !userBackRef.current });
      const latestPending = pendingRef.current;
      if (latestPending !== null && latestPending.opId === stored.opId && latestPending.orderId === stored.orderId) {
        const hydrated = pendingEntryForStored(stored, fields);
        pendingRef.current = hydrated;
        setPendingOrder(hydrated);
      }
    } catch {
      /* El marcador y el mismo opId siguen disponibles para el seguimiento. */
    }
  };

  const reloadRules = async (): Promise<PlatformDeliveryRules117 | null> => {
    const request = rulesRequestRef.current + 1;
    rulesRequestRef.current = request;
    const requestPort = portRef.current;
    const requestScope = sessionScopeRef.current;
    if (!mountedRef.current || !portCurrent(requestPort)) return null;
    if (!canCaptureOrders()) {
      setRulesLoading(false);
      return null;
    }
    const stillCurrent = (): boolean => (
      mountedRef.current
      && request === rulesRequestRef.current
      && portRef.current === requestPort
      && sessionScopeRef.current === requestScope
      && portCurrent(requestPort)
    );
    if (mountedRef.current) {
      setRulesLoading(true);
      setRulesFailed(false);
    }
    try {
      const next = await requestPort.loadRules();
      if (!stillCurrent()) return null;
      if (!canCaptureOrders()) {
        setRulesLoading(false);
        return null;
      }
      rulesRef.current = next;
      setRulesState(next);
      setRulesLoading(false);
      setRulesFailed(false);
      return next;
    } catch {
      if (!stillCurrent()) return null;
      if (!canCaptureOrders()) {
        setRulesLoading(false);
        return null;
      }
      setRulesLoading(false);
      setRulesFailed(true);
      return null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      restoreSeqRef.current += 1;
      rulesRequestRef.current += 1;
      saveAttemptRef.current += 1;
      followSeqRef.current += 1;
      followInFlightRef.current = false;
      busyRef.current = false;
    };
  }, []);

  useEffect(() => {
    const previousIdentity = identityRef.current;
    identityRef.current = sessionScope;
    if (previousIdentity === null) {
      void restorePendingForScope();
      return;
    }
    if (previousIdentity === sessionScope) return;
    // Cambiar de cuenta/taller/sesión invalida resultados en vuelo y no deja expuesta la proyección anterior.
    restoreSeqRef.current += 1;
    saveAttemptRef.current += 1;
    rulesRequestRef.current += 1;
    followSeqRef.current += 1;
    followInFlightRef.current = false;
    busyRef.current = false;
    rulesRef.current = null;
    deliveryRef.current = null;
    savedRef.current = null;
    pendingRef.current = null;
    rejectedRef.current = null;
    autoAmountRef.current = null;
    dirtyCaptureRef.current = false;
    userBackRef.current = false;
    restoredFieldsRef.current = null;
    if (mountedRef.current) {
      setBusyState(false);
      setStage('capture');
      setRecipeId('');
      setAmount('');
      setDeliveryState(null);
      setRulesState(null);
      setRulesLoading(true);
      setRulesFailed(false);
      setError('');
      setErrorField('');
      setRejectionReason(null);
      setFocusTarget(null);
      setDuplicate(null);
      setSaved(null);
      setPendingOrder(null);
      setRestoredRecipe(null);
    }
    void restorePendingForScope();
    if (previousPortRef.current === port) void reloadRules();
    // El borrador y el ACK no se limpian al refrescar el puerto con la misma identidad.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionScope]);

  useEffect(() => {
    if (previousPortRef.current !== port) {
      previousPortRef.current = port;
      saveAttemptRef.current += 1;
      rulesRequestRef.current += 1;
      followSeqRef.current += 1;
      followInFlightRef.current = false;
      busyRef.current = false;
      if (mountedRef.current) setBusyState(false);
    }
    void reloadRules();
    // Al refrescar el puerto se releen las reglas sin borrar el borrador ni el ACK vigente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [port]);

  useEffect(() => {
    if (rulesRef.current === null) return;
    if (!dirtyCaptureRef.current && restoredFieldsRef.current !== null && savedRef.current === null) {
      const draft = platformOrderDraftFromFields117(restoredFieldsRef.current, {
        rules: rulesRef.current,
        recipes: catalogRecipesRef.current,
      });
      if (draft !== null) {
        deliveryRef.current = draft.delivery;
        setDeliveryState(draft.delivery);
        return;
      }
    }
    if (deliveryRef.current !== null) return;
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
    dirtyCaptureRef.current = true;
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
    dirtyCaptureRef.current = true;
    autoAmountRef.current = null;
    setAmount(value);
    clearFailure();
  };

  const editDelivery = (patch: Partial<PlatformDeliveryForm117>): void => {
    const current = deliveryRef.current;
    if (current === null) return;
    dirtyCaptureRef.current = true;
    const next: PlatformDeliveryForm117 = { ...current, ...patch };
    deliveryRef.current = next;
    setDeliveryState(next);
    if (duplicate !== null) setDuplicate(null);
    clearFailure();
  };

  const continueToDelivery = async (): Promise<void> => {
    if (busyRef.current || saved !== null || savedRef.current !== null || pendingRef.current !== null) return;
    const requestPort = portRef.current;
    const requestScope = sessionScopeRef.current;
    if (!mountedRef.current || !portCurrent(requestPort)) return;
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
      if (
        !mountedRef.current
        || portRef.current !== requestPort
        || sessionScopeRef.current !== requestScope
        || !portCurrent(requestPort)
      ) return;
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
        ...startPlatformForm117(currentRules, requestPort.now()),
        job: '',
      };
      deliveryRef.current = next;
      setDeliveryState(next);
    }
    clearFailure();
    setDuplicate(null);
    setStage('delivery');
  };

  const followPendingOrder = async (): Promise<void> => {
    const entry = pendingRef.current;
    if (entry === null || savedRef.current !== null) return;
    if (followInFlightRef.current) return;
    const requestPort = portRef.current;
    const requestScope = sessionScopeRef.current;
    const requestAlive = (): boolean => mountedRef.current
      && portRef.current === requestPort
      && sessionScopeRef.current === requestScope
      && portCurrent(requestPort);
    if (!requestAlive()) return;
    if (!canCaptureOrders()) return;
    followInFlightRef.current = true;
    const followToken = followSeqRef.current;
    try {
      const result = await followPlatformOrder117(requestPort, {
        opId: entry.opId,
        orderId: entry.orderId,
        reference: entry.reference,
      });
      if (!requestAlive() || followSeqRef.current !== followToken) return;
      const latest = pendingRef.current;
      if (latest === null || latest.opId !== entry.opId) return;
      if (!canCaptureOrders()) return;
      if (result.kind === 'pending') {
        if (result.order !== undefined) {
          const fields = result.order.order.fields;
          if (
            isPlatformOrderFields117(fields)
            && platformOrderReference117(fields) === normalizePlatformReference117(entry.reference)
          ) {
            hydrateDraftFromFields(fields, { forceStage: false });
          }
          const next = { ...latest, order: result.order };
          pendingRef.current = next;
          if (mountedRef.current) setPendingOrder(next);
        }
        return;
      }
      if (result.kind === 'saved' || result.kind === 'existing') {
        const canonical: PlatformOrderSaved117 = {
          ...result.order,
          pending: false,
          order: { ...result.order.order, pending: false },
        };
        pendingRef.current = null;
        rejectedRef.current = null;
        clearPlatformOrderPending117(orderScopeRef.current, entry.reference);
        if (!mountedRef.current) return;
        setPendingOrder(null);
        setDuplicate(null);
        savedRef.current = canonical;
        setSaved(canonical);
        clearFailure();
        const callbacks = propsRef.current;
        try {
          if (callbacks.onSaved !== undefined) callbacks.onSaved(canonical);
          else if (callbacks.onOpenOrder !== undefined) callbacks.onOpenOrder(canonical.id);
        } catch {
          /* El pedido ya quedó confirmado; un fallo del aviso no cambia el resultado. */
        }
        return;
      }
      if (result.kind === 'rejected') {
        const rejected: PlatformOrderRejected117 = {
          opId: entry.opId,
          orderId: entry.orderId,
          reference: entry.reference,
          reason: result.reason,
        };
        pendingRef.current = null;
        rejectedRef.current = rejected;
        if (mountedRef.current) {
          setPendingOrder(null);
          setRejectionReason(result.reason);
        }
        fail(PLATFORM_ORDER_REJECTED_NOTICE_117, 'err');
        if (!dirtyCaptureRef.current && savedRef.current === null) {
          try {
            const draft = await readPlatformOrderDraftFromPort117(
              requestPort,
              propsRef.current.port,
              orderScopeRef.current,
              { opId: entry.opId, orderId: entry.orderId, reference: entry.reference },
            );
            if (
              requestAlive()
              && followSeqRef.current === followToken
              && rejectedRef.current?.opId === entry.opId
              && pendingRef.current === null
              && savedRef.current === null
              && draft !== null
              && isPlatformOrderFields117(draft.fields)
              && text117(draft.fields.createdBy) === orderScopeRef.current.account
              && platformOrderReference117(draft.fields) === normalizePlatformReference117(entry.reference)
            ) {
              hydrateDraftFromFields(draft.fields, { forceStage: false });
            }
          } catch {
            /* El aviso de rechazo sigue visible aunque no se pueda releer el borrador. */
          }
        }
      }
    } catch {
      /* Sin lectura confirmada el pedido sigue pendiente; se reintenta con el mismo opId. */
    } finally {
      if (followSeqRef.current === followToken) followInFlightRef.current = false;
    }
  };

  useEffect(() => {
    if (pendingOrder === null || saved !== null) return;
    void followPendingOrder();
    if (typeof setInterval !== 'function') return;
    const timer = setInterval(() => {
      void followPendingOrder();
    }, 400);
    return () => {
      clearInterval(timer);
    };
    // El snapshot de la sesión despierta el mismo seguimiento cuando cambia el outbox.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingOrder?.opId, saved, port, sessionScope, props.snapshot]);

  const save = async (allowGeneric = false): Promise<PlatformOrderCreateResult117 | null> => {
    if (busyRef.current || saved !== null || savedRef.current !== null) return null;
    const requestPort = portRef.current;
    const requestScope = sessionScopeRef.current;
    const requestAlive = (): boolean => mountedRef.current
      && portRef.current === requestPort
      && sessionScopeRef.current === requestScope
      && portCurrent(requestPort);
    if (!requestAlive()) return null;
    if (!canCaptureOrders()) {
      fail(NO_PEDIDOS_PERMISSION117, 'err');
      return null;
    }
    if (pendingRef.current !== null) {
      // Doble submit: sigue el mismo opId del outbox, nunca crea una segunda operación.
      void followPendingOrder();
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
      assessment = assessPlatformCapture117(capture, currentRules, requestPort.now());
    } catch {
      fail(MESSAGES117.invalid, 'err');
      return null;
    }
    if (assessment.error !== '') {
      fail(messageForAssessError117(assessment.error), fieldForAssessError117(assessment.error, current));
      return null;
    }

    const attempt = saveAttemptRef.current + 1;
    saveAttemptRef.current = attempt;
    setBusy(true);
    clearFailure();
    if (allowGeneric) setDuplicate(null);
    try {
      const rejected = rejectedRef.current;
      if (rejected !== null) {
        const discarded = typeof requestPort.discardRejected === 'function'
          ? await requestPort.discardRejected({
            opId: rejected.opId,
            orderId: rejected.orderId,
            reference: rejected.reference,
          })
          : false;
        if (!requestAlive()) return null;
        if (!canCaptureOrders()) {
          fail(NO_PEDIDOS_PERMISSION117, 'err');
          return null;
        }
        if (!discarded) {
          fail(PLATFORM_ORDER_REJECTED_CHECKING_NOTICE_117, 'err');
          return null;
        }
        rejectedRef.current = null;
        clearPlatformOrderPending117(orderScopeRef.current, rejected.reference);
      }
      let orders: readonly OrderRecord[];
      try {
        orders = await requestPort.listOrders();
      } catch (cause) {
        if (!requestAlive()) return null;
        if (!canCaptureOrders()) {
          fail(NO_PEDIDOS_PERMISSION117, 'err');
          return null;
        }
        fail(errorMessage117(cause) ?? MESSAGES117.orders, 'err');
        return null;
      }
      if (!requestAlive()) return null;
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
      const ownPendingProjection = duplicateFound !== null
        && duplicateFound.kind === 'exact'
        && duplicateFound.order.pending;
      if (duplicateFound !== null && !ownPendingProjection) {
        const mapped = duplicateFromMatch117(duplicateFound);
        if (mapped.kind === 'exact' || !allowGeneric) {
          setDuplicate(mapped);
          return null;
        }
      }

      const result = await requestPort.createOrder({
        capture,
        assessment,
        rules: currentRules,
      });
      if (!requestAlive()) return null;
      if (!canCaptureOrders()) {
        fail(NO_PEDIDOS_PERMISSION117, 'err');
        return null;
      }
      if (result.kind === 'existing') {
        clearFailure();
        setDuplicate({ kind: 'exact', order: duplicateFromSaved117(result.order) });
        return result;
      }
      const rawResultOpId: unknown = result.opId;
      const rawOrderOpId: unknown = result.order.opId;
      const resultOpId = typeof rawResultOpId === 'string' ? rawResultOpId.trim() : '';
      const orderOpId = typeof rawOrderOpId === 'string' ? rawOrderOpId.trim() : '';
      if (
        (rawResultOpId !== undefined && resultOpId === '')
        || (rawOrderOpId !== undefined && orderOpId === '')
        || (resultOpId !== '' && orderOpId !== '' && resultOpId !== orderOpId)
      ) {
        fail(MESSAGES117.save, 'err');
        return null;
      }
      const ackOpId = resultOpId !== '' ? resultOpId : orderOpId;
      if (ackOpId === '') {
        fail(MESSAGES117.save, 'err');
        return null;
      }
      if (result.order.pending === true || result.order.order.pending === true) {
        const pendingEntry: PlatformOrderPending117 = {
          order: { ...result.order, pending: true, opId: ackOpId },
          opId: ackOpId,
          orderId: result.order.id,
          reference: assessment.reference,
        };
        pendingRef.current = pendingEntry;
        rejectedRef.current = null;
        writePlatformOrderPending117(orderScopeRef.current, assessment.reference, pendingEntry.orderId, ackOpId);
        setDuplicate(null);
        if (mountedRef.current) setPendingOrder(pendingEntry);
        clearFailure();
        return { ...result, order: pendingEntry.order, opId: ackOpId };
      }
      const savedOrder: PlatformOrderSaved117 = { ...result.order, opId: ackOpId };
      setDuplicate(null);
      savedRef.current = savedOrder;
      setSaved(savedOrder);
      clearFailure();
      const callbacks = propsRef.current;
      try {
        if (callbacks.onSaved !== undefined) callbacks.onSaved(savedOrder);
        else if (callbacks.onOpenOrder !== undefined) callbacks.onOpenOrder(savedOrder.id);
      } catch {
        /* El pedido ya quedó guardado; un fallo del aviso no cambia el resultado. */
      }
      if (rawResultOpId === ackOpId && rawOrderOpId === ackOpId) return result;
      return { ...result, order: savedOrder, opId: ackOpId };
    } catch (cause) {
      if (!requestAlive()) return null;
      const denied = !canCaptureOrders();
      const message = errorMessage117(cause) ?? MESSAGES117.save;
      fail(denied ? NO_PEDIDOS_PERMISSION117 : message, 'err');
      return null;
    } finally {
      if (
        saveAttemptRef.current === attempt
        && mountedRef.current
        && portRef.current === requestPort
        && sessionScopeRef.current === requestScope
      ) {
        setBusy(false);
      }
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
      userBackRef.current = true;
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
    rejectionReason,
    errorField,
    focusTarget,
    duplicate,
    saved,
    pending: pendingOrder,
    pendingOrder,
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
      if (!canCaptureOrders()) {
        fail(NO_PEDIDOS_PERMISSION117, 'err');
        return;
      }
      void reloadRules().then((next) => {
        if (next !== null || !mountedRef.current || !portCurrent(portRef.current)) return;
        fail(canCaptureOrders() ? MESSAGES117.rules : NO_PEDIDOS_PERMISSION117, 'err');
      });
    },
    requestFocus,
    clearFailure,
  };
}

export type UsePlatformOrder117 = ReturnType<typeof usePlatformOrder117>;
export type PlatformOrderHook117 = UsePlatformOrder117;
export default usePlatformOrder117;
