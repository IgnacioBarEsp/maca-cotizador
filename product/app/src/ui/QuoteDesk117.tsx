import type * as React from 'react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Modal } from './sheet';
import { DraftList117, type DraftFilter117 } from './DraftList117';
import { LeaveSheet117 } from './LeaveSheet117';
import { QuoteWorkspace117 } from './QuoteWorkspace117';
import type { GestosInicioPort118, AvisoPedidoInicio118, AccionesPedidoInicio118 } from './gestosInicio118';
import { usePedidosInicio118, accionesPedidoInicioReal118 } from './pedidosInicio118';
import { useAppLocked117 } from './appLock117';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderDetailIntentKind118 } from '../order/orderIntent118';
import { crearReciboAvance118, type AdvanceUndoReceipt118 } from '../order/advanceReceipt118';
import { agendaAdvancePlan118 } from '../order/agendaAdvance118';
import { archiveOrder118, unarchiveOrder118 } from '../order/marks118';
import { WorkshopFrame117 } from './WorkshopFrame117';
import { listDrafts117 } from '../quote/listDrafts117';
import type { DraftRow117 } from '../quote/listDrafts117';
import {
  archiveQuote118,
  moveQuoteToBin118,
  quoteMarks118WriterEnabled,
  undoMoveQuoteToBin118,
} from '../quote/marks118';
import { reopenWorkspace117, saveWorkspace117 } from '../quote/saveWorkspace117';
import type { SavedWorkspace117 } from '../quote/saveWorkspace117';
import { loadSentBase117 } from '../quote/saveEditor117';
import type { Port117 } from '../quote/saveEditor117';
import { begin117 } from '../quote/workspace117';
import { untouched117 } from '../quote/untouched117';
import type { Handoff117, Workspace117 } from '../quote/workspace117';
import { ReviewQuote117 } from './ReviewQuote117';
import { Answer117 } from './Answer117';
import type { ReviewProps117 } from './reviewProps117';
import { sameReviewScope117, type ReviewFactory117 } from '../shell/reviewFactory117';
import { acceptFromEditor117, undoFromEditor117 } from '../quote/bookFromEditor117';
import type { WorkshopTarget117 } from './workshopNav117';
import type { CatalogDeps } from '../catalog/repository';
import type { QuoteGestureIntent118, QuoteGestureIntentKind118 } from './quoteIntent118';
import { alcanceCotizacion118 } from './quoteIntent118';
import type { Catalog117 } from '../quote/openEditor117';
import type { Fields, Operation } from '../../../shared/src/protocol/types';
import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import {
  META,
  quoteDiscard117Op117,
  readQuoteDiscard117Outcomes117,
  type QuoteDraftDiscard117Input,
} from '../../../shared/src/protocol/engine';
import type { Discard117 } from '../../../shared/src/domain/dictionary';
import {
  DISCARD_117_FIELD, encodeDiscard117, hasDiscard117, parseDiscard117, readDiscard117, withoutDiscard117,
} from '../../../shared/src/domain/dictionary';
import { readOwnCurrentPairedDraft117, withdrawDiscard117 } from '../../../shared/src/domain/paired-quote117';
import {
  canSellCounterQuote117,
  counterQuoteSaleInfo117,
  type CounterSale117Info,
} from '../order/counterQuote117';
import { CounterSale117 } from './CounterSale117';
import { CounterSaleMenuEntry117 } from './CounterSaleMenuEntry117';
import { COUNTER_SALE_117_MENU, counterSale117EntryEnabled } from './counterSale117Contract';
import { counterSale117EligibilityMessage } from './useCounterSale117';

// #635 · P-132 (v1.17): descarte reversible de un borrador pareado propio desde Opciones de cotización.

/** Sólo el literal exacto `true` enciende la entrada del menú y la escritura del descarte. */
export function quoteDeskDiscard117Enabled(): boolean {
  return process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED === 'true';
}

export const QUOTE_DESK_DISCARD_117_LABELS = {
  menuEntry: 'Descartar borrador',
  title: '¿Descartar el borrador?',
  consequence: 'Se quitará de Mis cotizaciones.',
  discard: 'Descartar',
  back: 'Volver',
  close: 'Volver',
  undo: 'Deshacer',
  discarded: 'Borrador descartado',
  undone: 'Cambio deshecho',
  busy: 'Descartando…',
  undoBusy: 'Restaurando…',
  retry: 'Reintentar',
  pending: 'Pendiente de confirmar en tu cuenta.',
  conflict: 'La cotización cambió. Vuelve a abrirla.',
  unavailable: 'No se pudo preparar el descarte.',
  restoreUnavailable: 'No se pudo preparar la restitución.',
  session: 'La sesión cambió. Vuelve a abrir la cotización.',
  notDraft: 'Esta cotización ya no se puede descartar.',
} as const;

export const QUOTE_DESK_DISCARD_117_MENU_ENTRY = 'discard-draft-117-menu-entry';
export const QUOTE_DESK_DISCARD_117_SHEET = 'discard-draft-117-sheet';
export const QUOTE_DESK_DISCARD_117_CONFIRM = 'discard-draft-117-confirm';
export const QUOTE_DESK_DISCARD_117_BACK = 'discard-draft-117-back';
export const QUOTE_DESK_DISCARD_117_CLOSE = 'discard-draft-117-close';
export const QUOTE_DESK_DISCARD_117_MESSAGE = 'discard-draft-117-message';
export const QUOTE_DESK_DISCARD_117_NOTICE = 'discard-draft-117-notice';
export const QUOTE_DESK_DISCARD_117_UNDO = 'discard-draft-117-undo';

const QD_ID_117 = /^[A-Za-z0-9_-]{1,64}$/;

type QdPendingScope117 = { author: string; workshop: string; session: string };

type QdStoredPending117 = {
  quoteId: string;
  action: 'discard' | 'restore';
  discardId: string;
  opId: string | null;
  expectedRevision: number;
};

const QD_PENDING_PREFIX_117 = 'maca.quoteDiscard117:pending:';
const qdPendingMemory117 = new Map<string, string>();

function qdPendingStorage117(): Storage | null {
  try {
    return (globalThis as { sessionStorage?: Storage }).sessionStorage ?? null;
  } catch {
    return null;
  }
}

function qdPendingKey117(scope: QdPendingScope117, action: 'discard' | 'restore', quoteId: string): string {
  return `${QD_PENDING_PREFIX_117}${encodeURIComponent(scope.author)}\u0002${encodeURIComponent(scope.workshop)}\u0002${encodeURIComponent(scope.session)}\u0002${action}\u0002${encodeURIComponent(quoteId)}`;
}

function qdPendingScopePrefix117(scope: QdPendingScope117, action: 'discard' | 'restore'): string {
  return `${QD_PENDING_PREFIX_117}${encodeURIComponent(scope.author)}\u0002${encodeURIComponent(scope.workshop)}\u0002${encodeURIComponent(scope.session)}\u0002${action}\u0002`;
}

function qdPendingObserveKey117(
  scope: QdPendingScope117,
  action: 'discard' | 'restore',
  quoteId: string,
  stored: QdStoredPending117,
): string {
  return JSON.stringify([
    scope.author, scope.workshop, scope.session, action, quoteId,
    stored.discardId, stored.expectedRevision, stored.opId,
  ]);
}

function qdParsePending117(
  raw: string | null,
  scope: QdPendingScope117,
  action: 'discard' | 'restore',
  quoteId?: string,
): QdStoredPending117 | null {
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed === null || typeof parsed !== 'object' || parsed.version !== 1) return null;
    if (parsed.author !== scope.author || parsed.workshop !== scope.workshop || parsed.session !== scope.session) return null;
    if (parsed.action !== action) return null;
    if (typeof parsed.quoteId !== 'string' || parsed.quoteId.length === 0 || parsed.quoteId.length > 128) return null;
    if (quoteId !== undefined && parsed.quoteId !== quoteId) return null;
    if (typeof parsed.discardId !== 'string' || !QD_ID_117.test(parsed.discardId)) return null;
    const opId = parsed.opId === null
      ? null
      : typeof parsed.opId === 'string' && parsed.opId.length > 0 && parsed.opId.length <= 128
        ? parsed.opId
        : undefined;
    if (opId === undefined) return null;
    if (typeof parsed.expectedRevision !== 'number' || !Number.isSafeInteger(parsed.expectedRevision) || parsed.expectedRevision < 0) return null;
    return {
      quoteId: parsed.quoteId,
      action,
      discardId: parsed.discardId,
      opId,
      expectedRevision: parsed.expectedRevision,
    };
  } catch {
    return null;
  }
}

function qdReadPending117(scope: QdPendingScope117, action: 'discard' | 'restore', quoteId: string): QdStoredPending117 | null {
  const key = qdPendingKey117(scope, action, quoteId);
  try {
    const storage = qdPendingStorage117();
    const raw = storage ? storage.getItem(key) : null;
    if (raw !== null) return qdParsePending117(raw, scope, action, quoteId);
  } catch {
    /* La copia en memoria conserva el mismo opId durante esta sesión. */
  }
  return qdParsePending117(qdPendingMemory117.get(key) ?? null, scope, action, quoteId);
}

function qdListPending117(scope: QdPendingScope117, action: 'discard' | 'restore'): QdStoredPending117[] {
  const prefix = qdPendingScopePrefix117(scope, action);
  const keys = new Set<string>();
  try {
    const storage = qdPendingStorage117();
    if (storage) {
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (typeof key === 'string' && key.startsWith(prefix)) keys.add(key);
      }
    }
  } catch {
    /* La copia en memoria sigue disponible. */
  }
  for (const key of qdPendingMemory117.keys()) if (key.startsWith(prefix)) keys.add(key);
  const out: QdStoredPending117[] = [];
  for (const key of keys) {
    let raw: string | null = null;
    try {
      const storage = qdPendingStorage117();
      raw = storage ? storage.getItem(key) : null;
    } catch {
      raw = null;
    }
    const entry = qdParsePending117(raw ?? qdPendingMemory117.get(key) ?? null, scope, action);
    if (entry !== null) out.push(entry);
  }
  return out;
}

function qdWritePending117(scope: QdPendingScope117, entry: QdStoredPending117): void {
  const key = qdPendingKey117(scope, entry.action, entry.quoteId);
  const raw = JSON.stringify({
    version: 1,
    author: scope.author,
    workshop: scope.workshop,
    session: scope.session,
    action: entry.action,
    quoteId: entry.quoteId,
    discardId: entry.discardId,
    opId: entry.opId,
    expectedRevision: entry.expectedRevision,
  });
  try {
    const storage = qdPendingStorage117();
    if (storage) {
      storage.setItem(key, raw);
      qdPendingMemory117.delete(key);
      return;
    }
  } catch {
    /* La copia en memoria sigue disponible. */
  }
  qdPendingMemory117.set(key, raw);
}

function qdClearPending117(scope: QdPendingScope117, action: 'discard' | 'restore', quoteId: string): void {
  const key = qdPendingKey117(scope, action, quoteId);
  qdPendingMemory117.delete(key);
  try {
    qdPendingStorage117()?.removeItem(key);
  } catch {
    /* Nada más que limpiar. */
  }
}

export type QuoteDeskDiscard117Pending = {
  action: 'discard' | 'restore';
  opId: string;
  discardId: string;
};

export type QuoteDeskDiscard117Info = {
  quoteId: string;
  revision: number;
  eligible: boolean;
  eligibleDiscard: boolean;
  eligibleRestore: boolean;
  reason: string | null;
  marker: Discard117 | null;
  pending: QuoteDeskDiscard117Pending | null;
};

export type QuoteDeskDiscard117DiscardInput = {
  quoteId: string;
  expectedRevision: number;
  discardId?: string;
  discardedAt?: string;
  /** #635: exact op already queued when this is a retry/observation; never queues another. */
  opId?: string;
};

export type QuoteDeskDiscard117RestoreInput = {
  quoteId: string;
  discardId: string;
  expectedRevision?: number;
  /** #635: exact op already queued when this is a retry/observation; never queues another. */
  opId?: string;
};

export type QuoteDeskDiscard117ObserveInput = {
  action: 'discard' | 'restore';
  quoteId: string;
  discardId: string;
  opId: string;
  expectedRevision?: number;
  discardedAt?: string;
};

export type QuoteDeskDiscard117Result = {
  status: 'acknowledged' | 'pending' | 'conflict' | 'rejected';
  action: 'discard' | 'restore';
  quoteId: string;
  discardId: string | null;
  opId: string | null;
  marker: Discard117 | null;
  revision: number | null;
  fields: Fields | null;
  message: string;
  reason: string | null;
};

/** Punto de enlace focal con el Engine candidato: el actor Worker aporta estos métodos al motor. */
export interface QuoteDeskDiscard117Engine {
  discardQuoteDraft117(quoteId: string, input: QuoteDraftDiscard117Input | string, expectedRevision: number): Promise<Operation>;
  restoreQuoteDraft117(quoteId: string, discardId: string, expectedRevision: number): Promise<Operation>;
}

export interface QuoteDeskDiscard117Port {
  read(ctx: Catalog117, quoteId: string): Promise<QuoteDeskDiscard117Info>;
  observe(ctx: Catalog117, input: QuoteDeskDiscard117ObserveInput): Promise<QuoteDeskDiscard117Result>;
  discard(ctx: Catalog117, input: QuoteDeskDiscard117DiscardInput): Promise<QuoteDeskDiscard117Result>;
  restore(ctx: Catalog117, input: QuoteDeskDiscard117RestoreInput): Promise<QuoteDeskDiscard117Result>;
}

function qdValidAuthor117(author: string): boolean {
  const clean = author.trim();
  return clean.length > 0 && clean.toLowerCase() !== 'local';
}

function qdSameFields117(a: Fields, b: Fields): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || a[key] !== b[key]) return false;
  }
  return true;
}

function qdLinkedOrder117(records: ReadonlyArray<{ entity: string; deleted: boolean; fields: Fields }>, quoteId: string): boolean {
  return records.some((record) => record.entity === 'order' && !record.deleted
    && record.fields.state !== 'cancelado'
    && String(record.fields.quoteId ?? '') === quoteId);
}

function qdResult117(
  action: QuoteDeskDiscard117Result['action'],
  quoteId: string,
  status: QuoteDeskDiscard117Result['status'],
  message: string,
  patch: Partial<QuoteDeskDiscard117Result> = {},
): QuoteDeskDiscard117Result {
  return {
    status,
    action,
    quoteId,
    discardId: patch.discardId ?? null,
    opId: patch.opId ?? null,
    marker: patch.marker ?? null,
    revision: patch.revision ?? null,
    fields: patch.fields ?? null,
    message,
    reason: patch.reason ?? null,
  };
}

export async function readQuoteDeskDiscard117(
  deps: CatalogDeps,
  ctx: Catalog117,
  quoteId: string,
): Promise<QuoteDeskDiscard117Info> {
  const empty: QuoteDeskDiscard117Info = {
    quoteId,
    revision: 0,
    eligible: false,
    eligibleDiscard: false,
    eligibleRestore: false,
    reason: null,
    marker: null,
    pending: null,
  };
  if (!qdValidAuthor117(deps.author)) return { ...empty, reason: 'sin_autor' };
  let record: LocalRecord | null;
  let records: LocalRecord[];
  let pendingEntries: PendingOp[];
  try {
    [record, records, pendingEntries] = await Promise.all([
      deps.store.getRecord('quote', quoteId),
      deps.store.listRecords(),
      deps.store.listPending(),
    ]);
  } catch {
    return { ...empty, reason: 'lectura' };
  }
  if (!record || record.deleted) return { ...empty, reason: 'no_encontrada' };
  const fields = record.fields;
  const marker = readDiscard117(fields);
  const pendingOp = pendingEntries.find(({ op }) => op.entityId === quoteId && quoteDiscard117Op117(op) !== null);
  let pending: QuoteDeskDiscard117Pending | null = null;
  if (pendingOp) {
    const pendingInfo = quoteDiscard117Op117(pendingOp.op);
    if (pendingInfo !== null) {
      pending = { action: pendingInfo.action, opId: pendingOp.op.opId, discardId: pendingInfo.discardId };
    }
  }
  const base = { ...empty, revision: record.revision, marker, pending };
  if (qdLinkedOrder117(records, quoteId)) return { ...base, reason: 'apartada' };
  if (fields.counterSale117 != null) return { ...base, reason: 'cobrada' };
  if (fields.status === 'enviada' || fields.sent117 != null || fields.sentAt != null || fields.validUntil != null) {
    return { ...base, reason: 'enviada' };
  }
  if (fields.draft117 == null) return { ...base, reason: 'no_pareada' };
  if (hasDiscard117(fields) && marker === null) return { ...base, reason: 'marca_invalida' };
  const owner = {
    workshop: ctx.data.workshop,
    proposal: quoteId,
    session: ctx.data.sessionKey,
    actor: deps.author,
  };
  if (fields.createdBy !== deps.author) return { ...base, reason: 'ajena' };

  if (marker !== null) {
    const stripped = withdrawDiscard117(fields, owner);
    if (stripped === null) return { ...base, reason: 'no_borrador' };
    const eligibleRestore = pending === null;
    return {
      ...base,
      eligible: eligibleRestore,
      eligibleRestore,
      eligibleDiscard: false,
      reason: pending === null ? null : 'pendiente',
    };
  }

  const own = readOwnCurrentPairedDraft117(fields, owner);
  if (own === null) return { ...base, reason: fields.status === 'borrador' ? 'no_borrador' : 'enviada' };
  if (pending !== null) {
    return {
      ...base,
      eligible: false,
      eligibleDiscard: false,
      eligibleRestore: false,
      reason: 'pendiente',
    };
  }
  return {
    ...base,
    eligible: true,
    eligibleDiscard: true,
    eligibleRestore: false,
    reason: null,
  };
}

function qdValidateOp117(
  op: Operation,
  quoteId: string,
  action: 'discard' | 'restore',
  expectedRevision: number,
  discardId: string,
  encodedMarker: string | null,
): string | null {
  if (op.entity !== 'quote' || op.entityId !== quoteId || op.kind !== 'update') return 'unavailable';
  if (op.baseRevision !== expectedRevision) return 'revision';
  if (op.prevOpId !== undefined && op.prevOpId !== null) return 'revision';
  if (action === 'restore' && op.discardId !== discardId) return 'unavailable';
  if (action === 'discard' && op.discardId !== undefined && op.discardId !== discardId) return 'unavailable';
  const keys = Object.keys(op.fields);
  if (keys.length !== 1 || keys[0] !== DISCARD_117_FIELD) return 'unavailable';
  const value = op.fields[DISCARD_117_FIELD];
  if (action === 'restore') return value === null ? null : 'unavailable';
  if (typeof value !== 'string' || value !== encodedMarker) return 'unavailable';
  const marker = parseDiscard117(value);
  if (marker === null || marker.discardId !== discardId) return 'unavailable';
  if (encodeDiscard117({ discardId: marker.discardId, discardedAt: marker.discardedAt }) !== value) return 'unavailable';
  return null;
}

function qdEngine117(deps: CatalogDeps): QuoteDeskDiscard117Engine | null {
  const engine = deps.engine as unknown as Partial<QuoteDeskDiscard117Engine>;
  return typeof engine.discardQuoteDraft117 === 'function' && typeof engine.restoreQuoteDraft117 === 'function'
    ? engine as QuoteDeskDiscard117Engine
    : null;
}

type QdObserve117 = {
  action: 'discard' | 'restore';
  quoteId: string;
  discardId: string;
  discardedAt: string | null;
  expectedFields: Fields;
  opId: string;
};

type QdPrior117 = {
  opId: string;
  action: 'discard' | 'restore';
  discardId: string;
  discardedAt: string | null;
  expectedRevision: number | null;
};

/** #635: exact previous attempt revision when the queued op/outcome exposes it. */
function qdOpExpectedRevision117(op: Operation): number | null {
  return typeof op.baseRevision === 'number' && Number.isSafeInteger(op.baseRevision) && op.baseRevision >= 0
    ? op.baseRevision
    : null;
}

