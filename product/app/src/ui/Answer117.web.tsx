import { useEffect, useRef, useState } from 'react';
import type { ReviewProps117 } from './reviewProps117';
import { useAnswer117 } from './useAnswer117';
import { money117 } from '../quote/publicCard117';
import { ReviewQuote117 } from './ReviewQuote117';
import { answerStyle117 } from './answerStyle117';
import { Booking117 } from './Booking117.web';

function IconBack() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
function IconShare() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 15V3M7 8l5-5 5 5M5 11H3v10h18V11h-2" />
    </svg>
  );
}

export function Answer117(props: ReviewProps117) {
  const h = useAnswer117(props);
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  const [showing, setShowing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const initialAccepted = h.view?.answer?.kind === 'accepted';
  const fromEditor = props.fromEditor117;
  const [checking, setChecking] = useState(initialAccepted && fromEditor === undefined);
  const [existingBooked, setExistingBooked] = useState(false);
  const ownDraft = useRef<NonNullable<ReviewProps117['bookDraft']>['current']>(null);
  const bookDraft = fromEditor?.bookDraft ?? ownDraft;
  const handledShareIntent118 = useRef<number | null>(null);
  useEffect(() => {
    const token = props.shareIntent118?.token ?? null;
    if (token === null || handledShareIntent118.current === token) return;
    if (!props.current()) {
      handledShareIntent118.current = token;
      props.onShareIntentDone118?.(token);
      return;
    }
    if (h.busy || h.booking || checking) return;
    handledShareIntent118.current = token;
    setShowing(true);
    props.onShareIntentDone118?.(token);
  }, [props.shareIntent118, props.current, props.onShareIntentDone118, h.busy, h.booking, checking]);

  useEffect(() => {
    if (!initialAccepted || fromEditor !== undefined) return;
    let alive = true;
    void (async () => {
      try {
        const records = await props.port.deps.store.listRecords();
        if (!alive || !props.current()) return;
        if (!Array.isArray(records)) {
          props.close('answered');
          return;
        }
        const linked = records.some((record) => {
          if (!record || record.deleted || record.entity !== 'order') return false;
          const fields = record.fields;
          if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return false;
          return fields.quoteId === props.proposal;
        });
        if (linked) {
          setExistingBooked(true);
          if (canOrders) h.setBooking(true);
        }
        setChecking(false);
      } catch {
        if (alive && props.current()) props.close('answered');
      }
    })();
    return () => { alive = false; };
  }, []);

  if (h.booking) {
    return (
      <Booking117
        {...props}
        base={h.base}
        bookDraft={bookDraft}
        back={() => {
          if (fromEditor !== undefined && !existingBooked) fromEditor.back(h.base);
          else if (existingBooked) props.close('answered');
          else h.setBooking(false);
        }}
      />
    );
  }

  if (checking) return null;

  if (showing) {
    return (
      <ReviewQuote117
        {...props}
        base={h.base}
        close={(result) => {
          if (result === 'undo') props.close('undo');
          else setShowing(false);
        }}
      />
    );
  }

  const view = h.view;
  const selectedPart = view ? view.parts[h.index] ?? view.parts[0] : undefined;

  if (!view || !selectedPart) {
    return (
      <div className="answer117" data-testid="answer-page">
        <style>{answerStyle117}</style>
        <div className="wrap">
          <button
            className="back"
            type="button"
            data-testid="answer-back"
            onClick={() => { if (!h.busy) props.close('sent'); }}
            disabled={h.busy}
          >
            <IconBack /> <span>Volver</span>
          </button>
          <div className="panel stack">
            <p>No hay datos para mostrar.</p>
          </div>
        </div>
      </div>
    );
  }

  const ans = view.answer;
  const pending = ans === null;
  const acceptedAnswer = ans !== null && ans.kind === 'accepted' ? ans : null;
  const acceptedPartIndex = acceptedAnswer
    ? view.parts.findIndex((part) => part.id === acceptedAnswer.option)
    : -1;
  const acceptedPart = acceptedPartIndex >= 0 ? view.parts[acceptedPartIndex] : undefined;
  const partLabel = (part: { name: string; size: string }, index: number) => {
    const base = [part.name, part.size].filter((text) => text.trim() !== '').join(' · ');
    const duplicate = view.parts.filter((entry) => entry.name === part.name && entry.size === part.size).length > 1;
    return [base, duplicate ? `Opción ${index + 1}` : ''].filter(Boolean).join(' · ');
  };
  const selectedPartIndex = view.parts.findIndex((part) => part.id === selectedPart.id);
  const selectedLabel = partLabel(selectedPart, selectedPartIndex);
  const acceptedLabel = acceptedPart ? partLabel(acceptedPart, acceptedPartIndex) : '';
  const selectedAccepted = acceptedAnswer !== null && acceptedAnswer.option === selectedPart.id;
  const exploring = acceptedAnswer !== null && acceptedAnswer.option !== selectedPart.id;
  const tag = pending ? 'Por responder' : ans.kind === 'accepted' ? 'Falta apartar' : 'No le interesó';

  const openChange = () => {
    if (!h.busy) dialogRef.current?.showModal();
  };
  const closeChange = () => {
    if (!h.busy) dialogRef.current?.close();
  };
  const confirmChange = () => {
    if (h.busy) return;
    dialogRef.current?.close();
    h.run('change');
  };

  return (
    <div className="answer117" data-testid="answer-page">
      <style>{answerStyle117}</style>
      <div className="wrap">
        <button
          className="back"
          type="button"
          data-testid="answer-back"
          onClick={() => { if (!h.busy) props.close(pending ? 'sent' : 'answered'); }}
          disabled={h.busy}
        >
          <IconBack /> <span>Volver</span>
        </button>

        <div className="head">
          <h1>Cotización</h1>
          <small>{tag}</small>
        </div>

        <p>{view.job}</p>

        {acceptedAnswer && acceptedPart && (
          <p className="agreement" data-testid="answer-agreement">
            Aceptó {acceptedLabel} · {money117(acceptedPart.priceCents)}
          </p>
        )}

        {view.parts.length > 1 && (
          <div className="tabs">
            {view.parts.map((part, i) => (
              <button
                key={part.id}
                type="button"
                data-testid={`answer-option-${i}`}
                aria-pressed={h.index === i}
                disabled={h.busy}
                onClick={() => { if (!h.busy && h.index !== i) h.choose(i); }}
              >
                Opción {i + 1}
              </button>
            ))}
          </div>
        )}

        <div className="split">
          <div className="panel stack">
            <div className="bouquet">
            {h.photo && <img className="photo" src={h.photo} alt={selectedPart.name} />}
              <div>
                <h2>{selectedPart.name}</h2>
                <small>
                  {selectedPart.size}
                  {selectedPart.attached ? ' · Foto adjunta' : ''}
                </small>
              </div>
            </div>
            <div className="spread">
              <small>{selectedAccepted ? 'Opción aceptada' : 'Precio cotizado'}</small>
              <span className="price">{money117(selectedPart.priceCents)}</span>
            </div>
            {exploring && (
              <button
                className="link"
                type="button"
                data-testid="answer-change"
                onClick={openChange}
                disabled={h.busy}
              >
                Cambiar a {selectedLabel} · {money117(selectedPart.priceCents)}
              </button>
            )}
            <p>{selectedPart.description}</p>
          </div>

          <div className="panel stack">
            <div className="spread">
              <small>Costo</small>
              <span>{money117(selectedPart.costCents)}</span>
            </div>
            <small>{selectedPart.difference}</small>
            {selectedPart.reason ? <p>{selectedPart.reason}</p> : null}
            {selectedPart.lines.map((line) => (
              <div className="line" key={line.id}>
                <div>
                  <span>{line.name}</span>
                  <small>{line.detail}</small>
                </div>
                <span>{line.qty}</span>
              </div>
            ))}
          </div>
        </div>

        <p>
          <small>{pending ? `Envío confirmado · ${tag}` : tag}</small>
        </p>

        <div className="links">
          <button
            className="link"
            type="button"
            data-testid="answer-share"
            onClick={() => { if (!h.busy) setShowing(true); }}
            disabled={h.busy}
          >
            <IconShare /> Volver a compartir
          </button>
          {pending ? (
            <button
              className="link"
              type="button"
              data-testid="answer-decline"
              onClick={() => { if (!h.busy) h.run('decline'); }}
              disabled={h.busy}
            >
              No le interesó
            </button>
          ) : (
            <button
              className="link"
              type="button"
              data-testid="answer-correct"
              onClick={() => { if (!h.busy) h.run('correct'); }}
              disabled={h.busy}
            >
              Corregir respuesta
            </button>
          )}
        </div>

        <div className="notice" role="status">
          {h.notice && <span>{h.notice}</span>}
          {h.canUndo && (
            <button
              className="link"
              type="button"
              data-testid="answer-undo"
              onClick={() => { if (!h.busy) h.run('undo'); }}
              disabled={h.busy}
            >
              Deshacer
            </button>
          )}
        </div>

        <div className="actions">
          {pending ? (
            <>
              <button
                className="btn light"
                type="button"
                data-testid="answer-wait"
                disabled={h.busy}
                onClick={() => { if (!h.busy) props.close('sent'); }}
              >
                <IconClock /> Esperar respuesta
              </button>
              <button
                className="btn"
                type="button"
                data-testid="answer-accept"
                disabled={h.busy}
                onClick={() => { if (!h.busy) h.run('accept'); }}
              >
                <IconCheck /> {view.parts.length > 1 ? `Ya aceptó · ${h.index + 1}` : 'Ya aceptó'}
              </button>
            </>
          ) : acceptedAnswer && !canOrders ? (
            <button
              className="btn light"
              type="button"
              disabled={h.busy}
              onClick={() => { if (!h.busy) props.close('answered'); }}
            >
              Ver cotizaciones
            </button>
          ) : (
            <button
              className="btn"
              type="button"
              disabled={h.busy}
              data-testid={acceptedAnswer ? 'book-continue' : undefined}
              onClick={() => {
                if (h.busy) return;
                if (acceptedAnswer) h.setBooking(true);
                else props.close('answered');
              }}
            >
              {acceptedAnswer
                ? view.parts.length === 2
                  ? `Continuar con ${acceptedLabel}`
                  : 'Continuar apartado'
                : 'Ver cotizaciones'}
            </button>
          )}
        </div>

        <dialog
          ref={dialogRef}
          className="dialog"
          aria-labelledby="answer-change-title"
          aria-describedby="answer-change-desc"
        >
        <div className="dialog-head">
          <h2 id="answer-change-title">¿Cambiar a {selectedLabel}?</h2>
          <button
            className="link"
            type="button"
            onClick={closeChange}
            disabled={h.busy}
          >
            Cerrar
          </button>
        </div>
        <p id="answer-change-desc">
          El nuevo total será {money117(selectedPart.priceCents)}.
        </p>
        <button
          className="btn"
          type="button"
          data-testid="answer-confirm-change"
          onClick={confirmChange}
          disabled={h.busy}
        >
          Cambiar ramo
        </button>
        <button
          className="btn light"
          type="button"
          onClick={closeChange}
          disabled={h.busy}
        >
          Volver
        </button>
        </dialog>
      </div>
    </div>
  );
}
