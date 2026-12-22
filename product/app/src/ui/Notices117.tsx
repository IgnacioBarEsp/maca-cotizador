import { useCallback, useMemo, useState } from 'react';
import {
  clearDismissals117,
  filterVisibleNotices117,
  readDismissals117,
  writeDismissals117,
  type NoticeDismissal117,
  type StorageLike117,
  type WorkshopNotice117,
} from '../order/notices117';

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
  variant118?: boolean;
};

/** La bandeja v1.17 es solo web; en Android ConnectedQuote conserva Dates117 en modo alertsOnly. */
export function Notices117(_props: Notices117Props): null {
  return null;
}

export default Notices117;
