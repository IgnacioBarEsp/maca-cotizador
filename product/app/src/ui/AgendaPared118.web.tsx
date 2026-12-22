// Agenda de pared F7 v1.18 (#656, P-134): siete días, Atrasados solo en hoy, seis estilos #651,
// acciones reales sobre los escritores/guardas de #648 y gestos locales de pared (sin motor global de #657).
import * as React from 'react';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { Rules117 } from '../order/bookingRules117';
import type { useOrders117 } from './useOrders117';
import { money117 } from '../quote/publicCard117';
import { OrderPhoto117 } from './orderParts117.web';
import { applyOrder117, isEditDeliveryQueued117 } from '../order/actions117';
import { archiveOrder118, unarchiveOrder118 } from '../order/marks118';
import { readAgenda117 } from '../order/agenda117';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import { loadRules117 } from './EditDelivery117.web';
import {
  EDIT_DELIVERY_CONFLICT_NOTICE_117,
  EDIT_DELIVERY_OFFLINE_NOTICE_117,
  EDIT_DELIVERY_PENDING_NOTICE_117,
  EDIT_DELIVERY_REJECTED_NOTICE_117,
  readEditDeliveryAck117,
} from './editDelivery117';
import {
  WALL_LEGEND_118,
  WALL_THRESHOLDS_118,
  addWallDays118,
  buildWall118,
  canArchiveWall118,
  canCancelWall118,
  canMoveDelivery118,
  checkWallArchiveUndo118,
  checkWallUndoReceipt118,
  planWallDelivery118,
  shiftWallWeek118,
  wallAdvancePlan118,
  wallDayShort118,
  wallDayTitle118,
  wallLongDate118,
  wallStateInfo118,
  type WallDay118,
} from '../order/wall118';
import {
  cardDragStart118,
  edgeScrollStep118,
  isWallCancelKey118,
  isWallPrimaryPointer118,
  wallEdgeDecision118,
  wallPanMetrics118,
  wallPanStart118,
  type WallGestureBridge118,
} from './wallInteraction118';
import { useWallReducedMotion118, useWallStyleInfo118, type WallStyleInfo118 } from './wallHooks118';

type H117 = ReturnType<typeof useOrders117>;
export type WallDetailMode118 = 'pay' | 'settle' | 'deliver' | null;

const WALL_FILTER_MODES118 = [
  'Todos los pedidos',
  'Por entregar',
  'Atrasados',
  'Por cobrar',
  'Entregados',
  'Cancelados',
] as const;

const HELP_TEXT_118 =
  'Arrastra un pedido a otro día para cambiar su entrega, o al cesto para cancelarlo. Arrastra el tablero de lado, en un hueco, para cambiar de semana. También se cambia desde el pedido, en «Cambiar la entrega».';

type Undo118 =
  | {
    kind: 'delivery';
    id: string;
    from: string;
    to: string;
    who: string;
    /** Acuse, revisión canónica y fecha efectiva de nuestro cambio para comparar exactamente al deshacer. */
    ackOpId?: string;
    expectedDate: string;
    expectedRevision?: number;
  }
  | { kind: 'archive'; id: string; who: string; expectedArchivedAt: string; expectedRevision?: number };

type Notice118 = { text: string; error?: boolean; undo?: Undo118 };
type PendingDelivery118 = {
  opId: string;
  orderId: string;
  from: string;
  to: string;
  who: string;
  kind: 'move' | 'undo';
};

type DragState118 = {
  row: AgendaItem117;
  pointerId: number;
  startX: number;
  startY: number;
  touch: boolean;
  on: boolean;
  el: HTMLElement | null;
  offsetX: number;
  offsetY: number;
  width: number;
  x: number;
  y: number;
  overDay: string | null;
  overReason: string;
  overZone: 'basket' | 'archive' | null;
  edge: -1 | 0 | 1;
  edgeArmed: boolean;
  scrollDir: -1 | 0 | 1;
};

type DragView118 = {
  id: string;
  left: number;
  top: number;
  width: number;
  row: AgendaItem117;
  overDay: string | null;
  overReason: string;
  overZone: 'basket' | 'archive' | null;
  edge: -1 | 0 | 1;
};

type PanState118 = {
  pointerId: number;
  startX: number;
  startY: number;
  startScroll: number;
  on: boolean;
  el: HTMLElement | null;
  ready: -1 | 0 | 1;
  lastReady: -1 | 0 | 1;
  lastTranslate: number;
};

type PanView118 = { on: boolean; ready: -1 | 0 | 1 };

function tiltOf118(id: string): number {
  let h = 7;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 9) - 4) * 0.45;
}

function wallSteps118(row: AgendaItem117): { steps: string[]; cur: number } {
  const ship = row.order.modality === 'envio';
  const steps = ship
    ? ['Apartado', 'Armando', 'Listo', 'En camino', 'Entregado']
    : ['Apartado', 'Armando', 'Listo', 'Entregado'];
  const state = row.order.state;
  const cur = state === 'entregado'
    ? steps.length - 1
    : state === 'en_camino'
      ? 3
      : state === 'listo'
        ? 2
        : state === 'en_produccion'
          ? 1
          : 0;
  return { steps, cur };
}

function nodeMatches118(node: Record<string, unknown>, selector: string): boolean {
  const rawClass = String(node.className ?? '');
  const classes = rawClass.split(/\s+/).filter(Boolean);
  const tag = String(node.tagName ?? '').toUpperCase();
  for (const part of selector.split(',').map((piece) => piece.trim()).filter(Boolean)) {
    if (part.startsWith('.')) {
      if (classes.includes(part.slice(1))) return true;
    } else if (part === 'button') {
      if (tag === 'BUTTON') return true;
    } else if (part.startsWith('[') && part.endsWith(']')) {
      const inner = part.slice(1, -1);
      const eq = inner.indexOf('=');
      const name = eq < 0 ? inner : inner.slice(0, eq);
      const value = eq < 0 ? undefined : inner.slice(eq + 1).replace(/^["']|["']$/g, '');
      if (typeof node.getAttribute === 'function') {
        const got = (node.getAttribute as (key: string) => unknown)(name);
        if (value === undefined ? got !== null && got !== undefined : got === value) return true;
      }
    }
  }
  return false;
}

function closest118(target: unknown, selector: string): HTMLElement | null {
  let node = target as Record<string, unknown> | null;
  while (node) {
    if (typeof node.closest === 'function') {
      try {
        const hit = (node.closest as (value: string) => unknown)(selector);
        if (hit) return hit as HTMLElement;
      } catch {
        // Sigue con el recorrido manual.
      }
      break;
    }
    if (nodeMatches118(node, selector)) return node as unknown as HTMLElement;
    node = (node.parentNode as Record<string, unknown> | null) ?? null;
  }
  return null;
}

function focusNode118(node: HTMLElement | null, bridge?: WallGestureBridge118): void {
  if (!node) return;
  if (bridge?.focus) {
    bridge.focus(node);
    return;
  }
  try {
    if (typeof node.focus === 'function') node.focus({ preventScroll: true });
  } catch {
    try { node.focus?.(); } catch { /* Sin DOM enfocable. */ }
  }
}

function nowISO118(props: OrdersProps117): string {
  try {
    const now = props.port.deps.now;
    if (typeof now === 'function') return now();
  } catch {
    // Usa el reloj local.
  }
  return new Date().toISOString();
}

function permissionOk118(props: OrdersProps117): boolean {
  return props.canWrite ? props.canWrite('pedidos') : true;
}

function sessionOk118(props: OrdersProps117): boolean {
  try {
    return props.current() && (!props.port.current || props.port.current(props.ctx));
  } catch {
    return false;
  }
}

function Icon118({ name }: { name: 'prev' | 'next' | 'search' | 'filter' | 'calendar' | 'help' | 'menu' | 'more' | 'basket' | 'archive' | 'flower' }) {
  if (name === 'basket') {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 56" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 15.5h46" /><path d="M12 19.5l4.5 30h31l4.5-30" />
        <path d="M22.5 20l2 29M32 20v29M41.5 20l-2 29" strokeWidth="1.6" opacity=".75" />
        <path d="M14.5 31.5h35M16 41.5h32" strokeWidth="1.4" opacity=".55" />
        <path d="M26 15c.4-3.6 2.6-5.5 6-5.5s5.6 1.9 6 5.5" />
      </svg>
    );
  }
  if (name === 'archive') {
    return (
      <svg aria-hidden="true" viewBox="0 0 64 56" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 13.5h48v7H8Z" /><path d="M11 20.5v28h42v-28" /><path d="M25 29h14" /><path d="M28 33.5h8" opacity=".6" />
      </svg>
    );
  }
  if (name === 'flower') {
    return (
      <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 26v12" /><path d="M19 32c-5-1-7-5-7-8 4 0 8 2 9 6" /><path d="M29 32c5-1 7-5 7-8-4 0-8 2-9 6" />
        <circle cx="24" cy="17" r="4.5" /><circle cx="17" cy="21" r="4" /><circle cx="31" cy="21" r="4" /><circle cx="24" cy="26" r="4" />
      </svg>
    );
  }
  const paths: Record<string, React.ReactNode> = {
    prev: <path d="m12 5-5 5 5 5" />,
    next: <path d="m8 5 5 5-5 5" />,
    search: <><circle cx="9" cy="9" r="5.5" /><path d="m13 13 4 4" /></>,
    filter: <path d="M3 5h14l-5.5 6v4.5l-3-1.5V11Z" />,
    calendar: <><rect x="3" y="5" width="14" height="12" rx="2" /><path d="M3 9h14M7 3v4M13 3v4" /></>,
    help: <><circle cx="10" cy="10" r="7.5" /><path d="M8 8a2 2 0 1 1 3.4 1.4c-.8.6-1.4 1-1.4 2.1M10 14.5v.1" /></>,
    menu: <path d="M4 6h12M4 10h12M4 14h12" />,
    more: <><circle cx="5" cy="10" r="1.2" fill="currentColor" /><circle cx="10" cy="10" r="1.2" fill="currentColor" /><circle cx="15" cy="10" r="1.2" fill="currentColor" /></>,
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] ?? null}
    </svg>
  );
}

