import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BIN_FILTERS555, BIN_LABELS555, REACTIVATION_CHANGED_555, binEmptyText555, nextAttemptId555, pendingAttempts555,
  pendingFromAttempts555, pendingStatus555, stateWaitsFor555, viewBin555, binTrackerForScope555, initialBinTracker555,
  isScopeError555, withPendingAttempts555, restoreRefusalReason555, restoredNotice555,
  duplicateRestoreNotice555, isLateUndoReason555, withPendingEntries555, isPresentationBinEntry555, presentationBinName555,
  MERGED_MATERIAL_NOTICE555, isMergedMaterialBinEntry555,
  type BinEntry555, type BinFilter555, type BinPendingAttempt555, type BinPendingEntry555, type BinScreenPort555,
  type BinTrack555, type BinTrackerState555, type BinTrackerTransact555,
  type ReactivateResult555, type ReactivateState555, type ReactivateTrack555, type RestoreState555, type RestoreTrack555,
} from '../catalog/bin555';
import { formatMoney, formatShopDate } from '../catalog/format';
import { ORDER_LABELS } from '../../../shared/src/domain/order';
import { UNDO_WINDOW_555_MS } from '../../../shared/src/domain/bin555';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { BIN_ASK_ADMIN555, BIN_UNDO_LATE555, binStyle555 } from './MoveToBin555.web';
import type { RetentionProjectionResponse118 } from '../../../shared/src/domain/retention-api118';
import type { RetentionItemRef118 } from '../../../shared/src/domain/retention118';
import {
  nextRetentionOpId118,
  retentionItemKey118,
  retentionPendingActions118,
  retentionPendingKeys118,
  retentionSelectionRef118,
  type RetentionUiPort118,
} from './retentionUi118';

/**
 * Más › Papelera (#555, P-121). Lists the clients, bouquets and supplies in the bin and the cancelled orders of the active
 * workshop, with the filters Todo, Clientes, Pedidos, Ramos e Insumos and the search «Nombre o folio».
 */

export type { BinTrackerTransact555 };

export type BinTrackerProps555 = {
  scope: string;
  state: BinTrackerState555;
  update: (updater: (previous: BinTrackerState555) => BinTrackerState555) => void;
  /** Synchronous owner-backed transaction; its result is reflected into React state by the shell. */
  transact?: BinTrackerTransact555;
};

export type BinProps555 = {
  port: BinScreenPort555;
  /** Changes whenever the records change, so the list reads them again. */
  snapshot: string;
  back: () => void;
  /** Follow-up living in the shell, tied to the workshop/session scope, so Volver › Papelera keeps it. */
  tracker?: BinTrackerProps555;
  /** #651: administrator-only manual actions on the same single Papelera contract. */
  manual?: RetentionUiPort118 | null;
};

const RETIRED555 = 'Se retiraron los datos de entrega por privacidad.';

const duplicateText555 = duplicateRestoreNotice555;
const orderName555 = (folio: string | null, name: string): string => {
  const clean = folio?.trim() || name.trim();
  return clean ? `Pedido ${clean}` : 'Pedido';
};
const reactivatedText555 = (folio: string | null, name: string): string =>
  `${orderName555(folio, name)} reactivado. Volvió a Agenda.`;
const changedText555 = (entry: BinEntry555): string =>
  entry.outcome === 'reembolso' && entry.refundCents > 0
    ? `Cambió el pedido: ahora se anotan ${formatMoney(entry.refundCents)} como devuelto. Revisa y confirma otra vez.`
    : 'El pedido cambió. Revisa y confirma otra vez.';
const prefixedText555 = (name: string, base: string): string => (name.trim() ? `${name.trim()}: ${base}` : base);
const refusalText555 = (reason: string, name: string): string => prefixedText555(name, restoreRefusalReason555(reason));
const reactivationRefusalText555 = (reason: string, name: string): string => {
  const base = reason === 'forbidden' ? 'Pide a una administradora que recupere la ficha.'
    : reason === 'gone' ? 'Ya no está disponible.'
    : reason === 'conflict' ? 'Otra persona cambió el pedido. Sigue cancelado.'
    : reason === 'scope' ? 'La sesión cambió. Vuelve a abrir la papelera.'
    : 'No se pudo reactivar. El pedido sigue cancelado.';
  return name.trim() ? `${name.trim()}: ${base}` : base;
};
const joinNotice555 = (previous: string, next: string): string => {
  const before = previous.trim();
  const after = next.trim();
  if (!before) return after;
  if (!after || before.includes(after)) return before;
  return `${before} ${after}`;
};

const sameRestoreTarget555 = (
  a: Pick<BinEntry555, 'kind' | 'id' | 'materialId' | 'presentationId'>,
  b: Pick<BinEntry555, 'kind' | 'id' | 'materialId' | 'presentationId'>,
): boolean => {
  const aPresentation = typeof a.presentationId === 'string' && a.presentationId.length > 0;
  const bPresentation = typeof b.presentationId === 'string' && b.presentationId.length > 0;
  if (aPresentation || bPresentation) {
    return aPresentation && bPresentation && a.materialId === b.materialId && a.presentationId === b.presentationId;
  }
  return a.kind === b.kind && a.id === b.id;
};

const restoreItemLabel555 = (item: Extract<BinTrack555, { action: 'restore' }>): string => (
  item.entry && isPresentationBinEntry555(item.entry) ? presentationBinName555(item.entry) : item.name
);

type PendingAttempt555 = BinPendingAttempt555;
type FallbackTracker555 = {
  prop: BinTrackerState555;
  state: BinTrackerState555;
  pending: BinTrackerState555[];
};

