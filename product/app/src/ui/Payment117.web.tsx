import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { AgendaItem117, OrderAction117, OrdersProps117 } from '../order/orderTypes117';
import { PAYMENT_NAMES } from '../order/payments';
import { shopInstant, shopTime } from '../order/state';
import { localDate } from '../../../shared/src/domain/quote';
import { money117 } from '../quote/publicCard117';
import type { useOrders117 } from './useOrders117';

type Method = keyof typeof PAYMENT_NAMES;
const METHODS = Object.keys(PAYMENT_NAMES) as Method[];
const FIRST_METHOD: Method = METHODS[0] ?? 'efectivo';
const MONEY_RE = /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

function formatCents(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) return '';
  const padded = String(cents).padStart(3, '0');
  return `${padded.slice(0, -2)}.${padded.slice(-2)}`;
}

function parseCents(text: string, max: number): number | null {
  const value = text.trim();
  if (!MONEY_RE.test(value)) return null;
  const parts = value.split('.');
  const whole = parts[0] ?? '';
  const frac = parts[1] ?? '';
  const cents = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > max) return null;
  return cents;
}

function clock(iso: string): { day: string; time: string } {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return { day: '', time: '' };
  return { day: localDate(date), time: shopTime(date) };
}

function splitAt(value: string): { day: string; time: string } | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(value);
  if (!match) return null;
  return { day: match[1] ?? '', time: match[2] ?? '' };
}

const PAY_CSS = `.pay117{width:min(460px,calc(100vw - 16px));max-height:calc(100dvh - 16px);padding:0;border:0;border-radius:18px;overflow:auto;box-sizing:border-box;background:#fffbf2;color:#183551}.pay117 *{box-sizing:border-box}.pay117 form{display:grid;gap:12px;padding:18px;min-width:0}.pay117 h2{margin:0;font-size:1.2rem}.pay117 label{display:grid;gap:6px;font-size:.9rem;min-width:0}.pay117 input,.pay117 select,.pay117 textarea{display:block;width:100%;max-width:100%;min-width:0;font:inherit;font-size:16px;padding:10px;border:1px solid #6f7f8f;border-radius:10px;background:#fffbf2;color:#183551}.pay117 input[readonly]{background:#f4eddf;color:#183551}.pay117 .payMeta{display:grid;gap:4px;color:#183551;font-size:.9rem}.pay117 .payErr{margin:0;color:#183551;background:#fffbf2;border:1px solid #6f7f8f;border-radius:10px;padding:8px;font-size:.9rem}.pay117 .payBtns{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.pay117 .payBtns button{flex:1 1 auto;min-height:44px;border:1px solid #6f7f8f}.pay117::backdrop{background:rgba(24,53,81,.5)}@media(max-width:420px){.pay117{margin:8px}.pay117 form{padding:14px}.pay117 .payBtns button{flex-basis:100%}}`;

const TITLES: Record<'pay' | 'settle' | 'deliver' | 'cancel' | 'correct', string> = {
  pay: 'Anotar pago',
  settle: 'Liquidar pedido',
  deliver: 'Registrar entrega',
  cancel: 'Cancelar pedido',
  correct: 'Corregir pedido',
};

const CONFIRMS: Record<'pay' | 'settle' | 'deliver' | 'cancel' | 'correct', string> = {
  pay: 'Confirmar pago',
  settle: 'Confirmar liquidación',
  deliver: 'Confirmar entrega',
  cancel: 'Confirmar cancelación',
  correct: 'Guardar corrección',
};

function focusControl117(id: string): void {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
  const node = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (node && typeof node.focus === 'function') {
    try { node.focus(); } catch { /* Sin DOM enfocable. */ }
  }
}

