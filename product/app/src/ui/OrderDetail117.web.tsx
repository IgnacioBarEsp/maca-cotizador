import { useEffect, useRef, useState } from 'react';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import { PAYMENT_NAMES } from '../order/payments';
import { money117 } from '../quote/publicCard117';
import { OrderPhoto117 } from './orderParts117.web';
import { ModalDialog117 } from './modalDialog117';
import { splitItems545 } from '../order/bundle117';
import { Payment117 } from './Payment117.web';
import { PaymentIssue117 } from './PaymentIssue117.web';
import { paymentOutcomeText117, paymentReasonLabel117, REVIEW_REASONS_117, type PaymentReviewReason117 } from '../order/paymentReview117';
import { Receipt117 } from './Receipt117.web';
import { PAYMENT_VOID_NOTICE, usePaymentUndo117 } from './usePaymentUndo117';
import { deferredPaymentScope117 } from '../order/deferredPayment117';
import { TrackOrder117 } from './TrackOrder117.web';
import { orderExtensions117Enabled } from '../order/track117';
import type { useOrders117 } from './useOrders117';
import { reopenOrder117 } from '../order/actions117';
import { reactivateState555 } from '../catalog/bin555';
import { reactivationState555 } from '../../../shared/src/domain/bin555';
import { readQuotes, type QuoteRecord } from '../quote/repository';
import type { OrderState } from '../../../shared/src/domain/order';
import { useAppLocked117 } from './appLock117';
import { alcancePedido118, type OrderDetailIntent118 } from '../order/orderIntent118';
type H117 = ReturnType<typeof useOrders117>;
type Rec = Record<string, unknown>;
type Mode117 = 'pay' | 'settle' | 'deliver' | 'cancel' | 'correct';
const rec = (v: unknown): Rec => (v !== null && typeof v === 'object' ? (v as Rec) : {});
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isSafeInteger(v) ? v : null);
const norm = (v: unknown): string => str(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const LABELS: Record<string, string> = { pendiente_anticipo: 'Pendiente de anticipo', nuevo: 'Nuevo', pendiente: 'Pendiente', confirmado: 'Confirmado', borrador: 'Borrador', en_produccion: 'Preparando', preparando: 'Preparando', en_preparacion: 'Preparando', listo: 'Listo', ready: 'Listo', en_camino: 'En camino', camino: 'En camino', ruta: 'En ruta', entregado: 'Entregado', cancelado: 'Cancelado' };
const label = (v: unknown): string => { const n = norm(v); const raw = str(v); return LABELS[n] ?? (raw && !/^[a-z0-9_]+$/.test(raw) ? raw : 'En proceso'); };
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const fdate = (v: unknown): string => { const s = str(v); const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (!m) return s; const y = m[1] ?? ''; const mo = Number(m[2] ?? '0'); const d = Number(m[3] ?? '0'); return `${d} ${MONTHS[mo - 1] ?? ''} ${y}`.trim(); };
const fwhen = (v: unknown): string => { const s = str(v); if (!s) return ''; const d = new Date(s); return Number.isNaN(d.getTime()) ? s : d.toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
const actor = (v: unknown, author: unknown): string => { const s = str(v); return s ? (s === str(author) ? 'Tú' : 'Otra persona') : ''; };
const methodName = (m: string): string => (PAYMENT_NAMES as unknown as Record<string, string>)[m] ?? m;
const lineViews = (lines: readonly unknown[]) => lines.map((raw, i) => {
  const r = rec(raw);
  const title = str(r['label']) || str(r['name']) || str(r['title']) || str(r['description']) || 'Concepto';
  const qty = str(r['qty']) || str(r['quantity']) || str(r['units']);
  const amount = num(r['amountCents']) ?? num(r['totalCents']) ?? num(r['priceCents']) ?? num(r['unitCents']) ?? num(r['subtotalCents']);
  return { key: `${i}-${title}`, title, qty, amount };
});
const CHECKLIST = ['Ramo y tarjeta revisados', 'Domicilio y turno confirmados', 'Reparto coordinado'];
const STATE_WORDS_118: Record<string, string> = {
  confirmado: 'Apartado', en_produccion: 'Armando', listo: 'Listo', en_camino: 'En camino', entregado: 'Entregado', cancelado: 'Cancelado',
};
function dateLeaf118(iso: string): { weekday: string; day: string; month: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return { weekday: '', day: '', month: '' };
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  if (!Number.isFinite(date.getTime())) return { weekday: '', day: match[3] ?? '', month: '' };
  return {
    weekday: date.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', ''),
    day: String(date.getDate()),
    month: date.toLocaleDateString('es-MX', { month: 'short' }).replace('.', ''),
  };
}
export function OrderDetail117({
  props,
  h,
  item,
  onReview,
  onEditDelivery,
  focusEditTrigger = false,
  onEditTriggerFocused,
  backLabel,
  initialMode,
  detailIntent,
  onDetailIntentConsumed,
}: {
  props: OrdersProps117;
  h: H117;
  item: AgendaItem117;
  onReview?: () => void;
  onEditDelivery?: () => void;
  focusEditTrigger?: boolean;
  onEditTriggerFocused?: () => void;
  backLabel?: string;
  initialMode?: Mode117;
  /** #657 Major 2: intención declarativa para esta fila exacta; nunca se aplica a otro pedido. */
  detailIntent?: OrderDetailIntent118 | null;
  onDetailIntentConsumed?: (token: number) => void;
}) {
  const { order, meta, payments, paid, balance, turn, stage, photoKey, blocked } = item;
  const initialModeRef = useRef<Mode117 | null>(initialMode ?? null);
  const [mode, setMode] = useState<Mode117 | null>(initialMode ?? null);
  const [receipt, setReceipt] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState<PaymentReviewReason117 | ''>('');
  const [undoNotice, setUndoNotice] = useState<string | null>(null);
  const [issueId, setIssueId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [quoteView, setQuoteView] = useState<QuoteRecord | null>(null);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenBusy, setReopenBusy] = useState(false);
  const [reopenError, setReopenError] = useState('');
  const [reopenNotice, setReopenNotice] = useState('');
  const [reopenPending, setReopenPending] = useState<{ opId: string; returnsTo: OrderState } | null>(null);
  const directUndo = usePaymentUndo117();
  const deferredScope = deferredPaymentScope117(props.port.deps.author, (props.ctx as { data?: { workshop?: string } } | undefined)?.data?.workshop);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const editTriggerRef = useRef<HTMLButtonElement | null>(null);
  const quoteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const reopenTriggerRef = useRef<HTMLButtonElement | null>(null);
  const summaryRef = useRef<HTMLDivElement | null>(null);
  const noticeFocusDoneRef = useRef(false);
  const fromNotice = props.onNoticeBack !== undefined;
  // F-24: un pedido abierto desde Avisos enfoca su resumen al montar, igual que al volver se enfoca el aviso.
  useEffect(() => {
    if (fromNotice) {
      if (noticeFocusDoneRef.current) return;
      noticeFocusDoneRef.current = true;
      const apply = (): boolean => {
        const ref = summaryRef.current;
        const byRef = ref && typeof ref.focus === 'function' && ref.isConnected !== false ? ref : null;
        const bySelector = !byRef && typeof document !== 'undefined' && typeof document.querySelector === 'function'
          ? document.querySelector<HTMLElement>('[data-testid="order-summary"]')
          : null;
        const node = byRef ?? bySelector;
        if (!node || typeof node.focus !== 'function' || node.isConnected === false) return false;
        try { node.focus(); return true; } catch { return false; }
      };
      if (apply()) return;
      const timer = setTimeout(() => { apply(); }, 0);
      return () => clearTimeout(timer);
    }
    if (props.skipInitialDetailFocus === true) return;
    const queried = typeof document !== 'undefined' && typeof document.querySelector === 'function'
      ? document.querySelector('[data-testid="order-summary"]') as HTMLElement | null
      : null;
    const summary = queried ?? summaryRef.current;
    if (summary && typeof summary.focus === 'function' && summary.isConnected !== false) {
      try { summary.focus(); } catch { /* Sin DOM enfocable. */ }
    }
  }, [fromNotice, order.id, props.skipInitialDetailFocus]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!confirmId || !dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      triggerRef.current?.focus();
    };
  }, [confirmId]);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (initialModeRef.current) {
      initialModeRef.current = null;
      return;
    }
    setMode(null);
    setConfirmId(null);
    setVoidReason('');
  }, [order.id, stage, paid, balance, payments.length]);
  useEffect(() => { setIssueId(null); }, [order.id]);
  const fields = rec(order.fields);
  const state = order.state;
  const cancel = state === 'cancelado';
  const delivered = state === 'entregado';
  const live = !cancel && !delivered;
  const step = cancel || delivered ? 4 : state === 'en_camino' ? 3 : state === 'listo' ? 2 : state === 'en_produccion' ? 1 : 0;
  const ship = order.modality === 'envio';
  const stateWord = STATE_WORDS_118[state] ?? label(state);
  const steps = ship ? ['Apartado', 'Armando', 'Listo', 'En camino', 'Entregado'] : ['Apartado', 'Armando', 'Listo', 'Entregado'];
  const tagPos = cancel ? steps.length : state === 'entregado' ? steps.length - 1 : state === 'en_camino' ? (ship ? 3 : 2) : Math.min(step, steps.length - 1);
  const tagNext = cancel ? 'Cancelado' : tagPos >= steps.length - 1 ? 'Pedido cerrado' : `Sigue: ${steps[tagPos + 1]!.toLowerCase()}`;
  const paidPct = order.totalCents > 0 ? Math.max(0, Math.min(100, Math.round((paid / order.totalCents) * 100))) : 0;
  const billCount = Math.round(paidPct / 10);
  const leaf = dateLeaf118(order.deliveryDate);
  const timeText = !turn || turn === '00:00' ? 'Sin hora' : turn;
  const gift = fields['gift'] === true || order.id.startsWith('cf-');
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  const trackEditing117 = orderExtensions117Enabled();
  const collect = !cancel && step >= 2 && balance > 0;
  const disabled = blocked || h.busy || Boolean(item.reloading) || directUndo.pending;
  useEffect(() => {
    if (!focusEditTrigger) return;
    const trigger = editTriggerRef.current;
    if (trigger === null) {
      onEditTriggerFocused?.();
      return;
    }
    if (trigger.disabled) return;
    trigger.focus();
    onEditTriggerFocused?.();
  }, [focusEditTrigger, disabled, onEditTriggerFocused]);
  const address = str(fields['address']);
  const addressRefs = str(fields['addressRefs']);
  const recipientName = str(fields['recipientName']);
  const recipientPhone = str(fields['recipientPhone']);
  const card = str(fields['cardMessage']);
  const externalId = str(fields['originRef']) || str(fields['externalId']) || str(rec(meta)['externalId']) || (order.origin === 'plataforma' ? str(meta.option) : '');
  const originLabel = order.origin === 'plataforma' ? 'Plataforma' : order.origin === 'mostrador' ? 'Mostrador' : 'Propio';
  const buyer = str(meta.buyer) || str(fields['buyer']);
  const channelLabel = str(meta.channel) || str(fields['channel']) || originLabel;
  const receiverName = str(fields['receiverName']);
  const receiverRelation = str(fields['receiverRelation']);
  const deliveredAt = delivered ? str(fields['deliveredAt']) : '';
  const driver = str(meta.driver);
  const zone = str(meta.zone);
  const surprise = Boolean(meta.surprise);
  const initialPayment = payments.find((p) => {
    return p.amountCents > 0 && !p.reverses && p.createdAt === order.createdAt && p.createdBy === order.createdBy
      && !payments.some((r) => r.reverses === p.id || r.replaces === p.id);
  });
  const received = Boolean(meta.paidAt) && initialPayment ? str(meta.receivedBy) : '';
  const allLines = lineViews(order.lines);
  const extras = item.meta.extras ?? [];
  const breakdown = extras.length > 0 ? splitItems545(order.itemsCents, order.description, item.size ?? '', extras) : [];
  const originalName = order.description.trim() || 'Ramo a medida';
  const originalLabel = [originalName, item.size ?? ''].filter(Boolean).join(' · ');
  const confirmPayment = canOrders && confirmId ? payments.find((p) => p.id === confirmId) ?? null : null;
  const issuePayment = canOrders && issueId ? payments.find((p) => p.id === issueId && !p.reverses) ?? null : null;
  const ctaLabel = step === 0 ? 'Empezar a preparar' : step === 1 ? 'Marcar listo' : step === 2 ? (ship ? 'Salir a ruta' : 'Confirmar recolección') : 'Confirmar entrega';
  const copy = async () => {
    let ok = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) { await navigator.clipboard.writeText(order.folio); ok = true; }
    } catch { ok = false; }
    setCopied(ok);
    setManualCopy(!ok);
  };
  const openQuote = async () => {
    setQuoteOpen(true);
    setQuoteLoading(true);
    setQuoteError('');
    setQuoteView(null);
    try {
      const store = props.port.deps.store as { getRecord?: (entity: string, id: string) => Promise<{ deleted?: boolean; fields: Record<string, unknown> } | null> } | undefined;
      if (!store || typeof store.getRecord !== 'function' || !order.quoteId) {
        setQuoteError('La cotización ya no está disponible.');
        return;
      }
      const record = await store.getRecord('quote', order.quoteId);
      if (!record || record.deleted) {
        setQuoteError('La cotización ya no está disponible.');
        return;
      }
      const quote = readQuotes([{
        entity: 'quote', id: order.quoteId, revision: 0, lastOpId: null, updatedBy: null, seq: 0,
        deleted: false, fields: record.fields as Record<string, string | number | boolean | null>,
      }]).quotes[0] ?? null;
      if (!quote) {
        setQuoteError('La cotización ya no está disponible.');
        return;
      }
      setQuoteView(quote);
    } catch {
      setQuoteError('No se pudo abrir la cotización.');
    } finally {
      setQuoteLoading(false);
    }
  };
  const openReopen = () => {
    setReopenError('');
    setReopenOpen(true);
  };
  const confirmReopen = async () => {
    if (reopenBusy) return;
    setReopenBusy(true);
    setReopenError('');
    try {
      const result = await reopenOrder117(props, item);
      setReopenOpen(false);
      setReopenPending({ opId: result.opId, returnsTo: result.returnsTo });
      setReopenNotice('Reactivación pendiente. Te avisaremos cuando quede confirmada.');
      h.refresh();
    } catch (cause) {
      setReopenError(cause instanceof Error && cause.message ? cause.message : 'No se pudo reabrir el pedido.');
    } finally {
      setReopenBusy(false);
    }
  };
  useEffect(() => {
    if (reopenPending === null) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const pending = reopenPending;
    const check = async (): Promise<void> => {
      if (cancelled) return;
      const store = props.port.deps.store as {
        listRecords?: () => Promise<unknown[]>;
        listPending?: () => Promise<unknown[]>;
        listFailed?: () => Promise<unknown[]>;
        listConflicts?: () => Promise<unknown[]>;
      } | undefined;
      if (!store || typeof store.listRecords !== 'function' || typeof store.listPending !== 'function') {
        setReopenPending(null);
        h.refresh();
        return;
      }
      try {
        const [records, pendingOps, failed, conflicts] = await Promise.all([
          store.listRecords(),
          store.listPending(),
          typeof store.listFailed === 'function' ? store.listFailed() : Promise.resolve([]),
          typeof store.listConflicts === 'function' ? store.listConflicts() : Promise.resolve([]),
        ]);
        const state = reactivateState555(records as never[], pendingOps as never[], failed as never[], conflicts as never[], {
          opId: pending.opId, kind: 'order', id: order.id, returnsTo: pending.returnsTo,
        });
        if (cancelled) return;
        if (state.status === 'pending') {
          timer = setTimeout(() => { void check(); }, 500);
          return;
        }
        setReopenPending(null);
        if (state.status === 'reactivated') {
          setReopenNotice('Pedido reabierto.');
          setReopenError('');
          h.refresh();
        } else {
          setReopenNotice('');
          setReopenError(state.reason === 'gone'
            ? 'El pedido ya no está disponible.'
            : 'No se pudo reabrir el pedido. Vuelve a intentarlo.');
          h.refresh();
        }
      } catch {
        if (cancelled) return;
        timer = setTimeout(() => { void check(); }, 500);
      }
    };
    void check();
    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reopenPending?.opId, order.id, props.snapshot]);
  const scheduleVoid = (id: string, reason: PaymentReviewReason117) => {
    if (disabled || !reason) return;
    setConfirmId(null);
    setVoidReason('');
    setUndoNotice(PAYMENT_VOID_NOTICE);
    const now = (props.port.deps as { now?: () => string }).now;
    directUndo.schedule(async (leaving) => {
      // The write does not depend on this screen or on Pedidos staying mounted; a refusal is reported by the hook.
      try {
        return await h.writeDeferred(order.id, { kind: 'reverse', paymentId: id, reason }, leaving);
      } finally {
        if (!leaving) setUndoNotice(null);
      }
    }, {
      scope: deferredScope,
      intent: {
        paymentId: id,
        orderId: order.id,
        folio: order.folio,
        kind: 'void',
        reason,
        at: typeof now === 'function' ? now() : new Date().toISOString(),
      },
    });
  };
  const undoVoid = () => {
    directUndo.undo();
    setUndoNotice(null);
  };
  const runNext = async () => {
    if (disabled) return;
    try {
      if (step === 0) await h.run({ kind: 'prepare' });
      else if (step === 1) await h.run({ kind: 'ready' });
      else if (live) {
        if (step === 2 && ship) {
          // #657 Major 3: con saldo pendiente, listo+envío abre el cobro existente; nunca sale a ruta directo.
          if (balance > 0) { setMode('settle'); return; }
          await h.run({ kind: 'route' });
          return;
        }
        if (balance > 0) { setMode('settle'); return; }
        setMode('deliver');
      }
    } catch { return; }
  };
  const paymentNodes = payments.map((p) => {
    const reversal = Boolean(p.reverses);
    const reversed = payments.some((x) => x.reverses === p.id);
    const replaced = payments.some((x) => x.replaces === p.id);
    const inactive = reversed || replaced;
    const canReverse = canOrders && p.amountCents > 0 && !reversal && !inactive && !disabled;
    const canReview = canOrders && p.amountCents > 0 && !reversal && !inactive && !cancel;
    const issueLabel = paymentReasonLabel117(order, p.id, payments);
    const outcome = inactive ? paymentOutcomeText117(order, p.id, payments) : null;
    const method = methodName(p.method);
    const by = actor(p.createdBy, props.port.deps.author);
    return (
      <details key={p.id}>
        <summary>{replaced ? 'Corregido · ' : reversed ? 'Anulado · ' : ''}{reversal ? 'Anulación · ' : ''}{money117(p.amountCents)} · {method} · {fdate(p.effectiveDate) || fwhen(p.createdAt)}</summary>
        <p>Método: {method} · Fecha: {fdate(p.effectiveDate) || fwhen(p.createdAt)}</p>
        <small>{by ? `Lo anotó ${by} · ` : ''}{fwhen(p.createdAt)}</small>
        {p.note ? <p>{p.note}</p> : null}
        {reversal ? <p>Anulación registrada.</p> : outcome ? <p data-testid="order-pay-outcome">{outcome}</p> : replaced ? <p>Pago corregido con una fecha nueva.</p> : reversed ? <p>Pago anulado.</p> : null}
        {canReverse ? <button type="button" className="link" disabled={disabled} onClick={(e) => { triggerRef.current = e.currentTarget; setConfirmId(p.id); setVoidReason(''); }} aria-label={`Anular pago de ${money117(p.amountCents)} con ${method} del ${fdate(p.effectiveDate)}`}>Anular pago</button> : null}
        {canReview ? <button type="button" className="link" data-testid="order-pay-review" disabled={disabled} onClick={() => setIssueId(p.id)}>{issueLabel ? `Resolver · ${issueLabel}` : 'Revisar pago'}</button> : null}
      </details>
    );
  });
  const historyNodes = order.stateHistory.length ? order.stateHistory.map((c, i) => {
    const by = actor(c.by, props.port.deps.author);
    const reason = str(c.reason);
    return <p key={`${c.at}-${i}`}>{label(c.from)} → {label(c.to)}<small>{by ? `${by} · ` : ''}{fwhen(c.at)}{reason ? ` · ${reason}` : ''}</small></p>;
  }) : <p>Sin cambios recientes.</p>;
  const contextualBackLabel = props.onNoticeBack ? 'Avisos' : backLabel;
  const goBack = (): void => {
    if (props.onNoticeBack) props.onNoticeBack();
    else h.back();
  };
  const cancelOutcome = str(fields['cancelOutcome']);
  const reactivationTarget = cancel ? reactivationState555(order.fields) : null;
  const canReopen = cancel && canOrders && props.isAdmin === true && reactivationTarget !== null;
  const reopenBlockedReason = cancel && canOrders && props.isAdmin === true && reactivationTarget === null
    ? (order.fields.anonymizedAt != null ? 'Se retiraron los datos de entrega por privacidad.' : 'Este pedido ya no se puede reabrir.')
    : '';
  const appLocked = useAppLocked117();
  const intentHandledRef = useRef<number | null>(null);
  useEffect(() => {
    const intent = detailIntent;
    if (!intent || intent.orderId !== order.id || intentHandledRef.current === intent.token) return;
    intentHandledRef.current = intent.token;
    const consume = (): void => { onDetailIntentConsumed?.(intent.token); };
    if (appLocked || blocked || !props.current() || intent.scope !== alcancePedido118(props)) {
      consume();
      return;
    }
    const can = !props.canWrite || props.canWrite('pedidos');
    switch (intent.kind) {
      case 'pay':
        if (can && live && balance > 0) setMode(step >= 2 ? 'settle' : 'pay');
        break;
      case 'settle':
        if (can && live && balance > 0) setMode('settle');
        break;
      case 'deliver':
        if (can && live) setMode('deliver');
        break;
      case 'cancel':
        if (can && live) setMode('cancel');
        break;
      case 'correct':
        if (can && live && step > 0) setMode('correct');
        break;
      case 'editDelivery':
        if (can && live && orderExtensions117Enabled() && onEditDelivery) onEditDelivery();
        break;
      case 'receipt':
        if (!cancel && !blocked && !order.folioReview) setReceipt(true);
        break;
      case 'reopen':
        if (canReopen) setReopenOpen(true);
        break;
      case 'open':
        break;
    }
    consume();
  }, [detailIntent, order.id, appLocked, blocked, props, canReopen, live, cancel, balance, step, onEditDelivery, order.folioReview, onDetailIntentConsumed]);
  return (
    <div className="orders118" data-testid="order-detail">
      <div className="cmd118">
        <div className="cmd118-wrap">
          <div className="cmd118-tabla">
            <span className="cmd118-clip" aria-hidden="true" />
            <div className={`cmd118-hoja st${cancel ? 5 : step}`}>
              <p className="cmd118-talon" aria-hidden="true"><small>{order.folio.split('-')[0] ?? ''}</small><b>Nº {order.folio.split('-').slice(1).join('-') || order.folio}</b></p>
              <div className="cmd118-cuerpo">
      <div className="cmd118-head" id="order-summary" data-testid="order-summary" tabIndex={-1} ref={summaryRef}>
        <div className="cmd118-head-main">
          <button type="button" className="link back" onClick={goBack} data-testid="order-agenda" aria-label={contextualBackLabel ? `Volver a ${contextualBackLabel}` : 'Volver a la agenda'}>{contextualBackLabel ?? 'Agenda'}</button>
          <h1>{buyer || order.description || 'Pedido'}</h1>
          <p className="cmd118-ramo">{order.description || 'Ramo'}</p>
          <div className="cmd118-folio">
            <b><small>Folio</small> {order.folio}</b>
            <button type="button" className="link" onClick={() => { void copy(); }} aria-label={`Copiar número de pedido ${order.folio}`}>Copiar folio {order.folio}</button>
          </div>
          {order.pending || order.practice || order.folioReview || blocked ? (
            <div className="row">
              {order.pending ? <span className="msg warn">Guardado aquí · Falta enviar al taller.</span> : null}
              {order.practice ? <span>Práctica</span> : null}
              {order.folioReview ? <span className="msg warn">Revisar folio</span> : null}
              {blocked ? <span className="msg warn">Pedido bloqueado</span> : null}
            </div>
          ) : null}
        </div>
        <div className="cmd118-tag" role="group" aria-label={`Estado: ${stateWord}`}>
          <span className="cmd118-tag-word">{stateWord}</span>
          <span className="cmd118-tag-dots" aria-hidden="true">{steps.map((_, i) => <i key={i} className={i <= tagPos ? 'on' : ''} />)}</span>
          <small>{tagNext}</small>
        </div>
      </div>
      {copied ? <span role="status">Folio copiado</span> : null}
      {manualCopy ? <input readOnly value={order.folio} onFocus={(e) => e.currentTarget.select()} aria-label="Número de pedido" /> : null}
      {!order.practice && trackEditing117 ? <TrackOrder117 props={props} item={item} refresh={h.refresh} initialOpen={props.followOpen === true && props.initialId === order.id} /> : null}
      <div className="split cmd118-grid">
        <div className="stack cmd118-col">
          <div className="panel stack cmd118-sec">
            <div className="cmd118-sec-head">
              <h2>Entrega</h2>
              {canOrders && live && orderExtensions117Enabled() ? (
                <button
                  type="button"
                  ref={editTriggerRef}
                  className="link"
                  data-testid="order-edit-delivery"
                  disabled={disabled}
                  onClick={() => {
                    if (disabled) return;
                    onEditDelivery?.();
                  }}
                >
                  Cambiar
                </button>
              ) : null}
            </div>
            {gift ? (
              <div className="stack" data-testid="gift-delivery-readonly">
                <p>Modalidad: <b>Recoge en tienda</b></p>
                <p>Envío: <b>$0</b></p>
              </div>
            ) : null}
            <div className="cmd118-when">
              <span className="cmd118-date" aria-hidden="true"><small>{leaf.weekday}</small><b>{leaf.day}</b><span>{leaf.month}</span></span>
              <div className="cmd118-when-main">
                <b>{timeText}</b>
                <span>{ship ? `A domicilio${zone ? ` · ${zone}` : ''}` : live ? 'Recoge en tienda' : 'Recolección en tienda'}</span>
                <small>{fdate(order.deliveryDate)}</small>
              </div>
            </div>
            {ship ? (
              <>
                <p><b>{address || 'Domicilio'}</b>{addressRefs ? <><br />{addressRefs}</> : null}</p>
                {driver ? <p>Chofer: <b>{driver}</b></p> : null}
                {recipientName ? <p>Entregar a: <b>{recipientName}</b></p> : null}
                {recipientPhone ? <p>Teléfono: <b>{recipientPhone}</b></p> : null}
                {surprise ? <p className="msg warn">Es sorpresa</p> : null}
              </>
            ) : null}
            {card ? <p>Tarjeta: <b>{card}</b></p> : null}
            {delivered && (deliveredAt || receiverName) ? <p className="msg warn">Entrega real{deliveredAt ? ` · ${fwhen(deliveredAt)}` : ''}{receiverName ? ` · Recibió ${receiverName}` : ''}{receiverRelation ? ` (${receiverRelation})` : ''}</p> : null}
          </div>
        </div>
        <div className="stack cmd118-col">
          <div className="panel stack cmd118-sec cmd118-pay">
            <h2>Pagos</h2>
            {cancel ? (
              <>
                <div className="spread"><span>Acuerdo</span><span>{(({ credito: 'Crédito', reembolso: 'Reembolso', ninguno: 'Ninguno' }) as Record<string, string>)[cancelOutcome] || '—'}</span></div>
                {cancelOutcome === 'credito' && paid > 0 ? (
                  <p className="cmd118-payline" data-testid="order-cancel-credit"><strong>Saldo a favor</strong><span>{money117(paid)}</span></p>
                ) : null}
                {cancelOutcome === 'reembolso' && paid > 0 ? (
                  <p data-testid="order-cancel-refund">Se devolvieron {money117(paid)}. Está en los movimientos.</p>
                ) : null}
                {str(fields['cancelNote']) ? <p>{str(fields['cancelNote'])}</p> : null}
              </>
            ) : (
              <>
                <div className="cmd118-rest"><span className="strong w-gold">{balance < 0 ? 'Pagado de más' : 'Resta'}</span><b>{money117(Math.abs(balance))}</b></div>
                <div className="cmd118-bills" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < billCount ? 'on' : ''} />)}</div>
                <p className="cmd118-paidline">Pagado <b>{money117(paid)}</b> de <b>{money117(order.totalCents)}</b> · {paidPct} %</p>
                {canOrders && live ? (
                  step >= 2 && (step === 3 || !ship) ? (
                    <button type="button" className="cmd118-secondary" data-testid="order-deliver-balance" disabled={disabled} onClick={() => setMode('deliver')}>Entregar con saldo pendiente</button>
                  ) : step < 2 || (step === 2 && ship && balance <= 0) ? (
                    <button type="button" className="cmd118-secondary" data-testid="order-next" disabled={disabled} onClick={() => { void runNext(); }}>{ctaLabel}</button>
                  ) : null
                ) : null}
              </>
            )}
            {canOrders && balance > 0 && live && step < 2 ? <button type="button" className="btn" disabled={disabled} onClick={() => setMode('pay')}>Anotar pago</button> : null}
            {paymentNodes.length ? paymentNodes : <p>Sin pagos registrados.</p>}
            <div className="cmd118-linkrow">
              {!cancel && !blocked && !order.folioReview ? <button type="button" className="cmd118-linkbtn" data-testid="order-receipt" onClick={() => setReceipt(true)}>Comprobante</button> : null}
              {canOrders && live && balance > 0 ? <button type="button" className="cmd118-linkbtn" data-testid="order-pay-inline" disabled={disabled} onClick={() => setMode(step >= 2 ? 'settle' : 'pay')}>Anotar pago</button> : null}
            </div>
            {undoNotice ? (
              <div className="msg warn" role="status" data-testid="order-void-notice" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <span>{undoNotice}</span>
                <button type="button" className="link" data-testid="order-undo" disabled={h.busy} onClick={undoVoid}>
                  Deshacer
                </button>
              </div>
            ) : null}
            {confirmPayment ? (
              <dialog ref={dialogRef} className="panel stack" aria-label="Confirmar anulación de pago" onCancel={(e) => { e.preventDefault(); if (!h.busy) setConfirmId(null); }} style={{ width: 'min(32rem, calc(100vw - 2rem))', maxHeight: 'calc(100vh - 2rem)', overflowY: 'auto', margin: 'auto', padding: '1rem', background: '#fff', color: '#111', border: '2px solid #111', boxSizing: 'border-box' }}>
                <p>?Anular el pago de <b>{money117(confirmPayment.amountCents)}</b> con <b>{methodName(confirmPayment.method)}</b> del <b>{fdate(confirmPayment.effectiveDate) || fwhen(confirmPayment.createdAt)}</b> del pedido <b>Folio {order.folio}</b>?</p>
                {cancel ? (
                  <p>Pagado restante: <b>{money117(Math.max(0, paid - confirmPayment.amountCents))}</b></p>
                ) : balance + confirmPayment.amountCents < 0 ? (
                  <p>Pagado de más: <b>{money117(Math.abs(balance + confirmPayment.amountCents))}</b></p>
                ) : (
                  <p>Saldo resultante: <b>{money117(balance + confirmPayment.amountCents)}</b></p>
                )}
                <label>
                  ¿Por qué anulas este pago?
                  <select
                    data-testid="order-void-reason"
                    value={voidReason}
                    disabled={disabled}
                    onChange={(e) => setVoidReason(e.currentTarget.value as PaymentReviewReason117 | '')}
                    aria-describedby={voidReason === '' ? 'order-void-cause' : undefined}
                  >
                    <option value="">Elige un motivo</option>
                    {REVIEW_REASONS_117.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                {voidReason === '' ? (
                  <p id="order-void-cause" data-testid="order-void-cause">Elige el motivo de la anulación.</p>
                ) : null}
                <div className="row">
                  <button type="button" className="btn" data-testid="order-void-confirm" disabled={disabled || voidReason === ''} onClick={() => { if (voidReason !== '') scheduleVoid(confirmPayment.id, voidReason); }}>Confirmar anulación</button>
                  <button type="button" className="btn light" disabled={h.busy} onClick={() => setConfirmId(null)}>Volver</button>
                </div>
              </dialog>
            ) : null}
          </div>
        </div>
        <div className="stack cmd118-col">
          <div className="panel stack cmd118-sec">
            <h2>{order.description || 'Pedido'}</h2>
            {photoKey ? <OrderPhoto117 photos={props.photos} item={item} className="agPhoto" /> : null}
            {allLines.map((l) => <div className="spread" key={l.key}><span>{l.title}{l.qty ? ` ? ${l.qty}` : ''}</span><span>{l.amount !== null ? money117(l.amount) : ''}</span></div>)}
            {extras.map((extra, index) => {
              if (extra.kind === 'same') {
                return <div key={`extra-same-${index}`}><h3>{originalLabel}</h3>{allLines.map((l, i) => <div className="spread" key={`same-${index}-${i}`}><span>{l.title}{l.qty ? ` ? ${l.qty}` : ''}</span><span /></div>)}</div>;
              }
              if (extra.kind === 'model') {
                return <div key={`extra-model-${index}`}><h3>{[extra.name, extra.size].filter(Boolean).join(' ? ')}</h3>{extra.lines.map((ing, i) => { const unit = ing.measure === 'paquete' ? 'paquete' : ing.recipeUnit; return <div className="spread" key={`model-${index}-${i}`}><span>{ing.name}</span><span>{ing.qty}{unit ? ` ${unit}` : ''}</span></div>; })}</div>;
              }
              return null;
            })}
            {extras.length > 0 ? <>{breakdown.map((line, i) => <div className="spread" key={`break-${line.kind}-${i}`}><span>{line.label}</span><span>{line.free ? 'Regalo' : money117(line.price)}</span></div>)}{order.shippingCents > 0 ? <div className="spread"><span>Envío</span><span>{money117(order.shippingCents)}</span></div> : null}</> : order.itemsCents > 0 || order.shippingCents > 0 ? <><div className="spread"><span>Producto</span><span>{money117(order.itemsCents)}</span></div>{order.shippingCents > 0 ? <div className="spread"><span>Envío</span><span>{money117(order.shippingCents)}</span></div> : null}</> : null}
            {live && ship ? <><hr /><h3>Antes de salir</h3>{CHECKLIST.map((s, i) => { const k = `${order.id}:${i}`; return <label key={s}><input type="checkbox" checked={checks[k] === true} onChange={(e) => { const checked = e.currentTarget.checked; setChecks((c) => ({ ...c, [k]: checked })); }} /> {s}</label>; })}</> : null}
          </div>
          <div className="panel stack cmd118-sec">
            <h2>Cliente</h2>
            <div className="spread"><span>Cliente</span><span>{buyer || '—'}</span></div>
            <button type="button" className="link" data-testid="order-view-quote" onClick={(event) => { quoteTriggerRef.current = event.currentTarget; void openQuote(); }}>Ver cotización</button>
            {str(meta.job) ? <div className="spread"><span>Encargo</span><span>{str(meta.job)}</span></div> : null}
            {externalId ? <div className="spread"><span>Folio de la plataforma</span><span data-testid="order-platform-folio">{externalId}</span></div> : null}
            {channelLabel !== originLabel ? <div className="spread"><span>Canal</span><span>{channelLabel}</span></div> : null}
            <div className="spread"><span>Origen</span><span>{originLabel}</span></div>
            {str(meta.shift) && str(meta.shift) !== turn ? <div className="spread"><span>Turno</span><span>{meta.shift}</span></div> : null}
            {meta.answeredAt ? <div className="spread"><span>Reservado</span><span>{fwhen(meta.answeredAt)}</span></div> : null}
            {received ? <div className="spread"><span>Recibió anticipo</span><span>{received}</span></div> : null}
            {str(meta.reason) ? <p>Motivo: {meta.reason}</p> : null}
            <details><summary>Historial de movimientos</summary>{historyNodes}</details>
            {canOrders && !cancel && step > 0 ? <button type="button" className="link" disabled={disabled} onClick={() => setMode('correct')}>Corregir estado</button> : null}
            {canOrders && live ? <button type="button" className="link" disabled={disabled} onClick={() => setMode('cancel')}>Cancelar pedido</button> : null}
            {canOrders && cancel && props.isAdmin !== true ? (
              <p className="b118-hint">Solo una administradora puede reabrir un pedido cancelado.</p>
            ) : null}
            {reopenBlockedReason ? <p className="b118-hint" data-testid="order-reopen-blocked">{reopenBlockedReason}</p> : null}
            {canReopen ? (
              <button type="button" className="link" data-testid="order-reopen" disabled={disabled || reopenBusy} onClick={(event) => { reopenTriggerRef.current = event.currentTarget; openReopen(); }}>Reabrir pedido</button>
            ) : null}
            {reopenNotice ? <p role="status" data-testid="order-reopen-notice">{reopenNotice}</p> : null}
            {reopenError ? <p className="b118-err" role="alert" data-testid="order-reopen-error">{reopenError}</p> : null}
          </div>
        </div>
      </div>
              </div>
            </div>
          </div>
        </div>
        <div className="cmd118-actions">
          <div className="cmd118-actions-inner">
            {canOrders && live && balance > 0 ? (
              <button type="button" className="cmd118-primary" data-testid="order-pay" disabled={disabled} onClick={() => setMode(step >= 2 ? 'settle' : 'pay')}>
                {step >= 2 && (step === 3 || !ship) ? `Cobrar ${money117(balance)} y entregar` : `Cobrar ${money117(balance)}`}
              </button>
            ) : null}
            {canOrders && live && balance <= 0 ? (
              <button type="button" className="cmd118-primary" data-testid="order-next" disabled={disabled} onClick={() => { void runNext(); }}>{ctaLabel}</button>
            ) : null}
          </div>
        </div>
      </div>
      {mode ? <Payment117 key={mode} props={props} h={h} item={item} mode={mode} close={() => setMode(null)} /> : null}
      {issuePayment ? (
        <PaymentIssue117
          order={order}
          payment={issuePayment}
          payments={payments}
          buyer={buyer || 'Cliente'}
          folio={order.folio}
          receiver={issuePayment.id === initialPayment?.id && received ? received : undefined}
          author={actor(issuePayment.createdBy, props.port.deps.author)}
          scope={deferredScope}
          now={new Date(props.port.deps.now())}
          fromOrder
          close={() => setIssueId(null)}
          lastError={() => h.lastError()}
          onMark={async (payment, reason) => await h.run({ kind: 'flag', paymentId: payment.id, reason })}
          onVoid={async (payment, _next, leaving) => await h.writeDeferred(order.id, { kind: 'reverse', paymentId: payment.id }, leaving === true)}
          onCorrect={async (payment, date, _next, leaving) => await h.writeDeferred(order.id, { kind: 'correctDate', paymentId: payment.id, date }, leaving === true)}
          onConfirm={async (payment) => await h.run({ kind: 'confirm', paymentId: payment.id })}
          onReview={() => {
            setIssueId(null);
            onReview?.();
          }}
        />
      ) : null}
      {receipt ? <Receipt117 item={item} close={() => setReceipt(false)} /> : null}
      {quoteOpen ? (
        <ModalDialog117
          className="cmd118-dialog"
          testId="order-quote-view"
          labelledBy="order-quote-title"
          onEscape={() => setQuoteOpen(false)}
          returnFocusTo={quoteTriggerRef.current}
        >
          <div className="cmd118-dialog-body">
            <div className="b118-dialog-head">
              <h2 id="order-quote-title">Cotización de origen</h2>
              <button type="button" className="b118-close" data-autofocus onClick={() => setQuoteOpen(false)}>Cerrar</button>
            </div>
            {quoteLoading ? <p role="status">Cargando cotización…</p> : null}
            {quoteError ? <p className="b118-err" role="alert">{quoteError}</p> : null}
            {quoteView ? (
              <>
                <p className="b118-hint">Solo lectura. No se puede editar, cobrar ni cambiar el pedido desde aquí.</p>
                <div className="spread"><span>Título</span><b>{quoteView.title}</b></div>
                <div className="spread"><span>Estado</span><span>{quoteView.status}</span></div>
                <div className="spread"><span>Total cotizado</span><b>{money117(quoteView.finalPriceCents ?? 0)}</b></div>
                <ul className="cmd118-quote-lines">
                  {quoteView.lines.map((line, index) => {
                    const row = rec(line);
                    const label = str(row['name']) || str(row['label']) || str(row['description']) || 'Concepto';
                    const qty = str(row['qty']) || str(row['quantity']);
                    const amount = num(row['amountCents']) ?? num(row['totalCents']) ?? num(row['priceCents']) ?? num(row['unitCents']) ?? num(row['subtotalCents']);
                    return (
                      <li key={`${index}-${label}`}>
                        <span>{label}{qty ? ` · ${qty}` : ''}</span>
                        <span>{amount !== null ? money117(amount) : ''}</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : null}
          </div>
        </ModalDialog117>
      ) : null}
      {reopenOpen ? (
        <ModalDialog117
          className="cmd118-dialog"
          testId="order-reopen-dialog"
          labelledBy="order-reopen-title"
          onEscape={() => setReopenOpen(false)}
          canEscape={() => !reopenBusy}
          returnFocusTo={reopenTriggerRef.current}
        >
          <div className="cmd118-dialog-body">
            <h2 id="order-reopen-title">Reabrir pedido {order.folio}</h2>
            {cancelOutcome === 'credito' ? (
              <p>Al cancelar quedó un crédito a favor. Reabrir no cambia los pagos: el saldo se verá en el pedido.</p>
            ) : cancelOutcome === 'reembolso' ? (
              <p>Al cancelar se devolvió el dinero. Reabrir anotará {money117(paid)} como devuelto y el pedido volverá a «Falta anticipo».</p>
            ) : (
              <p>El pedido volverá a su estado anterior y conservará su historial.</p>
            )}
            {reopenError ? <p className="b118-err" role="alert">{reopenError}</p> : null}
            <div className="b118-choices">
              <button type="button" className="b118-secondary" data-autofocus disabled={reopenBusy} onClick={() => setReopenOpen(false)}>Conservar cancelado</button>
              <button type="button" className="b118-primary" data-testid="order-reopen-confirm" disabled={reopenBusy} onClick={() => { void confirmReopen(); }}>
                {reopenBusy ? 'Reabriendo…' : 'Reabrir pedido'}
              </button>
            </div>
          </div>
        </ModalDialog117>
      ) : null}
    </div>
  );
}
