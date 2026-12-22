import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import type { Payment } from '../order/payments';
import {
  balanceAfterVoidText117,
  correctDateError117,
  isReason,
  paymentMethodText117,
  reasonText117,
  REVIEW_REASONS_117,
  type PaymentReviewReason117,
} from '../order/paymentReview117';
import { normalizeCorrectedDate, paymentIssueKey, paymentResolution117, readPaymentChecks117 } from '../../../shared/src/domain/payment-review';
import { formatMoney, formatShopDate } from '../catalog/format';
import { purchaseStyle117 } from './purchaseStyle117';
import { reviewV118Style } from './paymentV118Style';
import { PAYMENT_CORRECT_NOTICE, PAYMENT_VOID_NOTICE, usePaymentUndo117 } from './usePaymentUndo117';

export const reviewStyle550: string = `
.review550 {
  --review-ink:#152e52;
  --review-line:#e3e2dc;
  color:var(--review-ink);
}
.review550 > .wrap,
.review550 .wrap {
  width:100%;
  max-width:800px;
  margin:0 auto;
  padding:20px var(--book-gutter, 20px);
  display:flex;
  flex-direction:column;
  gap:18px;
  min-width:0;
}
.review550 .back {
  align-self:flex-start;
  display:inline-flex;
  align-items:center;
  gap:8px;
  min-height:48px;
  color:var(--blue);
  text-decoration:none;
}
.review550 .back svg {
  width:22px;
  height:22px;
  flex:0 0 auto;
}
.review550 .reviewHead {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  justify-content:space-between;
  gap:8px 14px;
}
.review550 h1 {
  font-size:2.72rem;
  line-height:1.05;
}
.review550 .reviewCount,
.review550 .reviewTag {
  display:inline-flex;
  align-items:center;
  padding:4px 10px;
  border-radius:8px;
  background:#fff4cc;
  color:#81561a;
  font-size:.875rem;
  font-weight:700;
  line-height:1.4;
}
.review550 section {
  background:transparent;
  border:0;
  box-shadow:none;
  padding:0;
}
.review550 small {
  display:block;
  font-size:.875rem;
  line-height:1.45;
  color:#516173;
}
.review550 .reviewRow {
  appearance:none;
  display:flex;
  align-items:center;
  gap:12px;
  width:100%;
  min-height:60px;
  padding:12px 0;
  border:0;
  border-top:1px solid var(--review-line);
  border-radius:0;
  background:transparent;
  color:var(--review-ink);
  text-align:left;
  cursor:pointer;
}
.review550 .reviewRow:last-child {
  border-bottom:1px solid var(--review-line);
}
.review550 .reviewWallet {
  flex:0 0 auto;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:32px;
  height:32px;
  color:var(--blue);
}
.review550 .reviewWallet svg {
  width:24px;
  height:24px;
}
.review550 .reviewRowText {
  display:flex;
  flex-direction:column;
  gap:2px;
  min-width:0;
  flex:1 1 auto;
}
.review550 .reviewRowText strong {
  font-size:1rem;
  font-weight:600;
  line-height:1.35;
  overflow-wrap:anywhere;
}
.review550 .reviewRowText small {
  font-size:.875rem;
  color:#516173;
}
.review550 .btn,
.review550 button,
.review550 select,
.review550 input {
  min-height:48px;
}
.review550 .btn.danger,
.review550 .btn.reviewDanger {
  background:#a3261b;
  border-color:#a3261b;
  color:#fff;
}
.review550 .reviewError,
.review550 [data-testid="issue-error"] {
  color:#a3261b;
  font-size:.9rem;
  line-height:1.4;
  overflow-wrap:anywhere;
}
.review550 .reviewError:empty,
.review550 [data-testid="issue-error"]:empty {
  display:none;
}
.review550 .reviewNotice {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  justify-content:space-between;
  gap:8px 12px;
  color:#81561a;
  background:#fff4cc;
  border-radius:8px;
  padding:10px 12px;
  margin:0;
}
.review550 .reviewNotice .link {
  min-height:48px;
  color:#152e52;
}
.review550 .reviewOthers {
  display:flex;
  flex-direction:column;
  gap:2px;
}
.review550 .reviewOthers p,
.review550 .reviewOthers button {
  margin:0;
  font-size:.9rem;
  color:#516173;
}
.review550.issue550 {
  margin:0;
  padding:0;
  border:0;
  width:100%;
  max-width:none;
  max-height:none;
  background:transparent;
  color:var(--review-ink);
  box-sizing:border-box;
}
.review550.issue550[open] {
  position:fixed;
  inset:0;
  z-index:1000;
  display:flex;
  align-items:flex-end;
  justify-content:center;
  height:100%;
  overflow:auto;
  padding:10px;
  padding-bottom:max(10px, env(safe-area-inset-bottom));
}
.review550.issue550::backdrop {
  background:rgba(21,46,82,.44);
}
.review550 .issuePanel {
  display:flex;
  flex-direction:column;
  gap:12px;
  width:min(100%,560px);
  max-height:calc(100dvh - 20px);
  overflow-y:auto;
  padding:18px;
  border:1px solid var(--review-line);
  border-radius:18px;
  background:#fffbf2;
  box-shadow:0 18px 60px rgba(21,46,82,.22);
  color:var(--review-ink);
  box-sizing:border-box;
}
.review550 .issuePanel h2,
.review550 .issuePanel h3,
.review550 .issuePanel p {
  margin:0;
}
.review550 .issuePanel h2 {
  font-size:1rem;
  font-weight:600;
}
.review550 .issuePanel h3 {
  font-family:var(--ag-serif, Caslon, Georgia, serif);
  font-weight:400;
  font-size:1.45rem;
  line-height:1.2;
  overflow-wrap:anywhere;
}
.review550 .issuePanel label {
  display:flex;
  flex-direction:column;
  gap:6px;
  font-weight:600;
  min-width:0;
}
.review550 .issuePanel select,
.review550 .issuePanel input[type="datetime-local"] {
  display:block;
  width:100%;
  max-width:100%;
  min-width:0;
  padding:10px 12px;
  border:1px solid #7a8695;
  border-radius:6px;
  background:#fffefb;
  color:var(--review-ink);
  font:inherit;
  font-weight:400;
}
.review550 .issueAmount {
  font-size:1.15rem;
  font-weight:600;
}
.review550 .issueMeta {
  color:#516173;
  font-size:.925rem;
  line-height:1.45;
}
.review550 .link {
  align-self:flex-start;
  min-height:48px;
  padding:0;
  border:0;
  background:none;
  color:var(--blue);
  font-weight:600;
  text-decoration:underline;
  text-underline-offset:3px;
  cursor:pointer;
  text-align:left;
}
@media (max-width:520px) {
  .review550 > .wrap,
  .review550 .wrap { padding:20px var(--book-gutter, 20px); }
  .review550 h1 { font-size:2rem; }
}
`;

