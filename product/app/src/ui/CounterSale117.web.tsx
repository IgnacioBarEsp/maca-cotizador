import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PaymentMethod } from '../../../shared/src/domain/order';
import { formatMoney } from '../catalog/format';
import { PAYMENT_NAMES } from '../order/payments';
import { COUNTER_SALE_117_LABELS, COUNTER_SALE_117_METHOD_ORDER, COUNTER_SALE_117_SCREEN } from './counterSale117Contract';
import {
  counterSaleLayout117,
  useCounterSale117,
  type CounterSale117Props,
  type CounterSale117Tone,
} from './useCounterSale117';

export type { CounterSale117Props } from './useCounterSale117';
export { COUNTER_SALE_117_LABELS, COUNTER_SALE_117_SCREEN, COUNTER_SALE_117_SCREEN_NAMES, COUNTER_SALE_117_ACTION_NAMES, COUNTER_SALE_117_ACTIONS, COUNTER_SALE_117_MENU } from './counterSale117Contract';

const CSS_117 = `
.cs117-overlay{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(19,46,82,.5);overflow:hidden}
.cs117-overlay.night{background:rgba(0,0,0,.72)}
.cs117-overlay.cs117-confirmed-toast{align-items:flex-end;justify-content:center;background:transparent;padding:20px 20px calc(96px + env(safe-area-inset-bottom,0px));pointer-events:none;z-index:80}
.cs117-overlay *{box-sizing:border-box}
.cs117-sheet{width:100%;max-width:480px;max-height:calc(100dvh - 40px);overflow-y:auto;overflow-x:hidden;padding:20px;border-radius:24px;border:1px solid #5B6B7E;background:#FFF9EF;color:#153253;overflow-wrap:anywhere;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.cs117-overlay.night .cs117-sheet{border-color:#94A3B8;background:#101C2C;color:#FFF9EF}
.cs117-header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.cs117-title{margin:0;flex:1 1 180px;min-width:0;line-height:1.2}
.cs117-scroll{display:flex;flex-direction:column;gap:16px;min-width:0}
.cs117-summary{display:flex;flex-direction:column;gap:10px;border:1px solid #5B6B7E;border-radius:16px;padding:14px;background:#fff}
.cs117-overlay.night .cs117-summary{border-color:#94A3B8;background:#16263A}
.cs117-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.cs117-btn{display:flex;align-items:center;justify-content:center;width:100%;max-width:100%;min-height:48px;border-radius:16px;border:1px solid #153253;background:#153253;color:#fff;padding:12px 16px;font-weight:700;line-height:1.35;text-align:center;cursor:pointer;white-space:normal}
.cs117-btn:disabled{opacity:.5;cursor:default}
.cs117-btn.secondary{background:#fff;color:#153253;border-color:#5B6B7E}
.cs117-overlay.night .cs117-btn.secondary{background:#1B2A3D;color:#FFF9EF;border-color:#94A3B8}
.cs117-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.cs117-select{width:100%;max-width:100%;min-height:48px;border:1px solid #5B6B7E;border-radius:16px;padding:10px 14px;background:#fff;color:#153253;font:inherit;line-height:1.4;cursor:pointer}
.cs117-select:disabled{opacity:.55;cursor:default}
.cs117-overlay.night .cs117-select{border-color:#94A3B8;background:#16263A;color:#FFF9EF}
.cs117-input{width:100%;max-width:100%;min-height:48px;border:1px solid #5B6B7E;border-radius:16px;padding:10px 14px;background:#fff;color:#153253;font:inherit;line-height:1.4}
.cs117-input:disabled{opacity:.55}
textarea.cs117-input{min-height:84px;resize:vertical}
.cs117-overlay.night .cs117-input{border-color:#94A3B8;background:#16263A;color:#FFF9EF}
.cs117-notice{display:flex;flex-direction:column;gap:10px;border-width:1px;border-style:solid;border-radius:16px;padding:14px}
.cs117-notice .cs117-btn{align-self:flex-start;width:auto;max-width:100%}
.cs117-notice:focus,.cs117-notice:focus-visible{outline:3px solid #2563EB;outline-offset:2px}
.cs117-overlay.cs117-confirmed-toast .cs117-notice{pointer-events:auto;max-height:calc(100dvh - 116px - env(safe-area-inset-bottom,0px));overflow-y:auto;overflow-x:hidden;overflow-wrap:anywhere}
.cs117-actions{display:flex;flex-direction:column;gap:10px}
button.cs117-btn:focus-visible,.cs117-select:focus-visible,.cs117-input:focus-visible{outline:3px solid #2563EB;outline-offset:2px}
@media (max-width:560px){
  .cs117-overlay{align-items:flex-end;padding:20px 0 0}
  .cs117-sheet{max-height:calc(100dvh - 20px);border-radius:24px 24px 0 0;padding:20px}
}
@media (prefers-reduced-motion:reduce){.cs117-overlay *{transition:none!important;animation:none!important}}
`;

