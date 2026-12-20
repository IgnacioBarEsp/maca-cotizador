import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { ReviewProps117 } from './reviewProps117';
import { answerStyle117 } from './answerStyle117';
import { bookingStyle117 } from './bookingStyle117';
import { money117 } from '../quote/publicCard117';
import { PAYMENT_NAMES } from '../order/payments';
import { useBooking117 } from './useBooking117';
import type { BookForm117 } from '../order/bookingRules117';
import { Additions117 } from './Additions117.web';

const METHODS = ['transferencia', 'efectivo', 'deposito', 'tarjeta'] as const;
const CHANNELS = ['WhatsApp', 'Instagram', 'Mostrador', 'Teléfono'] as const;

type Option117 = { value: string; label: string };

function paymentLabel(method: BookForm117['method']): string {
  const key = method as keyof typeof PAYMENT_NAMES;
  const label = PAYMENT_NAMES[key];
  return typeof label === 'string' ? label : String(method);
}

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

function BookingPage({ children, back }: { children: ReactNode; back: () => void }) {
  return (
    <div className="answer117 book117" data-testid="book-page">
      <style>{answerStyle117 + bookingStyle117}</style>
      <div className="wrap">
        <div className="row">
          <button
            type="button"
            className="back"
            data-testid="book-back"
            onClick={back}
            aria-label="Volver"
          >
            ← Volver
          </button>
        </div>
        {children}
      </div>
    </div>
  );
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
        <h1 tabIndex={-1}>Apartar el pedido</h1>
        <div className="panel spread wrap">
          <div className="row">
            <Photo src={photo} alt={picked ?? a.name} />
            <div>
              {picked !== undefined ? <b data-testid="book-option">{picked}</b> : <><b>{a.name}</b><small>{a.size}</small></>}
              <small>{b.buyer || 'Sin cliente'}</small>
            </div>
          </div>
          <h2 id="bookTotal">{money117(calc.total)}</h2>
        </div>

        <div className="split">
          <div className="panel stack">
            <details className="adjust job">
              <summary>{b.job.trim() || 'Nombre del encargo'}</summary>
              <Field
                id="b.job"
                label="Solo para el taller (opcional)"
                value={b.job}
                onChange={(value) => edit({ job: value })}
                disabled={busy}
              />
            </details>
            <Additions117 ctx={props.ctx} a={a} extras={b.extras ?? []} busy={busy} ideas={r?.detailIdeas ?? []} onChange={(extras) => edit({ extras })} />
            {b.ship ? (
              <Field
                id="b.fee"
                label="Costo de envío · MXN"
                type="number"
                step="0.01"
                min="0"
                value={b.fee}
                onChange={(value) => edit({ fee: value })}
                disabled={busy}
              />
            ) : null}
            <h2>Entrega</h2>
            <Field
              id="b.day"
              label="Fecha"
              type="date"
              value={b.day}
              onChange={(value) => edit({ day: value })}
              disabled={busy}
            />
            <div className="chips" role="group" aria-label="Entrega">
              <button
                type="button"
                className={b.ship ? 'chip' : 'chip on'}
                aria-pressed={!b.ship}
                onClick={() => edit({ ship: false })}
                disabled={busy}
              >
                Recoge en tienda
              </button>
              <button
                type="button"
                className={b.ship ? 'chip on' : 'chip'}
                aria-pressed={b.ship}
                onClick={() => edit({ ship: true })}
                disabled={busy}
              >
                A domicilio
              </button>
            </div>

            {b.ship ? (
              <div className="stack">
                <Field
                  id="b.shift"
                  label="Turno"
                  value={b.shift}
                  onChange={(value) => edit({ shift: value })}
                  list="turnList"
                  disabled={busy}
                />
                <datalist id="turnList">
                  {shifts.map((shift, index) => (
                    <option key={`${shift}-${index}`} value={shift} />
                  ))}
                </datalist>
                {shifts.length > 0 ? (
                  <div className="row tiny">
                    {shifts.map((shift, index) => (
                      <button
                        key={`${shift}-${index}`}
                        type="button"
                        className={b.shift === shift ? 'chip on' : 'chip'}
                        onClick={() => edit({ shift })}
                        disabled={busy}
                      >
                        {shift}
                      </button>
                    ))}
                  </div>
                ) : null}

                <Field
                  id="b.dest"
                  label="Nombre del destinatario"
                  value={b.dest}
                  onChange={(value) => edit({ dest: value })}
                  disabled={busy}
                />
                <Field
                  id="b.addr"
                  label="Calle y número"
                  value={b.addr}
                  onChange={(value) => edit({ addr: value })}
                  disabled={busy}
                />
                <Field
                  id="b.zone"
                  label="Zona o colonia"
                  value={b.zone}
                  onChange={(value) => edit({ zone: value })}
                  list="zoneList"
                  disabled={busy}
                />
                <datalist id="zoneList">
                  {zones.map((zone, index) => (
                    <option key={`${zone}-${index}`} value={zone} />
                  ))}
                </datalist>
                <Field
                  id="b.details"
                  label="Referencias del domicilio"
                  value={b.details}
                  onChange={(value) => edit({ details: value })}
                  disabled={busy}
                />
                <Field
                  id="b.driver"
                  label="Quién reparte (opcional)"
                  value={b.driver}
                  onChange={(value) => edit({ driver: value })}
                  disabled={busy}
                />
                <CheckField
                  id="b.surprise"
                  label="Es sorpresa"
                  checked={b.surprise}
                  onChange={(checked) => edit({ surprise: checked })}
                  disabled={busy}
                />
              </div>
            ) : (
              <Field
                id="b.pickup"
                label="Hora de recolección"
                type="time"
                value={b.pickup}
                onChange={(value) => edit({ pickup: value })}
                disabled={busy}
              />
            )}

            <Field
              id="b.card"
              label="Mensaje de la tarjeta"
              multiline
              value={b.card}
              onChange={(value) => edit({ card: value })}
              disabled={busy}
            />
          </div>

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

            <div className="panel stack">
              <h2>Reglas de compra</h2>
              <div id="rulesNote" className="stack">
                {warnings.length === 0 && errorText.length === 0 && !calc.error ? (
                  <p>El pedido cumple las reglas de compra.</p>
                ) : (
                  <>
                    <p>Revisa antes de continuar</p>
                    {warnings.length > 0 ? (
                      <p>Puedes hacer una excepción con motivo.</p>
                    ) : null}
                  </>
                )}
                {warnings.map((warning, index) => (
                  <div className="msg warn" key={index}>
                    {warning}
                  </div>
                ))}
              </div>
              <div id="exception" hidden={warnings.length === 0}>
                <Field
                  id="b.reason"
                  label="Motivo de la excepción"
                  multiline
                  value={b.reason}
                  onChange={(value) => edit({ reason: value })}
                  disabled={busy}
                />
              </div>
              {errorText ? (
                <div id="err" role="alert" tabIndex={-1} autoFocus key={errorText}>
                  {errorText}
                </div>
              ) : (
                <div id="err" role="alert" tabIndex={-1} />
              )}
            </div>
          </div>
        </div>

        <div className="sticky actions">
          {canOrders ? (
            <button
              type="button"
              className="btn"
              data-testid="book-confirm"
              onClick={() => save()}
              disabled={busy}
              aria-busy={busy}
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span style={{ marginInlineStart: 6 }}>Confirmar pedido · {money117(calc.total)}</span>
            </button>
          ) : null}
        </div>
      </div>
    </BookingPage>
  );
}
