import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';
import { kitCue, kitHaptic } from '../platform/kitWeb';
import type { ReviewProps117 } from './reviewProps117';
import type { Review117 } from '../quote/review117';
import type { Card117 } from '../quote/publicCard117';
import { useReview117 } from './useReview117';
import { share118Style } from './share118Style';
import { offerCard117, downloadCard117, copyCardText117, printCard117 } from '../quote/offerCard117';
import * as quoteDomain from '../../../shared/src/domain/quote';

const MAX_DAYS = 60;
let lastViewportScrollTop118 = 0;
if (typeof document !== 'undefined') {
  /*
   * El controlador W1 puede remontar .m118-frame/.m118-viewport al abrir la revisión
   * (evento preview). Guardamos el scroll del viewport en el clic previo a la hoja
   * para devolverlo al montar/cerrar sin depender del remonte.
   */
  document.addEventListener('click', (event) => {
    const raw = event.target;
    const target = raw instanceof Element ? raw : raw instanceof Node ? raw.parentElement : null;
    if (!target || target.closest('.m118-share')) return;
    const viewport = target.closest('.m118-viewport') ?? document.querySelector('.m118-viewport');
    if (viewport) lastViewportScrollTop118 = viewport.scrollTop;
  }, true);
}
const HOW_OPTIONS: readonly string[] = ['En el mensaje', 'En la tarjeta', 'No incluir'];
const MONTHS_118 = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function optionLabel(value: string): string {
  if (value === 'catalog') return 'Foto del ramo';
  if (value === 'attached') return 'Foto adjunta';
  if (value === 'chosen') return 'Foto elegida';
  if (value === 'none') return 'Sin foto';
  return 'Elegir otra foto…';
}

/** Mismo formato de dinero del canon v1.18 (siempre dos decimales, es-MX). */
function shareMoney118(cents: number): string {
  const value = Number.isFinite(cents) ? cents / 100 : 0;
  try {
    return '$' + value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  } catch {
    return '$' + value.toFixed(2);
  }
}

/** Mismo formato de vigencia visible del canon v1.18: «29 de diciembre». */
function shareDateLong118(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MONTHS_118[month];
  if (!monthName || !Number.isFinite(day)) return iso;
  return `${day} de ${monthName}`;
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 11H4v10h16V11h-1" />
    </svg>
  );
}

function cardAriaLabel118(card: Card117): string {
  const parts = card.options.map((option, index) => {
    const prefix = card.options.length > 1 ? `Opción ${index + 1}, ` : '';
    return `${prefix}${option.name}, ${option.size.toLowerCase()}, ${shareMoney118(option.priceCents)} MXN`;
  });
  const folio = card.folio ? `, folio ${card.folio}` : '';
  const how = card.how === 'En la tarjeta' && card.terms.trim() ? `, cómo comprar: ${card.terms.trim()}` : '';
  return `Cotización para la clienta: ${parts.join('; ')}; válida hasta el ${shareDateLong118(card.expiry)}${folio}${how}`;
}

function ShareCard118({ card }: { card: Card117 | null }) {
  if (!card) {
    return (
      <div className="card" role="img" aria-label="Tarjeta de cotización">
        <div className="mk">MACA</div>
        <div className="mk2">Florería</div>
      </div>
    );
  }
  const multiple = card.options.length > 1;
  const image = multiple
    ? card.options.find((option) => option.image !== null)?.image ?? null
    : card.options[0]?.image ?? null;
  const first = card.options[0];
  return (
    <div className="card" role="img" aria-label={cardAriaLabel118(card)}>
      <div className="mk">MACA</div>
      <div className="mk2">Florería</div>
      {image ? (
        <img className="ill" src={image} alt="" />
      ) : (
        <span className="ill" aria-hidden="true" />
      )}
      {multiple ? (
        <>
          <div className="ops">
            {card.options.map((option, index) => (
              <p key={`option-${index}`}>
                <span>
                  <b>Opción {index + 1}</b>
                  {first && first.name !== option.name ? ` ${option.name}` : ''} · {option.size.toLowerCase()}
                </span>
                <span>{shareMoney118(option.priceCents)}</span>
              </p>
            ))}
          </div>
          <div className="dep">Anticipo del {card.percent} % para apartar</div>
        </>
      ) : first ? (
        <>
          <div className="nm">{first.name}</div>
          <div className="sz">{first.size}</div>
          <div className="pr">{shareMoney118(first.priceCents)} MXN</div>
          <div className="dep">
            Anticipo <span>{shareMoney118(first.depositCents)}</span> · {card.percent} %
          </div>
        </>
      ) : null}
      <div className="val">Válida hasta el {shareDateLong118(card.expiry)}</div>
      {card.how === 'En la tarjeta' && card.terms.trim() ? <div className="how">{card.terms.trim()}</div> : null}
      {card.folio ? <div className="fol">Folio {card.folio}</div> : null}
    </div>
  );
}

