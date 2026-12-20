import { useEffect, useState } from 'react';
import type { ReviewProps117 } from './reviewProps117';
import { money117 } from '../quote/publicCard117';
import { PAYMENT_NAMES } from '../order/payments';
import { useBooking117 } from './useBooking117';
import type { BookForm117 } from '../order/bookingRules117';
import { Additions117 } from './Additions117.web';
import {
  BookingFooter117,
  BookingHeader117,
  BookingPage,
  CheckIcon,
  DeliveryFields117,
  RulesPanel117,
  type Option117,
} from './bookingParts117.web';

export { BookingPage };

const METHODS = ['transferencia', 'efectivo', 'deposito', 'tarjeta'] as const;
const CHANNELS = ['WhatsApp', 'Instagram', 'Mostrador', 'Teléfono'] as const;

function paymentLabel(method: BookForm117['method']): string {
  const key = method as keyof typeof PAYMENT_NAMES;
  const label = PAYMENT_NAMES[key];
  return typeof label === 'string' ? label : String(method);
}

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function Photo({ src, alt }: { src: string | null; alt: string }) {
  return (
    <div className="photo">
      {src ? <img src={src} alt={alt} /> : <span aria-hidden="true">—</span>}
    </div>
  );
}

export type FieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'date' | 'time' | 'number' | 'datetime-local';
  list?: string;
  multiline?: boolean;
  step?: string;
  min?: string;
  disabled?: boolean;
  required?: boolean;
  ariaDescribedBy?: string;
  ariaInvalid?: boolean;
  dataKey?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: 'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url';
  maxLength?: number;
  autoFocus?: boolean;
};

