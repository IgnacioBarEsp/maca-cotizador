import { useState } from 'react';
import type { Payment } from '../order/payments';
import {
  paymentCheck117,
  paymentDateText117,
  reasonText117,
  reviewList117,
  type PaymentReviewItem117,
  type PaymentReviewReason117,
} from '../order/paymentReview117';
import { formatMoney } from '../catalog/format';
import { purchaseStyle117 } from './purchaseStyle117';
import { PaymentIssue117, reviewStyle550 } from './PaymentIssue117.web';
import { deferredPaymentScope117 } from '../order/deferredPayment117';

type OrderLike = { id?: string; folio?: string; buyer?: string; clientName?: string; fields?: Record<string, unknown> };
type ItemLike = {
  order?: OrderLike;
  meta?: { buyer?: string; receivedBy?: string; workshop?: string; [key: string]: unknown };
  payments?: readonly Payment[];
  workshop?: string;
};

export interface PaymentReview117Props {
  orders?: readonly unknown[];
  items?: readonly unknown[];
  rows?: readonly unknown[];
  agenda?: readonly unknown[];
  payments?: readonly Payment[];
  workshop?: string;
  scope?: string;
  now?: Date | string;
  recorder?: string;
  receiver?: string;
  author?: string;
  authorName?: string;
  authorId?: string;
  lastError?: () => string;
  onAgenda?: () => void;
  onBack?: () => void;
  onOpenOrder?: (id: string) => void;
  onOpen?: (order: unknown, payment: Payment) => void;
  onReview?: () => void;
  onMark?: (payment: Payment, reason: PaymentReviewReason117, next: Payment) => unknown | Promise<unknown>;
  onIssue?: (payment: Payment, reason: PaymentReviewReason117, next: Payment) => unknown | Promise<unknown>;
  onVoid?: (payment: Payment, next: Payment, leaving?: boolean) => unknown | Promise<unknown>;
  onCorrect?: (payment: Payment, date: string, next: Payment, leaving?: boolean) => unknown | Promise<unknown>;
  onConfirm?: (payment: Payment, next: Payment) => unknown | Promise<unknown>;
  onOk?: (payment: Payment, next: Payment) => unknown | Promise<unknown>;
}

function WalletIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v1h-4a2.5 2.5 0 0 0 0 5h4v2a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 14.5v-7Z" />
      <path d="M16 10.5h4v2h-4a1 1 0 1 1 0-2Z" />
    </svg>
  );
}

function BackArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12H4m7-7-7 7 7 7" />
    </svg>
  );
}