/** Exact prior attempt for this discard action/discardId or opId; old failures of other ops never match. */
async function qdFindPrior117(
  deps: CatalogDeps,
  quoteId: string,
  action: 'discard' | 'restore',
  filter: { opId?: string; discardId?: string },
): Promise<QdPrior117 | null> {
  if (filter.opId === undefined && filter.discardId === undefined) return null;
  let pending: PendingOp[];
  let failed: FailedOp[];
  let conflicts: Conflict[];
  let outcomeRaw: string | null;
  try {
    [pending, failed, conflicts, outcomeRaw] = await Promise.all([
      deps.store.listPending(),
      deps.store.listFailed(),
      deps.store.listConflicts(),
      deps.store.getMeta(META.quoteDiscard117Outcomes),
    ]);
  } catch {
    return null;
  }
  const candidates: QdPrior117[] = [];
  const pushOp = (op: Operation): void => {
    if (op.entityId !== quoteId) return;
    const info = quoteDiscard117Op117(op);
    if (info === null || info.action !== action) return;
    candidates.push({
      opId: op.opId,
      action: info.action,
      discardId: info.discardId,
      discardedAt: info.discardedAt,
      expectedRevision: qdOpExpectedRevision117(op),
    });
  };
  for (const entry of pending) pushOp(entry.op);
  for (const entry of failed) pushOp(entry.op);
  for (const entry of conflicts) pushOp(entry.op);
  const outcomes = readQuoteDiscard117Outcomes117(outcomeRaw);
  for (let index = outcomes.length - 1; index >= 0; index -= 1) {
    const entry = outcomes[index];
    if (entry === undefined || entry.quoteId !== quoteId || entry.action !== action) continue;
    candidates.push({
      opId: entry.opId,
      action: entry.action,
      discardId: entry.discardId,
      discardedAt: entry.discardedAt,
      expectedRevision: entry.baseRevision,
    });
  }
  if (filter.opId !== undefined) return candidates.find((entry) => entry.opId === filter.opId) ?? null;
  return candidates.find((entry) => entry.discardId === filter.discardId) ?? null;
}

/** #635: resolves the exact prior opId for a pending track persisted before its await (opId:null). */
async function qdResolvePendingOp117(
  deps: CatalogDeps,
  quoteId: string,
  action: 'discard' | 'restore',
  stored: QdStoredPending117,
): Promise<string | null> {
  if (stored.opId !== null) return stored.opId;
  const prior = await qdFindPrior117(deps, quoteId, action, { discardId: stored.discardId });
  if (prior === null || prior.action !== action || prior.discardId !== stored.discardId) return null;
  if (prior.expectedRevision !== null && prior.expectedRevision !== stored.expectedRevision) return null;
  return prior.opId.length > 0 ? prior.opId : null;
}

async function qdObserveAck117(
  deps: CatalogDeps,
  input: QdObserve117,
  live: () => boolean,
  mode: 'read' | 'write' = 'write',
): Promise<QuoteDeskDiscard117Result> {
  let syncState: string | null = null;
  let syncError = false;
  if (mode === 'write') {
    try {
      const report = await deps.engine.sync();
      syncState = report.state;
    } catch {
      syncError = true;
    }
  }
  if (!live()) {
    return qdResult117(input.action, input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, { reason: 'sesion' });
  }
  let record: LocalRecord | null;
  let pending: PendingOp[];
  let failed: FailedOp[];
  let conflicts: Conflict[];
  let outcomeRaw: string | null;
  try {
    [record, pending, failed, conflicts, outcomeRaw] = await Promise.all([
      deps.store.getRecord('quote', input.quoteId),
      deps.store.listPending(),
      deps.store.listFailed(),
      deps.store.listConflicts(),
      deps.store.getMeta(META.quoteDiscard117Outcomes),
    ]);
  } catch {
    return qdResult117(input.action, input.quoteId, 'rejected',
      input.action === 'discard' ? QUOTE_DESK_DISCARD_117_LABELS.unavailable : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable,
      { reason: 'lectura' });
  }
  if (!live()) {
    return qdResult117(input.action, input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, { reason: 'sesion' });
  }
  const outcome = readQuoteDiscard117Outcomes117(outcomeRaw)
    .filter((entry) => entry.opId === input.opId
      && entry.quoteId === input.quoteId
      && entry.action === input.action
      && entry.discardId === input.discardId)
    .at(-1) ?? null;
  const pendingExact = pending.find(({ op }) => op.opId === input.opId);
  const pendingMine = pendingExact !== undefined && pendingExact.op.entityId === input.quoteId
    ? quoteDiscard117Op117(pendingExact.op) : null;
  const failedExact = failed.find(({ op }) => op.opId === input.opId);
  const conflictExact = conflicts.find((entry) => entry.opId === input.opId || entry.op.opId === input.opId);
  const canonical = record && !record.deleted ? record : null;
  const currentMarker = canonical ? readDiscard117(canonical.fields) : null;
  const currentRevision = canonical ? canonical.revision : null;
  const currentFields = canonical ? canonical.fields : null;

  const outcomeFailure = outcome !== null && outcome.status !== 'acknowledged'
    ? (outcome.reason ?? (outcome.status === 'gone' ? 'gone' : outcome.status === 'conflict' ? 'conflicto' : 'invalid'))
    : null;
  if (failedExact !== undefined || conflictExact !== undefined || outcomeFailure !== null) {
    const failure = failedExact?.reason ?? outcomeFailure ?? (conflictExact !== undefined ? 'conflicto' : null);
    const denied = failure === 'sin_permiso' || failure === 'forbidden' || failure === 'device_revoked';
    const message = denied
      ? 'No tienes permiso para cambiar este borrador.'
      : input.action === 'discard'
        ? QUOTE_DESK_DISCARD_117_LABELS.conflict
        : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable;
    return qdResult117(input.action, input.quoteId, 'conflict', message, {
      discardId: input.discardId,
      opId: input.opId,
      marker: currentMarker,
      revision: currentRevision,
      fields: currentFields,
      reason: failure ?? 'conflicto',
    });
  }
  if (pendingExact !== undefined && pendingMine !== null
    && pendingMine.action === input.action && pendingMine.discardId === input.discardId) {
    return qdResult117(input.action, input.quoteId, 'pending', QUOTE_DESK_DISCARD_117_LABELS.pending, {
      discardId: input.discardId,
      opId: input.opId,
      marker: currentMarker,
      revision: currentRevision,
      fields: currentFields,
      reason: 'pendiente',
    });
  }
  if (pendingExact !== undefined) {
    return qdResult117(input.action, input.quoteId, 'conflict', QUOTE_DESK_DISCARD_117_LABELS.unavailable, {
      discardId: input.discardId,
      opId: input.opId,
      marker: currentMarker,
      revision: currentRevision,
      fields: currentFields,
      reason: 'pendiente',
    });
  }

  const exactCanonical = (): boolean => {
    if (canonical === null || canonical.seq <= 0 || canonical.revision <= 0) return false;
    if (canonical.lastOpId !== input.opId) return false;
    if (outcome !== null && outcome.status === 'acknowledged') {
      if (outcome.canonicalRevision !== null && canonical.revision !== outcome.canonicalRevision) return false;
      if (outcome.discardedAt !== null && input.discardedAt !== null && outcome.discardedAt !== input.discardedAt) return false;
    }
    if (input.action === 'discard') {
      const marker = readDiscard117(canonical.fields);
      const expectedAt = input.discardedAt ?? outcome?.discardedAt ?? null;
      if (marker === null || marker.discardId !== input.discardId) return false;
      if (expectedAt !== null && marker.discardedAt !== expectedAt) return false;
      return qdSameFields117(withoutDiscard117(canonical.fields), input.expectedFields);
    }
    const raw = canonical.fields[DISCARD_117_FIELD];
    if (raw !== undefined && raw !== null) return false;
    return qdSameFields117(withoutDiscard117(canonical.fields), input.expectedFields);
  };
  if (exactCanonical()) {
    return qdResult117(input.action, input.quoteId, 'acknowledged', '', {
      discardId: input.discardId,
      opId: input.opId,
      marker: input.action === 'discard' ? currentMarker : null,
      revision: currentRevision,
      fields: currentFields,
    });
  }
  if (outcome?.status === 'acknowledged') {
    return qdResult117(input.action, input.quoteId, 'conflict',
      input.action === 'discard' ? QUOTE_DESK_DISCARD_117_LABELS.conflict : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable, {
        discardId: input.discardId,
        opId: input.opId,
        marker: currentMarker,
        revision: currentRevision,
        fields: currentFields,
        reason: 'cambio',
      });
  }
  if (mode === 'write' && (syncError || syncState !== 'synced')) {
    return qdResult117(input.action, input.quoteId, 'pending', QUOTE_DESK_DISCARD_117_LABELS.pending, {
      discardId: input.discardId,
      opId: input.opId,
      marker: currentMarker,
      revision: currentRevision,
      fields: currentFields,
      reason: 'pendiente',
    });
  }
  if (canonical === null || canonical.seq <= 0 || canonical.revision <= 0) {
    return qdResult117(input.action, input.quoteId, 'pending', QUOTE_DESK_DISCARD_117_LABELS.pending, {
      discardId: input.discardId,
      opId: input.opId,
      marker: currentMarker,
      revision: currentRevision,
      fields: currentFields,
      reason: 'pendiente',
    });
  }
  return qdResult117(input.action, input.quoteId, 'conflict',
    input.action === 'discard' ? QUOTE_DESK_DISCARD_117_LABELS.conflict : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable, {
      discardId: input.discardId,
      opId: input.opId,
      marker: currentMarker,
      revision: currentRevision,
      fields: currentFields,
      reason: 'cambio',
    });
}

type QdObserveOpInput117 = {
  action: 'discard' | 'restore';
  quoteId: string;
  discardId?: string;
  opId?: string;
  discardedAt?: string;
};

/** #635: rama opId compartida; `read` nunca sincroniza ni escribe en la cola. */
async function qdObserveByOp117(
  deps: CatalogDeps,
  input: QdObserveOpInput117,
  live: () => boolean,
  mode: 'read' | 'write',
): Promise<QuoteDeskDiscard117Result> {
  const action = input.action;
  const unavailable = action === 'discard'
    ? QUOTE_DESK_DISCARD_117_LABELS.unavailable
    : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable;
  if (!live()) {
    return qdResult117(action, input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, { reason: 'sesion' });
  }
  const prior = await qdFindPrior117(deps, input.quoteId, action, {
    ...(input.opId !== undefined ? { opId: input.opId } : {}),
    ...(input.discardId !== undefined ? { discardId: input.discardId } : {}),
  });
  if (prior !== null && input.discardId !== undefined && prior.discardId !== input.discardId) {
    return qdResult117(action, input.quoteId, 'conflict', unavailable, {
      discardId: input.discardId, opId: prior.opId, reason: 'discardId',
    });
  }
  const local = await deps.store.getRecord('quote', input.quoteId);
  if (!local || local.deleted) {
    return qdResult117(action, input.quoteId, 'rejected',
      action === 'discard' ? QUOTE_DESK_DISCARD_117_LABELS.notDraft : unavailable, {
        discardId: prior?.discardId ?? input.discardId ?? null,
        opId: prior?.opId ?? input.opId ?? null,
        reason: 'no_encontrada',
      });
  }
  const marker = readDiscard117(local.fields);
  const discardId = prior?.discardId ?? input.discardId ?? marker?.discardId;
  const opId = prior?.opId ?? input.opId;
  if (discardId === undefined || opId === undefined || !QD_ID_117.test(discardId) || opId.length === 0) {
    return qdResult117(action, input.quoteId, 'rejected', unavailable, {
      discardId: discardId ?? null, opId: opId ?? null, reason: 'opId',
    });
  }
  const discardedAt = action === 'discard'
    ? (prior?.discardedAt ?? marker?.discardedAt ?? input.discardedAt ?? null)
    : null;
  return await qdObserveAck117(deps, {
    action,
    quoteId: input.quoteId,
    discardId,
    discardedAt,
    expectedFields: withoutDiscard117(local.fields),
    opId,
  }, live, mode);
}

/** #635: lectura pura de descarte/restitución por opId exacto; nunca run/api.change/engine.sync. */
export async function observeQuoteDeskDraft117(
  deps: CatalogDeps,
  input: QuoteDeskDiscard117ObserveInput,
  live: () => boolean = () => true,
): Promise<QuoteDeskDiscard117Result> {
  const unavailable = input.action === 'discard'
    ? QUOTE_DESK_DISCARD_117_LABELS.unavailable
    : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable;
  if (!live()) {
    return qdResult117(input.action, input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, { reason: 'sesion' });
  }
  if (typeof input.opId !== 'string' || input.opId.length === 0) {
    return qdResult117(input.action, input.quoteId, 'rejected', unavailable, {
      discardId: input.discardId ?? null, reason: 'opId',
    });
  }
  if (typeof input.discardId !== 'string' || !QD_ID_117.test(input.discardId)) {
    return qdResult117(input.action, input.quoteId, 'rejected', unavailable, {
      discardId: input.discardId ?? null, opId: input.opId, reason: 'discardId',
    });
  }
  return await qdObserveByOp117(deps, {
    action: input.action,
    quoteId: input.quoteId,
    discardId: input.discardId,
    opId: input.opId,
    ...(input.discardedAt !== undefined ? { discardedAt: input.discardedAt } : {}),
  }, live, 'read');
}

export async function discardQuoteDeskDraft117(
  deps: CatalogDeps,
  ctx: Catalog117,
  input: QuoteDeskDiscard117DiscardInput,
  live: () => boolean = () => true,
): Promise<QuoteDeskDiscard117Result> {
  if (!quoteDeskDiscard117Enabled()) {
    return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.unavailable, { reason: 'gate' });
  }
  if (!live()) {
    return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, { reason: 'sesion' });
  }
  const prior = await qdFindPrior117(deps, input.quoteId, 'discard', {
    ...(input.opId !== undefined ? { opId: input.opId } : {}),
    ...(input.discardId !== undefined ? { discardId: input.discardId } : {}),
  });
  if (input.opId !== undefined || prior !== null) {
    const opId = prior?.opId ?? input.opId;
    return await qdObserveByOp117(deps, {
      action: 'discard',
      quoteId: input.quoteId,
      ...(input.discardId !== undefined ? { discardId: input.discardId } : {}),
      ...(opId !== undefined ? { opId } : {}),
      ...(input.discardedAt !== undefined ? { discardedAt: input.discardedAt } : {}),
    }, live, 'write');
  }
  const info = await readQuoteDeskDiscard117(deps, ctx, input.quoteId);
  if (!live()) {
    return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, { reason: 'sesion' });
  }
  if (info.pending !== null) {
    const pendingId = info.pending.discardId;
    if (info.pending.action === 'discard'
      && (input.discardId === undefined || input.discardId === pendingId)) {
      const local = await deps.store.getRecord('quote', input.quoteId);
      if (!local || local.deleted) {
        return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.notDraft, { reason: 'no_encontrada' });
      }
      const marker = readDiscard117(local.fields);
      return await qdObserveAck117(deps, {
        action: 'discard',
        quoteId: input.quoteId,
        discardId: pendingId,
        discardedAt: marker?.discardedAt ?? input.discardedAt ?? null,
        expectedFields: withoutDiscard117(local.fields),
        opId: info.pending.opId,
      }, live, 'write');
    }
    return qdResult117('discard', input.quoteId, 'conflict', QUOTE_DESK_DISCARD_117_LABELS.unavailable, {
      discardId: input.discardId ?? pendingId,
      reason: 'pendiente',
    });
  }
  if (!info.eligibleDiscard || info.reason !== null || info.marker !== null) {
    return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.notDraft, {
      reason: info.reason ?? 'no_borrador',
    });
  }
  if (!Number.isSafeInteger(input.expectedRevision) || input.expectedRevision !== info.revision) {
    return qdResult117('discard', input.quoteId, 'conflict', QUOTE_DESK_DISCARD_117_LABELS.conflict, {
      discardId: input.discardId ?? null,
      revision: info.revision,
      reason: 'revision',
    });
  }
  const engine = qdEngine117(deps);
  if (engine === null) {
    return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.unavailable, { reason: 'engine' });
  }
  const discardId = input.discardId ?? deps.newId();
  if (!QD_ID_117.test(discardId)) {
    return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.unavailable, { reason: 'discardId' });
  }
  const discardedAt = input.discardedAt ?? deps.now();
  const encoded = encodeDiscard117({ discardId, discardedAt });
  if (encoded === null) {
    return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.unavailable, { discardId, reason: 'fecha' });
  }
  let op: Operation;
  try {
    op = await engine.discardQuoteDraft117(input.quoteId, { discardId, discardedAt }, input.expectedRevision);
  } catch (error) {
    const message = error instanceof Error && error.message.trim() ? error.message.trim() : QUOTE_DESK_DISCARD_117_LABELS.unavailable;
    const stale = /cambi[oó]|revisi[oó]n/i.test(message);
    return qdResult117('discard', input.quoteId, stale ? 'conflict' : 'rejected', message, { discardId, reason: stale ? 'revision' : 'escritura' });
  }
  if (!live()) {
    return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, { discardId, opId: op.opId, reason: 'sesion' });
  }
  const opProblem = qdValidateOp117(op, input.quoteId, 'discard', input.expectedRevision, discardId, encoded);
  if (opProblem !== null) {
    return qdResult117('discard', input.quoteId, 'conflict',
      opProblem === 'revision' ? QUOTE_DESK_DISCARD_117_LABELS.conflict : QUOTE_DESK_DISCARD_117_LABELS.unavailable,
      { discardId, opId: op.opId, reason: opProblem });
  }
  const local = await deps.store.getRecord('quote', input.quoteId);
  if (!local || local.deleted) {
    return qdResult117('discard', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.notDraft, {
      discardId, opId: op.opId, reason: 'no_encontrada',
    });
  }
  return await qdObserveAck117(deps, {
    action: 'discard',
    quoteId: input.quoteId,
    discardId,
    discardedAt,
    expectedFields: withoutDiscard117(local.fields),
    opId: op.opId,
  }, live, 'write');
}

export async function restoreQuoteDeskDraft117(
  deps: CatalogDeps,
  ctx: Catalog117,
  input: QuoteDeskDiscard117RestoreInput,
  live: () => boolean = () => true,
): Promise<QuoteDeskDiscard117Result> {
  if (!quoteDeskDiscard117Enabled()) {
    return qdResult117('restore', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable, { reason: 'gate' });
  }
  if (!live()) {
    return qdResult117('restore', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, { reason: 'sesion' });
  }
  if (typeof input.discardId !== 'string' || !QD_ID_117.test(input.discardId)) {
    return qdResult117('restore', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable, { reason: 'discardId' });
  }
  const prior = await qdFindPrior117(deps, input.quoteId, 'restore', {
    ...(input.opId !== undefined ? { opId: input.opId } : {}),
    discardId: input.discardId,
  });
  if (input.opId !== undefined || prior !== null) {
    const opId = prior?.opId ?? input.opId;
    return await qdObserveByOp117(deps, {
      action: 'restore',
      quoteId: input.quoteId,
      discardId: input.discardId,
      ...(opId !== undefined ? { opId } : {}),
    }, live, 'write');
  }
  const info = await readQuoteDeskDiscard117(deps, ctx, input.quoteId);
  if (!live()) {
    return qdResult117('restore', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, { reason: 'sesion' });
  }
  if (info.pending !== null) {
    if (info.pending.action !== 'restore' || info.pending.discardId !== input.discardId) {
      return qdResult117('restore', input.quoteId, 'conflict', QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable, {
        discardId: input.discardId, reason: 'pendiente',
      });
    }
    const local = await deps.store.getRecord('quote', input.quoteId);
    if (!local || local.deleted) {
      return qdResult117('restore', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable, {
        discardId: input.discardId, reason: 'no_encontrada',
      });
    }
    return await qdObserveAck117(deps, {
      action: 'restore',
      quoteId: input.quoteId,
      discardId: input.discardId,
      discardedAt: null,
      expectedFields: withoutDiscard117(local.fields),
      opId: info.pending.opId,
    }, live, 'write');
  }
  if (!info.eligibleRestore || info.marker === null || info.marker.discardId !== input.discardId) {
    return qdResult117('restore', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable, {
      discardId: input.discardId,
      marker: info.marker,
      revision: info.revision,
      reason: info.reason ?? 'no_descartado',
    });
  }
  if (input.expectedRevision !== undefined && input.expectedRevision !== info.revision) {
    return qdResult117('restore', input.quoteId, 'conflict', QUOTE_DESK_DISCARD_117_LABELS.conflict, {
      discardId: input.discardId, marker: info.marker, revision: info.revision, reason: 'revision',
    });
  }
  const expectedRevision = input.expectedRevision ?? info.revision;
  const engine = qdEngine117(deps);
  if (engine === null) {
    return qdResult117('restore', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable, {
      discardId: input.discardId, reason: 'engine',
    });
  }
  const before = await deps.store.getRecord('quote', input.quoteId);
  if (!before || before.deleted) {
    return qdResult117('restore', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable, {
      discardId: input.discardId, reason: 'no_encontrada',
    });
  }
  const expectedFields = withoutDiscard117(before.fields);
  let op: Operation;
  try {
    op = await engine.restoreQuoteDraft117(input.quoteId, input.discardId, expectedRevision);
  } catch (error) {
    const message = error instanceof Error && error.message.trim() ? error.message.trim() : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable;
    const stale = /cambi[oó]|revisi[oó]n/i.test(message);
    return qdResult117('restore', input.quoteId, stale ? 'conflict' : 'rejected', message, { discardId: input.discardId, reason: stale ? 'revision' : 'escritura' });
  }
  if (!live()) {
    return qdResult117('restore', input.quoteId, 'rejected', QUOTE_DESK_DISCARD_117_LABELS.session, {
      discardId: input.discardId, opId: op.opId, reason: 'sesion',
    });
  }
  const opProblem = qdValidateOp117(op, input.quoteId, 'restore', expectedRevision, input.discardId, null);
  if (opProblem !== null) {
    return qdResult117('restore', input.quoteId, 'conflict',
      opProblem === 'revision' ? QUOTE_DESK_DISCARD_117_LABELS.conflict : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable,
      { discardId: input.discardId, opId: op.opId, reason: opProblem });
  }
  return await qdObserveAck117(deps, {
    action: 'restore',
    quoteId: input.quoteId,
    discardId: input.discardId,
    discardedAt: null,
    expectedFields,
    opId: op.opId,
  }, live, 'write');
}