export function Payment117({ props, h, item, mode, close }: {
  props: OrdersProps117;
  h: ReturnType<typeof useOrders117>;
  item: AgendaItem117;
  mode: 'pay' | 'settle' | 'deliver' | 'cancel' | 'correct';
  close: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const initialClock = clock(props.port.deps.now());
  const [amount, setAmount] = useState(() => formatCents(item.balance));
  const [method, setMethod] = useState<Method>(FIRST_METHOD);
  const [at, setAt] = useState(() => `${initialClock.day}T${initialClock.time}`);
  const [day, setDay] = useState(() => initialClock.day);
  const [time, setTime] = useState(() => initialClock.time);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [pickupByOther, setPickupByOther] = useState(false);
  const [note, setNote] = useState('');
  const [outcome, setOutcome] = useState<'' | 'credito' | 'reembolso' | 'ninguno'>('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    const dialog = dlg.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { dialog?.close(); };
  }, []);

  const envio = item.order.modality === 'envio';
  const paid = item.paid > 0;
  const isPayment = mode === 'pay' || mode === 'settle';

  async function submit(): Promise<void> {
    if (h.busy || item.reloading) return;
    setErr('');
    const nowMs = Date.parse(props.port.deps.now());
    if (!Number.isFinite(nowMs)) {
      setErr('No se pudo leer la hora actual.');
      return;
    }
    let action: OrderAction117 | null = null;

    if (isPayment) {
      const cents = parseCents(amount, item.balance);
      if (cents === null) {
        setErr(item.balance <= 0 ? 'Este pedido no tiene saldo pendiente.' : 'Escribe un importe válido, mayor a cero y que no supere el saldo.');
        focusControl117('order-amount');
        return;
      }
      const parts = splitAt(at);
      if (!parts) {
        setErr('Revisa la fecha y hora del pago.');
        return;
      }
      const instant = shopInstant(parts.day, parts.time);
      if (!instant) {
        setErr('Revisa la fecha y hora del pago.');
        return;
      }
      if (instant.getTime() > nowMs) {
        setErr('La fecha y hora del pago no puede ser futura.');
        return;
      }
      action = { kind: 'pay', cents, method, at: instant.toISOString(), receiver: props.recorder ?? '' };
    } else if (mode === 'deliver') {
      const receiverName = name.trim();
      const receiverRelation = relation.trim();
      if (envio && !receiverName) {
        setErr('Escribe quién recibió el ramo.');
        focusControl117('delivery-name');
        return;
      }
      if (envio && !receiverRelation) {
        setErr('Escribe la relación de quien recibió el ramo.');
        focusControl117('delivery-relation');
        return;
      }
      if (!envio && pickupByOther && !receiverName) {
        setErr('Escribe quién recogió el ramo.');
        focusControl117('delivery-name');
        return;
      }
      const d = day.trim();
      const t = time.trim();
      if (!DAY_RE.test(d) || !TIME_RE.test(t)) {
        setErr('Revisa cuándo se entregó el ramo.');
        return;
      }
      const instant = shopInstant(d, t);
      if (!instant) {
        setErr('Revisa cuándo se entregó el ramo.');
        return;
      }
      if (instant.getTime() > nowMs) {
        setErr('La fecha y hora de entrega no puede ser futura.');
        return;
      }
      action = {
        kind: 'deliver',
        day: d,
        time: t,
        name: receiverName,
        relation: envio ? receiverRelation : '',
        ...(!envio && pickupByOther ? { pickupByOther: true } : {}),
      };
    } else if (mode === 'cancel') {
      const cancellationNote = note.trim();
      if (!cancellationNote) {
        setErr('Escribe la nota de la cancelación.');
        return;
      }
      const selectedOutcome: '' | 'credito' | 'reembolso' | 'ninguno' = paid ? outcome : 'ninguno';
      if (selectedOutcome === '' || (paid && selectedOutcome === 'ninguno')) {
        setErr('Elige el destino del pago recibido.');
        return;
      }
      action = { kind: 'cancel', note: cancellationNote, outcome: selectedOutcome };
    } else {
      const correctionReason = reason.trim();
      if (!correctionReason) {
        setErr('Escribe el motivo de la corrección.');
        return;
      }
      action = { kind: 'correct', reason: correctionReason };
    }

    if (action === null) return;
    const ok = await h.run(action);
    if (ok) close();
  }

  const shownError = err || h.error;
  const deliverWithBalance = mode === 'deliver' && item.balance > 0;
  const nameLabel = envio ? 'Quién recibió el ramo' : pickupByOther ? 'Quién recogió el ramo' : 'Recibió el ramo (opcional)';

  return (
    <dialog ref={dlg} className="pay117" aria-labelledby="pay117-title" onCancel={(e) => { e.preventDefault(); if (!h.busy) close(); }}>
<style>{`${PAY_CSS} .pay117 button:disabled{opacity:1;color:#536273;background:#e7e1d5;border-color:#6f7f8f;cursor:not-allowed} .pay117 button:disabled *{color:inherit}`}</style>
      <form onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void submit(); }} noValidate>
        <h2 id="pay117-title">{TITLES[mode]}</h2>
        <div className="payMeta">
          <span>{item.order.folio}</span>
          <span>Saldo: {money117(item.balance)}</span>
        </div>

        {isPayment ? (
          <>
            <label>Importe recibido
              <input data-testid="order-amount" name="amount" value={amount} onChange={(e) => { setErr(''); setAmount(e.target.value); }} readOnly={mode === 'settle'} inputMode="decimal" autoComplete="off" placeholder="0.00" />
            </label>
            <label>Método
              <select name="method" value={method} onChange={(e) => setMethod(e.target.value as Method)}>
                {METHODS.map((m) => <option key={m} value={m}>{PAYMENT_NAMES[m]}</option>)}
              </select>
            </label>
            <label>Fecha y hora del pago
              <input name="at" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} step={60} />
            </label>
            <label>Recibió el pago
              <input name="receiver" value={props.recorder ?? ''} readOnly />
            </label>
          </>
        ) : null}

        {mode === 'deliver' ? (
          <>
            {deliverWithBalance ? (
              <p className="payErr" role="note" data-testid="delivery-balance-warning">
                Este pedido aún tiene un saldo de {money117(item.balance)}. Si confirmas, quedará entregado con ese saldo pendiente; no se registrará ningún pago.
              </p>
            ) : null}
            <label>Día de entrega
              <input name="day" type="date" value={day} onChange={(e) => { setErr(''); setDay(e.target.value); }} />
            </label>
            <label>Hora de entrega
              <input name="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} step={60} />
            </label>
            {!envio ? (
              <label>
                <input type="checkbox" data-testid="delivery-other" checked={pickupByOther} onChange={(e) => { setErr(''); setPickupByOther(e.target.checked); }} /> Recoge otra persona
              </label>
            ) : null}
            {(envio || pickupByOther) ? (
              <label>{nameLabel}
                <input data-testid="delivery-name" name="name" value={name} onChange={(e) => { setErr(''); setName(e.target.value); }} autoComplete="off" aria-describedby={shownError ? 'order-delivery-requirement' : undefined} />
              </label>
            ) : null}
            {envio ? (
              <label>Relación con el pedido
                <input data-testid="delivery-relation" name="relation" value={relation} onChange={(e) => { setErr(''); setRelation(e.target.value); }} autoComplete="off" aria-describedby={shownError ? 'order-delivery-requirement' : undefined} />
              </label>
            ) : null}
          </>
        ) : null}

        {mode === 'cancel' ? (
          <>
            <label>Nota de cancelación
              <textarea name="note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
            </label>
            {paid ? (
              <label>Destino del pago recibido
                <select name="outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as '' | 'credito' | 'reembolso')}>
                  <option value="">Elige una opción</option>
                  <option value="credito">Crédito</option>
                  <option value="reembolso">Reembolso</option>
                </select>
              </label>
            ) : null}
          </>
        ) : null}

        {mode === 'correct' ? (
          <label>Motivo de la corrección
            <textarea name="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
          </label>
        ) : null}

        {shownError ? <p className="payErr" id="order-delivery-requirement" role="alert">{shownError}</p> : null}

        <div className="payBtns">
          <button type="button" className="btn light" onClick={close} disabled={h.busy}>Cerrar</button>
          <button
            type="button"
            className="btn"
            data-testid={mode === 'deliver' ? 'delivery-confirm' : isPayment ? 'order-payment-confirm' : undefined}
            onClick={() => void submit()}
            disabled={h.busy || Boolean(item.reloading)}
          >
            {h.busy ? 'Guardando…' : mode === 'deliver' && deliverWithBalance ? 'Entregar con saldo pendiente' : CONFIRMS[mode]}
          </button>
        </div>
      </form>
    </dialog>
  );
}