export function PaymentReview117(props: PaymentReview117Props) {
  const rawOrders = props.items ?? props.orders ?? props.rows ?? props.agenda ?? [];
  const now = props.now instanceof Date
    ? props.now
    : typeof props.now === 'string' && Number.isFinite(Date.parse(props.now))
      ? new Date(props.now)
      : new Date();

  const items = reviewList117(rawOrders, props.payments, props.workshop);
  const [selected, setSelected] = useState<PaymentReviewItem117 | null>(null);

  const metaByOrder = new Map<string, ItemLike>();
  for (const raw of rawOrders) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as ItemLike & { order?: OrderLike };
    const id = item.order?.id ?? (raw as { id?: string }).id;
    if (typeof id === 'string') metaByOrder.set(id, item);
  }
  const buyerOf = (orderId: string, order: OrderLike): string => {
    const item = metaByOrder.get(orderId);
    const fields = order.fields;
    const fromOrder = [order.buyer, order.clientName, fields?.buyer, fields?.clientName]
      .find((value): value is string => typeof value === 'string' && value.trim() !== '');
    return item?.meta?.buyer ?? fromOrder ?? 'Cliente';
  };
  const paymentsFor = (orderId: string): readonly Payment[] => {
    const item = metaByOrder.get(orderId);
    if (item?.payments) return item.payments;
    if (props.payments) return props.payments.filter((payment) => payment.orderId === orderId);
    const pairs: Payment[] = [];
    for (const raw of rawOrders) {
      if (!raw || typeof raw !== 'object') continue;
      const entry = raw as { order?: { id?: string }; payment?: Payment };
      if (entry.order?.id === orderId && entry.payment) pairs.push(entry.payment);
    }
    return pairs;
  };

  const count = items.length;
  const countLabel = count === 1 ? '1 pendiente' : `${count} pendientes`;
  const selectedPayments = selected
    ? (() => {
        const list = paymentsFor(selected.order.id);
        return list.some((payment) => payment.id === selected.payment.id) ? list : [...list, selected.payment];
      })()
    : [];
  const authorFor = (payment: Payment): string => {
    if (props.authorId && payment.createdBy !== props.authorId) return 'Otra persona';
    const name = [props.authorName, props.author]
      .map((value) => (typeof value === 'string' ? value.trim() : ''))
      .find((value) => value.length > 0 && value !== payment.createdBy);
    return name ?? 'Otra persona';
  };
  const deferredScope = props.scope ?? (props.authorId ? deferredPaymentScope117(props.authorId, props.workshop) : undefined);

  return (
    <div className="buy117 review550" data-workshop-screen="PaymentReview117" data-testid="review-page">
      <style>{purchaseStyle117 + reviewStyle550}</style>
      <div className="wrap">
        <button
          type="button"
          className="link back"
          data-testid="review-back"
          onClick={() => {
            if (props.onBack) props.onBack();
            else props.onAgenda?.();
          }}
        >
          <BackArrow />
          Volver
        </button>

        <div className="reviewHead">
          <h1>Pagos por revisar</h1>
          <span className="tag gold reviewCount" data-testid="review-count">{countLabel}</span>
        </div>

        {count === 0 ? (
          <section className="reviewEmpty stack">
            <p>Todos los pagos están revisados.</p>
            <button type="button" className="link" data-testid="review-agenda" onClick={() => {
              if (props.onBack) props.onBack();
              else props.onAgenda?.();
            }}>
              Volver
            </button>
          </section>
        ) : (
          <section className="reviewList stack" aria-label="Pagos por revisar">
            <p>Comprueba el movimiento en el banco o en caja. Hasta que decidas, el importe sigue en lo recibido.</p>
            <div>
              {items.map(({ order, payment }) => {
                const buyer = buyerOf(order.id, order);
                return (
                  <button
                    key={`${order.id}:${payment.id}`}
                    type="button"
                    className="reviewRow"
                    data-testid="review-row"
                    onClick={() => {
                      setSelected({ order, payment });
                      props.onOpen?.(order, payment);
                    }}
                  >
                    <span className="reviewWallet"><WalletIcon /></span>
                    <span className="reviewRowText">
                      <strong>{reasonText117(paymentCheck117(order, payment.id, paymentsFor(order.id))?.issue)} · {formatMoney(payment.amountCents)}</strong>
                      <small>{buyer} · {order.folio} · {paymentDateText117(payment, now)}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {selected ? (
        <PaymentIssue117
          order={selected.order}
          payment={selected.payment}
          payments={selectedPayments}
          item={metaByOrder.get(selected.order.id) as ItemLike | undefined}
          buyer={buyerOf(selected.order.id, selected.order)}
          folio={selected.order.folio}
          receiver={props.receiver}
          author={authorFor(selected.payment)}
          scope={deferredScope}
          now={now}
          close={() => setSelected(null)}
          lastError={props.lastError}
          onOpenOrder={props.onOpenOrder}
          onReview={props.onReview}
          onMark={props.onMark}
          onIssue={props.onIssue}
          onVoid={props.onVoid}
          onCorrect={props.onCorrect}
          onConfirm={props.onConfirm}
          onOk={props.onOk}
        />
      ) : null}
    </div>
  );
}
