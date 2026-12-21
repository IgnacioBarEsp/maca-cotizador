// Club Florece web v1.17 (#566): the garden of the client profile («Club Florece», n de 8) with the gift, the order
// that will earn the next stamp and «Cómo suma cada pedido». The counts come from `club117.ts`.
import { useEffect, useRef } from 'react';
import type { Club117 } from '../club/club117';
import { clubDay117 } from './clubDay117';

const CARD = 8;
/** The redemption opens «Arreglo sorpresa»; its «Deshacer canje» stays on the gift until it is delivered. */
export const REDEEM_LABEL117 = 'Canjear arreglo sorpresa';

const LOTUS_PATH117 =
  'M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52';

export function Lotus117() {
  return (
    <svg viewBox="0 0 52 54" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <g transform="translate(26 0) scale(1 1)"><path d={LOTUS_PATH117} /></g>
      <g transform="translate(26 0) scale(-1 1)"><path d={LOTUS_PATH117} /></g>
      <path d="M26 17v21" />
    </svg>
  );
}

export function Blooms117({ count }: { count: number }) {
  return (
    <div className="blooms" role="img" aria-label={`${count} sellos de ${CARD}`}>
      {Array.from({ length: CARD }, (_, index) => (
        <div key={index} aria-hidden="true" className={index < count ? 'bud bloom' : 'bud'}>
          {index < count ? <Lotus117 /> : index + 1}
        </div>
      ))}
    </div>
  );
}

export type ClubPanelProps117 = {
  club: Club117 | null;
  state: 'loading' | 'ready' | 'error';
  status: string;
  busy: boolean;
  /** The account has «pedidos»: only then «Canjear arreglo sorpresa» and «Deshacer canje» are shown, as in Pedidos. */
  writable: boolean;
  reward: () => void;
  undo: (id: string) => void;
  openOrder?: ((id: string) => void) | undefined;
  canOpen?: ((id: string) => boolean) | undefined;
};

function progress(count: number, gift: boolean): string {
  const lead = gift ? 'Nuevo jardín · ' : '';
  return lead + (count === CARD - 1 ? '¡Solo falta un sello para el regalo!' : `Faltan ${CARD - count} sellos para el regalo.`);
}

function focusNotice117(node: HTMLElement | null): void {
  if (node === null) return;
  try { node.focus(); } catch { /* Sin DOM enfocable. */ }
  if (typeof node.scrollIntoView === 'function') node.scrollIntoView({ block: 'center' });
}

export function ClubPanel117({ club, state, status, busy, writable, reward, undo, openOrder, canOpen }: ClubPanelProps117) {
  const undoRef = useRef<HTMLDialogElement>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const noticeText = club?.notice ?? '';
  const noticeClient = club?.clientId ?? '';
  useEffect(() => {
    if (noticeText === '') return;
    focusNotice117(noticeRef.current);
  }, [noticeText, noticeClient]);
  useEffect(() => {
    if (status === '') return;
    focusNotice117(statusRef.current);
  }, [status]);
  if (state === 'loading' && club === null) {
    return <section className="panel stack garden" data-testid="client-club"><h2>Club Florece</h2><p>Cargando el jardín…</p></section>;
  }
  if (club === null) {
    return <section className="panel stack garden" data-testid="client-club"><h2>Club Florece</h2><p>No se pudo cargar el jardín.</p></section>;
  }
  const { count, gift, soon } = club;
  const ready = count >= CARD;
  const soonOpen = soon !== null && openOrder !== undefined && (canOpen?.(soon.id) ?? false);
  return (
    <section className="panel stack garden" data-testid="client-club">
      <div className="spread wrap">
        <h2>Club Florece</h2>
        <span className={ready ? 'tag green' : 'tag gold'}>{`${count} de ${CARD}`}</span>
      </div>
      <Blooms117 count={count} />
      {ready ? (
        <>
          <p>{club.canRedeem ? '¡Jardín completo! Puedes ofrecerle un arreglo sorpresa.' : '¡Jardín completo! El Club ya cerró.'}</p>
          {club.canRedeem && writable ? (
            <button type="button" className="btn" data-testid="club-reward" disabled={busy} onClick={reward}><Lotus117 />{REDEEM_LABEL117}</button>
          ) : null}
        </>
      ) : <p className="clubProgress">{progress(count, gift !== null)}</p>}
      {gift !== null ? (
        <div className="item" data-testid="club-gift">
          <span className="grow">
            {`Regalo · tarjeta ${gift.cardNumber}`}
            <small>{gift.pickup ? `Por recoger · ${clubDay117(gift.pickup.date)} · ${gift.pickup.time}` : 'Por recoger'}</small>
          </span>
          {writable && club.undoId === gift.id ? (
            <button type="button" className="link" data-testid="club-undo" disabled={busy} onClick={() => undoRef.current?.showModal()}>Deshacer canje</button>
          ) : null}
        </div>
      ) : null}
      {soon !== null ? (
        soonOpen ? (
          <button type="button" className="item" onClick={() => openOrder?.(soon.id)}>
            <span className="grow">{`Ver pedido ${soon.folio}`}<small>{soon.note}</small></span>
          </button>
        ) : (
          <div className="item"><span className="grow">{`Pedido ${soon.folio}`}<small>{soon.note}</small></span></div>
        )
      ) : null}
      <details>
        <summary>Cómo suma cada pedido</summary>
        <p>Un sello por pedido entregado y liquidado con al menos $500 MXN en productos. Cuentan los ramos y los detalles cobrados. Se excluyen el envío y las cortesías. El regalo no suma.</p>
        <p className="small space">{`Pedidos del ${clubDay117(club.window.startDate)}${club.window.endDate ? ` al ${clubDay117(club.window.endDate)}` : ''}. El canje queda guardado en el taller.`}</p>
        {club.rows.map((row) => (
          <div className="item" key={row.id}><span className="grow">{row.folio}<small>{row.note}</small></span></div>
        ))}
      </details>
      {club.notice ? <p ref={noticeRef} className="notice warn" role="status" tabIndex={-1} data-testid="club-notice">{club.notice}</p> : null}
      {status ? <p ref={statusRef} role="status" tabIndex={-1} data-testid="club-status">{status}</p> : null}
      <dialog ref={undoRef} className="clientDialog" aria-label="¿Deshacer el canje?">
        <h2>¿Deshacer el canje?</h2>
        <p>Se retirará el regalo y se devolverán los sellos válidos.</p>
        <div className="actions">
          <button type="button" className="btn" data-testid="club-undo-yes" onClick={() => { undoRef.current?.close(); if (gift !== null) undo(gift.id); }}>Deshacer canje</button>
          <button type="button" className="btn light" onClick={() => undoRef.current?.close()}>Volver</button>
        </div>
      </dialog>
    </section>
  );
}
