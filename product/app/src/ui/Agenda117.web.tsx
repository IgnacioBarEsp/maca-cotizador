import * as React from 'react';
import { filterAgenda117 } from '../order/agenda117';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import { money117 } from '../quote/publicCard117';
import { localDate } from '../../../shared/src/domain/quote';
import { bloom117 } from './agendaBloom117';
import { OrderPhoto117 } from './orderParts117.web';
import { archiveOrder118 } from '../order/marks118';
import { orderExtensions117Enabled } from '../order/track117';
import type { useOrders117 } from './useOrders117';
import { registrarFilaGestos118, type AccionGestos118, type FilaGestos118 } from './gestosWeb118';
import {
  activarControlHermano118,
  copiarFolioPedido118,
  crearPuentePared118,
  hayDomGestos118,
} from './gestosAdaptadores118';
import type { WallGestureBridge118 } from './wallInteraction118';
import { AgendaPared118, type WallDetailMode118 } from './AgendaPared118.web';
import { isWallMode118, normalizeWallAnchor118 } from '../order/wall118';
import { agendaAdvancePlan118 } from '../order/agendaAdvance118';
import { crearReciboAvance118, type AdvanceUndoReceipt118 } from '../order/advanceReceipt118';
import type { OrderDetailIntentKind118 } from '../order/orderIntent118';
import { useWallViewportWidth118 } from './wallHooks118';
import { useAppLocked117 } from './appLock117';

type H117 = ReturnType<typeof useOrders117>;
const PERIODS = ['Hoy', 'Mañana', 'Semana', 'Todos'] as const;
const MODES = ['Todos los pedidos', 'Por entregar', 'Atrasados', 'Por cobrar', 'Entregados', 'Cancelados'] as const;
const DEFAULT_MODE = 'Todos los pedidos';
function activeRow(row: AgendaItem117): boolean {
  return row.order.state !== 'entregado' && row.order.state !== 'cancelado';
}
function dayOf(row: AgendaItem117): string { return row.order.deliveryDate; }
function cap(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }

function fmtDay(day: string, year: boolean, today: string): string {
  const d = new Date(`${day}T12:00:00`);
  const o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };
  if (year || day.slice(0, 4) !== today.slice(0, 4)) o.year = 'numeric';
  return cap(d.toLocaleDateString('es-MX', o));
}
function shortDay(day: string): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}
function shiftDay(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function shiftMonth(month: string, delta: number): string {
  const d = new Date(Number(month.slice(0, 4)) || 1970, (Number(month.slice(5, 7)) || 1) - 1 + delta, 1, 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

type StateInfo118 = { word: string; step: number; legend: string };
function stateInfo118(state: string): StateInfo118 {
  if (state === 'cancelado') return { word: 'Cancelado', step: 5, legend: 'Cancelado' };
  if (state === 'entregado') return { word: 'Entregado', step: 4, legend: 'Entregado' };
  if (state === 'en_camino') return { word: 'En camino', step: 3, legend: 'En camino' };
  if (state === 'listo') return { word: 'Listo', step: 2, legend: 'Listo' };
  if (state === 'en_produccion') return { word: 'Armando', step: 1, legend: 'Armando' };
  return { word: 'Apartado', step: 0, legend: 'Apartado' };
}
const LEGEND118: readonly { word: string; step: number }[] = [
  { word: 'Apartado', step: 0 },
  { word: 'Armando', step: 1 },
  { word: 'Listo', step: 2 },
  { word: 'En camino', step: 3 },
  { word: 'Entregado', step: 4 },
  { word: 'Cancelado', step: 5 },
];

const ICON_PATHS = { search: 'm13 13 4 4', x: 'm6 6 8 8m0-8-8 8', left: 'm12 5-5 5 5 5', right: 'm8 5 5 5-5 5', down: 'm5 8 5 5 5-5' } as const;
function Icon({ name }: { name: keyof typeof ICON_PATHS }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {name === 'search' ? <><circle cx="9" cy="9" r="5.5" /><path d={ICON_PATHS.search} /></> : <path d={ICON_PATHS[name]} />}
    </svg>
  );
}
const GLYPHS: readonly React.ReactNode[] = [
  <circle key="a" cx="10" cy="10" r="7.3" />,
  <React.Fragment key="b"><circle cx="10" cy="10" r="7.3" /><path d="M10 2.7a7.3 7.3 0 0 0 0 14.6Z" fill="currentColor" /></React.Fragment>,
  <path key="c" d="M3 11l4.5 4.5L17 5.5" strokeWidth="2.1" />,
  <React.Fragment key="d"><path d="M2 13V5h10v8H7m5-5h3l3 3v2h-2" /><circle cx="5" cy="14" r="2" /><circle cx="14" cy="14" r="2" /></React.Fragment>,
  <path key="e" d="m2 11 4 4L14 6m-4 7 2 2 7-9" />,
  <React.Fragment key="f"><circle cx="10" cy="10" r="7.5" /><path d="m7 7 6 6m0-6-6 6" /></React.Fragment>,
];
function Glyph({ k }: { k: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {GLYPHS[k] ?? null}
    </svg>
  );
}

function rowNode(
  row: AgendaItem117,
  props: OrdersProps117,
  h: H117,
  tilt: number,
  onArchive: (row: AgendaItem117) => void,
  onCancel: (id: string) => void,
  openOrder: (id: string) => void,
  actionBusy: boolean,
): React.ReactNode {
  const cancelled = row.order.state === 'cancelado';
  const delivered = row.order.state === 'entregado';
  const info = stateInfo118(row.order.state);
  const who = row.meta.buyer || 'Cliente';
  const addr = row.order.modality === 'envio' ? (row.meta.zone || 'A domicilio') : 'Recoge en tienda';
  const job = row.meta.job;
  const product = row.order.description;
  const sub = [job, product].filter(Boolean).join(' · ');
  const folio = row.order.folio;
  const origin = row.meta.channel;
  const pay = cancelled
    ? (row.paid > 0 ? <>Recibido <b>{money117(row.paid)}</b></> : 'Sin pagos')
    : row.balance > 0 ? <>Resta <b>{money117(row.balance)}</b></>
    : row.balance < 0 ? <>Pagado de más <b>{money117(-row.balance)}</b></>
    : 'Pagado';
  return (
    <div className="ag118-rowwrap" key={row.order.id}>
    <button
      type="button"
      className={`ag118-row ag118-st${info.step} ${tilt < 0 ? 'ag118-tilt-a' : 'ag118-tilt-b'}`}
      data-testid="ag-order"
      data-order-id={row.order.id}
      disabled={h.busy}
      onClick={() => openOrder(row.order.id)}
    >
      <OrderPhoto117 photos={props.photos} item={row} className="agPhoto ag118-photo" />
      <span className="ag118-who">{who}</span>
      <span className="ag118-ramo">{sub || product}</span>
      <span className="ag118-meta">
        <span>{addr}</span>
        {origin ? <span>{origin}</span> : null}
        {folio ? <span>{folio}</span> : null}
      </span>
      <span className="ag118-side">
        <span className="ag118-time">{!row.turn || row.turn === '00:00' ? 'Sin hora' : row.turn}</span>
        <span className="ag118-state"><Glyph k={info.step} />{info.word}</span>
        <span className={`ag118-money${!cancelled && row.balance <= 0 ? ' paid' : ''}`}>{pay}</span>
      </span>
    </button>
    {delivered || (!cancelled && !delivered) ? (
      <div className="ag118-quick">
        {delivered ? (
          <button type="button" className="ag118-quickbtn" data-testid="ag-archive"
            aria-label={`Archivar el pedido de ${who}`} disabled={h.busy || actionBusy}
            onClick={() => onArchive(row)}>Archivar</button>
        ) : null}
        {!cancelled && !delivered ? (
          <button type="button" className="ag118-quickbtn ag118-quickcancel" data-testid="ag-cancel"
            aria-label={`Cancelar el pedido de ${who}`} disabled={h.busy || actionBusy}
            onClick={() => onCancel(row.order.id)}>Cancelar</button>
        ) : null}
      </div>
    ) : null}
    </div>
  );
}

export function Agenda117({ props, h, onCancelOrder, onOpenOrder, onDetailMode, onRequestDetail, onEditDelivery, today: todayProp }: {
  props: OrdersProps117;
  h: H117;
  onCancelOrder?: (id: string) => void;
  onOpenOrder?: (id: string) => void;
  onDetailMode?: (id: string, mode: WallDetailMode118) => void;
  /** #657 Major 2: pide al contenedor un intent declarativo para la fila exacta. */
  onRequestDetail?: (id: string, kind: OrderDetailIntentKind118) => void;
  onEditDelivery?: (item: AgendaItem117) => void;
  today?: string;
}) {
  const today = todayProp ?? localDate(new Date());
  const viewportWidth118 = useWallViewportWidth118();
  const [wallAnchor118, setWallAnchor118] = React.useState(today);
  const [forcedList118, setForcedList118] = React.useState(false);
  const [wallFocusId118, setWallFocusId118] = React.useState<string | null>(null);
  const [period, setPeriod] = React.useState(0);
  const [exact, setExact] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [mode, setMode] = React.useState<string>(DEFAULT_MODE);
  const [searching, setSearching] = React.useState(true);
  const [month, setMonth] = React.useState(() => today.slice(0, 7));
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [calendarOpen, setCalendarOpen] = React.useState(false);
  const [actionBusy, setActionBusy] = React.useState(false);
  const [actionMsg, setActionMsg] = React.useState('');
  const [actionUndo, setActionUndo] = React.useState<{ orderId: string; receipt: AdvanceUndoReceipt118 } | null>(null);
  const propsRef = React.useRef(props);
  propsRef.current = props;
  const hRef = React.useRef(h);
  hRef.current = h;
  const filasRef = React.useRef<Map<string, AgendaItem117>>(new Map());
  filasRef.current = new Map(h.rows.map((row) => [row.order.id, row] as const));
  const openOrder = onOpenOrder ?? ((id: string) => h.open(id));
  const wallActive118 = !forcedList118 && isWallMode118(viewportWidth118, query, mode, exact, DEFAULT_MODE);
  const appLocked118 = useAppLocked117();
  const puentePared118 = React.useMemo<WallGestureBridge118>(
    () => crearPuentePared118({ bloqueado: () => appLocked118 }),
    [appLocked118],
  );

  const archivarRow = async (row: AgendaItem117) => {
    if (actionBusy) return;
    if (props.canWrite && !props.canWrite('pedidos')) {
      setActionMsg('No tienes permiso de pedidos.');
      return;
    }
    setActionBusy(true);
    setActionMsg('');
    setActionUndo(null);
    try {
      const done = await props.mutate(async (deps, live) => {
        await archiveOrder118(deps, () => (live ? live() : props.current()), row.order.id, true);
        return true;
      });
      if (done !== true) throw new Error('No se pudo archivar el pedido.');
      setActionMsg(`${row.meta.buyer || row.order.description || 'Pedido'}: archivado. Ya no sale en la Agenda.`);
      h.refresh();
    } catch (cause) {
      setActionMsg(cause instanceof Error && cause.message ? cause.message : 'No se pudo archivar el pedido.');
    } finally {
      setActionBusy(false);
    }
  };
  const archiveRowRef = React.useRef(archivarRow);
  archiveRowRef.current = archivarRow;

  const puedeEscribirPedidos = (): boolean => {
    const current = propsRef.current;
    return !current.canWrite || current.canWrite('pedidos');
  };
  const filaActual = (id: string): AgendaItem117 | null => filasRef.current.get(id) ?? null;
  const nombrePedido = (row: AgendaItem117): string => row.meta.buyer || row.order.description || row.order.folio || 'Pedido';
  const etiquetaAvance = (row: AgendaItem117): string => agendaAdvancePlan118(row).label;
  const pedirDetalle = (id: string, kind: OrderDetailIntentKind118): void => {
    if (onRequestDetail) {
      onRequestDetail(id, kind);
      return;
    }
    if (kind === 'cancel' && onCancelOrder) {
      onCancelOrder(id);
      return;
    }
    if (onDetailMode && (kind === 'open' || kind === 'pay' || kind === 'settle' || kind === 'deliver')) {
      onDetailMode(id, kind === 'open' ? null : kind);
      return;
    }
    openOrder(id);
  };
  const ejecutarAvanceDirecto = async (row: AgendaItem117, accion: { kind: 'prepare' | 'ready' | 'route' }, etiqueta: string): Promise<void> => {
    if (!puedeEscribirPedidos()) return;
    setActionUndo(null);
    setActionMsg('');
    const id = row.order.id;
    const outcome = typeof hRef.current.runOnResult === 'function'
      ? await hRef.current.runOnResult(id, accion)
      : { ok: await hRef.current.runOn(id, accion) };
    if (!outcome.ok) return;
    const actual = outcome.row ?? filaActual(id);
    const nombre = actual ? nombrePedido(actual) : nombrePedido(row);
    setActionMsg(`${nombre}: ${etiqueta}.`);
    const receipt = actual && !actual.reloading ? crearReciboAvance118(row, accion.kind, actual) : null;
    setActionUndo(receipt ? { orderId: id, receipt } : null);
  };
  const deshacerAvance = async (): Promise<void> => {
    const undo = actionUndo;
    if (!undo) return;
    setActionUndo(null);
    const action = {
      kind: 'correct' as const,
      reason: 'Se deshizo el avance por gesto',
      receipt: undo.receipt,
    };
    const outcome = typeof hRef.current.runOnResult === 'function'
      ? await hRef.current.runOnResult(undo.orderId, action)
      : { ok: await hRef.current.runOn(undo.orderId, action) };
    if (outcome.ok) {
      setActionMsg('Avance deshecho.');
      return;
    }
    const reason = hRef.current.lastError();
    setActionMsg(reason ? `No se deshizo el avance: ${reason}` : 'No se pudo deshacer el avance.');
  };
  const abrirDetalle = (id: string): void => { hRef.current.open(id); };
  const cobrarFila = (row: AgendaItem117): void => { pedirDetalle(row.order.id, 'pay'); };
  const anotarPagoFila = (row: AgendaItem117): void => { pedirDetalle(row.order.id, 'pay'); };
  const cambiarEntregaFila = (row: AgendaItem117): void => { pedirDetalle(row.order.id, 'editDelivery'); };
  const verComprobanteFila = (row: AgendaItem117): void => { pedirDetalle(row.order.id, 'receipt'); };
  const reabrirFila = (row: AgendaItem117): void => { pedirDetalle(row.order.id, 'reopen'); };
  const avanzarFila = (row: AgendaItem117): void => {
    if (!puedeEscribirPedidos()) return;
    const plan = agendaAdvancePlan118(row);
    if (plan.kind === 'apply') {
      void ejecutarAvanceDirecto(row, { kind: plan.action }, plan.label);
      return;
    }
    if (plan.kind === 'detail') {
      // Recolección, entrega, anticipo o saldo pendiente antes de salir a ruta: abre la hoja existente.
      pedirDetalle(row.order.id, plan.mode ?? 'open');
    }
  };
  const cancelarFila = (el: HTMLElement, row: AgendaItem117): void => {
    if (activarControlHermano118(el, '[data-testid="ag-cancel"]')) return;
    pedirDetalle(row.order.id, 'cancel');
  };

  React.useEffect(() => {
    if (!hayDomGestos118()) return;
    const idFila = (el: HTMLElement): string | null => el.getAttribute('data-order-id');
    const filaDe = (el: HTMLElement): AgendaItem117 | null => {
      const id = idFila(el);
      return id ? filaActual(id) : null;
    };
    const esActivo = (row: AgendaItem117): boolean => row.order.state !== 'cancelado' && row.order.state !== 'entregado';
    const spec: FilaGestos118 = {
      id: 'agenda-pedidos-taller-118',
      sel: '[data-testid="ag-order"]',
      puede: (el) => {
        const row = filaDe(el);
        return !!row && propsRef.current.current() === true;
      },
      izq: (el) => {
        const row = filaDe(el);
        if (!row) return [];
        const state = row.order.state;
        const live = esActivo(row);
        const can = puedeEscribirPedidos();
        const acts: AccionGestos118[] = [];
        if (can && live && row.balance > 0) {
          acts.push({
            t: 'Cobrar', ico: 'cobrar', tono: 'oro',
            puede: () => {
              const current = filaActual(row.order.id);
              return !!current && puedeEscribirPedidos() && esActivo(current) && current.balance > 0;
            },
            run: () => {
              const current = filaActual(row.order.id);
              if (current) cobrarFila(current);
            },
          });
        }
        if (can && live && orderExtensions117Enabled()) {
          acts.push({
            t: 'Entrega', ico: 'entrega', tono: 'azul',
            puede: () => {
              const current = filaActual(row.order.id);
              return !!current && puedeEscribirPedidos() && esActivo(current) && orderExtensions117Enabled();
            },
            run: () => {
              const current = filaActual(row.order.id);
              if (current) cambiarEntregaFila(current);
            },
          });
        }
        if (can && state === 'entregado') {
          acts.push({
            t: 'Archivar', ico: 'archivar', tono: 'tinta',
            puede: () => {
              const current = filaActual(row.order.id);
              return !!current && puedeEscribirPedidos() && current.order.state === 'entregado';
            },
            run: () => {
              const current = filaActual(row.order.id);
              if (current) void archiveRowRef.current(current);
            },
          });
        }
        return acts;
      },
      der: (el) => {
        const row = filaDe(el);
        if (!row || !esActivo(row) || !puedeEscribirPedidos()) return null;
        const etiqueta = etiquetaAvance(row);
        const id = row.order.id;
        return {
          t: etiqueta, ico: 'check', tono: 'verde', boton: false,
          puede: () => {
            const current = filaActual(id);
            return !!current && puedeEscribirPedidos() && esActivo(current) && !hRef.current.busy;
          },
          run: () => {
            const current = filaActual(id);
            if (current) avanzarFila(current);
          },
        };
      },
      menu: (el) => {
        const row = filaDe(el);
        if (!row) return null;
        const id = row.order.id;
        const state = row.order.state;
        const live = esActivo(row);
        const can = puedeEscribirPedidos();
        const admin = propsRef.current.isAdmin === true;
        const items: AccionGestos118[] = [];
        if (can && live) {
          items.push({
            t: etiquetaAvance(row), ico: 'check', tono: 'verde',
            puede: () => {
              const current = filaActual(id);
              return !!current && puedeEscribirPedidos() && esActivo(current) && !hRef.current.busy;
            },
            run: () => {
              const current = filaActual(id);
              if (current) avanzarFila(current);
            },
          });
        }
        if (can && live && row.balance > 0) {
          items.push({
            t: 'Anotar pago', ico: 'cobrar', tono: 'oro',
            puede: () => {
              const current = filaActual(id);
              return !!current && puedeEscribirPedidos() && esActivo(current) && current.balance > 0;
            },
            run: () => {
              const current = filaActual(id);
              if (current) anotarPagoFila(current);
            },
          });
        }
        if (can && live && orderExtensions117Enabled()) {
          items.push({
            t: 'Cambiar la entrega', ico: 'entrega',
            puede: () => {
              const current = filaActual(id);
              return !!current && puedeEscribirPedidos() && esActivo(current) && orderExtensions117Enabled();
            },
            run: () => {
              const current = filaActual(id);
              if (current) cambiarEntregaFila(current);
            },
          });
        }
        items.push({
          t: 'Ver la receta', ico: 'receta',
          run: () => {
            const current = filaActual(id);
            if (current) abrirDetalle(current.order.id);
          },
        });
        if (row.payments.length > 0) {
          items.push({
            t: 'Ver el comprobante', ico: 'comprobante',
            run: () => {
              const current = filaActual(id);
              if (current) verComprobanteFila(current);
            },
          });
        }
        items.push({
          t: 'Copiar folio', ico: 'copiar',
          run: () => {
            const current = filaActual(id);
            if (current) void copiarFolioPedido118(current.order.folio);
          },
        });
        if (can && state === 'entregado') {
          items.push({
            t: 'Archivar', ico: 'archivar', tono: 'tinta',
            puede: () => {
              const current = filaActual(id);
              return !!current && puedeEscribirPedidos() && current.order.state === 'entregado';
            },
            run: () => {
              const current = filaActual(id);
              if (current) void archiveRowRef.current(current);
            },
          });
        }
        if (can && state === 'cancelado' && admin) {
          items.push({
            t: 'Reabrir pedido', ico: 'reactivar',
            puede: () => {
              const current = filaActual(id);
              return !!current && puedeEscribirPedidos() && current.order.state === 'cancelado' && propsRef.current.isAdmin === true;
            },
            run: () => {
              const current = filaActual(id);
              if (current) reabrirFila(current);
            },
          });
        }
        if (can && live) {
          items.push({
            t: 'Cancelar pedido', ico: 'cancelar', tono: 'rojo',
            puede: () => {
              const current = filaActual(id);
              return !!current && puedeEscribirPedidos() && esActivo(current);
            },
            run: (target) => {
              const current = filaActual(id);
              if (current) cancelarFila(target, current);
            },
          });
        }
        return {
          t: `Pedido ${row.order.folio}`,
          s: row.meta.buyer || row.order.description || 'Agenda',
          items,
        };
      },
    };
    const desregistrar = registrarFilaGestos118(spec);
    return () => { desregistrar(); };
  }, []);

  const wallAnchor = normalizeWallAnchor118(wallAnchor118, today);
  if (wallActive118) {
    return (
      <AgendaPared118
        props={props}
        h={h}
        today={today}
        anchor={wallAnchor}
        onAnchorChange={(day) => setWallAnchor118(normalizeWallAnchor118(day, today))}
        onOpenOrder={openOrder}
        onCancelOrder={(id) => pedirDetalle(id, 'cancel')}
        onEditDelivery={onEditDelivery}
        onDetailMode={(id, mode) => pedirDetalle(id, mode ?? 'open')}
        onShowList={() => { setPeriod(3); setExact(''); setQuery(''); setMode(DEFAULT_MODE); setForcedList118(true); }}
        onWallFocus={(id) => setWallFocusId118(id)}
        restoreFocusId={wallFocusId118}
        query={query}
        onQuery={(value) => {
          setQuery(value);
          if (value.trim()) { setPeriod(3); setExact(''); }
        }}
        mode={mode}
        onMode={(value) => {
          setMode(value);
          if (value !== DEFAULT_MODE) { setPeriod(3); setExact(''); }
        }}
        exact={exact}
        onExact={(value) => {
          setExact(value);
          if (value) { setPeriod(3); setQuery(''); }
        }}
        menuOpen={menuOpen}
        onMenuOpen={setMenuOpen}
        gestureBridge={puentePared118}
      />
    );
  }

  const selected = exact || (period === 3 ? '' : shiftDay(today, period === 1 ? 1 : 0));
  const dateLabel = exact ? fmtDay(exact, false, today) : period === 3 ? 'Todas las fechas'
    : period === 2 ? `${shortDay(today)} – ${shortDay(shiftDay(today, 6))}` : fmtDay(selected, false, today);
  const pickerValue = exact || (period === 3 ? '' : selected);

  const monthKey = /^\d{4}-\d{2}$/.test(month) ? month : today.slice(0, 7);
  const my = Number(monthKey.slice(0, 4));
  const mm = Number(monthKey.slice(5, 7));
  const start = new Date(my, mm - 1, 1, 12);
  const last = new Date(my, mm, 0, 12).getDate();
  const startCol = ((start.getDay() + 6) % 7) + 1;
  const monthTitle = cap(start.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }));
  const counts = new Map<string, number>();
  for (const row of h.rows) {
    if (!activeRow(row)) continue;
    const d = dayOf(row);
    if (d) counts.set(d, (counts.get(d) ?? 0) + 1);
  }
  const dayButtons = Array.from({ length: last }, (_, idx) => {
    const n = idx + 1;
    const key = `${monthKey}-${String(n).padStart(2, '0')}`;
    const count = counts.get(key) ?? 0;
    const picked = key === selected || (period === 2 && !exact && key >= today && key <= shiftDay(today, 6));
    const label = `${fmtDay(key, true, today)}${count ? `, ${count} ${count === 1 ? 'pedido' : 'pedidos'} por entregar` : ''}`;
    return (
      <button
        key={key}
        type="button"
        className={`ag118-cal-day agDay ${key}${count ? ' hasOrders' : ''}${key === today ? ' isToday' : ''}`}
        aria-label={label}
        aria-pressed={picked}
        aria-current={key === today ? 'date' : undefined}
        style={idx === 0 ? { gridColumn: String(startCol) } : undefined}
        disabled={h.busy}
        onClick={() => { setExact(key); setMonth(key.slice(0, 7)); setCalendarOpen(false); }}
      >
        <span>{n}</span>
        {count > 0 ? <small className="ag118-count" aria-hidden="true">{count}</small> : null}
      </button>
    );
  });

  const show = !exact && period === 3;
  const effectiveMode = show ? mode : DEFAULT_MODE;
  const visible = filterAgenda117(h.rows, today, period, exact, query, effectiveMode);
  const live = visible.filter(activeRow).length;
  const searchingActive = query.trim().length > 0 || effectiveMode !== DEFAULT_MODE;
  const summary = searchingActive ? `${visible.length} ${visible.length === 1 ? 'resultado' : 'resultados'}` : `${live} por entregar`;
  const many = !exact && (period === 2 || period === 3);
  const sorted = visible.slice().sort((a, b) => Number(activeRow(b)) - Number(activeRow(a)));
  const groups: Array<{ day: string; rows: AgendaItem117[] }> = [];
  for (const row of sorted) {
    const day = dayOf(row);
    const last = groups[groups.length - 1];
    if (!last || last.day !== day) groups.push({ day, rows: [row] });
    else last.rows.push(row);
  }
  const nodes: React.ReactNode[] = [];
  let rowIndex = 0;
  let closedHeading = false;
  for (const group of groups) {
    const groupActive = group.rows.some(activeRow);
    if (!groupActive && live > 0 && !closedHeading) {
      closedHeading = true;
      nodes.push(<h2 className="agClosed" key="agClosed">Pedidos cerrados</h2>);
    }
    const tape = group.day ? (() => {
      const date = new Date(`${group.day}T12:00:00`);
      const title = group.day === today ? 'Hoy' : group.day === shiftDay(today, 1) ? 'Mañana'
        : group.day === shiftDay(today, -1) ? 'Ayer' : cap(date.toLocaleDateString('es-MX', { weekday: 'long' }));
      return { title, sub: fmtDay(group.day, true, today) };
    })() : { title: 'Sin fecha', sub: '' };
    nodes.push(
      <section className="ag118-daygroup" key={`day-${group.day || 'none'}`} aria-label={tape.sub || tape.title}>
        <div className="ag118-tape">
          <b>{tape.title}</b>
          {tape.sub ? <small>{tape.sub}</small> : null}
        </div>
        {group.rows.map((row) => {
          const tilt = (rowIndex % 2 === 0 ? -0.6 : 0.7);
          rowIndex += 1;
          return (
            <React.Fragment key={row.order.id}>
              {rowNode(row, props, h, tilt, archivarRow, id => pedirDetalle(id, 'cancel'), openOrder, actionBusy)}
              {row.notice ? (
                <div className="panel" role="status" aria-live="polite">
                  <p>{row.notice}</p>
                  {row.conflictOpId ? (
                    <div className="row">
                      <button type="button" className="btn light" disabled={h.busy} onClick={() => { void h.dismissNotice(row.conflictOpId); }}>
                        Entendido
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
      </section>,
    );
  }

  const choosePeriod = (i: number) => {
    setPeriod(i);
    setExact('');
    if (i !== 3) setQuery('');
    if (i < 3) setMonth(shiftDay(today, i === 1 ? 1 : 0).slice(0, 7));
  };
  const clearExact = () => {
    setExact('');
    if (period < 3) setMonth((period === 1 ? shiftDay(today, 1) : today).slice(0, 7));
  };
  const onQuery = (v: string) => {
    setQuery(v);
    if (v.trim()) { setPeriod(3); setExact(''); }
  };
  const showAll = () => {
    setPeriod(3);
    setExact('');
    setQuery('');
    setMode(DEFAULT_MODE);
  };
  const onPicker = (v: string) => {
    setExact(v);
    if (v) setMonth(v.slice(0, 7));
  };
  const hasFilters = Boolean(exact || query.trim() || effectiveMode !== DEFAULT_MODE || period !== 3);
  const emptyMessage = effectiveMode !== DEFAULT_MODE ? 'No hay pedidos con ese filtro.' : query.trim() ? 'No encontramos ese pedido.' : 'Sin pedidos para esta fecha.';

  return (
    <div className={`ag118${calendarOpen ? ' ag118-cal-open' : ''}`} data-testid="agenda-page" aria-busy={h.busy}>
      <div className="ag118-top">
        <div>
          <h1>Agenda</h1>
          <p className="b118-sub">Pedidos del taller</p>
        </div>
        <div className="b118-choices">
          {viewportWidth118 >= 1180 && forcedList118 ? (
            <button
              type="button"
              className="ag118-menu-btn"
              data-testid="ag-show-wall"
              onClick={() => { setForcedList118(false); setPeriod(0); setExact(''); setQuery(''); setMode(DEFAULT_MODE); }}
            >
              Pared semanal
            </button>
          ) : null}
          <button
            type="button"
            className="ag118-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="ag118-menu"
            onClick={() => setMenuOpen((value) => !value)}
            data-testid="ag-menu"
          >
            Menú
          </button>
          <button
            type="button"
            className="ag118-menu-btn"
            aria-expanded={calendarOpen}
            aria-controls="agCalendar"
            onClick={() => setCalendarOpen((value) => !value)}
            data-testid="ag-calendar-toggle"
          >
            Calendario
          </button>
        </div>
      </div>

      <div className="ag118-legend" aria-label="Leyenda de estados">
        {LEGEND118.map((entry) => (
          <span key={entry.word} className={`ag118-legend-item ag118-st${entry.step}`}>
            <i aria-hidden="true" />
            {entry.word}
          </span>
        ))}
      </div>

      <div className="ag118-layout">
        <aside className="ag118-aside">
          <img className="ag118-bloom" src={bloom117} alt="" aria-hidden="true" />
          <div id="agCalendar" className="ag118-cal" role="group" aria-label="Calendario de entregas">
            <div className="agMonth">
              <button type="button" className="agPrev" aria-label="Mes anterior" disabled={h.busy} onClick={() => setMonth((m) => shiftMonth(m, -1))}><Icon name="left" /></button>
              <h2 aria-live="polite">{monthTitle}</h2>
              <button type="button" className="agNext" aria-label="Mes siguiente" disabled={h.busy} onClick={() => setMonth((m) => shiftMonth(m, 1))}><Icon name="right" /></button>
            </div>
            <div className="agDates">
              {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((d) => <span key={d} aria-hidden="true">{d}</span>)}
              {dayButtons}
            </div>
            <div className="agKey"><i></i>Con entregas pendientes</div>
          </div>
        </aside>

        <section className="agContent">
          <div id="agTools">
            <div id="ag118-menu" className={`ag118-menu${menuOpen ? ' ag118-menu-open' : ''}`}>
              <div className="agByDate">
                <label className="datePick agDate" style={{ position: 'relative' }}>
                  <span>{dateLabel}</span>
                  <Icon name="down" />
                  <input type="date" value={pickerValue} onChange={(e) => onPicker(e.target.value)} disabled={h.busy} aria-label={`Elegir fecha. ${dateLabel}`} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                </label>
                {exact ? <button type="button" className="link" onClick={clearExact} disabled={h.busy}>Quitar fecha</button> : null}
              </div>
              <div className="agControls">
                <div role="group" aria-label="Periodo" className="agTabs">
                  {PERIODS.map((label, i) => <button key={label} type="button" className={`filter ${i} agTab`} data-testid={`ag-period-${i}`} aria-pressed={!exact && i === period} disabled={h.busy} onClick={() => choosePeriod(i)}>{label}</button>)}
                </div>
                <button type="button" className="agSearch agLens" aria-expanded={searching} aria-controls="agField" aria-label={searching ? 'Cerrar búsqueda' : 'Buscar pedido'} disabled={h.busy} onClick={() => setSearching((v) => !v)}><Icon name={searching ? 'x' : 'search'} /></button>
                <div id="agField" className={searching ? 'agOpen' : ''}>
                  <Icon name="search" />
                  <input id="agQuery" type="search" data-testid="ag-search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Folio, clienta, ramo o fecha" aria-label="Buscar por folio, encargo, fecha, clienta, teléfono, ramo o domicilio" />
                  <button type="button" className="agClear" aria-label="Borrar búsqueda" hidden={!query} disabled={h.busy} onClick={() => setQuery('')}><Icon name="x" /></button>
                </div>
              </div>
              {show ? (
                <div className="deliveryFilter">
                  <label>Mostrar <select value={mode} onChange={(e) => setMode(e.target.value)} disabled={h.busy} aria-label="Mostrar pedidos">{MODES.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
                </div>
              ) : null}
            </div>
          </div>
          {h.error ? <div className="msg warn" role="alert">{h.error}</div> : null}
          {actionMsg ? (
            <div className="msg" role="status" data-testid="ag-action-notice">
              {actionMsg}
              {actionUndo ? (
                <button type="button" className="link" data-testid="ag-action-undo" disabled={h.busy}
                  onClick={() => { void deshacerAvance(); }}>
                  Deshacer
                </button>
              ) : null}
            </div>
          ) : null}
          <div id="results">
            <div className="agSummary"><span role="status">{summary}</span></div>
            {nodes.length ? (
              <div className="ag118-cork">{nodes}</div>
            ) : (
              <div className="ag118-empty">
                <p>{emptyMessage}</p>
                <div className="b118-choices">
                  {hasFilters ? <button type="button" className="b118-secondary" disabled={h.busy} onClick={showAll}>Ver todos</button> : null}
                  <button type="button" className="b118-secondary" disabled={h.busy} onClick={() => h.refresh()}>Reintentar</button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
