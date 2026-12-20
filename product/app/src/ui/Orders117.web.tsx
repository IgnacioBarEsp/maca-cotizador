import { useEffect, useState } from 'react';
import { Agenda117 } from './Agenda117.web';
import { OrderDetail117 } from './OrderDetail117.web';
import { PaymentReview117 } from './PaymentReview117.web';
import { PendingPayment117 } from './PendingPayment117.web';
import { agendaStyle117 } from './agendaStyle117';
import { answerStyle117 } from './answerStyle117';
import { bookingStyle117 } from './bookingStyle117';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { Payment } from '../order/payments';
import { deferredPaymentScope117 } from '../order/deferredPayment117';
import { PaymentIssue117 } from './PaymentIssue117.web';
import { useOrders117, type PendingPayment117 as PendingNotice117 } from './useOrders117';
import { applyOrder117 } from '../order/actions117';
import { EditDelivery117 } from './EditDelivery117.web';
import {
  EDIT_DELIVERY_CONFLICT_NOTICE_117,
  EDIT_DELIVERY_OFFLINE_NOTICE_117,
  EDIT_DELIVERY_PENDING_NOTICE_117,
  EDIT_DELIVERY_REJECTED_NOTICE_117,
  EDIT_DELIVERY_SAVED_NOTICE_117,
  EDIT_DELIVERY_SAVE_ERROR_117,
  clearEditDeliveryDraft117,
  clearEditDeliveryPending117,
  editDeliveryAction117,
  isEditDeliveryConflict117,
  readEditDeliveryAck117,
  readEditDeliveryPending117,
  type EditDeliveryDraftScope117,
  type EditDeliveryPort117,
  type EditDeliveryRequest117,
  type EditDeliverySaveResult117,
} from './editDelivery117';

export type Orders117Props = OrdersProps117 & { editDelivery?: EditDeliveryPort117 };

