import { useEffect, useRef, useState } from 'react';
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
import { reviewV118Style } from './paymentV118Style';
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
  onOpenOrder?: (id: string, paymentId?: string) => void;
  onOpen?: (order: unknown, payment: Payment) => void;
  onReview?: () => void;
  onMark?: (payment: Payment, reason: PaymentReviewReason117, next: Payment) => unknown | Promise<unknown>;
  onIssue?: (payment: Payment, reason: PaymentReviewReason117, next: Payment) => unknown | Promise<unknown>;
  onVoid?: (payment: Payment, next: Payment, leaving?: boolean) => unknown | Promise<unknown>;
  onCorrect?: (payment: Payment, date: string, next: Payment, leaving?: boolean) => unknown | Promise<unknown>;
  onConfirm?: (payment: Payment, next: Payment) => unknown | Promise<unknown>;
  onOk?: (payment: Payment, next: Payment) => unknown | Promise<unknown>;
  /** Al volver del detalle a la bandeja (#605): nueva señal para enfocar la fila abierta o el encabezado. */
  focusReturn?: ReviewFocusReturn117 | null;
}

export type ReviewFocusReturn117 = {
  orderId?: string;
  paymentId?: string;
  token: number;
};

const cssAttributeValue117 = (value: string): string => `"${value
  .replace(/\\/g, '\\\\')
  .replace(/"/g, '\\"')
  .replace(/\n/g, '\\a ')
  .replace(/\r/g, '\\d ')}"`;

export function reviewRowSelectors117(orderId?: string, paymentId?: string): string[] {
  const base = '[data-testid="review-row"]';
  if (orderId && paymentId) {
    return [`${base}[data-review-order=${cssAttributeValue117(orderId)}][data-review-payment=${cssAttributeValue117(paymentId)}]`];
  }
  if (orderId) return [`${base}[data-review-order=${cssAttributeValue117(orderId)}]`];
  if (paymentId) return [`${base}[data-review-payment=${cssAttributeValue117(paymentId)}]`];
  return [];
}

const canFocus117 = (node: Element | null | undefined): node is HTMLElement => {
  if (!node) return false;
  const candidate = node as Partial<HTMLElement>;
  return typeof candidate.focus === 'function' && candidate.isConnected !== false;
};

export function focusReviewRow117(orderId?: string, paymentId?: string): boolean {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return false;
  for (const selector of reviewRowSelectors117(orderId, paymentId)) {
    let node: Element | null = null;
    try { node = document.querySelector(selector); } catch { node = null; }
    if (canFocus117(node)) {
      try { node.focus(); return true; } catch { return false; }
    }
  }
  return false;
}

export function focusReviewHeading117(): boolean {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return false;
  for (const selector of ['[data-testid="review-title"]', '[data-testid="review-page"] h1']) {
    let node: Element | null = null;
    try { node = document.querySelector(selector); } catch { node = null; }
    if (canFocus117(node)) {
      try { node.focus(); return true; } catch { return false; }
    }
  }
  return false;
}

export function restoreReviewFocus117(orderId?: string, paymentId?: string): boolean {
  return focusReviewRow117(orderId, paymentId) || focusReviewHeading117();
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

function ReceiptArt() {
  return (
    <svg className="k23-rec-art" viewBox="0 0 150 120" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M44 14h62v88l-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-8 5z" fill="#fffdf6" stroke="#8a7a62" strokeWidth="1.4" />
      <path d="M54 28h42M54 38h30M54 48h36M54 58h24" stroke="#b9ab94" strokeWidth="2" />
      <g transform="rotate(-14 90 70)">
        <circle cx="90" cy="70" r="19" stroke="#2f7445" strokeWidth="2.2" />
        <circle cx="90" cy="70" r="15" stroke="#2f7445" strokeWidth="1" strokeDasharray="2.4 2" />
        <path d="M82 70l5.5 5.5L99 64" stroke="#2f7445" strokeWidth="2.6" />
      </g>
      <path d="M20 96c8-6 16-6 24 0M108 98c7-5 14-5 22 0" stroke="#c9bba3" strokeWidth="1.2" />
      <path d="M118 22c3-4 9-4 10 1 1 4-3 7-7 9-3-3-6-6-3-10z" fill="#f2b8bd" stroke="#8a4a55" strokeWidth="1" />
      <path d="M122 32c0 6 1 11 4 15" stroke="#5c7f55" strokeWidth="1.2" />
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
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const lastFocusToken = useRef<number | null>(null);

  useEffect(() => {
    const target = props.focusReturn;
    if (!target || lastFocusToken.current === target.token) return;
    lastFocusToken.current = target.token;
    const applyFocus = (): boolean => {
      if (restoreReviewFocus117(target.orderId, target.paymentId)) return true;
      const row = target.orderId && target.paymentId
        ? rowRefs.current.get(`${target.orderId}\u0002${target.paymentId}`)
        : null;
      if (canFocus117(row)) {
        try { row.focus(); return true; } catch { /* sigue el encabezado */ }
      }
      const heading = headingRef.current;
      if (canFocus117(heading)) {
        try { heading.focus(); return true; } catch { return false; }
      }
      return false;
    };
    if (applyFocus()) return;
    const timer = setTimeout(() => { applyFocus(); }, 0);
    return () => clearTimeout(timer);
  }, [props.focusReturn]);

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
    <div className="buy117 review550 review118" data-workshop-screen="PaymentReview117" data-testid="review-page">
      <style>{purchaseStyle117 + reviewStyle550 + reviewV118Style}</style>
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
          <h1 ref={headingRef} tabIndex={-1} data-testid="review-title">Pagos por revisar</h1>
          <span className="reviewCount" data-testid="review-count">{countLabel}</span>
        </div>

        {count === 0 ? (
          <section className="k23-caja reviewEmpty" data-testid="review-empty" aria-label="Sin pagos por revisar">
            <span className="k23-clip" aria-hidden="true" />
            <div className="k23-todo" role="status">
              <ReceiptArt />
              <p className="k23-todo-t">Todo cuadra</p>
              <p className="k23-todo-s">No hay pagos por revisar. Si uno sale rechazado, duplicado o con la fecha equivocada, aparece aquí para que lo compruebes en el banco o en caja.</p>
              <button type="button" className="btn light" data-testid="review-agenda" onClick={() => {
                if (props.onBack) props.onBack();
                else props.onAgenda?.();
              }}>
                Volver
              </button>
            </div>
          </section>
        ) : (
          <section className="k23-caja reviewList stack" data-testid="review-list" aria-label="Pagos por revisar">
            <span className="k23-clip" aria-hidden="true" />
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
                    data-review-order={order.id}
                    data-review-payment={payment.id}
                    ref={(node) => {
                      const key = `${order.id}\u0002${payment.id}`;
                      if (node) rowRefs.current.set(key, node);
                      else rowRefs.current.delete(key);
                    }}
                    onClick={() => {
                      setSelected({ order, payment });
                      props.onOpen?.(order, payment);
                    }}
                  >
                    <span className="reviewWallet"><WalletIcon /></span>
                    <span className="reviewRowText">
                      <strong>{reasonText117(paymentCheck117(order, payment.id, paymentsFor(order.id))?.issue)} · {formatMoney(payment.amountCents)}</strong>
                      <small>{buyer} · <span className="reviewFolio">{order.folio}</span> · {paymentDateText117(payment, now)}</small>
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
          onOpenOrder={props.onOpenOrder ? (id) => props.onOpenOrder?.(id, selected.payment.id) : undefined}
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