type OrderLike = {
  id?: string;
  totalCents?: number;
  state?: string;
  folio?: string;
  buyer?: string;
  clientName?: string;
  fields?: Record<string, unknown>;
  payments?: readonly Payment[];
};

type ItemLike = {
  order?: OrderLike;
  meta?: { buyer?: string; receivedBy?: string; workshop?: string; [key: string]: unknown };
  payments?: readonly Payment[];
};

export interface PaymentIssue117Props {
  order?: OrderLike;
  item?: ItemLike;
  payment: Payment;
  payments?: readonly Payment[];
  buyer?: string;
  cliente?: string;
  client?: string;
  folio?: string;
  scope?: string;
  receiver?: string;
  receiverName?: string;
  receivedBy?: string;
  author?: string;
  authorName?: string;
  recorder?: string;
  now?: Date | string;
  fromOrder?: boolean;
  inOrder?: boolean;
  close?: () => void;
  onClose?: () => void;
  onOpenOrder?: (id: string) => void;
  onReview?: () => void;
  onAgenda?: () => void;
  onMark?: (payment: Payment, reason: PaymentReviewReason117, next: Payment) => unknown | Promise<unknown>;
  onIssue?: (payment: Payment, reason: PaymentReviewReason117, next: Payment) => unknown | Promise<unknown>;
  /** `leaving`: the sheet is gone when the 8 s of «Deshacer» end; the handler must not rely on a mounted screen. */
  onVoid?: (payment: Payment, next: Payment, leaving?: boolean) => unknown | Promise<unknown>;
  onCorrect?: (payment: Payment, date: string, next: Payment, leaving?: boolean) => unknown | Promise<unknown>;
  onConfirm?: (payment: Payment, next: Payment) => unknown | Promise<unknown>;
  onOk?: (payment: Payment, next: Payment) => unknown | Promise<unknown>;
  onSelectPayment?: (payment: Payment) => void;
  lastError?: () => string;
  /** Opens directly in the confirmation of a saved deferred write (#550), with its chosen reason or date. */
  seed?: { kind: 'void'; reason?: string } | { kind: 'correct'; date?: string };
  /** Hooks the saved deferred notice to «Deshacer» (the normal flow drops the persisted intent too). */
  onUndo?: () => void;
}

