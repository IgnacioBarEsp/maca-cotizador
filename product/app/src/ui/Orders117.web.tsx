import { useEffect, useRef, useState } from 'react';
import { Agenda117 } from './Agenda117.web';
import { OrderDetail117 } from './OrderDetail117.web';
import { PaymentReview117, type ReviewFocusReturn117 } from './PaymentReview117.web';
import { PendingPayment117 } from './PendingPayment117.web';
import { agendaStyle117 } from './agendaStyle117';
import { answerStyle117 } from './answerStyle117';
import { bookingStyle117 } from './bookingStyle117';
import { ordersStyle118 } from './ordersStyle118';
import { wallStyle118 } from './wallStyle118';
import { trackStyle117 } from './trackStyle117';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { Payment } from '../order/payments';
import { deferredPaymentScope117 } from '../order/deferredPayment117';
import { PaymentIssue117 } from './PaymentIssue117.web';
import { useOrders117, type PendingPayment117 as PendingNotice117 } from './useOrders117';
import { PlatformOrder117 } from './PlatformOrder117.web';
import { applyOrder117 } from '../order/actions117';
import { alcancePedido118, type OrderDetailIntent118, type OrderDetailIntentKind118 } from '../order/orderIntent118';
import { useAppLocked117 } from './appLock117';
import { EditDelivery117 } from './EditDelivery117.web';
import {
  EDIT_DELIVERY_CONFLICT_NOTICE_117,
  EDIT_DELIVERY_OFFLINE_NOTICE_117,
  EDIT_DELIVERY_PENDING_NOTICE_117,
  EDIT_DELIVERY_RECOVERED_NOTICE_117,
  EDIT_DELIVERY_RECOVERED_STILL_BLOCKED_NOTICE_117,
  EDIT_DELIVERY_RECOVERY_ACTION_117,
  EDIT_DELIVERY_RECOVERY_BUSY_117,
  EDIT_DELIVERY_RECOVERY_CANCEL_117,
  EDIT_DELIVERY_RECOVERY_CONFIRM_ACTION_117,
  EDIT_DELIVERY_RECOVERY_CONFIRM_NOTICE_117,
  EDIT_DELIVERY_REJECTED_BLOCKED_NOTICE_117,
  EDIT_DELIVERY_REJECTED_CHECKING_NOTICE_117,
  EDIT_DELIVERY_REJECTED_NOTICE_117,
  EDIT_DELIVERY_REJECTED_PERMISSION_NOTICE_117,
  EDIT_DELIVERY_REJECTED_SCOPE_NOTICE_117,
  EDIT_DELIVERY_RESOLVE_SAVED_117,
  EDIT_DELIVERY_SAVED_NOTICE_117,
  EDIT_DELIVERY_SAVE_ERROR_117,
  clearEditDeliveryDraft117,
  clearEditDeliveryPending117,
  discardEditDeliveryFailure117,
  editDeliveryAction117,
  isEditDeliveryConflict117,
  readEditDeliveryAck117,
  readEditDeliveryPending117,
  readEditDeliveryRecovery117,
  sameEditDeliveryScope117,
  type EditDeliveryDraftScope117,
  type EditDeliveryPort117,
  type EditDeliveryRecoveryReason117,
  type EditDeliveryRequest117,
  type EditDeliverySaveResult117,
} from './editDelivery117';

export type Orders117Props = OrdersProps117 & {
  editDelivery?: EditDeliveryPort117;
  /** Optional real navigation to Guardado; without it the notice keeps an accessible link to that screen. */
  onOpenSaved?: () => void;
};

type PlatformDetailFocus117 = { orderId: string; token: number };

type RejectedEdit117 = {
  scope: EditDeliveryDraftScope117;
  orderId: string;
  opId: string | null;
  phase: 'checking' | 'recoverable' | 'blocked' | 'recovering' | 'recovered';
  reason?: EditDeliveryRecoveryReason117;
  stillBlocked?: boolean;
};

