import * as React from 'react';
import { filterAgenda117 } from '../order/agenda117';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import { money117 } from '../quote/publicCard117';
import { localDate } from '../../../shared/src/domain/quote';
import { bloom117 } from './agendaBloom117';
import { OrderPhoto117 } from './orderParts117.web';
import type { useOrders117 } from './useOrders117';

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
function stageStep(state: string): number {
  if (state === 'cancelado') return 5;
  if (state === 'entregado') return 4;
  if (state === 'en_camino') return 3;
  if (state === 'listo') return 2;
  if (state === 'en_produccion') return 1;
  return 0;
}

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

function rowNode(row: AgendaItem117, props: OrdersProps117, h: H117): React.ReactNode {
  const cancelled = row.order.state === 'cancelado';
  const step = stageStep(row.order.state);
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
    <button type="button" className="order agOrder" data-testid="ag-order" disabled={h.busy} onClick={() => h.open(row.order.id)}>
      <OrderPhoto117 photos={props.photos} item={row} className="agPhoto" />
      <span className="agWhen">{row.turn}</span>
      <span className={`agState agStep${step}`}><Glyph k={step} />{row.stage}</span>
      <span className="agWho"><strong>{who}</strong>{sub ? <span>{sub}</span> : null}</span>
      <span className="agAddr">{addr}</span>
      <span className="agFolio"><b>{folio}</b>{origin ? <> · {origin}</> : null}</span>
      <span className={`agPay${!cancelled && row.balance <= 0 ? ' agPaid' : ''}`}>{pay}</span>
      <Icon name="right" />
    </button>
  );
}

export function Agenda117({ props, h }: { props: OrdersProps117; h: H117 }) {
  const today = localDate(new Date());
  const [period, setPeriod] = React.useState(0);
  const [exact, setExact] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [mode, setMode] = React.useState<string>(DEFAULT_MODE);
  const [searching, setSearching] = React.useState(true);
  const [month, setMonth] = React.useState(() => today.slice(0, 7));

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
  const days = Array.from({ length: last }, (_, idx) => {
    const n = idx + 1;
    const key = `${monthKey}-${String(n).padStart(2, '0')}`;
    const count = counts.get(key) ?? 0;
    const picked = key === selected || (period === 2 && !exact && key >= today && key <= shiftDay(today, 6));
    const label = `${fmtDay(key, true, today)}${count ? `, ${count} por entregar` : ''}`;
    return (
      <button key={key} type="button" className={`agDay ${key}${count ? ' hasOrders' : ''}${key === today ? ' isToday' : ''}`} aria-label={label} aria-pressed={picked} aria-current={key === today ? 'date' : undefined} style={idx === 0 ? { gridColumn: String(startCol) } : undefined} disabled={h.busy} onClick={() => { setExact(key); setMonth(key.slice(0, 7)); }}>
        <span>{n}</span>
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
  const nodes: React.ReactNode[] = [];
  let prev = '';
  let done = false;
  const sorted = visible.slice().sort((a, b) => Number(activeRow(b)) - Number(activeRow(a)));
  for (const row of sorted) {
    const active = activeRow(row);
    if (!active && !done) {
      done = true;
      prev = '';
      if (live && many) nodes.push(<h2 className="agClosed" key="agClosed">Pedidos cerrados</h2>);
    }
    const day = dayOf(row);
    if (many && day !== prev) {
      prev = day;
      nodes.push(<h3 className="agGroup" key={`group-${row.order.id}`}>{day ? fmtDay(day, true, today) : 'Sin fecha'}</h3>);
    }
    nodes.push(
      <React.Fragment key={row.order.id}>
        {rowNode(row, props, h)}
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
      </React.Fragment>,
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
    <div className="agBoard" data-testid="agenda-page" aria-busy={h.busy}>
      <div className="agAlmanac">
        <img className="agBloom" src={bloom117} alt="" />
        <div id="agCalendar" role="group" aria-label="Calendario de entregas">
          <div className="agMonth">
            <button type="button" className="agPrev" aria-label="Mes anterior" disabled={h.busy} onClick={() => setMonth((m) => shiftMonth(m, -1))}><Icon name="left" /></button>
            <h2 aria-live="polite">{monthTitle}</h2>
            <button type="button" className="agNext" aria-label="Mes siguiente" disabled={h.busy} onClick={() => setMonth((m) => shiftMonth(m, 1))}><Icon name="right" /></button>
          </div>
          <div className="agDates">
            {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((d) => <span key={d} aria-hidden="true">{d}</span>)}
            {days}
          </div>
          <div className="agKey"><i></i>Con entregas pendientes</div>
        </div>
      </div>
      <section className="agContent">
        <div id="agTools">
          <div className="agHead"><h1>Agenda</h1></div>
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
              <input id="agQuery" type="search" data-testid="ag-search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Folio, cliente o fecha" aria-label="Buscar por folio, encargo, fecha, cliente, teléfono, ramo o domicilio" />
              <button type="button" className="agClear" aria-label="Borrar búsqueda" hidden={!query} disabled={h.busy} onClick={() => setQuery('')}><Icon name="x" /></button>
            </div>
          </div>
        </div>
        {h.error ? <div className="msg warn" role="alert">{h.error}</div> : null}
        <div id="results">
          {show ? <div className="deliveryFilter"><label>Mostrar <select value={mode} onChange={(e) => setMode(e.target.value)} disabled={h.busy} aria-label="Mostrar pedidos">{MODES.map((m) => <option key={m} value={m}>{m}</option>)}</select></label></div> : null}
          <div className="agSummary"><span role="status">{summary}</span></div>
          {nodes.length ? nodes : (
            <div className="stack">
              <p>{emptyMessage}</p>
              <div className="actions">
                {hasFilters ? <button type="button" className="btn light" disabled={h.busy} onClick={showAll}>Ver todos</button> : null}
                <button type="button" className="btn light" disabled={h.busy} onClick={() => h.refresh()}>Reintentar</button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
