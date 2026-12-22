import * as React from 'react';
import { kitPencil } from '../platform/kitWeb';
import { QuoteMotion118 } from './QuoteMotion118.web';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BIN_NOTICE555 } from './MoveToBin555.web';
import type { DraftRow117 } from '../quote/listDrafts117';
import {
  QUOTE_FILTERS_118,
  groupQuoteRows118,
  quoteFilterCounts118,
  selectQuoteRows118,
  type QuoteFilter118,
  type QuoteRow118,
} from '../quote/marks118';
import { registrarFilaGestos118, type AccionGestos118, type FilaGestos118 } from './gestosWeb118';
import {
  activarControlHermano118,
  controlHermano118,
  estaDeshabilitado118,
  hayDomGestos118,
} from './gestosAdaptadores118';
import type { QuoteGestureIntentKind118 } from './quoteIntent118';
import { safeHomePhoto117 } from './quoteHome117';
import { draftList118Style } from './draftList118Style';
import {
  Glyph118,
  QuotePhoto118,
  SplitMoney118,
  VacioRamo118,
  quoteDetailKind118,
  quoteStateLabel118,
  quoteState118,
  splitQuoteTitle118,
  todayIso118,
  type QuoteViewRow118,
} from './quoteViews118';

type LegacyFilter117 = 'Borradores' | 'Por responder' | 'Aceptadas' | 'Sin interes' | 'Falta apartar';
export type DraftFilter117 = QuoteFilter118 | LegacyFilter117;

type DraftList117Props = {
  rows: readonly DraftRow117[];
  lastId: string | null;
  night: boolean;
  textScale: number;
  back: boolean;
  waiting: boolean;
  filter?: DraftFilter117;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onFilter: (filter?: DraftFilter117) => void;
  onHome: () => void;
  onPick: (id: string) => void;
  /** #647: optional sidecar actions; QuoteDesk wires them to the shared writer. */
  onArchive?: (id: string, archived: boolean) => Promise<boolean | void> | boolean | void;
  onMoveToBin?: (id: string) => Promise<string | null | void> | string | null | void;
  onUndoMoveToBin?: (id: string, opId: string) => Promise<boolean | void> | boolean | void;
  canSaveModel117?: boolean;
  onOpenOrder118?: (orderId: string, receipt?: boolean) => void;
  /** #657 Major 2: intención declarativa ligada a la cotización exacta y a la sesión. */
  onGestureIntent118?: (id: string, kind: QuoteGestureIntentKind118) => void;
  /** Fotos privadas ya resueltas por W1, con clave row.id. */
  photos?: ReadonlyMap<string, string>;
  /** Ramos reales opcionales para resolver foto por nombre si photos no viene por id. */
  bouquets?: readonly { id: string; name: string }[];
};

const FILTER_ICONS: readonly ('' | 'wait' | 'pen' | 'hourglass' | 'check' | 'down')[] = ['', 'wait', 'pen', 'hourglass', 'check', 'down'];
const FILTER_CAPTIONS: Partial<Record<QuoteFilter118, string>> = {
  'Esperan respuesta': 'Las que esperan respuesta de la clienta',
  'Sin compartir': 'Las que aún no compartes',
  Vencidas: 'Las que ya vencieron',
  Apartadas: 'Las que ya son pedido',
  Archivadas: 'Las que guardaste aparte. Desliza o mantén una para sacarla',
};

function initialFilter(filter: DraftFilter117 | undefined, waiting: boolean): QuoteFilter118 {
  if (filter === 'Por responder' || waiting) return 'Esperan respuesta';
  if (filter === 'Falta apartar') return 'Apartadas';
  if (filter === 'Borradores') return 'Sin compartir';
  if (filter === 'Archivar' as unknown as DraftFilter117) return 'Archivadas';
  if (filter !== undefined && (QUOTE_FILTERS_118 as readonly string[]).includes(filter)) return filter as QuoteFilter118;
  return 'Todas';
}

function Trazo118(): React.ReactElement {
  return (
    <svg className="trazo" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 5.4C19 3.1 37 6.6 55 4.7S85 3.2 98 4.9" />
    </svg>
  );
}

function normalizeName118(value: string): string {
  try {
    return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  } catch {
    return value.toLowerCase().trim();
  }
}

