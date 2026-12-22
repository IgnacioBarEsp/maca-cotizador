import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  NOTICE_GROUPS117,
  clearDismissals117,
  filterVisibleNotices117,
  readDismissals117,
  writeDismissals117,
  type NoticeDismissal117,
  type StorageLike117,
  type WorkshopNotice117,
} from '../order/notices117';
import { purchaseStyle117 } from './purchaseStyle117';
import { noticesStyle117 } from './noticesStyle117';
import { noticesStyle118 } from './noticesStyle118';
import { kitReducedMotion } from '../platform/kitWeb';
import { playSound } from '../platform/sounds';

type DismissState117 = {
  scope: string;
  entries: NoticeDismissal117[];
  last: WorkshopNotice117 | null;
};

const initialDismissState117 = (storageKey: string, storage?: StorageLike117 | null): DismissState117 => ({
  scope: storageKey,
  entries: readDismissals117(storageKey, storage),
  last: null,
});

/**
 * Descarte y recuperación de Avisos, compartidos por la campana y la bandeja. La clave de almacenamiento es por
 * cuenta y taller; un cambio de alcance lee lo suyo y jamás reutiliza lo de la sesión anterior.
 */
export function useNoticesDismissals117(
  storageKey: string,
  notices: readonly WorkshopNotice117[],
  storage?: StorageLike117 | null,
) {
  const [state, setState] = useState<DismissState117>(() => initialDismissState117(storageKey, storage));
  const scoped = state.scope === storageKey ? state : initialDismissState117(storageKey, storage);
  const { entries, last: lastDismissed } = scoped;

  const filtered = useMemo(() => filterVisibleNotices117(notices, entries), [notices, entries]);

  const dismiss = useCallback((notice: WorkshopNotice117): boolean => {
    const next: NoticeDismissal117[] = [
      ...entries.filter((entry) => entry.id !== notice.id),
      { id: notice.id, version: notice.version },
    ];
    if (!writeDismissals117(storageKey, next, storage)) return false;
    setState({ scope: storageKey, entries: next, last: notice });
    return true;
  }, [entries, storage, storageKey]);

  const undo = useCallback((): WorkshopNotice117 | null => {
    if (!lastDismissed) return null;
    const next = entries.filter((entry) => !(entry.id === lastDismissed.id && entry.version === lastDismissed.version));
    if (!writeDismissals117(storageKey, next, storage)) return null;
    setState({ scope: storageKey, entries: next, last: null });
    return lastDismissed;
  }, [entries, lastDismissed, storage, storageKey]);

  const recover = useCallback((): number | null => {
    const hidden = filterVisibleNotices117(notices, entries).hidden;
    if (!clearDismissals117(storageKey, storage)) return null;
    setState({ scope: storageKey, entries: [], last: null });
    return hidden.length;
  }, [entries, notices, storage, storageKey]);

  return {
    entries,
    visible: filtered.visible,
    hiddenCount: filtered.hidden.length,
    lastDismissed,
    dismiss,
    undo,
    recover,
  };
}

export type Notices117Props = {
  /** Avisos ya ordenados y sin los descartes vigentes. */
  notices: readonly WorkshopNotice117[];
  /** Descartados que siguen vigentes: habilitan «Recuperar avisos descartados». */
  hiddenCount: number;
  lastDismissed?: WorkshopNotice117 | null;
  onDismiss: (notice: WorkshopNotice117) => boolean;
  onUndo: () => WorkshopNotice117 | null;
  onRecover: () => number | null;
  onOpen: (notice: WorkshopNotice117) => void;
  onAgenda: () => void;
  onBack: () => void;
  /** Foco al regresar de un destino: el aviso abierto, o el encabezado si no hay ID. */
  focusNoticeId?: string | null;
  focusToken?: number;
  /** Presentación v1.18 con campana, pizarrón, grupos reales y filtros reales (#651). */
  variant118?: boolean;
};

const SHORT_GROUP_LABELS118: Record<string, string> = {
  pedidos: 'Pedidos', cobros: 'Cobros', cotizaciones: 'Cotizaciones', fechas: 'Fechas', personas: 'Personas',
};

function BackArrow117() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12H4m7-7-7 7 7 7" />
    </svg>
  );
}

function focusable117(node: HTMLElement | null | undefined): node is HTMLElement {
  return !!node && typeof node.focus === 'function' && node.isConnected !== false;
}

