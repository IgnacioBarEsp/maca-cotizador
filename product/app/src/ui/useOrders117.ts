import { useEffect, useRef, useState } from "react";
import type { AgendaItem117, OrderAction117, OrdersProps117 } from "../order/orderTypes117";
import { readAgenda117 } from "../order/agenda117";
import { applyOrder117 } from "../order/actions117";
import { money117 } from "../quote/publicCard117";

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
  dismissNotice: (opId?: string) => Promise<boolean>;
  run: (action: OrderAction117) => Promise<boolean>;
};
const EMPTY117: AgendaItem117[] = [];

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
  const isCurrent = props.current();
  const snapshotSeenRef = useRef(props.snapshot);

  const put = (next: Snap117): void => {
    snapRef.current = next;
    if (aliveRef.current) setSnap(next);
  };
  const showNotice = (text: string, conflict = ""): void => {
    conflictRef.current = conflict;
    if (!aliveRef.current) return;
    setNotice(text);
    setConflictId(conflict);
  };

  const load = async (token: number, scope: string, keepId: string | null): Promise<void> => {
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

  const run = async (action: OrderAction117): Promise<boolean> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scopeRef.current;
    if (writeRef.current !== 0 || busyRef.current !== 0 || !aliveRef.current || !p.current() || cur.scope !== scope) return false;
    if (!cur.ready || !cur.selected) {
      if (aliveRef.current && p.current() && cur.scope === scope && cur.ready && !cur.selected) setError("Selecciona un pedido.");
      return false;
    }
    const shown = cur.selected;
    const orderId = shown.order.id;
    selectedIdRef.current = orderId;
    pendingActionRef.current = null;
    syncRef.current = false;
    showNotice("");
    setError("");
    const token = ++reqRef.current;
    busyRef.current = token;
    writeRef.current = token;
    setBusy(true);
    try {
      await applyOrder117(p, shown, action);
      if (!aliveRef.current) return false;
      const now = liveRef.current;
      if (scopeRef.current !== scope || !now.current()) {
        pendingActionRef.current = null;
        syncRef.current = true;
        return false;
      }
      pendingActionRef.current = action;
      writeRef.current = 0;
      selectedIdRef.current = orderId;
      syncRef.current = false;
      const loadToken = ++reqRef.current;
      busyRef.current = loadToken;
      setBusy(true);
      setError("");
      // Keep the open order mounted while the agenda reloads so its sheet can show the result.
      void load(loadToken, scope, orderId);
      return true;
    } catch {
      if (aliveRef.current && scopeRef.current === scope && liveRef.current.current()) {
        pendingActionRef.current = null;
        syncRef.current = false;
        writeRef.current = 0;
        const loadToken = ++reqRef.current;
        busyRef.current = loadToken;
        setBusy(true);
        await load(loadToken, scope, orderId);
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

  const dismissNotice = async (opId?: string): Promise<boolean> => {
    const p = liveRef.current;
    const cur = snapRef.current;
    const scope = scopeRef.current;
    const conflict = opId ?? conflictRef.current;
    if (writeRef.current !== 0 || busyRef.current !== 0 || !aliveRef.current || !p.current() || cur.scope !== scope || !conflict || !p.dismissConflict) return false;
    const matched = cur.rows.find((row) => row.conflictOpId === conflict || row.conflictOpIds?.includes(conflict))
      ?? (cur.selected && (cur.selected.conflictOpId === conflict || cur.selected.conflictOpIds?.includes(conflict)) ? cur.selected : null);
    const keepId = selectedIdRef.current ?? p.initialId ?? null;
    const orderId = matched?.order.id ?? keepId;
    pendingActionRef.current = null;
    syncRef.current = false;
    showNotice("");
    setError("");
    const token = ++reqRef.current;
    busyRef.current = token;
    writeRef.current = token;
    setBusy(true);
    try {
      const ids = new Set<string>([conflict]);
      if (matched?.conflictOpId) ids.add(matched.conflictOpId);
      for (const id of matched?.conflictOpIds ?? []) if (id) ids.add(id);
      const store = p.port?.deps?.store as { listConflicts?: () => Promise<readonly { opId?: string; op: { entity: string; entityId: string; fields?: unknown }; current?: { id?: string; fields?: unknown } | null }[]> } | undefined;
      if (orderId && typeof store?.listConflicts === 'function') {
        try {
          const paymentIds = new Set((matched?.payments ?? []).map((payment) => payment.id));
          const quoteId = matched?.order.quoteId;
          for (const entry of await store.listConflicts()) {
            const op = entry.op;
            const fields = typeof op.fields === 'object' && op.fields !== null ? op.fields as Record<string, unknown> : {};
            const current = entry.current ?? null;
            const affects = (op.entity === 'order' && (op.entityId === orderId || current?.id === orderId || (typeof quoteId === 'string' && fields.quoteId === quoteId)))
              || ((op.entity === 'payment' || op.entity === 'payments') && (paymentIds.has(op.entityId) || op.entityId === orderId || fields.orderId === orderId))
              || (['quote', 'quotation', 'sent', 'proposal', 'sentQuote'].includes(op.entity)
                && (typeof quoteId === 'string' && (op.entityId === quoteId || fields.proposal === quoteId || fields.quoteId === quoteId)));
            if (affects && typeof entry.opId === 'string' && entry.opId !== '') ids.add(entry.opId);
          }
        } catch {
          // Keep the known conflict so it can still be dismissed.
        }
      }
      let dismissed = true;
      for (const id of ids) {
        if (!(await p.dismissConflict(id))) dismissed = false;
      }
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
    dismissNotice,
    run,
  };
}
