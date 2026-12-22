import { useEffect, useRef, useState } from "react";
import type { AgendaItem117, OrderAction117, OrdersProps117 } from "../order/orderTypes117";
import { readAgenda117 } from "../order/agenda117";
import { readPaymentBookRows118 } from "../order/tombstones118";
import { applyOrder117, preservedRedemptionNotice } from "../order/actions117";
import { money117 } from "../quote/publicCard117";
import { NO_PEDIDOS_PERMISSION117 } from "../shell/writeLive117";
import {
  deferredPaymentScope117,
  readDeferredPaymentIntents117,
  removeDeferredPaymentIntent117,
  saveDeferredPaymentIntent117,
  type DeferredPaymentIntent117,
  type DeferredPaymentKind117,
} from "../order/deferredPayment117";
import type { PaymentReviewReason117 } from "../order/paymentReview117";

export type PendingPayment117 = DeferredPaymentIntent117 & {
  buyer: string;
  /** Read from the order's payment, never from localStorage; null when that payment is not on screen. */
  amountCents: number | null;
  effectiveDate: string;
  /** The loaded order the notice belongs to, so «Anular ahora» works even when it is not in the visible rows. */
  item: AgendaItem117 | null;
};

type Snap117 = { rows: AgendaItem117[]; reviewRows: AgendaItem117[]; selected: AgendaItem117 | null; scope: string; ready: boolean };
export type OrderRunResult117 = { ok: boolean; row?: AgendaItem117 };
type Hook117 = {
  rows: AgendaItem117[];
  /** Rows for Pagos por revisar: live agenda rows plus sanitized tombstones, deduped by order id. */
  reviewRows: AgendaItem117[];
  selected: AgendaItem117 | null;
  open: (id: string) => void;
  back: () => void;
  refresh: () => void;
  busy: boolean;
  error: string;
  notice: string;
  conflictId: string;
  lastError: () => string;
  dismissNotice: (opId?: string) => Promise<boolean>;
  run: (action: OrderAction117) => Promise<boolean>;
  runOn: (orderId: string, action: OrderAction117) => Promise<boolean>;
  /** #657: resultado confirmado de la escritura, para guardar el recibo exacto de Deshacer. */
  runOnResult: (orderId: string, action: OrderAction117) => Promise<OrderRunResult117>;
  /** A deferred void or date correction (#550): runs even after this hook unmounted. */
  writeDeferred: (orderId: string, action: OrderAction117, leaving: boolean) => Promise<boolean>;
  /** Saved deferred writes for this account and workshop, with the buyer read from the order. */
  pending: PendingPayment117[];
  /** Applies a saved deferred write with the current guard (after its confirmation and 8 s, or when leaving). */
  applyPending: (intent: DeferredPaymentIntent117, leaving?: boolean) => Promise<boolean>;
  /** Drops a saved deferred write without writing anything. */
  discardPending: (intent: DeferredPaymentIntent117) => void;
};
const EMPTY117: AgendaItem117[] = [];

/** «No se anuló el pago de $400.00: …» — what was not saved and why, in her words. */
const deferredFailure117 = (action: OrderAction117, item: AgendaItem117 | null, reason: string): string => {
  const payment = item && "paymentId" in action ? item.payments.find((entry) => entry.id === action.paymentId) ?? null : null;
  const what = payment ? ` de ${money117(payment.amountCents)}` : "";
  const head = action.kind === "correctDate" ? `No se corrigió la fecha del pago${what}` : `No se anuló el pago${what}`;
  return `${head}. ${reason}`;
};

/** Account and workshop a deferred failure belongs to: another account never reads it. */
const scope117 = (p: OrdersProps117): string => {
  const ctx = p.ctx as { data?: { workshop?: string } } | undefined;
  return deferredPaymentScope117(p.port.deps.author, ctx?.data?.workshop);
};

const deferredKind117 = (action: OrderAction117): DeferredPaymentKind117 | null =>
  action.kind === "reverse" ? "void" : action.kind === "correctDate" ? "correct" : null;

