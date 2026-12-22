import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import { money117 } from '../quote/publicCard117';
import { formatShopDate } from '../catalog/format';
import { OrderPhoto117 } from './orderParts117.web';
import { ModalDialog117 } from './modalDialog117';
import {
  MIS_PEDIDOS_TABS_118,
  misPedidosCounts118,
  readMisPedidos118,
  selectMisPedidos118,
  type MisPedidoRow118,
  type MisPedidosTab118,
} from '../order/misPedidos118';
import { archiveOrder118, moveOrderToBin118, restoreOrderFromBin118, unarchiveOrder118 } from '../order/marks118';
import { reopenOrder117 } from '../order/actions117';
import type { CatalogDeps } from '../catalog/repository';
import { ordersStyle118 } from './ordersStyle118';

const EMPTY_COPY: Record<MisPedidosTab118, { title: string; text: string }> = {
  entregados: { title: 'Aún no hay entregas', text: 'Cuando entregues un pedido, aparece aquí.' },
  archivados: { title: 'Nada archivado', text: 'En la Agenda, mantén un pedido entregado y elige «Archivar». En la computadora, arrástralo a la caja.' },
  cancelados: { title: 'Ningún cancelado', text: 'Los pedidos que canceles se quedan aquí, por si alguno se reactiva.' },
};

const dateText = (value: string): string => {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatShopDate(`${value}T12:00:00`, new Date());
  return formatShopDate(value, new Date());
};

const trashIcon = (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5" />
  </svg>
);

const searchIcon = (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4.4-4.4" />
  </svg>
);