export function Notices117(props: Notices117Props) {
  const {
    notices, hiddenCount, lastDismissed, onDismiss, onUndo, onRecover, onOpen, onAgenda, onBack,
    focusNoticeId = null, focusToken = 0, variant118 = false,
  } = props;
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [filter118, setFilter118] = useState<string | null>(null);
  const [ringing118, setRinging118] = useState(false);
  const bellSeen118 = useRef(false);
  const undoRef = useRef<HTMLButtonElement | null>(null);
  const openRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [live, setLive] = useState('');
  const [undoSignal, setUndoSignal] = useState(0);
  const [recoverSignal, setRecoverSignal] = useState(0);
  const [restoredFocus, setRestoredFocus] = useState<{ id: string; token: number } | null>(null);
  const restoreToken = useRef(0);

  // Al entrar o volver de un dato: foco en la fila del aviso; si no está, en el título.
  useEffect(() => {
    const apply = (): boolean => {
      const row = focusNoticeId ? openRefs.current.get(focusNoticeId) : null;
      if (row && focusable117(row)) {
        try { row.focus(); return true; } catch { /* sigue el encabezado */ }
      }
      const heading = headingRef.current;
      if (focusable117(heading)) {
        try { heading.focus(); return true; } catch { return false; }
      }
      return false;
    };
    if (apply()) return;
    const timer = setTimeout(() => { apply(); }, 0);
    return () => clearTimeout(timer);
  }, [focusNoticeId, focusToken]);

  // P-130: «Deshacer» recibe el foco de inmediato; el foco no salta a otro botón de descarte.
  useEffect(() => {
    if (undoSignal === 0 || !lastDismissed) return;
    const apply = (): boolean => {
      const button = undoRef.current;
      if (!focusable117(button)) return false;
      try { button.focus(); return true; } catch { return false; }
    };
    if (apply()) return;
    const timer = setTimeout(() => { apply(); }, 0);
    return () => clearTimeout(timer);
  }, [undoSignal, lastDismissed]);

  // Al deshacer, el aviso recuperado recupera el foco.
  useEffect(() => {
    if (!restoredFocus) return;
    const apply = (): boolean => {
      const row = openRefs.current.get(restoredFocus.id);
      if (!focusable117(row)) return false;
      try { row.focus(); return true; } catch { return false; }
    };
    if (apply()) return;
    const timer = setTimeout(() => { apply(); }, 0);
    return () => clearTimeout(timer);
  }, [restoredFocus]);

  // Al recuperar, el enlace desaparece: el foco pasa al título y el estado anuncia cuántos volvieron.
  useEffect(() => {
    if (recoverSignal === 0) return;
    const apply = (): boolean => {
      const heading = headingRef.current;
      if (!focusable117(heading)) return false;
      try { heading.focus(); return true; } catch { return false; }
    };
    if (apply()) return;
    const timer = setTimeout(() => { apply(); }, 0);
    return () => clearTimeout(timer);
  }, [recoverSignal]);

  const handleDismiss = (notice: WorkshopNotice117): void => {
    const saved = onDismiss(notice);
    if (!saved) {
      setLive('No se pudo guardar el descarte. El aviso sigue en la lista.');
      return;
    }
    setLive(`Se descartó «${notice.title}».`);
    setUndoSignal((value) => value + 1);
  };

  const handleUndo = (): void => {
    const restored = onUndo();
    if (!restored) {
      setLive('No se pudo deshacer. El aviso sigue descartado.');
      return;
    }
    restoreToken.current += 1;
    setRestoredFocus({ id: restored.id, token: restoreToken.current });
    setLive(`Se recuperó «${restored.title}».`);
  };

  const handleRecover = (): void => {
    const count = onRecover();
    if (count === null) {
      setLive('No se pudieron recuperar los avisos descartados.');
      return;
    }
    setLive(count === 1 ? 'Se recuperó 1 aviso descartado.' : `Se recuperaron ${count} avisos descartados.`);
    setRecoverSignal((value) => value + 1);
  };

  useEffect(() => {
    if (!variant118 || bellSeen118.current || notices.length === 0 || kitReducedMotion()) return;
    bellSeen118.current = true;
    setRinging118(true);
    playSound('petalo');
    const timer = setTimeout(() => setRinging118(false), 1300);
    return () => clearTimeout(timer);
  }, [variant118, notices.length]);

  const countLabel = notices.length === 1 ? '1 aviso' : `${notices.length} avisos`;
  const groupCounts118 = NOTICE_GROUPS117.map((group) => ({ ...group, count: notices.filter((notice) => notice.group === group.id).length }));
  const visibleNotices = variant118 && filter118 ? notices.filter((notice) => notice.group === filter118) : notices;

  return (
    <div className={`buy117 notices117${variant118 ? ' notices118' : ''}`} data-workshop-screen="Notices117" data-testid="notices-page">
      <style>{purchaseStyle117 + noticesStyle117 + (variant118 ? noticesStyle118 : '')}</style>
      <div className="wrap">
        <header className="noticesHead">
          <button type="button" className="link back" data-testid="notices-back" onClick={onBack}>
            <BackArrow117 />
            Volver
          </button>
          <h1 ref={headingRef} tabIndex={-1} data-testid="notices-title">Avisos</h1>
          {variant118 ? (
            <span className={`noticesBell118${ringing118 ? ' ringing' : ''}${notices.length ? ' has' : ''}`} aria-hidden="true" data-testid="notices-bell">
              <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 5.5c-6.4 0-10 4.7-10 11v6l-3.4 5.2h26.8L30 22.5v-6c0-6.3-3.6-11-10-11Z" fill={notices.length ? '#e9c27a' : 'none'} />
                <path d="M16.8 31.2a3.4 3.4 0 0 0 6.4 0M20 3.2v2.3" />
                <path d="M7.5 14c-2 3-2 7 0 10M32.5 14c2 3 2 7 0 10" className="noticesBellWave118" />
              </svg>
              {notices.length ? <b>{notices.length}</b> : null}
            </span>
          ) : null}
          <span className="tag gold reviewCount" data-testid="notices-count">{countLabel}</span>
        </header>

        {lastDismissed ? (
          <div className="noticesUndo" data-testid="notices-undo-bar">
            <span>Descartaste «{lastDismissed.title}».</span>
            <button ref={undoRef} type="button" data-testid="notices-undo" onClick={handleUndo}>
              Deshacer
            </button>
          </div>
        ) : null}

        <p className="noticesStatus" role="status" aria-live="polite" aria-atomic="true" data-testid="notices-status">{live}</p>

        {variant118 && notices.length > 0 ? (
          <>
            <div className="noticesBoard118" role="list" aria-label="Avisos por tipo" data-testid="notices-board">
              {groupCounts118.filter((group) => group.count > 0).map((group) => (
                <span className="noticesBoardItem118" role="listitem" key={group.id}>
                  <i className={`noticesBoardIcon118 group-${group.id}`} aria-hidden="true" />
                  <b>{group.count}</b>
                  <small>{SHORT_GROUP_LABELS118[group.id] ?? group.title}</small>
                </span>
              ))}
            </div>
            <div className="noticesFilters118" role="group" aria-label="Filtrar avisos">
              <button type="button" data-testid="notices-filter-all" aria-pressed={filter118 === null} onClick={() => setFilter118(null)}>Todo</button>
              {groupCounts118.map((group) => (
                <button key={group.id} type="button" data-testid={`notices-filter-${group.id}`} aria-pressed={filter118 === group.id} disabled={group.count === 0} onClick={() => setFilter118(group.id)}>
                  {SHORT_GROUP_LABELS118[group.id] ?? group.title}
                </button>
              ))}
            </div>
          </>
        ) : null}

        {notices.length === 0 ? (
          <section className="panel noticesPanel noticesEmpty" data-testid="notices-empty">
            <p>Estás al día. La agenda sigue disponible.</p>
            <button type="button" className="btn" data-testid="notices-agenda" onClick={onAgenda}>
              Ir a Agenda
            </button>
          </section>
        ) : visibleNotices.length === 0 ? (
          <section className="panel noticesPanel noticesEmpty" data-testid="notices-filter-empty">
            <p>No hay avisos en este grupo.</p>
            <button type="button" className="btn" data-testid="notices-filter-clear" onClick={() => setFilter118(null)}>Ver todos</button>
          </section>
        ) : (
          NOTICE_GROUPS117.map((group) => {
            const rows = visibleNotices.filter((notice) => notice.group === group.id);
            if (rows.length === 0) return null;
            return (
              <section className="panel noticesPanel" key={group.id} data-notice-group={group.id}>
                <h2>
                  {variant118 ? <i className={`noticesGroupIcon118 group-${group.id}`} aria-hidden="true" /> : null}
                  {group.title}
                  {variant118 ? <span className="noticesGroupCount118">{rows.length}</span> : null}
                </h2>
                <ul className="noticesList" aria-label={group.title}>
                  {rows.map((notice) => (
                    <li className="noticesRow" key={`${notice.id}\u0002${notice.version}`} data-notice-id={notice.id} data-notice-kind={notice.kind}>
                      {variant118 ? <span className={`noticesRowArt118 group-${notice.group}`} aria-hidden="true" /> : null}
                      <button
                        ref={(node) => {
                          if (node) openRefs.current.set(notice.id, node);
                          else openRefs.current.delete(notice.id);
                        }}
                        type="button"
                        className="noticesOpen"
                        data-testid="notice-open"
                        onClick={() => onOpen(notice)}
                      >
                        <strong>{notice.title}</strong>
                        <small>{notice.detail}</small>
                      </button>
                      <button
                        type="button"
                        className="noticesDismiss"
                        data-testid="notice-dismiss"
                        aria-label={`Descartar ${notice.title}`}
                        title={`Descartar ${notice.title}`}
                        onClick={() => handleDismiss(notice)}
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        )}

        {hiddenCount > 0 ? (
          <div className="noticesRecover">
            <button type="button" data-testid="notices-recover" onClick={handleRecover}>
              Recuperar avisos descartados
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default Notices117;