export type QuoteDeskDiscard117Runner = <T>(
  work: (deps: CatalogDeps, live: () => boolean) => Promise<T>,
) => Promise<T | null>;

/** Construye el port de QuoteDesk con el guard de sesión que aporta el shell. */
export function createQuoteDeskDiscard117Port(options: {
  deps: () => CatalogDeps;
  live: () => boolean;
  run: QuoteDeskDiscard117Runner;
}): QuoteDeskDiscard117Port {
  const rejected = (
    action: 'discard' | 'restore',
    quoteId: string,
    reason: string,
    patch: Partial<QuoteDeskDiscard117Result> = {},
  ): QuoteDeskDiscard117Result => qdResult117(
    action,
    quoteId,
    'rejected',
    reason === 'sesion'
      ? QUOTE_DESK_DISCARD_117_LABELS.session
      : action === 'discard'
        ? QUOTE_DESK_DISCARD_117_LABELS.unavailable
        : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable,
    { reason, ...patch },
  );
  return {
    read: async (ctx, quoteId) => {
      if (!options.live()) {
        return {
          quoteId,
          revision: 0,
          eligible: false,
          eligibleDiscard: false,
          eligibleRestore: false,
          reason: 'sesion',
          marker: null,
          pending: null,
        };
      }
      return await readQuoteDeskDiscard117(options.deps(), ctx, quoteId);
    },
    observe: async (_ctx, input) => {
      if (!options.live()) return rejected(input.action, input.quoteId, 'sesion');
      return await observeQuoteDeskDraft117(options.deps(), input, options.live);
    },
    discard: async (ctx, input) => {
      if (!options.live()) return rejected('discard', input.quoteId, 'sesion');
      const result = await options.run((deps, live) => discardQuoteDeskDraft117(deps, ctx, input, live));
      return result ?? rejected('discard', input.quoteId, 'sesion');
    },
    restore: async (ctx, input) => {
      if (!options.live()) return rejected('restore', input.quoteId, 'sesion');
      const result = await options.run((deps, live) => restoreQuoteDeskDraft117(deps, ctx, input, live));
      return result ?? rejected('restore', input.quoteId, 'sesion');
    },
  };
}

type QuoteDeskProps117 = React.ComponentProps<typeof QuoteWorkspace117> & {
  port: Port117;
  commit?: typeof saveWorkspace117;
  reviewFactory?: ReviewFactory117;
  initialList?: boolean;
  /** #624 · P-129: permiso de pedidos y ejecutor con el guard de escritura de la sesión. */
  canCounterSale117?: boolean;
  runCounterSale117?: <T>(work: (deps: CatalogDeps) => Promise<T>) => Promise<T | null>;
  /** #624: abre el detalle del pedido canónico tras el ACK sin desmontar la hoja que conserva Deshacer. */
  onSaleOrder117?: (orderId: string, quoteId: string) => void;
  /** #624: cierra el detalle del pedido cuando la reversión vuelve al menú de origen. */
  onSaleClosed117?: () => void;
  /** #624: cierre externo (navegación desde el detalle) de la hoja de venta en mostrador. */
  counterSaleCloseToken?: number;
  /** Avisos (F-24): abre directamente la cotización concreta en lugar de «Mis cotizaciones». */
  initialQuoteId?: string;
  initialQuoteAction?: 'draft' | 'book';
  /** «Volver» de un borrador o Apartar abiertos desde Avisos regresa a la bandeja con el foco en el aviso. */
  onNoticeBack?: () => void;
  /** #635: port de descarte/restitución ligado al Engine candidato. */
  discardPort?: QuoteDeskDiscard117Port;
  /** #647 · «Guardar como ramo nuevo» en ⋮ solo con permiso de catálogo. */
  canSaveModel117?: boolean;
  /** #657 · Abre el pedido existente de una cotización convertida (y su comprobante si se pide). */
  onOpenOrder118?: (orderId: string, receipt?: boolean) => void;
  /** #657 · Abre el detalle exacto con un intent declarativo, sin clics globales ni polling. */
  onOpenOrderIntent118?: (orderId: string, kind: OrderDetailIntentKind118) => void;
  /** #657 · Pedidos reales de la Agenda de hoy (mismo useOrders117/readAgenda117 de Agenda). */
  homeOrders?: OrdersProps117;
};
type ListMode117 = { back: boolean; waiting: boolean; filter?: DraftFilter117 };
/** #597 · De dónde se abrió el borrador: su «Volver» regresa ahí (regla 9: retorno al origen). */
type Origin117 = { kind: 'home' } | { kind: 'list'; mode: ListMode117 } | { kind: 'clients' } | { kind: 'notices' };
/** #597 · A dónde lleva salir del borrador: «Volver» (su origen) o una pestaña. */
type Leave117 = WorkshopTarget117 | 'back';
type LeaveAsk117 = { leave: Leave117; fresh: boolean; incomplete: boolean };

/** #597 · Qué recibe el foco después de una transición (web). */
type Focus117 = 'book' | 'editor' | 'heading' | 'menu' | 'editorMenu' | 'discardMenu' | 'discardUndo' | 'restoredRow';
type QuoteMenu117 = {
  state: Workspace117;
  current: () => Workspace117 | null;
  quoteId: string;
};
type Opened117 = {
  state: Workspace117;
  base: SavedWorkspace117['base'];
  key: string;
  baseVersion: number;
};
type Feed117 = { key: string; port: Port117; rows: DraftRow117[] };
type Toast117 = { id: number; text: string };
type DiscardConfirm117 = {
  quoteId: string;
  expectedRevision: number;
  discardId: string;
  opId: string | null;
  phase: 'confirm' | 'busy' | 'pending' | 'error';
  message: string | null;
};
type DiscardUndo117 = {
  quoteId: string;
  discardId: string;
  expectedRevision: number;
  opId: string | null;
  phase: 'ready' | 'busy' | 'pending' | 'error';
  message: string | null;
};

const EMPTY_DRAFTS117: DraftRow117[] = [];
const SAVED117 = 'Borrador guardado en Mis cotizaciones';
const UNDO_FAILED117 = 'No se pudo deshacer. Quedó en Falta apartar.';
const UNDO_WAITING117 = 'No se pudo deshacer. Quedó en Por responder.';
const BOOK_WAITING117 = 'No se pudo apartar. Quedó en Por responder.';
/** El pedido ya existe (se guardó mientras se salía de Apartar): no se deshizo nada. */
const BOOKED117 = 'El pedido ya quedó apartado.';
const UNAVAILABLE117 = 'Esta función aún no está disponible.';
const MENU_ENTRY_SELECTOR117 = '[data-testid="quote-menu-save-model-117"], [data-testid="counter-sale-117-menu-entry"], [data-testid="discard-draft-117-menu-entry"]';
const FOCUS117: Record<Focus117, string> = {
  book: '[data-testid="book-page"] h1',
  editor: '[data-testid="editor-book"], [data-testid="editor-preview"]',
  heading: 'h1, [role="heading"]',
  menu: `[data-testid="editor-menu"], [data-testid="editor-more-117"], [data-testid="editor-options-117"], [data-testid="quote-options-117"], [data-testid="quote-menu-117"], [data-testid="quote-menu-panel-117"], [data-testid="quote-menu-save-model-117"], [data-testid="discard-draft-117-menu-entry"], [data-testid="counter-sale-117-menu-entry"], [role="heading"], h1`,
  editorMenu: '[data-testid="editor-menu"]',
  discardMenu: '[data-testid="discard-draft-117-menu-entry"]',
  discardUndo: '[data-testid="discard-draft-117-undo"]',
  restoredRow: '[data-testid="draft-resume"], [data-testid^="draft-row-"]',
};
/** Un `document` falso de pruebas puede existir sin los constructores del DOM. */
const isHTMLElement117 = (value: unknown): value is HTMLElement =>
  typeof HTMLElement !== 'undefined' && value instanceof HTMLElement;
const isNode117 = (value: unknown): value is Node =>
  typeof Node !== 'undefined' && value instanceof Node;
/** #597 · Destinos que la entrada sabe abrir; salir del borrador hacia ellos lo guarda primero. */
const LEAVE_TARGETS117: ReadonlySet<WorkshopTarget117> = new Set<WorkshopTarget117>(['home', 'agenda', 'clients', 'more', 'alerts']);
const TOAST_INK117 = '#132e52';
const TOAST_CREAM117 = '#ffffff';

export function QuoteDesk117(props: QuoteDeskProps117) {
  const [fontsLoaded] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });
  const scopeRef = useRef({ store: props.port.deps.store, author: props.port.deps.author, serial: 0 });
  if (scopeRef.current.store !== props.port.deps.store || scopeRef.current.author !== props.port.deps.author) {
    scopeRef.current.store = props.port.deps.store;
    scopeRef.current.author = props.port.deps.author;
    scopeRef.current.serial += 1;
  }
  const scopeKey = JSON.stringify([props.ctx.data.workshop, props.ctx.data.sessionKey, scopeRef.current.serial]);
  return <QuoteDeskBody117 key={scopeKey} desk={props} fontsLoaded={fontsLoaded} />;
}