const ramoFallback = (
  <svg className="k16-ramo" viewBox="0 0 40 48" fill="none" aria-hidden="true">
    <path d="M20 46V26" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M20 34c-5-1-8-4-9-8 4 0 8 2 9 6M20 38c5-1 8-4 9-8-4 0-8 2-9 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="20" cy="17" r="4" fill="currentColor" opacity=".22" />
    <path d="M20 7c2.4 2.8 2.4 5.6 0 7.6-2.4-2-2.4-4.8 0-7.6ZM20 19.4c2.4 2.8 2.4 5.6 0 7.6-2.4-2-2.4-4.8 0-7.6ZM11.5 13c3.6.2 5.5 2 5.6 4.8-3.2-.2-5.1-1.8-5.6-4.8ZM28.5 13c-3.6.2-5.5 2-5.6 4.8 3.2-.2 5.1-1.8 5.6-4.8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

const outcomeCopy = (item: AgendaItem117): string => {
  const outcome = item.order.fields.cancelOutcome;
  if (outcome === 'reembolso') return 'Al cancelar se devolvió el dinero. Reactivar lo anota como devuelto y el pedido vuelve a «Falta anticipo».';
  if (outcome === 'credito') return 'Al cancelar quedó un crédito a favor. Reactivar no cambia los pagos: el saldo se ve en el pedido.';
  return 'El pedido volverá a su estado anterior y conservará su historial.';
};

export type MisPedidosProps118 = {
  props: OrdersProps117;
  openOrder: (orderId: string) => void;
  onBack?: () => void;
  initialTab?: MisPedidosTab118;
  admin?: boolean;
  snapshot?: unknown;
  load?: () => Promise<AgendaItem117[]>;
};

export function MisPedidos118({ props, openOrder, onBack, initialTab = 'entregados', admin, snapshot, load }: MisPedidosProps118) {
  const isAdmin = admin ?? props.isAdmin === true;
  const [rows, setRows] = useState<AgendaItem117[] | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<MisPedidosTab118>(initialTab);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [alert, setAlert] = useState('');
  const [undo, setUndo] = useState<{ orderId: string; opId: string; name: string } | null>(null);
  const [reopenItem, setReopenItem] = useState<AgendaItem117 | null>(null);
  const [reopenError, setReopenError] = useState('');
  const alive = useRef(true);
  const seq = useRef(0);
  const tabRefs = useRef<Partial<Record<MisPedidosTab118, HTMLButtonElement | null>>>({});
  const reopenTriggerRef = useRef<HTMLButtonElement | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const reload = useCallback(() => {
    const mine = ++seq.current;
    const work = loadRef.current ? loadRef.current() : readMisPedidos118(propsRef.current);
    work.then((next) => {
      if (!alive.current || seq.current !== mine) return;
      setRows(next);
      setError('');
    }, () => {
      if (alive.current && seq.current === mine) setError('No se pudo leer Mis pedidos. Intenta de nuevo.');
    });
  }, []);

  useEffect(() => { reload(); }, [reload, snapshot]);

  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;

  const mutateMark = async (work: (deps: CatalogDeps, live: () => boolean) => Promise<unknown>): Promise<unknown> => {
    if (props.canWrite && !props.canWrite('pedidos')) throw new Error('No tienes permiso de pedidos.');
    const result = await props.mutate((deps, live) => work(deps, () => (live ? live() : propsRef.current.current())));
    if (result === null) throw new Error('No se pudo guardar. Revisa tu sesión y permisos.');
    return result;
  };

  const fail = (cause: unknown, fallback: string): void => {
    setNotice('');
    setAlert(cause instanceof Error && cause.message ? cause.message : fallback);
  };

  const archive = async (row: MisPedidoRow118) => {
    if (busy) return;
    const name = row.item.meta.buyer || row.item.order.description || 'Pedido';
    setBusy(row.item.order.id);
    setAlert('');
    try {
      await mutateMark(async (deps, live) => {
        await archiveOrder118(deps, live, row.item.order.id, true);
        return true;
      });
      setUndo(null);
      setNotice(`${name}: archivado. Ya no sale en la Agenda.`);
      reload();
    } catch (cause) {
      fail(cause, 'No se pudo archivar el pedido.');
    } finally {
      if (alive.current) setBusy(null);
    }
  };

  const unarchive = async (row: MisPedidoRow118) => {
    if (busy) return;
    const name = row.item.meta.buyer || row.item.order.description || 'Pedido';
    setBusy(row.item.order.id);
    setAlert('');
    try {
      await mutateMark(async (deps, live) => {
        await unarchiveOrder118(deps, live, row.item.order.id);
        return true;
      });
      setUndo(null);
      setNotice(`${name}: de vuelta en la Agenda.`);
      reload();
    } catch (cause) {
      fail(cause, 'No se pudo sacar del archivo.');
    } finally {
      if (alive.current) setBusy(null);
    }
  };

  const sendToBin = async (row: MisPedidoRow118) => {
    if (busy) return;
    const name = row.item.meta.buyer || row.item.order.description || 'Pedido';
    setBusy(row.item.order.id);
    setAlert('');
    try {
      const opId = await mutateMark(async (deps, live) => {
        const op = await moveOrderToBin118(deps, live, row.item.order.id);
        if (!op) throw new Error('Este pedido ya no está disponible.');
        return op.opId;
      });
      if (typeof opId !== 'string') throw new Error('No se pudo mandar a la Papelera.');
      setUndo({ orderId: row.item.order.id, opId, name });
      setNotice(`${name}: a la Papelera.`);
      reload();
    } catch (cause) {
      fail(cause, 'No se pudo mandar a la Papelera.');
    } finally {
      if (alive.current) setBusy(null);
    }
  };

  const undoBin = async () => {
    if (!undo || busy) return;
    const current = undo;
    setBusy(current.orderId);
    setAlert('');
    try {
      await mutateMark(async (deps, live) => {
        const op = await restoreOrderFromBin118(deps, live, current.orderId, current.opId);
        if (!op) throw new Error('No se pudo deshacer. El pedido sigue en la Papelera.');
        return true;
      });
      setUndo(null);
      setNotice(`${current.name}: de vuelta en Mis pedidos.`);
      reload();
    } catch (cause) {
      fail(cause, 'No se pudo deshacer. El pedido sigue en la Papelera.');
    } finally {
      if (alive.current) setBusy(null);
    }
  };

  const confirmReopen = async () => {
    if (!reopenItem || busy) return;
    const item = reopenItem;
    setBusy(item.order.id);
    setReopenError('');
    try {
      const result = await reopenOrder117(props, item);
      setReopenItem(null);
      setAlert('');
      setNotice(`Reactivación pendiente: Pedido ${item.order.folio}. Te avisaremos cuando quede confirmada.`);
      reload();
    } catch (cause) {
      setReopenError(cause instanceof Error && cause.message ? cause.message : 'No se pudo reactivar el pedido.');
    } finally {
      if (alive.current) setBusy(null);
    }
  };

  const counts = rows === null ? { entregados: 0, archivados: 0, cancelados: 0 } : misPedidosCounts118(rows);
  const visible = rows === null ? [] : selectMisPedidos118(rows, tab, query);
  const meta = MIS_PEDIDOS_TABS_118.find((entry) => entry.id === tab) ?? MIS_PEDIDOS_TABS_118[0]!;
  const empty = EMPTY_COPY[tab];

  const onTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    const current = MIS_PEDIDOS_TABS_118.findIndex((entry) => entry.id === tab);
    let next = current;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + MIS_PEDIDOS_TABS_118.length) % MIS_PEDIDOS_TABS_118.length;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % MIS_PEDIDOS_TABS_118.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = MIS_PEDIDOS_TABS_118.length - 1;
    const target = MIS_PEDIDOS_TABS_118[next];
    if (!target || target.id === tab) return;
    event.preventDefault();
    setTab(target.id);
    setQuery('');
    setUndo(null);
    tabRefs.current[target.id]?.focus();
  };

  return (
    <div className="answer117 people117 orders117 orders118 misPedidos118" data-testid="mis-pedidos-screen" data-workshop-screen="MisPedidos118">
      <style>{ordersStyle118}</style>
      <div className="wrap">
        <div className="head">
          {onBack ? <button type="button" className="link" data-testid="mis-pedidos-back" onClick={onBack}>Volver</button> : null}
          <h1>Mis pedidos</h1>
        </div>
        <div className="panel stack k16-mp">
          <p className="k16-sub" data-testid="mis-pedidos-counts">
            {counts.entregados} entregados · {counts.archivados} archivados · {counts.cancelados} cancelados
          </p>
          <div className="k6-seg k16-seg" role="radiogroup" aria-label="Qué ver" onKeyDown={onTabKeyDown}>
            {MIS_PEDIDOS_TABS_118.map((entry) => (
              <button key={entry.id} type="button" role="radio" data-testid={`mis-pedidos-tab-${entry.id}`}
                ref={(node) => { tabRefs.current[entry.id] = node; }}
                tabIndex={tab === entry.id ? 0 : -1}
                aria-checked={tab === entry.id}
                onClick={() => { setTab(entry.id); setQuery(''); setUndo(null); }}>
                <span className="k16-tab-w">{entry.label}</span> <span className="k16-n" data-count>{counts[entry.id]}</span>
              </button>
            ))}
          </div>
          {rows !== null && rows.length > 3 ? (
            <label className="k16-busca">
              <span className="sr">Busca por clienta, ramo o folio</span>
              {searchIcon}
              <input type="search" data-testid="mis-pedidos-search" aria-label="Busca por clienta, ramo o folio"
                placeholder="Busca por clienta, ramo o folio" value={query}
                onChange={(event) => setQuery(event.currentTarget.value)} />
            </label>
          ) : null}
          <div role="status" aria-live="polite" tabIndex={-1}>
            {notice ? (
              <p className="msg" data-testid="mis-pedidos-notice">
                {notice}
                {undo ? (
                  <button type="button" className="link" data-testid="mis-pedidos-undo" disabled={busy !== null}
                    onClick={() => { void undoBin(); }}> Deshacer</button>
                ) : null}
              </p>
            ) : null}
          </div>
          {alert ? <p className="msg warn" role="alert" data-testid="mis-pedidos-alert">{alert}</p> : null}
          {error ? <p className="msg warn" role="alert" data-testid="mis-pedidos-error">{error}</p> : null}
          {rows === null && !error ? <p role="status">Cargando Mis pedidos…</p> : null}
          {rows !== null && visible.length === 0 ? (
            <div className="k16-vacio" data-testid="mis-pedidos-empty">
              <b>{query.trim() ? 'Nada con esa búsqueda.' : empty.title}</b>
              {!query.trim() ? <p>{empty.text}</p> : null}
            </div>
          ) : null}
          {visible.length > 0 ? (
            <div className="k16-lista" data-testid="mis-pedidos-list">
              {visible.map((row) => {
                const { item } = row;
                const buyer = item.meta.buyer || 'Clienta';
                const ramo = [item.meta.job, item.order.description].filter(Boolean).join(' · ') || 'Ramo';
                const when = dateText(row.when || item.order.deliveryDate);
                const due = tab !== 'cancelados' && item.balance > 0 ? item.balance : 0;
                const canReopen = tab === 'cancelados' && isAdmin && item.order.fields.anonymizedAt == null;
                return (
                  <article key={item.order.id} className="k16-p" data-testid="mis-pedidos-row" data-order-id={item.order.id}>
                    <button type="button" className="k16-pa" data-testid="mis-pedidos-open"
                      aria-label={`Abrir el pedido de ${buyer}`} onClick={() => openOrder(item.order.id)}>
                      <OrderPhoto117 photos={props.photos} item={item} className="agPhoto k16-foto" fallback={ramoFallback} />
                      <span className="k16-pt">
                        <b>{buyer}</b>
                        <small>{ramo}</small>
                        <small>{item.order.folio} · {tab === 'entregados' ? 'entregado' : tab === 'archivados' ? 'archivado' : 'cancelado'} {when}</small>
                      </span>
                      <span className="k16-m">
                        <span className={`k16-sello ${meta.stampClass}`}>{meta.stamp}</span>
                        <span className="k16-din">{money117(item.order.totalCents)}</span>
                        {due > 0 ? <small className="k16-debe">Resta {money117(due)}</small> : null}
                      </span>
                    </button>
                    <div className="k16-acc">
                      {tab === 'entregados' ? (
                        <button type="button" className="k16-b" data-testid="mis-pedidos-archive" disabled={!canOrders || busy !== null}
                          onClick={() => { void archive(row); }}>Archivar</button>
                      ) : null}
                      {tab === 'archivados' ? (
                        <button type="button" className="k16-b" data-testid="mis-pedidos-unarchive" disabled={!canOrders || busy !== null}
                          onClick={() => { void unarchive(row); }}>Sacar</button>
                      ) : null}
                      {tab === 'cancelados' && canReopen ? (
                        <button type="button" className="k16-b" data-testid="mis-pedidos-reopen" disabled={!canOrders || busy !== null}
                          onClick={(event) => { reopenTriggerRef.current = event.currentTarget; setReopenError(''); setReopenItem(item); }}>Reactivar</button>
                      ) : null}
                      <button type="button" className="k16-b k16-tira" data-testid="mis-pedidos-trash"
                        aria-label={`Mandar a la Papelera el pedido de ${buyer}`}
                        disabled={!canOrders || busy !== null} onClick={() => { void sendToBin(row); }}>
                        {trashIcon}<span>Papelera</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : null}
        </div>
        {reopenItem ? (
          <ModalDialog117
            className="cmd118-dialog"
            testId="mis-pedidos-reopen-dialog"
            labelledBy="mis-reopen-title"
            onEscape={() => setReopenItem(null)}
            canEscape={() => busy === null}
            returnFocusTo={reopenTriggerRef.current}
          >
            <div className="cmd118-dialog-body">
              <h2 id="mis-reopen-title">Reactivar pedido {reopenItem.order.folio}</h2>
              <p>{outcomeCopy(reopenItem)}</p>
              {reopenError ? <p className="b118-err" role="alert" data-testid="mis-pedidos-reopen-error">{reopenError}</p> : null}
              <div className="b118-choices">
                <button type="button" className="b118-secondary" data-autofocus disabled={busy !== null} onClick={() => setReopenItem(null)}>Conservar cancelado</button>
                <button type="button" className="b118-primary" data-testid="mis-pedidos-reopen-confirm" disabled={busy !== null}
                  onClick={() => { void confirmReopen(); }}>Reactivar</button>
              </div>
            </div>
          </ModalDialog117>
        ) : null}
      </div>
    </div>
  );
}