const style555 = answerStyle117 + clientStyle117 + binStyle555 + `
.answer117 .binFilters{display:flex;flex-wrap:wrap;gap:7px}
.answer117 .chip{display:inline-flex;align-items:center;justify-content:center;min-height:48px;min-width:48px;font-size:.89rem;padding:9px 17px;border-radius:30px;border:1px solid #dddedc;background:#fff;color:#425267;line-height:1.2;cursor:pointer}
.answer117 .chip[aria-pressed="true"]{background:#183e76;color:#fff;font-weight:700;border-color:#183e76}
.answer117 .binRow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 0;border-top:1px solid #dcd6c9}
.answer117 .binRow:first-child{border-top:0}
.answer117 .binCopy{display:grid;gap:4px;min-width:0}
.answer117 .binCopy span,.answer117 .binCopy strong{overflow-wrap:anywhere}
.answer117 .binKind{font-size:.8rem;color:#516173;text-transform:uppercase;letter-spacing:.04em}
.answer117 .binAria:empty{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
.answer117 .k16-cesto{position:relative;display:grid;gap:.75rem;padding:1.1rem .85rem 1.3rem;border-radius:10px 10px 28px 28px;background:repeating-linear-gradient(90deg,transparent 0 22px,rgba(138,106,62,.12) 22px 24px),repeating-linear-gradient(0deg,#efe2cb 0 16px,#e8d8bb 16px 18px);border-top:9px solid #c9a676;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 1px 0 #b89466}
.answer117 .k16-papel{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.5rem .75rem;align-items:center;padding:.65rem .75rem .6rem;border-radius:4px;color:#2b2722;rotate:var(--g,0deg);box-shadow:0 1px 0 rgba(0,0,0,.06),0 6px 14px -10px rgba(60,40,10,.55);border-top:0;border-left:0;border-right:0}
.answer117 .k16-papel .binCopy span,.answer117 .k16-papel .binCopy strong{color:#2b2722!important}
.answer117 .k16-papel .binCopy .binKind{color:#6d6255!important}
.answer117 .k16-papel .btn{color:#2b2722!important;border-color:rgba(0,0,0,.22);background:transparent}
html.night .answer117 .k16-papel,html.night .answer117 .k16-papel .binCopy span,html.night .answer117 .k16-papel .binCopy strong{color:#2b2722!important}
html.night .answer117 .k16-papel .binCopy .binKind{color:#6d6255!important}
html.night .answer117 .k16-papel .btn{color:#2b2722!important;border-color:rgba(0,0,0,.3)!important;background:transparent!important}
.answer117 .k16-rosa{background:#f7e2df}
.answer117 .k16-kraft{background:#e6cfa8}
.answer117 .k16-blanco{background:#fffdf8}
.answer117 .k16-verde{background:#e1eedc}
.answer117 .k16-crema{background:#f6eed6}
.answer117 .k16-giro-a{rotate:-0.6deg}
.answer117 .k16-giro-b{rotate:0.7deg}
html.night .answer117 .k16-cesto{background:repeating-linear-gradient(90deg,transparent 0 22px,rgba(0,0,0,.18) 22px 24px),repeating-linear-gradient(0deg,#4a3c2a 0 16px,#423525 16px 18px);border-top-color:#7a5f3d;box-shadow:none}
.answer117 .binActions118{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:flex-end}
.answer117 .binSelect118{display:inline-flex;align-items:center;justify-content:center;min-width:48px;min-height:48px}
.answer117 .binSelect118 input{width:22px;height:22px}
.answer117 .binManual118{display:grid;gap:8px;padding:10px 0;border-top:1px solid #dcd6c9;border-bottom:1px solid #dcd6c9}
.answer117 .binManualActions118{display:flex;gap:8px;flex-wrap:wrap}
.answer117 .binManualPending118{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
@media(max-width:420px){.answer117 .binRow{grid-template-columns:minmax(0,1fr)}}
@media(prefers-reduced-motion:reduce){.answer117 .k16-papel{rotate:0deg}}
`;

/** Dates with the house formatter (m8): «8 de diciembre», with the year only when it is not this one. */
const day555 = (value: string): string => formatShopDate(value, new Date());

const detail555 = (entry: BinEntry555): string => {
  if (entry.kind === 'quote') {
    const since = `En la papelera desde el ${day555(entry.since)}`;
    const status = entry.quoteStatus?.trim() ? entry.quoteStatus.trim() : 'borrador';
    return `${status} · ${since}`;
  }
  if (entry.kind !== 'order') {
    const since = `En la papelera desde el ${day555(entry.since)}`;
    if (isMergedMaterialBinEntry555(entry)) return `Unido · ${since}`;
    if (!isPresentationBinEntry555(entry)) return since;
    const price = typeof entry.packagePriceCents === 'number'
      ? `${formatMoney(entry.packagePriceCents)} por paquete${typeof entry.unitsPerPackage === 'number' && entry.unitsPerPackage > 0 ? ` de ${entry.unitsPerPackage}` : ''}`
      : 'Sin precio por paquete';
    const rawState = typeof entry.state === 'string' && entry.state.trim() ? entry.state.trim() : 'retirada';
    const state = rawState.charAt(0).toUpperCase() + rawState.slice(1);
    return `${price} · ${state} · ${since}`;
  }
  const parts = [entry.folio, entry.recipient, entry.deliveryDate ? `Entrega ${day555(entry.deliveryDate)}` : null].filter((part): part is string => !!part);
  return parts.join(' · ');
};

/** What reactivating does with the money of the cancellation, named before writing (M2, vuelta 3). */
export const outcomeText555 = (entry: BinEntry555): string | null =>
  entry.outcome === 'reembolso'
    ? entry.refundCents > 0
      ? `Al cancelar se devolvió el dinero. Reactivar anota ${formatMoney(entry.refundCents)} como devuelto y el pedido vuelve a «Falta anticipo»: se cobrará el anticipo otra vez.`
      : 'Al cancelar se devolvió el dinero, así que vuelve a «Falta anticipo»: se cobrará el anticipo otra vez.'
    : entry.outcome === 'credito'
      ? 'Al cancelar quedó un crédito a favor. Reactivar no cambia los pagos: el saldo se ve en el pedido.'
      : null;

function activeElement555(): Element | null {
  try {
    return typeof document !== 'undefined' ? document.activeElement : null;
  } catch {
    return null;
  }
}

function containsNode555(parent: Element | null, node: Element | null): boolean {
  if (!parent || !node) return false;
  if (parent === node) return true;
  if (typeof (parent as { contains?: (child: Node) => boolean }).contains === 'function') {
    return (parent as { contains: (child: Node) => boolean }).contains(node);
  }
  for (let current: Node | null = node; current; current = current.parentNode) {
    if (current === parent) return true;
  }
  return false;
}