const REVIEW_INBOX_PERMISSION117 = 'No tienes permiso de pedidos para abrir «Pagos por revisar». Pide acceso a una administradora.';
const orderExtensions117Enabled = (): boolean =>
  process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED === 'true';

function OrdersPermission117({ back }: { back: () => void }) {
  return (
    <div className="answer117 book117 orders117 orders118" data-testid="orders-shell">
      <style>{answerStyle117 + bookingStyle117 + agendaStyle117 + ordersStyle118 + wallStyle118}</style>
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

export function Orders117(props: Orders117Props) {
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

function OrdersBody117(props: Orders117Props) {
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
  const noticeOpenedRef = useRef(false);
  const [pendingConfirm, setPendingConfirm] = useState<{ intent: PendingNotice117; item: AgendaItem117; payment: Payment } | null>(null);
  const platformOrdersEnabled = process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED === 'true';
  const [editSession, setEditSession] = useState<{
    item: AgendaItem117;
    workshop: string;
    session: string;
  } | null>(null);
  const [editNotice, setEditNotice] = useState('');
  const [editFocus, setEditFocus] = useState(false);
  const [backgroundEdit, setBackgroundEdit] = useState<{ scope: EditDeliveryDraftScope117; orderId: string; opId: string } | null>(null);
  const [rejectedEdit, setRejectedEdit] = useState<RejectedEdit117 | null>(null);
  const [confirmRecoverEdit, setConfirmRecoverEdit] = useState(false);
  const [recoveringEdit, setRecoveringEdit] = useState(false);
  const recoveringRef = useRef(false);
  const editPendingRef = useRef<{ scope: EditDeliveryDraftScope117; orderId: string; opId: string } | null>(null);
  const [editNoticeFocus, setEditNoticeFocus] = useState(0);
  const editNoticeFocusRef = useRef(editNoticeFocus);
  editNoticeFocusRef.current = editNoticeFocus;
  const editNoticeRef = useRef<HTMLDivElement | null>(null);
  const recoverActionRef = useRef<HTMLButtonElement | null>(null);
  const recoverCancelRef = useRef<HTMLButtonElement | null>(null);
  const noticeFocusHandledRef = useRef(0);
  const recoverFocusRef = useRef<{
    target: 'confirm' | 'action';
    scope: string;
    orderId: string;
  } | null>(null);
  const [online, setOnline] = useState<boolean>(() => (
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  ));
  const data = props.ctx as { data?: { workshop?: string; sessionKey?: string } } | undefined;
  const workshop = data?.data?.workshop ?? '';
  const session = data?.data?.sessionKey ?? '';
  const scopeKey = `${workshop}\u0002${session}`;
  const intentScope = alcancePedido118(props);
  const appLocked = useAppLocked117();
  const [detailIntent, setDetailIntent] = useState<OrderDetailIntent118 | null>(null);
  const intentSeqRef = useRef(0);
  const [initialIntent, setInitialIntent] = useState<{ kind: OrderDetailIntentKind118; scope: string } | null>(() => (
    props.initialDetailIntent ? { kind: props.initialDetailIntent, scope: intentScope } : null
  ));
  const lastInitialIntentRef = useRef(props.initialDetailIntent);
  const clearDetailIntent = (): void => {
    intentSeqRef.current += 1;
    setDetailIntent(null);
  };
  const requestOrderDetail = (orderId: string, kind: OrderDetailIntentKind118): void => {
    if (appLocked || !props.current()) return;
    const token = ++intentSeqRef.current;
    setDetailIntent({ token, orderId, kind, scope: intentScope });
    if (h.selected?.order.id !== orderId) h.open(orderId);
  };
  const openAgendaOrder = (id: string): void => {
    clearDetailIntent();
    setInitialIntent(null);
    h.open(id);
  };
  const openPlatformOrder = (id: string): void => {
    setPlatformOpen(false);
    if (h.selected?.order.id !== id) h.open(id);
    platformDetailFocusToken.current += 1;
    setPlatformDetailFocus({ orderId: id, token: platformDetailFocusToken.current });
  };
  const deferredScope = deferredPaymentScope117(props.port.deps.author, data?.data?.workshop);
  // Never mask the hook's fresh selected row: no optimistic overlay may hide canonical revisions or a new balance.
  const selected = h.selected;
  const selectedOrderId = selected?.order.id ?? '';
  const inbox = props.reviewInbox === true;
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  const returnFocusToEdit = (): void => {
    // A pending notice focus from an earlier notice must not steal focus from Editar entrega.
    noticeFocusHandledRef.current = editNoticeFocusRef.current;
    setEditFocus(true);
  };
  const editScopeFor = (orderId: string): EditDeliveryDraftScope117 => ({ workshop, session, orderId });

  useEffect(() => {
    if (lastInitialIntentRef.current === props.initialDetailIntent) return;
    lastInitialIntentRef.current = props.initialDetailIntent;
    if (props.initialDetailIntent) {
      clearDetailIntent();
      setInitialIntent({ kind: props.initialDetailIntent, scope: intentScope });
    }
  }, [props.initialDetailIntent, intentScope]);

  useEffect(() => {
    if (!detailIntent) return;
    if (!props.current() || appLocked || detailIntent.scope !== intentScope) {
      setDetailIntent(null);
      return;
    }
    if (selectedOrderId === detailIntent.orderId) return;
    if (!h.busy) setDetailIntent(null);
  }, [detailIntent, appLocked, intentScope, selectedOrderId, h.busy, props.current]);

  useEffect(() => {
    if (!initialIntent) return;
    if (!props.current() || appLocked || initialIntent.scope !== intentScope || !props.initialId) {
      setInitialIntent(null);
      return;
    }
    if (selectedOrderId === props.initialId) {
      const token = ++intentSeqRef.current;
      setDetailIntent({ token, orderId: props.initialId, kind: initialIntent.kind, scope: intentScope });
      setInitialIntent(null);
      return;
    }
    if (!h.busy && selectedOrderId === '') setInitialIntent(null);
  }, [initialIntent, props.initialId, appLocked, intentScope, selectedOrderId, h.busy, props.current]);

  useEffect(() => {
    setEditSession((current) => (current && (current.workshop !== workshop || current.session !== session) ? null : current));
    setBackgroundEdit(null);
    setEditNotice('');
    setEditFocus(false);
    setRejectedEdit(null);
    setConfirmRecoverEdit(false);
    setRecoveringEdit(false);
    recoveringRef.current = false;
    editPendingRef.current = null;
    recoverFocusRef.current = null;
    noticeFocusHandledRef.current = editNoticeFocus;
    // Only a change of workshop/session closes the editor; the form itself is keyed by workshop, session and order.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey]);

  useEffect(() => {
    recoverFocusRef.current = null;
    noticeFocusHandledRef.current = editNoticeFocus;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOrderId]);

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

  const markRejectedEdit = (
    scope: EditDeliveryDraftScope117,
    orderId: string,
    opId: string | null,
  ): void => {
    if (!sameEditDeliveryScope117(scope, editScopeFor(orderId))) return;
    setConfirmRecoverEdit(false);
    setRejectedEdit({
      scope,
      orderId,
      opId,
      phase: opId === null ? 'blocked' : 'checking',
      reason: opId === null ? 'missing' : undefined,
    });
    setEditNotice(EDIT_DELIVERY_REJECTED_NOTICE_117);
    setEditFocus(false);
    setEditNoticeFocus((value) => value + 1);
  };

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
      if (editPendingRef.current?.opId === pending.opId) editPendingRef.current = null;
      setBackgroundEdit(null);
      if (state.status === 'acknowledged') {
        clearEditDeliveryDraft117(pending.scope);
        setRejectedEdit(null);
        returnFocusToEdit();
        setEditNotice(EDIT_DELIVERY_SAVED_NOTICE_117);
      } else if (state.status === 'conflict') {
        setRejectedEdit(null);
        setEditFocus(false);
        setEditNotice(EDIT_DELIVERY_CONFLICT_NOTICE_117);
        setEditNoticeFocus((value) => value + 1);
      } else {
        markRejectedEdit(pending.scope, pending.orderId, pending.opId);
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

  // Preflight for an explicit recovery: only the rejected edit of this session/workshop, with no other blocker.
  useEffect(() => {
    const rejected = rejectedEdit;
    if (editSession !== null || rejected === null || rejected.opId === null) return;
    if (rejected.phase === 'recovering' || rejected.phase === 'recovered') return;
    if (!sameEditDeliveryScope117(rejected.scope, editScopeFor(rejected.orderId))) return;
    let cancelled = false;
    void (async () => {
      const result = await readEditDeliveryRecovery117(
        props,
        rejected.scope,
        rejected.orderId,
        rejected.opId as string,
        canOrders,
      );
      if (cancelled) return;
      const phase: RejectedEdit117['phase'] = result.status === 'recoverable' ? 'recoverable' : 'blocked';
      const reason = result.status === 'blocked'
        ? result.reason
        : result.status === 'stale'
          ? 'scope' as const
          : undefined;
      setRejectedEdit((previous) => {
        if (
          previous === null
          || previous.opId !== rejected.opId
          || previous.orderId !== rejected.orderId
          || previous.phase === 'recovering'
          || previous.phase === 'recovered'
        ) return previous;
        if (previous.phase === phase && previous.reason === reason) return previous;
        return { ...previous, phase, reason };
      });
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rejectedEdit, editSession, props.snapshot, canOrders, scopeKey]);

  // La confirmación en línea solo vive mientras el intento exacto siga siendo recuperable y con permiso.
  useEffect(() => {
    if (editSession !== null || rejectedEdit === null || rejectedEdit.phase !== 'recoverable' || !canOrders) {
      setConfirmRecoverEdit(false);
    }
  }, [editSession, rejectedEdit, canOrders]);

  // Keep focus on the rejection notice; it contains the real action or the real path to Guardado.
  useEffect(() => {
    if (editNoticeFocus === 0 || noticeFocusHandledRef.current === editNoticeFocus) return;
    if (editFocus) {
      noticeFocusHandledRef.current = editNoticeFocus;
      return;
    }
    if (editSession !== null || editNotice === '' || h.notice !== '') return;
    noticeFocusHandledRef.current = editNoticeFocus;
    const node = editNoticeRef.current;
    if (!node || node.isConnected === false || typeof node.focus !== 'function') return;
    try { node.focus(); } catch { /* Sin DOM enfocable. */ }
  }, [editNoticeFocus, editSession, editNotice, h.notice, editFocus]);

  // The confirmation replaces the recovery trigger: focus the safe option (Cancel), and return to the trigger on Cancel.
  useEffect(() => {
    const request = recoverFocusRef.current;
    if (request === null) return;
    recoverFocusRef.current = null;
    if (request.scope !== scopeKey || request.orderId !== selectedOrderId) return;
    if (editSession !== null || editNotice === '' || h.notice !== '') return;
    if (request.target === 'confirm') {
      if (!confirmRecoverEdit) return;
      const node = recoverCancelRef.current;
      if (node === null || node.disabled || node.isConnected === false || typeof node.focus !== 'function') return;
      try { node.focus(); } catch { /* Sin DOM enfocable. */ }
      return;
    }
    if (confirmRecoverEdit) return;
    const node = recoverActionRef.current;
    if (node === null || node.disabled || node.isConnected === false || typeof node.focus !== 'function') return;
    try { node.focus(); } catch { /* Sin DOM enfocable. */ }
  }, [confirmRecoverEdit, scopeKey, selectedOrderId, editSession, editNotice, h.notice]);

  const startEditDelivery = (item: AgendaItem117): void => {
    if (!orderExtensions117Enabled()) return;
    if (!canOrders) return;
    if (item.order.state === 'cancelado' || item.order.state === 'entregado' || item.blocked) return;
    if (backgroundEdit?.orderId === item.order.id) setBackgroundEdit(null);
    setReview(false);
    setRejectedEdit(null);
    setConfirmRecoverEdit(false);
    const scope = editScopeFor(item.order.id);
    const pendingOpId = readEditDeliveryPending117(scope);
    editPendingRef.current = pendingOpId === null ? null : { scope, orderId: item.order.id, opId: pendingOpId };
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
      editPendingRef.current = opId === null ? null : { scope, orderId: current.item.order.id, opId };
      if (opId !== null) {
        setBackgroundEdit({ scope, orderId: current.item.order.id, opId });
      }
    }
    setEditSession(null);
    returnFocusToEdit();
    setEditNotice('');
  };
  const finishEditDelivery = (message: string, refresh: boolean, focusEdit = true): void => {
    setBackgroundEdit(null);
    setEditSession(null);
    if (focusEdit) {
      returnFocusToEdit();
    } else {
      setEditFocus(false);
      setEditNoticeFocus((value) => value + 1);
    }
    setEditNotice(message);
    if (refresh) h.refresh();
  };
  const recoverRejectedEdit = async (confirmed: boolean): Promise<void> => {
    const rejected = rejectedEdit;
    if (
      !confirmed
      || rejected === null
      || rejected.opId === null
      || rejected.phase !== 'recoverable'
      || recoveringRef.current
    ) {
      setConfirmRecoverEdit(false);
      return;
    }
    if (editSession !== null) {
      setConfirmRecoverEdit(false);
      return;
    }
    const currentScope = editScopeFor(rejected.orderId);
    if (!sameEditDeliveryScope117(rejected.scope, currentScope)) {
      setConfirmRecoverEdit(false);
      setRejectedEdit({ ...rejected, phase: 'blocked', reason: 'scope' });
      setEditNoticeFocus((value) => value + 1);
      return;
    }
    const allowedNow = props.canWrite ? props.canWrite('pedidos') : true;
    if (!allowedNow) {
      setConfirmRecoverEdit(false);
      setRejectedEdit({ ...rejected, phase: 'blocked', reason: 'permission' });
      setEditNoticeFocus((value) => value + 1);
      return;
    }
    if (!props.current() || (props.port.current && !props.port.current(props.ctx))) {
      setConfirmRecoverEdit(false);
      setRejectedEdit({ ...rejected, phase: 'blocked', reason: 'scope' });
      setEditNoticeFocus((value) => value + 1);
      return;
    }
    setConfirmRecoverEdit(false);
    recoveringRef.current = true;
    setRecoveringEdit(true);
    setRejectedEdit({ ...rejected, phase: 'recovering' });
    try {
      const result = await discardEditDeliveryFailure117(
        props,
        rejected.scope,
        rejected.orderId,
        rejected.opId,
        allowedNow,
      );
      if (result.status === 'recovered') {
        // Draft stays in sessionStorage: only the real ACK of this edit may clear it.
        setRejectedEdit({ ...rejected, phase: 'recovered', stillBlocked: result.stillBlocked });
        setEditNotice(EDIT_DELIVERY_RECOVERED_NOTICE_117);
        setEditFocus(false);
        setEditNoticeFocus((value) => value + 1);
        h.refresh();
      } else if (result.status === 'blocked') {
        setRejectedEdit({ ...rejected, phase: 'blocked', reason: result.reason });
        setEditNotice(EDIT_DELIVERY_REJECTED_NOTICE_117);
        setEditNoticeFocus((value) => value + 1);
        h.refresh();
      } else {
        setRejectedEdit({ ...rejected, phase: 'blocked', reason: 'scope' });
        setEditNotice(EDIT_DELIVERY_REJECTED_NOTICE_117);
        setEditNoticeFocus((value) => value + 1);
        h.refresh();
      }
    } finally {
      recoveringRef.current = false;
      setRecoveringEdit(false);
    }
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
        const opId = (result as { opId: string }).opId;
        editPendingRef.current = {
          scope: editScopeFor(request.orderId),
          orderId: request.orderId,
          opId,
        };
        setRejectedEdit(null);
        return { status: 'pending', opId };
      }
      editPendingRef.current = null;
      setRejectedEdit(null);
      return { status: 'saved', item: result as AgendaItem117 };
    } catch (cause) {
      editPendingRef.current = null;
      setRejectedEdit(null);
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
  const loadFailed = h.error !== '' && h.rows.length === 0;
  const hideAgenda = editSession !== null || selected !== null || initialLoading || loadFailed;
  // Bandeja global desde Más (#605): sin pedido seleccionado también se muestra. Desde el detalle, Volver sigue yendo al pedido.
  // El vacío solo aparece tras una lectura correcta; un error de carga conserva su aviso y Reintentar.
  const showReview = canOrders && !initialLoading && !loadFailed && (inbox ? (selected === null || review) : review && selected !== null);
  const leaveReview = (): void => {
    if (inbox && selected === null && props.onReviewBack) props.onReviewBack();
    else setReview(false);
  };
  useEffect(() => {
    if (selected === null) setReview(false);
  }, [selected]);
  useEffect(() => {
    if (!inbox || !props.reviewTarget) return;
    const target = props.reviewTarget;
    reviewFocusToken.current += 1;
    setReviewFocus({
      ...(target.orderId ? { orderId: target.orderId } : {}),
      ...(target.paymentId ? { paymentId: target.paymentId } : {}),
      token: reviewFocusToken.current,
    });
  }, [inbox, props.reviewTarget?.orderId, props.reviewTarget?.paymentId]);
  useEffect(() => {
    const detailOpen = selected !== null;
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
  }, [inbox, showReview, selected]);
  useEffect(() => {
    if (platformDetailFocus === null || platformOpen) return;
    if (selectedOrderId !== '' && selectedOrderId !== platformDetailFocus.orderId) {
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
  // F-24: un pedido abierto desde Avisos vuelve a la bandeja al cerrar su detalle, para devolver el foco a la fila.
  useEffect(() => {
    if (!props.onNoticeBack) return;
    if (h.selected !== null) {
      noticeOpenedRef.current = true;
      return;
    }
    if (!noticeOpenedRef.current || initialLoading || loadFailed || h.busy) return;
    noticeOpenedRef.current = false;
    props.onNoticeBack();
  }, [props.onNoticeBack, h.selected, h.busy, initialLoading, loadFailed]);

  const rejectedForView = rejectedEdit !== null
    && sameEditDeliveryScope117(rejectedEdit.scope, editScopeFor(rejectedEdit.orderId))
    ? rejectedEdit
    : null;
  const rejectionVisible = editSession === null
    && (editNotice === EDIT_DELIVERY_REJECTED_NOTICE_117 || editNotice === EDIT_DELIVERY_RECOVERED_NOTICE_117);
  let noticeText = editNotice;
  let showRecoverAction = false;
  let recoverBusy = false;
  let showSavedLink = false;
  if (rejectionVisible) {
    if (rejectedForView === null || rejectedForView.opId === null) {
      const reason = rejectedForView?.reason;
      noticeText = reason === 'scope'
        ? EDIT_DELIVERY_REJECTED_SCOPE_NOTICE_117
        : reason === 'permission'
          ? EDIT_DELIVERY_REJECTED_PERMISSION_NOTICE_117
          : EDIT_DELIVERY_REJECTED_BLOCKED_NOTICE_117;
      showSavedLink = true;
    } else if (rejectedForView.phase === 'checking') {
      noticeText = EDIT_DELIVERY_REJECTED_CHECKING_NOTICE_117;
    } else if (rejectedForView.phase === 'recoverable') {
      if (canOrders) {
        noticeText = EDIT_DELIVERY_REJECTED_NOTICE_117;
        showRecoverAction = true;
      } else {
        noticeText = EDIT_DELIVERY_REJECTED_PERMISSION_NOTICE_117;
        showSavedLink = true;
      }
    } else if (rejectedForView.phase === 'recovering') {
      noticeText = EDIT_DELIVERY_REJECTED_CHECKING_NOTICE_117;
      showRecoverAction = true;
      recoverBusy = true;
    } else if (rejectedForView.phase === 'recovered') {
      if (rejectedForView.stillBlocked) {
        noticeText = EDIT_DELIVERY_RECOVERED_STILL_BLOCKED_NOTICE_117;
        showSavedLink = true;
      } else {
        noticeText = EDIT_DELIVERY_RECOVERED_NOTICE_117;
      }
    } else {
      const reason = rejectedForView.reason;
      noticeText = reason === 'scope'
        ? EDIT_DELIVERY_REJECTED_SCOPE_NOTICE_117
        : reason === 'permission'
          ? EDIT_DELIVERY_REJECTED_PERMISSION_NOTICE_117
          : EDIT_DELIVERY_REJECTED_BLOCKED_NOTICE_117;
      showSavedLink = true;
    }
  }
  const recoveryDisabled = recoverBusy || recoveringEdit || !canOrders;

  return (
    <div ref={shellRef} className="answer117 book117 orders117 orders118" data-testid="orders-shell">
      <style>{answerStyle117 + bookingStyle117 + agendaStyle117 + trackStyle117 + ordersStyle118 + wallStyle118}</style>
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

        {editSession === null && backgroundEdit !== null ? (
          <div className="panel stack" role="status" aria-live="polite" data-testid="order-edit-pending">
            <p>{online ? EDIT_DELIVERY_PENDING_NOTICE_117 : EDIT_DELIVERY_OFFLINE_NOTICE_117}</p>
            <progress aria-label="Guardando entrega" aria-valuetext={online ? EDIT_DELIVERY_PENDING_NOTICE_117 : EDIT_DELIVERY_OFFLINE_NOTICE_117} />
          </div>
        ) : null}

        {editSession === null && editNotice !== '' && h.notice === '' ? (
          <div
            ref={editNoticeRef}
            tabIndex={-1}
            className="panel stack"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-testid="order-edit-notice"
          >
            <p>{noticeText}</p>
            {showRecoverAction ? (
              recoverBusy ? (
                <div className="row">
                  <button
                    type="button"
                    className="btn light"
                    data-testid="order-edit-recover"
                    disabled
                    aria-busy
                  >
                    {EDIT_DELIVERY_RECOVERY_BUSY_117}
                  </button>
                </div>
              ) : confirmRecoverEdit ? (
                <div className="panel stack" data-testid="order-edit-recover-confirm-panel">
                  <p
                    id="order-edit-recover-confirm-notice"
                    tabIndex={-1}
                    className="msg warn"
                    role="alert"
                    data-testid="order-edit-recover-confirm-notice"
                  >
                    {EDIT_DELIVERY_RECOVERY_CONFIRM_NOTICE_117}
                  </p>
                  <div className="row">
                    <button
                      type="button"
                      className="btn"
                      data-testid="order-edit-recover-confirm"
                      aria-describedby="order-edit-recover-confirm-notice"
                      disabled={recoveryDisabled}
                      onClick={() => { void recoverRejectedEdit(true); }}
                    >
                      {EDIT_DELIVERY_RECOVERY_CONFIRM_ACTION_117}
                    </button>
                    <button
                      ref={recoverCancelRef}
                      type="button"
                      className="btn light"
                      data-testid="order-edit-recover-cancel"
                      aria-describedby="order-edit-recover-confirm-notice"
                      disabled={recoveryDisabled}
                      onClick={() => {
                        recoverFocusRef.current = { target: 'action', scope: scopeKey, orderId: selectedOrderId };
                        setConfirmRecoverEdit(false);
                      }}
                    >
                      {EDIT_DELIVERY_RECOVERY_CANCEL_117}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="row">
                  <button
                    ref={recoverActionRef}
                    type="button"
                    className="btn light"
                    data-testid="order-edit-recover"
                    disabled={recoveryDisabled}
                    onClick={() => {
                      recoverFocusRef.current = { target: 'confirm', scope: scopeKey, orderId: selectedOrderId };
                      setConfirmRecoverEdit(true);
                    }}
                  >
                    {EDIT_DELIVERY_RECOVERY_ACTION_117}
                  </button>
                </div>
              )
            ) : null}
            {showSavedLink ? (
              <div className="row">
                <a
                  href="#guardado"
                  className="link"
                  data-testid="order-edit-resolve-saved"
                  onClick={(event) => {
                    if (props.onOpenSaved) {
                      event.preventDefault();
                      props.onOpenSaved();
                    }
                  }}
                >
                  {EDIT_DELIVERY_RESOLVE_SAVED_117}
                </a>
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

        {editSession !== null ? (
          <EditDelivery117
            key={`${editSession.workshop}\u0002${editSession.session}\u0002${editSession.item.order.id}`}
            props={props}
            item={editSession.item}
            embedded
            save={props.editDelivery ?? saveEditDelivery}
            onBack={leaveEditDelivery}
            onSaved={() => {
              editPendingRef.current = null;
              setRejectedEdit(null);
              finishEditDelivery(EDIT_DELIVERY_SAVED_NOTICE_117, true);
            }}
            onConflict={(_current, message) => {
              const text = message && message !== 'El pedido cambió. Vuelve a intentarlo.'
                ? message
                : EDIT_DELIVERY_CONFLICT_NOTICE_117;
              if (text === EDIT_DELIVERY_REJECTED_NOTICE_117) {
                const current = editSession;
                const scope: EditDeliveryDraftScope117 = {
                  workshop: current?.workshop ?? workshop,
                  session: current?.session ?? session,
                  orderId: current?.item.order.id ?? rejectedEdit?.orderId ?? '',
                };
                const pending = editPendingRef.current;
                const opId = pending !== null
                  && pending.orderId === scope.orderId
                  && sameEditDeliveryScope117(pending.scope, scope)
                  ? pending.opId
                  : null;
                editPendingRef.current = null;
                setBackgroundEdit(null);
                setEditSession(null);
                if (sameEditDeliveryScope117(scope, editScopeFor(scope.orderId))) {
                  markRejectedEdit(scope, scope.orderId, opId);
                } else {
                  setRejectedEdit({
                    scope: editScopeFor(scope.orderId),
                    orderId: scope.orderId,
                    opId: null,
                    phase: 'blocked',
                    reason: 'scope',
                  });
                  setEditNotice(EDIT_DELIVERY_REJECTED_NOTICE_117);
                  setEditFocus(false);
                  setEditNoticeFocus((value) => value + 1);
                }
                h.refresh();
                return;
              }
              editPendingRef.current = null;
              setRejectedEdit(null);
              finishEditDelivery(text, true, false);
            }}
          />
        ) : showReview ? (
          <PaymentReview117
            items={h.reviewRows}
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
            {selected !== null ? (
              <OrderDetail117
                key={selected.order.id}
                props={props}
                h={h}
                item={selected}
                detailIntent={detailIntent !== null && detailIntent.orderId === selected.order.id ? detailIntent : null}
                onDetailIntentConsumed={(token) => {
                  setDetailIntent((current) => (current !== null && current.token === token ? null : current));
                }}
                onReview={() => setReview(true)}
                onEditDelivery={orderExtensions117Enabled() ? () => startEditDelivery(selected) : undefined}
                focusEditTrigger={editFocus}
                onEditTriggerFocused={() => setEditFocus(false)}
                backLabel={inbox ? 'Pagos por revisar' : undefined}
              />
            ) : null}

            <div hidden={hideAgenda} style={hideAgenda ? { display: 'none' } : undefined} aria-hidden={hideAgenda || undefined}>
              <Agenda117
                props={props}
                h={h}
                onOpenOrder={openAgendaOrder}
                onRequestDetail={requestOrderDetail}
                onEditDelivery={orderExtensions117Enabled() ? item => startEditDelivery(item) : undefined}
              />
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
