import { useCallback, useEffect, useRef, useState } from 'react';
import { BIN_FILTERS555, BIN_LABELS555, binEmptyText555, viewBin555, type BinEntry555, type BinFilter555, type BinScreenPort555 } from '../catalog/bin555';
import { formatMoney, formatShopDate } from '../catalog/format';
import { ORDER_LABELS } from '../../../shared/src/domain/order';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { BIN_ASK_ADMIN555, binStyle555 } from './MoveToBin555.web';

/**
 * Más › Papelera (#555, P-121). Lists the clients, bouquets and supplies in the bin and the cancelled orders of the active
 * workshop, with the filters Todo, Clientes, Pedidos, Ramos e Insumos and the search «Nombre o folio».
 */

export type BinProps555 = {
  port: BinScreenPort555;
  /** Changes whenever the records change, so the list reads them again. */
  snapshot: string;
  back: () => void;
};

const RETIRED555 = 'Se retiraron los datos de entrega por privacidad.';

const style555 = answerStyle117 + clientStyle117 + binStyle555 + `
.answer117 .binFilters{display:flex;flex-wrap:wrap;gap:7px}
.answer117 .chip{display:inline-flex;align-items:center;justify-content:center;min-height:48px;min-width:48px;font-size:.89rem;padding:9px 17px;border-radius:30px;border:1px solid #dddedc;background:#fff;color:#425267;line-height:1.2;cursor:pointer}
.answer117 .chip[aria-pressed="true"]{background:#183e76;color:#fff;font-weight:700;border-color:#183e76}
.answer117 .binRow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 0;border-top:1px solid #dcd6c9}
.answer117 .binRow:first-child{border-top:0}
.answer117 .binCopy{display:grid;gap:4px;min-width:0}
.answer117 .binCopy span,.answer117 .binCopy strong{overflow-wrap:anywhere}
.answer117 .binKind{font-size:.8rem;color:#516173;text-transform:uppercase;letter-spacing:.04em}
@media(max-width:420px){.answer117 .binRow{grid-template-columns:minmax(0,1fr)}}
`;

/** Dates with the house formatter (m8): «8 de diciembre», with the year only when it is not this one. */
const day555 = (value: string): string => formatShopDate(value, new Date());

const detail555 = (entry: BinEntry555): string => {
  if (entry.kind !== 'order') return `En la papelera desde el ${day555(entry.since)}`;
  const parts = [entry.folio, entry.recipient, entry.deliveryDate ? `Entrega ${day555(entry.deliveryDate)}` : null].filter((part): part is string => !!part);
  return parts.join(' · ');
};

/** What reactivating does with the money of the cancellation, named before writing (M2, vuelta 3). */
export const outcomeText555 = (entry: BinEntry555): string | null =>
  entry.outcome === 'reembolso'
    ? entry.refundCents > 0
      ? `Al cancelar se devolvió el dinero. Reactivar anota ${formatMoney(entry.refundCents)} como devuelto y el pedido vuelve a «Falta anticipo»: se cobrará el anticipo otra vez.`
      : 'Al cancelar se devolvió el dinero, así que vuelve a «Falta anticipo»: se cobrará el anticipo otra vez.'
    : entry.outcome === 'credito'
      ? 'Al cancelar quedó un crédito a favor. Reactivar no cambia los pagos: el saldo se ve en el pedido.'
      : null;