export function PaymentIssue117(props: PaymentIssue117Props) {
  const { payment } = props;
  const order = (props.order ?? props.item?.order ?? {}) as OrderLike;
  const payments = props.payments ?? props.item?.payments ?? order.payments ?? [payment];
  const meta = props.item?.meta;
  const orderId = order.id ?? payment.orderId;
  const now = props.now instanceof Date
    ? props.now
    : typeof props.now === 'string' && Number.isFinite(Date.parse(props.now))
      ? new Date(props.now)
      : new Date();
  const buyer = props.buyer
    ?? props.cliente
    ?? props.client
    ?? meta?.buyer
    ?? order.buyer
    ?? order.clientName
    ?? (typeof order.fields?.buyer === 'string' ? order.fields.buyer : undefined)
    ?? (typeof order.fields?.clientName === 'string' ? order.fields.clientName : undefined)
    ?? 'Cliente';
  const folio = props.folio ?? order.folio ?? '—';
  const namedAuthor = [props.authorName, props.author]
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .find((value) => value.length > 0);
  // Never show a raw uid as the author: callers pass the account name or «Otra persona».
  const author = namedAuthor && namedAuthor !== payment.createdBy
    ? namedAuthor
    : (props.recorder && props.recorder.trim() && props.recorder.trim() !== 'Tú' && props.recorder.trim() !== payment.createdBy
      ? props.recorder.trim() : 'Otra persona');
  // «Recibió» only shows when the caller actually knows who received it; it never repeats who recorded the payment.
  const namedReceiver = [props.receiver, props.receiverName, props.receivedBy]
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .find((value) => value.length > 0);
  const receiver = namedReceiver && namedReceiver !== author ? namedReceiver : null;
  const fromOrder = props.fromOrder === true || props.inOrder === true;

  const checks = readPaymentChecks117(order.fields?.paymentChecks117) ?? {};
  // A reversal or replacement closes the review even when the order trace lost a conflict (#550).
  const check = paymentResolution117(checks, payment.id, payments);
  const key = check && check.result === undefined ? paymentIssueKey(check.issue) : null;

  const seedReason = props.seed?.kind === 'void' && isReason(props.seed.reason) ? props.seed.reason : '';
  const [reason, setReason] = useState<PaymentReviewReason117 | ''>(seedReason);
  const [fixAt, setFixAt] = useState(props.seed?.kind === 'correct' ? props.seed.date ?? '' : '');
  const [confirm, setConfirm] = useState<'void' | 'correct' | null>(props.seed?.kind ?? null);
  const [result, setResult] = useState<{ kind: 'void' | 'correct'; text: string } | null>(null);
  const [error, setError] = useState('');
  const [dateInvalid, setDateInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const undo = usePaymentUndo117();
  const aliveRef = useRef(true);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const focusSummary = useRef(false);

  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const active = typeof document !== 'undefined'
      ? document.activeElement as { focus?: () => void } | null
      : null;
    previousFocus.current = active && typeof active.focus === 'function' ? active as HTMLElement : null;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    closeRef.current?.focus?.();
    return () => {
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog.removeAttribute?.('open');
      const summary = typeof document !== 'undefined' && typeof document.querySelector === 'function'
        ? document.querySelector('[data-testid="order-summary"]') as HTMLElement | null
        : null;
      const origin = previousFocus.current;
      if (focusSummary.current && summary) {
        summary.focus?.();
      } else if (origin && typeof origin.focus === 'function' && origin.isConnected !== false) {
        origin.focus();
      } else {
        summary?.focus?.();
      }
    };
  }, []);

  useEffect(() => {
    setResult(null);
    setConfirm(props.seed?.kind ?? null);
    setError('');
    setDateInvalid(false);
  }, [payment.id]);

  useEffect(() => {
    if (confirm) cancelRef.current?.focus?.();
  }, [confirm]);

  const closeNow = () => {
    if (props.close) props.close();
    else props.onClose?.();
  };

  const close = () => {
    undo.flush();
    closeNow();
  };

  const cancelConfirm = () => {
    if (props.seed) closeNow();
    else setConfirm(null);
  };

  const onDialogCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (busy) return;
    if (confirm) cancelConfirm();
    else close();
  };

  const runAndClose = async (work: () => unknown | Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const outcome = await work();
      if (outcome === false) {
        setError(props.lastError?.() || 'No se pudo completar la revisión.');
        return;
      }
      focusSummary.current = true;
      closeNow();
    } catch (cause) {
      if (aliveRef.current) setError(cause instanceof Error && cause.message ? cause.message : props.lastError?.() || 'No se pudo completar la revisión.');
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  };

  const activePayments = payments;
  const reversedIds = new Set(activePayments.map((entry) => entry.reverses).filter((id): id is string => typeof id === 'string'));
  const replacedIds = new Set(activePayments.map((entry) => entry.replaces).filter((id): id is string => typeof id === 'string'));
  const otherPayments = activePayments.filter((entry) => entry.id !== payment.id
    && entry.orderId === payment.orderId
    && entry.amountCents > 0
    && !entry.reverses
    && !reversedIds.has(entry.id)
    && !replacedIds.has(entry.id));

  const mark = () => {
    if (!reason) {
      setError('Elige qué quieres revisar.');
      return;
    }
    return runAndClose(async () => {
      const handler = props.onMark ?? props.onIssue;
      return handler ? await handler(payment, reason, { ...payment }) : undefined;
    });
  };

  const confirmOk = () => runAndClose(async () => {
    const handler = props.onConfirm ?? props.onOk;
    return handler ? await handler(payment, { ...payment }) : undefined;
  });

  const fixDate = () => {
    const problem = correctDateError117(fixAt, payment.effectiveDate, now);
    if (problem) {
      setError(problem);
      setDateInvalid(true);
      return;
    }
    setError('');
    setDateInvalid(false);
    setConfirm('correct');
  };

  // The replacement is recorded now: only the day of the payment changes (effectiveDate), never its capture instant.
  const corrected = (date: string): Payment => ({ ...payment, effectiveDate: normalizeCorrectedDate(date) });

  const commitDeferred = async (kind: 'void' | 'correct', date: string, leaving: boolean): Promise<boolean> => {
    if (leaving) {
      try {
        const outcome = kind === 'void'
          ? await props.onVoid?.(payment, { ...payment }, true)
          : await props.onCorrect?.(payment, date, corrected(date), true);
        return outcome !== false;
      } catch {
        // Leaving the screen: the caller reports what was not saved to the next Pedidos screen.
        return false;
      }
    }
    setBusy(true);
    setError('');
    try {
      const outcome = kind === 'void'
        ? (props.onVoid ? await props.onVoid(payment, { ...payment }, false) : undefined)
        : (props.onCorrect ? await props.onCorrect(payment, date, corrected(date), false) : undefined);
      if (outcome === false) throw new Error(props.lastError?.() || 'No se pudo completar la revisión.');
      setResult(null);
      setConfirm(null);
      focusSummary.current = true;
      closeNow();
      return true;
    } catch (cause) {
      setResult(null);
      setConfirm(null);
      setError(cause instanceof Error && cause.message ? cause.message : props.lastError?.() || 'No se pudo completar la revisión.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const doVoid = () => {
    if (busy || undo.pending) return;
    setError('');
    setConfirm(null);
    setResult({ kind: 'void', text: PAYMENT_VOID_NOTICE });
    const chosen = key ?? (reason !== '' ? reason : undefined);
    undo.schedule((leaving) => commitDeferred('void', '', leaving), {
      scope: props.scope ?? '',
      intent: {
        paymentId: payment.id,
        orderId: orderId ?? '',
        folio,
        kind: 'void',
        ...(chosen ? { reason: chosen } : {}),
        at: now.toISOString(),
      },
    });
  };

  const doCorrect = () => {
    if (busy || undo.pending) return;
    const problem = correctDateError117(fixAt, payment.effectiveDate, now);
    if (problem) {
      setConfirm(null);
      setError(problem);
      setDateInvalid(true);
      return;
    }
    setError('');
    setDateInvalid(false);
    const chosen = fixAt;
    setConfirm(null);
    setResult({ kind: 'correct', text: PAYMENT_CORRECT_NOTICE });
    undo.schedule((leaving) => commitDeferred('correct', chosen, leaving), {
      scope: props.scope ?? '',
      intent: {
        paymentId: payment.id,
        orderId: orderId ?? '',
        folio,
        kind: 'correct',
        reason: 'fecha_incorrecta',
        date: chosen,
        at: now.toISOString(),
      },
    });
  };

  const undoResult = () => {
    if (busy) return;
    undo.undo();
    setResult(null);
    setConfirm(null);
    setError('');
    props.onUndo?.();
  };

  const expectedBalance = balanceAfterVoidText117(
    { totalCents: typeof order.totalCents === 'number' ? order.totalCents : 0 },
    payments,
    payment,
  );
  const chosenReason: PaymentReviewReason117 | null = key ?? (reason !== '' ? reason : null);
  const canConfirm = check !== null && check.result === undefined;

  const title = confirm === 'void' ? '¿Anular pago?' : confirm === 'correct' ? '¿Corregir fecha?' : 'Revisar pago';

  return (
    <dialog
      ref={dialogRef}
      className="buy117 review550 issue550 review118"
      data-testid="issue-sheet"
      aria-labelledby="issue-sheet-title"
      onCancel={onDialogCancel}
    >
      <style>{purchaseStyle117 + reviewStyle550 + reviewV118Style}</style>
      <div className="issuePanel">
        <button
          type="button"
          className="link"
          data-testid="issue-close"
          ref={closeRef}
          disabled={busy}
          onClick={close}
        >
          Cerrar
        </button>
        <h2 id="issue-sheet-title">{title}</h2>
        <h3>{buyer} · {folio}</h3>
        <p className="issueAmount">Pago {formatMoney(payment.amountCents)}</p>
        <p className="issueMeta">
          {paymentMethodText117(payment.method)} · {formatShopDate(payment.effectiveDate, now)}
          <br />
          {receiver ? `Recibió ${receiver}. ` : ''}Lo anotó {author}.
        </p>

        {result ? (
          <div
            className="reviewNotice"
            role="status"
            data-testid={result.kind === 'void' ? 'issue-voided' : 'issue-corrected'}
          >
            <span>{result.text}</span>
            <button type="button" className="link" data-testid="issue-undo" disabled={busy} onClick={undoResult}>
              Deshacer
            </button>
          </div>
        ) : confirm === 'void' ? (
          <>
            {chosenReason ? <p className="warn reviewNotice" role="status">Motivo: {reasonText117(chosenReason)}</p> : null}
            <p>Quedarán por cobrar {expectedBalance}. El pago original seguirá en el historial.</p>
            <div className="row">
              <button type="button" className="btn danger" data-testid="issue-confirm-void" disabled={busy} onClick={() => void doVoid()}>
                Confirmar anulación
              </button>
              <button type="button" className="btn light" data-testid="issue-confirm-cancel" ref={cancelRef} disabled={busy} onClick={cancelConfirm}>
                Volver
              </button>
            </div>
          </>
        ) : confirm === 'correct' ? (
          <>
            <p>Se anula el original y se anota el pago con la fecha correcta.</p>
            {fixAt !== '' ? <p>Fecha correcta: <b>{formatShopDate(normalizeCorrectedDate(fixAt), now)}</b></p> : null}
            <div className="row">
              <button type="button" className="btn" data-testid="issue-confirm-correct" disabled={busy} onClick={() => void doCorrect()}>
                Corregir fecha
              </button>
              <button type="button" className="btn light" data-testid="issue-confirm-cancel" ref={cancelRef} disabled={busy} onClick={cancelConfirm}>
                Volver
              </button>
            </div>
          </>
        ) : key ? (
          <>
            <p className="warn reviewNotice" role="status">Motivo: {reasonText117(key)}</p>
            {otherPayments.length > 0 ? (
              <div className="reviewOthers">
                {otherPayments.map((other) => {
                  const label = `Otro pago · ${formatShopDate(other.effectiveDate, now)}  ${formatMoney(other.amountCents)}`;
                  return props.onSelectPayment
                    ? <button key={other.id} type="button" className="link" disabled={busy} onClick={() => props.onSelectPayment?.(other)}>{label}</button>
                    : <p key={other.id}>{label}</p>;
                })}
              </div>
            ) : null}
            {key === 'fecha_incorrecta' ? (
              <>
                <label>
                  Fecha y hora correctas
                  <input
                    type="datetime-local"
                    data-testid="issue-fix-at"
                    value={fixAt}
                    disabled={busy}
                    aria-invalid={dateInvalid || undefined}
                    aria-describedby={dateInvalid ? 'issue-error' : undefined}
                    onChange={(event) => {
                      setFixAt(event.currentTarget.value);
                      if (error) setError('');
                      setDateInvalid(false);
                    }}
                  />
                </label>
                <small>Se anula el original y se anota el pago con la fecha correcta.</small>
                <button type="button" className="btn" data-testid="issue-fix" disabled={busy} onClick={fixDate}>
                  Corregir fecha
                </button>
              </>
            ) : (
              <>
                <small>Si lo anulas quedarán por cobrar {expectedBalance}. El pago original seguirá en el historial.</small>
                <button type="button" className="btn danger" data-testid="issue-void" disabled={busy} onClick={() => setConfirm('void')}>
                  Anular pago
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <label>
              ¿Qué quieres revisar?
              <select
                data-testid="issue-reason"
                value={reason}
                disabled={busy}
                onChange={(event) => {
                  setReason(event.currentTarget.value as PaymentReviewReason117 | '');
                  if (error) setError('');
                }}
              >
                <option value="">Elige un motivo</option>
                {REVIEW_REASONS_117.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            {reason === '' ? <small data-testid="issue-mark-cause">Elige qué quieres revisar.</small> : null}
            <button type="button" className="btn" data-testid="issue-flag" disabled={busy || reason === ''} onClick={() => void mark()}>
              Dejar por revisar
            </button>
          </>
        )}

        <div role="alert" id="issue-error" data-testid="issue-error" className="reviewError">{error}</div>

        {!result && !confirm ? (
          <>
            <button type="button" className="btn light" data-testid="issue-ok" disabled={busy || !canConfirm} onClick={() => void confirmOk()}>
              El pago está bien
            </button>
            {!canConfirm ? <small data-testid="issue-ok-cause">Primero marca el pago para revisarlo.</small> : null}
          </>
        ) : null}

        {fromOrder ? (
          <button type="button" className="link" onClick={() => {
            if (props.onReview) props.onReview();
            else props.onClose?.();
          }}>
            Ver pagos por revisar
          </button>
        ) : (
          <button type="button" className="link" onClick={() => orderId && props.onOpenOrder?.(orderId)}>
            Abrir pedido
          </button>
        )}
      </div>
    </dialog>
  );
}
