import { useCallback, useEffect, useRef, useState } from 'react';
import { parseStockKey541, type Mode541 } from '../../../shared/src/domain/shelf117';
import type {
  Change541,
  Props541,
  PurchaseOrder541,
  Range541,
  ShelfRow541,
  Source541,
} from '../order/purchaseTypes117';
import { purchases117 } from '../order/purchases117';
import { CountShelf117 } from './CountShelf117.web';
import { purchaseStyle117 } from './purchaseStyle117';
import { catalogoV118Style } from './catalogoV118Style';

const PERIODS = ['Hoy', 'Mañana', '7 días', 'Todos', 'Fechas'] as const;
type Period = 0 | 1 | 2 | 3 | 4;

const MODES: readonly Mode541[] = ['Al entregar', 'Al marcar listo', 'Manual'];

const LOAD_ERROR = 'No se pudieron cargar los pedidos. Inténtalo de nuevo.';
const SAVE_ERROR = 'No se pudo guardar el cambio. Inténtalo de nuevo.';
const DATE_ERROR = 'Elige una fecha final igual o posterior a la inicial.';
const PRESENTATION_HOLD_STOCK_ERROR =
  'Las existencias con presentación están en pausa. No se guardó el cambio.';

declare const process: { env: Record<string, string | undefined> };

function isPresentationStock541(row: ShelfRow541): boolean {
  return parseStockKey541(row.key)?.presentationId != null;
}

function lockedStockKeys117(source: Source541): Set<string> {
  return new Set(
    purchases117(source, { from: '', to: '' }).rows
      .filter(isPresentationStock541)
      .map((row) => row.key),
  );
}

function parseDay(day: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return null;
  const year = Number(match[1] ?? '');
  const month = Number(match[2] ?? '');
  const date = Number(match[3] ?? '');
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(date)) {
    return null;
  }
  const time = Date.UTC(year, month - 1, date);
  const value = new Date(time);
  if (
    value.getUTCFullYear() !== year ||
    value.getUTCMonth() !== month - 1 ||
    value.getUTCDate() !== date
  ) {
    return null;
  }
  return time;
}

function addDays(day: string, amount: number): string {
  const time = parseDay(day);
  if (time === null) return '';
  return new Date(time + amount * 86400000).toISOString().slice(0, 10);
}

function formatDay(day: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return day;
  const year = match[1];
  const month = match[2];
  const date = match[3];
  if (!year || !month || !date) return day;
  return `${date}/${month}/${year}`;
}

function units(qty: number, unit: string): string {
  const n = qty / 100;
  if (n === 0.5 && unit === 'paquete') return '½ paquete';
  if (!unit) return `${n}`;
  return `${n} ${unit}${n > 1 ? 's' : ''}`;
}

function isMode(value: string): value is Mode541 {
  return value === 'Al entregar' || value === 'Al marcar listo' || value === 'Manual';
}

function modeHelp(mode: Mode541): string {
  if (mode === 'Al entregar') {
    return 'Al marcar listo, se apartan los insumos. Se descuentan al confirmar la entrega o la recolección.';
  }
  if (mode === 'Al marcar listo') {
    return 'Al volver a preparación, se repone lo descontado.';
  }
  return 'Tú actualizas las cantidades en Compras.';
}

function rangeFor(
  period: Period,
  today: string,
  from: string,
  to: string,
): { range: Range541 | null; invalid: boolean } {
  if (period === 0) {
    return { range: { from: today, to: today }, invalid: false };
  }
  if (period === 1) {
    const next = addDays(today, 1) || today;
    return { range: { from: next, to: next }, invalid: false };
  }
  if (period === 2) {
    const end = addDays(today, 6) || today;
    return { range: { from: today, to: end }, invalid: false };
  }
  if (period === 3) {
    return { range: { from: '', to: '' }, invalid: false };
  }
  if (!from || !to) {
    return { range: null, invalid: true };
  }
  const startTime = parseDay(from);
  const endTime = parseDay(to);
  if (startTime === null || endTime === null || startTime > endTime) {
    return { range: null, invalid: true };
  }
  return { range: { from, to }, invalid: false };
}

type Undo541 =
  | { kind: 'count'; values: { key: string; total: number }[]; message: string }
  | { kind: 'mark'; token: string; previous: boolean; expected: boolean; message: string }
  | { kind: 'mode'; mode: Mode541; expected: Mode541; message: string };

