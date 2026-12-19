import { useEffect, useState } from 'react';
import { Agenda117 } from './Agenda117.web';
import { OrderDetail117 } from './OrderDetail117.web';
import { PaymentReview117 } from './PaymentReview117.web';
import { PendingPayment117 } from './PendingPayment117.web';
import { agendaStyle117 } from './agendaStyle117';
import { answerStyle117 } from './answerStyle117';
import { bookingStyle117 } from './bookingStyle117';
import type { OrdersProps117 } from '../order/orderTypes117';
import { deferredPaymentScope117 } from '../order/deferredPayment117';
import { useOrders117 } from './useOrders117';

export function Orders117(props: OrdersProps117) {
  const h = useOrders117(props);
  const [review, setReview] = useState(false);
  const deferredScope = deferredPaymentScope117(props.port.deps.author, (props.ctx as { data?: { workshop?: string } } | undefined)?.data?.workshop);
  const initialLoading = h.busy && h.rows.length === 0 && h.error === '';
  const hideAgenda = h.selected !== null || initialLoading || (h.error !== '' && h.rows.length === 0);
  const showReview = review && h.selected !== null && (props.canWrite ? props.canWrite('pedidos') : true);
  useEffect(() => {
    if (h.selected === null) setReview(false);
  }, [h.selected]);

  return (
    <div className="answer117 book117 orders117" data-testid="orders-shell">
      <style>{answerStyle117 + bookingStyle117 + agendaStyle117}</style>
      <div className="wrap">
        {h.error !== '' ? (
          <div className="panel">
            <div className="msg warn" role="alert">{h.error}</div>
            <div className="actions">
              <button type="button" className="btn light" onClick={h.refresh} disabled={h.busy}>
                Reintentar
              </button>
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
                disabled={h.busy}
                onApply={h.applyPending}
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
            onBack={() => setReview(false)}
            onOpenOrder={(id) => {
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
              <OrderDetail117 key={h.selected.order.id} props={props} h={h} item={h.selected} onReview={() => setReview(true)} />
            ) : null}

            <div hidden={hideAgenda} style={hideAgenda ? { display: 'none' } : undefined} aria-hidden={hideAgenda || undefined}>
              <Agenda117 props={props} h={h} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