export function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  list,
  multiline = false,
  step,
  min,
  disabled = false,
  required = false,
  ariaDescribedBy,
  ariaInvalid = false,
  dataKey,
  placeholder,
  autoComplete,
  inputMode,
  maxLength,
  autoFocus = false,
}: FieldProps) {
  const describedBy = ariaDescribedBy;
  const invalid = ariaInvalid ? true : undefined;
  return (
    <div className="stack">
      <label htmlFor={id}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {multiline ? (
        <textarea
          id={id}
          data-k={dataKey ?? id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          rows={3}
          required={required}
          aria-required={required ? true : undefined}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          placeholder={placeholder}
          maxLength={maxLength}
          autoFocus={autoFocus}
        />
      ) : (
        <input
          id={id}
          data-k={dataKey ?? id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          list={list}
          step={step}
          min={min}
          disabled={disabled}
          required={required}
          aria-required={required ? true : undefined}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          autoFocus={autoFocus}
        />
      )}
    </div>
  );
}

export type SelectFieldProps = {
  id: string;
  label: string;
  value: string;
  options: readonly Option117[];
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function SelectField({ id, label, value, options, onChange, disabled = false }: SelectFieldProps) {
  return (
    <div className="stack">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CheckField({
  id,
  label,
  checked,
  onChange,
  disabled = false,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="check" htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
      />
      {label}
    </label>
  );
}

export function Booking117(props: ReviewProps117 & { back: () => void }) {
  const h = useBooking117(props);
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  const [confirmReverse, setConfirmReverse] = useState(false);
  const {
    a,
    r,
    b,
    calc,
    edit,
    save,
    duplicate,
    clearDuplicate,
    saved,
    reverse,
    photo,
    error,
    busy: working,
  } = h;
  // #597 · Mientras «Volver» deshace lo anotado desde el borrador, Apartar no acepta otra acción.
  const busy = working || props.fromEditor117?.leaving === true;
  const picked = props.fromEditor117?.label;

  useEffect(() => {
    if (saved && props.onOrder && props.current()) props.onOrder(saved.id);
  }, [saved, props.onOrder, props.current]);

  if (saved && props.onOrder) return null;

  if (saved) {
    const handleReverse = () => {
      if (busy) return;
      setConfirmReverse(false);
      reverse();
    };

    return (
      <BookingPage
        back={() => {
          if (busy) return;
          props.close('answered');
        }}
      >
        <div className="panel stack" data-testid="book-saved">
          <h1>Pedido guardado</h1>
          <div className="spread">
            <span>Folio</span>
            <b>{saved.folio}</b>
          </div>
          <div className="spread">
            <span>Cliente</span>
            <b>{saved.buyer}</b>
          </div>
          <div className="spread">
            <span>Ramo</span>
            <b>{saved.name}</b>
          </div>
          <div className="spread">
            <span>Entrega</span>
            <b>{saved.delivery}</b>
          </div>
          <div className="spread">
            <span>Fecha</span>
            <b>{saved.day}</b>
          </div>
          <div className="spread">
            <span>Total</span>
            <b>{money117(saved.total)}</b>
          </div>
          <div className="spread">
            <span>Pagado</span>
            <b>{money117(saved.paid)}</b>
          </div>
          <div className="spread">
            <span>Saldo</span>
            <b>{money117(saved.balance)}</b>
          </div>

          {error ? (
            <p className="msg warn" role="alert">
              {error}
            </p>
          ) : null}

          {canOrders && saved.payment !== null ? (
            confirmReverse ? (
              <div className="panel stack">
                <p className="msg warn" role="alert">
                  ¿Deshacer el pago de {money117(saved.payment.amountCents)} con {paymentLabel(saved.payment.method)} del {saved.payment.effectiveDate}? El saldo resultante será {money117(saved.balance + saved.payment.amountCents)}.
                </p>
                <div className="row">
                  <button type="button" className="btn" onClick={handleReverse} disabled={busy}>
                    Sí, deshacer pago
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setConfirmReverse(false)}
                    disabled={busy}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="btn"
                onClick={() => setConfirmReverse(true)}
                disabled={busy}
              >
                Deshacer pago
              </button>
            )
          ) : null}

          <button
            type="button"
            className="link"
            onClick={() => props.close('answered')}
            disabled={busy}
          >
            Ver cotizaciones
          </button>
        </div>
      </BookingPage>
    );
  }

  if (duplicate) {
    const handleCreateAnother = () => {
      if (busy) return;
      save(true);
    };

    const handleDuplicateBack = () => {
      if (busy) return;
      clearDuplicate();
      props.back();
    };

    return (
      <BookingPage back={props.back}>
        <div className="panel stack">
          <h1>Pedido duplicado</h1>
          <p className="msg warn" role="alert">
            Ya existe un pedido parecido. Revisa antes de crear otro.
          </p>
          <div className="spread">
            <span>Folio</span>
            <b>{duplicate.folio}</b>
          </div>
          <div className="spread">
            <span>Cliente</span>
            <b>{duplicate.buyer}</b>
          </div>
          <div className="spread">
            <span>Ramo</span>
            <b>{duplicate.name}</b>
          </div>
          <div className="spread">
            <span>Entrega</span>
            <b>{duplicate.delivery}</b>
          </div>
          <div className="spread">
            <span>Fecha</span>
            <b>{duplicate.day}</b>
          </div>
          <div className="spread">
            <span>Total</span>
            <b>{money117(duplicate.total)}</b>
          </div>

          {error ? (
            <p className="msg warn" role="alert">
              {error}
            </p>
          ) : null}

          <div className="row">
            <button
              type="button"
              className="btn"
              onClick={handleCreateAnother}
              disabled={busy}
            >
              Crear otro pedido
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleDuplicateBack}
              disabled={busy}
            >
              Volver
            </button>
          </div>
        </div>
      </BookingPage>
    );
  }

  if (!a || !r || !b || !calc) {
    return (
      <BookingPage
        back={() => {
          if (busy) return;
          props.back();
        }}
      >
        <div className="panel stack">
          {busy ? <p role="status">Cargando pedido…</p> : null}
          {error ? (
            <p className="msg warn" role="alert">
              {error}
            </p>
          ) : null}
          {!busy && !error ? (
            <p className="msg warn" role="alert">
              No se pudo cargar la información del pedido.
            </p>
          ) : null}
        </div>
      </BookingPage>
    );
  }

  const shifts = (r.delivery.shifts ?? [])
    .filter((shift) => !shift.off && !shift.replacedBy)
    .map((shift) => shift.label);

  const zones = (r.delivery.zones ?? []).map((zone) => zone.name);

  const methodOptions: Option117[] = METHODS.map((method) => ({
    value: method,
    label: paymentLabel(method as BookForm117['method']),
  }));

  const channelOptions: Option117[] = CHANNELS.map((channel) => ({
    value: channel,
    label: channel,
  }));

  const warnings = calc.warnings;
  const errorText = error;

  return (
    <BookingPage
      back={() => {
        if (busy) return;
        props.back();
      }}
    >
      <div className="stack" aria-busy={busy}>
        <BookingHeader117
          title="Apartar el pedido"
          photo={photo}
          name={a.name}
          size={a.size}
          picked={picked}
          buyer={b.buyer}
          total={calc.total}
        />

        <div className="split">
          <DeliveryFields117
            b={b}
            edit={edit}
            busy={busy}
            shifts={shifts}
            zones={zones}
            showFee
            additions={
              <Additions117
                ctx={props.ctx}
                a={a}
                extras={b.extras ?? []}
                busy={busy}
                ideas={r?.detailIdeas ?? []}
                onChange={(extras) => edit({ extras })}
              />
            }
          />

          <div className="stack">
            <div className="panel stack">
              <h2>Quién encarga</h2>
              <Field
                id="b.buyer"
                label="Nombre"
                value={b.buyer}
                onChange={(value) => edit({ buyer: value })}
                disabled={busy}
              />
              <SelectField
                id="b.channel"
                label="Canal"
                value={b.channel}
                options={channelOptions}
                onChange={(value) => edit({ channel: value as BookForm117['channel'] })}
                disabled={busy}
              />
            </div>

            <div className="panel stack">
              <h2>Pago</h2>
              <button
                type="button"
                className="btn advanceBtn"
                onClick={() => edit({ amt: centsToInput(calc.suggested) })}
                disabled={busy}
              >
                Usar {a.percent} % · {money117(calc.suggested)}
              </button>
              <Field
                id="b.amt"
                label="Anticipo recibido"
                type="number"
                step="0.01"
                min="0"
                value={b.amt}
                onChange={(value) => edit({ amt: value })}
                disabled={busy}
              />
              <SelectField
                id="b.method"
                label="Forma de pago"
                value={b.method}
                options={methodOptions}
                onChange={(value) => edit({ method: value as BookForm117['method'] })}
                disabled={busy}
              />
              <Field
                id="b.at"
                label="Fecha y hora en que se recibió"
                type="datetime-local"
                value={b.at}
                onChange={(value) => edit({ at: value })}
                disabled={busy}
              />
              <SelectField
                id="b.receivedBy"
                label="Recibió el pago"
                value={b.receivedBy ?? props.recorder ?? 'Tú'}
                options={(props.receivers ?? ['Tú']).map((receiver) => ({ value: receiver, label: receiver }))}
                onChange={(value) => edit({ receivedBy: value })}
                disabled={busy}
              />
              <small>
                Lo anota {props.recorder ?? 'la persona en sesión'}. Confirma el ingreso en caja o banco. MACA no mueve dinero.
              </small>
            </div>

            <RulesPanel117
              warnings={warnings}
              errorText={errorText}
              invalid={Boolean(calc.error)}
              reason={b.reason}
              onReason={(value) => edit({ reason: value })}
              busy={busy}
            />
          </div>
        </div>

        <BookingFooter117>
          {canOrders ? (
            <button
              type="button"
              className="btn"
              data-testid="book-confirm"
              onClick={() => save()}
              disabled={busy}
              aria-busy={busy}
            >
              <CheckIcon />
              <span style={{ marginInlineStart: 6 }}>Confirmar pedido · {money117(calc.total)}</span>
            </button>
          ) : null}
        </BookingFooter117>
      </div>
    </BookingPage>
  );
}
