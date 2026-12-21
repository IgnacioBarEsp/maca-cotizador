import { useEffect, useRef, useState } from 'react';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import { PAYMENT_NAMES } from '../order/payments';
import { money117 } from '../quote/publicCard117';
import { OrderPhoto117 } from './orderParts117.web';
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
export function OrderDetail117({
  props,
  h,
  item,
  onReview,
  onEditDelivery,
  focusEditTrigger = false,
  onEditTriggerFocused,
  backLabel,
}: {
  props: OrdersProps117;
  h: H117;
  item: AgendaItem117;
  onReview?: () => void;
  onEditDelivery?: () => void;
  focusEditTrigger?: boolean;
  onEditTriggerFocused?: () => void;
  backLabel?: string;
}) {
  const { order, meta, payments, paid, balance, turn, stage, photoKey, blocked } = item;
  const [mode, setMode] = useState<Mode117 | null>(null);
  const [receipt, setReceipt] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState<PaymentReviewReason117 | ''>('');
  const [undoNotice, setUndoNotice] = useState<string | null>(null);
  const [issueId, setIssueId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const directUndo = usePaymentUndo117();
  const deferredScope = deferredPaymentScope117(props.port.deps.author, (props.ctx as { data?: { workshop?: string } } | undefined)?.data?.workshop);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const editTriggerRef = useRef<HTMLButtonElement | null>(null);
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
  useEffect(() => { setMode(null); setConfirmId(null); setVoidReason(''); }, [order.id, stage, paid, balance, payments.length]);
  useEffect(() => { setIssueId(null); }, [order.id]);
  const fields = rec(order.fields);
  const state = order.state;
  const cancel = state === 'cancelado';
  const delivered = state === 'entregado';
  const live = !cancel && !delivered;
  const step = cancel || delivered ? 4 : state === 'en_camino' ? 3 : state === 'listo' ? 2 : state === 'en_produccion' ? 1 : 0;
  const ship = order.modality === 'envio';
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
        if (balance > 0) { setMode('settle'); return; }
        if (step === 2 && ship) await h.run({ kind: 'route' });
        else setMode('deliver');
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
  return (
    <div className="stack" data-testid="order-detail">
      <div className="spread" id="order-summary" data-testid="order-summary" tabIndex={-1} ref={summaryRef}>
        <div className="row">
          <button type="button" className="link back" onClick={goBack} data-testid="order-agenda" aria-label={contextualBackLabel ? `Volver a ${contextualBackLabel}` : 'Volver a la agenda'}>{contextualBackLabel ?? 'Agenda'}</button>
          <h1>{buyer || order.description || 'Pedido'}</h1>
        </div>
        <div className="row">
          <button type="button" className="link" onClick={() => { void copy(); }} aria-label={`Copiar número de pedido ${order.folio}`}>Copiar folio {order.folio}</button>
          <span>{channelLabel}</span>
        </div>
      </div>
      {copied ? <span role="status">Folio copiado</span> : null}
      {manualCopy ? <input readOnly value={order.folio} onFocus={(e) => e.currentTarget.select()} aria-label="Número de pedido" /> : null}
      {str(meta.job) ? <h3>{meta.job}</h3> : null}
      <div className="row">
        <span>{label(order.state)}</span>
        {order.pending ? <span className="msg warn">Guardado aquí · Falta enviar al taller.</span> : null}
        {order.practice ? <span>Práctica</span> : null}
        {order.folioReview ? <span className="msg warn">Revisar folio</span> : null}
        {blocked ? <span className="msg warn">Pedido bloqueado</span> : null}
      </div>
      {!order.practice && trackEditing117 ? <TrackOrder117 props={props} item={item} refresh={h.refresh} initialOpen={props.followOpen === true && props.initialId === order.id} /> : null}
      <div className="split">
        <div className="stack">
          <div className="panel stack">
            <h2>{ship ? 'A domicilio' : live ? 'Recoge en tienda' : 'Recolección en tienda'}</h2>
            {gift ? (
              <div className="stack" data-testid="gift-delivery-readonly">
                <p>Modalidad: <b>Recoge en tienda</b></p>
                <p>Envío: <b>$0</b></p>
              </div>
            ) : null}
            <h3>Acordado · {fdate(order.deliveryDate)} · {turn}</h3>
            {ship ? (
              <>
                <p><b>{address || 'Domicilio'}</b>{addressRefs ? <><br />{addressRefs}</> : null}</p>
                {driver ? <p>Chofer: <b>{driver}</b></p> : null}
                {zone ? <p>Zona: <b>{zone}</b></p> : null}
                {recipientName ? <p>Entregar a: <b>{recipientName}</b></p> : null}
                {recipientPhone ? <p>Teléfono: <b>{recipientPhone}</b></p> : null}
                {surprise ? <p className="msg warn">Es sorpresa</p> : null}
              </>
            ) : live ? <p>Comprueba el nombre y el folio <b>{order.folio}</b> antes de entregar.</p> : null}
            {card ? <p>Tarjeta: <b>{card}</b></p> : null}
            {delivered && (deliveredAt || receiverName) ? <p className="msg warn">Entrega real{deliveredAt ? ` · ${fwhen(deliveredAt)}` : ''}{receiverName ? ` · Recibió ${receiverName}` : ''}{receiverRelation ? ` (${receiverRelation})` : ''}</p> : null}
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
                Editar entrega
              </button>
            ) : null}
          </div>
          <div className="panel stack">
            <h2>{order.description || 'Pedido'}</h2>
            {photoKey ? <OrderPhoto117 photos={props.photos} item={item} className="agPhoto" /> : null}
            {allLines.map((l) => <div className="spread" key={l.key}><span>{l.title}{l.qty ? ` · ${l.qty}` : ''}</span><span>{l.amount !== null ? money117(l.amount) : ''}</span></div>)}
            {extras.map((extra, index) => {
              if (extra.kind === 'same') {
                return <div key={`extra-same-${index}`}><h3>{originalLabel}</h3>{allLines.map((l, i) => <div className="spread" key={`same-${index}-${i}`}><span>{l.title}{l.qty ? ` · ${l.qty}` : ''}</span><span /></div>)}</div>;
              }
              if (extra.kind === 'model') {
                return <div key={`extra-model-${index}`}><h3>{[extra.name, extra.size].filter(Boolean).join(' · ')}</h3>{extra.lines.map((ing, i) => { const unit = ing.measure === 'paquete' ? 'paquete' : ing.recipeUnit; return <div className="spread" key={`model-${index}-${i}`}><span>{ing.name}</span><span>{ing.qty}{unit ? ` ${unit}` : ''}</span></div>; })}</div>;
              }
              return null;
            })}
            {extras.length > 0 ? <>{breakdown.map((line, i) => <div className="spread" key={`break-${line.kind}-${i}`}><span>{line.label}</span><span>{line.free ? 'Regalo' : money117(line.price)}</span></div>)}{order.shippingCents > 0 ? <div className="spread"><span>Envío</span><span>{money117(order.shippingCents)}</span></div> : null}</> : order.itemsCents > 0 || order.shippingCents > 0 ? <><div className="spread"><span>Producto</span><span>{money117(order.itemsCents)}</span></div>{order.shippingCents > 0 ? <div className="spread"><span>Envío</span><span>{money117(order.shippingCents)}</span></div> : null}</> : null}
            {live && ship ? <><hr /><h3>Antes de salir</h3>{CHECKLIST.map((s, i) => { const k = `${order.id}:${i}`; return <label key={s}><input type="checkbox" checked={checks[k] === true} onChange={(e) => { const checked = e.currentTarget.checked; setChecks((c) => ({ ...c, [k]: checked })); }} /> {s}</label>; })}</> : null}
          </div>
        </div>
        <div className="stack">
          <div className="panel stack">
            <h2>Pagos</h2>
            <div className="spread"><span>Total</span><b>{money117(order.totalCents)}</b></div>
            <div className="spread"><span>Recibido</span><span>{money117(paid)}</span></div>
            {cancel ? (
              <>
                <div className="spread"><span>Acuerdo</span><span>{(({ credito: 'Crédito', reembolso: 'Reembolso', ninguno: 'Ninguno' }) as Record<string, string>)[str(fields['cancelOutcome'])] || '—'}</span></div>
                {str(fields['cancelNote']) ? <p>{str(fields['cancelNote'])}</p> : null}
              </>
            ) : (
              <>
                <hr />
                <div className="spread"><span>{balance < 0 ? 'Pagado de más' : 'Resta'}</span><b>{money117(Math.abs(balance))}</b></div>
              </>
            )}
            {canOrders && balance > 0 && live && step < 2 ? <button type="button" className="btn" data-testid="order-pay" disabled={disabled} onClick={() => setMode('pay')}>Anotar pago</button> : null}
            {paymentNodes.length ? paymentNodes : <p>Sin pagos registrados.</p>}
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
                <p>¿Anular el pago de <b>{money117(confirmPayment.amountCents)}</b> con <b>{methodName(confirmPayment.method)}</b> del <b>{fdate(confirmPayment.effectiveDate) || fwhen(confirmPayment.createdAt)}</b> del pedido <b>Folio {order.folio}</b>?</p>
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
          <div className="panel stack">
            <h2>Cliente</h2>
            <div className="spread"><span>Cliente</span><span>{buyer || '—'}</span></div>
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
          </div>
        </div>
      </div>
      <div className="actions">
        {!cancel && !blocked && !order.folioReview ? <button type="button" className={live ? 'btn light' : 'btn'} data-testid="order-receipt" onClick={() => setReceipt(true)}>Comprobante</button> : null}
        {canOrders ? (collect ? <button type="button" className="btn" data-testid="order-pay" disabled={disabled} onClick={() => setMode('settle')}>Liquidar · {money117(balance)}</button> : live ? <button type="button" className="btn" data-testid="order-next" disabled={disabled} onClick={() => { void runNext(); }}>{ctaLabel}</button> : null) : null}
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
    </div>
  );
}