function StateGlyph118({ step }: { step: number }) {
  const glyphs: readonly React.ReactNode[] = [
    <circle key="a" cx="10" cy="10" r="7.3" />,
    <React.Fragment key="b"><circle cx="10" cy="10" r="7.3" /><path d="M10 2.7a7.3 7.3 0 0 0 0 14.6Z" fill="currentColor" /></React.Fragment>,
    <path key="c" d="M3 11l4.5 4.5L17 5.5" strokeWidth="2.1" />,
    <React.Fragment key="d"><path d="M2 13V5h10v8H7m5-5h3l3 3v2h-2" /><circle cx="5" cy="14" r="2" /><circle cx="14" cy="14" r="2" /></React.Fragment>,
    <path key="e" d="m2 11 4 4L14 6m-4 7 2 2 7-9" />,
    <React.Fragment key="f"><circle cx="10" cy="10" r="7.5" /><path d="m7 7 6 6m0-6-6 6" /></React.Fragment>,
  ];
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {glyphs[step] ?? null}
    </svg>
  );
}

export type AgendaPared118Props = {
  props: OrdersProps117;
  h: H117;
  today: string;
  anchor: string;
  onAnchorChange: (day: string) => void;
  onOpenOrder: (id: string) => void;
  onCancelOrder?: (id: string) => void;
  onEditDelivery?: (item: AgendaItem117) => void;
  onDetailMode?: (id: string, mode: WallDetailMode118) => void;
  onShowList?: () => void;
  onWallFocus?: (id: string | null) => void;
  restoreFocusId?: string | null;
  query: string;
  onQuery: (value: string) => void;
  mode: string;
  onMode: (value: string) => void;
  exact: string;
  onExact: (value: string) => void;
  menuOpen: boolean;
  onMenuOpen: (open: boolean) => void;
  gestureBridge?: WallGestureBridge118;
};