export function ReviewQuote117(props: ReviewProps117) {
  /* Presentación web: nombres de modelo visibles cuando el DTO guardó details.names vacío. */
  const h = useReview117({ ...props, modelNames118: true });
  const wrapperRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const publicRef = useRef<HTMLDivElement>(null);
  const whatsappRef = useRef<HTMLDetailsElement>(null);
  const [feedback, setFeedback] = useState('');
  const [night, setNight] = useState(props.night);
  const isCurrent = (): boolean => props.current();
  const handledCopyIntent118 = useRef<number | null>(null);
  const closeRef = useRef(h.close);
  closeRef.current = h.close;

  /* Conserva el scroll del editor si W1 remonta el marco al abrir/cerrar la hoja. */
  useLayoutEffect(() => {
    const restore = (): void => {
      const viewport = document.querySelector<HTMLElement>('.m118-viewport');
      if (viewport && lastViewportScrollTop118 > 0 && viewport.scrollTop !== lastViewportScrollTop118) {
        viewport.scrollTop = lastViewportScrollTop118;
      }
    };
    restore();
    return () => {
      if (lastViewportScrollTop118 <= 0) return;
      queueMicrotask(restore);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restore);
    };
  }, []);

  /*
   * ReviewProps117 llega con night:false desde reviewFactory117 (contrato W1) y la hoja
   * se monta como hermana del marco dentro de QuoteDesk: el tema se toma del marco
   * .m118-frame.m118-night cuando existe.
   */
  useLayoutEffect(() => {
    const frame = typeof document !== 'undefined' ? document.querySelector('.m118-frame') : null;
    const sync = () => {
      const next = props.night || (frame !== null && frame.classList.contains('m118-night'));
      setNight((prev) => (prev === next ? prev : next));
    };
    sync();
    if (frame === null || typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(sync);
    observer.observe(frame, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [props.night]);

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
  const status = invalidDraft
    ? 'La fecha de vigencia debe estar entre ' + minDate + ' y ' + maxDate + '.'
    : h.notice || (h.failed ? 'No se pudo preparar la tarjeta.' : '') || (h.preparing ? 'Preparando tarjeta…' : '') || feedback;

  useEffect(() => { setFeedback(''); }, [h.data]);

  /* Escape cierra; Tab queda atrapado dentro de la hoja; foco inicial en el titulo. */
  useEffect(() => {
    const previous = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    titleRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (sheetRef.current?.closest('[inert]')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const sheet = sheetRef.current;
      if (!sheet) return;
      const list = Array.from(sheet.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')).filter((node) => {
        if (node.closest('[aria-hidden="true"]')) return false;
        if (node.closest('details:not([open])') && !node.closest('summary')) return false;
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      if (list.length === 0) {
        event.preventDefault();
        titleRef.current?.focus({ preventScroll: true });
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      const index = active ? list.indexOf(active) : -1;
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          list[list.length - 1]?.focus();
        }
      } else if (index === -1 || index === list.length - 1) {
        event.preventDefault();
        list[0]?.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (document.activeElement?.closest('[role="dialog"]')) return;
      if (previous && previous.isConnected) {
        try { previous.focus({ preventScroll: true }); } catch { /* sin foco previo */ }
      } else {
        const trigger = document.querySelector<HTMLElement>('[data-testid="editor-card-button"]');
        try { trigger?.focus({ preventScroll: true }); } catch { /* sin disparador */ }
      }
    };
  }, []);

  const copyText = async (el: HTMLElement | null) => {
    if (!el || outputsDisabled || !isCurrent() || !(el.textContent ?? '').trim()) return;
    setFeedback('');
    const ok = await copyCardText117(el);
    setFeedback(ok ? 'Texto copiado.' : 'No se pudo copiar.');
  };

  /** #657 Major 2: Copiar mensaje desde intencion declarativa, sin clic global ni otro dialogo. */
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
    kitCue('firma');
    kitHaptic('paso');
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

  const showCard = h.proof !== null && !invalidDraft;

  return (
    <div ref={wrapperRef} className="m118-share" data-night={night ? 'true' : 'false'}>
      <style>{share118Style}</style>
      <div className="scrim" data-q118-motion="veil" aria-hidden="true" data-k="scrim" onClick={() => closeRef.current()} />
      <div
        ref={sheetRef}
        className="sheet tb-sh tb-sh-kraft"
        data-q118-motion="sheet"
        data-testid="review-dialog"
        data-sheet="tarjeta"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sh-t"
        aria-busy={h.preparing ? 'true' : 'false'}
        data-night={night ? 'true' : undefined}
      >
        <div className="grab" aria-hidden="true" />
        <div className="sh">
          <h2 ref={titleRef} className="h2" id="sh-t" tabIndex={-1} data-k="sh-t">Tarjeta para la clienta</h2>
          <button type="button" className="link" data-testid="review-close" data-k="close" onClick={h.close}>Cerrar</button>
        </div>
        <div
          className="sheet-card"
          data-testid={showCard ? 'review-ready' : undefined}
          aria-busy={h.preparing ? 'true' : 'false'}
        >
          <ShareCard118 card={showCard ? h.proof!.card : null} />
        </div>

        {data ? (
          <div className="cardopts">
            {data.parts.map((part, i) => {
              const src = part.source ? String(part.source) : 'none';
              const values: string[] = [];
              if (part.catalog || src === 'catalog') values.push('catalog');
              if (part.attached || src === 'attached') values.push('attached');
              if (part.chosen || src === 'chosen') values.push('chosen');
              values.push('none');
              values.push('other');
              const label = data.parts.length === 1 ? 'Foto' : `Foto · Opción ${i + 1} · ${part.name}`;
              return (
                <label key={`photo-${i}`} className="f">
                  {label}
                  <select
                    data-testid={`review-photo-${i}`}
                    data-k={i === 0 ? 's-photo' : `s-photo-${i}`}
                    value={src}
                    disabled={!draft}
                    {...(draft ? {
                      onChange: (e: ChangeEvent<HTMLSelectElement>) => {
                        const next = e.target.value;
                        if (next === 'other') { h.pick(i); return; }
                        if (next !== 'catalog' && next !== 'attached' && next !== 'chosen' && next !== 'none') return;
                        h.change({
                          ...data,
                          parts: data.parts.map((p, j) => j === i ? { ...p, source: next as Review117['parts'][number]['source'] } : p),
                        });
                      },
                    } : {})}
                  >
                    {values.map((v) => <option key={v} value={v}>{optionLabel(v)}</option>)}
                  </select>
                </label>
              );
            })}
            <label className="f">
              Cómo comprar
              <select
                data-testid="review-how"
                data-k="s-how"
                value={data.how}
                disabled={!draft}
                {...(draft ? { onChange: (e: ChangeEvent<HTMLSelectElement>) => h.change({ ...data, how: e.target.value as Review117['how'] }) } : {})}
              >
                {HOW_OPTIONS.map((how) => <option key={how} value={how}>{how}</option>)}
              </select>
            </label>
            <label className="f">
              Válida hasta
              <input
                type="date"
                data-testid="review-expiry"
                data-k="s-until"
                value={data.expiry}
                min={minDate}
                max={maxDate}
                disabled={!draft}
                readOnly={!draft}
                aria-invalid={invalidDraft ? 'true' : undefined}
                aria-describedby={invalidDraft ? 'm118-share-status' : undefined}
                {...(draft ? { onChange: (e: ChangeEvent<HTMLInputElement>) => h.change({ ...data, expiry: e.target.value }) } : {})}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                data-testid="review-folio"
                data-k="s-folio"
                checked={data.folio !== null}
                disabled={!draft}
                {...(draft ? { onChange: (e: ChangeEvent<HTMLInputElement>) => h.toggleFolio(e.target.checked) } : {})}
              />
              Incluir folio
            </label>
          </div>
        ) : null}

        <div className="share-extra noPrint">
          <button type="button" className="link" data-testid="review-download" disabled={outputsDisabled} onClick={download}>Descargar imagen</button>
          {draft && data ? (
            <button type="button" className="link" data-testid="review-confirm" disabled={confirmDisabled} onClick={h.confirm}>Ya la envié</button>
          ) : (
            <>
              {frozen && props.base.answer117 == null ? <button type="button" className="link" data-testid="review-undo" onClick={h.undo}>Deshacer</button> : null}
              <button type="button" className="link" onClick={h.close}>Listo</button>
            </>
          )}
          <details ref={whatsappRef} className="noPrint">
            <summary>Mensaje para WhatsApp</summary>
            <div ref={captionRef} className="note">{h.proof?.caption ?? ''}</div>
            <button type="button" className="link" disabled={outputsDisabled || !h.proof?.caption?.trim()} onClick={() => void copyText(captionRef.current)}>Copiar mensaje</button>
          </details>
          <details className="noPrint">
            <summary>Texto de la cotización</summary>
            <div ref={publicRef} id="public" className="note">{h.proof?.text ?? ''}</div>
            <div className="row">
              <button type="button" className="link" disabled={outputsDisabled} onClick={() => void copyText(publicRef.current)}>Copiar texto</button>
              <button type="button" className="link" data-testid="review-print" disabled={outputsDisabled} onClick={() => void print()}>Imprimir / PDF</button>
            </div>
          </details>
        </div>

        <div className="foot">
          {status ? (
            <div
              id="m118-share-status"
              className="shareResult"
              role={invalidDraft || h.failed ? 'alert' : 'status'}
              aria-live="polite"
            >
              {status}
            </div>
          ) : null}
          {h.failed ? <button type="button" className="link shareRetry" onClick={h.retry}>Reintentar</button> : null}
          <button
            type="button"
            className="fill"
            data-testid="review-share"
            data-k="s-share"
            disabled={outputsDisabled}
            onClick={() => void share()}
          >
            <ShareIcon />
            {frozen ? 'Compartir otra vez' : 'Compartir cotización'}
          </button>
        </div>
      </div>
    </div>
  );
}
