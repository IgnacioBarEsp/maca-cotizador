import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { money117 } from '../quote/publicCard117';
import type { BookForm117 } from '../order/bookingRules117';
import { answerStyle117 } from './answerStyle117';
import { bookingStyle117 } from './bookingStyle117';
import { ordersStyle118 } from './ordersStyle118';

const METHODS = ['transferencia', 'efectivo', 'deposito', 'tarjeta'] as const;
const CHANNELS = ['WhatsApp', 'Instagram', 'Mostrador', 'Teléfono'] as const;

export type Option117 = { value: string; label: string };

export function BookingPage({
  children,
  back,
  testId = 'book-page',
  busy = false,
  surface118 = false,
}: {
  children: ReactNode;
  back: () => void;
  testId?: string;
  busy?: boolean;
  surface118?: boolean;
}) {
  return (
    <div className={`answer117 book117${surface118 ? ' orders118' : ''}`} data-testid={testId}>
      <style>{answerStyle117 + bookingStyle117 + (surface118 ? ordersStyle118 : '')}</style>
      <div className="wrap">
        <div className="row">
          <button
            type="button"
            className="back"
            data-testid="book-back"
            onClick={() => {
              if (busy) return;
              back();
            }}
            aria-label="Volver"
            disabled={busy}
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
  maxLength?: number;
  disabled?: boolean;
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
  maxLength,
  disabled = false,
}: FieldProps) {
  return (
    <div className="stack">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          rows={3}
          maxLength={maxLength}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          list={list}
          step={step}
          min={min}
          maxLength={maxLength}
          disabled={disabled}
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

export type BookingHeaderProps117 = {
  title: string;
  photo: string | null;
  name: string;
  size?: string;
  picked?: string;
  buyer: string;
  total: number;
};

/** The v1.17 header shared by Apartar and Editar entrega. */
export function BookingHeader117({ title, photo, name, size, picked, buyer, total }: BookingHeaderProps117) {
  return (
    <>
      <h1 tabIndex={-1}>{title}</h1>
      <div className="panel spread wrap">
        <div className="row">
          <Photo src={photo} alt={picked ?? name} />
          <div>
            {picked !== undefined ? (
              <b data-testid="book-option">{picked}</b>
            ) : (
              <>
                <b>{name}</b>
                <small>{size}</small>
              </>
            )}
            <small>{buyer || 'Sin cliente'}</small>
          </div>
        </div>
        <h2 id="bookTotal">{money117(total)}</h2>
      </div>
    </>
  );
}

export type DeliveryFieldsProps117 = {
  b: BookForm117;
  edit: (patch: Partial<BookForm117>) => void;
  busy: boolean;
  shifts: readonly string[];
  zones: readonly string[];
  /** Apartar's extra panels before «Entrega». Editar entrega leaves the scope frozen and omits them. */
  additions?: ReactNode;
  showFee?: boolean;
};

/** The delivery inputs shared by Apartar and Editar entrega (same ids, labels, order and styles). */
export function DeliveryFields117({
  b,
  edit,
  busy,
  shifts,
  zones,
  additions,
  showFee = false,
}: DeliveryFieldsProps117) {
  return (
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
      {additions}
      {showFee && b.ship ? (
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
  );
}

export type RulesPanelProps117 = {
  warnings: readonly string[];
  errorText: string;
  invalid: boolean;
  reason: string;
  onReason: (value: string) => void;
  busy: boolean;
  /** Changes on every failed save so a repeated missing reason still receives focus. */
  errorVersion?: number;
};

/** «Reglas de compra» shared by Apartar and Editar entrega, with an accessible warning announcer. */
export function RulesPanel117({
  warnings,
  errorText,
  invalid,
  reason,
  onReason,
  busy,
  errorVersion = 0,
}: RulesPanelProps117) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const focusReason = errorText.includes('motivo de la excepción');

  useEffect(() => {
    if (!focusReason) return;
    panelRef.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus();
  }, [focusReason, errorText, errorVersion]);

  return (
    <div className="panel stack" ref={panelRef}>
      <h2>Reglas de compra</h2>
      <div id="rulesNote" className="stack" role="status" aria-live="polite" aria-atomic="false">
        {warnings.length === 0 && errorText.length === 0 && !invalid ? (
          <p>El pedido cumple las reglas de compra.</p>
        ) : (
          <>
            <p>Revisa antes de continuar</p>
            {warnings.length > 0 ? <p>Puedes hacer una excepción con motivo.</p> : null}
          </>
        )}
        {warnings.map((warning, index) => (
          <div className="msg warn" key={`${warning}-${index}`}>
            {warning}
          </div>
        ))}
      </div>
      <div id="exception" hidden={warnings.length === 0}>
        <Field
          id="b.reason"
          label="Motivo de la excepción"
          multiline
          value={reason}
          onChange={onReason}
          disabled={busy}
        />
      </div>
      {errorText ? (
        <div id="err" role="alert" tabIndex={-1} autoFocus={!focusReason} key={`${errorText}-${errorVersion}`}>
          {errorText}
        </div>
      ) : (
        <div id="err" role="alert" tabIndex={-1} />
      )}
    </div>
  );
}

export function BookingFooter117({ children }: { children: ReactNode }) {
  return <div className="sticky actions">{children}</div>;
}

export function CheckIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export { METHODS, CHANNELS };