export function Purchases117(props: Props541) {
  const [source, setSource] = useState<Source541 | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>(0);
  const [from, setFrom] = useState<string>(() => props.today);
  const [to, setTo] = useState<string>(() => addDays(props.today, 6) || props.today);
  const [count, setCount] = useState<{ key: string | null } | null>(null);
  const [dialogError, setDialogError] = useState('');
  const [undo, setUndo] = useState<Undo541 | null>(null);

  const mountedRef = useRef(false);
  const busyRef = useRef(false);
  const sourceRef = useRef<Source541 | null>(null);
  const loadRef = useRef(props.load);
  const saveRef = useRef(props.save);
  loadRef.current = props.load;
  saveRef.current = props.save;

  const busy = loading || saving;

  const applySource = useCallback((next: Source541) => {
    sourceRef.current = next;
    setSource(next);
  }, []);

  const reload = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    if (mountedRef.current) {
      setLoading(true);
      setError(null);
      setDialogError('');
      setCount(null);
    }
    try {
      const next = await loadRef.current();
      if (!mountedRef.current) return;
      applySource(next);
      setUndo(null);
      setError(null);
    } catch {
      if (mountedRef.current) setError(LOAD_ERROR);
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setLoading(false);
    }
  }, [applySource]);

  useEffect(() => {
    mountedRef.current = true;
    void reload();
    return () => {
      mountedRef.current = false;
    };
  }, [reload]);

  const performSave = useCallback(
    async (base: Source541, change: Change541): Promise<Source541 | null> => {
      if (busyRef.current) return null;
      busyRef.current = true;
      if (mountedRef.current) {
        setSaving(true);
        setError(null);
      }
      try {
        const next = await saveRef.current(base, change);
        if (!mountedRef.current) return null;
        applySource(next);
        setError(null);
        return next;
      } catch {
        if (mountedRef.current) setError(SAVE_ERROR);
        return null;
      } finally {
        busyRef.current = false;
        if (mountedRef.current) setSaving(false);
      }
    },
    [applySource],
  );

  const presentationsHold =
    process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true';

  const openCount = (key: string | null) => {
    if (!props.canEdit || busyRef.current || !sourceRef.current) return;
    setDialogError('');
    setCount({ key });
  };

  const closeCount = () => {
    if (busyRef.current) return;
    setCount(null);
    setDialogError('');
  };

  const saveMode = async (mode: Mode541) => {
    if (!props.canEdit || busyRef.current) return;
    const base = sourceRef.current;
    if (!base) return;
    const previous = purchases117(base, { from: '', to: '' }).mode;
    if (previous === mode) return;
    const next = await performSave(base, { kind: 'mode', mode });
    if (!next) return;
    if (mountedRef.current) {
      setUndo({
        kind: 'mode',
        mode: previous,
        expected: mode,
        message: 'Modo de descuento actualizado',
      });
    }
  };

  const toggleMark = async (token: string, on: boolean) => {
    if (!props.canEdit || busyRef.current) return;
    const base = sourceRef.current;
    if (!base) return;
    const previous = purchases117(base, { from: '', to: '' }).bought.includes(token);
    if (previous === on) return;
    const next = await performSave(base, { kind: 'mark', token, on });
    if (!next) return;
    if (mountedRef.current) {
      setUndo({
        kind: 'mark',
        token,
        previous,
        expected: on,
        message: on ? 'Compra marcada' : 'Compra desmarcada',
      });
    }
  };

  const submitCount = async (change: Change541) => {
    if (!props.canEdit || busyRef.current) return;
    if (change.kind !== 'count') return;
    const base = sourceRef.current;
    if (!base) return;

    if (presentationsHold) {
      const lockedKeys = lockedStockKeys117(base);
      if (change.values.some((value) => lockedKeys.has(value.key))) {
        if (mountedRef.current) setDialogError(PRESENTATION_HOLD_STOCK_ERROR);
        return;
      }
    }

    const latest = purchases117(base, { from: '', to: '' });
    const totalsByKey = new Map<string, number>();
    for (const row of latest.rows) {
      totalsByKey.set(row.key, row.total);
    }

    const previous: { key: string; total: number }[] = [];
    for (const value of change.values) {
      const total = totalsByKey.get(value.key);
      if (total !== undefined) {
        previous.push({ key: value.key, total });
      }
    }
    const canUndo = previous.length > 0 && previous.length === change.values.length;

    const next = await performSave(base, change);
    if (!next) {
      if (mountedRef.current) setDialogError(SAVE_ERROR);
      return;
    }
    if (mountedRef.current) {
      setDialogError('');
      setCount(null);
      setUndo(canUndo ? {
        kind: 'count',
        values: previous,
        message: changedCountText(change.values.length),
      } : null);
    }
  };

  function changedCountText(n: number): string {
    return n === 1 ? 'Existencia actualizada' : `${n} existencias actualizadas`;
  }

  const undoLast = async () => {
    if (!props.canEdit || busyRef.current || undo === null) return;
    const base = sourceRef.current;
    if (!base) return;
    if (undo.kind === 'count') {
      if (presentationsHold) {
        const lockedKeys = lockedStockKeys117(base);
        if (undo.values.some((entry) => lockedKeys.has(entry.key))) {
          if (mountedRef.current) setError(PRESENTATION_HOLD_STOCK_ERROR);
          return;
        }
      }
      const next = await performSave(base, { kind: 'count', values: undo.values });
      if (!next) return;
      if (mountedRef.current) setUndo(null);
      return;
    }
    if (undo.kind === 'mode') {
      const latest = purchases117(base, { from: '', to: '' });
      if (latest.mode !== undo.expected) {
        if (mountedRef.current) {
          setError('No se pudo deshacer: el modo cambió después.');
          setUndo(null);
        }
        return;
      }
      const next = await performSave(base, { kind: 'mode', mode: undo.mode });
      if (!next) return;
      if (mountedRef.current) setUndo(null);
      return;
    }
    const latest = purchases117(base, { from: '', to: '' });
    const currentMarked = latest.bought.includes(undo.token);
    if (currentMarked !== undo.expected) {
      if (mountedRef.current) {
        setError('No se pudo deshacer: la compra cambió después.');
        setUndo(null);
      }
      return;
    }
    const next = await performSave(base, { kind: 'mark', token: undo.token, on: undo.previous });
    if (!next) return;
    if (mountedRef.current) setUndo(null);
  };

  const periodInfo = rangeFor(period, props.today, from, to);
  const range = periodInfo.range;
  const view = source && range ? purchases117(source, range) : null;
  const allRows =
    presentationsHold && source
      ? purchases117(source, { from: '', to: '' }).rows
      : [];
  const lockedPresentationKeys = presentationsHold
    ? new Set(
        allRows.filter(isPresentationStock541).map((row) => row.key),
      )
    : new Set<string>();
  const hasLockedPresentations = lockedPresentationKeys.size > 0;
  const allStockRowsLocked =
    presentationsHold &&
    allRows.length > 0 &&
    allRows.every(isPresentationStock541);
  const undoBlocked =
    presentationsHold &&
    undo !== null &&
    undo.kind === 'count' &&
    undo.values.some((entry) => lockedPresentationKeys.has(entry.key));

  const boughtSet = new Set<string>(view ? view.bought : []);
  const orderById = new Map<string, PurchaseOrder541>();
  if (view) {
    for (const order of view.orders) {
      orderById.set(order.id, order);
    }
  }

  const pendingOrders = view ? view.orders.filter((order) => !order.ready) : [];
  const readyOrders = view ? view.orders.filter((order) => order.ready) : [];
  const purchaseRows = view ? view.rows.filter((row) => row.required > 0) : [];
  const missingRows = purchaseRows.filter((row) => row.need > 0);
  const coveredRows = purchaseRows.filter((row) => row.need <= 0);
  const stockRows = view ? view.rows.filter((row) => row.total > 0) : [];
  const markedCount = missingRows.reduce(
    (total, row) => total + (boughtSet.has(row.token) ? 1 : 0),
    0,
  );

  let countRows: readonly ShelfRow541[] = [];
  if (count && source) {
    if (count.key === null) {
      countRows = view ? view.rows : purchases117(source, { from: '', to: '' }).rows;
    } else if (view) {
      countRows = view.rows.filter((row) => row.key === count.key);
    }
  }

  const renderOrder = (order: PurchaseOrder541) => (
    <button
      key={order.id}
      type="button"
      className="orderRow"
      data-testid="buy-order"
      onClick={() => props.openOrder(order.id)}
    >
      <span>{order.title}</span>
      <small>
        {formatDay(order.day)} · {order.folio}
      </small>
    </button>
  );

  const renderPurchase = (row: ShelfRow541, covered: boolean) => {
    const missing = !covered && row.need > 0;
    const checked = boughtSet.has(row.token);
    const stockRowLocked = lockedPresentationKeys.has(row.key);
    const packNote =
      row.need > 0 && row.pack > 1
        ? `${Math.ceil(row.need / (row.pack * 100))} paq. de ${row.pack} si compras por paquete`
        : '';

    return (
      <div
        key={row.key}
        className={`purchase${covered ? ' covered' : ''}`}
        data-testid="buy-row"
      >
        {missing ? (
          <input
            type="checkbox"
            data-testid="buy-check"
            aria-label={`Compré ${row.name}`}
            checked={checked}
            disabled={!props.canEdit || busy}
            onChange={(event) => {
              void toggleMark(row.token, event.currentTarget.checked);
            }}
          />
        ) : null}
        <details>
          <summary>
            <span>{row.name}</span>
            <b data-testid={missing ? 'buy-need' : undefined}>
              {missing ? units(row.need, row.unit) : 'Completo'}
            </b>
            <small>
              Necesitas {units(row.required, row.unit)} · Disponibles{' '}
              {units(row.available, row.unit)}
              {row.held > 0 ? ` · Apartados ${units(row.held, row.unit)}` : ''}
            </small>
          </summary>
          {packNote ? <small>{packNote}</small> : null}
          {row.orders.map((part) => {
            const order = orderById.get(part.id);
            return (
              <button
                key={part.id}
                type="button"
                className="orderRow"
                onClick={() => props.openOrder(part.id)}
              >
                <span>
                  {order ? order.title : 'Pedido'} · {units(part.qty, row.unit)}
                </span>
                {order ? (
                  <small>
                    {formatDay(order.day)} · {order.folio}
                  </small>
                ) : null}
              </button>
            );
          })}
          <button
            type="button"
            className="link"
            data-testid="buy-edit"
            disabled={!props.canEdit || busy || stockRowLocked}
            onClick={() => openCount(row.key)}
          >
            Anotar cuánto tengo
          </button>
        </details>
      </div>
    );
  };

  const readyNote = (order: PurchaseOrder541): string => {
    if (order.mode === 'Al marcar listo') return 'Descuento al marcar listo';
    if (order.mode === 'Manual') return 'Control manual';
    return 'Reservado hasta la entrega';
  };

  return (
    <div className="buy117 ck118" data-testid="buy-page" aria-busy={busy} data-workshop-screen="Purchases117">
      <style>{purchaseStyle117 + catalogoV118Style}</style>
      <div className="wrap">
        <header className="head">
          <button type="button" className="link" onClick={props.back}>
            Volver
          </button>
          <h1>Compras</h1>
          <button type="button" className="link" onClick={props.stock}>
            Flores e insumos
          </button>
        </header>

        {loading ? (
          <p className="muted" role="status">
            Cargando…
          </p>
        ) : null}

        {!loading && !source && error ? (
          <div className="stack" role="alert">
            <p className="warn">{error}</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                void reload();
              }}
            >
              Reintentar
            </button>
          </div>
        ) : null}

        {!loading && !source && !error ? (
          <p className="muted" role="status">
            Sin pedidos por ahora.
          </p>
        ) : null}

        {!loading && source ? (
          <div className="stack">
            <div className="spread wrap">
              <p>Flores y insumos para tus pedidos confirmados.</p>
              <button
                type="button"
                className="link"
                disabled={!props.canEdit || busy || allStockRowsLocked}
                onClick={() => openCount(null)}
              >
                En el taller
              </button>
            </div>

            <div className="chips">
              {PERIODS.map((label, index) => {
                const value = index as Period;
                return (
                  <button
                    key={label}
                    type="button"
                    className={`chip${period === value ? ' on' : ''}`}
                    data-testid={`buy-period-${value}`}
                    aria-pressed={period === value}
                    onClick={() => setPeriod(value)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {period === 4 ? (
              <div className="twos">
                <label>
                  <span>Desde</span>
                  <input
                    type="date"
                    data-testid="buy-from"
                    value={from}
                    onChange={(event) => setFrom(event.currentTarget.value)}
                  />
                </label>
                <label>
                  <span>Hasta</span>
                  <input
                    type="date"
                    data-testid="buy-to"
                    value={to}
                    onChange={(event) => setTo(event.currentTarget.value)}
                  />
                </label>
              </div>
            ) : null}

            {error ? (
              <div className="spread wrap" role="alert">
                <p className="warn">{error}</p>
                <button
                  type="button"
                  className="btn light"
                  onClick={() => {
                    void reload();
                  }}
                >
                  Reintentar
                </button>
              </div>
            ) : null}

            {periodInfo.invalid ? (
              <p className="warn" role="alert">
                {DATE_ERROR}
              </p>
            ) : view ? (
              <div className="shopGrid">
                <section className="stack">
                  <div className="spread wrap">
                    <h2>Por comprar</h2>
                    {missingRows.length > 0 ? (
                      <b role="status">
                        {markedCount} de {missingRows.length} en bolsa
                      </b>
                    ) : null}
                  </div>

                  <div>
                    {missingRows.length > 0 ? (
                      missingRows.map((row) => renderPurchase(row, false))
                    ) : pendingOrders.length > 0 ? (
                      <p className="good">Tienes todo para estos pedidos.</p>
                    ) : (
                      <p className="muted">
                        Sin pedidos por preparar en estas fechas.{' '}
                        {period !== 3 ? (
                          <button
                            type="button"
                            className="link"
                            onClick={() => setPeriod(3)}
                          >
                            Ver todos
                          </button>
                        ) : null}
                      </p>
                    )}
                  </div>

                  {coveredRows.length > 0 ? (
                    <details>
                      <summary>Ya tienes suficiente ({coveredRows.length})</summary>
                      {coveredRows.map((row) => renderPurchase(row, true))}
                    </details>
                  ) : null}

                  {missingRows.length > 0 ? (
                    <small>
                      Marca lo que llevas en la bolsa. Las marcas no cambian tus existencias.
                    </small>
                  ) : null}
                </section>

                <aside className="stack">
                  <section className="shelfNote stack">
                    <h2>En el taller</h2>
                    {hasLockedPresentations ? (
                      <p className="msg" role="status" data-testid="stock-hold-notice">
                        Las existencias con presentación están en solo lectura
                        por la pausa. Las legadas se pueden editar.
                      </p>
                    ) : null}
                    <button
                      type="button"
                      className="btn"
                      data-testid="buy-full"
                      disabled={!props.canEdit || busy || allStockRowsLocked}
                      onClick={() => openCount(null)}
                    >
                      En el taller
                    </button>
                    {undo !== null ? (
                      <>
                        <p className="ck-note" role="status">{undo.message}</p>
                        <button
                          type="button"
                          className="btn light"
                          data-testid="buy-undo"
                          disabled={!props.canEdit || busy || undo === null || undoBlocked}
                          onClick={() => {
                            void undoLast();
                          }}
                        >
                          Deshacer
                        </button>
                      </>
                    ) : null}

                    {stockRows.length > 0 ? (
                      <details>
                        <summary>Ver existencias</summary>
                        {stockRows.map((row) => (
                          <div className="spread" key={row.key}>
                            <span>
                              {row.name}
                              {row.held > 0 ? (
                                <small>Apartados · {units(row.held, row.unit)}</small>
                              ) : null}
                            </span>
                            <b>{units(row.total, row.unit)}</b>
                          </div>
                        ))}
                      </details>
                    ) : null}

                    <label className="stack">
                      <span>Descontar flores e insumos</span>
                      <select
                        data-testid="buy-mode"
                        value={view.mode}
                        disabled={!props.canEdit || busy}
                        onChange={(event) => {
                          const value = event.currentTarget.value;
                          if (isMode(value)) {
                            void saveMode(value);
                          }
                        }}
                      >
                        {MODES.map((mode) => (
                          <option key={mode} value={mode}>
                            {mode}
                          </option>
                        ))}
                      </select>
                    </label>
                    <small>
                      {modeHelp(view.mode)} Los ramos ya listos conservan su ajuste.
                    </small>
                  </section>

                  <section>
                    <h2>Por preparar · {pendingOrders.length}</h2>
                    {pendingOrders.map((order) => renderOrder(order))}
                  </section>

                  {readyOrders.length > 0 ? (
                    <details>
                      <summary>Listos y en camino ({readyOrders.length})</summary>
                      <small>Ya no se incluyen entre los faltantes.</small>
                      {readyOrders.map((order, index) => (
                        <div className="stack" key={`${order.id}-${index}`}>
                          {renderOrder(order)}
                          <small>{readyNote(order)}</small>
                          {order.ingredients.map((item, itemIndex) => (
                            <div className="spread" key={`${item.key}-${itemIndex}`}>
                              <span>{item.name}</span>
                              <b>{units(item.qty, item.unit)}</b>
                            </div>
                          ))}
                        </div>
                      ))}
                    </details>
                  ) : null}
                </aside>
              </div>
            ) : null}
          </div>
        ) : null}

        {count && source && props.canEdit ? (
          <CountShelf117
            rows={countRows}
            single={count.key !== null}
            close={closeCount}
            submit={(change) => {
              void submitCount(change);
            }}
            busy={busy}
            error={dialogError}
            items={source.items}
          />
        ) : null}
      </div>
    </div>
  );
}