function QuoteDeskBody117({ desk, fontsLoaded }: { desk: QuoteDeskProps117; fontsLoaded: boolean }) {
  const props = desk;
  const [list, setList] = useState<ListMode117 | null>(
    props.initialQuoteId !== undefined ? null : props.initialList ? { back: true, waiting: false } : null,
  );
  const [opened, setOpened] = useState<Opened117 | null>(null);
  const [editorSeq, setEditorSeq] = useState(0);
  const [rowsState, setRowsState] = useState<Feed117 | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState<Toast117 | null>(null);
  const [review, setReview] = useState<ReviewProps117 | null>(null);
  const [toastBottom, setToastBottom] = useState<number | null>(null);
  const [leaveAsk, setLeaveAsk] = useState<LeaveAsk117 | null>(null);
  const [counterSale, setCounterSale] = useState<{ key: number; quoteId: string } | null>(null);
  const [counterSaleRefreshKey, setCounterSaleRefreshKey] = useState(0);
  const [quoteMenu, setQuoteMenu] = useState<QuoteMenu117 | null>(null);
  const [workspaceCommand, setWorkspaceCommand] = useState<{ id: number; kind: 'newModel' | 'preview' } | null>(null);
  const [quoteIntent, setQuoteIntent] = useState<QuoteGestureIntent118 | null>(null);
  const [answerShareIntent, setAnswerShareIntent] = useState<{ token: number; quoteId: string; scope: string; kind: 'share' | 'copyMessage' } | null>(null);
  const [reviewCopyIntent, setReviewCopyIntent] = useState<{ token: number; quoteId: string; scope: string } | null>(null);
  const [menuSaving, setMenuSaving] = useState(false);
  const [menuCheck, setMenuCheck] = useState<{ quoteId: string; saved: boolean } | null>(null);
  const [discardCheck, setDiscardCheck] = useState<{ quoteId: string; info: QuoteDeskDiscard117Info | null; loading: boolean } | null>(null);
  const [discardConfirm, setDiscardConfirm] = useState<DiscardConfirm117 | null>(null);
  const [discardUndo, setDiscardUndo] = useState<DiscardUndo117 | null>(null);
  const appLocked = useAppLocked117();
  const pedidosInicio = usePedidosInicio118(props.homeOrders);
  const [avisoPedido, setAvisoPedido] = useState<AvisoPedidoInicio118 | null>(null);
  const rootRef = useRef<View>(null);
  const mainRef = useRef<View>(null);
  const menuPanelRef = useRef<View>(null);
  const quoteMenuRef = useRef<QuoteMenu117 | null>(quoteMenu);
  quoteMenuRef.current = quoteMenu;
  const menuSavingRef = useRef(menuSaving);
  menuSavingRef.current = menuSaving;
  const counterSaleRef = useRef(counterSale);
  counterSaleRef.current = counterSale;
  const discardPortRef = useRef(props.discardPort);
  discardPortRef.current = props.discardPort;
  const discardConfirmRef = useRef<DiscardConfirm117 | null>(discardConfirm);
  discardConfirmRef.current = discardConfirm;
  const discardUndoRef = useRef<DiscardUndo117 | null>(discardUndo);
  discardUndoRef.current = discardUndo;
  const discardBusyRef = useRef(false);
  const discardUndoBusyRef = useRef(false);
  const discardTicketRef = useRef(0);
  const discardSeqRef = useRef(0);
  const discardObserveRef = useRef(new Map<string, Promise<QuoteDeskDiscard117Result | null>>());
  const menuOriginRef = useRef<HTMLElement | null>(null);
  const listRef = useRef(list);
  listRef.current = list;
  const originRef = useRef<Origin117>(
    props.initialQuoteId !== undefined ? { kind: 'notices' } : props.presetClient !== undefined ? { kind: 'clients' } : { kind: 'home' },
  );
  const onNoticeBackRef = useRef(props.onNoticeBack);
  onNoticeBackRef.current = props.onNoticeBack;
  const initialNoticeOpenedRef = useRef<string | null>(null);
  const bookDraftRef = useRef<NonNullable<ReviewProps117['bookDraft']>['current']>(null);
  const bookOptionRef = useRef<string | null>(null);
  const focusRef = useRef<Focus117 | null>(null);
  const bookLeaveRef = useRef<((target: WorkshopTarget117) => void) | null>(null);
  const canBookRef = useRef(props.canBook117);
  canBookRef.current = props.canBook117;
  const canCounterSaleRef = useRef(props.canCounterSale117);
  canCounterSaleRef.current = props.canCounterSale117;
  const canSaveModelRef = useRef(props.canSaveModel117);
  canSaveModelRef.current = props.canSaveModel117;
  const workspaceCommandSeqRef = useRef(0);
  const quoteIntentSeqRef = useRef(0);
  const quoteIntentRef = useRef<QuoteGestureIntent118 | null>(null);
  const clearWorkspaceCommand = useCallback((id: number): void => {
    setWorkspaceCommand((previous) => (previous !== null && previous.id === id ? null : previous));
  }, []);
  const cancelQuoteIntent = useCallback((): void => {
    quoteIntentSeqRef.current += 1;
    quoteIntentRef.current = null;
    // El gesto pendiente también cancela su lectura en curso: nunca debe abrir otra fila después.
    ticketRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setQuoteIntent(null);
    setAnswerShareIntent(null);
    setReviewCopyIntent(null);
    setWorkspaceCommand(null);
  }, []);
  const finishShareIntent = useCallback((token: number): void => {
    setAnswerShareIntent((current) => (current !== null && current.token === token ? null : current));
  }, []);
  const finishCopyIntent = useCallback((token: number): void => {
    setReviewCopyIntent((current) => (current !== null && current.token === token ? null : current));
  }, []);
  const counterSaleOriginRef = useRef<HTMLElement | null>(null);
  const counterSaleSeqRef = useRef(0);
  const counterSaleCloseTokenRef = useRef(props.counterSaleCloseToken ?? 0);

  const propsRef = useRef(props);
  propsRef.current = props;
  const appLockedRef = useRef(appLocked);
  appLockedRef.current = appLocked;
  const pedidosInicioRef = useRef(pedidosInicio);
  pedidosInicioRef.current = pedidosInicio;
  const homeOrdersRef = useRef(props.homeOrders);
  homeOrdersRef.current = props.homeOrders;
  const openOrderIntentRef = useRef(props.onOpenOrderIntent118);
  openOrderIntentRef.current = props.onOpenOrderIntent118;
  const avisoPedidoSeqRef = useRef(0);
  const ctxRef = useRef(props.ctx);
  const portRef = useRef(props.port);
  const lockedRef = useRef(props.locked);
  const onHandoffRef = useRef(props.onHandoff);
  const commitRef = useRef(props.commit);
  const openedRef = useRef<Opened117 | null>(null);
  const mountedRef = useRef(true);
  const generationRef = useRef(0);
  const baseVersionRef = useRef(0);
  const ticketRef = useRef(0);
  const readSeqRef = useRef(0);
  const busyRef = useRef(false);
  const toastSeqRef = useRef(0);
  const reviewFactoryRef = useRef(props.reviewFactory);
  const reviewTokenRef = useRef(0);

  const prevCtxRef = useRef(props.ctx);
  const prevKeyRef = useRef(props.ctx.key);
  const prevPortRef = useRef(props.port);
  const prevLockedRef = useRef(props.locked);

  const setOpenedSafe = useCallback((next: Opened117 | null): void => {
    openedRef.current = next;
    setOpened(next);
  }, []);

  const showToast = useCallback((text: string): void => {
    if (!mountedRef.current || lockedRef.current) return;
    const id = ++toastSeqRef.current;
    setToast({ id, text });
  }, []);

  /** #624 · Abre la hoja P-129 sobre el borrador sin desmontar el menú de origen. */
  const openCounterSale = useCallback((quoteId: string, info?: CounterSale117Info): void => {
    if (!counterSale117EntryEnabled()) return;
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    if (quoteId.length === 0) return;
    if (!portRef.current.current(ctxRef.current)) return;
    if (info !== undefined && !canSellCounterQuote117(info)) return;
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const active = document.activeElement;
      counterSaleOriginRef.current = isHTMLElement117(active) && active !== document.body
        ? active
        : null;
    }
    setToast(null);
    setCounterSale((previous) => {
      if (previous !== null) return previous;
      counterSaleSeqRef.current += 1;
      return { key: counterSaleSeqRef.current, quoteId };
    });
  }, []);

  /** #624 · Cierra P-129, avisa si hubo reversión y devuelve el foco al menú de origen. */
  const closeCounterSale = useCallback((notice?: string): void => {
    setCounterSale(null);
    setCounterSaleRefreshKey((key) => key + 1);
    propsRef.current.onSaleClosed117?.();
    if (notice !== undefined && notice.trim().length > 0) showToast(notice);
    focusRef.current = 'menu';
  }, [showToast]);

  /** #624 · Abre el menú real de opciones desde el único ⋮ del editor (QuoteWorkspace → QuoteDesk). */
  const openQuoteMenu = useCallback((state: Workspace117, current: () => Workspace117 | null, quoteId: string): void => {
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    if (quoteMenuRef.current !== null) return;
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const active = document.activeElement;
      menuOriginRef.current = isHTMLElement117(active) && active !== document.body
        ? active
        : null;
    }
    setMenuCheck(null);
    setDiscardCheck(null);
    setDiscardConfirm(null);
    setWorkspaceCommand(null);
    setQuoteMenu({ state, current, quoteId });
  }, []);

  const closeQuoteMenu = useCallback((): void => {
    if (menuSavingRef.current || discardConfirmRef.current !== null) return;
    setQuoteMenu(null);
    setMenuCheck(null);
    setDiscardCheck(null);
    setMenuSaving(false);
    menuSavingRef.current = false;
    focusRef.current = 'editorMenu';
  }, []);

  const openSaveModelFromMenu = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    if (canSaveModelRef.current !== true) {
      showToast('Tu cuenta no puede guardar ramos en el catálogo.');
      return;
    }
    const menu = quoteMenuRef.current;
    if (menu === null) return;
    const state = menu.current() ?? menu.state;
    if (state.page !== 'editor' || state.binding === null) return;
    closeQuoteMenu();
    workspaceCommandSeqRef.current += 1;
    setWorkspaceCommand({ id: workspaceCommandSeqRef.current, kind: 'newModel' });
  }, [closeQuoteMenu, showToast]);

  /** #624 · «Venta en mostrador» desde el menú: guarda el borrador propio si aún no existe y abre P-129. */
  const openCounterSaleFromMenu = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    if (canCounterSaleRef.current === false) {
      showToast('Tu cuenta no puede vender en mostrador.');
      return;
    }
    const menu = quoteMenuRef.current;
    if (menu === null) return;
    const state = menu.current() ?? menu.state;
    const quoteId = state.binding?.pair.scope.proposal ?? menu.quoteId;
    if (quoteId.length === 0 || quoteId !== menu.quoteId) return;
    const portNow = portRef.current;
    const ctxNow = ctxRef.current;
    if (!portNow.current(ctxNow)) return;
    const generation = generationRef.current;
    const key = ctxNow.key;
    const ticket = ++ticketRef.current;
    const openedNow = openedRef.current;
    const base = openedNow !== null && openedNow.baseVersion === baseVersionRef.current && openedNow.key === key
      ? openedNow.base
      : null;
    busyRef.current = true;
    setBusy(true);
    setMenuSaving(true);
    menuSavingRef.current = true;
    setToast(null);
    const release = (): void => {
      busyRef.current = false;
      if (mountedRef.current) {
        setBusy(false);
        setMenuSaving(false);
      }
      menuSavingRef.current = false;
    };
    const stale = (): boolean => (
      ticketRef.current !== ticket
      || generationRef.current !== generation
      || ctxRef.current !== ctxNow
      || ctxRef.current.key !== key
      || portRef.current !== portNow
    );
    void (async () => {
      try {
        let recordExists = false;
        try {
          const record = await portNow.deps.store.getRecord('quote', quoteId);
          recordExists = record !== null && !record.deleted;
        } catch {
          recordExists = false;
        }
        if (stale()) return;
        if (!mountedRef.current || lockedRef.current) {
          release();
          return;
        }
        if (!portNow.current(ctxNow)) {
          release();
          return;
        }
        let currentQuoteId = quoteId;
        if (!recordExists) {
          let saved: SavedWorkspace117 | null;
          try {
            const commit = commitRef.current ?? saveWorkspace117;
            saved = await commit(portNow, state, menu.current, base);
          } catch {
            saved = null;
          }
          if (stale()) return;
          if (!mountedRef.current) return;
          if (lockedRef.current) {
            release();
            return;
          }
          if (!portNow.current(ctxNow)) {
            release();
            return;
          }
          if (saved === null) {
            release();
            showToast('Sin guardar');
            return;
          }
          currentQuoteId = saved.state.binding?.pair.scope.proposal ?? quoteId;
          const nextLast = saved.state.binding?.pair.scope.proposal ?? null;
          if (typeof nextLast === 'string') setLastId(nextLast);
          setOpenedSafe({ state: saved.state, base: saved.base, key, baseVersion: baseVersionRef.current });
          setMenuCheck({ quoteId, saved: true });
          setCounterSaleRefreshKey((value) => value + 1);
          setQuoteMenu((previous) => (previous === null ? previous : { ...previous, state: saved.state }));
        }
        let info: CounterSale117Info;
        try {
          info = await counterQuoteSaleInfo117(portNow.deps, currentQuoteId, {
            permission: canCounterSaleRef.current !== false,
          });
        } catch (error) {
          release();
          if (mountedRef.current && !lockedRef.current) {
            showToast(error instanceof Error && error.message.trim()
              ? error.message
              : counterSale117EligibilityMessage(null));
          }
          return;
        }
        if (stale()) return;
        if (!mountedRef.current || lockedRef.current) {
          release();
          return;
        }
        if (!portNow.current(ctxNow)) {
          release();
          return;
        }
        if (!canSellCounterQuote117(info)) {
          release();
          setCounterSaleRefreshKey((value) => value + 1);
          showToast(counterSale117EligibilityMessage(info.reason));
          return;
        }
        release();
        openCounterSale(currentQuoteId, info);
      } catch (error) {
        release();
        if (mountedRef.current && !lockedRef.current) {
          showToast(error instanceof Error && error.message.trim()
            ? error.message
            : counterSale117EligibilityMessage(null));
        }
      }
    })();
  }, [openCounterSale, setOpenedSafe, showToast]);

  const loadDrafts = useCallback(async (): Promise<void> => {
    const read = ++readSeqRef.current;
    if (!mountedRef.current || lockedRef.current) return;
    const ctx = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctx)) {
      setRowsState(null);
      setLoading(false);
      setFailed(false);
      return;
    }
    const generation = generationRef.current;
    const key = ctx.key;
    setLoading(true);
    setFailed(false);
    let result: DraftRow117[] | null;
    try {
      result = await listDrafts117(port, ctx);
    } catch {
      result = null;
    }
    if (readSeqRef.current !== read) return;
    if (!mountedRef.current || lockedRef.current) return;
    const nowCtx = ctxRef.current;
    const nowPort = portRef.current;
    if (generationRef.current !== generation || nowCtx.key !== key || nowPort !== port) return;
    if (!nowPort.current(nowCtx)) {
      setRowsState(null);
      setLoading(false);
      setFailed(false);
      return;
    }
    if (result === null) {
      setLoading(false);
      setFailed(true);
      setRowsState(null);
      return;
    }
    setRowsState({ key, port, rows: result });
    setLoading(false);
    setFailed(false);
  }, []);

  /** #647: live check for sidecar marks; the writer stays behind the exact rollout switch. */
  const marksLive118 = useCallback((): boolean => {
    if (!mountedRef.current || lockedRef.current || !quoteMarks118WriterEnabled()) return false;
    const ctx = ctxRef.current;
    const port = portRef.current;
    try {
      return port.current(ctx);
    } catch {
      return false;
    }
  }, []);

  const archiveRow118 = useCallback(async (quoteId: string, archived: boolean): Promise<boolean> => {
    if (busyRef.current || !marksLive118()) return false;
    const ctx = ctxRef.current;
    const port = portRef.current;
    const generation = generationRef.current;
    const key = ctx.key;
    const live = (): boolean =>
      mountedRef.current && !lockedRef.current && quoteMarks118WriterEnabled()
      && generationRef.current === generation && ctxRef.current.key === key && portRef.current === port
      && marksLive118();
    try {
      if (!live()) return false;
      const op = await archiveQuote118(port.deps, live, quoteId, archived);
      if (op === null || !live()) return false;
      await loadDrafts();
      return true;
    } catch {
      return false;
    }
  }, [loadDrafts, marksLive118]);

  const moveRowToBin118 = useCallback(async (quoteId: string): Promise<string | null> => {
    if (busyRef.current || !marksLive118()) return null;
    const ctx = ctxRef.current;
    const port = portRef.current;
    const generation = generationRef.current;
    const key = ctx.key;
    const live = (): boolean =>
      mountedRef.current && !lockedRef.current && quoteMarks118WriterEnabled()
      && generationRef.current === generation && ctxRef.current.key === key && portRef.current === port
      && marksLive118();
    try {
      if (!live()) return null;
      const op = await moveQuoteToBin118(port.deps, live, quoteId);
      if (op === null || !live()) return null;
      await loadDrafts();
      return op.opId;
    } catch {
      return null;
    }
  }, [loadDrafts, marksLive118]);

  const undoMoveRow118 = useCallback(async (quoteId: string, moveOpId: string): Promise<boolean> => {
    if (busyRef.current || !marksLive118()) return false;
    const ctx = ctxRef.current;
    const port = portRef.current;
    const generation = generationRef.current;
    const key = ctx.key;
    const live = (): boolean =>
      mountedRef.current && !lockedRef.current && quoteMarks118WriterEnabled()
      && generationRef.current === generation && ctxRef.current.key === key && portRef.current === port
      && marksLive118();
    try {
      if (!live()) return false;
      const op = await undoMoveQuoteToBin118(port.deps, live, quoteId, moveOpId);
      if (op === null || !live()) return false;
      await loadDrafts();
      return true;
    } catch {
      return false;
    }
  }, [loadDrafts, marksLive118]);

  const openList = useCallback((back: boolean, waiting: boolean, filter?: DraftFilter117): void => {
    if (!mountedRef.current || lockedRef.current) return;
    cancelQuoteIntent();
    const ctx = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctx)) return;
    ticketRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setOpenedSafe(null);
    setList(filter !== undefined ? { back, waiting, filter } : { back, waiting });
    void loadDrafts();
  }, [cancelQuoteIntent, loadDrafts, setOpenedSafe]);

  const nextDiscardId117 = useCallback((): string => {
    let raw = '';
    try {
      const current = propsRef.current as { nextId?: () => string; port: Port117 };
      const generate = current.nextId ?? current.port.deps.newId;
      if (typeof generate === 'function') raw = String(generate());
    } catch {
      raw = '';
    }
    if (QD_ID_117.test(raw)) return raw;
    discardSeqRef.current += 1;
    return `qd117_${Date.now().toString(36)}_${discardSeqRef.current}`;
  }, []);

  const pendingScope117 = useCallback((): QdPendingScope117 => ({
    author: String(portRef.current.deps.author ?? ''),
    workshop: String(ctxRef.current.data.workshop ?? ''),
    session: String(ctxRef.current.data.sessionKey ?? ''),
  }), []);

  const finishDiscardAck117 = useCallback((
    quoteId: string,
    discardId: string,
    expectedRevision: number,
    result: QuoteDeskDiscard117Result,
  ): void => {
    setDiscardConfirm(null);
    setDiscardCheck(null);
    setQuoteMenu(null);
    quoteMenuRef.current = null;
    menuOriginRef.current = null;
    setMenuCheck(null);
    setMenuSaving(false);
    menuSavingRef.current = false;
    setToast(null);
    setLastId(null);
    setDiscardUndo({
      quoteId,
      discardId: result.discardId ?? discardId,
      expectedRevision: result.revision ?? expectedRevision + 1,
      opId: null,
      phase: 'ready',
      message: null,
    });
    openList(false, false);
    focusRef.current = 'discardUndo';
  }, [openList]);

  const observeDiscardPending117 = useCallback(async (
    quoteId: string,
    stored: QdStoredPending117,
  ): Promise<QuoteDeskDiscard117Result | null> => {
    const portNow = discardPortRef.current;
    if (portNow === undefined || !quoteDeskDiscard117Enabled()) return null;
    if (discardBusyRef.current || discardUndoBusyRef.current) return null;
    if (!mountedRef.current || lockedRef.current || busyRef.current) return null;
    const ctxNow = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctxNow)) return null;
    const scope = pendingScope117();
    const key = qdPendingObserveKey117(scope, 'discard', quoteId, stored);
    const running = discardObserveRef.current.get(key);
    if (running !== undefined) return await running;
    const work = (async (): Promise<QuoteDeskDiscard117Result | null> => {
      const ticket = ++discardTicketRef.current;
      let opId = stored.opId;
      if (opId === null) {
        opId = await qdResolvePendingOp117(port.deps, quoteId, 'discard', stored);
        if (!mountedRef.current || discardTicketRef.current !== ticket || lockedRef.current) return null;
        if (!sameReviewScope117(ctxRef.current, portRef.current, ctxNow, port)) return null;
        if (opId === null) return null;
      }
      let result: QuoteDeskDiscard117Result;
      try {
        result = await portNow.observe(ctxNow, {
          action: 'discard',
          quoteId,
          expectedRevision: stored.expectedRevision,
          discardId: stored.discardId,
          opId,
        });
      } catch {
        return null;
      }
      if (!mountedRef.current || discardTicketRef.current !== ticket || lockedRef.current) return null;
      if (!sameReviewScope117(ctxRef.current, portRef.current, ctxNow, port)) return null;
      if (result.status === 'rejected' && (result.reason === 'sesion' || result.reason === 'gate')) return null;
      if (result.status === 'acknowledged') {
        qdClearPending117(scope, 'discard', quoteId);
        finishDiscardAck117(quoteId, stored.discardId, stored.expectedRevision, result);
        return result;
      }
      if (result.status === 'pending') {
        const nextOpId = result.opId ?? opId;
        setDiscardConfirm({
          quoteId,
          expectedRevision: stored.expectedRevision,
          discardId: stored.discardId,
          opId: nextOpId,
          phase: 'pending',
          message: result.message,
        });
        if (nextOpId !== stored.opId) {
          qdWritePending117(scope, {
            quoteId,
            action: 'discard',
            discardId: stored.discardId,
            opId: nextOpId,
            expectedRevision: stored.expectedRevision,
          });
        }
        return result;
      }
      qdClearPending117(scope, 'discard', quoteId);
      setDiscardConfirm({
        quoteId,
        expectedRevision: stored.expectedRevision,
        discardId: stored.discardId,
        opId: result.opId ?? opId,
        phase: 'error',
        message: result.message,
      });
      return result;
    })();
    discardObserveRef.current.set(key, work);
    try {
      return await work;
    } finally {
      if (discardObserveRef.current.get(key) === work) discardObserveRef.current.delete(key);
    }
  }, [finishDiscardAck117, pendingScope117]);

  const openDiscardConfirm = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    const menu = quoteMenuRef.current;
    if (menu === null) return;
    if (!portRef.current.current(ctxRef.current)) return;
    const stored = qdReadPending117(pendingScope117(), 'discard', menu.quoteId);
    if (stored !== null) {
      setToast(null);
      setDiscardConfirm({
        quoteId: menu.quoteId,
        expectedRevision: stored.expectedRevision,
        discardId: stored.discardId,
        opId: stored.opId,
        phase: 'pending',
        message: QUOTE_DESK_DISCARD_117_LABELS.pending,
      });
      void observeDiscardPending117(menu.quoteId, stored);
      return;
    }
    const info = discardCheck !== null && discardCheck.quoteId === menu.quoteId ? discardCheck.info : null;
    if (info === null || !info.eligibleDiscard || info.marker !== null || info.pending !== null) return;
    setToast(null);
    setDiscardConfirm({
      quoteId: menu.quoteId,
      expectedRevision: info.revision,
      discardId: nextDiscardId117(),
      opId: null,
      phase: 'confirm',
      message: null,
    });
  }, [discardCheck, nextDiscardId117, observeDiscardPending117, pendingScope117]);

  const closeDiscardConfirm = useCallback((): void => {
    if (discardBusyRef.current) return;
    discardTicketRef.current += 1;
    setDiscardConfirm(null);
    focusRef.current = 'discardMenu';
  }, []);

  const confirmDiscard117 = useCallback(async (): Promise<void> => {
    if (discardBusyRef.current) return;
    const confirm = discardConfirmRef.current;
    if (confirm === null) return;
    const portNow = discardPortRef.current;
    if (portNow === undefined || !quoteDeskDiscard117Enabled()) return;
    if (!mountedRef.current || lockedRef.current) return;
    const ctxNow = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctxNow)) return;
    discardBusyRef.current = true;
    setDiscardConfirm((previous) => previous === null ? previous : { ...previous, phase: 'busy', message: null });
    const ticket = ++discardTicketRef.current;
    qdWritePending117(pendingScope117(), {
      quoteId: confirm.quoteId,
      action: 'discard',
      discardId: confirm.discardId,
      opId: confirm.opId,
      expectedRevision: confirm.expectedRevision,
    });
    try {
      const result = await portNow.discard(ctxNow, {
        quoteId: confirm.quoteId,
        expectedRevision: confirm.expectedRevision,
        discardId: confirm.discardId,
        ...(confirm.opId !== null ? { opId: confirm.opId } : {}),
      });
      if (!mountedRef.current || discardTicketRef.current !== ticket || lockedRef.current) return;
      if (!sameReviewScope117(ctxRef.current, portRef.current, ctxNow, port)) return;
      const scope = pendingScope117();
      if (result.status === 'acknowledged') {
        qdClearPending117(scope, 'discard', confirm.quoteId);
        finishDiscardAck117(confirm.quoteId, confirm.discardId, confirm.expectedRevision, result);
        return;
      }
      if (result.status === 'pending') {
        const opId = result.opId ?? confirm.opId;
        setDiscardConfirm({ ...confirm, opId, phase: 'pending', message: result.message });
        if (opId !== null) {
          qdWritePending117(scope, {
            quoteId: confirm.quoteId,
            action: 'discard',
            discardId: confirm.discardId,
            opId,
            expectedRevision: confirm.expectedRevision,
          });
        }
        return;
      }
      qdClearPending117(scope, 'discard', confirm.quoteId);
      setDiscardConfirm({ ...confirm, opId: result.opId ?? confirm.opId, phase: 'error', message: result.message });
    } catch (error) {
      if (!mountedRef.current || discardTicketRef.current !== ticket || lockedRef.current) return;
      if (!sameReviewScope117(ctxRef.current, portRef.current, ctxNow, port)) return;
      qdClearPending117(pendingScope117(), 'discard', confirm.quoteId);
      setDiscardConfirm({
        ...confirm,
        phase: 'error',
        message: error instanceof Error && error.message.trim()
          ? error.message.trim()
          : QUOTE_DESK_DISCARD_117_LABELS.unavailable,
      });
    } finally {
      if (discardTicketRef.current === ticket) discardBusyRef.current = false;
    }
  }, [finishDiscardAck117, openList, pendingScope117]);

  const undoDiscard117 = useCallback(async (): Promise<void> => {
    if (discardUndoBusyRef.current) return;
    const undo = discardUndoRef.current;
    if (undo === null) return;
    const portNow = discardPortRef.current;
    if (portNow === undefined || !quoteDeskDiscard117Enabled()) return;
    if (!mountedRef.current || lockedRef.current) return;
    const ctxNow = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctxNow)) return;
    discardUndoBusyRef.current = true;
    setDiscardUndo((previous) => previous === null ? previous : { ...previous, phase: 'busy', message: null });
    const ticket = ++discardTicketRef.current;
    qdWritePending117(pendingScope117(), {
      quoteId: undo.quoteId,
      action: 'restore',
      discardId: undo.discardId,
      opId: undo.opId,
      expectedRevision: undo.expectedRevision,
    });
    try {
      const result = await portNow.restore(ctxNow, {
        quoteId: undo.quoteId,
        discardId: undo.discardId,
        expectedRevision: undo.expectedRevision,
        ...(undo.opId !== null ? { opId: undo.opId } : {}),
      });
      if (!mountedRef.current || discardTicketRef.current !== ticket || lockedRef.current) return;
      if (!sameReviewScope117(ctxRef.current, portRef.current, ctxNow, port)) return;
      const scope = pendingScope117();
      if (result.status === 'acknowledged') {
        qdClearPending117(scope, 'restore', undo.quoteId);
        setDiscardUndo(null);
        setLastId(undo.quoteId);
        focusRef.current = 'restoredRow';
        showToast(QUOTE_DESK_DISCARD_117_LABELS.undone);
        await loadDrafts();
        return;
      }
      if (result.status === 'pending') {
        const opId = result.opId ?? undo.opId;
        setDiscardUndo({ ...undo, opId, phase: 'pending', message: result.message });
        if (opId !== null) {
          qdWritePending117(scope, {
            quoteId: undo.quoteId,
            action: 'restore',
            discardId: undo.discardId,
            opId,
            expectedRevision: undo.expectedRevision,
          });
        }
        return;
      }
      qdClearPending117(scope, 'restore', undo.quoteId);
      setDiscardUndo({
        ...undo,
        opId: result.opId ?? undo.opId,
        phase: 'error',
        message: result.message,
        ...(result.revision !== null ? { expectedRevision: result.revision } : {}),
      });
    } catch (error) {
      if (!mountedRef.current || discardTicketRef.current !== ticket || lockedRef.current) return;
      if (!sameReviewScope117(ctxRef.current, portRef.current, ctxNow, port)) return;
      qdClearPending117(pendingScope117(), 'restore', undo.quoteId);
      setDiscardUndo({
        ...undo,
        phase: 'error',
        message: error instanceof Error && error.message.trim()
          ? error.message.trim()
          : QUOTE_DESK_DISCARD_117_LABELS.restoreUnavailable,
      });
    } finally {
      if (discardTicketRef.current === ticket) discardUndoBusyRef.current = false;
    }
  }, [loadDrafts, pendingScope117, showToast]);

  const observeRestorePending117 = useCallback(async (
    stored: QdStoredPending117,
  ): Promise<QuoteDeskDiscard117Result | null> => {
    const portNow = discardPortRef.current;
    if (portNow === undefined || !quoteDeskDiscard117Enabled()) return null;
    if (discardBusyRef.current || discardUndoBusyRef.current) return null;
    if (!mountedRef.current || lockedRef.current) return null;
    const ctxNow = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctxNow)) return null;
    const scope = pendingScope117();
    const key = qdPendingObserveKey117(scope, 'restore', stored.quoteId, stored);
    const running = discardObserveRef.current.get(key);
    if (running !== undefined) return await running;
    const work = (async (): Promise<QuoteDeskDiscard117Result | null> => {
      const ticket = ++discardTicketRef.current;
      let opId = stored.opId;
      if (opId === null) {
        opId = await qdResolvePendingOp117(port.deps, stored.quoteId, 'restore', stored);
        if (!mountedRef.current || discardTicketRef.current !== ticket || lockedRef.current) return null;
        if (!sameReviewScope117(ctxRef.current, portRef.current, ctxNow, port)) return null;
        if (opId === null) return null;
      }
      let result: QuoteDeskDiscard117Result;
      try {
        result = await portNow.observe(ctxNow, {
          action: 'restore',
          quoteId: stored.quoteId,
          discardId: stored.discardId,
          expectedRevision: stored.expectedRevision,
          opId,
        });
      } catch {
        return null;
      }
      if (!mountedRef.current || discardTicketRef.current !== ticket || lockedRef.current) return null;
      if (!sameReviewScope117(ctxRef.current, portRef.current, ctxNow, port)) return null;
      if (result.status === 'rejected' && (result.reason === 'sesion' || result.reason === 'gate')) return null;
      if (result.status === 'acknowledged') {
        qdClearPending117(scope, 'restore', stored.quoteId);
        setDiscardUndo(null);
        setLastId(stored.quoteId);
        focusRef.current = 'restoredRow';
        showToast(QUOTE_DESK_DISCARD_117_LABELS.undone);
        await loadDrafts();
        return result;
      }
      if (result.status === 'pending') {
        const nextOpId = result.opId ?? opId;
        setDiscardUndo({
          quoteId: stored.quoteId,
          discardId: stored.discardId,
          expectedRevision: stored.expectedRevision,
          opId: nextOpId,
          phase: 'pending',
          message: result.message,
        });
        if (nextOpId !== stored.opId) {
          qdWritePending117(scope, { ...stored, opId: nextOpId });
        }
        return result;
      }
      qdClearPending117(scope, 'restore', stored.quoteId);
      setDiscardUndo({
        quoteId: stored.quoteId,
        discardId: stored.discardId,
        expectedRevision: result.revision ?? stored.expectedRevision,
        opId: result.opId ?? opId,
        phase: 'error',
        message: result.message,
      });
      return result;
    })();
    discardObserveRef.current.set(key, work);
    try {
      return await work;
    } finally {
      if (discardObserveRef.current.get(key) === work) discardObserveRef.current.delete(key);
    }
  }, [loadDrafts, pendingScope117, showToast]);

  const openReview = useCallback((
    factory: ReviewFactory117,
    proposal: string,
    base: ReviewProps117['base'],
    ctx: QuoteDeskProps117['ctx'],
    port: Port117,
    generation: number,
    key: string,
  ): boolean => {
    if (!mountedRef.current || lockedRef.current) return false;
    if (generationRef.current !== generation || ctxRef.current !== ctx || ctxRef.current.key !== key || portRef.current !== port) return false;
    if (!port.current(ctx)) return false;
    const token = ++reviewTokenRef.current;
    const active = (): boolean => mountedRef.current
      && !lockedRef.current
      && reviewTokenRef.current === token
      && sameReviewScope117(ctxRef.current, portRef.current, ctx, port);
    const close = (result: 'draft' | 'sent' | 'undo' | 'answered'): void => {
      if (!active()) return;
      reviewTokenRef.current += 1;
      setReview(null);
      if (originRef.current.kind === 'notices' && onNoticeBackRef.current) {
        onNoticeBackRef.current();
        return;
      }
      if (result === 'sent') openList(false, true);
      else if (result === 'undo' || result === 'answered') openList(false, false);
    };
    let made: ReviewProps117;
    try {
      made = factory(proposal, base, active, close);
    } catch {
      reviewTokenRef.current += 1;
      return false;
    }
    setToast(null);
    setReview({ ...made, ctx, proposal, base, current: () => active() && made.current(), close });
    return true;
  }, [openList]);

  type OpenDraftOutcome117 = 'draft' | 'sent' | 'failed';
  /** `then` corre una vez cuando termina, antes de mostrar el borrador: Apartar se cierra sin dejar ver Cotizar. */
  const openDraft = useCallback((id: string, keepOrigin = false, then?: (outcome: OpenDraftOutcome117) => void): boolean => {
    if (id.length === 0) return false;
    if (!mountedRef.current || lockedRef.current || busyRef.current) return false;
    setDiscardUndo(null);
    const ctx = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctx)) return false;
    let settled = false;
    const settle = (outcome: OpenDraftOutcome117): void => {
      if (settled) return;
      settled = true;
      then?.(outcome);
    };
    const ticket = ++ticketRef.current;
    busyRef.current = true;
    setBusy(true);
    const generation = generationRef.current;
    const key = ctx.key;
    const baseVersion = baseVersionRef.current;
    const run = async (): Promise<void> => {
      let saved: SavedWorkspace117 | null;
      try {
        saved = await reopenWorkspace117(port, ctx, id);
      } catch {
        saved = null;
      }
      if (ticketRef.current !== ticket) return;
      if (!mountedRef.current || lockedRef.current) return;
      const nowCtx = ctxRef.current;
      const nowPort = portRef.current;
      if (generationRef.current !== generation || nowCtx.key !== key || nowPort !== port) return;
      if (!nowPort.current(nowCtx)) {
        busyRef.current = false;
        setBusy(false);
        return;
      }
      if (saved === null) {
        const factory = reviewFactoryRef.current;
        if (factory !== undefined) {
          let sentBase: ReviewProps117['base'] | null = null;
          try {
            sentBase = await loadSentBase117(nowPort, nowCtx, id);
          } catch {
            sentBase = null;
          }
          if (ticketRef.current !== ticket) return;
          if (!mountedRef.current || lockedRef.current) return;
          const afterCtx = ctxRef.current;
          const afterPort = portRef.current;
          if (generationRef.current !== generation || afterCtx !== nowCtx || afterCtx.key !== key || afterPort !== nowPort) return;
          busyRef.current = false;
          setBusy(false);
          if (!afterPort.current(afterCtx)) return;
          if (sentBase !== null && openReview(factory, id, sentBase, afterCtx, afterPort, generation, key)) {
            settle('sent');
            setLastId(id);
            return;
          }
          showToast('No se pudo abrir el borrador. Revisa los precios.');
          return;
        }
      }
      busyRef.current = false;
      setBusy(false);
      if (saved === null) {
        showToast('No se pudo abrir el borrador. Revisa los precios.');
        return;
      }
      settle('draft');
      setOpenedSafe({ state: saved.state, base: saved.base, key, baseVersion });
      setLastId(id);
      setEditorSeq((seq) => seq + 1);
      if (keepOrigin) focusRef.current = 'editor';
      else {
        const from = listRef.current;
        originRef.current = from !== null ? { kind: 'list', mode: from } : { kind: 'home' };
      }
      setList(null);
    };
    void run().finally(() => { settle('failed'); });
    return true;
  }, [openReview, setOpenedSafe, showToast]);

  /** #657 Major 2: intención ligada a la cotización exacta, sesión y generación; se cancela al salir/bloquear. */
  const beginQuoteIntent = useCallback((quoteId: string, kind: QuoteGestureIntentKind118): void => {
    if (!mountedRef.current || lockedRef.current || busyRef.current) {
      cancelQuoteIntent();
      return;
    }
    const ctxNow = ctxRef.current;
    const portNow = portRef.current;
    if (!portNow.current(ctxNow)) {
      cancelQuoteIntent();
      return;
    }
    if (kind === 'saveModel' && canSaveModelRef.current !== true) {
      showToast('Tu cuenta no puede guardar ramos en el catálogo.');
      return;
    }
    const token = ++quoteIntentSeqRef.current;
    const scope = alcanceCotizacion118(portNow.deps.author, ctxNow);
    const generation = generationRef.current;
    const key = ctxNow.key;
    const intent: QuoteGestureIntent118 = { token, quoteId, kind, scope };
    quoteIntentRef.current = intent;
    setQuoteIntent(intent);
    setAnswerShareIntent(null);
    setReviewCopyIntent(null);
    setWorkspaceCommand(null);
    setQuoteMenu(null);
    quoteMenuRef.current = null;
    menuOriginRef.current = null;
    setMenuCheck(null);
    setDiscardCheck(null);
    reviewTokenRef.current += 1;
    setReview(null);
    const started = openDraft(quoteId, false, (outcome) => {
      const current = quoteIntentRef.current;
      if (!current || current.token !== token || current.quoteId !== quoteId || current.kind !== kind) return;
      const liveNow = (): boolean => mountedRef.current
        && !lockedRef.current
        && generationRef.current === generation
        && ctxRef.current.key === key
        && portRef.current === portNow
        && portNow.current(ctxNow)
        && alcanceCotizacion118(portNow.deps.author, ctxNow) === scope;
      if (outcome === 'failed' || !liveNow()) {
        cancelQuoteIntent();
        return;
      }
      if (outcome === 'draft') {
        if (kind === 'saveModel') {
          if (canSaveModelRef.current !== true) {
            showToast('Tu cuenta no puede guardar ramos en el catálogo.');
            cancelQuoteIntent();
            return;
          }
          quoteIntentRef.current = null;
          setQuoteIntent(null);
          workspaceCommandSeqRef.current += 1;
          setWorkspaceCommand({ id: workspaceCommandSeqRef.current, kind: 'newModel' });
          return;
        }
        if (kind === 'copyMessage') setReviewCopyIntent({ token, quoteId, scope });
        quoteIntentRef.current = null;
        setQuoteIntent(null);
        workspaceCommandSeqRef.current += 1;
        setWorkspaceCommand({ id: workspaceCommandSeqRef.current, kind: 'preview' });
        return;
      }
      // outcome === 'sent'
      if (kind === 'saveModel') {
        cancelQuoteIntent();
        return;
      }
      if (kind === 'copyMessage') setReviewCopyIntent({ token, quoteId, scope });
      quoteIntentRef.current = null;
      setQuoteIntent(null);
      setAnswerShareIntent({ token, quoteId, scope, kind: kind === 'copyMessage' ? 'copyMessage' : 'share' });
    });
    if (!started) cancelQuoteIntent();
  }, [cancelQuoteIntent, openDraft, showToast]);

  const goHome = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current) return;
    cancelQuoteIntent();
    setDiscardUndo(null);
    setDiscardConfirm(null);
    ticketRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setOpenedSafe(null);
    setList(null);
    setEditorSeq((seq) => seq + 1);
    originRef.current = { kind: 'home' };
  }, [cancelQuoteIntent, setOpenedSafe]);

  // Avisos (F-24): abrir la cotización concreta (borrador) o su Apartar (aceptada) sin pasar por Mis cotizaciones.
  useEffect(() => {
    const id = props.initialQuoteId;
    if (id === undefined || id.length === 0 || props.locked) return;
    if (initialNoticeOpenedRef.current === id) return;
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    if (!portRef.current.current(ctxRef.current)) return;
    initialNoticeOpenedRef.current = id;
    originRef.current = { kind: 'notices' };
    if (props.initialQuoteAction !== 'book') {
      if (!openDraft(id, true)) initialNoticeOpenedRef.current = null;
      return;
    }
    const key = ctxRef.current.key;
    const port = portRef.current;
    const generation = generationRef.current;
    const ticket = ++ticketRef.current;
    busyRef.current = true;
    setBusy(true);
    void (async () => {
      let sentBase: ReviewProps117['base'] | null = null;
      try {
        sentBase = await loadSentBase117(port, ctxRef.current, id);
      } catch {
        sentBase = null;
      }
      if (ticketRef.current !== ticket) return;
      if (!mountedRef.current || lockedRef.current) return;
      const nowCtx = ctxRef.current;
      const nowPort = portRef.current;
      if (generationRef.current !== generation || nowCtx.key !== key || nowPort !== port) return;
      busyRef.current = false;
      setBusy(false);
      if (!nowPort.current(nowCtx)) return;
      const factory = reviewFactoryRef.current;
      if (factory !== undefined && sentBase !== null && openReview(factory, id, sentBase, nowCtx, nowPort, generation, key)) {
        setLastId(id);
        return;
      }
      initialNoticeOpenedRef.current = null;
      if (!openDraft(id, true)) showToast('No se pudo abrir el apartado.');
    })();
  }, [openDraft, openReview, props.initialQuoteAction, props.initialQuoteId, props.locked, showToast]);

  /**
   * #597 · Sale del borrador (o de Apartar abierto desde él) hacia `leave`. «Volver» regresa al origen del borrador:
   * Mis cotizaciones con su filtro, la ficha de clientes o el inicio de Cotizar. `filter` abre la lista donde quedó la
   * cotización cuando no se pudo deshacer («Falta apartar» o «Por responder»).
   */
  const goLeave = useCallback((leave: Leave117, notice: string | null, filter?: DraftFilter117): void => {
    if (!mountedRef.current || lockedRef.current) return;
    cancelQuoteIntent();
    setDiscardUndo(null);
    setDiscardConfirm(null);
    const origin = originRef.current;
    if (leave === 'back' && origin.kind === 'notices') {
      onNoticeBackRef.current?.();
      return;
    }
    if (leave === 'back' && origin.kind === 'list') {
      openList(origin.mode.back, origin.mode.waiting, filter ?? origin.mode.filter);
      focusRef.current = 'heading';
      if (notice !== null) showToast(notice);
      return;
    }
    if (leave === 'home' || (leave === 'back' && origin.kind === 'home')) {
      if (filter !== undefined) openList(false, false, filter);
      else goHome();
      focusRef.current = 'heading';
      if (notice !== null) showToast(notice);
      return;
    }
    const target: WorkshopTarget117 = leave === 'back' ? 'clients' : leave;
    goHome();
    onHandoffRef.current({
      input: { kind: 'navigation', target },
      state: begin117(ctxRef.current),
      ...(notice !== null ? { notice117: notice } : {}),
    });
  }, [cancelQuoteIntent, goHome, openList, showToast]);

  /** #597 · «Apartar pedido» del borrador ya guardado: lo anota enviado y aceptado y abre Apartar (P-122 A-R2). */
  const startBook = useCallback(async (
    factory: ReviewFactory117,
    proposal: string,
    option: string,
    label: string | undefined,
    base: ReviewProps117['base'],
    ctx: QuoteDeskProps117['ctx'],
    port: Port117,
    generation: number,
    key: string,
    ticket: number,
  ): Promise<void> => {
    const release = (): void => {
      busyRef.current = false;
      setBusy(false);
    };
    const same = (): boolean => mountedRef.current
      && !lockedRef.current
      && ticketRef.current === ticket
      && generationRef.current === generation
      && ctxRef.current === ctx
      && ctxRef.current.key === key
      && portRef.current === port
      && port.current(ctx);
    if (!same()) return;
    const token = ++reviewTokenRef.current;
    const active = (): boolean => mountedRef.current
      && !lockedRef.current
      && reviewTokenRef.current === token
      && sameReviewScope117(ctxRef.current, portRef.current, ctx, port);
    const close = (result: 'draft' | 'sent' | 'undo' | 'answered'): void => {
      if (!active()) return;
      reviewTokenRef.current += 1;
      setReview(null);
      if (result === 'sent') openList(false, true);
      else if (result === 'undo' || result === 'answered') openList(false, false);
    };
    let made: ReviewProps117;
    try {
      made = factory(proposal, base, active, close);
    } catch {
      reviewTokenRef.current += 1;
      release();
      showToast('No se pudo apartar. Vuelve a intentarlo.');
      return;
    }
    if (made.canWrite !== undefined && !made.canWrite('pedidos')) {
      reviewTokenRef.current += 1;
      release();
      showToast('Tu cuenta no puede apartar pedidos.');
      return;
    }
    const props: ReviewProps117 = { ...made, ctx, proposal, base, current: () => active() && made.current(), close };
    let started: Awaited<ReturnType<typeof acceptFromEditor117>>;
    try {
      started = await acceptFromEditor117(props, option, () => active() && same());
    } catch {
      started = { kind: 'draft' };
    }
    if (!active() || !same()) {
      // Quedó anotada sin pantalla viva (bloqueo, otra cuenta): el borrador abierto ya es viejo y no se vuelve a él.
      if (mountedRef.current) {
        if (started.kind !== 'draft' || started.wrote === true) setOpenedSafe(null);
        if (ticketRef.current === ticket) release();
      }
      return;
    }
    release();
    if (started.kind === 'draft') {
      reviewTokenRef.current += 1;
      const say = (): void => showToast('No se pudo apartar. Vuelve a intentarlo.');
      // Se anotó el envío y se quitó: el borrador se reabre desde lo guardado para que el siguiente guardado no choque
      // con una versión vieja (re-revisión #597, Major 1).
      if (started.wrote === true) {
        if (!openDraft(proposal, true, say)) say();
        return;
      }
      say();
      return;
    }
    if (started.kind === 'waiting') {
      reviewTokenRef.current += 1;
      setOpenedSafe(null);
      openList(false, false, 'Por responder');
      focusRef.current = 'heading';
      showToast(BOOK_WAITING117);
      return;
    }
    const booked = started.base;
    // El formulario de Apartar vuelve tal cual si se aparta otra vez la misma opción del mismo borrador.
    const kept = bookDraftRef.current;
    bookDraftRef.current = kept !== null
      && bookOptionRef.current === option
      && kept.proposal === proposal
      && kept.workshop === ctx.data.workshop
      && kept.session === ctx.data.sessionKey
      ? { ...kept, base: booked }
      : null;
    bookOptionRef.current = option;
    let leaving = false;
    type Left117 = Awaited<ReturnType<typeof undoFromEditor117>>;
    const undo = (latest: ReviewProps117['base'], after: (left: Left117, clear: () => void) => void): void => {
      if (leaving || !active()) return;
      leaving = true;
      setReview((prev) => (prev !== null && prev.fromEditor117 !== undefined
        ? { ...prev, fromEditor117: { ...prev.fromEditor117, leaving: true } }
        : prev));
      void (async () => {
        let left: Left117;
        try {
          left = await undoFromEditor117({ ...props, base: latest }, latest);
        } catch {
          left = 'accepted';
        }
        if (!active()) return;
        const clear = (): void => {
          reviewTokenRef.current += 1;
          setReview(null);
        };
        after(left, clear);
      })();
    };
    const back = (latest: ReviewProps117['base']): void => {
      undo(latest, (left, clear) => {
        // Apartar sigue ocupado hasta que el borrador está listo: no asoma el inicio de Cotizar en medio.
        if (left === 'draft') {
          if (!openDraft(proposal, true, clear)) clear();
          return;
        }
        clear();
        if (left === 'booked') {
          openList(false, false);
          showToast(BOOKED117);
        } else {
          openList(false, false, left === 'waiting' ? 'Por responder' : 'Falta apartar');
          focusRef.current = 'heading';
          showToast(left === 'waiting' ? UNDO_WAITING117 : UNDO_FAILED117);
        }
      });
    };
    // Una pestaña tocada en Apartar también deshace: lo anotado solo queda si se apartó el pedido (revisión #597, M3).
    bookLeaveRef.current = (target: WorkshopTarget117): void => {
      undo(booked, (left, clear) => {
        clear();
        if (left === 'draft') goLeave(target, SAVED117);
        else if (left === 'accepted') goLeave(target, UNDO_FAILED117, 'Falta apartar');
        else if (left === 'waiting') goLeave(target, UNDO_WAITING117, 'Por responder');
        else goLeave(target, BOOKED117);
      });
    };
    setToast(null);
    setOpenedSafe(null);
    focusRef.current = 'book';
    setReview({
      ...props,
      base: booked,
      fromEditor117: { back, bookDraft: bookDraftRef, ...(label !== undefined ? { label } : {}) },
    });
  }, [goLeave, openDraft, openList, setOpenedSafe, showToast]);

  const retryLoad = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current) return;
    void loadDrafts();
  }, [loadDrafts]);

  const receive = useCallback((handoff: Handoff117, current: () => Workspace117 | null): void => {
    if (!mountedRef.current || lockedRef.current) return;
    const input = handoff.input;
    if (input.kind === 'navigation' || input.kind === 'home' || (input.kind === 'editor' && input.event.kind === 'back')) {
      cancelQuoteIntent();
    }
    if (input.kind === 'editor' && input.event.kind === 'menu') {
      if (busyRef.current) return;
      const currentState = current();
      const state = currentState ?? handoff.state;
      if (state.page !== 'editor' || state.binding === null) return;
      const quoteId = state.binding.pair.scope.proposal;
      if (quoteId.length === 0) return;
      openQuoteMenu(state, current, quoteId);
      return;
    }
    const editorEventKind = input.kind === 'editor'
      ? String((input.event as { kind?: unknown }).kind ?? '')
      : '';
    if (counterSale117EntryEnabled() && input.kind === 'editor' && /counter|mostrador|store.?sale/i.test(editorEventKind)) {
      if (busyRef.current) return;
      if (canCounterSaleRef.current === false) {
        showToast('Tu cuenta no puede vender en mostrador.');
        return;
      }
      const quoteId = handoff.state.binding?.pair.scope.proposal
        ?? openedRef.current?.state.binding?.pair.scope.proposal
        ?? '';
      if (quoteId.length > 0) {
        const deps = portRef.current.deps;
        void (async () => {
          try {
            const info = await counterQuoteSaleInfo117(deps, quoteId, {
              permission: canCounterSaleRef.current !== false,
            });
            if (!mountedRef.current || lockedRef.current) return;
            if (!canSellCounterQuote117(info)) {
              showToast(counterSale117EligibilityMessage(info.reason));
              return;
            }
            openCounterSale(quoteId, info);
          } catch (error) {
            if (!mountedRef.current || lockedRef.current) return;
            showToast(error instanceof Error && error.message.trim()
              ? error.message
              : counterSale117EligibilityMessage(null));
          }
        })();
      }
      return;
    }
    if (input.kind === 'home') {
      const action = input.action;
      if (action.kind === 'quotes' || action.kind === 'waiting') {
        openList(true, action.kind === 'waiting');
        return;
      }
      if (action.kind === 'quote') {
        if (
          rowsState?.key === ctxRef.current.key &&
          rowsState?.port === portRef.current &&
          rowsState?.rows.some(row => row.id === action.id)
        ) {
          openDraft(action.id);
        } else {
          onHandoffRef.current(handoff);
        }
        return;
      }
      onHandoffRef.current(handoff);
      return;
    }
    // #597 (P-122 S1-R2) · Salir del borrador por «Volver» o por la barra guarda como «Guardar y salir» y va a donde se tocó.
    const leaveTo: Leave117 | null = input.kind === 'navigation' && handoff.state.page === 'editor' && LEAVE_TARGETS117.has(input.target)
      ? input.target
      : input.kind === 'editor' && input.event.kind === 'back' ? 'back' : null;
    if (input.kind === 'editor' || leaveTo !== null) {
      const kind = input.kind === 'editor' ? input.event.kind : 'leave';
      const factory = kind === 'preview' || kind === 'book' ? reviewFactoryRef.current : undefined;
      const preview = kind === 'preview' && factory !== undefined;
      const book = kind === 'book' && factory !== undefined;
      if (kind !== 'save' && !preview && !book && leaveTo === null) {
        onHandoffRef.current(handoff);
        return;
      }
      if (busyRef.current) return;
      if (handoff.state.undo !== null) { showToast('Espera a que termine Deshacer.'); return; }
      // Sin permiso de pedidos el botón no se muestra; si el evento llega igual, no se guarda ni se anota nada.
      if (book && canBookRef.current === false) { showToast('Tu cuenta no puede apartar pedidos.'); return; }
      const label = input.kind === 'editor' && input.event.kind === 'book' ? input.event.value : undefined;
      const portNow = portRef.current;
      const ctxNow = ctxRef.current;
      if (!portNow.current(ctxNow)) return;
      const generation = generationRef.current;
      const key = ctxNow.key;
      const ticket = ++ticketRef.current;
      const openedNow = openedRef.current;
      const base = openedNow !== null && openedNow.baseVersion === baseVersionRef.current && openedNow.key === key
        ? openedNow.base
        : null;
      busyRef.current = true;
      setBusy(true);
      const run = async (): Promise<void> => {
        let saved: SavedWorkspace117 | null;
        try {
          const commit = commitRef.current ?? saveWorkspace117;
          saved = await commit(portNow, handoff.state, current, base);
        } catch {
          saved = null;
        }
        if (ticketRef.current !== ticket) return;
        if (!mountedRef.current) return;
        if (lockedRef.current) {
          busyRef.current = false;
          setBusy(false);
          return;
        }
        const nowCtx = ctxRef.current;
        const nowPort = portRef.current;
        if (generationRef.current !== generation || nowCtx.key !== key || nowPort !== portNow) return;
        if (!nowPort.current(nowCtx)) {
          busyRef.current = false;
          setBusy(false);
          return;
        }
        busyRef.current = false;
        setBusy(false);
        if (saved === null) {
          cancelQuoteIntent();
          if (leaveTo !== null) {
            // Salir sin poder guardar: un borrador nuevo sin tocar sale; cualquier otro pregunta (lo perdido no vuelve).
            const fresh = openedNow === null;
            const state = handoff.state;
            if (fresh && untouched117(state)) goLeave(leaveTo, null);
            else {
              const incomplete = (state.binding?.pair.parts ?? []).some((part) => part.recipe.rows.length === 0);
              setLeaveAsk({ leave: leaveTo, fresh, incomplete });
            }
            return;
          }
          showToast('Sin guardar');
          return;
        }
        const binding = saved.state.binding;
        const nextLast = binding !== null && binding !== undefined ? binding.pair.scope.proposal : null;
        if (typeof nextLast === 'string') setLastId(nextLast);
        if ((preview || book) && factory !== undefined) {
          const proposal = typeof nextLast === 'string' ? nextLast : (openedNow?.state.binding?.pair.scope.proposal ?? '');
          setOpenedSafe({ state: saved.state, base: saved.base, key, baseVersion: baseVersionRef.current });
          setEditorSeq((seq) => seq + 1);
          setList(null);
          if (book) {
            const option = saved.state.binding?.pair.scope.option ?? '';
            busyRef.current = true;
            setBusy(true);
            void startBook(factory, proposal, option, label, saved.base, ctxNow, portNow, generation, key, ticket);
            return;
          }
          if (!openReview(factory, proposal, saved.base, ctxNow, portNow, generation, key)) cancelQuoteIntent();
          return;
        }
        if (leaveTo !== null) {
          goLeave(leaveTo, SAVED117);
          return;
        }
        setOpenedSafe(null);
        setList({ back: false, waiting: false });
        void loadDrafts();
        showToast(SAVED117);
      };
      void run();
      return;
    }
    onHandoffRef.current(handoff);
  }, [cancelQuoteIntent, goLeave, loadDrafts, openCounterSale, openDraft, openList, openQuoteMenu, openReview, rowsState, setOpenedSafe, showToast, startBook]);

  useLayoutEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      generationRef.current += 1;
      ticketRef.current += 1;
      readSeqRef.current += 1;
      quoteIntentRef.current = null;
      quoteIntentSeqRef.current += 1;
      busyRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (quoteIntent === null) return;
    if (!mountedRef.current || lockedRef.current || !portRef.current.current(ctxRef.current)) {
      cancelQuoteIntent();
    }
  }, [quoteIntent, cancelQuoteIntent, props.locked, props.ctx, props.port]);

  useLayoutEffect(() => {
    const previousCtx = prevCtxRef.current;
    const previousKey = prevKeyRef.current;
    const previousPort = prevPortRef.current;
    const ctxChanged = previousCtx !== props.ctx || previousKey !== props.ctx.key;
    const keyChanged = previousKey !== props.ctx.key;
    const storeChanged =
      previousPort.deps.store !== props.port.deps.store ||
      previousPort.deps.author !== props.port.deps.author;
    const portChanged = previousPort !== props.port;
    const lockEngaged = props.locked && !prevLockedRef.current;
    const reviewScopeKept = sameReviewScope117(previousCtx, previousPort, props.ctx, props.port);
    const discardKept = reviewScopeKept && quoteDeskDiscard117Enabled() && !props.locked;

    prevCtxRef.current = props.ctx;
    prevKeyRef.current = props.ctx.key;
    prevPortRef.current = props.port;
    prevLockedRef.current = props.locked;

    ctxRef.current = props.ctx;
    portRef.current = props.port;
    lockedRef.current = props.locked;
    onHandoffRef.current = props.onHandoff;
    commitRef.current = props.commit;
    reviewFactoryRef.current = props.reviewFactory;

    if (keyChanged || storeChanged) baseVersionRef.current += 1;

    if (ctxChanged || portChanged) {
      cancelQuoteIntent();
      generationRef.current += 1;
      ticketRef.current += 1;
      readSeqRef.current += 1;
      if (reviewScopeKept) {
        setReview(prev => prev === null ? null : { ...prev, ctx: props.ctx });
      } else {
        reviewTokenRef.current += 1;
        setReview(null);
      }
      busyRef.current = false;
      setBusy(false);
      setToast(null);
      setLeaveAsk(null);
      setQuoteMenu(null);
      quoteMenuRef.current = null;
      menuOriginRef.current = null;
      setMenuCheck(null);
      setDiscardCheck(null);
      if (!discardKept) {
        setDiscardConfirm(null);
        setDiscardUndo(null);
        discardBusyRef.current = false;
        discardUndoBusyRef.current = false;
        discardTicketRef.current += 1;
      }
      setMenuSaving(false);
      menuSavingRef.current = false;
      setLoading(false);
      setFailed(false);
      setRowsState(null);
      if (keyChanged || storeChanged) {
        setLastId(null);
        setOpenedSafe(null);
        if (storeChanged) {
          setList(null);
          setEditorSeq(seq => seq + 1);
        }
      }
    }

    if (lockEngaged) {
      cancelQuoteIntent();
      ticketRef.current += 1;
      readSeqRef.current += 1;
      reviewTokenRef.current += 1;
      setReview(null);
      busyRef.current = false;
      setBusy(false);
      setToast(null);
      setLeaveAsk(null);
      setCounterSale(null);
      propsRef.current.onSaleClosed117?.();
      counterSaleOriginRef.current = null;
      setQuoteMenu(null);
      quoteMenuRef.current = null;
      menuOriginRef.current = null;
      setMenuCheck(null);
      setDiscardCheck(null);
      setDiscardConfirm(null);
      setDiscardUndo(null);
      discardBusyRef.current = false;
      discardUndoBusyRef.current = false;
      discardTicketRef.current += 1;
      setMenuSaving(false);
      menuSavingRef.current = false;
      setLoading(false);
      setFailed(false);
      setRowsState(null);
    }
  }, [cancelQuoteIntent, props.ctx, props.ctx.key, props.port, props.locked, props.onHandoff, props.commit, props.reviewFactory]);

  useEffect(() => {
    if (props.locked) return;
    void loadDrafts();
  }, [props.ctx, props.ctx.key, props.port, props.locked, loadDrafts]);

  useEffect(() => {
    const token = props.counterSaleCloseToken ?? 0;
    if (token === counterSaleCloseTokenRef.current) return;
    counterSaleCloseTokenRef.current = token;
    setCounterSale(null);
    counterSaleOriginRef.current = null;
    setCounterSaleRefreshKey((key) => key + 1);
    setQuoteMenu(null);
    quoteMenuRef.current = null;
    menuOriginRef.current = null;
    setMenuCheck(null);
    setMenuSaving(false);
    menuSavingRef.current = false;
  }, [props.counterSaleCloseToken]);

  // #624 · El menú real consulta si el borrador ya existe para ofrecer la fila solo cuando corresponde.
  useEffect(() => {
    if (quoteMenu === null) {
      setMenuCheck(null);
      return;
    }
    const quoteId = quoteMenu.quoteId;
    let alive = true;
    const openedNow = openedRef.current;
    const knownSaved = openedNow !== null && openedNow.key === ctxRef.current.key;
    setMenuCheck((previous) => (
      previous !== null && previous.quoteId === quoteId ? previous : { quoteId, saved: knownSaved }
    ));
    void (async () => {
      let saved = false;
      try {
        const record = await portRef.current.deps.store.getRecord('quote', quoteId);
        saved = record !== null && !record.deleted;
      } catch {
        saved = false;
      }
      if (!alive) return;
      setMenuCheck((previous) => (
        previous !== null && previous.quoteId === quoteId && previous.saved === saved
          ? previous
          : { quoteId, saved }
      ));
    })();
    return () => {
      alive = false;
    };
  }, [quoteMenu]);

  // #635 · P-132: elegibilidad del descarte para el borrador del menú abierto; al reabrir observa el opId exacto pendiente.
  useEffect(() => {
    if (quoteMenu === null || !quoteDeskDiscard117Enabled()) {
      setDiscardCheck(null);
      return;
    }
    const port = discardPortRef.current;
    if (port === undefined) {
      setDiscardCheck({ quoteId: quoteMenu.quoteId, info: null, loading: false });
      return;
    }
    const quoteId = quoteMenu.quoteId;
    let alive = true;
    setDiscardCheck((previous) => (
      previous !== null && previous.quoteId === quoteId && previous.loading
        ? previous
        : { quoteId, info: null, loading: true }
    ));
    void (async () => {
      const stored = qdReadPending117(pendingScope117(), 'discard', quoteId);
      if (stored !== null) {
        const observed = await observeDiscardPending117(quoteId, stored);
        if (!alive) return;
        if (observed !== null) {
          if (observed.status !== 'acknowledged') setDiscardCheck({ quoteId, info: null, loading: false });
          return;
        }
      }
      let info: QuoteDeskDiscard117Info | null = null;
      try {
        info = await port.read(ctxRef.current, quoteId);
      } catch {
        info = null;
      }
      if (!alive) return;
      setDiscardCheck({ quoteId, info, loading: false });
    })();
    return () => {
      alive = false;
    };
  }, [quoteMenu, observeDiscardPending117, pendingScope117]);

  // #635 · P-132: al montar o refrescar observa descartes y restituciones pendientes aunque ya no haya menú ni fila.
  useEffect(() => {
    if (props.locked || !quoteDeskDiscard117Enabled() || discardPortRef.current === undefined) return;
    const scope = pendingScope117();
    const discards = qdListPending117(scope, 'discard');
    const restores = qdListPending117(scope, 'restore');
    if (discards.length === 0 && restores.length === 0) return;
    let alive = true;
    void (async () => {
      // #635: también se observan los tracks con opId:null; el observador recupera el opId exacto o no llama al port.
      for (let index = restores.length - 1; index >= 0; index -= 1) {
        const entry = restores[index];
        if (!alive || entry === undefined) return;
        const observed = await observeRestorePending117(entry);
        if (!alive) return;
        if (observed !== null) return;
      }
      for (let index = discards.length - 1; index >= 0; index -= 1) {
        const entry = discards[index];
        if (!alive || entry === undefined) return;
        const observed = await observeDiscardPending117(entry.quoteId, entry);
        if (!alive) return;
        if (observed !== null) return;
      }
    })();
    return () => {
      alive = false;
    };
  }, [observeDiscardPending117, observeRestorePending117, pendingScope117, props.ctx, props.discardPort, props.locked, props.port]);

  // #624 · La hoja y el menú son modales: el fondo queda inerte y el foco no se escapa a la pantalla de atrás.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const main = mainRef.current as unknown as HTMLElement | null;
    const panel = menuPanelRef.current as unknown as HTMLElement | null;
    const toggle = (el: HTMLElement | null, on: boolean): void => {
      if (el === null) return;
      if (on) {
        el.setAttribute('inert', '');
        el.setAttribute('aria-hidden', 'true');
      } else {
        el.removeAttribute('inert');
        el.removeAttribute('aria-hidden');
      }
    };
    const menuOpen = quoteMenu !== null;
    const saleOpen = counterSale !== null && !props.locked;
    const discardOpen = discardConfirm !== null && !props.locked;
    toggle(main, menuOpen || saleOpen || discardOpen);
    toggle(panel, menuOpen && (saleOpen || discardOpen));
    return () => {
      toggle(main, false);
      toggle(panel, false);
    };
  }, [quoteMenu !== null, counterSale !== null, discardConfirm !== null, props.locked]);

  // #624 · Al abrir el menú desde ⋮ el foco entra en la opción (o en el propio panel si aún no hay fila).
  useEffect(() => {
    if (quoteMenu === null || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const hasRaf = typeof requestAnimationFrame === 'function';
    let cancelled = false;
    let frame = 0;
    let placed = false;
    let tries = 0;
    const place = (): void => {
      if (cancelled) return;
      const panel = menuPanelRef.current as unknown as HTMLElement | null;
      if (panel === null) return;
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      const row = panel.querySelector<HTMLElement>(MENU_ENTRY_SELECTOR117);
      const close = panel.querySelector<HTMLElement>('[data-testid="quote-menu-close-117"]');
      const active = document.activeElement;
      if (row !== null) {
        if (!placed || active === panel || active === close || active === document.body || active === null) {
          row.focus();
          placed = true;
        }
        return;
      }
      if (placed && isHTMLElement117(active) && panel.contains(active)) {
        if (tries < 10 && hasRaf) {
          tries += 1;
          frame = requestAnimationFrame(place);
        }
        return;
      }
      const target = close ?? panel;
      if (target === panel && !panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      target.focus();
      placed = true;
      if (tries < 10 && hasRaf) {
        tries += 1;
        frame = requestAnimationFrame(place);
      }
    };
    place();
    return () => {
      cancelled = true;
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  }, [quoteMenu !== null]);

  // #624 · Si la fila se actualiza o desaparece, el foco modal nunca cae al fondo: vuelve a la fila o al panel.
  useEffect(() => {
    if (quoteMenu === null || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const panel = menuPanelRef.current as unknown as HTMLElement | null;
    if (panel === null) return;
    let frame = 0;
    const keepFocusInside = (): void => {
      if (counterSaleRef.current !== null || discardConfirmRef.current !== null) return;
      const active = document.activeElement;
      if (isHTMLElement117(active) && panel.contains(active)) return;
      const row = panel.querySelector<HTMLElement>(MENU_ENTRY_SELECTOR117);
      const close = panel.querySelector<HTMLElement>('[data-testid="quote-menu-close-117"]');
      const target = row ?? close ?? panel;
      if (target === panel && !panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      target.focus();
    };
    const schedule = (): void => {
      if (typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(keepFocusInside);
      else keepFocusInside();
    };
    const onFocusOut = (event: FocusEvent): void => {
      if (counterSaleRef.current !== null || discardConfirmRef.current !== null || menuSavingRef.current) return;
      const next = event.relatedTarget;
      if (isNode117(next) && panel.contains(next)) return;
      schedule();
    };
    panel.addEventListener('focusout', onFocusOut);
    const observer = typeof MutationObserver === 'function'
      ? new MutationObserver(() => { schedule(); })
      : null;
    observer?.observe(panel, { childList: true, subtree: true });
    return () => {
      panel.removeEventListener('focusout', onFocusOut);
      observer?.disconnect();
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  }, [quoteMenu !== null]);

  // #624 · Escape cierra el menú y Tab/Shift+Tab recorre solo sus acciones; con P-129 abierta manda la hoja.
  useEffect(() => {
    if (quoteMenu === null || Platform.OS !== 'web' || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (counterSaleRef.current !== null || discardConfirmRef.current !== null) return;
      if (event.key === 'Escape') {
        if (menuSavingRef.current || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        closeQuoteMenu();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = menuPanelRef.current as unknown as HTMLElement | null;
      if (panel === null) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])',
      )).filter((el) => !el.hasAttribute('disabled')
        && el.getAttribute('aria-disabled') !== 'true'
        && el.closest('[inert]') === null);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const active = document.activeElement;
      const index = isHTMLElement117(active) ? focusables.indexOf(active) : -1;
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          focusables[focusables.length - 1]!.focus();
        }
      } else if (index === -1 || index === focusables.length - 1) {
        event.preventDefault();
        focusables[0]!.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [quoteMenu !== null, closeQuoteMenu]);

  // #597 · Regla 08 de avisos breves: con el borrador a la vista el aviso no tapa su pie; se apoya justo encima.
  useLayoutEffect(() => {
    if (toast === null || Platform.OS !== 'web' || typeof document === 'undefined' || typeof document.querySelector !== 'function') {
      setToastBottom(null);
      return;
    }
    const root = rootRef.current as unknown as HTMLElement | null;
    const foot = document.querySelector('[data-testid="editor-footer"]');
    if (root === null || typeof root.getBoundingClientRect !== 'function' || foot === null || !root.contains(foot)) {
      setToastBottom(null);
      return;
    }
    const space = root.getBoundingClientRect().bottom - foot.getBoundingClientRect().top + 8;
    setToastBottom(Number.isFinite(space) && space > 96 ? space : null);
  }, [toast]);

  useEffect(() => {
    if (toast === null || props.locked) return;
    const timer = setTimeout(() => {
      setToast((cur) => (cur !== null && cur.id === toast.id ? null : cur));
    }, 3000);
    return () => clearTimeout(timer);
  }, [toast, props.locked]);

  // #597 · Regla 9: el foco va a la pantalla nueva (Apartar, el borrador o el título del destino) y no al inicio.
  useEffect(() => {
    const want = focusRef.current;
    if (want === null || props.locked || Platform.OS !== 'web') return;
    const hasRaf = typeof requestAnimationFrame === 'function';
    let frames = 0;
    let frame = 0;
    const tick = (): void => {
      if (focusRef.current !== want) return;
      const root = rootRef.current as unknown as HTMLElement | null;
      let el: HTMLElement | null = null;
      let deferForMenuRow = false;
      if (want === 'menu' && quoteMenuRef.current !== null) {
        const panel = menuPanelRef.current as unknown as HTMLElement | null;
        if (panel !== null) {
          const origin = counterSaleOriginRef.current;
          if (origin !== null && origin.isConnected && panel.contains(origin)) el = origin;
          if (el === null) el = panel.querySelector<HTMLElement>(MENU_ENTRY_SELECTOR117);
          if (el === null && hasRaf && frames < 30) deferForMenuRow = true;
          if (!deferForMenuRow && el === null) {
            el = panel.querySelector<HTMLElement>('[data-testid="quote-menu-close-117"]');
            if (el === null) {
              if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
              el = panel;
            }
          }
        }
      } else if (want === 'menu' || want === 'editorMenu') {
        const origin = want === 'menu' ? counterSaleOriginRef.current : menuOriginRef.current;
        if (origin !== null && origin.isConnected && origin !== document.body && origin !== document.documentElement) el = origin;
      }
      if (deferForMenuRow) {
        frames += 1;
        frame = requestAnimationFrame(tick);
        return;
      }
      if (el === null && root !== null && typeof root.querySelector === 'function') {
        el = root.querySelector<HTMLElement>(FOCUS117[want]);
      }
      if (el !== null) {
        focusRef.current = null;
        if (want === 'menu') counterSaleOriginRef.current = null;
        if (want === 'editorMenu') menuOriginRef.current = null;
        const originControl = (want === 'menu' || want === 'editorMenu') && (
          el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT'
          || el.tagName === 'TEXTAREA' || el.getAttribute('role') === 'button'
        );
        if (!originControl && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        el.focus();
        return;
      }
      frames += 1;
      if (frames < 60 && hasRaf) frame = requestAnimationFrame(tick);
      else focusRef.current = null;
    };
    tick();
    return () => {
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  });

  const rows = rowsState !== null && rowsState.key === props.ctx.key && rowsState.port === props.port
    ? rowsState.rows
    : EMPTY_DRAFTS117;

  const answering = review !== null && review.base.sent117 != null && !props.locked && sameReviewScope117(props.ctx, props.port, review.ctx, review.port) && review.current() ? review : null;

  const rawScale = props.textScale;
  const scale = Platform.OS === 'web' && typeof rawScale === 'number' && Number.isFinite(rawScale) && rawScale > 0
    ? rawScale
    : 1;
  const menuQuoteId = quoteMenu?.quoteId ?? '';
  const menuRecordSaved = quoteMenu !== null && (
    menuCheck !== null && menuCheck.quoteId === menuQuoteId
      ? menuCheck.saved
      : openedRef.current !== null && openedRef.current.key === props.ctx.key
  );
  const menuPending = quoteMenu !== null && !menuRecordSaved && props.canCounterSale117 !== false;
  const discardMenuInfo = quoteMenu !== null && discardCheck !== null && discardCheck.quoteId === menuQuoteId
    ? discardCheck.info
    : null;
  const discardMenuReady = quoteDeskDiscard117Enabled()
    && props.discardPort !== undefined
    && quoteMenu !== null
    && discardMenuInfo !== null
    && discardMenuInfo.eligibleDiscard
    && discardMenuInfo.marker === null
    && discardMenuInfo.pending === null;
  const saveModelMenuReady = quoteMenu !== null && props.canSaveModel117 === true;

  useEffect(() => {
    if (!props.locked && !appLocked) return;
    avisoPedidoSeqRef.current += 1;
    setAvisoPedido(null);
  }, [props.locked, appLocked]);

  useEffect(() => {
    if (list === null && answering === null && review === null && opened === null) return;
    avisoPedidoSeqRef.current += 1;
    setAvisoPedido(null);
  }, [list, answering, review, opened]);

  const publicarAvisoPedido118 = useCallback((texto: string, extra: Omit<AvisoPedidoInicio118, 'token' | 'texto'> = {}): void => {
    if (!mountedRef.current) return;
    const token = ++avisoPedidoSeqRef.current;
    setAvisoPedido({ token, texto, ...extra });
  }, []);

  /** El hook de pedidos relee la Agenda tras cada escritura; espera a que termine antes de encadenar otra. */
  const esperarOciosoPedido118 = useCallback(async (): Promise<void> => {
    const deadline = Date.now() + 4000;
    while (pedidosInicioRef.current.h.busy && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
  }, []);

  const pedidoBase118 = useCallback((): OrdersProps117 | null => {
    const orders = homeOrdersRef.current;
    if (!orders || lockedRef.current || appLockedRef.current) return null;
    try {
      if (!orders.current() || !orders.port.current(orders.ctx)) return null;
    } catch {
      return null;
    }
    return orders;
  }, []);

  const pedidosVigentes118 = useCallback((): boolean => mountedRef.current && pedidoBase118() !== null, [pedidoBase118]);

  const filaPedidoActual118 = useCallback((id: string): AgendaItem117 | null => {
    if (!pedidosVigentes118()) return null;
    return pedidosInicioRef.current.h.rows.find((row) => row.order.id === id) ?? null;
  }, [pedidosVigentes118]);

  const puedeEscribirPedidos118 = useCallback((): boolean => {
    const orders = pedidoBase118();
    if (!orders) return false;
    try {
      return orders.canWrite ? orders.canWrite('pedidos') : true;
    } catch {
      return false;
    }
  }, [pedidoBase118]);

  const abrirIntencionPedido118 = useCallback((orderId: string, kind: OrderDetailIntentKind118): void => {
    if (!pedidosVigentes118()) return;
    const row = filaPedidoActual118(orderId);
    if (!row) return;
    const openIntent = openOrderIntentRef.current;
    if (openIntent) {
      openIntent(orderId, kind);
      return;
    }
    if (kind === 'open') propsRef.current.onOpenOrder118?.(orderId);
    else if (kind === 'receipt') propsRef.current.onOpenOrder118?.(orderId, true);
  }, [filaPedidoActual118, pedidosVigentes118]);

  const deshacerPedidoInicio118 = useCallback(async (
    orderId: string,
    receipt: AdvanceUndoReceipt118,
    token: number,
  ): Promise<boolean> => {
    if (!puedeEscribirPedidos118()) {
      publicarAvisoPedido118('No se pudo deshacer el avance: la sesión cambió.', { error: true });
      return false;
    }
    setAvisoPedido((previous) => (previous !== null && previous.token === token ? { ...previous, busy: true } : previous));
    await esperarOciosoPedido118();
    if (!puedeEscribirPedidos118()) {
      publicarAvisoPedido118('No se pudo deshacer el avance: la sesión cambió.', { error: true });
      return false;
    }
    const h = pedidosInicioRef.current.h;
    try {
      const outcome = await h.runOnResult(orderId, {
        kind: 'correct',
        reason: 'Se deshizo el avance por gesto',
        receipt,
      });
      if (!mountedRef.current) return false;
      if (outcome.ok) {
        publicarAvisoPedido118('Avance deshecho.');
        return true;
      }
      const reason = h.lastError();
      publicarAvisoPedido118(reason ? `No se deshizo el avance: ${reason}` : 'No se pudo deshacer el avance.', { error: true });
      return false;
    } catch (error) {
      publicarAvisoPedido118(
        `No se deshizo el avance: ${error instanceof Error && error.message ? error.message : 'intenta de nuevo.'}`,
        { error: true },
      );
      return false;
    }
  }, [esperarOciosoPedido118, publicarAvisoPedido118, puedeEscribirPedidos118]);

  const avanzarPedidoInicio118 = useCallback((
    row: AgendaItem117,
    plan: Extract<ReturnType<typeof agendaAdvancePlan118>, { kind: 'apply' }>,
  ): void => {
    if (!puedeEscribirPedidos118()) return;
    const orderId = row.order.id;
    void (async () => {
      if (!pedidosVigentes118()) return;
      await esperarOciosoPedido118();
      if (!pedidosVigentes118()) return;
      const h = pedidosInicioRef.current.h;
      const outcome = await h.runOnResult(orderId, { kind: plan.action });
      if (!mountedRef.current) return;
      if (!outcome.ok) {
        const reason = h.lastError();
        publicarAvisoPedido118(reason ? `No se pudo avanzar el pedido: ${reason}` : 'No se pudo avanzar el pedido.', { error: true });
        return;
      }
      const actual = outcome.row ?? null;
      const receipt = actual ? crearReciboAvance118(row, plan.action, actual) : null;
      const token = ++avisoPedidoSeqRef.current;
      setAvisoPedido({
        token,
        texto: `${row.meta.buyer || row.order.description || row.order.folio || 'Pedido'}: ${plan.label}.`,
        ...(receipt ? { deshacer: () => deshacerPedidoInicio118(orderId, receipt, token) } : {}),
      });
    })();
  }, [deshacerPedidoInicio118, esperarOciosoPedido118, pedidosVigentes118, publicarAvisoPedido118, puedeEscribirPedidos118]);

  const deshacerArchivoPedidoInicio118 = useCallback(async (orderId: string, token: number): Promise<boolean> => {
    const orders = pedidoBase118();
    if (!orders || !puedeEscribirPedidos118()) {
      publicarAvisoPedido118('No se pudo deshacer el archivo: la sesión cambió.', { error: true });
      return false;
    }
    setAvisoPedido((previous) => (previous !== null && previous.token === token ? { ...previous, busy: true } : previous));
    try {
      const ok = await orders.mutate(async (deps, live) => {
        const op = await unarchiveOrder118(deps, () => (live ? live() : pedidosVigentes118()), orderId);
        if (op === null) throw new Error('Este pedido ya no está disponible.');
        return true;
      });
      if (!mountedRef.current) return false;
      if (ok !== true) throw new Error('No se pudo devolver el pedido a la Agenda de hoy.');
      pedidosInicioRef.current.h.refresh();
      publicarAvisoPedido118('Pedido devuelto a la Agenda de hoy.');
      return true;
    } catch (error) {
      publicarAvisoPedido118(
        `No se pudo deshacer el archivo: ${error instanceof Error && error.message ? error.message : 'intenta de nuevo.'}`,
        { error: true },
      );
      return false;
    }
  }, [pedidoBase118, pedidosVigentes118, publicarAvisoPedido118, puedeEscribirPedidos118]);

  const archivarPedidoInicio118 = useCallback((row: AgendaItem117): void => {
    const orders = pedidoBase118();
    if (!orders || !puedeEscribirPedidos118()) return;
    const orderId = row.order.id;
    void (async () => {
      if (!pedidosVigentes118()) return;
      try {
        const ok = await orders.mutate(async (deps, live) => {
          const op = await archiveOrder118(deps, () => (live ? live() : pedidosVigentes118()), orderId, true);
          if (op === null) throw new Error('Este pedido ya no está disponible.');
          return true;
        });
        if (!mountedRef.current) return;
        if (ok !== true) throw new Error('No se pudo archivar el pedido.');
        pedidosInicioRef.current.h.refresh();
        const token = ++avisoPedidoSeqRef.current;
        setAvisoPedido({
          token,
          texto: `${row.meta.buyer || row.order.description || row.order.folio || 'Pedido'}: archivado.`,
          deshacer: () => deshacerArchivoPedidoInicio118(orderId, token),
        });
      } catch (error) {
        publicarAvisoPedido118(
          error instanceof Error && error.message ? error.message : 'No se pudo archivar el pedido.',
          { error: true },
        );
      }
    })();
  }, [deshacerArchivoPedidoInicio118, pedidoBase118, pedidosVigentes118, publicarAvisoPedido118, puedeEscribirPedidos118]);

  const accionesPedidoInicioPort118 = useCallback((id: string): AccionesPedidoInicio118 | null => {
    if (!pedidosVigentes118()) return { izq: [], menu: null };
    const row = filaPedidoActual118(id);
    if (!row) return { izq: [], menu: null };
    return accionesPedidoInicioReal118({
      fila: row,
      vivo: () => filaPedidoActual118(id)?.order.id === id,
      puedeEscribir: puedeEscribirPedidos118,
      abrir: abrirIntencionPedido118,
      avanzar: avanzarPedidoInicio118,
      archivar: archivarPedidoInicio118,
    });
  }, [abrirIntencionPedido118, archivarPedidoInicio118, avanzarPedidoInicio118, filaPedidoActual118, pedidosVigentes118, puedeEscribirPedidos118]);

  const homeGestos118 = useMemo<GestosInicioPort118>(() => ({
    abrirCotizacion: openDraft,
    intencionCotizacion: beginQuoteIntent,
    archivarCotizacion: archiveRow118,
    moverCotizacionAPapelera: moveRowToBin118,
    deshacerMoverCotizacion: undoMoveRow118,
    puedeGuardarRamo: props.canSaveModel117 === true,
    ...(props.onOpenOrder118 !== undefined ? { abrirPedido: props.onOpenOrder118 } : {}),
    accionesPedido: accionesPedidoInicioPort118,
    ...(avisoPedido !== null ? { avisoPedido } : {}),
  }), [accionesPedidoInicioPort118, archiveRow118, avisoPedido, beginQuoteIntent, moveRowToBin118, openDraft, props.canSaveModel117, props.onOpenOrder118, undoMoveRow118]);
  const menuBg = props.night ? '#101C2C' : '#FFF9EF';
  const menuInk = props.night ? '#FFF9EF' : '#153253';
  const menuBorder = props.night ? '#94A3B8' : '#5B6B7E';
  const menuCloseBg = props.night ? '#1B2A3D' : '#FFFFFF';

  return (
    <View
      ref={rootRef}
      style={[styles.root, props.locked ? { display: 'none' } : null]}
      pointerEvents={props.locked ? 'none' : 'auto'}
      accessibilityElementsHidden={props.locked}
      importantForAccessibility={props.locked ? 'no-hide-descendants' : 'auto'}
    >
      <View ref={mainRef} style={styles.main}>
      {list !== null || answering !== null ? (
        <WorkshopFrame117
          current="home"
          onOpen={(target) => {
            if (lockedRef.current) return;
            cancelQuoteIntent();
            if (answering !== null && answering.fromEditor117 !== undefined && bookLeaveRef.current !== null) {
              // Solo una salida real deshace; lo que la entrada aún no abre (la cuenta) se queda en Apartar.
              if (LEAVE_TARGETS117.has(target)) bookLeaveRef.current(target);
              else showToast(UNAVAILABLE117);
              return;
            }
            if (answering !== null) {
              reviewTokenRef.current += 1;
              setReview(null);
            }
            if (target === 'home') {
              if (answering !== null) openList(true, true);
              else goHome();
              return;
            }
            ticketRef.current += 1;
            busyRef.current = false;
            setBusy(false);
            onHandoffRef.current({
              input: { kind: 'navigation', target },
              state: begin117(ctxRef.current),
            });
          }}
          night={props.night}
          reducedMotion={props.reducedMotion}
          textScale={props.textScale ?? 1}
          accountName={props.accountName}
          alerts={props.alerts}
          late={props.late}
        >
          {answering !== null ? (
            <Answer117
              {...answering}
              shareIntent118={answerShareIntent !== null && answerShareIntent.quoteId === answering.proposal && answerShareIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
                ? { token: answerShareIntent.token, kind: answerShareIntent.kind }
                : null}
              onShareIntentDone118={finishShareIntent}
              copyIntent118={reviewCopyIntent !== null && reviewCopyIntent.quoteId === answering.proposal && reviewCopyIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
                ? { token: reviewCopyIntent.token }
                : null}
              onCopyIntentDone118={finishCopyIntent}
              close={(result) => {
                cancelQuoteIntent();
                answering.close(result);
              }}
            />
          ) : list !== null ? (
            <DraftList117
              rows={rows}
              lastId={lastId}
              night={props.night}
              textScale={props.textScale ?? 1}
              back={list.back}
              waiting={list.waiting}
              {...(list.filter !== undefined ? { filter: list.filter } : {})}
              loading={loading}
              failed={failed}
              onRetry={retryLoad}
              onFilter={(filter) => {
                if (busyRef.current) { ticketRef.current += 1; busyRef.current = false; setBusy(false); }
                // «Volver» del borrador regresa a la pestaña de la lista que la florista eligió (revisión #597, m2).
                if (filter !== undefined) setList((prev) => (prev !== null ? { ...prev, filter } : prev));
              }}
              onHome={goHome}
              onPick={(id) => { cancelQuoteIntent(); openDraft(id); }}
              onArchive={archiveRow118}
              onMoveToBin={moveRowToBin118}
              onUndoMoveToBin={undoMoveRow118}
              canSaveModel117={props.canSaveModel117 === true}
              onGestureIntent118={beginQuoteIntent}
              {...(props.onOpenOrder118 !== undefined ? { onOpenOrder118: props.onOpenOrder118 } : {})}
            />
          ) : null}
        </WorkshopFrame117>
      ) : (
        <QuoteWorkspace117
          key={editorSeq}
          {...props}
          initialEditor={opened?.state}
          busy={busy}
          drafts={rows}
          command={workspaceCommand}
          onCommandDone={clearWorkspaceCommand}
          onDesk={receive}
          homeGestos={homeGestos118}
          {...(props.homeOrders !== undefined ? { homeOrdersToday: pedidosInicio.feed } : {})}
        />
      )}
      </View>
      {quoteMenu !== null && !props.locked ? (
        <View style={[styles.menuOverlay, props.night ? { backgroundColor: 'rgba(0,0,0,.72)' } : null]}>
          <Pressable
            accessible={false}
            focusable={false}
            importantForAccessibility="no-hide-descendants"
            onPress={closeQuoteMenu}
            style={StyleSheet.absoluteFill}
          />
          <View
            ref={menuPanelRef}
            testID={COUNTER_SALE_117_MENU}
            accessibilityLabel="Opciones de cotización"
            accessibilityViewIsModal
            style={[styles.menuPanel, { backgroundColor: menuBg, borderColor: menuBorder }]}
          >
            <View style={styles.menuHeader}>
              <Text
                accessibilityRole="header"
                allowFontScaling={Platform.OS !== 'web'}
                style={[
                  styles.menuTitle,
                  {
                    color: menuInk,
                    fontFamily: fontsLoaded ? 'Caslon400' : undefined,
                    fontSize: 24 * scale,
                    lineHeight: 30 * scale,
                  },
                ]}
              >
                Opciones de cotización
              </Text>
              <Pressable
                testID="quote-menu-close-117"
                accessibilityRole="button"
                accessibilityLabel="Cerrar menú"
                accessibilityState={{ disabled: menuSaving }}
                disabled={menuSaving}
                onPress={closeQuoteMenu}
                style={({ pressed }) => [
                  styles.menuClose,
                  {
                    backgroundColor: menuCloseBg,
                    borderColor: menuBorder,
                    opacity: menuSaving ? 0.5 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text
                  allowFontScaling={Platform.OS !== 'web'}
                  style={{
                    color: menuInk,
                    fontFamily: fontsLoaded ? 'Jakarta600' : undefined,
                    fontSize: 14 * scale,
                    lineHeight: 19 * scale,
                    fontWeight: '600',
                    textAlign: 'center',
                  }}
                >
                  Cerrar
                </Text>
              </Pressable>
            </View>
            {saveModelMenuReady ? (
              <Pressable
                testID="quote-menu-save-model-117"
                accessibilityRole="button"
                accessibilityLabel="Guardar como ramo nuevo"
                accessibilityState={{ disabled: menuSaving || busy }}
                disabled={menuSaving || busy}
                onPress={openSaveModelFromMenu}
                style={({ pressed }) => [
                  styles.menuEntry,
                  {
                    borderColor: menuInk,
                    backgroundColor: props.night ? '#243447' : '#FFFFFF',
                    opacity: menuSaving || busy ? 0.5 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text
                  allowFontScaling={Platform.OS !== 'web'}
                  style={{
                    color: menuInk,
                    fontSize: 15 * scale,
                    lineHeight: 20 * scale,
                    fontWeight: '600',
                    textAlign: 'left',
                    flexShrink: 1,
                  }}
                >
                  Guardar como ramo nuevo
                </Text>
              </Pressable>
            ) : null}
            <CounterSaleMenuEntry117
              port={props.port}
              quoteId={quoteMenu.quoteId}
              permission={props.canCounterSale117 !== false}
              refreshKey={counterSaleRefreshKey}
              disabled={menuSaving || busy}
              night={props.night}
              textScale={props.textScale ?? 1}
              pending={menuPending}
              onOpenPending={openCounterSaleFromMenu}
              onOpen={(info) => {
                if (!mountedRef.current || lockedRef.current || busyRef.current) return;
                openCounterSale(info.quoteId || quoteMenu.quoteId, info);
              }}
            />
            {discardMenuReady ? (
              <Pressable
                testID={QUOTE_DESK_DISCARD_117_MENU_ENTRY}
                accessibilityRole="button"
                accessibilityLabel={QUOTE_DESK_DISCARD_117_LABELS.menuEntry}
                accessibilityState={{ disabled: menuSaving || busy }}
                disabled={menuSaving || busy}
                onPress={openDiscardConfirm}
                style={({ pressed }) => [
                  styles.menuEntry,
                  {
                    borderColor: menuInk,
                    backgroundColor: props.night ? '#243447' : '#FFFFFF',
                    opacity: menuSaving || busy ? 0.5 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text
                  allowFontScaling={Platform.OS !== 'web'}
                  style={{
                    color: menuInk,
                    fontSize: 15 * scale,
                    lineHeight: 20 * scale,
                    fontWeight: '600',
                    textAlign: 'left',
                    flexShrink: 1,
                  }}
                >
                  {QUOTE_DESK_DISCARD_117_LABELS.menuEntry}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
      {answering === null && review !== null && !props.locked && sameReviewScope117(props.ctx, props.port, review.ctx, review.port) && review.current() ? (
        <ReviewQuote117
          {...review}
          copyIntent118={reviewCopyIntent !== null && reviewCopyIntent.quoteId === review.proposal && reviewCopyIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
            ? { token: reviewCopyIntent.token }
            : null}
          onCopyIntentDone118={finishCopyIntent}
          close={(result) => {
            cancelQuoteIntent();
            review.close(result);
          }}
        />
      ) : null}
      {discardConfirm !== null && !props.locked ? (
        <DiscardDraftSheet117
          night={props.night}
          textScale={scale}
          busy={discardConfirm.phase === 'busy'}
          pending={discardConfirm.phase === 'pending'}
          message={discardConfirm.message}
          onBack={closeDiscardConfirm}
          onDiscard={() => { void confirmDiscard117(); }}
        />
      ) : null}
      {!props.locked && discardUndo !== null ? (
        <DiscardDraftNotice117
          label={QUOTE_DESK_DISCARD_117_LABELS.discarded}
          actionLabel={QUOTE_DESK_DISCARD_117_LABELS.undo}
          message={discardUndo.message}
          pending={discardUndo.phase === 'pending'}
          busy={discardUndo.phase === 'busy'}
          night={props.night}
          textScale={scale}
          actionTestID={QUOTE_DESK_DISCARD_117_UNDO}
          testID={QUOTE_DESK_DISCARD_117_NOTICE}
          onAction={() => { void undoDiscard117(); }}
        />
      ) : null}
      {leaveAsk !== null && !props.locked ? (
        <LeaveSheet117
          night={props.night}
          textScale={props.textScale ?? 1}
          fresh={leaveAsk.fresh}
          incomplete={leaveAsk.incomplete}
          onStay={() => setLeaveAsk(null)}
          onLeave={() => {
            const ask = leaveAsk;
            setLeaveAsk(null);
            goLeave(ask.leave, null);
          }}
        />
      ) : null}
      {!props.locked && toast !== null ? (
        <View
          pointerEvents="none"
          style={[
            styles.toast,
            toast.text === 'Espera a que termine Deshacer.'
              ? { top: 80, bottom: undefined }
              : toastBottom !== null ? { bottom: toastBottom } : null,
          ]}
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          accessibilityLabel={toast.text}
        >
          <Text
            allowFontScaling={Platform.OS !== 'web'}
            style={[
              styles.toastText,
              {
                fontFamily: fontsLoaded ? 'Jakarta600' : undefined,
                fontSize: 14 * scale,
                lineHeight: 20 * scale,
              },
            ]}
          >
            {toast.text}
          </Text>
        </View>
      ) : null}
      {counterSale117EntryEnabled() && counterSale !== null && !props.locked ? (
        <CounterSale117
          key={`${counterSale.quoteId}:${counterSale.key}`}
          port={props.port}
          quoteId={counterSale.quoteId}
          permission={props.canCounterSale117 !== false}
          scope={`${props.ctx.data.workshop}:${props.ctx.data.sessionKey}`.length > 0
            ? `${props.ctx.data.workshop}:${props.ctx.data.sessionKey}`.slice(0, 120)
            : 'default'}
          nextId={props.nextId}
          {...(props.runCounterSale117 !== undefined ? { run: props.runCounterSale117 } : {})}
          night={props.night}
          textScale={props.textScale ?? 1}
          onClose={closeCounterSale}
          onConfirmed={(order) => {
            propsRef.current.onSaleOrder117?.(order.id, order.quoteId || counterSale.quoteId);
          }}
        />
      ) : null}
    </View>
  );
}

type DiscardDraftSheet117Props = {
  night: boolean;
  textScale: number;
  busy: boolean;
  pending: boolean;
  message: string | null;
  onBack: () => void;
  onDiscard: () => void;
};

const DiscardDialogView117 = View as unknown as React.ComponentType<
  Omit<React.ComponentProps<typeof View>, 'role' | 'aria-modal'> & { role?: 'dialog'; 'aria-modal'?: boolean }
>;
const DISCARD_FOCUS_RING117 = Platform.OS === 'web'
  ? ({ outlineWidth: 2, outlineStyle: 'solid', outlineColor: '#b7873f', outlineOffset: 2 } as unknown as TextStyle)
  : null;
const DISCARD_BLUR117 = Platform.OS === 'web'
  ? ({ backdropFilter: 'blur(2px)', WebkitBackdropFilter: 'blur(2px)' } as unknown as ViewStyle)
  : null;

function DiscardDraftSheet117({
  night, textScale, busy, pending, message, onBack, onDiscard,
}: DiscardDraftSheet117Props) {
  const web = Platform.OS === 'web';
  const { width } = useWindowDimensions();
  const compact = width <= 600;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const [focused, setFocused] = useState<'close' | 'confirm' | 'back' | null>(null);
  const sz = (value: number): number => (Platform.OS === 'web' ? value * textScale : value);

  useEffect(() => {
    if (!web || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        (event as unknown as { stopImmediatePropagation?: () => void }).stopImmediatePropagation?.();
        if (!busyRef.current) onBackRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      if (typeof document.querySelector !== 'function') return;
      const root = document.querySelector<HTMLElement>(`[data-testid="${QUOTE_DESK_DISCARD_117_SHEET}"]`);
      if (root === null) return;
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])',
      )).filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true');
      event.preventDefault();
      event.stopPropagation();
      (event as unknown as { stopImmediatePropagation?: () => void }).stopImmediatePropagation?.();
      if (focusables.length === 0) return;
      const active = document.activeElement;
      const index = typeof HTMLElement !== 'undefined' && active instanceof HTMLElement ? focusables.indexOf(active) : -1;
      const next = event.shiftKey
        ? (index <= 0 ? focusables.length - 1 : index - 1)
        : (index === -1 || index >= focusables.length - 1 ? 0 : index + 1);
      focusables[next]?.focus();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [web]);

  useEffect(() => {
    if (!web || typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
    const focus = (): void => {
      const target = document.querySelector<HTMLElement>(`[data-testid="${QUOTE_DESK_DISCARD_117_BACK}"]`);
      if (target !== null && typeof target.focus === 'function') target.focus();
    };
    focus();
    const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(focus) : 0;
    return () => {
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  }, [web]);

  const ink = night ? '#f2e6d2' : '#183551';
  const bodyBg = night ? '#101C2C' : '#FFF9EF';
  const border = night ? '#94A3B8' : '#5B6B7E';
  const danger = night ? '#e07a6f' : '#9B2C2C';
  const primaryLabel = busy
    ? QUOTE_DESK_DISCARD_117_LABELS.busy
    : pending
      ? QUOTE_DESK_DISCARD_117_LABELS.retry
      : QUOTE_DESK_DISCARD_117_LABELS.discard;

  return (
    <Modal visible transparent onRequestClose={() => { if (!busyRef.current) onBackRef.current(); }}>
      <View style={[styles.sheetOverlay, compact ? styles.sheetOverlayCompact : null]}>
        <Pressable
          accessible={false}
          focusable={false}
          onPress={busy ? undefined : onBack}
          style={[styles.sheetBackdrop, DISCARD_BLUR117]}
        />
        <DiscardDialogView117
          testID={QUOTE_DESK_DISCARD_117_SHEET}
          accessibilityViewIsModal
          importantForAccessibility="yes"
          accessibilityLabel={QUOTE_DESK_DISCARD_117_LABELS.title}
          role={web ? 'dialog' : undefined}
          aria-modal={web ? true : undefined}
          style={[
            styles.discardSheet,
            compact ? styles.discardSheetCompact : null,
            { backgroundColor: bodyBg, borderColor: border, padding: 20 },
          ]}
        >
          <View style={styles.discardSheetHeader}>
            <Text
              accessibilityRole="header"
              allowFontScaling={!web}
              style={[styles.discardSheetTitle, { color: ink, fontSize: sz(28), lineHeight: sz(34) }]}
            >
              {QUOTE_DESK_DISCARD_117_LABELS.title}
            </Text>
            <Pressable
              testID={QUOTE_DESK_DISCARD_117_CLOSE}
              accessibilityRole="button"
              accessibilityLabel={QUOTE_DESK_DISCARD_117_LABELS.close}
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={onBack}
              onFocus={() => setFocused('close')}
              onBlur={() => setFocused((value) => (value === 'close' ? null : value))}
              style={({ pressed }) => [
                styles.discardSheetClose,
                {
                  borderColor: '#8a6a3b',
                  backgroundColor: night ? '#1B2A3D' : '#FFFFFF',
                  opacity: busy ? 0.5 : pressed ? 0.78 : 1,
                },
                focused === 'close' && DISCARD_FOCUS_RING117,
              ]}
            >
              <Text allowFontScaling={!web} style={{ color: ink, fontSize: sz(24), lineHeight: sz(26), textAlign: 'center' }}>
                ×
              </Text>
            </Pressable>
          </View>
          <Text
            allowFontScaling={!web}
            style={[styles.discardSheetCopy, { color: ink, fontSize: sz(15.36), lineHeight: sz(23.04) }]}
          >
            {QUOTE_DESK_DISCARD_117_LABELS.consequence}
          </Text>
          {message !== null && message.length > 0 ? (
            <Text
              testID={QUOTE_DESK_DISCARD_117_MESSAGE}
              accessibilityRole="alert"
              accessibilityLiveRegion="assertive"
              allowFontScaling={!web}
              style={[styles.discardSheetMessage, { color: ink, fontSize: sz(14.4), lineHeight: sz(20) }]}
            >
              {message}
            </Text>
          ) : null}
          <Pressable
            testID={QUOTE_DESK_DISCARD_117_CONFIRM}
            accessibilityRole="button"
            accessibilityLabel={primaryLabel}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onDiscard}
            onFocus={() => setFocused('confirm')}
            onBlur={() => setFocused((value) => (value === 'confirm' ? null : value))}
            style={({ pressed }) => [
              styles.discardSheetPrimary,
              { backgroundColor: danger, opacity: busy ? 0.6 : pressed ? 0.86 : 1 },
              focused === 'confirm' && DISCARD_FOCUS_RING117,
            ]}
          >
            <Text
              allowFontScaling={!web}
              style={[styles.discardSheetPrimaryText, { color: '#ffffff', fontSize: sz(17.12), lineHeight: sz(22.2) }]}
            >
              {primaryLabel}
            </Text>
          </Pressable>
          <Pressable
            testID={QUOTE_DESK_DISCARD_117_BACK}
            accessibilityRole="button"
            accessibilityLabel={QUOTE_DESK_DISCARD_117_LABELS.back}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onBack}
            onFocus={() => setFocused('back')}
            onBlur={() => setFocused((value) => (value === 'back' ? null : value))}
            style={({ pressed }) => [
              styles.discardSheetBack,
              { opacity: busy ? 0.5 : pressed ? 0.7 : 1 },
              focused === 'back' && DISCARD_FOCUS_RING117,
            ]}
          >
            <Text
              allowFontScaling={!web}
              style={[styles.discardSheetBackText, { color: ink, fontSize: sz(15.36), lineHeight: sz(21.6) }]}
            >
              {QUOTE_DESK_DISCARD_117_LABELS.back}
            </Text>
          </Pressable>
        </DiscardDialogView117>
      </View>
    </Modal>
  );
}

type DiscardDraftNotice117Props = {
  label: string;
  actionLabel: string;
  message: string | null;
  pending: boolean;
  busy: boolean;
  night: boolean;
  textScale: number;
  actionTestID: string;
  testID: string;
  onAction: () => void;
};

function DiscardDraftNotice117({
  label, actionLabel, message, pending, busy, night, textScale, actionTestID, testID, onAction,
}: DiscardDraftNotice117Props) {
  const sz = (value: number): number => (Platform.OS === 'web' ? value * textScale : value);
  useEffect(() => {
    if (busy || Platform.OS !== 'web' || typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
    const focus = (): void => {
      const target = document.querySelector<HTMLElement>(`[data-testid="${actionTestID}"]`);
      if (target !== null && typeof target.focus === 'function') target.focus();
    };
    focus();
    const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(focus) : 0;
    return () => {
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  }, [actionTestID, busy]);
  const statusText = message ?? (pending ? QUOTE_DESK_DISCARD_117_LABELS.pending : busy ? QUOTE_DESK_DISCARD_117_LABELS.undoBusy : null);
  return (
    <View testID={testID} style={[styles.discardNotice, { backgroundColor: night ? '#324854' : '#173653' }]}>
      <View style={styles.discardNoticeRow}>
        <Text
          accessibilityLiveRegion="assertive"
          allowFontScaling={Platform.OS !== 'web'}
          style={[styles.discardNoticeLabel, { color: '#ffffff', fontSize: sz(14.88), lineHeight: sz(22.32) }]}
        >
          {label}
        </Text>
        <Pressable
          testID={actionTestID}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={onAction}
          style={({ pressed }) => [styles.discardNoticeAction, { opacity: busy ? 0.55 : pressed ? 0.7 : 1 }]}
        >
          <Text
            allowFontScaling={Platform.OS !== 'web'}
            style={[styles.discardNoticeActionText, { color: '#ffdf9e', fontSize: sz(14.88), lineHeight: sz(22.32) }]}
          >
            {actionLabel}
          </Text>
        </Pressable>
      </View>
      {statusText !== null && statusText.length > 0 ? (
        <Text
          accessibilityLiveRegion="polite"
          allowFontScaling={Platform.OS !== 'web'}
          style={[styles.discardNoticeStatus, { color: '#ffffff', fontSize: sz(13.6), lineHeight: sz(19.2) }]}
        >
          {statusText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  main: {
    flex: 1,
  },
  menuOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 30,
    elevation: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(19,46,82,.5)',
  },
  menuPanel: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  menuHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  menuTitle: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  menuClose: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuEntry: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'flex-start',
    justifyContent: 'center',
    width: '100%',
  },
  sheetOverlay: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  sheetOverlayCompact: {
    justifyContent: 'flex-end',
    paddingHorizontal: 0,
  },
  sheetBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#0e233e75',
  },
  discardSheet: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '92%',
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
    overflow: 'hidden',
  },
  discardSheetCompact: {
    maxWidth: 520,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
  },
  discardSheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  discardSheetTitle: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontFamily: 'Caslon400',
    fontWeight: '400',
  },
  discardSheetClose: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discardSheetCopy: {
    fontFamily: 'Jakarta400',
    fontWeight: '400',
  },
  discardSheetMessage: {
    fontFamily: 'Jakarta400',
    fontWeight: '400',
  },
  discardSheetPrimary: {
    width: '100%',
    minHeight: 56,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  discardSheetPrimaryText: {
    fontFamily: 'Caslon400',
    fontWeight: '400',
    textAlign: 'center',
  },
  discardSheetBack: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  discardSheetBackText: {
    fontFamily: 'Jakarta600',
    fontWeight: '600',
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  discardNotice: {
    position: 'absolute',
    left: '4%',
    right: '4%',
    bottom: 96,
    alignSelf: 'center',
    maxWidth: '92%',
    zIndex: 25,
    elevation: 12,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 8,
  },
  discardNoticeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
  },
  discardNoticeLabel: {
    flexShrink: 1,
    fontFamily: 'Jakarta400',
  },
  discardNoticeAction: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discardNoticeActionText: {
    fontFamily: 'Jakarta600',
  },
  discardNoticeStatus: {
    fontFamily: 'Jakarta400',
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '92%',
    bottom: 96,
    zIndex: 20,
    elevation: 8,
    borderRadius: 15,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: TOAST_INK117,
  },
  toastText: {
    color: TOAST_CREAM117,
    textAlign: 'center',
  },
});