type QueuedEditDelivery117 = { status: "pending"; opId: string; orderId: string };

function isQueuedEditDelivery117(result: Awaited<ReturnType<typeof applyOrder117>>): result is QueuedEditDelivery117 {
  return typeof result === "object" && result !== null
    && (result as { status?: unknown }).status === "pending"
    && typeof (result as { opId?: unknown }).opId === "string"
    && (result as { opId: string }).opId.length > 0;
}

/** Permission for writes to orders and payments; reads only require it in the review inbox. */
const canWrite117 = (p: OrdersProps117): boolean =>
  p.canWrite ? p.canWrite("pedidos") : true;

/** Session allows reading; normal agenda/detail stay readable without pedidos, only the inbox requires that permission. */
const hasReadPermission117 = (p: OrdersProps117): boolean =>
  p.reviewInbox !== true || canWrite117(p);

const canRead117 = (p: OrdersProps117): boolean =>
  p.current() && hasReadPermission117(p);

const notice117 = (action: OrderAction117 | null, orderId: string, selected: AgendaItem117 | null, rows: AgendaItem117[]): string => {
  if (!action || (action.kind !== "pay" && action.kind !== "reverse")) return "";
  const item = selected && selected.order.id === orderId ? selected : rows.find((r) => r.order.id === orderId) ?? null;
  if (!item || item.blocked) return "";
  const tail = item.order.state === "cancelado" ? "" : ` · ${item.balance < 0 ? "Pagado de más" : `Saldo ${money117(item.balance)}`}`;
  return action.kind === "reverse" ? `Pago anulado${tail}` : `Pago de ${money117(action.cents)} anotado${tail}`;
};
export function useOrders117(props: OrdersProps117): Hook117 {
  const liveRef = useRef(props);
  liveRef.current = props;
  const aliveRef = useRef(true);
  const reqRef = useRef(0);
  const busyRef = useRef(0);
  const writeRef = useRef(0);
  const softRef = useRef(0);
  const preservedCurrentRef = useRef(false);
  const receiversKey = JSON.stringify(props.receivers ?? []);
  const scopeKey = `${props.initialId ?? ""}\u0002${props.recorder ?? ""}\u0002${receiversKey}`;
  const scopeRef = useRef(scopeKey);
  scopeRef.current = scopeKey;
  const selectedIdRef = useRef<string | null>(props.initialId ?? null);
  const pendingActionRef = useRef<OrderAction117 | null>(null);
  const pendingNoticeRef = useRef("");
  const syncRef = useRef(false);
  const snapRef = useRef<Snap117>({ rows: EMPTY117, reviewRows: EMPTY117, selected: null, scope: scopeKey, ready: false });
  const [snap, setSnap] = useState<Snap117>(snapRef.current);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conflictId, setConflictId] = useState("");
  const conflictRef = useRef("");
  const failureRef = useRef("");
  const deferredScope = scope117(props);
  const [pendingStored, setPendingStored] = useState<{ scope: string; intents: DeferredPaymentIntent117[] }>(() => ({
    scope: deferredScope,
    intents: readDeferredPaymentIntents117(deferredScope),
  }));
  const refreshPending = (scope = deferredScope): void => {
    const intents = readDeferredPaymentIntents117(scope);
    if (aliveRef.current) setPendingStored({ scope, intents });
  };
  // The last rows read, kept while a reload empties the screen: a deferred write still finds the order it was shown.
  const knownRef = useRef<Map<string, AgendaItem117>>(new Map());
  const isCurrent = props.current();
  const permitted = isCurrent && (props.reviewInbox !== true || canWrite117(props));
  const snapshotSeenRef = useRef(props.snapshot);

  const put = (next: Snap117): void => {
    snapRef.current = next;
    if (next.ready) {
      const known = new Map(next.rows.map((row) => [row.order.id, row] as const));
      if (next.selected) known.set(next.selected.order.id, next.selected);
      knownRef.current = known;
    }
    if (aliveRef.current) setSnap(next);
  };
  const showNotice = (text: string, conflict = ""): void => {
    conflictRef.current = conflict;
    if (!aliveRef.current) return;
    setNotice(text);
    setConflictId(conflict);
  };
  // Permission/session loss clears what is on screen at once and invalidates any in-flight read or write.
  const clear117 = (scope: string): void => {
    ++reqRef.current;
    busyRef.current = 0;
    softRef.current = 0;
    preservedCurrentRef.current = false;
    pendingActionRef.current = null;
    knownRef.current = new Map();
    if (!aliveRef.current) return;
    showNotice("");
    setError("");
    setBusy(false);
    put({ rows: EMPTY117, reviewRows: EMPTY117, selected: null, scope, ready: false });
  };

  const load = async (token: number, scope: string, keepId: string | null, keepOnError = false): Promise<void> => {
    try {
      const p = liveRef.current;
      if (!canRead117(p)) {
        if (aliveRef.current && token === reqRef.current && busyRef.current === token && scopeRef.current === scope) {
          clear117(scope);
        }
        return;
      }
      const rows = await readAgenda117(p);
      const reviewRows = await readPaymentBookRows118(p, rows);
      let selected = keepId ? rows.find((r) => r.order.id === keepId) ?? null : null;
      // #648: Mis pedidos may open an archived order that is intentionally hidden from the Agenda list; keep the
      // visible list intact and open only its detail.
      if (keepId && !selected) {
        const hidden = await readAgenda117(p, { includeHidden: true });
        selected = hidden.find((r) => r.order.id === keepId) ?? null;
      }
      if (!aliveRef.current || token !== reqRef.current || busyRef.current !== token || scopeRef.current !== scope) return;
      if (!canRead117(liveRef.current)) {
        clear117(scope);
        return;
      }
      selectedIdRef.current = selected?.order.id ?? null;
      put({ rows, reviewRows, selected, scope, ready: true });
      setError("");
      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      const extra = pending !== null ? pendingNoticeRef.current : "";
      if (pending !== null) pendingNoticeRef.current = "";
      const reviewNotice = selected?.notice ?? "";
      if (reviewNotice !== "") {
        showNotice(reviewNotice, selected?.conflictOpId ? selected.conflictOpId : "");
      } else if (pending !== null) {
        showNotice(notice117(pending, keepId ?? selected?.order.id ?? "", selected, rows) || extra);
      } else {
        showNotice("");
      }
      if (busyRef.current === token) {
        busyRef.current = 0;
        if (softRef.current === token) softRef.current = 0;
        setBusy(false);
      }
    } catch {
      if (aliveRef.current && token === reqRef.current && busyRef.current === token && scopeRef.current === scope) {
        if (!canRead117(liveRef.current)) {
          clear117(scope);
          return;
        }
        if (keepOnError && snapRef.current.ready && snapRef.current.scope === scope) {
          busyRef.current = 0;
          if (softRef.current === token) softRef.current = 0;
          setBusy(false);
          return;
        }
        showNotice("");
        put({ rows: EMPTY117, reviewRows: EMPTY117, selected: null, scope, ready: false });
        setError("No se pudo cargar la agenda. Intenta de nuevo.");
        busyRef.current = 0;
        if (softRef.current === token) softRef.current = 0;
        setBusy(false);
      }
    }
  };

  const startLoad = (keepId: string | null, clearNotice: boolean, keepRows = false): void => {
    const scope = scopeRef.current;
    const token = ++reqRef.current;
    busyRef.current = token;
    selectedIdRef.current = keepId;
    const cur = snapRef.current;
    // Same-scope snapshot refresh: keep the last rows and open sheet mounted while the agenda rereads.
    const soft = keepRows && cur.ready && cur.scope === scope;
    softRef.current = soft ? token : 0;
    if (aliveRef.current) {
      if (soft) {
        setError("");
      } else {
        setBusy(true);
        setError("");
        if (clearNotice) showNotice("");
        put({ rows: EMPTY117, reviewRows: EMPTY117, selected: null, scope, ready: false });
      }
    }
    void load(token, scope, keepId, soft);
  };

  // A soft refresh can be superseded by open/back without leaving its old response able to paint.
  const cancelSoft = (): void => {
    ++reqRef.current;
    busyRef.current = 0;
    softRef.current = 0;
    if (aliveRef.current) setBusy(false);
  };

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      reqRef.current++;
    };
  }, []);

  // What a deferred payment write could not save while this screen was closed, or failed while it is open.
  useEffect(() => {
    setPendingStored({ scope: deferredScope, intents: readDeferredPaymentIntents117(deferredScope) });
  }, [deferredScope]);

  useEffect(() => {
    const p = liveRef.current;
    if (!canRead117(p)) {
      if (!hasReadPermission117(p) || snapRef.current.scope !== scopeKey) {
        preservedCurrentRef.current = false;
        syncRef.current = false;
        clear117(scopeKey);
      }
      return;
    }
    if (preservedCurrentRef.current) {
      preservedCurrentRef.current = false;
      if (snapRef.current.ready && snapRef.current.scope === scopeKey && writeRef.current === 0) {
        if (aliveRef.current) setBusy(false);
        return;
      }
    }
    selectedIdRef.current = p.initialId ?? null;
    pendingActionRef.current = null;
    syncRef.current = false;
    if (aliveRef.current) showNotice("");
    if (writeRef.current !== 0) {
      syncRef.current = true;
      return;
    }
    startLoad(p.initialId ?? null, true);
  }, [scopeKey, isCurrent, permitted]);

  useEffect(() => {
    if (Object.is(snapshotSeenRef.current, props.snapshot)) return;
    snapshotSeenRef.current = props.snapshot;
    const p = liveRef.current;
    if (!canRead117(p)) {
      syncRef.current = false;
      clear117(scopeRef.current);
      return;
    }
    if (writeRef.current !== 0) {
      syncRef.current = true;
      return;
    }
    if (snapRef.current.scope !== scopeRef.current) return;
    startLoad(selectedIdRef.current, true, true);
  }, [props.snapshot]);

  const open = (id: string): void => {
    if (!aliveRef.current || writeRef.current !== 0) return;
    const p = liveRef.current;
    if (!canRead117(p)) return;
    if (snapRef.current.scope !== scopeRef.current) return;
    if (busyRef.current !== 0) {
      if (softRef.current !== busyRef.current) return;
      cancelSoft();
    }
    pendingActionRef.current = null;
    if (aliveRef.current) showNotice("");
    startLoad(id, true);
  };

  const back = (): void => {
    if (!aliveRef.current || writeRef.current !== 0) return;
    const cur = snapRef.current;
    if (cur.scope !== scopeRef.current || !cur.ready) return;
    let reloadSoft = false;
    if (busyRef.current !== 0) {
      if (softRef.current !== busyRef.current) return;
      cancelSoft();
      reloadSoft = true;
    }
    selectedIdRef.current = null;
    pendingActionRef.current = null;
    showNotice("");
    put({ ...cur, selected: null });
    // The cancelled soft read already consumed the snapshot signal: reread in the background for the list,
    // keeping its rows mounted and without reopening a sheet or busy/focus lock.
    if (reloadSoft) startLoad(null, true, true);
  };

  const refresh = (): void => {
    if (!aliveRef.current || busyRef.current !== 0 || writeRef.current !== 0) return;
    const p = liveRef.current;
    if (!canRead117(p)) return;
    const id = selectedIdRef.current ?? p.initialId ?? null;
    startLoad(id, true, true);
  };

  const executeAction = async (shown: AgendaItem117, action: OrderAction117, keepId: string | null, announce: boolean): Promise<OrderRunResult117> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scopeRef.current;
    if (writeRef.current !== 0 || busyRef.current !== 0 || !aliveRef.current || !canRead117(p) || !canWrite117(p) || cur.scope !== scope) return { ok: false };
    if (shown.reloading && !(action.kind === 'correct' && action.receipt !== undefined)) return { ok: false };
    const orderId = shown.order.id;
    selectedIdRef.current = keepId;
    pendingActionRef.current = null;
    pendingNoticeRef.current = "";
    syncRef.current = false;
    failureRef.current = "";
    showNotice("");
    setError("");
    const token = ++reqRef.current;
    busyRef.current = token;
    writeRef.current = token;
    setBusy(true);
    try {
      const updated = await applyOrder117(p, shown, action);
      if (!aliveRef.current) return { ok: false };
      if (isQueuedEditDelivery117(updated)) {
        // A delivery edit is pending its ACK by opId; it is never announced or projected as saved here.
        pendingActionRef.current = null;
        writeRef.current = 0;
        syncRef.current = false;
        busyRef.current = 0;
        setBusy(false);
        return { ok: true };
      }
      let kept = "";
      if (action.kind === "cancel" && (updated.order.fields.gift === true || updated.order.id.startsWith("cf-"))) {
        const store = p.port.deps.store;
        if (store && typeof store.listRecords === "function") {
          try {
            kept = preservedRedemptionNotice(await store.listRecords(), updated.order.id) ?? "";
          } catch {
            kept = "";
          }
        }
      }
      pendingNoticeRef.current = kept;
      const now = liveRef.current;
      if (scopeRef.current !== scope) {
        preservedCurrentRef.current = false;
        pendingActionRef.current = null;
        syncRef.current = true;
        return { ok: false };
      }
      if (!hasReadPermission117(now)) {
        syncRef.current = false;
        clear117(scopeRef.current);
        return { ok: false };
      }
      if (!canWrite117(now)) throw new Error(NO_PEDIDOS_PERMISSION117);
      pendingActionRef.current = announce ? action : null;
      writeRef.current = 0;
      selectedIdRef.current = keepId;
      syncRef.current = false;
      const currentSnap = snapRef.current;
      if (currentSnap.scope === scope && currentSnap.ready) {
        const rows = currentSnap.rows.some((r) => r.order.id === updated.order.id)
          ? currentSnap.rows.map((r) => (r.order.id === updated.order.id ? updated : r))
          : [...currentSnap.rows, updated];
        const reviewRows = currentSnap.reviewRows.some((r) => r.order.id === updated.order.id)
          ? currentSnap.reviewRows.map((r) => (r.order.id === updated.order.id ? updated : r))
          : [...currentSnap.reviewRows, updated];
        put({
          rows,
          reviewRows,
          selected: currentSnap.selected?.order.id === orderId ? updated : currentSnap.selected,
          scope,
          ready: true,
        });
      } else {
        put({ rows: EMPTY117, reviewRows: EMPTY117, selected: null, scope, ready: false });
      }
      if (updated.reloading) showNotice("Cambio guardado, recargando…");
      if (!now.current()) {
        // The write is already queued in this scope: keep the saved projection without another read.
        preservedCurrentRef.current = true;
        syncRef.current = false;
        busyRef.current = 0;
        setBusy(false);
        return { ok: true, row: updated };
      }
      const loadToken = ++reqRef.current;
      busyRef.current = loadToken;
      setBusy(true);
      setError("");
      // Keep the open order mounted while the agenda reloads so its sheet can show the result.
      void load(loadToken, scope, keepId, true);
      return { ok: true, row: updated };
    } catch (cause) {
      const allowed = canWrite117(liveRef.current);
      const message = !allowed
        ? NO_PEDIDOS_PERMISSION117
        : cause instanceof Error && cause.message ? cause.message : "No se pudo completar la acción. Intenta de nuevo.";
      if (aliveRef.current && scopeRef.current === scope && !canRead117(liveRef.current)) {
        syncRef.current = false;
        clear117(scopeRef.current);
      } else if (aliveRef.current && scopeRef.current === scope && canRead117(liveRef.current)) {
        failureRef.current = message;
        pendingActionRef.current = null;
        syncRef.current = false;
        writeRef.current = 0;
        const loadToken = ++reqRef.current;
        busyRef.current = loadToken;
        setBusy(true);
        // Reread the order so a retry starts from what is saved; a failed reread keeps the screen as it was.
        await load(loadToken, scope, keepId, true);
        if (aliveRef.current && scopeRef.current === scope && canRead117(liveRef.current)) {
          setError(message);
        }
      }
      return { ok: false };
    } finally {
      if (writeRef.current === token) {
        writeRef.current = 0;
        if (busyRef.current === token) {
          busyRef.current = 0;
          if (aliveRef.current) setBusy(false);
        }
        if (syncRef.current && aliveRef.current && canRead117(liveRef.current)) {
          syncRef.current = false;
          startLoad(selectedIdRef.current ?? liveRef.current.initialId ?? null, true);
        }
      }
    }
  };

  const run = async (action: OrderAction117): Promise<boolean> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scopeRef.current;
    if (writeRef.current !== 0 || busyRef.current !== 0 || !aliveRef.current || !canRead117(p) || !canWrite117(p) || cur.scope !== scope) return false;
    if (!cur.ready || !cur.selected) {
      if (aliveRef.current && p.current() && cur.scope === scope && cur.ready && !cur.selected) setError("Selecciona un pedido.");
      return false;
    }
    return (await executeAction(cur.selected, action, cur.selected.order.id, true)).ok;
  };

  const runOnResult = async (orderId: string, action: OrderAction117): Promise<OrderRunResult117> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scopeRef.current;
    if (writeRef.current !== 0 || !aliveRef.current || !canRead117(p) || !canWrite117(p) || cur.scope !== scope) return { ok: false };
    // Un refresco suave en curso no debe perder Deshacer con recibo exacto: se cancela igual que al abrir o volver;
    // el escritor vuelve a leer y valida recibo+opId contra fresh. Otra acción o una lectura dura siguen esperando.
    if (busyRef.current !== 0) {
      const undoConRecibo = action.kind === 'correct' && action.receipt !== undefined;
      if (!undoConRecibo || softRef.current !== busyRef.current) return { ok: false };
      cancelSoft();
    }
    if (!cur.ready) return { ok: false };
    const shown = cur.selected?.order.id === orderId ? cur.selected : cur.rows.find((row) => row.order.id === orderId) ?? null;
    if (!shown) return { ok: false };
    // La bandeja global desde Más no tiene pedido seleccionado: la acción no debe abrir el detalle (#605).
    const keepId = cur.selected?.order.id ?? (liveRef.current.reviewInbox === true ? null : orderId);
    return executeAction(shown, action, keepId, cur.selected?.order.id === orderId);
  };

  const runOn = async (orderId: string, action: OrderAction117): Promise<boolean> =>
    (await runOnResult(orderId, action)).ok;

  /**
   * Runs a void or a date correction whose 8 s of «Deshacer» ended (#550). With this hook mounted and idle it goes through
   * the normal action (busy state, reload, notice). Otherwise — the screen left, the page is hidden or the agenda is
   * reloading — it writes straight with the props of the last render: `mutate` re-checks the write guard of #574 now, so a
   * changed session, a lock or a lost permission writes nothing. The saved intention is removed only when the write
   * succeeds; anything not saved keeps it for the next Pedidos screen of the same account and workshop.
   */
  const writeDeferred = async (orderId: string, action: OrderAction117, leaving: boolean): Promise<boolean> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scope117(p);
    const kind = deferredKind117(action);
    const paymentId = "paymentId" in action ? action.paymentId : null;
    const clearIntent = (): void => {
      if (kind && paymentId) removeDeferredPaymentIntent117(scope, { orderId, paymentId, kind });
      refreshPending(scope);
    };
    const keepIntent = (shown: AgendaItem117 | null): void => {
      if (kind && paymentId && shown) {
        const existing = readDeferredPaymentIntents117(scope).some((entry) =>
          entry.orderId === orderId && entry.paymentId === paymentId && entry.kind === kind);
        if (!existing) {
          const now = (p.port.deps as { now?: () => string }).now;
          saveDeferredPaymentIntent117(scope, {
            paymentId,
            orderId,
            folio: shown.order.folio,
            kind,
            ...(action.kind === "reverse" && action.reason ? { reason: action.reason } : {}),
            ...(action.kind === "correctDate" ? { reason: "fecha_incorrecta", date: action.date } : {}),
            at: typeof now === "function" ? now() : new Date().toISOString(),
          });
        }
      }
      refreshPending(scope);
    };
    const onScreen = cur.ready ? (cur.selected?.order.id === orderId ? cur.selected : cur.rows.find((row) => row.order.id === orderId) ?? null) : null;
    const shown = onScreen ?? knownRef.current.get(orderId) ?? null;
    if (!canWrite117(p)) {
      const message = deferredFailure117(action, shown, NO_PEDIDOS_PERMISSION117);
      failureRef.current = message;
      keepIntent(shown);
      return false;
    }
    if (!shown) {
      const message = deferredFailure117(action, null, "Este pedido ya no está disponible.");
      failureRef.current = message;
      keepIntent(null);
      return false;
    }
    if (!leaving && onScreen && aliveRef.current && writeRef.current === 0 && busyRef.current === 0 && cur.scope === scopeRef.current && p.current()) {
      const keepId = cur.selected?.order.id ?? (p.reviewInbox === true ? null : orderId);
      const ok = (await executeAction(onScreen, action, keepId, cur.selected?.order.id === orderId)).ok;
      if (ok) clearIntent();
      else keepIntent(shown);
      return ok;
    }
    try {
      await applyOrder117(p, shown, action);
      if (!canWrite117(liveRef.current)) throw new Error(NO_PEDIDOS_PERMISSION117);
      clearIntent();
      if (aliveRef.current) refresh();
      return true;
    } catch (cause) {
      const allowed = canWrite117(liveRef.current);
      const reason = !allowed
        ? NO_PEDIDOS_PERMISSION117
        : !p.current()
          ? "La sesión cambió antes de guardarlo. Revisa el pedido y vuelve a intentarlo."
          : cause instanceof Error && cause.message ? cause.message : "No se pudo completar la acción. Intenta de nuevo.";
      const message = deferredFailure117(action, shown, reason);
      failureRef.current = message;
      keepIntent(shown);
      return false;
    }
  };

  const applyPending = async (intent: DeferredPaymentIntent117, leaving = false): Promise<boolean> => {
    const action: OrderAction117 = intent.kind === "void"
      ? {
          kind: "reverse",
          paymentId: intent.paymentId,
          ...(intent.reason ? { reason: intent.reason as PaymentReviewReason117 } : {}),
        }
      : { kind: "correctDate", paymentId: intent.paymentId, date: intent.date ?? "" };
    return writeDeferred(intent.orderId, action, leaving);
  };

  const discardPending = (intent: DeferredPaymentIntent117): void => {
    const scope = scope117(liveRef.current);
    removeDeferredPaymentIntent117(scope, { orderId: intent.orderId, paymentId: intent.paymentId, kind: intent.kind });
    refreshPending(scope);
  };

  const dismissNotice = async (opId?: string): Promise<boolean> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scopeRef.current;
    const conflict = opId ?? conflictRef.current;
    if (writeRef.current !== 0 || busyRef.current !== 0 || !aliveRef.current || !canRead117(p) || !canWrite117(p) || cur.scope !== scope || !conflict || !p.dismissConflict) return false;
    const keepId = selectedIdRef.current ?? p.initialId ?? null;
    pendingActionRef.current = null;
    syncRef.current = false;
    showNotice("");
    setError("");
    const token = ++reqRef.current;
    busyRef.current = token;
    writeRef.current = token;
    setBusy(true);
    try {
      // Only the conflict on screen is dismissed; other unseen conflicts of the order stay visible.
      const dismissed = await p.dismissConflict(conflict);
      if (!aliveRef.current) return false;
      const now = liveRef.current;
      if (scopeRef.current !== scope) {
        syncRef.current = true;
        return false;
      }
      if (!canRead117(now)) {
        syncRef.current = false;
        clear117(scopeRef.current);
        return false;
      }
      pendingActionRef.current = null;
      writeRef.current = 0;
      selectedIdRef.current = keepId;
      syncRef.current = false;
      const loadToken = ++reqRef.current;
      busyRef.current = loadToken;
      setBusy(true);
      setError("");
      await load(loadToken, scope, keepId);
      return dismissed;
    } catch {
      if (aliveRef.current && scopeRef.current === scope && !canRead117(liveRef.current)) {
        syncRef.current = false;
        clear117(scopeRef.current);
      } else if (aliveRef.current && scopeRef.current === scope && canRead117(liveRef.current)) {
        pendingActionRef.current = null;
        syncRef.current = false;
        writeRef.current = 0;
        const loadToken = ++reqRef.current;
        busyRef.current = loadToken;
        setBusy(true);
        await load(loadToken, scope, keepId);
        if (aliveRef.current && scopeRef.current === scope && canRead117(liveRef.current)) {
          setError("No se pudo completar la acción. Intenta de nuevo.");
        }
      }
      return false;
    } finally {
      if (writeRef.current === token) {
        writeRef.current = 0;
        if (busyRef.current === token) {
          busyRef.current = 0;
          if (aliveRef.current) setBusy(false);
        }
        if (syncRef.current && aliveRef.current && canRead117(liveRef.current)) {
          syncRef.current = false;
          startLoad(selectedIdRef.current ?? liveRef.current.initialId ?? null, true);
        }
      }
    }
  };

  const visible = isCurrent && permitted && snap.scope === scopeKey;
  const ready = visible && snap.ready;
  const staleIntents: Array<Pick<DeferredPaymentIntent117, "orderId" | "paymentId" | "kind">> = [];
  const pending: PendingPayment117[] = isCurrent && permitted && pendingStored.scope === deferredScope
    ? pendingStored.intents.flatMap((intent) => {
        const row = snap.rows.find((entry) => entry.order.id === intent.orderId)
          ?? (snap.selected?.order.id === intent.orderId ? snap.selected : null)
          ?? knownRef.current.get(intent.orderId)
          ?? null;
        // A saved void or correction whose payment is already closed is stale: drop it without a notice (#550).
        if (row && row.payments.some((entry) => entry.reverses === intent.paymentId || entry.replaces === intent.paymentId)) {
          staleIntents.push({ orderId: intent.orderId, paymentId: intent.paymentId, kind: intent.kind });
          return [];
        }
        const payment = row?.payments.find((entry) => entry.id === intent.paymentId) ?? null;
        const rawBuyer = row && typeof row.meta?.buyer === "string" ? row.meta.buyer.trim() : "";
        return [{
          ...intent,
          buyer: rawBuyer || "Cliente",
          amountCents: payment ? payment.amountCents : null,
          effectiveDate: payment?.effectiveDate ?? "",
          item: row,
        }];
      })
    : [];
  // Dropping a stale intention is a side effect: it runs after render, never during it (#550 v11).
  const staleKey = staleIntents.map((entry) => `${entry.orderId}:${entry.paymentId}:${entry.kind}`).join("|");
  useEffect(() => {
    if (staleKey === "") return;
    for (const entry of staleKey.split("|")) {
      const [orderId = "", paymentId = "", kind = ""] = entry.split(":");
      removeDeferredPaymentIntent117(deferredScope, { orderId, paymentId, kind: kind as DeferredPaymentIntent117["kind"] });
    }
  }, [staleKey, deferredScope]);
  return {
    rows: ready ? snap.rows : EMPTY117,
    reviewRows: ready ? snap.reviewRows : EMPTY117,
    selected: ready ? snap.selected : null,
    open,
    back,
    refresh,
    busy: isCurrent && permitted ? (snap.scope !== scopeKey ? true : busy || (!snap.ready && error === "")) : false,
    error: visible ? error : "",
    notice: ready ? notice : "",
    conflictId: ready && notice !== "" ? conflictId : "",
    lastError: () => failureRef.current,
    dismissNotice,
    run,
    runOn,
    runOnResult,
    writeDeferred,
    pending,
    applyPending,
    discardPending,
  };
}
