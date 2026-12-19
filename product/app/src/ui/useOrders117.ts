import { useEffect, useRef, useState } from "react";
import type { AgendaItem117, OrderAction117, OrdersProps117 } from "../order/orderTypes117";
import { readAgenda117 } from "../order/agenda117";
import { applyOrder117 } from "../order/actions117";
import { money117 } from "../quote/publicCard117";
import { NO_PEDIDOS_PERMISSION117 } from "../shell/writeLive117";
import { reportDeferredFailure117, subscribeDeferredFailures117 } from "../order/deferredPayment117";

type Snap117 = { rows: AgendaItem117[]; selected: AgendaItem117 | null; scope: string; ready: boolean };
type Hook117 = {
  rows: AgendaItem117[];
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
  /** A deferred void or date correction (#550): runs even after this hook unmounted. */
  writeDeferred: (orderId: string, action: OrderAction117, leaving: boolean) => Promise<boolean>;
  /** A deferred payment write that was not saved, until «Entendido». */
  lost: string;
  dismissLost: () => void;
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
const scope117 = (p: OrdersProps117): string => `${p.port.deps.author}\u0002${p.ctx.data?.workshop ?? ""}`;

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
  const receiversKey = JSON.stringify(props.receivers ?? []);
  const scopeKey = `${props.initialId ?? ""}\u0002${props.recorder ?? ""}\u0002${receiversKey}`;
  const scopeRef = useRef(scopeKey);
  scopeRef.current = scopeKey;
  const selectedIdRef = useRef<string | null>(props.initialId ?? null);
  const pendingActionRef = useRef<OrderAction117 | null>(null);
  const syncRef = useRef(false);
  const snapRef = useRef<Snap117>({ rows: EMPTY117, selected: null, scope: scopeKey, ready: false });
  const [snap, setSnap] = useState<Snap117>(snapRef.current);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conflictId, setConflictId] = useState("");
  const conflictRef = useRef("");
  const failureRef = useRef("");
  const [lost, setLost] = useState("");
  // The last rows read, kept while a reload empties the screen: a deferred write still finds the order it was shown.
  const knownRef = useRef<Map<string, AgendaItem117>>(new Map());
  const isCurrent = props.current();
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

  const load = async (token: number, scope: string, keepId: string | null, keepOnError = false): Promise<void> => {
    try {
      const p = liveRef.current;
      const rows = await readAgenda117(p);
      if (!aliveRef.current || token !== reqRef.current || busyRef.current !== token || scopeRef.current !== scope || !p.current()) return;
      const selected = keepId ? rows.find((r) => r.order.id === keepId) ?? null : null;
      selectedIdRef.current = selected?.order.id ?? null;
      put({ rows, selected, scope, ready: true });
      setError("");
      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      const reviewNotice = selected?.notice ?? "";
      if (reviewNotice !== "") {
        showNotice(reviewNotice, selected?.conflictOpId ? selected.conflictOpId : "");
      } else if (pending !== null) {
        showNotice(notice117(pending, keepId ?? selected?.order.id ?? "", selected, rows));
      } else {
        showNotice("");
      }
      if (busyRef.current === token) {
        busyRef.current = 0;
        setBusy(false);
      }
    } catch {
      if (aliveRef.current && token === reqRef.current && busyRef.current === token && scopeRef.current === scope && liveRef.current.current()) {
        if (keepOnError && snapRef.current.ready && snapRef.current.scope === scope) {
          busyRef.current = 0;
          setBusy(false);
          return;
        }
        put({ rows: EMPTY117, selected: null, scope, ready: false });
        setError("No se pudo cargar la agenda. Intenta de nuevo.");
        busyRef.current = 0;
        setBusy(false);
      }
    }
  };

  const startLoad = (keepId: string | null, clearNotice: boolean): void => {
    const scope = scopeRef.current;
    const token = ++reqRef.current;
    busyRef.current = token;
    selectedIdRef.current = keepId;
    if (aliveRef.current) {
      setBusy(true);
      setError("");
      if (clearNotice) showNotice("");
      put({ rows: EMPTY117, selected: null, scope, ready: false });
    }
    void load(token, scope, keepId);
  };

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      reqRef.current++;
    };
  }, []);

  // What a deferred payment write could not save while this screen was closed, and what fails while it is open.
  const lostScope = scope117(props);
  useEffect(() => subscribeDeferredFailures117(lostScope, (message) => {
    if (aliveRef.current) setLost(message);
  }), [lostScope]);

  useEffect(() => {
    const p = liveRef.current;
    selectedIdRef.current = p.initialId ?? null;
    pendingActionRef.current = null;
    syncRef.current = false;
    if (aliveRef.current) showNotice("");
    if (writeRef.current !== 0) {
      syncRef.current = true;
      return;
    }
    if (!p.current()) {
      ++reqRef.current;
      busyRef.current = 0;
      if (aliveRef.current) {
        setBusy(false);
        setError("");
        put({ rows: EMPTY117, selected: null, scope: scopeKey, ready: false });
      }
      return;
    }
    startLoad(p.initialId ?? null, true);
  }, [scopeKey, isCurrent]);

  useEffect(() => {
    if (Object.is(snapshotSeenRef.current, props.snapshot)) return;
    snapshotSeenRef.current = props.snapshot;
    const p = liveRef.current;
    if (!p.current()) return;
    if (writeRef.current !== 0) {
      syncRef.current = true;
      return;
    }
    if (snapRef.current.scope !== scopeRef.current) return;
    startLoad(selectedIdRef.current, true);
  }, [props.snapshot]);

  const open = (id: string): void => {
    if (!aliveRef.current || busyRef.current !== 0 || writeRef.current !== 0) return;
    const p = liveRef.current;
    if (!p.current()) return;
    if (snapRef.current.scope !== scopeRef.current) return;
    pendingActionRef.current = null;
    if (aliveRef.current) showNotice("");
    startLoad(id, true);
  };

  const back = (): void => {
    if (!aliveRef.current || busyRef.current !== 0 || writeRef.current !== 0) return;
    const cur = snapRef.current;
    if (cur.scope !== scopeRef.current || !cur.ready) return;
    selectedIdRef.current = null;
    pendingActionRef.current = null;
    showNotice("");
    put({ ...cur, selected: null });
  };

  const refresh = (): void => {
    if (!aliveRef.current || busyRef.current !== 0 || writeRef.current !== 0) return;
    const p = liveRef.current;
    if (!p.current()) return;
    const id = selectedIdRef.current ?? p.initialId ?? null;
    startLoad(id, true);
  };

  const executeAction = async (shown: AgendaItem117, action: OrderAction117, keepId: string, announce: boolean): Promise<boolean> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scopeRef.current;
    if (writeRef.current !== 0 || busyRef.current !== 0 || !aliveRef.current || !p.current() || cur.scope !== scope) return false;
    if (shown.reloading) return false;
    const orderId = shown.order.id;
    selectedIdRef.current = keepId;
    pendingActionRef.current = null;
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
      if (!aliveRef.current) return false;
      const now = liveRef.current;
      if (scopeRef.current !== scope) {
        pendingActionRef.current = null;
        syncRef.current = true;
        return false;
      }
      pendingActionRef.current = announce ? action : null;
      writeRef.current = 0;
      selectedIdRef.current = keepId;
      syncRef.current = false;
      const currentSnap = snapRef.current;
      if (currentSnap.scope === scope && currentSnap.ready) {
        const rows = currentSnap.rows.some((r) => r.order.id === updated.order.id)
          ? currentSnap.rows.map((r) => (r.order.id === updated.order.id ? updated : r))
          : [...currentSnap.rows, updated];
        put({
          rows,
          selected: currentSnap.selected?.order.id === orderId ? updated : currentSnap.selected,
          scope,
          ready: true,
        });
      } else {
        put({ rows: EMPTY117, selected: null, scope, ready: false });
      }
      if (updated.reloading) showNotice("Cambio guardado, recargando…");
      if (!now.current()) {
        // The write is already queued: keep the saved row on screen and let the next live render reload.
        syncRef.current = true;
        busyRef.current = 0;
        setBusy(false);
        return true;
      }
      const loadToken = ++reqRef.current;
      busyRef.current = loadToken;
      setBusy(true);
      setError("");
      // Keep the open order mounted while the agenda reloads so its sheet can show the result.
      void load(loadToken, scope, keepId, true);
      return true;
    } catch (cause) {
      const allowed = liveRef.current.canWrite ? liveRef.current.canWrite("pedidos") : true;
      const message = !allowed
        ? NO_PEDIDOS_PERMISSION117
        : cause instanceof Error && cause.message ? cause.message : "No se pudo completar la acción. Intenta de nuevo.";
      if (aliveRef.current && scopeRef.current === scope && liveRef.current.current()) {
        failureRef.current = message;
        pendingActionRef.current = null;
        syncRef.current = false;
        writeRef.current = 0;
        const loadToken = ++reqRef.current;
        busyRef.current = loadToken;
        setBusy(true);
        // Reread the order so a retry starts from what is saved; a failed reread keeps the screen as it was.
        await load(loadToken, scope, keepId, true);
        if (aliveRef.current && scopeRef.current === scope && liveRef.current.current()) {
          setError(message);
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
        if (syncRef.current && aliveRef.current && liveRef.current.current()) {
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
    if (writeRef.current !== 0 || busyRef.current !== 0 || !aliveRef.current || !p.current() || cur.scope !== scope) return false;
    if (!cur.ready || !cur.selected) {
      if (aliveRef.current && p.current() && cur.scope === scope && cur.ready && !cur.selected) setError("Selecciona un pedido.");
      return false;
    }
    return executeAction(cur.selected, action, cur.selected.order.id, true);
  };

  const runOn = async (orderId: string, action: OrderAction117): Promise<boolean> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scopeRef.current;
    if (writeRef.current !== 0 || busyRef.current !== 0 || !aliveRef.current || !p.current() || cur.scope !== scope) return false;
    if (!cur.ready) return false;
    const shown = cur.selected?.order.id === orderId ? cur.selected : cur.rows.find((row) => row.order.id === orderId) ?? null;
    if (!shown) return false;
    const keepId = cur.selected?.order.id ?? orderId;
    return executeAction(shown, action, keepId, cur.selected?.order.id === orderId);
  };

  /**
   * Runs a void or a date correction whose 8 s of «Deshacer» ended (#550). With this hook mounted and idle it goes through
   * the normal action (busy state, reload, notice). Otherwise — the screen left, the page is hidden or the agenda is
   * reloading — it writes straight with the props of the last render: `mutate` re-checks the write guard of #574 now, so a
   * changed session, a lock or a lost permission writes nothing. What is not saved is reported for the next screen.
   */
  const writeDeferred = async (orderId: string, action: OrderAction117, leaving: boolean): Promise<boolean> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const onScreen = cur.ready ? (cur.selected?.order.id === orderId ? cur.selected : cur.rows.find((row) => row.order.id === orderId) ?? null) : null;
    const shown = onScreen ?? knownRef.current.get(orderId) ?? null;
    if (!shown) {
      const message = deferredFailure117(action, null, "Este pedido ya no está disponible.");
      failureRef.current = message;
      reportDeferredFailure117(message, scope117(p));
      return false;
    }
    if (!leaving && onScreen && aliveRef.current && writeRef.current === 0 && busyRef.current === 0 && cur.scope === scopeRef.current && p.current()) {
      return executeAction(onScreen, action, cur.selected?.order.id ?? orderId, cur.selected?.order.id === orderId);
    }
    try {
      await applyOrder117(p, shown, action);
      if (aliveRef.current) refresh();
      return true;
    } catch (cause) {
      const allowed = p.canWrite ? p.canWrite("pedidos") : true;
      const reason = !allowed
        ? NO_PEDIDOS_PERMISSION117
        : !p.current()
          ? "La sesión cambió antes de guardarlo. Revisa el pedido y vuelve a intentarlo."
          : cause instanceof Error && cause.message ? cause.message : "No se pudo completar la acción. Intenta de nuevo.";
      const message = deferredFailure117(action, shown, reason);
      failureRef.current = message;
      reportDeferredFailure117(message, scope117(p));
      return false;
    }
  };

  const dismissLost = (): void => setLost("");

  const dismissNotice = async (opId?: string): Promise<boolean> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scopeRef.current;
    const conflict = opId ?? conflictRef.current;
    if (writeRef.current !== 0 || busyRef.current !== 0 || !aliveRef.current || !p.current() || cur.scope !== scope || !conflict || !p.dismissConflict) return false;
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
      if (scopeRef.current !== scope || !now.current()) {
        syncRef.current = true;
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
      if (aliveRef.current && scopeRef.current === scope && liveRef.current.current()) {
        pendingActionRef.current = null;
        syncRef.current = false;
        writeRef.current = 0;
        const loadToken = ++reqRef.current;
        busyRef.current = loadToken;
        setBusy(true);
        await load(loadToken, scope, keepId);
        if (aliveRef.current && scopeRef.current === scope && liveRef.current.current()) {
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
        if (syncRef.current && aliveRef.current && liveRef.current.current()) {
          syncRef.current = false;
          startLoad(selectedIdRef.current ?? liveRef.current.initialId ?? null, true);
        }
      }
    }
  };

  const visible = isCurrent && snap.scope === scopeKey;
  const ready = visible && snap.ready;
  return {
    rows: ready ? snap.rows : EMPTY117,
    selected: ready ? snap.selected : null,
    open,
    back,
    refresh,
    busy: isCurrent ? (snap.scope !== scopeKey ? true : busy || (!snap.ready && error === "")) : false,
    error: visible ? error : "",
    notice: ready ? notice : "",
    conflictId: ready && notice !== "" ? conflictId : "",
    lastError: () => failureRef.current,
    dismissNotice,
    run,
    runOn,
    writeDeferred,
    lost: isCurrent ? lost : "",
    dismissLost,
  };
}