export function DraftList117({
  rows,
  night,
  textScale,
  back,
  waiting,
  filter,
  loading,
  failed,
  onRetry,
  onFilter,
  onHome,
  onPick,
  onArchive,
  onMoveToBin,
  onUndoMoveToBin,
  canSaveModel117,
  onOpenOrder118,
  onGestureIntent118,
  photos,
  bouquets,
}: DraftList117Props) {
  void back;
  void onHome;
  const isWeb = true;
  const effectiveTextScale = isWeb && Number.isFinite(textScale) && textScale > 0 ? textScale : 1;
  const scale = Math.min(2, Math.max(1, effectiveTextScale));

  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState<QuoteFilter118>(() => initialFilter(filter, waiting));
  useEffect(() => {
    setCurrent(initialFilter(filter, waiting));
  }, [filter, waiting]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmBin, setConfirmBin] = useState<QuoteRow118 | null>(null);
  const [moved, setMoved] = useState<{ id: string; title: string; opId: string | null; busy: boolean } | null>(null);
  const [actionError, setActionError] = useState<{ id: string; action: 'archive' | 'move' | 'undo'; message: string } | null>(null);
  const [archOpen, setArchOpen] = useState(false);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const onArchiveRef = useRef(onArchive);
  onArchiveRef.current = onArchive;
  const onMoveToBinRef = useRef(onMoveToBin);
  onMoveToBinRef.current = onMoveToBin;
  const canSaveModelRef = useRef(canSaveModel117);
  canSaveModelRef.current = canSaveModel117;
  const onOpenOrderRef = useRef(onOpenOrder118);
  onOpenOrderRef.current = onOpenOrder118;
  const onGestureIntentRef = useRef(onGestureIntent118);
  onGestureIntentRef.current = onGestureIntent118;

  useEffect(() => {
    if (!hayDomGestos118()) return undefined;
    const idDeFila = (el: HTMLElement): string => {
      const raw = el.getAttribute('data-testid') ?? '';
      return raw.startsWith('draft-row-') ? raw.slice('draft-row-'.length) : '';
    };
    const filaDe = (el: HTMLElement): (DraftRow117 & { orderId?: string; hasPayments?: boolean }) | null => {
      const id = idDeFila(el);
      if (!id) return null;
      return rowsRef.current.find((row) => row.id === id) as (DraftRow117 & { orderId?: string; hasPayments?: boolean }) | undefined ?? null;
    };
    const botonDe = (el: HTMLElement, tipo: 'archive' | 'bin'): HTMLButtonElement | null => {
      const control = controlHermano118(el, `[data-testid^="draft-${tipo}-"]`);
      return control && !estaDeshabilitado118(control) ? control : null;
    };
    const pedirGesto = (id: string, kind: QuoteGestureIntentKind118): void => {
      const intent = onGestureIntentRef.current;
      if (intent) intent(id, kind);
      else onPickRef.current(id);
    };
    const spec: FilaGestos118 = {
      id: 'cotizaciones-taller-118',
      sel: '[data-testid^="draft-row-"]',
      puede: (el) => !!filaDe(el),
      izq: (el) => {
        const row = filaDe(el);
        if (!row) return [];
        const acts: AccionGestos118[] = [];
        if (!row.booked) {
          acts.push({
            t: 'Compartir', ico: 'compartir', tono: 'verde',
            puede: () => {
              const actual = filaDe(el);
              return !!actual && !actual.booked;
            },
            run: () => pedirGesto(row.id, 'share'),
          });
        }
        if (onArchiveRef.current && botonDe(el, 'archive')) {
          acts.push({
            t: row.archived === true ? 'Sacar del archivo' : 'Archivar',
            ico: row.archived === true ? 'sacar' : 'archivar',
            tono: 'tinta',
            puede: () => !!onArchiveRef.current && !!botonDe(el, 'archive'),
            run: (target) => { activarControlHermano118(target, '[data-testid^="draft-archive-"]'); },
          });
        }
        return acts;
      },
      menu: (el) => {
        const row = filaDe(el);
        if (!row) return null;
        const items: AccionGestos118[] = [
          {
            t: 'Abrir la cotización', ico: 'abrir',
            run: () => onPickRef.current(row.id),
          },
        ];
        if (!row.booked) {
          items.push({
            t: 'Compartir por WhatsApp', ico: 'compartir', tono: 'verde',
            run: () => pedirGesto(row.id, 'share'),
          });
          items.push({
            t: 'Copiar el mensaje', ico: 'copiar',
            run: () => pedirGesto(row.id, 'copyMessage'),
          });
          if (canSaveModelRef.current === true && row.status === 'borrador') {
            items.push({
              t: 'Guardar como ramo nuevo', ico: 'receta',
              run: () => pedirGesto(row.id, 'saveModel'),
            });
          }
        } else {
          const orderId = row.orderId;
          if (orderId !== undefined && onOpenOrderRef.current) {
            items.push({
              t: 'Ver el pedido', ico: 'abrir',
              run: () => onOpenOrderRef.current?.(orderId),
            });
            if (row.hasPayments === true) {
              items.push({
                t: 'Ver el comprobante', ico: 'comprobante',
                run: () => onOpenOrderRef.current?.(orderId, true),
              });
            }
          }
        }
        if (onArchiveRef.current && botonDe(el, 'archive')) {
          items.push({
            t: row.archived === true ? 'Sacar del archivo' : 'Archivar',
            ico: row.archived === true ? 'sacar' : 'archivar',
            tono: 'tinta',
            run: (target) => { activarControlHermano118(target, '[data-testid^="draft-archive-"]'); },
          });
        }
        if (onMoveToBinRef.current && row.archived !== true && botonDe(el, 'bin')) {
          items.push({
            t: 'Eliminar', ico: 'cancelar', tono: 'rojo',
            run: (target) => { activarControlHermano118(target, '[data-testid^="draft-bin-"]'); },
          });
        }
        return {
          t: row.title,
          s: row.detail || 'Mis cotizaciones',
          items,
        };
      },
    };
    const desregistrar = registrarFilaGestos118(spec);
    return () => { desregistrar(); };
  }, []);

  React.useEffect(() => {
    if (!confirmBin) return undefined;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || busyId !== null) return;
      event.preventDefault();
      event.stopPropagation();
      setConfirmBin(null);
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [confirmBin, busyId]);

  const today = useMemo(() => todayIso118(), []);
  const projected = rows as readonly QuoteRow118[];
  const counts = useMemo(() => quoteFilterCounts118(projected, query), [projected, query]);
  const selection = useMemo(() => selectQuoteRows118(projected, query, current), [projected, query, current]);
  const groups = useMemo(() => groupQuoteRows118(selection, today), [selection, today]);
  const trimmedQuery = query.trim();
  const isEmpty = selection.length === 0;
  const totalVisible = rows.filter((row) => row.archived !== true && row.binned !== true && row.discarded !== true).length;
  const waitingCount = counts['Esperan respuesta'];
  const archivedRows = useMemo(() => rows.filter((row) => row.archived === true), [rows]);

  const applyFilter = (next: QuoteFilter118): void => {
    if (next !== current) kitPencil();
    setCurrent(next);
    onFilter(next);
  };

  const doArchive = async (row: QuoteRow118): Promise<void> => {
    if (busyId !== null) return;
    if (!onArchive) {
      setActionError({ id: row.id, action: 'archive', message: 'No se pudo guardar el cambio. Reintentar.' });
      return;
    }
    setBusyId(row.id);
    setActionError(null);
    try {
      const result = await onArchive(row.id, row.archived !== true);
      if (result === false) throw new Error('failed');
    } catch {
      setActionError({ id: row.id, action: 'archive', message: 'No se pudo guardar el cambio. Reintentar.' });
    } finally {
      setBusyId(null);
    }
  };

  const confirmMove = async (): Promise<void> => {
    const row = confirmBin;
    if (!row || busyId !== null) return;
    setBusyId(row.id);
    setActionError(null);
    try {
      if (!onMoveToBin) throw new Error('missing');
      const result = await onMoveToBin(row.id);
      if (result === null) throw new Error('failed');
      setConfirmBin(null);
      setMoved({
        id: row.id,
        title: row.title,
        opId: typeof result === 'string' ? result : null,
        busy: false,
      });
    } catch {
      setActionError({ id: row.id, action: 'move', message: 'No se pudo mover a la papelera. Reintentar.' });
    } finally {
      setBusyId(null);
    }
  };

  const undoMove = async (): Promise<void> => {
    if (!moved || moved.busy) return;
    if (!moved.opId || !onUndoMoveToBin) {
      setActionError({ id: moved.id, action: 'undo', message: 'No se pudo deshacer. Reintentar.' });
      return;
    }
    setMoved({ ...moved, busy: true });
    setActionError(null);
    try {
      const result = await onUndoMoveToBin(moved.id, moved.opId);
      if (result === false) throw new Error('failed');
      setMoved(null);
    } catch {
      setMoved({ ...moved, busy: false });
      setActionError({ id: moved.id, action: 'undo', message: 'No se pudo deshacer. Reintentar.' });
    }
  };

  const bouquetByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const bouquet of bouquets ?? []) map.set(normalizeName118(bouquet.name), bouquet.id);
    return map;
  }, [bouquets]);

  const photoFor = (row: DraftRow117, name: string): string | undefined => {
    const viewRow = row as unknown as QuoteViewRow118;
    const fromRow = safeHomePhoto117(typeof viewRow.photo === 'string' ? viewRow.photo : undefined);
    if (fromRow) return fromRow;
    const direct = safeHomePhoto117(photos?.get(row.id));
    if (direct) return direct;
    const modelId = typeof viewRow.modelId === 'string' && viewRow.modelId.length > 0
      ? viewRow.modelId
      : (row as unknown as { modelId?: string }).modelId;
    if (photos && typeof modelId === 'string' && modelId.length > 0) {
      const byModel = safeHomePhoto117(photos.get(modelId));
      if (byModel) return byModel;
    }
    if (photos && bouquets) {
      const bouquetId = bouquetByName.get(normalizeName118(name));
      if (bouquetId) {
        const byId = safeHomePhoto117(photos.get(bouquetId));
        if (byId) return byId;
      }
    }
    return undefined;
  };

  const emptyMessage = trimmedQuery.length > 0
    ? `Ninguna cotización con «${trimmedQuery}».`
    : 'No hay cotizaciones aquí.';

  const renderRow = (row: QuoteRow118): React.ReactElement => {
    const viewRow = row as unknown as QuoteViewRow118;
    const parsed = splitQuoteTitle118(row.title, undefined);
    const state = quoteState118(viewRow);
    const stamp = quoteStateLabel118(state);
    const photo = photoFor(row as DraftRow117, parsed.name);
    const price = parsed.price;
    return (
      <div className="qslot" key={row.id}>
        <button
          type="button"
          className="row"
          data-testid={`draft-row-${row.id}`}
          data-act="open-quote"
          data-q={row.id}
          data-k={`q-${row.id}`}
          data-state={quoteDetailKind118(viewRow)}
          onClick={() => onPick(row.id)}
        >
          <span className="arch" aria-hidden="true"><QuotePhoto118 photo={photo} /></span>
          <span className="grow">
            <span className="who">{parsed.name}</span>
            <span className="small" style={{ display: 'block' }}>
              {/* detalle canónico con spans de estado */}
              <DetailInline118 row={viewRow} today={today} />
            </span>
          </span>
          <span className="end">
            <span className={`q-sello q-${state}`} aria-hidden="true">{stamp}</span>
            {(row as DraftRow117).reviewPrice
              ? <span className="w-gold" data-testid="draft-review-price">Revisar precio</span>
              : price ? <SplitMoney118 text={price} /> : null}
          </span>
        </button>
        <button
          type="button"
          className="m118-sr-action"
          data-testid={`draft-archive-${row.id}`}
          tabIndex={-1}
          aria-label={row.archived === true ? 'Sacar del archivo' : 'Archivar'}
          disabled={busyId !== null}
          onClick={(event) => { event.stopPropagation(); void doArchive(row); }}
        >
          {row.archived === true ? 'Sacar del archivo' : 'Archivar'}
        </button>
        <button
          type="button"
          className="m118-sr-action"
          data-testid={`draft-bin-${row.id}`}
          tabIndex={-1}
          aria-label="Mover a la papelera"
          disabled={busyId !== null || row.archived === true}
          onClick={(event) => { event.stopPropagation(); setActionError(null); setConfirmBin(row); }}
        >
          Mover a la papelera
        </button>
      </div>
    );
  };

  return (
    <div
      className="m118-cots"
      data-m={night ? 'noche' : 'dia'}
      data-v="d"
      data-rel="1"
      data-forma="A"
      data-li="A"
      data-t={scale >= 1.5 ? '200' : undefined}
      style={{ ['--t' as string]: String(scale), ['--td' as string]: scale >= 1.5 ? '1.5' : '1' } as React.CSSProperties}
      data-testid="draft-list"
    >
      <style>{draftList118Style}</style>
      <div className="wrap wide m118-wrap m118-wide">
        <h1 tabIndex={-1} data-k="h1" data-testid="draft-title">Mis cotizaciones</h1>
        <p className="small ohsub" data-testid="draft-summary">
          {totalVisible} en total<span className="sep"> ·</span> {waitingCount} {waitingCount === 1 ? 'espera' : 'esperan'} respuesta
        </p>
        <div className="catbody">
          <label className="search">
            <span className="sr">Buscar en mis cotizaciones</span>
            <Glyph118 name="search" />
            <input
              type="search"
              data-testid="draft-search"
              data-k="cots-q"
              value={query}
              onChange={(event) => { onFilter(); setQuery(event.target.value); }}
              placeholder="Busca un ramo"
              autoComplete="off"
            />
          </label>
          <div className="strip filt cotsf">
            <span className="chipset" role="radiogroup" aria-label="Qué cotizaciones ver">
              {QUOTE_FILTERS_118.map((label, index) => {
                const active = current === label;
                const icon = FILTER_ICONS[index] ?? '';
                const displayLabel = label === 'Vencidas' ? 'Cerradas' : label;
                return (
                  <button
                    key={label}
                    type="button"
                    className={`chip${icon ? ' qi' : ''}`}
                    role="radio"
                    aria-checked={active}
                    tabIndex={active ? 0 : -1}
                    data-act="cots-f"
                    data-v={label}
                    data-k={`cots-f-${label}`}
                    data-testid={`draft-filter-${index}`}
                    {...(icon ? { title: displayLabel } : {})}
                    onClick={() => applyFilter(label)}
                  >
                    <span className="w">
                      {icon ? <><Glyph118 name={icon} /><span className="cl">{displayLabel}</span></> : displayLabel}
                      {active ? <Trazo118 /> : null}
                    </span>
                    <span className="cnt">{counts[label]}</span>
                  </button>
                );
              })}
            </span>
          </div>
          {FILTER_CAPTIONS[current] ? <p className="small cotscap" aria-hidden="true">{FILTER_CAPTIONS[current]}</p> : null}

          {actionError !== null ? (
            <div className="m118-action-error" role="alert" aria-live="assertive">
              <p className="small">{actionError.message}</p>
              <button
                type="button"
                className="link strong"
                data-testid="draft-action-retry"
                onClick={() => {
                  const row = projected.find((item) => item.id === actionError.id);
                  setActionError(null);
                  if (actionError.action === 'archive' && row) void doArchive(row);
                  else if (actionError.action === 'move' && row) setConfirmBin(row);
                  else if (actionError.action === 'undo') void undoMove();
                }}
              >
                Reintentar
              </button>
            </div>
          ) : null}

          <QuoteMotion118 kind="ticket" allowExit>
            {moved !== null ? (
              <div className="m118-notice" data-q118-motion="ticket" role="status" aria-live="polite" data-testid="draft-bin-notice">
                <p>{`${moved.title}. ${BIN_NOTICE555}`}</p>
                <button type="button" data-testid="draft-bin-undo" disabled={moved.busy} onClick={() => { void undoMove(); }}>
                  {moved.busy ? 'Restaurando…' : 'Deshacer'}
                </button>
              </div>
            ) : null}
          </QuoteMotion118>

          {failed ? (
            <div className="empty" data-testid="draft-failed">
              <p className="small">No se pudieron leer las cotizaciones</p>
              <button type="button" className="link strong" data-testid="draft-retry" onClick={onRetry}>Reintentar</button>
            </div>
          ) : loading ? (
            <div className="empty"><p className="small" aria-live="polite">Cargando.</p></div>
          ) : isEmpty ? (
            <div className="empty" data-testid="draft-empty">
              <VacioRamo118 />
              <p className="small" aria-live="polite">{emptyMessage}</p>
              <button type="button" className="link strong" data-testid="draft-empty-action" onClick={onHome}>Cotizar un ramo</button>
            </div>
          ) : (
            <>
              {groups.map((group) => (
                <section className="blk cotsg" aria-label={group.title} key={group.title}>
                  <p className="small strong lbl3">{group.title}</p>
                  <div className="list qlist">
                    {group.rows.map((row) => renderRow(row))}
                  </div>
                </section>
              ))}
              {archivedRows.length > 0 ? (
                <section className="blk cotsg cots-arch" aria-label="Archivadas">
                  <button
                    type="button"
                    className="row arch-t"
                    data-testid="draft-archived-toggle"
                    aria-expanded={archOpen}
                    onClick={() => setArchOpen((open) => !open)}
                  >
                    <span className="grow">
                      <span className="small strong lbl3">Archivadas</span><span className="small"> {archivedRows.length}</span>
                    </span>
                    <span className="end" aria-hidden="true"><Glyph118 name={archOpen ? 'chevu' : 'chevd'} /></span>
                  </button>
                  {archOpen ? (
                    <div className="list qlist">
                      {archivedRows.map((row) => renderRow(row))}
                    </div>
                  ) : null}
                </section>
              ) : null}
            </>
          )}
        </div>
      </div>

      {confirmBin !== null ? (
        <div className="m118-modal-overlay" role="dialog" aria-modal="true" aria-label="Mover a la papelera" data-testid="draft-bin-overlay">
          <div className="m118-modal-sheet" data-testid="draft-bin-sheet">
            <h2>Mover a la papelera</h2>
            <p className="strong">{confirmBin.title}</p>
            <p>Se conserva completa. Puedes recuperarla después en Papelera.</p>
            <div className="m118-modal-actions">
              <button type="button" className="m118-modal-btn" data-testid="draft-bin-keep" disabled={busyId !== null} autoFocus onClick={() => setConfirmBin(null)}>
                Conservar
              </button>
              <button type="button" className="m118-modal-btn primary" data-testid="draft-bin-confirm" disabled={busyId !== null} onClick={() => { void confirmMove(); }}>
                {busyId !== null ? 'Moviendo…' : 'Mover a la papelera'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Detalle en línea dentro del span.small de la fila (mismos nodos de texto que el canon). */
function DetailInline118({ row, today }: { row: QuoteViewRow118; today: string }): React.ReactElement {
  const state = quoteState118(row);
  const rel = (() => {
    const d = row.day ?? row.sortDay ?? '';
    if (!d) return '';
    if (d === today) return 'hoy';
    const yDate = new Date(`${today}T12:00:00`);
    if (Number.isFinite(yDate.getTime())) {
      yDate.setDate(yDate.getDate() - 1);
      const p = (n: number) => (n < 10 ? `0${n}` : String(n));
      const yesterday = `${yDate.getFullYear()}-${p(yDate.getMonth() + 1)}-${p(yDate.getDate())}`;
      if (d === yesterday) return 'ayer';
    }
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
    if (m) {
      const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
      const month = months[Number(m[2]) - 1] ?? '';
      if (month) return `${Number(m[3])} de ${month}`;
    }
    return d;
  })();
  if (state === 'apartada') {
    return (<><span className="w-green strong">Apartada</span> {rel}<span className="sep"> ·</span> ya es pedido</>);
  }
  if (state === 'aceptada') {
    return (<><span className="w-green strong">Aceptada</span> {rel}<span className="sep"> ·</span> falta apartar</>);
  }
  if (state === 'vencida') {
    return (<>Compartida {rel}<span className="sep"> ·</span> <span className="w-gold strong">venció</span></>);
  }
  if (state === 'espera') {
    return (<>Compartida {rel}<span className="sep"> ·</span> <span className="wait">espera respuesta</span></>);
  }
  if (state === 'nointeres') {
    return (<>Compartida {rel}<span className="sep"> ·</span> <span className="wait">no le interesó</span></>);
  }
  if (state === 'archivada') {
    return (<>Archivada {rel}</>);
  }
  return (<>{`Guardada ${rel}, sin compartir`}</>);
}