const TONE: Record<CounterSale117Tone, { bg: string; border: string; text: string; nightBg: string; nightBorder: string; nightText: string }> = {
  verde: { bg: '#DCFCE7', border: '#166534', text: '#14532D', nightBg: '#123B2A', nightBorder: '#4ADE80', nightText: '#ECFDF5' },
  terracota: { bg: '#FDE8E2', border: '#9A3412', text: '#7A271A', nightBg: '#4A1F18', nightBorder: '#FCA5A5', nightText: '#FFF1EC' },
  ocre: { bg: '#FEF3C7', border: '#92400E', text: '#5C3B00', nightBg: '#4A3406', nightBorder: '#FCD34D', nightText: '#FFF8E1' },
};

/** P-129 · Renderer web responsive v1.17 (360 × 800, texto 100–200 %, controles de 48 px). */
export function CounterSale117(props: CounterSale117Props) {
  const rawScale = props.textScale ?? 1;
  const scale = Math.min(2, Math.max(1, Number.isFinite(rawScale) ? rawScale : 1));
  const night = props.night === true;
  const [width, setWidth] = useState<number>(() => (typeof window !== 'undefined' ? window.innerWidth : 360));
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const onResize = (): void => setWidth(window.innerWidth);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const layout = counterSaleLayout117(width, scale);
  const px = (size: number): string => `${size * scale}px`;

  const {
    info,
    loading,
    loadError,
    status,
    feedback,
    busy,
    checkingAck,
    undoBusy,
    method,
    knownOrderId,
    selectedMethods,
    confirmations,
    eligible,
    canConfirm,
    canReviewAck,
    canClose,
    undoAction,
    undoVisible,
    undoExpired,
    undoFocusToken,
    totalCents,
    detailOpen,
    bouquet,
    size,
    ineligibleMessage,
    reloadInfo,
    setMethod,
    submit,
    checkAck,
    undo,
    close,
  } = useCounterSale117(props);

  const undoRef = useRef<HTMLButtonElement | null>(null);
  const noticeRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const compactConfirmed = feedback !== null && (detailOpen || status === 'confirmed');
  const hiddenIneligible = !loading && info !== null && !eligible && status === 'idle' && !busy && !undoBusy && !detailOpen;
  useEffect(() => {
    if (undoFocusToken === 0 || !undoVisible || busy || undoBusy) return;
    let cancelled = false;
    let frame = 0;
    const focusUndo = (): void => {
      if (!cancelled) undoRef.current?.focus();
    };
    focusUndo();
    if (typeof requestAnimationFrame === 'function') {
      frame = requestAnimationFrame(focusUndo);
      return () => {
        cancelled = true;
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [undoFocusToken, undoVisible, busy, undoBusy]);

  // La hoja modal conserva el foco dentro mientras está abierta; el menú de origen lo recupera al cerrar.
  useEffect(() => {
    if (compactConfirmed || hiddenIneligible) return;
    if (typeof document === 'undefined') return;
    const root = dialogRef.current;
    if (root === null || root.contains(document.activeElement)) return;
    const target = root.querySelector<HTMLElement>('[data-testid="counter-sale-117-close"]') ?? root;
    if (target === root && !root.hasAttribute('tabindex')) root.setAttribute('tabindex', '-1');
    target.focus();
  }, [compactConfirmed, hiddenIneligible, loading, info]);

  useEffect(() => {
    if (compactConfirmed || hiddenIneligible) return;
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Tab') return;
      const root = dialogRef.current;
      if (root === null) return;
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(
        'button, select, input, textarea, a[href], [tabindex]:not([tabindex="-1"])',
      )).filter((el) => !el.hasAttribute('disabled')
        && el.getAttribute('aria-disabled') !== 'true'
        && el.closest('[inert]') === null);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const active = document.activeElement;
      const index = active instanceof HTMLElement ? focusables.indexOf(active) : -1;
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          focusables[focusables.length - 1]!.focus();
        }
      } else if (index === -1 || index === focusables.length - 1) {
        event.preventDefault();
        focusables[0]!.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [compactConfirmed, hiddenIneligible, loading, info]);

  // Tras un conflicto de Deshacer en el detalle abierto, el foco permanece en el aviso visible del portal.
  useEffect(() => {
    if (!compactConfirmed || status !== 'conflict' || feedback === null) return;
    noticeRef.current?.focus();
  }, [compactConfirmed, status, feedback]);

  // La hoja no aparece en borradores externos, enviados o con apartado vigente.
  if (hiddenIneligible) return null;

  const ink = night ? '#FFF9EF' : '#153253';
  const muted = night ? '#CBD5E1' : '#465568';
  const fieldsEditable = eligible && !busy && !undoBusy && status !== 'pending_ack' && status !== 'confirmed';
  const showConfirmations = info !== null && (eligible || status !== 'idle' || busy || undoBusy);
  const showAck = canReviewAck && knownOrderId !== null;
  const totalLabel = totalCents === null ? 'Sin precio' : formatMoney(totalCents);
  const tone = feedback ? TONE[feedback.tone] : null;
  const noticeStyle = tone
    ? {
        backgroundColor: night ? tone.nightBg : tone.bg,
        borderColor: night ? tone.nightBorder : tone.border,
        color: night ? tone.nightText : tone.text,
      }
    : undefined;
  const orderedMethods = [...selectedMethods].sort((a, b) => {
    const order = COUNTER_SALE_117_METHOD_ORDER as readonly string[];
    return order.indexOf(a) - order.indexOf(b);
  });

  // After the canonical ACK the real order detail opens underneath; all later undo notices stay in this portal.
  if ((status === 'confirmed' || detailOpen) && feedback !== null && tone !== null) {
    const confirmedNotice = (
      <div
        className={`cs117-overlay cs117-confirmed-toast${night ? ' night' : ''}`}
        data-workshop-screen={COUNTER_SALE_117_SCREEN}
        data-testid="counter-sale-117-sheet"
        role="status"
        aria-live="polite"
        style={{ pointerEvents: 'none' }}
      >
        <style>{CSS_117}</style>
        <div
          ref={noticeRef}
          className="cs117-notice"
          data-testid="counter-sale-117-notice"
          role={status === 'conflict' ? 'alert' : undefined}
          tabIndex={-1}
          style={{
            backgroundColor: night ? tone.nightBg : tone.bg,
            borderColor: night ? tone.nightBorder : tone.border,
            color: night ? tone.nightText : tone.text,
            width: '100%',
            maxWidth: layout.sheetMaxWidth,
            maxHeight: 'calc(100dvh - 116px - env(safe-area-inset-bottom, 0px))',
            overflowX: 'hidden',
            overflowY: 'auto',
            overflowWrap: 'anywhere',
            pointerEvents: 'auto',
            boxShadow: '0 8px 24px rgba(0,0,0,.22)',
          }}
        >
          <strong style={{ fontSize: px(15) }}>{feedback.message}</strong>
          {showAck && status === 'pending_ack' ? (
            <button
              type="button"
              className="cs117-btn"
              data-testid="counter-sale-117-check-ack"
              aria-label={COUNTER_SALE_117_LABELS.reviewAck}
              disabled={busy || undoBusy}
              onClick={() => { void checkAck(); }}
              style={{ minHeight: layout.minTarget, fontSize: px(15) }}
            >
              {checkingAck ? COUNTER_SALE_117_LABELS.reviewingAck : COUNTER_SALE_117_LABELS.reviewAck}
            </button>
          ) : null}
          {undoVisible && undoAction !== null ? (
            <button
              ref={undoRef}
              type="button"
              className="cs117-btn"
              data-testid="counter-sale-117-undo"
              aria-label={undoAction.label}
              disabled={busy || undoBusy}
              onClick={() => { void undo(); }}
              style={{ minHeight: layout.minTarget, fontSize: px(15) }}
            >
              {undoBusy ? COUNTER_SALE_117_LABELS.undoing : undoAction.label}
            </button>
          ) : null}
          {undoBusy ? (
            <span data-testid="counter-sale-117-busy" role="status" style={{ fontSize: px(14) }}>
              {COUNTER_SALE_117_LABELS.undoing}
            </span>
          ) : null}
          {canClose && !undoVisible ? (
            <button
              type="button"
              className="cs117-btn secondary"
              data-testid="counter-sale-117-return"
              aria-label={COUNTER_SALE_117_LABELS.returnToMenu}
              disabled={!canClose}
              onClick={close}
              style={{ minHeight: layout.minTarget, color: ink, fontSize: px(15) }}
            >
              {COUNTER_SALE_117_LABELS.returnToMenu}
            </button>
          ) : null}
        </div>
      </div>
    );
    // Root-level portal escapes ancestor stacking contexts and unmounts with this component and its session.
    if (typeof document === 'undefined') return confirmedNotice;
    const portalTarget = document.body as HTMLElement | null;
    if (portalTarget === null) return confirmedNotice;
    return createPortal(confirmedNotice, portalTarget);
  }

  return (
    <div
      ref={dialogRef}
      className={`cs117-overlay${night ? ' night' : ''}`}
      data-workshop-screen={COUNTER_SALE_117_SCREEN}
      data-testid="counter-sale-117-sheet"
      data-layout={layout.compact ? 'compact' : 'wide'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="counterSale117Title"
    >
      <style>{CSS_117}</style>
      <div
        className="cs117-sheet"
        style={{ maxWidth: layout.sheetMaxWidth, padding: layout.gutter }}
      >
        <div className="cs117-scroll">
          <div className="cs117-header">
            <h2
              id="counterSale117Title"
              data-testid="counter-sale-117-title"
              className="cs117-title"
              style={{ color: ink, fontSize: px(24) }}
            >
              {COUNTER_SALE_117_LABELS.title}
            </h2>
            <button
              type="button"
              className="cs117-btn secondary"
              data-testid="counter-sale-117-close"
              aria-label={COUNTER_SALE_117_LABELS.close}
              disabled={!canClose}
              onClick={close}
              style={{ width: 'auto', minHeight: layout.minTarget, color: ink, fontSize: px(14) }}
            >
              {COUNTER_SALE_117_LABELS.close}
            </button>
          </div>

          {loading ? (
            <p data-testid="counter-sale-117-loading" role="status" style={{ color: muted, fontSize: px(15), margin: 0 }}>
              {COUNTER_SALE_117_LABELS.loading}
            </p>
          ) : null}

          {loadError !== null ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p data-testid="counter-sale-117-error" role="alert" style={{ color: night ? '#FCA5A5' : '#7A271A', fontSize: px(15), margin: 0 }}>
                {loadError}
              </p>
              <button
                type="button"
                className="cs117-btn"
                data-testid="counter-sale-117-retry"
                onClick={reloadInfo}
                style={{ minHeight: layout.minTarget, fontSize: px(15) }}
              >
                Reintentar
              </button>
            </div>
          ) : null}

          {!loading && info !== null ? (
            <>
              <div className="cs117-summary" data-testid="counter-sale-117-summary">
                <div className="cs117-row">
                  <span style={{ color: muted, fontSize: px(14) }}>{COUNTER_SALE_117_LABELS.bouquet}</span>
                  <strong style={{ color: ink, fontSize: px(16) }}>{bouquet || 'Ramo'}</strong>
                </div>
                <div className="cs117-row">
                  <span style={{ color: muted, fontSize: px(14) }}>{COUNTER_SALE_117_LABELS.size}</span>
                  <strong style={{ color: ink, fontSize: px(16) }}>{size || 'Original'}</strong>
                </div>
                <div className="cs117-row" style={{ alignItems: 'flex-end' }}>
                  <span style={{ color: muted, fontSize: px(14) }}>{COUNTER_SALE_117_LABELS.total}</span>
                  <strong style={{ color: ink, fontSize: px(26), lineHeight: 1.2 }}>{totalLabel}</strong>
                </div>
              </div>

              {!eligible && status === 'idle' ? (
                <p data-testid="counter-sale-117-ineligible" role="alert" style={{ color: night ? '#FCA5A5' : '#7A271A', fontSize: px(15), margin: 0 }}>
                  {ineligibleMessage ?? 'No se puede vender este borrador en mostrador.'}
                </p>
              ) : null}

              <label className="cs117-field" htmlFor="counterSale117Method">
                <span style={{ color: ink, fontSize: px(15), fontWeight: 600 }}>{COUNTER_SALE_117_LABELS.method}</span>
                <select
                  id="counterSale117Method"
                  className="cs117-select"
                  data-testid="counter-sale-117-method"
                  aria-label={COUNTER_SALE_117_LABELS.method}
                  value={method}
                  disabled={!fieldsEditable}
                  onChange={(event) => setMethod(event.target.value as PaymentMethod)}
                  style={{ minHeight: layout.minTarget, fontSize: px(15) }}
                >
                  {orderedMethods.map((item) => (
                    <option key={item} value={item} data-testid={`counter-sale-117-method-${item}`}>
                      {PAYMENT_NAMES[item]}
                    </option>
                  ))}
                </select>
              </label>

              {feedback !== null && noticeStyle !== undefined ? (
                <div
                  className="cs117-notice"
                  data-testid={status === 'pending_ack' ? 'counter-sale-117-pending' : 'counter-sale-117-notice'}
                  role="alert"
                  aria-live="assertive"
                  style={noticeStyle}
                >
                  <strong style={{ fontSize: px(15) }}>{feedback.message}</strong>
                  {status === 'pending_ack' ? (
                    <span style={{ fontSize: px(14) }}>
                      El cobro aún no se confirma en la cuenta. Revisa el cobro antes de intentar otro.
                    </span>
                  ) : null}
                  {undoVisible && undoAction !== null ? (
                    <button
                      ref={undoRef}
                      type="button"
                      className="cs117-btn"
                      data-testid="counter-sale-117-undo"
                      aria-label={undoAction.label}
                      disabled={busy || undoBusy}
                      onClick={() => { void undo(); }}
                      style={{ minHeight: layout.minTarget, fontSize: px(15) }}
                    >
                      {undoBusy ? COUNTER_SALE_117_LABELS.undoing : undoAction.label}
                    </button>
                  ) : null}
                </div>
              ) : null}

              {busy || undoBusy ? (
                <p data-testid="counter-sale-117-busy" role="status" style={{ color: muted, fontSize: px(14), margin: 0 }}>
                  {busy
                    ? checkingAck ? COUNTER_SALE_117_LABELS.reviewingAck : COUNTER_SALE_117_LABELS.busy
                    : COUNTER_SALE_117_LABELS.undoing}
                </p>
              ) : null}

              {showAck ? (
                <button
                  type="button"
                  className="cs117-btn"
                  data-testid="counter-sale-117-check-ack"
                  aria-label={COUNTER_SALE_117_LABELS.reviewAck}
                  disabled={busy || undoBusy}
                  onClick={() => { void checkAck(); }}
                  style={{ minHeight: layout.minTarget, fontSize: px(16) }}
                >
                  {checkingAck ? COUNTER_SALE_117_LABELS.reviewingAck : COUNTER_SALE_117_LABELS.reviewAck}
                </button>
              ) : null}

              {showConfirmations ? (
                <>
                  <h3
                    data-testid="counter-sale-117-question"
                    style={{ margin: 0, color: ink, fontSize: px(17), lineHeight: 1.3 }}
                  >
                    {COUNTER_SALE_117_LABELS.question}
                  </h3>
                  <div className="cs117-actions">
                    {confirmations.map((confirmation) => {
                      const isDeliver = confirmation.deliverNow === true;
                      const label = isDeliver
                        ? COUNTER_SALE_117_LABELS.confirmDeliver
                        : COUNTER_SALE_117_LABELS.confirmReady;
                      const disabled = !canConfirm;
                      return (
                        <button
                          key={String(confirmation.deliverNow)}
                          type="button"
                          className={`cs117-btn${isDeliver ? '' : ' secondary'}`}
                          data-testid={isDeliver ? 'counter-sale-117-confirm-deliver' : 'counter-sale-117-confirm-ready'}
                          aria-label={label}
                          disabled={disabled}
                          aria-busy={busy && !checkingAck}
                          onClick={() => { void submit(confirmation.deliverNow); }}
                          style={{
                            minHeight: layout.minTarget,
                            fontSize: px(16),
                            ...(isDeliver ? {} : { color: ink }),
                          }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <small
                    data-testid="counter-sale-117-note-text"
                    style={{ color: muted, fontSize: px(13), lineHeight: 1.4 }}
                  >
                    {COUNTER_SALE_117_LABELS.noteText}
                  </small>
                </>
              ) : null}

              {status === 'confirmed' && undoExpired ? (
                <button
                  type="button"
                  className="cs117-btn secondary"
                  data-testid="counter-sale-117-return"
                  aria-label={COUNTER_SALE_117_LABELS.returnToMenu}
                  disabled={!canClose}
                  onClick={close}
                  style={{ minHeight: layout.minTarget, color: ink, fontSize: px(15) }}
                >
                  {COUNTER_SALE_117_LABELS.returnToMenu}
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export const CounterSale117Sheet = CounterSale117;
export const P129CounterSale117 = CounterSale117;