export function AgendaPared118({
  props,
  h,
  today,
  anchor,
  onAnchorChange,
  onOpenOrder,
  onCancelOrder,
  onEditDelivery,
  onDetailMode,
  onShowList,
  onWallFocus,
  restoreFocusId,
  query,
  onQuery,
  mode,
  onMode,
  exact,
  onExact,
  menuOpen,
  onMenuOpen,
  gestureBridge,
}: AgendaPared118Props): React.ReactElement {
  const styleInfo: WallStyleInfo118 = useWallStyleInfo118();
  const still = useWallReducedMotion118();
  const reduced = still || gestureBridge?.prefersReducedMotion?.() === true;
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [cardMenu, setCardMenu] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<Notice118 | null>(null);
  const [live, setLive] = React.useState('');
  const [pending, setPending] = React.useState<Record<string, PendingDelivery118>>({});
  const pendingRef = React.useRef(pending);
  pendingRef.current = pending;
  const [actionBusy, setActionBusy] = React.useState(false);
  const actionBusyRef = React.useRef(false);
  const [rules, setRules] = React.useState<Rules117 | null>(null);
  const rulesRef = React.useRef<Rules117 | null>(rules);
  rulesRef.current = rules;
  const [changes, setChanges] = React.useState<Record<string, { from: string; to: string }>>({});
  const changesRef = React.useRef(changes);
  changesRef.current = changes;
  const prevStatesRef = React.useRef<Record<string, string>>({});
  const [online, setOnline] = React.useState<boolean>(() => (
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  ));
  const [sheet, setSheet] = React.useState<{ id: string; triggerId: string } | null>(null);
  const [dragView, setDragView] = React.useState<DragView118 | null>(null);
  const [panView, setPanView] = React.useState<PanView118 | null>(null);
  const dragRef = React.useRef<DragState118 | null>(null);
  const panRef = React.useRef<PanState118 | null>(null);
  const edgeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClickRef = React.useRef(false);
  const suppressTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const wallRootRef = React.useRef<HTMLDivElement | null>(null);
  const boardRef = React.useRef<HTMLDivElement | null>(null);
  const helpBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const helpNoteRef = React.useRef<HTMLDivElement | null>(null);
  const weekTitleRef = React.useRef<HTMLHeadingElement | null>(null);
  const menuBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const sheetHeadingRef = React.useRef<HTMLHeadingElement | null>(null);
  const anchorRef = React.useRef(anchor);
  anchorRef.current = anchor;
  const todayRef = React.useRef(today);
  todayRef.current = today;
  const rowsRef = React.useRef(h.rows);
  rowsRef.current = h.rows;
  const openedRef = React.useRef<string | null>(null);
  const scrollReturnRef = React.useRef<{ id: string; scrollTop: number; pageY: number; boardLeft: number } | null>(null);
  const focusAfterRowsRef = React.useRef<string | null>(null);
  const focusAfterNavRef = React.useRef<'today' | null>(null);
  const searchInputRef = React.useRef<HTMLInputElement | null>(null);
  const cardMenuTriggerRef = React.useRef<HTMLElement | null>(null);
  const sheetTriggerRef = React.useRef<HTMLElement | null>(null);
  const edgeAnnounceRef = React.useRef<-1 | 0 | 1>(0);

  const board = buildWall118(h.rows, today, anchor);
  const busy = actionBusy || h.busy;
  const hasPending = Object.keys(pending).length > 0;

  const announce = React.useCallback((message: string): void => {
    setLive(message);
    gestureBridge?.announce?.(message);
  }, [gestureBridge]);

  const setErrorNotice = React.useCallback((message: string): void => {
    setNotice({ text: message, error: true });
    announce(message);
  }, [announce]);

  const syncRules = React.useCallback(async (item?: AgendaItem117): Promise<Rules117 | null> => {
    if (rulesRef.current) return rulesRef.current;
    const sample = item ?? rowsRef.current[0];
    if (!sample) return null;
    try {
      const loaded = await loadRules117(props, sample);
      setRules(loaded);
      rulesRef.current = loaded;
      return loaded;
    } catch {
      return null;
    }
  }, [props]);

  React.useEffect(() => {
    let alive = true;
    const sample = h.rows[0];
    if (!sample) return;
    void loadRules117(props, sample).then((loaded) => {
      if (!alive) return;
      setRules(loaded);
      rulesRef.current = loaded;
    }).catch(() => undefined);
    return () => { alive = false; };
    // Las reglas se leen del taller al abrir y cuando cambia la instantánea de sincronización.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.snapshot, props.ctx]);

  React.useEffect(() => {
    const updateOnline = (): void => {
      setOnline(typeof navigator === 'undefined' ? true : navigator.onLine !== false);
    };
    updateOnline();
    try {
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('online', updateOnline);
        window.addEventListener('offline', updateOnline);
        return () => {
          window.removeEventListener('online', updateOnline);
          window.removeEventListener('offline', updateOnline);
        };
      }
    } catch {
      // Sin ventana se queda en línea.
    }
    return undefined;
  }, []);

  // Detecta cambios de estado confirmados para aplicar la mecánica de post-it elegida en #651.
  React.useEffect(() => {
    const prev = prevStatesRef.current;
    const next: Record<string, string> = {};
    const nextChanges: Record<string, { from: string; to: string }> = {};
    for (const row of h.rows) {
      const id = row.order.id;
      next[id] = row.order.state;
      const old = prev[id];
      if (old !== undefined && old !== row.order.state) nextChanges[id] = { from: old, to: row.order.state };
    }
    prevStatesRef.current = next;
    const prevKeys = Object.keys(changesRef.current);
    const nextKeys = Object.keys(nextChanges);
    if (prevKeys.length !== nextKeys.length || nextKeys.some((key) => changesRef.current[key]?.to !== nextChanges[key]?.to)) {
      setChanges(nextChanges);
    }
  }, [h.rows]);

  // Eventos de foco/retorno: la tarjeta conserva su lugar al volver del detalle.
  React.useEffect(() => {
    if (restoreFocusId) {
      const timer = setTimeout(() => {
        const root = wallRootRef.current;
        if (!root) return;
        const node = findCardFocus118(root, restoreFocusId);
        if (node) focusNode118(node, gestureBridge);
        else focusNode118(weekTitleRef.current, gestureBridge);
      }, 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [restoreFocusId, gestureBridge]);

  React.useEffect(() => {
    if (focusAfterRowsRef.current) {
      const id = focusAfterRowsRef.current;
      const root = wallRootRef.current;
      const node = root ? findCardFocus118(root, id) : null;
      if (node) {
        focusAfterRowsRef.current = null;
        focusNode118(node, gestureBridge);
      }
    }
  }, [h.rows, gestureBridge]);

  React.useEffect(() => {
    if (focusAfterNavRef.current === 'today') {
      focusAfterNavRef.current = null;
      focusNode118(weekTitleRef.current, gestureBridge);
    }
  }, [board.anchor, gestureBridge]);

  React.useEffect(() => {
    const selectedId = h.selected?.order.id ?? null;
    if (selectedId !== null) {
      openedRef.current = selectedId;
      return undefined;
    }
    const id = openedRef.current;
    if (!id) return undefined;
    openedRef.current = null;
    const timer = setTimeout(() => {
      const root = wallRootRef.current;
      if (!root) return;
      const saved = scrollReturnRef.current;
      if (saved && saved.id === id) {
        scrollReturnRef.current = null;
        try {
          const scroller = root.closest('.orders117') as HTMLElement | null;
          if (scroller) scroller.scrollTop = saved.scrollTop;
          else if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, saved.pageY);
        } catch { /* Sin contenedor desplazable. */ }
        if (boardRef.current) {
          try { boardRef.current.scrollLeft = saved.boardLeft; } catch { /* Sin scroll horizontal. */ }
        }
      }
      const node = findCardFocus118(root, id);
      if (node) {
        focusNode118(node, gestureBridge);
        return;
      }
      const first = firstCardFocus118(root);
      if (first) focusNode118(first, gestureBridge);
      else focusNode118(weekTitleRef.current, gestureBridge);
      announce('El pedido ya no está en la pared.');
    }, 0);
    return () => clearTimeout(timer);
  }, [h.selected, h.rows, gestureBridge, announce]);

  React.useEffect(() => {
    if (!sheet) return undefined;
    const timer = setTimeout(() => focusNode118(sheetHeadingRef.current, gestureBridge), 0);
    return () => clearTimeout(timer);
  }, [sheet, gestureBridge]);

  React.useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => focusNode118(searchInputRef.current, gestureBridge), 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [searchOpen, gestureBridge]);

  React.useEffect(() => {
    const ids = Object.keys(pending);
    if (ids.length === 0) return undefined;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const check = async (): Promise<void> => {
      if (cancelled) return;
      let waiting = false;
      const outcomes: Array<{ id: string; entry: PendingDelivery118; ack: Awaited<ReturnType<typeof readEditDeliveryAck117>>; fresh: AgendaItem117 | null }> = [];
      for (const id of ids) {
        if (cancelled) return;
        const entry = pendingRef.current[id];
        if (!entry) continue;
        const ack = await readEditDeliveryAck117(props, id, entry.opId);
        if (cancelled) return;
        if (ack.status === 'pending') {
          waiting = true;
          continue;
        }
        let fresh: AgendaItem117 | null = null;
        if (ack.status === 'acknowledged' && entry.kind === 'move') {
          fresh = await readFreshRowStrict118(props, id);
          if (cancelled) return;
        }
        outcomes.push({ id, entry, ack, fresh });
      }
      if (outcomes.length === 0) {
        if (waiting && !cancelled) timer = setTimeout(() => { void check(); }, 500);
        return;
      }
      const nextPending = { ...pendingRef.current };
      for (const outcome of outcomes) delete nextPending[outcome.id];
      pendingRef.current = nextPending;
      setPending(nextPending);
      for (const outcome of outcomes) {
        const { id, entry, ack, fresh } = outcome;
        if (ack.status === 'stale') {
          setErrorNotice('La sesión o el taller cambiaron. Revisa la entrega vigente en el pedido.');
          h.refresh();
          continue;
        }
        if (ack.status === 'acknowledged') {
          if (entry.kind === 'move') {
            const expectedDate = fresh && fresh.order.deliveryDate === entry.to ? fresh.order.deliveryDate : entry.to;
            const expectedRevision = fresh && fresh.order.deliveryDate === entry.to && typeof fresh.order.revision === 'number'
              ? fresh.order.revision
              : undefined;
            const text = `Entrega de ${entry.who} movida al ${wallLongDate118(entry.to)}.`;
            setNotice({
              text,
              undo: {
                kind: 'delivery', id, from: entry.from, to: entry.to, who: entry.who,
                ackOpId: entry.opId, expectedDate, ...(expectedRevision === undefined ? {} : { expectedRevision }),
              },
            });
            announce(text);
          } else {
            const text = `Entrega de ${entry.who} restaurada al ${wallLongDate118(entry.from)}.`;
            setNotice({ text });
            announce(text);
          }
          focusAfterRowsRef.current = id;
          h.refresh();
          focusCardSoon118(wallRootRef.current, id, gestureBridge);
        } else {
          const text = ack.status === 'conflict'
            ? EDIT_DELIVERY_CONFLICT_NOTICE_117
            : EDIT_DELIVERY_REJECTED_NOTICE_117;
          setErrorNotice(text);
          h.refresh();
        }
      }
      if (waiting && !cancelled) timer = setTimeout(() => { void check(); }, 500);
    };
    void check();
    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
    };
    // Se reanuda con cada cambio de pending, instantánea o conexión; el opId manda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, props.snapshot, online]);

  React.useEffect(() => () => {
    if (edgeTimerRef.current !== null) clearTimeout(edgeTimerRef.current);
    if (suppressTimerRef.current !== null) clearTimeout(suppressTimerRef.current);
  }, []);

  const openOrder = React.useCallback((id: string): void => {
    if (isWallLocked118()) {
      setErrorNotice('El taller está bloqueado. Desbloquea para continuar.');
      return;
    }
    openedRef.current = id;
    try {
      const scroller = wallRootRef.current?.closest('.orders117') as HTMLElement | null;
      scrollReturnRef.current = {
        id,
        scrollTop: scroller && typeof scroller.scrollTop === 'number' ? scroller.scrollTop : 0,
        pageY: typeof window !== 'undefined' && typeof window.scrollY === 'number' ? window.scrollY : 0,
        boardLeft: boardRef.current && typeof boardRef.current.scrollLeft === 'number' ? boardRef.current.scrollLeft : 0,
      };
    } catch {
      scrollReturnRef.current = null;
    }
    onWallFocus?.(id);
    onOpenOrder(id);
  }, [onOpenOrder, onWallFocus, setErrorNotice]);

  const closeCardMenu = React.useCallback((restoreFocus: boolean): void => {
    setCardMenu(null);
    if (restoreFocus) {
      const trigger = cardMenuTriggerRef.current;
      if (trigger && trigger.isConnected !== false) focusNode118(trigger, gestureBridge);
    }
  }, [gestureBridge]);

  const closeHelp = React.useCallback((restoreFocus: boolean): void => {
    setHelpOpen(false);
    if (restoreFocus) focusNode118(helpBtnRef.current, gestureBridge);
  }, [gestureBridge]);

  const closeSheet = React.useCallback((restoreFocus: boolean): void => {
    setSheet(null);
    if (restoreFocus) {
      const trigger = sheetTriggerRef.current;
      if (trigger && trigger.isConnected !== false) focusNode118(trigger, gestureBridge);
      else focusNode118(menuBtnRef.current, gestureBridge);
    }
  }, [gestureBridge]);

  const goWeek = (delta: number): void => {
    if (isWallLocked118()) return;
    const next = shiftWallWeek118(anchor, delta, today);
    if (next === anchor) {
      announce(delta < 0 ? 'Ya estás en la semana de hoy.' : 'No hay más semanas.');
      return;
    }
    onAnchorChange(next);
    announce(next === today ? 'Semana de hoy.' : `Semana desde el ${wallLongDate118(next)}.`);
  };

  const goToday = (): void => {
    if (isWallLocked118()) return;
    onAnchorChange(today);
    focusAfterNavRef.current = 'today';
    announce('Semana de hoy.');
  };

  const handleApplyResult = (result: Awaited<ReturnType<typeof applyOrder117>>, row: AgendaItem117, day: string, kind: 'move' | 'undo'): void => {
    const who = row.meta.buyer || 'Cliente';
    if (isEditDeliveryQueued117(result)) {
      const entry: PendingDelivery118 = {
        opId: result.opId,
        orderId: row.order.id,
        from: row.order.deliveryDate,
        to: day,
        who,
        kind,
      };
      const next = { ...pendingRef.current, [row.order.id]: entry };
      pendingRef.current = next;
      setPending(next);
      const text = online ? EDIT_DELIVERY_PENDING_NOTICE_117 : EDIT_DELIVERY_OFFLINE_NOTICE_117;
      setNotice({ text });
      announce(text);
      return;
    }
    if (kind === 'move') {
      const effectiveDate = result.order.deliveryDate || day;
      const expectedRevision = typeof result.order.revision === 'number' ? result.order.revision : undefined;
      const text = `Entrega de ${who} movida al ${wallLongDate118(day)}.`;
      setNotice({
        text,
        undo: {
          kind: 'delivery', id: row.order.id, from: row.order.deliveryDate, to: day, who,
          expectedDate: effectiveDate,
          ...(expectedRevision === undefined ? {} : { expectedRevision }),
        },
      });
      announce(text);
    } else {
      const text = `Entrega de ${who} restaurada al ${wallLongDate118(day)}.`;
      setNotice({ text });
      announce(text);
    }
    focusAfterRowsRef.current = row.order.id;
    h.refresh();
    focusCardSoon118(wallRootRef.current, row.order.id, gestureBridge);
  };

  const moveDeliveryDay = async (row: AgendaItem117, day: string): Promise<void> => {
    if (isWallLocked118()) {
      setErrorNotice('El taller está bloqueado. Desbloquea para continuar.');
      return;
    }
    if (actionBusyRef.current) return;
    if (!permissionOk118(props)) {
      setErrorNotice(NO_PEDIDOS_PERMISSION117);
      return;
    }
    if (!sessionOk118(props)) {
      setErrorNotice('La sesión cambió. Revisa el pedido y vuelve a intentarlo.');
      return;
    }
    if (pendingRef.current[row.order.id]) {
      setErrorNotice('Ya hay un cambio de entrega esperando confirmación.');
      return;
    }
    actionBusyRef.current = true;
    setActionBusy(true);
    try {
      const activeRules = await syncRules(row);
      const now = nowISO118(props);
      const plan = planWallDelivery118(row, day, today, activeRules, now);
      if (!plan.ok) {
        if (plan.reason) setErrorNotice(plan.reason);
        return;
      }
      const result = await applyOrder117(props, row, plan.action);
      handleApplyResult(result, row, plan.day, 'move');
    } catch (cause) {
      setErrorNotice(cause instanceof Error && cause.message ? cause.message : 'No se pudo guardar la entrega.');
      h.refresh();
    } finally {
      actionBusyRef.current = false;
      setActionBusy(false);
    }
  };

  const undoDelivery = async (undo: Extract<Undo118, { kind: 'delivery' }>): Promise<void> => {
    if (isWallLocked118()) {
      setErrorNotice('El taller está bloqueado. Desbloquea para continuar.');
      return;
    }
    if (actionBusyRef.current) return;
    if (!permissionOk118(props)) {
      setErrorNotice(NO_PEDIDOS_PERMISSION117);
      return;
    }
    if (!sessionOk118(props)) {
      setErrorNotice('La sesión cambió. Revisa el pedido y vuelve a intentarlo.');
      return;
    }
    actionBusyRef.current = true;
    setActionBusy(true);
    try {
      const freshReceipt = await readFreshReceipt118(props, undo.id);
      if (cancelledSession118(props)) {
        setErrorNotice('La sesión cambió. Revisa el pedido y vuelve a intentarlo.');
        return;
      }
      if (!freshReceipt) {
        setErrorNotice('No se pudo revisar el pedido para deshacer. Revisa la fecha vigente.');
        h.refresh();
        return;
      }
      const fresh = freshReceipt.row;
      const raw = freshReceipt.raw;
      const receiptOk = checkWallUndoReceipt118(undo, {
        date: fresh.order.deliveryDate,
        revision: fresh.order.revision,
        lastOpId: raw ? raw.lastOpId : null,
        deleted: raw === null || raw.deleted === true,
      });
      if (!receiptOk) {
        setErrorNotice('No se deshizo: la entrega cambió en otra sesión. Revisa la fecha vigente.');
        h.refresh();
        return;
      }
      if (fresh.blocked) {
        setErrorNotice('Este pedido está bloqueado.');
        return;
      }
      if (fresh.reloading) {
        setErrorNotice('Espera a que termine de guardarse este pedido.');
        return;
      }
      const activeRules = await syncRules(fresh);
      const plan = planWallDelivery118(
        fresh,
        undo.from,
        today,
        activeRules,
        nowISO118(props),
        { reason: 'Deshacer cambio de entrega', restorePast: { originalDate: undo.from } },
      );
      if (!plan.ok) {
        if (plan.reason) setErrorNotice(plan.reason);
        return;
      }
      const result = await applyOrder117(props, fresh, plan.action);
      handleApplyResult(result, fresh, plan.day, 'undo');
    } catch (cause) {
      setErrorNotice(cause instanceof Error && cause.message ? cause.message : 'No se pudo deshacer el cambio de entrega.');
      h.refresh();
    } finally {
      actionBusyRef.current = false;
      setActionBusy(false);
    }
  };

  const advanceRow = async (row: AgendaItem117, plan: ReturnType<typeof wallAdvancePlan118>): Promise<void> => {
    if (isWallLocked118()) {
      setErrorNotice('El taller está bloqueado. Desbloquea para continuar.');
      return;
    }
    if (plan.kind === 'blocked' || plan.kind === 'closed') return;
    if (plan.kind === 'detail') {
      if (onDetailMode) {
        openedRef.current = row.order.id;
        onDetailMode(row.order.id, plan.mode);
      } else {
        openOrder(row.order.id);
      }
      return;
    }
    if (actionBusyRef.current) return;
    if (!permissionOk118(props)) {
      setErrorNotice(NO_PEDIDOS_PERMISSION117);
      return;
    }
    if (!sessionOk118(props)) {
      setErrorNotice('La sesión cambió. Revisa el pedido y vuelve a intentarlo.');
      return;
    }
    actionBusyRef.current = true;
    setActionBusy(true);
    try {
      const who = row.meta.buyer || 'Cliente';
      await applyOrder117(props, row, { kind: plan.action });
      const text = `${who}: ${plan.nextWord}.`;
      setNotice({ text });
      announce(text);
      focusAfterRowsRef.current = row.order.id;
      h.refresh();
      focusCardSoon118(wallRootRef.current, row.order.id, gestureBridge);
    } catch (cause) {
      setErrorNotice(cause instanceof Error && cause.message ? cause.message : 'No se pudo avanzar el pedido.');
      h.refresh();
    } finally {
      actionBusyRef.current = false;
      setActionBusy(false);
    }
  };

  const archiveRow = async (row: AgendaItem117): Promise<void> => {
    if (isWallLocked118()) {
      setErrorNotice('El taller está bloqueado. Desbloquea para continuar.');
      return;
    }
    if (actionBusyRef.current) return;
    if (!permissionOk118(props)) {
      setErrorNotice(NO_PEDIDOS_PERMISSION117);
      return;
    }
    if (!canArchiveWall118(row)) {
      setErrorNotice('Solo un pedido entregado se puede archivar.');
      return;
    }
    actionBusyRef.current = true;
    setActionBusy(true);
    try {
      const who = row.meta.buyer || 'Cliente';
      const done = await props.mutate(async (deps, live) => {
        await archiveOrder118(deps, () => (live ? live() : props.current()), row.order.id, true);
        return true;
      });
      if (done !== true) throw new Error('No se pudo archivar el pedido.');
      let expectedArchivedAt = nowISO118(props);
      let expectedRevision: number | undefined;
      try {
        const store = props.port.deps.store as { getRecord?: (entity: 'orderMarks118', id: string) => Promise<LocalRecord | null> };
        const mark = typeof store.getRecord === 'function' ? await store.getRecord('orderMarks118', row.order.id) : null;
        if (mark && !mark.deleted && typeof mark.fields.archivedAt118 === 'string') {
          expectedArchivedAt = mark.fields.archivedAt118;
          if (typeof mark.revision === 'number') expectedRevision = mark.revision;
        }
      } catch {
        // Se conserva el instante del escritor como acuse mínimo; el deshacer comprobará la marca vigente.
      }
      const text = `${who}: archivado. Ya no sale en la Agenda.`;
      setNotice({
        text,
        undo: {
          kind: 'archive', id: row.order.id, who, expectedArchivedAt,
          ...(expectedRevision === undefined ? {} : { expectedRevision }),
        },
      });
      announce(text);
      focusAfterRowsRef.current = null;
      h.refresh();
      const timer = setTimeout(() => {
        const root = wallRootRef.current;
        if (!root) return;
        if (!findCardFocus118(root, row.order.id)) focusNode118(weekTitleRef.current, gestureBridge);
      }, 0);
      void timer;
    } catch (cause) {
      setErrorNotice(cause instanceof Error && cause.message ? cause.message : 'No se pudo archivar el pedido.');
      h.refresh();
    } finally {
      actionBusyRef.current = false;
      setActionBusy(false);
    }
  };

  const unarchiveRow = async (undo: Extract<Undo118, { kind: 'archive' }>): Promise<void> => {
    if (isWallLocked118()) {
      setErrorNotice('El taller está bloqueado. Desbloquea para continuar.');
      return;
    }
    if (actionBusyRef.current) return;
    if (!permissionOk118(props)) {
      setErrorNotice(NO_PEDIDOS_PERMISSION117);
      return;
    }
    const { id, who } = undo;
    actionBusyRef.current = true;
    setActionBusy(true);
    try {
      let mark: LocalRecord | null = null;
      try {
        const store = props.port.deps.store as { getRecord?: (entity: 'orderMarks118', id: string) => Promise<LocalRecord | null> };
        if (typeof store.getRecord === 'function') mark = await store.getRecord('orderMarks118', id);
      } catch {
        mark = null;
      }
      if (!checkWallArchiveUndo118(undo, mark === null ? null : {
        archivedAt: mark.fields.archivedAt118 ?? null,
        revision: mark.revision,
        deleted: mark.deleted,
      })) {
        setErrorNotice('No se deshizo: el archivo cambió en otra sesión. Revisa Mis pedidos.');
        h.refresh();
        return;
      }
      const done = await props.mutate(async (deps, live) => {
        await unarchiveOrder118(deps, () => (live ? live() : props.current()), id);
        return true;
      });
      if (done !== true) throw new Error('No se pudo devolver el pedido a la Agenda.');
      const text = `Pedido de ${who} de vuelta en la Agenda.`;
      setNotice({ text });
      announce(text);
      focusAfterRowsRef.current = id;
      h.refresh();
      focusCardSoon118(wallRootRef.current, id, gestureBridge);
    } catch (cause) {
      setErrorNotice(cause instanceof Error && cause.message ? cause.message : 'No se pudo devolver el pedido a la Agenda.');
      h.refresh();
    } finally {
      actionBusyRef.current = false;
      setActionBusy(false);
    }
  };

  const runUndo = (undo: Undo118): void => {
    if (actionBusyRef.current) return;
    if (undo.kind === 'delivery') {
      void undoDelivery(undo);
      return;
    }
    void unarchiveRow(undo);
  };

  const triggerCancel = (row: AgendaItem117): void => {
    if (isWallLocked118()) {
      setErrorNotice('El taller está bloqueado. Desbloquea para continuar.');
      return;
    }
    if (!permissionOk118(props)) {
      setErrorNotice(NO_PEDIDOS_PERMISSION117);
      return;
    }
    if (onCancelOrder) onCancelOrder(row.order.id);
    else openOrder(row.order.id);
  };

  const openSheet = (row: AgendaItem117, trigger: HTMLElement | null): void => {
    if (isWallLocked118()) {
      setErrorNotice('El taller está bloqueado. Desbloquea para continuar.');
      return;
    }
    if (!canMoveDelivery118(row)) return;
    if (!permissionOk118(props)) {
      setErrorNotice(NO_PEDIDOS_PERMISSION117);
      return;
    }
    sheetTriggerRef.current = trigger;
    void syncRules(row);
    setSheet({ id: row.order.id, triggerId: row.order.id });
  };

  const clearEdgeTimer = (): void => {
    if (edgeTimerRef.current !== null) {
      clearTimeout(edgeTimerRef.current);
      edgeTimerRef.current = null;
    }
  };

  const dragSnapshot = (g: DragState118): DragView118 => ({
    id: g.row.order.id,
    left: g.x - g.offsetX,
    top: g.y - g.offsetY,
    width: g.width,
    row: g.row,
    overDay: g.overDay,
    overReason: g.overReason,
    overZone: g.overZone,
    edge: g.edge,
  });

  const resolveDragHover = (g: DragState118, x: number, y: number): void => {
    let target: Element | null = null;
    try {
      if (typeof document !== 'undefined' && typeof document.elementFromPoint === 'function') {
        target = document.elementFromPoint(x, y);
      }
    } catch {
      target = null;
    }
    const dropEl = closest118(target, '[data-wall-drop]');
    const dropKind = dropEl?.getAttribute('data-wall-drop');
    if (dropKind === 'basket' && canCancelWall118(g.row)) {
      g.overZone = 'basket';
      g.overDay = null;
      g.overReason = '';
      return;
    }
    if (dropKind === 'archive' && g.row.order.state === 'entregado') {
      g.overZone = 'archive';
      g.overDay = null;
      g.overReason = '';
      return;
    }
    g.overZone = null;
    const col = closest118(target, '[data-wall-day]');
    const day = col?.getAttribute('data-wall-day') ?? null;
    if (!day || !canMoveDelivery118(g.row)) {
      g.overDay = null;
      g.overReason = '';
      return;
    }
    g.overDay = day;
    if (day === g.row.order.deliveryDate) {
      g.overReason = '';
      return;
    }
    const plan = planWallDelivery118(g.row, day, todayRef.current, rulesRef.current, nowISO118(props));
    g.overReason = plan.ok ? '' : plan.reason;
  };

  const handleEdge = (g: DragState118, x: number): void => {
    const boardEl = boardRef.current;
    if (!boardEl) return;
    let rect: { left: number; right: number } = { left: 0, right: 0 };
    try {
      const r = boardEl.getBoundingClientRect();
      rect = { left: r.left, right: r.right };
    } catch {
      rect = { left: 0, right: 0 };
    }
    const decision = wallEdgeDecision118({
      x,
      rect,
      innerWidth: typeof window !== 'undefined' && Number.isFinite(window.innerWidth) ? window.innerWidth : undefined,
      scrollLeft: boardEl.scrollLeft ?? 0,
      clientWidth: boardEl.clientWidth ?? 0,
      scrollWidth: boardEl.scrollWidth ?? 0,
      anchor: anchorRef.current,
      today: todayRef.current,
    });
    if (decision.scrollDir !== 0) {
      try { boardEl.scrollLeft = (boardEl.scrollLeft ?? 0) + edgeScrollStep118(decision.scrollDir); } catch { /* sin scroll */ }
    }
    if (decision.edge === 0) {
      if (g.edge !== 0) {
        clearEdgeTimer();
        g.edge = 0;
        g.edgeArmed = true;
        if (edgeAnnounceRef.current !== 0) {
          edgeAnnounceRef.current = 0;
        }
      } else if (!g.overZone) {
        g.edgeArmed = true;
      }
      return;
    }
    if (!g.edgeArmed && g.edge === decision.edge) return;
    if (g.edge !== decision.edge) {
      clearEdgeTimer();
      g.edge = decision.edge;
      g.edgeArmed = true;
      if (edgeAnnounceRef.current !== decision.edge) {
        edgeAnnounceRef.current = decision.edge;
        announce(decision.edge > 0 ? 'Semana siguiente' : 'Semana anterior');
      }
      edgeTimerRef.current = setTimeout(() => {
        const current = dragRef.current;
        if (!current || !current.on || current !== g || current.edge !== decision.edge || !current.edgeArmed) return;
        const next = shiftWallWeek118(anchorRef.current, decision.edge, todayRef.current);
        current.edge = 0;
        current.edgeArmed = false;
        current.overDay = null;
        current.overReason = '';
        clearEdgeTimer();
        if (next === anchorRef.current) return;
        onAnchorChange(next);
        announce(next === todayRef.current ? 'Semana de hoy.' : `Semana desde el ${wallLongDate118(next)}.`);
        setDragView(dragSnapshot(current));
      }, WALL_THRESHOLDS_118.edgeHoldMs);
    }
  };

  const startCardDrag = (event: React.PointerEvent<HTMLElement>, row: AgendaItem117): void => {
    if (isWallLocked118()) return;
    if (!isWallPrimaryPointer118(event, gestureBridge)) return;
    if (closest118(event.target, '.pw118-card-menu-btn,.pw118-cardmenu')) return;
    if (!canMoveDelivery118(row) && !canArchiveWall118(row)) return;
    if (pendingRef.current[row.order.id]) return;
    if (actionBusyRef.current || cardMenu !== null) return;
    dragRef.current = {
      row,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      touch: event.pointerType === 'touch',
      on: false,
      el: event.currentTarget,
      offsetX: 0,
      offsetY: 0,
      width: 240,
      x: event.clientX,
      y: event.clientY,
      overDay: null,
      overReason: '',
      overZone: null,
      edge: 0,
      edgeArmed: false,
      scrollDir: 0,
    };
    void syncRules(row);
  };

  const startBoardPan = (event: React.PointerEvent<HTMLElement>): void => {
    if (isWallLocked118()) return;
    if (dragRef.current || !isWallPrimaryPointer118(event, gestureBridge)) return;
    if (closest118(event.target, '.pw118-card,button,a,input,select,textarea,label,summary')) return;
    const el = event.currentTarget;
    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScroll: el.scrollLeft ?? 0,
      on: false,
      el,
      ready: 0,
      lastReady: 0,
      lastTranslate: 0,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (isWallLocked118()) {
      const lockedDrag = dragRef.current;
      if (lockedDrag && lockedDrag.on && event.pointerId === lockedDrag.pointerId) finishDrag(lockedDrag, true);
      else if (panRef.current && panRef.current.on && event.pointerId === panRef.current.pointerId) finishPan(true);
      return;
    }
    const g = dragRef.current;
    if (g && event.pointerId === g.pointerId) {
      if (g.on && event.buttons === 0) {
        finishDrag(g, true);
        return;
      }
      g.x = event.clientX;
      g.y = event.clientY;
      if (!g.on) {
        const state = cardDragStart118({
          dx: event.clientX - g.startX,
          dy: event.clientY - g.startY,
          touch: g.touch,
        });
        if (state === 'idle') return;
        if (state === 'cancel') {
          dragRef.current = null;
          return;
        }
        g.on = true;
        try {
          const rect = g.el?.getBoundingClientRect?.();
          if (rect) {
            g.offsetX = g.startX - rect.left;
            g.offsetY = g.startY - rect.top;
            g.width = rect.width || 240;
          }
        } catch {
          g.offsetX = 24;
          g.offsetY = 24;
        }
        try { g.el?.setPointerCapture?.(g.pointerId); } catch { /* Sin captura */ }
        setCardMenu(null);
      }
      if (event.cancelable) event.preventDefault();
      resolveDragHover(g, event.clientX, event.clientY);
      handleEdge(g, event.clientX);
      setDragView(dragSnapshot(g));
      return;
    }
    const p = panRef.current;
    if (p && event.pointerId === p.pointerId) {
      const dx = event.clientX - p.startX;
      const dy = event.clientY - p.startY;
      if (!p.on) {
        const state = wallPanStart118({ dx, dy });
        if (state === 'idle') return;
        if (state === 'cancel') {
          panRef.current = null;
          return;
        }
        p.on = true;
        try { p.el?.setPointerCapture?.(p.pointerId); } catch { /* Sin captura */ }
        setPanView({ on: true, ready: 0 });
        announce('Cambiando de semana');
      }
      if (event.cancelable) event.preventDefault();
      const el = p.el;
      const max = el ? Math.max(0, (el.scrollWidth ?? 0) - (el.clientWidth ?? 0)) : 0;
      const metrics = wallPanMetrics118({
        startScroll: p.startScroll,
        dx,
        maxScroll: max,
        canBack: anchorRef.current > todayRef.current,
      });
      if (el) {
        try { el.scrollLeft = metrics.scrollLeft; } catch { /* sin scroll */ }
        if (!reduced) {
          try { (el.style as unknown as Record<string, string>).translate = `${metrics.translate.toFixed(1)}px 0`; } catch { /* sin estilo */ }
        }
      }
      p.ready = metrics.ready;
      p.lastTranslate = metrics.translate;
      if (metrics.ready !== p.lastReady) {
        p.lastReady = metrics.ready;
        setPanView({ on: true, ready: metrics.ready });
        if (metrics.ready !== 0) announce(metrics.ready > 0 ? 'Semana siguiente' : 'Semana anterior');
      }
    }
  };

  const suppressNextClick = (): void => {
    suppressClickRef.current = true;
    if (suppressTimerRef.current !== null) clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 0);
  };

  const finishDrag = (g: DragState118, cancel: boolean): void => {
    clearEdgeTimer();
    if (g.edge !== 0) {
      g.edge = 0;
      edgeAnnounceRef.current = 0;
    }
    dragRef.current = null;
    setDragView(null);
    if (!g.on) return;
    suppressNextClick();
    const row = g.row;
    if (cancel) {
      announce('Movimiento cancelado.');
      return;
    }
    if (g.overZone === 'basket') {
      if (canCancelWall118(row)) triggerCancel(row);
      return;
    }
    if (g.overZone === 'archive') {
      if (row.order.state === 'entregado') void archiveRow(row);
      return;
    }
    if (!g.overDay || g.overDay === row.order.deliveryDate) return;
    if (g.overReason) {
      setErrorNotice(g.overReason);
      return;
    }
    void moveDeliveryDay(row, g.overDay);
  };

  const finishPan = (cancel: boolean): void => {
    const p = panRef.current;
    if (!p) return;
    panRef.current = null;
    setPanView(null);
    if (!p.on) return;
    suppressNextClick();
    const el = p.el;
    if (el) {
      try { (el.style as unknown as Record<string, string>).translate = ''; } catch { /* sin estilo */ }
    }
    const ready = cancel ? 0 : p.ready;
    if (ready === 0) {
      if (!reduced && el && typeof (el as unknown as { animate?: unknown }).animate === 'function') {
        try {
          (el as unknown as HTMLElement).animate(
            [{ translate: `${p.lastTranslate}px 0` }, { translate: '0 0' }],
            { duration: 240, easing: 'cubic-bezier(.23,1,.32,1)' },
          );
        } catch {
          // Sin animación de retorno.
        }
      }
      if (cancel) announce('Cambio de semana cancelado.');
      return;
    }
    const next = shiftWallWeek118(anchorRef.current, ready, todayRef.current);
    if (next === anchorRef.current) {
      announce('Ya estás en la semana de hoy.');
      return;
    }
    onAnchorChange(next);
    announce(next === todayRef.current ? 'Semana de hoy.' : `Semana desde el ${wallLongDate118(next)}.`);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>): void => {
    const g = dragRef.current;
    if (g && event.pointerId === g.pointerId) {
      finishDrag(g, false);
      return;
    }
    const p = panRef.current;
    if (p && event.pointerId === p.pointerId) finishPan(false);
  };

  const handlePointerCancel = (event: React.PointerEvent<HTMLDivElement>): void => {
    const g = dragRef.current;
    if (g && event.pointerId === g.pointerId) {
      finishDrag(g, true);
      return;
    }
    const p = panRef.current;
    if (p && event.pointerId === p.pointerId) finishPan(true);
  };

  const handleLostPointerCapture = (event: React.PointerEvent<HTMLDivElement>): void => {
    const g = dragRef.current;
    if (g && g.on && event.pointerId === g.pointerId) {
      finishDrag(g, true);
      return;
    }
    const p = panRef.current;
    if (p && p.on && event.pointerId === p.pointerId) finishPan(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (isWallCancelKey118(event, gestureBridge)) {
      const g = dragRef.current;
      if (g && g.on) {
        event.preventDefault();
        event.stopPropagation();
        finishDrag(g, true);
        return;
      }
      if (panRef.current && panRef.current.on) {
        event.preventDefault();
        event.stopPropagation();
        finishPan(true);
        return;
      }
      if (sheet) {
        event.preventDefault();
        event.stopPropagation();
        closeSheet(true);
        return;
      }
      if (cardMenu !== null) {
        event.preventDefault();
        event.stopPropagation();
        closeCardMenu(true);
        return;
      }
      if (helpOpen) {
        event.preventDefault();
        event.stopPropagation();
        closeHelp(true);
        return;
      }
      if (menuOpen) {
        event.preventDefault();
        event.stopPropagation();
        onMenuOpen(false);
        focusNode118(menuBtnRef.current, gestureBridge);
      }
    }
  };

  const handleWallPointerDownCapture = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (cardMenu !== null && !closest118(event.target, '.pw118-cardmenu,.pw118-card-menu-btn')) {
      setCardMenu(null);
    }
    if (helpOpen && !closest118(event.target, '.pw118-help,.pw118-helpbtn')) {
      setHelpOpen(false);
    }
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>): void => {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  };

  const cardFace = (row: AgendaItem117, isLate: boolean, mechanism: WallStyleInfo118['mechanism']): React.ReactNode => {
    const info = wallStateInfo118(row.order.state);
    const delivered = row.order.state === 'entregado';
    const who = row.meta.buyer || 'Cliente';
    const product = row.order.description || 'Ramo';
    const addr = row.order.modality === 'envio' ? (row.meta.zone ? `${row.meta.zone} · a domicilio` : 'A domicilio') : 'Recoge en tienda';
    const job = row.meta.job;
    const sub = [job, product].filter(Boolean).join(' · ');
    const turn = row.turn || row.order.deliveryTime || '';
    const hour = !turn || turn === '00:00' ? 'Sin hora' : turn;
    const when = isLate
      ? `${row.order.deliveryDate === addWallDays118(today, -1) ? 'Ayer' : wallDayShort118(row.order.deliveryDate)} · ${hour}`
      : hour;
    const rest = row.balance;
    const payText = rest > 0 ? `Resta ${money117(rest)}` : rest < 0 ? `Pagado de más ${money117(-rest)}` : 'Pagado';
    const stepsInfo = wallSteps118(row);
    const preview = changes[row.order.id] ?? null;
    const was = preview ? (preview.from === 'cancelado' ? stepsInfo.steps.length : stepsInfo.steps.indexOf(wallStateInfo118(preview.from).word)) : stepsInfo.cur;
    const boxes = row.order.state === 'cancelado' ? null : (
      <span className="pw118-steps" aria-hidden="true">
        {stepsInfo.steps.map((stepName, index) => {
          const on = index <= stepsInfo.cur;
          const gain = preview !== null && index <= stepsInfo.cur && index > was;
          const lose = preview !== null && index > stepsInfo.cur && index <= was;
          return <i key={stepName} className={[on ? 'on' : '', gain ? 'gain' : '', lose ? 'lose' : ''].filter(Boolean).join(' ')} />;
        })}
      </span>
    );
    const pila = mechanism === 'encima' && row.order.state !== 'cancelado'
      ? (
        <span className="pw118-pila" aria-hidden="true">
          {stepsInfo.steps.slice(0, Math.max(0, stepsInfo.cur)).reverse().map((stepName, index) => (
            <i
              key={stepName}
              style={{
                marginLeft: `-${(index + 1)}px`,
                marginTop: `${3.5 * (index + 1)}px`,
                background: `var(--pp${wallStateInfo118(stepName).step})`,
              }}
            />
          ))}
        </span>
      )
      : null;
    const arch = styleInfo.style === 'foto' ? (
      <span className="pw118-card-arch" aria-hidden="true">
        {row.photoKey ? <OrderPhoto117 photos={props.photos} item={row} className="pw118-photo" /> : <Icon118 name="flower" />}
      </span>
    ) : null;
    return (
      <>
        {pila}
        {mechanism === 'gis' ? <span className="pw118-gis-raya" aria-hidden="true" /> : null}
        {arch}
        <span className="pw118-card-top">
          <span className="pw118-card-hr">{when}</span>
          <span className="pw118-card-state"><StateGlyph118 step={info.step} />{info.word}</span>
        </span>
        <span className="pw118-card-who">{who}</span>
        <span className="pw118-card-ramo">{sub}</span>
        <span className="pw118-card-meta">{addr}{row.order.folio ? ` · ${row.order.folio}` : ''}</span>
        {row.blocked ? <span className="pw118-card-meta">Pedido bloqueado · requiere revisión</span> : null}
        {pending[row.order.id] ? <span className="pw118-card-meta" role="status">Guardando entrega…</span> : null}
        <span className="pw118-card-pie">
          {boxes}
          <span className={`pw118-money${rest <= 0 && !delivered ? ' is-paid' : ''}`}>{payText}</span>
        </span>
      </>
    );
  };

  const renderCard = (row: AgendaItem117, isLate: boolean): React.ReactNode => {
    const id = row.order.id;
    const info = wallStateInfo118(row.order.state);
    const delivered = row.order.state === 'entregado';
    const who = row.meta.buyer || 'Cliente';
    const product = row.order.description || 'Ramo';
    const turn = row.turn || row.order.deliveryTime || '';
    const hour = !turn || turn === '00:00' ? 'Sin hora' : turn;
    const when = isLate
      ? `${row.order.deliveryDate === addWallDays118(today, -1) ? 'Ayer' : wallDayShort118(row.order.deliveryDate)} · ${hour}`
      : hour;
    const payText = row.balance > 0 ? `resta ${money117(row.balance)}` : row.balance < 0 ? `pagado de más ${money117(-row.balance)}` : 'pagado';
    const menuOpenForCard = cardMenu === id;
    const rowPending = Boolean(pending[id]);
    const locked = busy || rowPending;
    const preview = changes[id] ?? null;
    const mechanism = styleInfo.mechanism;
    const className = [
      'pw118-card',
      `st${info.step}`,
      delivered ? 'is-done' : '',
      rowPending ? 'is-pending' : '',
      menuOpenForCard ? 'has-menu' : '',
      preview ? 'pw118-chg' : '',
      preview ? `pw118-chg-${mechanism}` : '',
      mechanism === 'encima' && wallSteps118(row).cur > 0 ? 'pila' : '',
      dragView?.id === id ? 'pw118-hueco' : '',
    ].filter(Boolean).join(' ');
    const plan = wallAdvancePlan118(row);
    const canEdit = canMoveDelivery118(row);
    const canCancel = canCancelWall118(row);
    const canArchive = canArchiveWall118(row);
    const canOpen = !h.busy;
    return (
      <article
        key={id}
        className={className}
        data-testid="wall-card"
        data-wall-card-id={id}
        data-state={row.order.state}
        data-change={preview ? `${preview.from}->${preview.to}` : undefined}
        data-change-mechanism={mechanism}
        style={{ rotate: `${tiltOf118(id)}deg` }}
        onPointerDown={(event) => startCardDrag(event, row)}
      >
        <button
          type="button"
          className="pw118-card-open"
          data-testid="wall-card-open"
          data-wall-open-id={id}
          disabled={!canOpen}
          aria-label={`${who}, ${product}, ${isLate ? 'atrasado, ' : ''}${when}, ${info.word}, ${payText}`}
          onFocus={() => onWallFocus?.(id)}
          onClick={(event) => {
            if (suppressClickRef.current) {
              event.preventDefault();
              event.stopPropagation();
              suppressClickRef.current = false;
              return;
            }
            openOrder(id);
          }}
        >
          {cardFace(row, isLate, mechanism)}
        </button>
        <button
          type="button"
          className="pw118-card-menu-btn"
          data-testid="wall-card-menu"
          data-wall-menu-btn={id}
          aria-label={`Acciones del pedido de ${who}`}
          aria-haspopup="menu"
          aria-expanded={menuOpenForCard}
          aria-controls={`wall-cardmenu-${id}`}
          disabled={h.busy}
          onClick={(event) => {
            event.stopPropagation();
            cardMenuTriggerRef.current = event.currentTarget;
            if (menuOpenForCard) setCardMenu(null);
            else setCardMenu(id);
          }}
        >
          <Icon118 name="more" />
        </button>
        {menuOpenForCard ? (
          <div
            id={`wall-cardmenu-${id}`}
            className="pw118-cardmenu"
            role="menu"
            aria-label={`Acciones del pedido de ${who}`}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                closeCardMenu(true);
              }
            }}
          >
            <button
              type="button"
              role="menuitem"
              data-testid="wall-action-open"
              disabled={h.busy}
              onClick={() => { closeCardMenu(false); openOrder(id); }}
            >
              Abrir
            </button>
            {!delivered ? (
              <>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="wall-action-advance"
                  disabled={locked || plan.kind === 'blocked' || plan.kind === 'closed'}
                  onClick={() => { closeCardMenu(false); void advanceRow(row, plan); }}
                >
                  {plan.kind === 'detail' && plan.mode === 'settle'
                    ? 'Cobrar y entregar'
                    : plan.kind === 'detail' && plan.mode === 'pay'
                      ? 'Cobrar'
                      : plan.kind === 'detail' && plan.mode === 'deliver'
                        ? 'Entregar'
                        : plan.kind === 'detail'
                          ? 'Confirmar en el pedido'
                          : 'Avanzar'}
                </button>
                {canEdit ? (
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="wall-action-change"
                    disabled={locked}
                    onClick={() => {
                      const trigger = cardMenuTriggerRef.current;
                      closeCardMenu(false);
                      openSheet(row, trigger);
                    }}
                  >
                    Cambiar entrega
                  </button>
                ) : null}
                {canCancel ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="pw118-danger"
                    data-testid="wall-action-cancel"
                    disabled={locked}
                    onClick={() => { closeCardMenu(false); triggerCancel(row); }}
                  >
                    Cancelar
                  </button>
                ) : null}
              </>
            ) : (
              <button
                type="button"
                role="menuitem"
                data-testid="wall-action-archive"
                disabled={locked || !canArchive}
                onClick={() => { closeCardMenu(false); void archiveRow(row); }}
              >
                Archivar
              </button>
            )}
            {row.blocked ? <small>Pedido bloqueado: resuélvelo en Guardado para continuar.</small> : null}
            {rowPending ? <small>Guardando entrega… espera la confirmación.</small> : null}
          </div>
        ) : null}
      </article>
    );
  };

  const renderColumn = (col: WallDay118): React.ReactNode => {
    const colId = col.isLate ? 'pw118-late-title' : `pw118-col-${col.day}`;
    const isOver = dragView?.overDay === col.day && !col.isLate;
    const isNo = isOver && Boolean(dragView?.overReason);
    const title = col.isLate ? 'Atrasados' : wallDayTitle118(col.day, today);
    const sub = col.isLate
      ? (col.count === 1 ? 'debió entregarse' : 'debieron entregarse')
      : wallDayShort118(col.day);
    const statesLabel = col.states.map((entry) => `${entry.count} ${entry.word.toLowerCase()}`).join(', ');
    return (
      <section
        key={col.key}
        className={`pw118-col${col.isLate ? ' is-late' : ''}${col.isToday ? ' is-today' : ''}${isOver ? ' is-over' : ''}${isNo ? ' is-no' : ''}`}
        data-wall-day={col.isLate ? undefined : col.day}
        aria-labelledby={colId}
      >
        <div className="pw118-colhead">
          <h2 id={colId}>{title}</h2>
          <small>{sub}</small>
          {!col.isLate && col.count > 0 ? (
            <span className="pw118-count" aria-label={col.count === 1 ? '1 pedido' : `${col.count} pedidos`}>{col.count}</span>
          ) : null}
        </div>
        {isOver && dragView?.overReason ? (
          <p className="pw118-col-reason" role="status">{dragView.overReason}</p>
        ) : null}
        <div className="pw118-colist">
          {col.rows.length > 0 ? col.rows.map((row) => renderCard(row, col.isLate)) : <p className="pw118-libre">Libre</p>}
        </div>
        {col.states.length > 0 || col.balanceDue > 0 ? (
          <div className="pw118-colfoot">
            {col.states.length > 0 ? (
              <span className="pw118-ducks" role="img" aria-label={`Así va el día: ${statesLabel}`}>
                {col.states.map((entry) => (
                  <i key={entry.step} style={{ background: `var(--pp${entry.step})` }} />
                ))}
              </span>
            ) : null}
            {col.balanceDue > 0 ? (
              <span className="pw118-dues"><span>Por cobrar</span><b>{money117(col.balanceDue)}</b></span>
            ) : null}
          </div>
        ) : null}
      </section>
    );
  };

  const sheetRow = sheet ? h.rows.find((row) => row.order.id === sheet.id) ?? null : null;
  const sheetDays = sheetRow ? Array.from({ length: 14 }, (_, index) => addWallDays118(today, index)) : [];
  const now = nowISO118(props);
  const edgeDir = dragView?.edge ?? (panView?.ready ?? 0);
  const edgeNext = edgeDir !== 0 ? shiftWallWeek118(anchor, edgeDir, today) : anchor;
  const canBack = board.anchor > today;
  const singleName = dragView ? (dragView.row.meta.buyer || 'Cliente').split(/\s+/)[0] : '';
  const noticeText = pendingCountText118(Object.values(pending), online, notice?.text ?? '');
  const noticeError = Boolean(notice?.error);
  const noticeUndo = notice?.undo ?? null;

  return (
    <div
      ref={wallRootRef}
      className="ag118 agPared118"
      data-testid="agenda-page"
      data-wall-style={styleInfo.style}
      data-wall-mechanism={styleInfo.mechanism}
      data-anchor={board.anchor}
      aria-busy={h.busy || actionBusy}
      onPointerDownCapture={handleWallPointerDownCapture}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onLostPointerCapture={handleLostPointerCapture}
      onKeyDown={handleKeyDown}
      onClickCapture={handleClickCapture}
      onFocus={(event) => {
        const open = closest118(event.target, '[data-wall-open-id]');
        const id = open?.getAttribute('data-wall-open-id');
        if (id) onWallFocus?.(id);
      }}
    >
      <div className="pw118-topwrap">
        <div className="pw118-head">
          <div className="pw118-title">
            <h1>Agenda</h1>
            <p className="b118-sub">Pedidos del taller</p>
          </div>
          <div className="pw118-tools" role="toolbar" aria-label="Controles de la Agenda">
            <button
              type="button"
              className="pw118-btn"
              data-testid="wall-prev"
              aria-label="Semana anterior"
              aria-disabled={!canBack || undefined}
              onClick={() => goWeek(-1)}
            >
              <Icon118 name="prev" />
            </button>
            <button
              type="button"
              className="pw118-btn"
              data-testid="wall-next"
              aria-label="Semana siguiente"
              onClick={() => goWeek(1)}
            >
              <Icon118 name="next" />
            </button>
            {board.anchor !== today ? (
              <button type="button" className="pw118-btn" data-testid="wall-today" onClick={goToday}>
                Volver a hoy
              </button>
            ) : null}
            <button
              type="button"
              className="pw118-btn"
              data-testid="wall-search-toggle"
              aria-label="Buscar en la Agenda"
              aria-expanded={searchOpen}
              aria-controls="wall-search"
              onClick={() => setSearchOpen((value) => !value)}
            >
              <Icon118 name="search" />
            </button>
            <button
              type="button"
              className="pw118-btn"
              data-testid="wall-filter-toggle"
              aria-label="Mostrar"
              aria-expanded={filterOpen}
              aria-controls="wall-filter"
              onClick={() => setFilterOpen((value) => !value)}
            >
              <Icon118 name="filter" />
            </button>
            <label className="pw118-date">
              Ir a una fecha
              <input
                type="date"
                data-testid="wall-date"
                min={today}
                value={exact}
                onChange={(event) => onExact(event.target.value)}
                disabled={h.busy}
                aria-label="Ir a una fecha"
              />
            </label>
            <button
              ref={helpBtnRef}
              type="button"
              className="pw118-btn pw118-helpbtn"
              data-testid="wall-help"
              aria-label="Cómo se usa el tablero (?)"
              aria-expanded={helpOpen}
              aria-controls="pared-nota"
              onClick={() => setHelpOpen((value) => !value)}
            >
              ?
            </button>
            <button
              ref={menuBtnRef}
              type="button"
              className="pw118-btn"
              data-testid="ag-menu"
              aria-label="Menú de la Agenda"
              aria-expanded={menuOpen}
              aria-controls="wall-menu"
              onClick={() => onMenuOpen(!menuOpen)}
            >
              <Icon118 name="menu" />Menú
            </button>
          </div>
        </div>
        {searchOpen ? (
          <div id="wall-search" className="pw118-search" role="search">
            <Icon118 name="search" />
            <input
              ref={searchInputRef}
              type="search"
              data-testid="wall-search-input"
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              placeholder="Clienta, ramo, folio o fecha"
              aria-label="Buscar en la Agenda"
              autoComplete="off"
            />
            <button type="button" aria-label="Cerrar búsqueda" onClick={() => setSearchOpen(false)}>
              ×
            </button>
          </div>
        ) : null}
        {filterOpen ? (
          <div id="wall-filter" className="pw118-filter">
            <label>
              Mostrar
              <select
                data-testid="wall-mode"
                value={mode}
                onChange={(event) => onMode(event.target.value)}
                disabled={h.busy}
                aria-label="Mostrar pedidos"
              >
                {WALL_FILTER_MODES118.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
              </select>
            </label>
          </div>
        ) : null}
        <div className="pw118-legend" role="group" aria-label="Leyenda de estados">
          {WALL_LEGEND_118.map((entry) => (
            <span key={entry.word} className={`pw118-legend-item st${entry.step}`}>
              <i aria-hidden="true" />{entry.word}
            </span>
          ))}
        </div>
        {helpOpen ? (
          <div ref={helpNoteRef} id="pared-nota" className="pw118-help" role="note">
            <p>{HELP_TEXT_118}</p>
            <button type="button" className="link" data-testid="wall-help-close" onClick={() => closeHelp(true)}>
              Entendido
            </button>
          </div>
        ) : null}
        {menuOpen ? (
          <div id="wall-menu" className="pw118-menu-panel" data-testid="wall-menu">
            <h2>Menú de la Agenda</h2>
            <p className="b118-hint">
              La pared muestra la semana desde el {wallLongDate118(board.anchor)}. La búsqueda, el filtro o una fecha abren la lista ancha.
            </p>
            <div className="b118-choices">
              {board.anchor !== today ? (
                <button type="button" className="b118-secondary" onClick={() => { onMenuOpen(false); goToday(); }}>Volver a hoy</button>
              ) : null}
              {onShowList ? (
                <button type="button" className="b118-secondary" data-testid="wall-see-list" onClick={() => { onMenuOpen(false); onShowList(); }}>
                  Ver la Agenda como lista
                </button>
              ) : null}
              <button type="button" className="b118-secondary" onClick={() => { onMenuOpen(false); setHelpOpen(true); }}>
                Cómo se usa el tablero
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {h.error ? (
        <div className="pw118-notice is-error" role="alert">
          <span>{h.error}</span>
          <button type="button" className="pw118-undo" disabled={h.busy} onClick={() => h.refresh()}>Reintentar</button>
        </div>
      ) : null}
      {noticeText !== '' || hasPending ? (
        <div
          className={`pw118-notice${noticeError ? ' is-error' : ''}`}
          role={noticeError ? 'alert' : 'status'}
          aria-live="polite"
          data-testid="wall-notice"
        >
          <span>{noticeText === '' ? (online ? EDIT_DELIVERY_PENDING_NOTICE_117 : EDIT_DELIVERY_OFFLINE_NOTICE_117) : noticeText}</span>
          {hasPending ? (
            <progress aria-label="Guardando entrega" aria-valuetext={online ? EDIT_DELIVERY_PENDING_NOTICE_117 : EDIT_DELIVERY_OFFLINE_NOTICE_117} />
          ) : null}
          {noticeUndo ? (
            <button
              type="button"
              className="pw118-undo"
              data-testid="wall-undo"
              disabled={busy}
              aria-label={noticeUndo.kind === 'delivery' ? `Deshacer cambio de entrega de ${noticeUndo.who}` : `Deshacer archivo de ${noticeUndo.who}`}
              onClick={() => runUndo(noticeUndo)}
            >
              Deshacer
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="pw118-board-wrap">
        <div
          ref={boardRef}
          className={`pw118-board${board.empty && dragView === null ? ' pw118-empty' : ''}${panView?.on ? ' pw118-agarra' : ''}`}
          data-testid="wall-board"
          style={{ gridTemplateColumns: `repeat(${board.days.length + (board.late ? 1 : 0)}, minmax(230px, 1fr))` }}
          onPointerDown={startBoardPan}
        >
          {board.empty && dragView === null ? (
            <div className="pw118-empty-note" role="status">
              <p className="pw118-gis">Nada esta semana</p>
            </div>
          ) : (
            <>
              {board.late ? renderColumn(board.late) : null}
              {board.days.map((day) => renderColumn(day))}
            </>
          )}
        </div>
        <h2
          ref={weekTitleRef}
          id="pw118-week-title"
          tabIndex={-1}
          className="pw118-live"
          aria-live="polite"
        >
          Semana desde el {wallLongDate118(board.anchor)}
        </h2>
      </div>

      {dragView ? (
        <>
          <div
            className={`pw118-card pw118-ghost st${wallStateInfo118(dragView.row.order.state).step}`}
            aria-hidden="true"
            style={{ left: dragView.left, top: dragView.top, width: dragView.width || 240 } as React.CSSProperties}
          >
            <div className="pw118-card-open">{cardFace(dragView.row, false, styleInfo.mechanism)}</div>
          </div>
          {canCancelWall118(dragView.row) || dragView.row.order.state === 'entregado' ? (
            <div className="pw118-drops">
              {canCancelWall118(dragView.row) ? (
                <div
                  className={`pw118-drop${dragView.overZone === 'basket' ? ' is-sobre' : ''}`}
                  data-wall-drop="basket"
                  aria-hidden="true"
                >
                  <Icon118 name="basket" />
                  <span>{dragView.overZone === 'basket' ? `Suelta para cancelar a ${singleName}` : 'Cancelar pedido'}</span>
                </div>
              ) : null}
              {dragView.row.order.state === 'entregado' ? (
                <div
                  className={`pw118-drop${dragView.overZone === 'archive' ? ' is-sobre' : ''}`}
                  data-wall-drop="archive"
                  aria-hidden="true"
                >
                  <Icon118 name="archive" />
                  <span>{dragView.overZone === 'archive' ? `Suelta para archivar a ${singleName}` : 'Archivar pedido'}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      {edgeDir !== 0 ? (
        <div
          className={`pw118-edge is-on ${edgeDir > 0 ? 'is-right' : 'is-left'}`}
          role="status"
          aria-live="polite"
          data-testid="wall-edge-indicator"
        >
          <span aria-hidden="true">{edgeDir > 0 ? '→' : '←'}</span>
          <span>
            {edgeDir > 0 ? 'Semana siguiente' : 'Semana anterior'}
            <small>desde el {wallLongDate118(edgeNext)}</small>
          </span>
        </div>
      ) : null}

      {sheet && sheetRow ? (
        <div
          className="pw118-overlay"
          data-testid="wall-change-sheet"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) closeSheet(true);
          }}
        >
          <div
            className="pw118-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wall-change-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                closeSheet(true);
              }
            }}
          >
            <h2 id="wall-change-title" tabIndex={-1} ref={sheetHeadingRef}>Cambiar entrega de {sheetRow.meta.buyer || 'Cliente'}</h2>
            <p className="b118-hint">
              Día actual: {wallLongDate118(sheetRow.order.deliveryDate)}. Los días fuera de regla se resuelven en «Editar entrega» con su motivo.
            </p>
            {rulesRef.current === null ? <p role="status">Cargando reglas de entrega…</p> : null}
            <div className="pw118-sheet-days">
              {sheetDays.map((day) => {
                const current = day === sheetRow.order.deliveryDate;
                const plan = current || rulesRef.current === null
                  ? null
                  : planWallDelivery118(sheetRow, day, today, rulesRef.current, now);
                const disabled = current || actionBusy || (plan !== null && !plan.ok);
                const reason = plan !== null && !plan.ok ? plan.reason : '';
                return (
                  <button
                    key={day}
                    type="button"
                    className="pw118-sheet-day"
                    data-testid="wall-sheet-day"
                    data-day={day}
                    disabled={disabled}
                    onClick={() => { closeSheet(false); void moveDeliveryDay(sheetRow, day); }}
                  >
                    <b>{wallDayTitle118(day, today)}</b>
                    <small>{wallDayShort118(day)}{current ? ' · actual' : ''}</small>
                    {reason ? <small>{reason}</small> : null}
                  </button>
                );
              })}
            </div>
            <div className="pw118-sheet-actions">
              {onEditDelivery && canMoveDelivery118(sheetRow) ? (
                <button
                  type="button"
                  className="pw118-btn"
                  data-testid="wall-sheet-edit"
                  disabled={actionBusy}
                  onClick={() => { closeSheet(false); onEditDelivery(sheetRow); }}
                >
                  Editar entrega…
                </button>
              ) : null}
              <button type="button" className="pw118-btn" data-testid="wall-sheet-close" onClick={() => closeSheet(true)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="pw118-live" role="status" aria-live="polite" aria-atomic="true" data-testid="wall-live">{live}</div>
    </div>
  );
}

function pendingCountText118(entries: PendingDelivery118[], online: boolean, fallback: string): string {
  if (entries.length === 0) return fallback;
  return online ? EDIT_DELIVERY_PENDING_NOTICE_117 : EDIT_DELIVERY_OFFLINE_NOTICE_117;
}

function findCardFocus118(root: HTMLElement, id: string): HTMLElement | null {
  try {
    const nodes = root.querySelectorAll<HTMLElement>('[data-wall-open-id]');
    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index];
      if (node && node.getAttribute('data-wall-open-id') === id) return node;
    }
  } catch {
    // Sin DOM consultable.
  }
  return null;
}

function firstCardFocus118(root: HTMLElement): HTMLElement | null {
  try {
    return root.querySelector<HTMLElement>('[data-wall-open-id]');
  } catch {
    return null;
  }
}

function focusCardSoon118(root: HTMLElement | null, id: string, bridge?: WallGestureBridge118): void {
  const timer = setTimeout(() => {
    const liveRoot = root && root.isConnected !== false ? root : null;
    if (!liveRoot) return;
    const node = findCardFocus118(liveRoot, id);
    if (node) focusNode118(node, bridge);
  }, 0);
  void timer;
}

async function readFreshRowStrict118(props: OrdersProps117, id: string): Promise<AgendaItem117 | null> {
  try {
    const fresh = await readAgenda117(props);
    return fresh.find((row) => row.order.id === id) ?? null;
  } catch {
    return null;
  }
}

async function readFreshReceipt118(
  props: OrdersProps117,
  id: string,
): Promise<{ row: AgendaItem117; raw: LocalRecord | null } | null> {
  try {
    const fresh = await readAgenda117(props);
    const row = fresh.find((entry) => entry.order.id === id) ?? null;
    if (!row) return null;
    let raw: LocalRecord | null = null;
    try {
      const store = props.port.deps.store as { getRecord?: (entity: 'order', recordId: string) => Promise<LocalRecord | null> };
      if (typeof store.getRecord === 'function') raw = await store.getRecord('order', id);
    } catch {
      raw = null;
    }
    return { row, raw };
  } catch {
    return null;
  }
}

function cancelledSession118(props: OrdersProps117): boolean {
  return !sessionOk118(props) || isWallLocked118();
}

/**
 * En este baseline #651 todavía no trae appLock117/ModalDialog117; al integrar #651/#648 esto pasa a
 * `useAppLocked117()` y la hoja/menú a `ModalDialog117`. Mientras tanto se comprueba el candado visible:
 * PinLock es un <dialog data-testid="pin-lock"> modal y AppLock oculta el marco (rect cero) sin desmontarlo.
 */
function isWallLocked118(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    if (typeof document.querySelector === 'function' && document.querySelector('[data-testid="pin-lock"]')) return true;
    const frame = typeof document.querySelector === 'function'
      ? document.querySelector('[data-testid="workshop-frame"]') as HTMLElement | null
      : null;
    if (frame && typeof frame.getBoundingClientRect === 'function') {
      const rect = frame.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return true;
    }
  } catch {
    return false;
  }
  return false;
}
