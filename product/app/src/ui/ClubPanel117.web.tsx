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
  const rulesRef = useRef<HTMLDialogElement>(null);
  const rulesButtonRef = useRef<HTMLButtonElement>(null);
  const noticeText = club?.notice ?? '';
  const noticeClient = club?.clientId ?? '';
  const closeRules = (): void => {
    const dialog = rulesRef.current;
    if (dialog?.open) dialog.close();
    try { rulesButtonRef.current?.focus(); } catch { rulesButtonRef.current?.focus?.(); }
  };
  const openRules = (): void => {
    const dialog = rulesRef.current;
    try { if (dialog && !dialog.open) dialog.showModal(); } catch { /* Sin showModal en pruebas. */ }
  };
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
  const rules = [
    'El pedido se entregó y está liquidado.',
    'Lleva $500 o más en ramos y detalles.',
    'El envío, las cortesías y el regalo no suman.',
  ];
  const stampRows = club?.stampRows ?? club?.rows ?? [];
  const ready = (club?.count ?? 0) >= CARD;
  const countLabel = ready ? 'Regalo listo' : `${club?.count ?? 0} de ${CARD}`;
  void openOrder;
  void canOpen;
  return (
    <section className="panel stack garden k-club" data-testid="client-club">
      <div className="k-clubHead">
        <h2>
          <span>Club Florece</span>
          <button
            ref={rulesButtonRef}
            type="button"
            className="k-clubQ"
            data-testid="club-rules-open"
            aria-label="Cómo suma un sello en Club Florece"
            onClick={openRules}
          ><span className="k-clubQMark" aria-hidden="true">?</span></button>
        </h2>
        <span className={ready ? 'k-clubCount k-clubReady' : 'k-clubCount'}>{countLabel}</span>
      </div>
      <div className="k-clubDots" role="img" data-testid="club-dots" aria-label={`${club?.count ?? 0} sellos de ${CARD}`}>
        {Array.from({ length: CARD }, (_, index) => <i key={index} className={index < (club?.count ?? 0) ? 'on' : ''} aria-hidden="true" />)}
      </div>
      {ready ? (
        <>
          <p className="k-clubLead">{club?.canRedeem ? '¡Jardín completo! Puedes ofrecerle un arreglo sorpresa.' : '¡Jardín completo! El Club ya cerró.'}</p>
          {club?.canRedeem && writable ? (
            <button type="button" className="btn k-clubReward" data-testid="club-reward" disabled={busy} onClick={reward}><Lotus117 />{REDEEM_LABEL117}</button>
          ) : null}
        </>
      ) : <p className="k-clubProgress">{progress(club?.count ?? 0, club?.gift !== null)}</p>}
      {club?.gift !== null && club?.gift !== undefined ? (
        <div className="k-clubGift" data-testid="club-gift">
          <span className="k-clubGiftText">
            <span>{`Regalo · tarjeta ${club.gift.cardNumber}`}</span>
            <small>{club.gift.pickup ? `Por recoger · ${clubDay117(club.gift.pickup.date)} · ${club.gift.pickup.time}` : 'Por recoger'}</small>
          </span>
          {writable && club.undoId === club.gift.id ? (
            <button type="button" className="link k-clubUndo" data-testid="club-undo" disabled={busy} onClick={() => undoRef.current?.showModal()}>Deshacer canje</button>
          ) : null}
        </div>
      ) : null}
      <details className="k-clubDetails" data-testid="club-details">
        <summary>Ver sus sellos</summary>
        {stampRows.length ? (
          <>
            <p className="k-clubDetailCount">{stampRows.length === 1 ? '1 pedido sumó sello' : `${stampRows.length} pedidos sumaron sello`}</p>
            <div className="k-clubRows">
              {stampRows.map((row) => (
                <div className="k-clubRow" key={row.id} data-testid="club-stamp-row">
                  <span>{row.folio}</span>
                  <small>{row.note}</small>
                </div>
              ))}
            </div>
          </>
        ) : <p className="k-clubEmpty">Todavía ningún pedido suma sello.</p>}
      </details>
      {club?.notice ? <p ref={noticeRef} className="notice warn" role="status" tabIndex={-1} data-testid="club-notice">{club.notice}</p> : null}
      {status ? <p ref={statusRef} role="status" tabIndex={-1} data-testid="club-status">{status}</p> : null}
      <dialog
        ref={rulesRef}
        className="clientDialog k-clubRules"
        data-testid="club-rules-dialog"
        aria-label="Cómo suma un sello en Club Florece"
        onCancel={(event) => { event.preventDefault(); closeRules(); }}
      >
        <div className="k-clubRulesBody">
          <h2>Cómo suma un sello</h2>
          <ul className="k-clubRuleList">
            {rules.map((rule) => <li key={rule}><span aria-hidden="true">✦</span>{rule}</li>)}
          </ul>
          {club?.window ? (
            <p className="k-clubWindow">{`Cuentan las entregas del ${clubDay117(club.window.startDate)}${club.window.endDate ? ` al ${clubDay117(club.window.endDate)}` : ''}. Con 8 sellos, su arreglo sorpresa.`}</p>
          ) : null}
          <div className="actions">
            <button type="button" className="btn" data-testid="club-rules-close" onClick={closeRules}>Entendido</button>
          </div>
        </div>
      </dialog>
      <dialog ref={undoRef} className="clientDialog" aria-label="¿Deshacer el canje?">
        <div className="k-clubRulesBody">
          <h2>¿Deshacer el canje?</h2>
          <p>Se retirará el regalo y se devolverán los sellos válidos.</p>
          <div className="actions">
            <button type="button" className="btn" data-testid="club-undo-yes" onClick={() => { undoRef.current?.close(); if (club?.gift) undo(club.gift.id); }}>Deshacer canje</button>
            <button type="button" className="btn light" onClick={() => undoRef.current?.close()}>Volver</button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
