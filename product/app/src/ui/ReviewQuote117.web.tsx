import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReviewProps117 } from './reviewProps117';
import type { Review117 } from '../quote/review117';
import { useReview117 } from './useReview117';
import { shareCardStyle117 } from './shareCardStyle117';
import { money117 } from '../quote/publicCard117';
import { offerCard117, downloadCard117, copyCardText117, printCard117 } from '../quote/offerCard117';
import * as quoteDomain from '../../../shared/src/domain/quote';

const MAX_DAYS = 60;
function Icon({ d }: { d: string }) {
  return (
    <svg className="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}>
      <path d={d} />
    </svg>
  );
}

const HOW_OPTIONS: readonly string[] = ['En el mensaje', 'En la tarjeta', 'No incluir'];

function optionLabel(value: string): string {
  if (value === 'catalog') return 'Foto del ramo';
  if (value === 'attached') return 'Foto adjunta';
  if (value === 'chosen') return 'Foto elegida';
  if (value === 'none') return 'Sin foto';
  return 'Elegir otra foto…';
}

export function ReviewQuote117(props: ReviewProps117) {
  const h = useReview117(props);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardViewRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const whatsappRef = useRef<HTMLDetailsElement>(null);
  const publicRef = useRef<HTMLDivElement>(null);
  const [large, setLarge] = useState(false);
  const [feedback, setFeedback] = useState('');
  const isCurrent = (): boolean => props.current();
  const handledCopyIntent118 = useRef<number | null>(null);

  const data = h.data;
  const frozen = !!data && (h.confirmed || data.sent);
  const draft = !!data && !h.confirmed && !data.sent;
  const today = new Date();
  const minDate = String(quoteDomain.validUntilFor(today, 1));
  const maxDate = String(quoteDomain.validUntilFor(today, MAX_DAYS));
  const expiryOk = !!data && data.expiry >= minDate && data.expiry <= maxDate;
  const invalidDraft = draft && !expiryOk;
  const outputsDisabled = h.busy || !h.proof || invalidDraft;
  const confirmDisabled = h.busy || h.preparing || !h.proof || !expiryOk;
  const status = invalidDraft ? 'La fecha de vigencia debe estar entre ' + minDate + ' y ' + maxDate + '.' : h.notice || (h.failed ? 'No se pudo preparar la tarjeta.' : '') || (h.preparing ? 'Preparando tarjeta…' : '') || feedback || (props.base.answer117 != null ? 'Versión guardada' : frozen ? 'Por responder' : '');
  useEffect(() => { setFeedback(''); }, [h.data]);
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (!d.open) d.showModal();
    return () => {
      if (d.open) d.close();
    };
  }, []);

  useLayoutEffect(() => {
    const host = cardViewRef.current;
    if (!host) return;
    host.replaceChildren();
    const proof = h.proof;
    if (!proof || invalidDraft) return;
    const canvas = proof.canvas;
    if (!canvas.id) canvas.id = 'cardCanvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Tarjeta de cotización');
    canvas.setAttribute('aria-describedby', 'public');
    host.appendChild(canvas);
    return () => {
      if (canvas.parentNode === host) host.removeChild(canvas);
    };
  }, [h.proof, invalidDraft]);

  const copyText = async (el: HTMLElement | null) => {
    if (!el || outputsDisabled || !isCurrent() || !(el.textContent ?? '').trim()) return;
    setFeedback('');
    const ok = await copyCardText117(el);
    setFeedback(ok ? 'Texto copiado.' : 'No se pudo copiar.');
  };

  /** #657 Major 2: Copiar mensaje desde intención declarativa, sin clic global ni otro diálogo. */
  useEffect(() => {
    const token = props.copyIntent118?.token ?? null;
    if (token === null || handledCopyIntent118.current === token) return;
    if (!isCurrent()) {
      handledCopyIntent118.current = token;
      props.onCopyIntentDone118?.(token);
      return;
    }
    if (h.failed && !h.preparing) {
      handledCopyIntent118.current = token;
      props.onCopyIntentDone118?.(token);
      return;
    }
    if (invalidDraft || !data || !h.proof || outputsDisabled) return;
    const caption = h.proof.caption?.trim() ?? '';
    handledCopyIntent118.current = token;
    if (whatsappRef.current) whatsappRef.current.open = true;
    if (caption.length === 0) {
      props.onCopyIntentDone118?.(token);
      return;
    }
    void copyText(captionRef.current).then(() => { props.onCopyIntentDone118?.(token); });
  }, [props.copyIntent118, props.onCopyIntentDone118, h.failed, h.preparing, h.proof, data, invalidDraft, outputsDisabled]);

  const share = async () => {
    if (!h.proof || outputsDisabled || !isCurrent()) return;
    setFeedback('');
    const result = await offerCard117(h.proof.blob, h.proof.caption);
    setFeedback(result === 'shared' ? 'Tarjeta compartida.' : result === 'cancelled' ? 'Compartición cancelada.' : result === 'manual' ? 'Descarga la imagen para compartirla.' : 'No se pudo compartir.');
  };

  const download = () => {
    if (!h.proof || outputsDisabled || !isCurrent()) return;
    setFeedback('');
    setFeedback(downloadCard117(h.proof.blob) ? 'Imagen descargada.' : 'No se pudo descargar la imagen.');
  };

  const print = async () => {
    if (!h.proof || outputsDisabled || !isCurrent()) return;
    setFeedback('');
    const ok = await printCard117(h.proof.blob, 'Tarjeta de cotización', isCurrent);
    if (!isCurrent()) return;
    setFeedback(ok ? 'Listo para imprimir.' : 'No se pudo imprimir.');
  };

  return (
    <dialog ref={dialogRef} className="q117" data-testid="review-dialog" data-night={props.night ? 'true' : undefined} data-big={props.big ? 'true' : undefined} data-large={large ? 'true' : undefined} aria-labelledby="q117-title" onCancel={(e) => { e.preventDefault(); h.close(); }}>
      <style>{shareCardStyle117}</style>
      <div className="heading noPrint">
        <h2 id="q117-title">Compartir cotización</h2>
        <button type="button" className="link" data-testid="review-close" onClick={h.close}>Cerrar</button>
      </div>
      <div className="body">
        <div className="cardDesign">
          <section className="cardProof">
            <div ref={cardViewRef} id="cardView" className="cardView" data-testid={h.proof && !invalidDraft ? 'review-ready' : undefined} aria-busy={h.preparing ? 'true' : 'false'} />
            <div className="proofMeta noPrint">
              <b id="label117">{data?.folio ? `Folio ${data.folio}` : ''}</b>
              {data?.parts.map((part, i) => {
                const option = h.proof?.card.options[i];
                const name = part.name?.trim() || 'Ramo a medida';
                const priceCents = option?.priceCents ?? part.priceCents;
                const depositCents = option?.depositCents;
                return (
                  <div className="cardLine" key={`${part.option}-${i}`}>
                    <b>{data.parts.length > 1 ? `${i + 1}. ` : ''}{name} · {money117(priceCents)}</b>
                    <small>
                      {depositCents != null ? `Anticipo ${money117(depositCents)}` : ''}
                      {depositCents != null && data.percent != null ? ' · ' : ''}
                      {data.percent != null ? `${data.percent} %` : ''}
                    </small>
                  </div>
                );
              })}
              <button type="button" className="link" aria-expanded={large} aria-controls="cardView" onClick={() => setLarge((v) => !v)}><Icon d="M17 10a7 7 0 1 0-14 0a7 7 0 1 0 14 0m-2 5 6 6" />{large ? 'Reducir' : 'Ampliar'}</button>
            </div>
          </section>
          <div className="cardTools stack noPrint">
            <div className="shareResult" role="status" aria-live="polite">{status}</div>
            {h.failed ? <button type="button" className="link" onClick={h.retry}>Reintentar</button> : null}
            {draft && data ? (
              <>
                {data.parts.map((part, i) => {
                  const src = part.source ? String(part.source) : 'none';
                  const values: string[] = [];
                  if (part.catalog || src === 'catalog') values.push('catalog');
                  if (part.attached || src === 'attached') values.push('attached');
                  if (part.chosen || src === 'chosen') values.push('chosen');
                  values.push('none');
                  values.push('other');
                  return (
                    <label key={`photo-${i}`}>
                      {data.parts.length === 1 ? 'Foto de la tarjeta' : `Foto · Opción ${i + 1} · ${part.name}`}
                      <select
                        data-testid={`review-photo-${i}`}
                        value={src}
                        onChange={(e) => {
                          const next = e.target.value;
                          if (next === 'other') { h.pick(i); return; }
                          if (next !== 'catalog' && next !== 'attached' && next !== 'chosen' && next !== 'none') return;
                          h.change({
                            ...data,
                            parts: data.parts.map((p, j) => j === i ? { ...p, source: next as Review117['parts'][number]['source'] } : p),
                          });
                        }}
                      >
                        {values.map((v) => <option key={v} value={v}>{optionLabel(v)}</option>)}
                      </select>
                    </label>
                  );
                })}
                <label>Cómo comprar
                  <select data-testid="review-how" value={data.how} onChange={(e) => h.change({ ...data, how: e.target.value as Review117['how'] })}>
                    {HOW_OPTIONS.map((how) => <option key={how} value={how}>{how}</option>)}
                  </select>
                </label>
                <label className="check">
                  <input type="checkbox" data-testid="review-folio" checked={data.folio !== null} onChange={(e) => h.toggleFolio(e.target.checked)} />
                  Incluir folio
                </label>
              </>
            ) : data ? (
              <>
                <small>Versión guardada · {data.how}</small>
                {props.base.answer117 == null ? <small>Por responder</small> : null}
              </>
            ) : null}
            <details ref={whatsappRef}>
              <summary>Mensaje para WhatsApp</summary>
              <div ref={captionRef} className="note">{h.proof?.caption ?? ''}</div>
              <button type="button" className="link" disabled={outputsDisabled || !h.proof?.caption?.trim()} onClick={() => void copyText(captionRef.current)}><Icon d="M8 8h13v13H8zM15 5V3H3v12h2" />Copiar mensaje</button>
            </details>
            {draft && data ? (
              <label>Válida hasta
                <input type="date" data-testid="review-expiry" value={data.expiry} min={minDate} max={maxDate} onChange={(e) => h.change({ ...data, expiry: e.target.value })} />
              </label>
            ) : null}
            <details className="noPrint">
              <summary>Texto de la cotización</summary>
              <div ref={publicRef} id="public" className="note">{h.proof?.text ?? ''}</div>
              <div className="row">
                <button type="button" className="link" disabled={outputsDisabled} onClick={() => void copyText(publicRef.current)}><Icon d="M8 8h13v13H8zM15 5V3H3v12h2" />Copiar texto</button>
                <button type="button" className="link" data-testid="review-print" disabled={outputsDisabled} onClick={() => void print()}>Imprimir / PDF</button>
              </div>
            </details>
          </div>
        </div>
        <div className="noPrint cardFoot">
          <button type="button" className="btn full" data-testid="review-share" disabled={outputsDisabled} onClick={() => void share()}><Icon d="M12 15V3M7 8l5-5 5 5M5 11H3v10h18V11h-2" />Compartir</button>
          <div className="spread">
            <button type="button" className="link" data-testid="review-download" disabled={outputsDisabled} onClick={download}><Icon d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />Descargar imagen</button>
            {draft && data ? (
              <button type="button" className="link" data-testid="review-confirm" disabled={confirmDisabled} onClick={h.confirm}><Icon d="M4 12l5 5L20 6" />Ya la envié</button>
            ) : (
              <>
                {frozen && props.base.answer117 == null ? <button type="button" className="link" data-testid="review-undo" onClick={h.undo}>Deshacer</button> : null}
                <button type="button" className="link" onClick={h.close}>Listo</button>
              </>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