export function Orders117(props: Orders117Props) {
  const h = useOrders117(props);
  const [review, setReview] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<{ intent: PendingNotice117; item: AgendaItem117; payment: Payment } | null>(null);
  const [editSession, setEditSession] = useState<{
    item: AgendaItem117;
    workshop: string;
    session: string;
  } | null>(null);
  const [editNotice, setEditNotice] = useState('');
  const [editFocus, setEditFocus] = useState(false);
  const [backgroundEdit, setBackgroundEdit] = useState<{ scope: EditDeliveryDraftScope117; orderId: string; opId: string } | null>(null);
  const [online, setOnline] = useState<boolean>(() => (
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  ));
  const data = props.ctx as { data?: { workshop?: string; sessionKey?: string } } | undefined;
  const workshop = data?.data?.workshop ?? '';
  const session = data?.data?.sessionKey ?? '';
  const scopeKey = `${workshop}\u0002${session}`;
  const deferredScope = deferredPaymentScope117(props.port.deps.author, data?.data?.workshop);
  // Never mask the hook's fresh selected row: no optimistic overlay may hide canonical revisions or a new balance.
  const selected = h.selected;
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;

  useEffect(() => {
    setEditSession((current) => (current && (current.workshop !== workshop || current.session !== session) ? null : current));
    setBackgroundEdit(null);
    setEditNotice('');
    setEditFocus(false);
    // Only a change of workshop/session closes the editor; the form itself is keyed by workshop, session and order.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey]);

  useEffect(() => {
    const updateOnline = (): void => {
      setOnline(typeof navigator === 'undefined' ? true : navigator.onLine !== false);
    };
    updateOnline();
    if (typeof window === 'undefined') return;
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  // If the editor was closed while its op was still queued, the shell keeps following the same opId to ACK/refusal.
  useEffect(() => {
    if (backgroundEdit === null) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const pending = backgroundEdit;
    const check = async (): Promise<void> => {
      if (cancelled || !props.current()) return;
      const state = await readEditDeliveryAck117(props, pending.orderId, pending.opId);
      if (cancelled || state.status === 'stale') return;
      if (state.status === 'pending') {
        timer = setTimeout(() => { void check(); }, 500);
        return;
      }
      clearEditDeliveryPending117(pending.scope);
      setBackgroundEdit(null);
      setEditFocus(true);
      if (state.status === 'acknowledged') {
        clearEditDeliveryDraft117(pending.scope);
        setEditNotice(EDIT_DELIVERY_SAVED_NOTICE_117);
      } else if (state.status === 'conflict') {
        setEditNotice(EDIT_DELIVERY_CONFLICT_NOTICE_117);
      } else {
        setEditNotice(EDIT_DELIVERY_REJECTED_NOTICE_117);
      }
      h.refresh();
    };
    void check();
    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backgroundEdit, online, props.snapshot]);

  const startEditDelivery = (item: AgendaItem117): void => {
    if (!canOrders) return;
    if (item.order.state === 'cancelado' || item.order.state === 'entregado' || item.blocked) return;
    if (backgroundEdit?.orderId === item.order.id) setBackgroundEdit(null);
    setReview(false);
    setEditNotice('');
    setEditSession({ item, workshop, session });
  };
  const leaveEditDelivery = (): void => {
    const current = editSession;
    if (current !== null) {
      const scope: EditDeliveryDraftScope117 = {
        workshop: current.workshop,
        session: current.session,
        orderId: current.item.order.id,
      };
      const opId = readEditDeliveryPending117(scope);
      if (opId !== null) {
        setBackgroundEdit({ scope, orderId: current.item.order.id, opId });
      }
    }
    setEditSession(null);
    setEditFocus(true);
    setEditNotice('');
  };
  const finishEditDelivery = (message: string, refresh: boolean): void => {
    setBackgroundEdit(null);
    setEditSession(null);
    setEditFocus(true);
    setEditNotice(message);
    if (refresh) h.refresh();
  };
  const saveEditDelivery = async (request: EditDeliveryRequest117): Promise<EditDeliverySaveResult117> => {
    const shown = h.selected?.order.id === request.orderId
      ? h.selected
      : h.rows.find((entry) => entry.order.id === request.orderId) ?? null;
    if (shown === null) {
      return { status: 'error', message: 'Este pedido ya no está disponible.' };
    }
    try {
      const result = await applyOrder117(props, shown, editDeliveryAction117(request));
      if (
        typeof result === 'object' && result !== null
        && (result as { status?: unknown }).status === 'pending'
        && typeof (result as { opId?: unknown }).opId === 'string'
      ) {
        return { status: 'pending', opId: (result as { opId: string }).opId };
      }
      return { status: 'saved', item: result as AgendaItem117 };
    } catch (cause) {
      const message = cause instanceof Error && cause.message
        ? cause.message
        : typeof cause === 'string' && cause.trim() !== ''
          ? cause
          : EDIT_DELIVERY_SAVE_ERROR_117;
      return isEditDeliveryConflict117(cause)
        ? { status: 'conflict', message }
        : { status: 'error', message };
    }
  };
  const openPending = (intent: PendingNotice117): void => {
    if (h.busy) return;
    const item = h.selected?.order.id === intent.orderId
      ? h.selected
      : h.rows.find((entry) => entry.order.id === intent.orderId) ?? intent.item ?? null;
    const payment = item?.payments.find((entry) => entry.id === intent.paymentId) ?? null;
    if (!item || !payment) return;
    setPendingConfirm({ intent, item, payment });
  };
  const initialLoading = editSession === null && h.busy && h.rows.length === 0 && h.error === '';
  const hideAgenda = editSession !== null || selected !== null || initialLoading || (h.error !== '' && h.rows.length === 0);
  const showReview = review && selected !== null && canOrders;
  useEffect(() => {
    if (selected === null) setReview(false);
  }, [selected]);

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

        {editSession === null && backgroundEdit !== null ? (
          <div className="panel stack" role="status" aria-live="polite" data-testid="order-edit-pending">
            <p>{online ? EDIT_DELIVERY_PENDING_NOTICE_117 : EDIT_DELIVERY_OFFLINE_NOTICE_117}</p>
            <progress aria-label="Guardando entrega" aria-valuetext={online ? EDIT_DELIVERY_PENDING_NOTICE_117 : EDIT_DELIVERY_OFFLINE_NOTICE_117} />
          </div>
        ) : null}

        {editSession === null && editNotice !== '' && h.notice === '' ? (
          <div className="panel" role="status" aria-live="polite" data-testid="order-edit-notice">
            <p>{editNotice}</p>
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

        {editSession !== null ? (
          <EditDelivery117
            key={`${editSession.workshop}\u0002${editSession.session}\u0002${editSession.item.order.id}`}
            props={props}
            item={editSession.item}
            embedded
            save={props.editDelivery ?? saveEditDelivery}
            onBack={leaveEditDelivery}
            onSaved={() => finishEditDelivery(EDIT_DELIVERY_SAVED_NOTICE_117, true)}
            onConflict={(_current, message) => {
              const text = message && message !== 'El pedido cambió. Vuelve a intentarlo.'
                ? message
                : EDIT_DELIVERY_CONFLICT_NOTICE_117;
              finishEditDelivery(text, true);
            }}
          />
        ) : showReview ? (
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
            {selected !== null ? (
              <OrderDetail117
                key={selected.order.id}
                props={props}
                h={h}
                item={selected}
                onReview={() => setReview(true)}
                onEditDelivery={() => startEditDelivery(selected)}
                focusEditTrigger={editFocus}
                onEditTriggerFocused={() => setEditFocus(false)}
              />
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