export function Bin555({ port, snapshot, back }: BinProps555) {
  const [entries, setEntries] = useState<BinEntry555[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState<BinFilter555>('all');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [alert, setAlert] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<BinEntry555 | null>(null);
  const confirmRef = useRef<HTMLDialogElement | null>(null);
  const messageRef = useRef<HTMLDivElement | null>(null);
  const [focusMessage, setFocusMessage] = useState(0);
  const seq = useRef(0);

  const reload = useCallback(() => {
    const mine = ++seq.current;
    port.load().then((next) => {
      if (seq.current !== mine) return;
      setEntries(next);
      setLoadError(false);
    }, () => {
      if (seq.current === mine) setLoadError(true);
    });
  }, [port]);

  useEffect(() => { reload(); }, [reload, snapshot]);

  // m9: after recovering or reactivating, the focus goes to the notice that says what happened.
  useEffect(() => {
    if (focusMessage > 0) messageRef.current?.focus();
  }, [focusMessage]);

  useEffect(() => {
    const dialog = confirmRef.current;
    if (!dialog) return;
    if (confirm && !dialog.open && typeof dialog.showModal === 'function') dialog.showModal();
    if (!confirm && dialog.open) dialog.close();
  }, [confirm]);

  const restore = async (entry: BinEntry555) => {
    if (busy) return;
    setBusy(entry.id);
    setConfirm(null);
    setStatus('');
    setAlert('');
    try {
      const result = await port.restore(entry);
      if (result.status === 'duplicate') {
        setAlert(`Ya existe «${result.name}». La copia sigue en la papelera.`);
      } else {
        setStatus(`Recuperado: ${entry.name}.`);
      }
    } catch (cause) {
      setAlert(cause instanceof Error && cause.message ? cause.message : 'No se pudo recuperar.');
    } finally {
      setBusy(null);
      setFocusMessage((n) => n + 1);
      reload();
    }
  };

  const reactivate = async (entry: BinEntry555) => {
    if (busy) return;
    setBusy(entry.id);
    setStatus('');
    setAlert('');
    try {
      await port.reactivate(entry.id);
      setStatus(`Pedido ${entry.folio ?? ''} reactivado. Volvió a Agenda.`.replace('  ', ' '));
    } catch (cause) {
      setAlert(cause instanceof Error && cause.message ? cause.message : 'No se pudo reactivar el pedido.');
    } finally {
      setConfirm(null);
      setBusy(null);
      setFocusMessage((n) => n + 1);
      reload();
    }
  };

  const view = entries ? viewBin555(entries, filter, query) : null;

  const action = (entry: BinEntry555) => {
    if (entry.kind === 'order' && entry.retired) return <span>{RETIRED555}</span>;
    if (!port.admin) return null;
    if (entry.kind === 'order') {
      if (entry.returnsTo === null) return null;
      return (
        <button type="button" className="btn light" data-testid="bin-reactivate" disabled={busy !== null}
          aria-label={`Reactivar pedido ${entry.folio ?? entry.name}`} onClick={() => { setAlert(''); setConfirm(entry); }}>
          Reactivar
        </button>
      );
    }
    return (
      <button type="button" className="btn light" data-testid="bin-restore" disabled={busy !== null} aria-busy={busy === entry.id}
        aria-label={`Recuperar ${entry.name}`} onClick={() => { void restore(entry); }}>
        Recuperar
      </button>
    );
  };

  return (
    <div className="answer117 people117" data-testid="bin-screen" data-workshop-screen="Bin555">
      <style>{style555}</style>
      <div className="wrap">
        <div className="head">
          <button type="button" className="link" data-testid="bin-back" onClick={back}>Volver</button>
          <h1>Papelera</h1>
        </div>
        <div className="panel stack">
          {!port.admin ? <p className="msg warn" data-testid="bin-ask-admin">{BIN_ASK_ADMIN555}</p> : null}
          <div className="binFilters" role="group" aria-label="Filtrar la papelera">
            {BIN_FILTERS555.map((item) => (
              <button key={item.id} type="button" className="chip" data-testid={`bin-filter-${item.id}`} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <input type="search" className="clientSearch" data-testid="bin-search" aria-label="Nombre o folio" placeholder="Nombre o folio"
            value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
          <div role="status" aria-live="polite" ref={alert ? undefined : messageRef} tabIndex={-1}>{status && !alert ? <p className="msg" data-testid="bin-status">{status}</p> : null}</div>
          <div role="alert" ref={alert ? messageRef : undefined} tabIndex={-1}>
            {alert ? <p className="msg warn" data-testid="bin-alert">{alert}</p> : loadError ? <p className="msg warn">No se pudo leer la papelera.</p> : null}
          </div>
          {view === null && !loadError ? <p>Cargando papelera…</p> : null}
          {view !== null && view.empty !== null ? <p className="empty" data-testid="bin-empty">{binEmptyText555(view.empty, filter)}</p> : null}
          {view !== null && view.rows.length > 0 ? (
            <div data-testid="bin-list">
              {view.rows.map((entry) => (
                <div key={`${entry.kind}-${entry.id}`} className="binRow" data-testid="bin-row" data-kind={entry.kind}>
                  <div className="binCopy">
                    <span className="binKind">{BIN_LABELS555[entry.kind]}</span>
                    <strong>{entry.name}</strong>
                    <span>{detail555(entry)}</span>
                  </div>
                  <div>{action(entry)}</div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <dialog ref={confirmRef} className="clientDialog" aria-labelledby="bin-reactivate-title" data-testid="bin-reactivate-sheet"
          onCancel={(event) => { event.preventDefault(); if (!busy) setConfirm(null); }}>
          {confirm ? (
            <div className="clientForm stack">
              <h2 id="bin-reactivate-title">Reactivar pedido {confirm.folio ?? ''}</h2>
              <p>
                Vuelve a Agenda {confirm.deliveryDate ? `el ${day555(confirm.deliveryDate)}` : 'en su fecha'} como «{confirm.returnsTo ? ORDER_LABELS[confirm.returnsTo] : ''}», con su turno, aunque la fecha ya haya pasado.
              </p>
              {outcomeText555(confirm) ? <p className="msg warn" data-testid="bin-outcome">{outcomeText555(confirm)}</p> : null}
              <div className="dialogActions">
                <button type="button" className="btn light" data-testid="bin-reactivate-cancel" disabled={busy !== null} onClick={() => setConfirm(null)}>Conservar cancelado</button>
                <button type="button" className="btn" data-testid="bin-reactivate-confirm" disabled={busy !== null} aria-busy={busy === confirm.id}
                  onClick={() => { void reactivate(confirm); }}>
                  Reactivar
                </button>
              </div>
            </div>
          ) : null}
        </dialog>
      </div>
    </div>
  );
}
