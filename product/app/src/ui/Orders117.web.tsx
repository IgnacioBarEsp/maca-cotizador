import { useEffect, useRef, useState } from 'react';
import { Agenda117 } from './Agenda117.web';
import { OrderDetail117 } from './OrderDetail117.web';
import { PaymentReview117, type ReviewFocusReturn117 } from './PaymentReview117.web';
import { PendingPayment117 } from './PendingPayment117.web';
import { agendaStyle117 } from './agendaStyle117';
import { answerStyle117 } from './answerStyle117';
import { bookingStyle117 } from './bookingStyle117';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { Payment } from '../order/payments';
import { deferredPaymentScope117 } from '../order/deferredPayment117';
import { PaymentIssue117 } from './PaymentIssue117.web';
import { useOrders117, type PendingPayment117 as PendingNotice117 } from './useOrders117';
import { PlatformOrder117 } from './PlatformOrder117.web';
import { trackStyle117 } from './trackStyle117';

const REVIEW_INBOX_PERMISSION117 = 'No tienes permiso de pedidos para abrir «Pagos por revisar». Pide acceso a una administradora.';
type PlatformDetailFocus117 = { orderId: string; token: number };

function OrdersPermission117({ back }: { back: () => void }) {
  return (
    <div className="answer117 book117 orders117" data-testid="orders-shell">
      <style>{answerStyle117 + bookingStyle117 + agendaStyle117}</style>
      <div className="wrap">
        <div className="panel stack" data-testid="review-permission">
          <div className="row">
            <button type="button" className="link back" data-testid="review-back" onClick={back}>
              Volver
            </button>
            <h1>Pagos por revisar</h1>
          </div>
          <p className="msg warn" role="alert">{REVIEW_INBOX_PERMISSION117}</p>
        </div>
      </div>
    </div>
  );
}

export function Orders117(props: OrdersProps117) {
  const inbox = props.reviewInbox === true;
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  // La restricción de lectura nueva es solo para la bandeja global desde Más (#605, v1.17).
  // La agenda y el detalle regulares conservan la lectura sin permiso de pedidos; las mutaciones las bloquea la política existente.
  if (inbox && !canOrders) {
    return (
      <OrdersPermission117
        back={() => { if (props.onReviewBack) props.onReviewBack(); else props.home(); }}
      />
    );
  }
  return <OrdersBody117 {...props} />;
}