export function Bin555({ port, snapshot, back, tracker, manual = null }: BinProps555) {
  const [entries, setEntries] = useState<BinEntry555[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState<BinFilter555>('all');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [sending, setSending] = useState<BinPendingEntry555 | null>(null);
  const [localTracker, setLocalTracker] = useState<BinTrackerState555>(() => initialBinTracker555('local'));
  const [confirm, setConfirm] = useState<BinEntry555 | null>(null);
  const [manualProjection, setManualProjection] = useState<RetentionProjectionResponse118 | null>(null);
  const [manualError, setManualError] = useState('');
  const [manualNotice, setManualNotice] = useState('');
  const [manualBusy, setManualBusy] = useState(false);
  const [manualSelected, setManualSelected] = useState<Set<string>>(() => new Set());
  const [manualConfirm, setManualConfirm] = useState<
    { kind: 'delete'; items: RetentionItemRef118[]; opId: string } | { kind: 'empty'; opId: string } | null
  >(null);
  const [vaciarText, setVaciarText] = useState('');
  const confirmRef = useRef<HTMLDialogElement | null>(null);
  const messageRef = useRef<HTMLDivElement | null>(null);
  const [focusMessage, setFocusMessage] = useState(0);
  const actionFocusRef = useRef<{ nodes: Element[]; dialog: Element | null } | null>(null);
  const modalTriggerRef = useRef<Element | null>(null);
  const seq = useRef(0);
  const alive = useRef(true);
  const reconcileSeq = useRef(0);
  const reconcileFlight = useRef<{ token: number; scope: string } | null>(null);
  const reconcileAgain = useRef(false);
  const attemptedScopeRef = useRef('');
  const [reconcileTick, setReconcileTick] = useState(0);
  const reconcileInputRef = useRef({ snapshot, trackKey: '' });
  const attemptedRef = useRef<{ snapshot: string; opIds: Set<string> }>({ snapshot: '', opIds: new Set() });
  const busyRef = useRef<string | null>(null);
  const sendingRef = useRef<BinPendingEntry555 | null>(null);
  const localAttemptRef = useRef<string | null>(null);

  const activeTracker = tracker
    ? binTrackerForScope555(tracker.state, tracker.scope)
    : localTracker;
  const scopeNow = tracker?.scope ?? 'local';
  const scopeRef = useRef(scopeNow);
  scopeRef.current = scopeNow;
  const previousScopeRef = useRef(scopeNow);
  const tracks = activeTracker.tracks;
  const activeAttempts = pendingAttempts555(activeTracker);
  const attemptsKey = activeAttempts
    .map((item) => `${item.attemptId}:${item.action}:${item.entry.kind}:${item.entry.id}`)
    .join('|');
  const status = activeTracker.status;
  const alert = activeTracker.alert;
  const trackerRef = useRef(activeTracker);
  trackerRef.current = activeTracker;
  const fallbackTrackerRef = useRef<FallbackTracker555>({ prop: activeTracker, state: activeTracker, pending: [] });
  const fallbackTracker = fallbackTrackerRef.current;
  if (fallbackTracker.prop !== activeTracker) {
    fallbackTracker.prop = activeTracker;
    if (fallbackTracker.pending.length > 0) {
      if (activeTracker === fallbackTracker.pending[fallbackTracker.pending.length - 1]) {
        fallbackTracker.state = activeTracker;
        fallbackTracker.pending.length = 0;
      } else if (fallbackTracker.pending.includes(activeTracker)) {
        fallbackTracker.pending.splice(0, fallbackTracker.pending.indexOf(activeTracker) + 1);
      } else {
        fallbackTracker.state = activeTracker;
        fallbackTracker.pending.length = 0;
      }
    } else {
      fallbackTracker.state = activeTracker;
    }
  }
  const applyTracker = (
    updater: (previous: BinTrackerState555) => BinTrackerState555 | null,
  ): BinTrackerState555 | null => {
    if (tracker) {
      const scope = tracker.scope;
      const scoped = (previous: BinTrackerState555): BinTrackerState555 | null => (
        previous.scope === scope ? updater(previous) : null
      );
      if (tracker.transact) return tracker.transact(scoped);
      const next = scoped(fallbackTrackerRef.current.state);
      if (!next) return null;
      fallbackTrackerRef.current.state = next;
      fallbackTrackerRef.current.pending.push(next);
      tracker.update((previous) => (previous.scope === next.scope ? next : previous));
      return next;
    }
    const next = updater(fallbackTrackerRef.current.state);
    if (!next) return null;
    fallbackTrackerRef.current.state = next;
    fallbackTrackerRef.current.pending.push(next);
    setLocalTracker((previous) => (previous.scope === next.scope ? next : previous));
    return next;
  };

  const portRef = useRef(port);
  portRef.current = port;

  const isWaitingRestore = (entry: BinEntry555): boolean => {
    if (stateWaitsFor555(trackerRef.current, 'restore', entry)) return true;
    const current = sendingRef.current;
    return current?.action === 'restore' && sameRestoreTarget555(current.entry, entry);
  };
  const isWaitingReactivation = (entry: BinEntry555): boolean => {
    if (stateWaitsFor555(trackerRef.current, 'reactivate', entry)) return true;
    const current = sendingRef.current;
    return current?.action === 'reactivate' && current.entry.id === entry.id;
  };

  const claimAttempt555 = (
    action: PendingAttempt555['action'],
    snapshot: BinEntry555,
    actionScope: string,
    attemptId: string,
  ): boolean => applyTracker((previous) => {
    if (previous.scope !== actionScope) return null;
    if (stateWaitsFor555(previous, action, snapshot)) return null;
    const attempts = [...pendingAttempts555(previous), { attemptId, action, entry: snapshot }];
    const next = withPendingAttempts555(previous, attempts);
    return {
      ...next,
      status: pendingStatus555(previous.tracks, pendingFromAttempts555(attempts)),
      alert: '',
    };
  }) !== null;

  const settleAttempt555 = (
    actionScope: string,
    attemptId: string,
    updater: (
      previous: BinTrackerState555,
      reservation: PendingAttempt555,
      remaining: readonly PendingAttempt555[],
    ) => BinTrackerState555,
  ): boolean => applyTracker((previous) => {
    if (previous.scope !== actionScope) return null;
    const attempts = pendingAttempts555(previous);
    const reservation = attempts.find((item) => item.attemptId === attemptId);
    if (!reservation) return null;
    const remaining = attempts.filter((item) => item.attemptId !== attemptId);
    return updater(withPendingAttempts555(previous, remaining), reservation, remaining);
  }) !== null;

  const reload = useCallback(() => {
    const mine = ++seq.current;
    portRef.current.load().then((next) => {
      if (!alive.current || seq.current !== mine) return;
      setEntries(next);
      setLoadError(false);
    }, () => {
      if (alive.current && seq.current === mine) setLoadError(true);
    });
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => { reload(); }, [reload, snapshot]);

  useEffect(() => {
    if (!port.admin || !manual) {
      setManualProjection(null);
      setManualError('');
      setManualNotice('');
      setManualConfirm(null);
      setManualSelected(new Set());
      return;
    }
    let alive = true;
    setManualError('');
    void manual.load().then((next) => {
      if (!alive) return;
      setManualProjection(next);
    }, (cause: unknown) => {
      if (!alive) return;
      setManualError(cause instanceof Error && cause.message ? cause.message : 'No se pudo leer la limpieza del taller.');
    });
    return () => { alive = false; };
  }, [manual, port.admin, snapshot]);

  useEffect(() => {
    if (previousScopeRef.current === scopeNow) return;
    previousScopeRef.current = scopeNow;
    busyRef.current = null;
    sendingRef.current = null;
    localAttemptRef.current = null;
    setBusy(null);
    setSending(null);
    setConfirm(null);
    setManualProjection(null);
    setManualSelected(new Set());
    setManualConfirm(null);
    setManualError('');
    setManualNotice('');
  }, [scopeNow]);

  const rememberActionFocus = (node: Element | null, dialog: Element | null = null): void => {
    const active = activeElement555();
    const nodes: Element[] = [];
    for (const candidate of [node, active, dialog, modalTriggerRef.current]) {
      if (candidate && !nodes.includes(candidate)) nodes.push(candidate);
    }
    actionFocusRef.current = { nodes, dialog };
  };

  const focusAllowed = (): boolean => {
    const active = activeElement555();
    const doc = typeof document !== 'undefined' ? document : null;
    if (!active || active === doc?.body) return true;
    const context = actionFocusRef.current;
    if (!context) return false;
    if (context.dialog && containsNode555(context.dialog, active)) return true;
    return context.nodes.some((node) => containsNode555(node, active));
  };

  // m9: after recovering or reactivating, the focus goes to the notice only when she stayed on the action control/modal.
  useEffect(() => {
    if (focusMessage > 0 && focusAllowed()) messageRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMessage]);

  useEffect(() => {
    const dialog = confirmRef.current;
    if (!dialog) return;
    if (confirm && !dialog.open && typeof dialog.showModal === 'function') dialog.showModal();
    if (!confirm && dialog.open) dialog.close();
  }, [confirm]);

  // Show the pending summary again when coming back to Papelera with tracked operations from the shell.
  useEffect(() => {
    if ((tracks.length === 0 && activeAttempts.length === 0) || status || alert) return;
    const summary = pendingStatus555(tracks, pendingFromAttempts555(activeAttempts));
    if (!summary) return;
    applyTracker((previous) => {
      const previousAttempts = pendingAttempts555(previous);
      if ((previous.tracks.length === 0 && previousAttempts.length === 0) || previous.status || previous.alert) return null;
      const pending = pendingStatus555(previous.tracks, pendingFromAttempts555(previousAttempts));
      return pending ? { ...previous, status: pending } : null;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks, attemptsKey, status, alert]);

  const trackKey = tracks.map((item) => item.action === 'restore'
    ? `restore:${item.track.opId}:${item.track.kind}:${item.track.id}`
    : `reactivate:${item.track.opId}:${item.track.id}:${item.track.returnsTo}`).join('|');
  reconcileInputRef.current = { snapshot, trackKey };

  // Reconciliation is watched through the current snapshot (and the op ids in the store): the notice only says
  // «Recuperado» or «Volvió a Agenda» once the canonical record confirms it and the outbox no longer waits.
  // One flight drains every op id that arrives while it is reading; if the snapshot changes meanwhile, it reschedules.
  useEffect(() => {
    const effectScope = scopeRef.current;
    if (!trackKey) {
      reconcileSeq.current += 1;
      reconcileFlight.current = null;
      reconcileAgain.current = false;
      attemptedScopeRef.current = effectScope;
      attemptedRef.current = { snapshot: '', opIds: new Set() };
      return;
    }
    const activeFlight = reconcileFlight.current;
    if (activeFlight) {
      if (activeFlight.scope === effectScope) {
        reconcileAgain.current = true;
        return;
      }
      // A flight of another scope is cancelled without writing; this scope starts its own immediately.
      reconcileFlight.current = null;
      reconcileAgain.current = false;
    }
    if (attemptedScopeRef.current !== effectScope) {
      attemptedScopeRef.current = effectScope;
      attemptedRef.current = { snapshot, opIds: new Set() };
    }
    const tracked = trackerRef.current.tracks;
    if (tracked.length === 0) return;
    if (attemptedRef.current.snapshot !== snapshot) {
      attemptedRef.current = { snapshot, opIds: new Set() };
    }
    const attempted = attemptedRef.current.opIds;
    const initial = tracked.filter((item) => !attempted.has(item.track.opId));
    if (initial.length === 0) return;
    for (const item of initial) attempted.add(item.track.opId);
    const trackedPort = portRef.current;
    const token = ++reconcileSeq.current;
    reconcileFlight.current = { token, scope: effectScope };
    reconcileAgain.current = false;
    void (async () => {
      type Finished555 =
        | { action: 'restore'; item: Extract<BinTrack555, { action: 'restore' }>; state: RestoreState555 }
        | { action: 'reactivate'; item: Extract<BinTrack555, { action: 'reactivate' }>; state: ReactivateState555 };
      const finished: Finished555[] = [];
      const isCurrent = (): boolean => alive.current && scopeRef.current === effectScope
        && reconcileFlight.current?.token === token;
      const read = async (items: readonly BinTrack555[]): Promise<boolean> => {
        for (const item of items) {
          if (!isCurrent()) return false;
          if (item.action === 'restore') {
            if (!trackedPort.restoreState) continue;
            try {
              const state = await trackedPort.restoreState(item.track);
              if (!isCurrent()) return false;
              if (state.status !== 'pending') finished.push({ action: 'restore', item, state });
            } catch (cause) {
              if (!isCurrent()) return false;
              if (!isScopeError555(cause)) continue;
              finished.push({ action: 'restore', item, state: { status: 'rejected', reason: 'scope' } });
            }
          } else {
            if (!trackedPort.reactivateState) continue;
            try {
              const state = await trackedPort.reactivateState(item.track);
              if (!isCurrent()) return false;
              if (state.status !== 'pending') finished.push({ action: 'reactivate', item, state });
            } catch (cause) {
              if (!isCurrent()) return false;
              if (!isScopeError555(cause)) continue;
              finished.push({ action: 'reactivate', item, state: { status: 'rejected', reason: 'scope' } });
            }
          }
        }
        return true;
      };
      try {
        let batch = initial;
        while (true) {
          if (!await read(batch)) return;
          if (!isCurrent()) return;
          const input = reconcileInputRef.current;
          if (!input.trackKey) return;
          if (input.snapshot !== attemptedRef.current.snapshot) {
            reconcileAgain.current = true;
            break;
          }
          const next = trackerRef.current.tracks.filter((item) => !attempted.has(item.track.opId));
          reconcileAgain.current = false;
          if (next.length === 0) break;
          for (const item of next) attempted.add(item.track.opId);
          batch = next;
        }
        if (finished.length === 0 || !isCurrent()) return;
        const successes: string[] = [];
        const failures: string[] = [];
        const done = new Set<string>();
        for (const entry of finished) {
          done.add(entry.item.track.opId);
          if (entry.action === 'restore') {
            const label = restoreItemLabel555(entry.item);
            if (entry.state.status === 'restored') successes.push(restoredNotice555(label));
            else if (entry.state.status === 'duplicate') failures.push(duplicateText555(entry.state.name ?? label));
            else if (entry.state.status === 'rejected') {
              const late = isLateUndoReason555(entry.state.reason)
                || (entry.state.reason === 'forbidden' && entry.item.undoAt !== undefined && Date.now() - entry.item.undoAt >= UNDO_WINDOW_555_MS);
              failures.push(late
                ? prefixedText555(label, BIN_UNDO_LATE555)
                : refusalText555(entry.state.reason, label));
            }
          } else if (entry.state.status === 'reactivated') {
            successes.push(reactivatedText555(entry.item.folio, entry.item.name));
          } else if (entry.state.status === 'rejected') {
            failures.push(reactivationRefusalText555(entry.state.reason, orderName555(entry.item.folio, entry.item.name)));
          }
        }
        for (const opId of done) attempted.delete(opId);
        applyTracker((previous) => {
          const remaining = previous.tracks.filter((item) => !done.has(item.track.opId));
          const joinedFailures = failures.join(' ');
          const joinedSuccesses = successes.join(' ');
          const nextAlert = joinedFailures ? joinNotice555(previous.alert, joinedFailures) : previous.alert;
          const nextStatus = joinedFailures
            ? ''
            : joinedSuccesses
              ? (previous.alert
                  ? previous.status
                  : joinNotice555(
                      pendingStatus555(remaining, pendingFromAttempts555(pendingAttempts555(previous))),
                      joinedSuccesses,
                    ))
              : previous.status;
          return { ...previous, tracks: remaining, status: nextStatus, alert: nextAlert };
        });
        setFocusMessage((n) => n + 1);
        reload();
      } finally {
        if (reconcileFlight.current?.token === token) {
          reconcileFlight.current = null;
          const input = reconcileInputRef.current;
          const needsReconcile = reconcileAgain.current
            || (input.trackKey !== '' && input.snapshot !== attemptedRef.current.snapshot);
          reconcileAgain.current = false;
          if (needsReconcile && alive.current) setReconcileTick((n) => n + 1);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, trackKey, reconcileTick]);

  const restore = async (entry: BinEntry555) => {
    if (busyRef.current !== null || (entry.kind === 'order' && entry.binnedByMark !== true) || isWaitingRestore(entry)) return;
    const kind = entry.kind;
    const snapshot: BinEntry555 = { ...entry };
    const actionScope = scopeRef.current;
    const usingShellTracker = tracker !== undefined;
    const attemptId = nextAttemptId555();
    if (!claimAttempt555('restore', snapshot, actionScope, attemptId)) return;
    const pending: BinPendingEntry555 = { action: 'restore', entry: snapshot };
    busyRef.current = entry.id;
    sendingRef.current = pending;
    localAttemptRef.current = attemptId;
    setBusy(entry.id);
    setSending(pending);
    setConfirm(null);
    let focus = true;
    try {
      const result = await portRef.current.restore(entry);
      // Volver may unmount this screen while port.restore is still resolving its opId. The shell tracker, tied to the
      // same workshop/session scope, is the source that must keep the follow-up in that case.
      if (alive.current) {
        if (scopeRef.current !== actionScope) return;
      } else if (!usingShellTracker) {
        return;
      }
      const presentation = isPresentationBinEntry555(snapshot);
      const sidecar = snapshot.binnedByMark === true && (snapshot.kind === 'order' || snapshot.kind === 'quote')
        ? snapshot.kind : undefined;
      const label = presentationBinName555(snapshot);
      if (result.status === 'duplicate') {
        const applied = settleAttempt555(actionScope, attemptId, (previous) => ({
          ...previous, status: '', alert: duplicateText555(result.name),
        }));
        if (!applied) {
          focus = false;
          return;
        }
      } else if (result.status === 'pending') {
        const track: RestoreTrack555 = presentation
          ? {
              opId: result.opId,
              kind: 'material',
              id: snapshot.materialId as string,
              materialId: snapshot.materialId,
              presentationId: snapshot.presentationId,
              ...(snapshot.fingerprint !== undefined ? { fingerprint: snapshot.fingerprint } : {}),
            }
          : {
              opId: result.opId, kind, id: snapshot.id,
              ...(sidecar ? { sidecar } : {}),
            };
        const item: BinTrack555 = { action: 'restore', track, name: label, entry: snapshot };
        const applied = settleAttempt555(actionScope, attemptId, (previous, _reservation, remaining) => {
          const already = previous.tracks.some((existing) => existing.action === 'restore' && (
            existing.track.opId === track.opId || sameRestoreTarget555(existing.track, track)
          ));
          const nextTracks = already ? previous.tracks : [...previous.tracks, item];
          return {
            ...previous,
            tracks: nextTracks,
            status: pendingStatus555(nextTracks, pendingFromAttempts555(remaining)),
            alert: '',
          };
        });
        focus = false;
        if (!applied) return;
      } else {
        const applied = settleAttempt555(actionScope, attemptId, (previous) => ({
          ...previous, status: restoredNotice555(label), alert: '',
        }));
        if (!applied) {
          focus = false;
          return;
        }
      }
    } catch (cause) {
      if (alive.current) {
        if (scopeRef.current !== actionScope) return;
      } else if (!usingShellTracker) {
        return;
      }
      settleAttempt555(actionScope, attemptId, (previous) => ({
        ...previous,
        status: '',
        alert: cause instanceof Error && cause.message
          ? cause.message
          : (isPresentationBinEntry555(snapshot) ? 'No se pudo restaurar la presentación.' : 'No se pudo recuperar.'),
      }));
    } finally {
      if (alive.current && scopeRef.current === actionScope && localAttemptRef.current === attemptId) {
        busyRef.current = null;
        sendingRef.current = null;
        localAttemptRef.current = null;
        setBusy(null);
        setSending(null);
        if (focus) setFocusMessage((n) => n + 1);
        reload();
      }
    }
  };

  const reactivate = async (entry: BinEntry555) => {
    if (busyRef.current !== null || isWaitingReactivation(entry)) return;
    const snapshot: BinEntry555 = { ...entry };
    const actionScope = scopeRef.current;
    const usingShellTracker = tracker !== undefined;
    const stillOwned = (): boolean => (alive.current ? scopeRef.current === actionScope : usingShellTracker);
    const attemptId = nextAttemptId555();
    if (!claimAttempt555('reactivate', snapshot, actionScope, attemptId)) return;
    const pending: BinPendingEntry555 = { action: 'reactivate', entry: snapshot };
    busyRef.current = entry.id;
    sendingRef.current = pending;
    localAttemptRef.current = attemptId;
    setBusy(entry.id);
    setSending(pending);
    let focus = true;
    let keepConfirm = false;
    const reopenChanged = (fresh: BinEntry555): boolean => {
      const applied = settleAttempt555(actionScope, attemptId, (previous) => ({
        ...previous, status: '', alert: changedText555(fresh),
      }));
      if (!applied) return false;
      keepConfirm = true;
      if (alive.current && scopeRef.current === actionScope) setConfirm(fresh);
      return true;
    };
    const staleEntry = (cause: unknown): BinEntry555 | null => {
      if (cause && typeof cause === 'object' && 'entry' in cause) {
        const candidate = (cause as { entry?: unknown }).entry;
        if (candidate && typeof candidate === 'object' && (candidate as { kind?: unknown }).kind === 'order') {
          return candidate as BinEntry555;
        }
      }
      return null;
    };
    const loadFresh = async (): Promise<BinEntry555 | null> => {
      try {
        const loaded = await portRef.current.load();
        return loaded.find((candidate) => candidate.kind === 'order' && candidate.id === snapshot.id) ?? null;
      } catch {
        return null;
      }
    };
    try {
      const result: ReactivateResult555 = await portRef.current.reactivate(snapshot);
      // Volver may unmount this screen while port.reactivate is still resolving its opId. The shell tracker, tied to the
      // same workshop/session scope, is the source that must keep the follow-up in that case.
      if (!stillOwned()) return;
      if (result.status === 'pending') {
        const track: ReactivateTrack555 = {
          opId: result.opId, kind: 'order', id: snapshot.id, returnsTo: result.returnsTo ?? snapshot.returnsTo ?? 'pendiente_anticipo',
        };
        const item: BinTrack555 = { action: 'reactivate', track, name: snapshot.name, folio: snapshot.folio, entry: snapshot };
        const applied = settleAttempt555(actionScope, attemptId, (previous, _reservation, remaining) => {
          const already = previous.tracks.some((existing) => existing.action === 'reactivate' && (
            existing.track.opId === track.opId || existing.track.id === snapshot.id
          ));
          const nextTracks = already ? previous.tracks : [...previous.tracks, item];
          return {
            ...previous,
            tracks: nextTracks,
            status: pendingStatus555(nextTracks, pendingFromAttempts555(remaining)),
            alert: '',
          };
        });
        focus = false;
        if (!applied) return;
      } else if (result.status === 'reactivated') {
        const applied = settleAttempt555(actionScope, attemptId, (previous) => ({
          ...previous, status: reactivatedText555(snapshot.folio, snapshot.name), alert: '',
        }));
        if (!applied) {
          focus = false;
          return;
        }
      } else if (result.status === 'changed') {
        const fresh = result.entry ?? await loadFresh();
        if (!stillOwned()) return;
        if (fresh) {
          if (!reopenChanged(fresh)) {
            focus = false;
            return;
          }
        } else throw new Error('No se pudo reactivar el pedido.');
      } else {
        throw new Error('No se pudo reactivar el pedido.');
      }
    } catch (cause) {
      if (!stillOwned()) return;
      const changed = staleEntry(cause)
        ?? (cause instanceof Error && (cause.name === 'ReactivationChanged555' || cause.message === REACTIVATION_CHANGED_555)
          ? await loadFresh()
          : null);
      if (!stillOwned()) return;
      if (changed) {
        if (!reopenChanged(changed)) focus = false;
      } else {
        const applied = settleAttempt555(actionScope, attemptId, (previous) => ({
          ...previous,
          status: '',
          alert: cause instanceof Error && cause.message ? cause.message : 'No se pudo reactivar el pedido.',
        }));
        if (!applied) focus = false;
      }
    } finally {
      if (alive.current && scopeRef.current === actionScope && localAttemptRef.current === attemptId) {
        busyRef.current = null;
        sendingRef.current = null;
        localAttemptRef.current = null;
        if (!keepConfirm) setConfirm(null);
        setBusy(null);
        setSending(null);
        if (focus) setFocusMessage((n) => n + 1);
        reload();
      }
    }
  };

  const pendingSending = [
    ...(sending ? [sending] : []),
    ...pendingFromAttempts555(activeAttempts),
  ];
  const shownEntries = entries === null ? null : withPendingEntries555(entries, tracks, pendingSending);
  const manualPending = manualProjection && port.admin ? retentionPendingActions118(manualProjection) : [];
  const manualHiddenKeys = manualProjection && port.admin ? retentionPendingKeys118(manualProjection) : new Set<string>();
  const visibleEntries = shownEntries === null
    ? null
    : shownEntries.filter((entry) => !manualHiddenKeys.has(retentionItemKey118(entry.kind, entry.id)));
  const view = visibleEntries === null ? null : viewBin555(visibleEntries, filter, query);

  const waiting = (entry: BinEntry555): boolean =>
    (sending?.action === 'restore' && sameRestoreTarget555(sending.entry, entry))
    || stateWaitsFor555(activeTracker, 'restore', entry);
  const waitingReactivation = (entry: BinEntry555): boolean =>
    (sending?.action === 'reactivate' && sending.entry.id === entry.id)
    || stateWaitsFor555(activeTracker, 'reactivate', entry);

  const action = (entry: BinEntry555) => {
    if (entry.kind === 'order' && entry.retired) return <span>{RETIRED555}</span>;
    if (isMergedMaterialBinEntry555(entry)) return null;
    const presentation = isPresentationBinEntry555(entry);
    if (!port.admin) {
      return presentation
        ? <span data-testid="bin-presentation-permission">Pide a una administradora que la restaure.</span>
        : null;
    }
    if (entry.kind === 'order' && entry.binnedByMark === true) {
      const isWaiting = waiting(entry);
      const label = orderName555(entry.folio, entry.name);
      return (
        <button type="button" className="btn light" data-testid="bin-restore" disabled={busy !== null || isWaiting}
          aria-busy={busy === entry.id || isWaiting} aria-label={isWaiting ? `Recuperando ${label}` : `Recuperar ${label}`}
          onClick={(event) => {
            if (busy !== null || isWaiting) return;
            modalTriggerRef.current = null;
            rememberActionFocus(event?.currentTarget ?? activeElement555(), null);
            void restore(entry);
          }}>
          {isWaiting ? 'Recuperando…' : 'Recuperar'}
        </button>
      );
    }
    if (entry.kind === 'order') {
      if (entry.returnsTo === null) return null;
      const isWaiting = waitingReactivation(entry);
      return (
        <button type="button" className="btn light" data-testid="bin-reactivate" disabled={busy !== null || isWaiting}
          aria-busy={busy === entry.id || isWaiting}
          aria-label={isWaiting ? `Reactivando pedido ${entry.folio ?? entry.name}` : `Reactivar pedido ${entry.folio ?? entry.name}`}
          onClick={(event) => {
            if (busy !== null || isWaiting) return;
            modalTriggerRef.current = event?.currentTarget ?? activeElement555();
            rememberActionFocus(modalTriggerRef.current, null);
            applyTracker((previous) => ({
              ...previous,
              status: pendingStatus555(previous.tracks, pendingFromAttempts555(pendingAttempts555(previous))),
              alert: '',
            }));
            setConfirm(entry);
          }}>
          {isWaiting ? 'Reactivando…' : 'Reactivar'}
        </button>
      );
    }
    const isWaiting = waiting(entry);
    const label = presentationBinName555(entry);
    const idle = presentation ? 'Restaurar' : 'Recuperar';
    const working = presentation ? 'Restaurando' : 'Recuperando';
    return (
      <button type="button" className="btn light" data-testid="bin-restore" disabled={busy !== null || isWaiting}
        data-presentation={presentation ? 'true' : undefined}
        aria-busy={busy === entry.id || isWaiting} aria-label={isWaiting ? `${working} ${label}` : `${idle} ${label}`}
        onClick={(event) => {
          if (busy !== null || isWaiting) return;
          modalTriggerRef.current = null;
          rememberActionFocus(event?.currentTarget ?? activeElement555(), null);
          void restore(entry);
        }}>
        {isWaiting ? `${working}…` : idle}
      </button>
    );
  };

  const manualSelectable = (entry: BinEntry555): boolean => Boolean(
    manual && port.admin && !isPresentationBinEntry555(entry)
    && retentionSelectionRef118({ kind: entry.kind, id: entry.id, revision: entry.revision }) !== null,
  );

  const toggleManual = (entry: BinEntry555): void => {
    const key = retentionItemKey118(entry.kind, entry.id);
    setManualSelected((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectedRefs = (): RetentionItemRef118[] => {
    const refs: RetentionItemRef118[] = [];
    for (const entry of visibleEntries ?? []) {
      const key = retentionItemKey118(entry.kind, entry.id);
      if (!manualSelected.has(key)) continue;
      const ref = retentionSelectionRef118({ kind: entry.kind, id: entry.id, revision: entry.revision });
      if (ref) refs.push(ref);
    }
    return refs;
  };

  const submitManual = async (choice: NonNullable<typeof manualConfirm>): Promise<void> => {
    if (!manual || manualBusy) return;
    setManualBusy(true);
    setManualError('');
    setManualNotice('');
    try {
      const result = choice.kind === 'delete'
        ? await manual.act({ opId: choice.opId, actionKind: 'delete', items: choice.items })
        : await manual.act({ opId: choice.opId, actionKind: 'empty', confirmText: vaciarText });
      if (!alive.current) return;
      setManualProjection(result);
      setManualSelected(new Set());
      setManualConfirm(null);
      setVaciarText('');
      setManualNotice(choice.kind === 'empty'
        ? 'Papelera vaciada como operación reversible.'
        : 'Borrado definitivo pendiente; puedes deshacerlo antes de que termine la ventana.');
    } catch (cause) {
      if (!alive.current) return;
      setManualError(cause instanceof Error && cause.message ? cause.message : 'No se pudo iniciar la acción manual.');
    } finally {
      if (alive.current) setManualBusy(false);
    }
  };

  const undoManual = async (action: (typeof manualPending)[number]): Promise<void> => {
    if (!manual || manualBusy) return;
    setManualBusy(true);
    setManualError('');
    setManualNotice('');
    try {
      const result = await manual.undo(action.actionId, action.revision);
      if (!alive.current) return;
      setManualProjection(result);
      setManualNotice('Elementos devueltos a la Papelera.');
      reload();
    } catch (cause) {
      if (!alive.current) return;
      setManualError(cause instanceof Error && cause.message ? cause.message : 'No se pudo deshacer la acción.');
    } finally {
      if (alive.current) setManualBusy(false);
    }
  };

  return (
    <div className="answer117 people117" data-testid="bin-screen" data-workshop-screen="Bin555">
      <style>{style555}</style>
      <div className="wrap">
        <div className="head">
          <button type="button" className="link" data-testid="bin-back" onClick={back}>Volver</button>
          <h1>Papelera</h1>
        </div>
        <div className="panel stack">
          {!port.admin ? <p className="msg warn" data-testid="bin-ask-admin">{BIN_ASK_ADMIN555}</p> : null}
          {port.admin && manual ? (
            <div className="binManual118">
              {manualPending.map((pending) => (
                <div key={pending.actionId} className="binManualPending118" data-testid="bin-manual-pending" role="status">
                  <span>{pending.items.length} elemento(s) ocultos por una acción manual pendiente.</span>
                  <button type="button" className="btn light" data-testid="bin-manual-undo" disabled={manualBusy} onClick={() => { void undoManual(pending); }}>Deshacer</button>
                </div>
              ))}
              <div className="binManualActions118">
                <button type="button" className="btn light" data-testid="bin-manual-delete-selected" disabled={manualBusy || manualSelected.size === 0}
                  onClick={() => {
                    const items = selectedRefs();
                    if (items.length === 0) return;
                    setManualError('');
                    setManualNotice('');
                    setManualConfirm({ kind: 'delete', items, opId: nextRetentionOpId118() });
                  }}>
                  Borrar definitivo{manualSelected.size > 0 ? ` (${manualSelected.size})` : ''}
                </button>
                <button type="button" className="btn light" data-testid="bin-manual-empty" disabled={manualBusy}
                  onClick={() => {
                    setManualError('');
                    setManualNotice('');
                    setVaciarText('');
                    setManualConfirm({ kind: 'empty', opId: nextRetentionOpId118() });
                  }}>
                  Vaciar…
                </button>
              </div>
              {manualError ? <p className="msg warn" role="alert" data-testid="bin-manual-error">{manualError}</p> : null}
              {manualNotice ? <p className="msg" role="status" data-testid="bin-manual-notice">{manualNotice}</p> : null}
              {manualConfirm ? (
                <div className="prefs548-confirm" role="group" aria-label="Confirmar acción manual">
                  {manualConfirm.kind === 'delete' ? (
                    <>
                      <small>¿Borrar definitivo {manualConfirm.items.length} elemento(s)? Se ocultarán de la Papelera y podrás deshacer durante unos minutos antes de la baja irreversible.</small>
                      <div className="prefs548-confirmActions">
                        <button type="button" className="btn" data-testid="bin-manual-confirm-yes" disabled={manualBusy} aria-busy={manualBusy}
                          onClick={() => { void submitManual(manualConfirm); }}>Borrar definitivo</button>
                        <button type="button" className="btn light" data-testid="bin-manual-cancel" disabled={manualBusy}
                          onClick={() => setManualConfirm(null)}>Cancelar</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <small>Se ocultarán los elementos seguros de la Papelera. Para confirmar escribe VACIAR.</small>
                      <input type="text" className="clientSearch" data-testid="bin-manual-vaciar-input" aria-label="Escribe VACIAR para confirmar"
                        value={vaciarText} onChange={(event) => setVaciarText(event.currentTarget.value)} />
                      <div className="prefs548-confirmActions">
                        <button type="button" className="btn" data-testid="bin-manual-confirm-yes" disabled={manualBusy || vaciarText !== 'VACIAR'}
                          aria-busy={manualBusy} onClick={() => { void submitManual(manualConfirm); }}>Vaciar la Papelera</button>
                        <button type="button" className="btn light" data-testid="bin-manual-cancel" disabled={manualBusy}
                          onClick={() => { setManualConfirm(null); setVaciarText(''); }}>Cancelar</button>
                      </div>
                    </>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="binFilters" role="group" aria-label="Filtrar la papelera">
            {BIN_FILTERS555.map((item) => (
              <button key={item.id} type="button" className="chip" data-testid={`bin-filter-${item.id}`} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <input type="search" className="clientSearch" data-testid="bin-search" aria-label="Nombre o folio" placeholder="Nombre o folio"
            value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
          <div className="binAria" role="status" aria-live="polite" ref={alert ? undefined : messageRef} tabIndex={-1}>{status && !alert ? <p className="msg" data-testid="bin-status">{status}</p> : null}</div>
          <div className="binAria" role="alert" ref={alert ? messageRef : undefined} tabIndex={-1}>
            {alert ? <p className="msg warn" data-testid="bin-alert">{alert}</p> : loadError ? <p className="msg warn">No se pudo leer la papelera.</p> : null}
          </div>
          {view === null && !loadError ? <p>Cargando papelera…</p> : null}
          {view !== null && view.empty !== null ? <p className="empty" data-testid="bin-empty">{binEmptyText555(view.empty, filter)}</p> : null}
          {view !== null && view.rows.length > 0 ? (
            <div className="binBasket k16-cesto" data-testid="bin-list">
              {view.rows.map((entry, index) => (
                <div key={`${entry.kind}-${entry.id}`} className={`binRow k16-papel k16-${entry.kind === 'order' ? 'rosa' : entry.kind === 'quote' ? 'kraft' : entry.kind === 'client' ? 'blanco' : entry.kind === 'model' ? 'verde' : 'crema'} ${index % 2 ? 'k16-giro-b' : 'k16-giro-a'}`}
                  data-testid="bin-row" data-kind={entry.kind}
                  data-presentation={isPresentationBinEntry555(entry) ? 'true' : undefined}>
                  <div className="binCopy">
                    <span className="binKind">{BIN_LABELS555[entry.kind]}</span>
                    <strong>{presentationBinName555(entry)}</strong>
                    <span>{detail555(entry)}</span>
                    {isMergedMaterialBinEntry555(entry) ? (
                      <span data-testid="bin-merged-notice">{MERGED_MATERIAL_NOTICE555}</span>
                    ) : null}
                  </div>
                  <div className="binActions118">
                    {manualSelectable(entry) ? (
                      <label className="binSelect118">
                        <input
                          type="checkbox"
                          data-testid={`bin-manual-select-${entry.kind}-${entry.id}`}
                          aria-label={`Seleccionar ${presentationBinName555(entry)}`}
                          checked={manualSelected.has(retentionItemKey118(entry.kind, entry.id))}
                          onChange={() => toggleManual(entry)}
                        />
                      </label>
                    ) : null}
                    {action(entry)}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <dialog ref={confirmRef} className="clientDialog" aria-labelledby="bin-reactivate-title" data-testid="bin-reactivate-sheet"
          onCancel={(event) => { event.preventDefault(); if (!busy) setConfirm(null); }}>
          {confirm ? (
            <div className="clientForm stack">
              <h2 id="bin-reactivate-title">Reactivar pedido {confirm.folio ?? ''}</h2>
              <p>
                Vuelve a Agenda {confirm.deliveryDate ? `el ${day555(confirm.deliveryDate)}` : 'en su fecha'} como «{confirm.returnsTo ? ORDER_LABELS[confirm.returnsTo] : ''}», con su turno, aunque la fecha ya haya pasado.
              </p>
              {outcomeText555(confirm) ? <p className="msg warn" data-testid="bin-outcome">{outcomeText555(confirm)}</p> : null}
              <div className="dialogActions">
                <button type="button" className="btn light" data-testid="bin-reactivate-cancel" disabled={busy !== null} onClick={() => setConfirm(null)}>Conservar cancelado</button>
                <button type="button" className="btn" data-testid="bin-reactivate-confirm" disabled={busy !== null} aria-busy={busy === confirm.id}
                  onClick={(event) => {
                    rememberActionFocus(event?.currentTarget ?? activeElement555(), confirmRef.current);
                    void reactivate(confirm);
                  }}>
                  Reactivar
                </button>
              </div>
            </div>
          ) : null}
        </dialog>
      </div>
    </div>
  );
}