function OrdersBody117(props: OrdersProps117) {
  const h = useOrders117(props);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const [review, setReview] = useState(false);
  const [platformOpen, setPlatformOpen] = useState(false);
  const [platformDetailFocus, setPlatformDetailFocus] = useState<PlatformDetailFocus117 | null>(null);
  const platformDetailFocusToken = useRef(0);
  const [reviewFocus, setReviewFocus] = useState<ReviewFocusReturn117 | null>(null);
  const inboxReturnRef = useRef<{ orderId: string; paymentId?: string } | null>(null);
  const reviewFocusToken = useRef(0);
  const hadDetailRef = useRef(false);
  const [pendingConfirm, setPendingConfirm] = useState<{ intent: PendingNotice117; item: AgendaItem117; payment: Payment } | null>(null);
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  const platformOrdersEnabled = process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED === 'true';
  const openPlatformOrder = (id: string): void => {
    setPlatformOpen(false);
    if (h.selected?.order.id !== id) h.open(id);
    platformDetailFocusToken.current += 1;
    setPlatformDetailFocus({ orderId: id, token: platformDetailFocusToken.current });
  };
  const deferredScope = deferredPaymentScope117(props.port.deps.author, (props.ctx as { data?: { workshop?: string } } | undefined)?.data?.workshop);
  const inbox = props.reviewInbox === true;
  const openPending = (intent: PendingNotice117): void => {
    if (h.busy) return;
    const item = h.selected?.order.id === intent.orderId
      ? h.selected
      : h.rows.find((entry) => entry.order.id === intent.orderId) ?? intent.item ?? null;
    const payment = item?.payments.find((entry) => entry.id === intent.paymentId) ?? null;
    if (!item || !payment) return;
    setPendingConfirm({ intent, item, payment });
  };
  const initialLoading = h.busy && h.rows.length === 0 && h.error === '';
  const loadFailed = h.error !== '' && h.rows.length === 0;
  const hideAgenda = h.selected !== null || initialLoading || loadFailed;
  // Bandeja global desde Más (#605): sin pedido seleccionado también se muestra. Desde el detalle, Volver sigue yendo al pedido.
  // El vacío solo aparece tras una lectura correcta; un error de carga conserva su aviso y Reintentar.
  const showReview = canOrders && !initialLoading && !loadFailed && (inbox ? (h.selected === null || review) : review && h.selected !== null);
  const selectedOrderId = h.selected?.order.id ?? null;
  const leaveReview = (): void => {
    if (inbox && h.selected === null && props.onReviewBack) props.onReviewBack();
    else setReview(false);
  };
  useEffect(() => {
    if (h.selected === null) setReview(false);
  }, [h.selected]);
  useEffect(() => {
    const detailOpen = h.selected !== null;
    const hadDetail = hadDetailRef.current;
    hadDetailRef.current = detailOpen;
    if (!inbox || !showReview || detailOpen || !hadDetail) return;
    // Volver del detalle a la bandeja global (#605): se enfoca la fila recién montada por sus IDs, nunca el nodo viejo.
    reviewFocusToken.current += 1;
    const target = inboxReturnRef.current;
    setReviewFocus({
      ...(target ? { orderId: target.orderId, ...(target.paymentId ? { paymentId: target.paymentId } : {}) } : {}),
      token: reviewFocusToken.current,
    });
  }, [inbox, showReview, h.selected]);
  useEffect(() => {
    if (platformDetailFocus === null || platformOpen) return;
    if (selectedOrderId !== null && selectedOrderId !== platformDetailFocus.orderId) {
      setPlatformDetailFocus((current) => (current !== null && current.token === platformDetailFocus.token ? null : current));
      return;
    }
    if (selectedOrderId !== platformDetailFocus.orderId) return;
    const request = platformDetailFocus;
    let cancelled = false;
    let attempts = 0;
    let frame: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const finish = (): void => {
      setPlatformDetailFocus((current) => (current !== null && current.token === request.token ? null : current));
    };
    function schedule(): void {
      if (typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(tick);
      else timer = setTimeout(tick, 0);
    }
    function tick(): void {
      if (cancelled) return;
      // Tras cerrar el dialog de plataforma, el detalle canónico ya está montado; el rAF corre al final del cierre.
      const summary = shellRef.current?.querySelector<HTMLElement>('#order-summary') ?? null;
      if (summary !== null) {
        try {
          summary.focus();
        } catch {
          /* jsdom u otros entornos sin focus */
        }
      }
      if (summary !== null && typeof document !== 'undefined' && document.activeElement === summary) {
        cancelled = true;
        finish();
        return;
      }
      attempts += 1;
      if (attempts < 60) schedule();
      else finish();
    }
    schedule();
    return () => {
      cancelled = true;
      if (frame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      if (timer !== null) clearTimeout(timer);
    };
  }, [platformDetailFocus, platformOpen, selectedOrderId]);

  return (
    <div ref={shellRef} className="answer117 book117 orders117" data-testid="orders-shell">
      <style>{answerStyle117 + bookingStyle117 + agendaStyle117 + trackStyle117}</style>
      <div className="wrap">
        {h.error !== '' ? (
          <div className="panel">
            <div className="msg warn" role="alert">{h.error}</div>
            <div className="actions">
              <button type="button" className="btn light" onClick={h.refresh} disabled={h.busy}>
                Reintentar
              </button>
              {inbox ? (
                <button type="button" className="btn light" data-testid="review-back" onClick={leaveReview}>
                  Volver
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {initialLoading ? (
          <div className="panel" role="status" aria-live="polite">
            <p>Cargando pedidos…</p>
          </div>
        ) : null}

        {h.pending.length > 0 ? (
          <div className="stack" data-testid="orders-pending-list">
            {h.pending.map((notice) => (
              <PendingPayment117
                key={`${notice.orderId}:${notice.paymentId}:${notice.kind}`}
                notice={notice}
                now={new Date(props.port.deps.now())}
                disabled={h.busy}
                onApply={openPending}
                onDiscard={h.discardPending}
              />
            ))}
          </div>
        ) : null}

        {h.notice !== '' ? (
          <div className="panel" role="status" aria-live="polite">
            <p>{h.notice}</p>
            {h.conflictId !== '' ? (
              <div className="row">
                <button type="button" className="btn light" data-testid="order-conflict-dismiss" disabled={h.busy} onClick={() => { void h.dismissNotice(); }}>
                  Entendido
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {pendingConfirm ? (
          <PaymentIssue117
            key={`${pendingConfirm.intent.orderId}:${pendingConfirm.intent.paymentId}:${pendingConfirm.intent.kind}`}
            order={pendingConfirm.item.order}
            payment={pendingConfirm.payment}
            payments={pendingConfirm.item.payments}
            buyer={pendingConfirm.intent.buyer}
            folio={pendingConfirm.intent.folio}
            scope={deferredScope}
            now={new Date(props.port.deps.now())}
            seed={pendingConfirm.intent.kind === 'void'
              ? { kind: 'void', reason: pendingConfirm.intent.reason }
              : { kind: 'correct', date: pendingConfirm.intent.date ?? '' }}
            close={() => setPendingConfirm(null)}
            lastError={() => h.lastError()}
            onVoid={(payment, _next, leaving) => h.applyPending(
              { ...pendingConfirm.intent, paymentId: payment.id },
              leaving === true,
            )}
            onCorrect={(payment, date, _next, leaving) => h.applyPending(
              { ...pendingConfirm.intent, paymentId: payment.id, date },
              leaving === true,
            )}
            onUndo={() => {
              h.discardPending(pendingConfirm.intent);
              setPendingConfirm(null);
            }}
          />
        ) : null}

        {platformOrdersEnabled && !hideAgenda && h.selected === null && !showReview && canOrders ? (
          <div className="row platformAgendaEntry117">
            <button
              type="button"
              className="btn light"
              data-testid="platform-order-open"
              onClick={() => {
                setPlatformDetailFocus(null);
                setPlatformOpen(true);
              }}
              disabled={h.busy}
            >
              Pedido de plataforma
            </button>
          </div>
        ) : null}

        {showReview ? (
          <PaymentReview117
            items={h.rows}
            workshop={props.ctx.data.workshop}
            scope={deferredScope}
            now={new Date(props.port.deps.now())}
            recorder={props.recorder}
            author={props.recorder}
            authorId={props.port.deps.author}
            lastError={() => h.lastError()}
            focusReturn={reviewFocus}
            onBack={leaveReview}
            onOpenOrder={(id, paymentId) => {
              if (inbox) inboxReturnRef.current = { orderId: id, ...(paymentId ? { paymentId } : {}) };
              setReviewFocus(null);
              if (h.selected?.order.id !== id) h.open(id);
              setReview(false);
            }}
            onMark={(payment, reason) => h.runOn(payment.orderId, { kind: 'flag', paymentId: payment.id, reason })}
            onIssue={(payment, reason) => h.runOn(payment.orderId, { kind: 'flag', paymentId: payment.id, reason })}
            onVoid={(payment, _next, leaving) => h.writeDeferred(payment.orderId, { kind: 'reverse', paymentId: payment.id }, leaving === true)}
            onCorrect={(payment, date, _next, leaving) => h.writeDeferred(payment.orderId, { kind: 'correctDate', paymentId: payment.id, date }, leaving === true)}
            onConfirm={(payment) => h.runOn(payment.orderId, { kind: 'confirm', paymentId: payment.id })}
            onOk={(payment) => h.runOn(payment.orderId, { kind: 'confirm', paymentId: payment.id })}
          />
        ) : (
          <>
            {h.selected !== null ? (
              <OrderDetail117 key={h.selected.order.id} props={props} h={h} item={h.selected} onReview={() => setReview(true)} backLabel={inbox ? 'Pagos por revisar' : undefined} />
            ) : null}

            <div hidden={hideAgenda} style={hideAgenda ? { display: 'none' } : undefined} aria-hidden={hideAgenda || undefined}>
              <Agenda117 props={props} h={h} />
            </div>
          </>
        )}
      </div>
      {platformOrdersEnabled && platformOpen && canOrders ? (
        <PlatformOrder117
          port={props.port}
          ctx={props.ctx}
          photos={props.photos}
          current={props.current}
          {...(props.canWrite !== undefined ? { canWrite: props.canWrite } : {})}
          {...(props.snapshot !== undefined ? { snapshot: props.snapshot } : {})}
          close={() => setPlatformOpen(false)}
          onOpenOrder={openPlatformOrder}
          onSaved={(saved) => {
            if (saved.pending || saved.order.pending) return;
            openPlatformOrder(saved.id);
            try {
              void Promise.resolve(h.refresh()).catch(() => undefined);
            } catch {
              /* la agenda reintenta al abrirse */
            }
          }}
        />
      ) : null}
    </div>
  );
}
