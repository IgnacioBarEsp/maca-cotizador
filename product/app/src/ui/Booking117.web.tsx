import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import type { ReviewProps117 } from './reviewProps117';
import { money117 } from '../quote/publicCard117';
import { PAYMENT_NAMES } from '../order/payments';
import { useBooking117 } from './useBooking117';
import { ModalDialog117 } from './modalDialog117';
import type { BookForm117 } from '../order/bookingRules117';
import { Additions117 } from './Additions117.web';
import {
  BookingPage,
  RulesPanel117,
  type Option117,
} from './bookingParts117.web';
import {
  BOOKING_CHANNELS_118,
  bookingChannelForClientChannel118,
  clientChannelFromBooking118,
  clientChannelLabel118,
  clientPhoneRequired118,
  monthDays118,
  newClientError118,
  shiftMonth118,
} from '../order/booking118';
import { localDate } from '../../../shared/src/domain/quote';
import { completePhone } from '../quote/phone';
import { searchClients, type ClientRecord } from '../quote/repository';
import type { ClientChannel } from '../../../shared/src/domain/quote';

export { BookingPage };

const METHODS = ['transferencia', 'efectivo', 'deposito', 'tarjeta'] as const;

function paymentLabel(method: BookForm117['method']): string {
  const key = method as keyof typeof PAYMENT_NAMES;
  const label = PAYMENT_NAMES[key];
  return typeof label === 'string' ? label : String(method);
}

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

function RowIcon118({ name }: { name: 'when' | 'delivery' | 'card' | 'pay' }) {
  const paths: Record<typeof name, ReactNode> = {
    when: <><rect x="3" y="5" width="14" height="12" rx="2" /><path d="M7 3v4M13 3v4M3 9h14" /></>,
    delivery: <><path d="M3 7h9v7H3zM12 9h3l2 2v3h-5z" /><circle cx="6" cy="15" r="1.5" /><circle cx="14" cy="15" r="1.5" /></>,
    card: <><rect x="4" y="3" width="12" height="14" rx="2" /><path d="M7 7h6M7 10h6M7 13h4" /></>,
    pay: <><rect x="3" y="6" width="14" height="10" rx="2" /><path d="M3 10h14M14 13h1" /></>,
  };
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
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

function BField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  disabled = false,
  required = false,
  invalid = false,
  describedBy,
  placeholder,
  autoComplete,
  inputMode,
  step,
  min,
  multiline = false,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'date' | 'time' | 'number' | 'datetime-local' | 'tel';
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: FieldProps['inputMode'];
  step?: string;
  min?: string;
  multiline?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="b118-field">
      <label htmlFor={id}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
        {children}
      </label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          rows={3}
          required={required}
          aria-required={required ? true : undefined}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          required={required}
          aria-required={required ? true : undefined}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          step={step}
          min={min}
        />
      )}
    </div>
  );
}

function fmtDay118(day: string, withYear = false): string {
  const date = new Date(`${day}T12:00:00`);
  if (!Number.isFinite(date.getTime())) return day;
  return date.toLocaleDateString('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

function cap118(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function monthTitle118(monthKey: string): string {
  const date = new Date(Number(monthKey.slice(0, 4)) || 1970, (Number(monthKey.slice(5, 7)) || 1) - 1, 1, 12);
  return cap118(date.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }));
}

function focusField118(field: string | null): void {
  if (!field || typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
  const idMap: Record<string, string> = {
    day: 'b.day', hour: 'b.hour', pickup: 'b.hour', zone: 'b.zone', addr: 'b.addr', dest: 'b.dest',
    phone: 'b.phone', buyer: 'b.buyer', amt: 'b.amt', at: 'b.at', fee: 'b.fee', reason: 'b.reason',
  };
  const id = idMap[field] ?? field;
  const node = document.querySelector<HTMLElement>(`[id="${id}"]`);
  if (node && typeof node.focus === 'function') {
    try { node.focus(); } catch { /* Sin DOM enfocable. */ }
  }
}

function fieldById118(dialog: HTMLDialogElement, id: string): HTMLElement | null {
  for (const tag of ['input', 'textarea', 'select', 'button'] as const) {
    const found = Array.from(dialog.querySelectorAll<HTMLElement>(tag)).find((node) => node.id === id && !(node as HTMLButtonElement).disabled);
    if (found) return found;
  }
  return null;
}

export function Booking117(props: ReviewProps117 & { back: () => void }) {
  const h = useBooking117(props);
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  const [confirmReverse, setConfirmReverse] = useState(false);
  const [clientOpen, setClientOpen] = useState(false);
  const [clientMode, setClientMode] = useState<'existente' | 'nueva'>('existente');
  const [clientQuery, setClientQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newChannel, setNewChannel] = useState<ClientChannel>('whatsapp');
  const [clientError, setClientError] = useState('');
  const [clientMatch, setClientMatch] = useState<ClientRecord | null>(null);
  const [clientSaving, setClientSaving] = useState(false);
  const [sheet, setSheet] = useState<'when' | 'delivery' | 'card' | 'pay' | null>(null);
  const sheetTriggerRef = useRef<HTMLElement | null>(null);
  const [month, setMonth] = useState('');
  const errorVersionRef = useRef(0);
  const {
    a,
    r,
    b,
    calc,
    edit,
    save,
    duplicate,
    clearDuplicate,
    createClientForBooking,
    saved,
    reverse,
    clients,
    orderDays,
    orderHours,
    error,
    busy: working,
  } = h;
  // #597 · Mientras «Volver» deshace lo anotado desde el borrador, Apartar no acepta otra acción.
  const busy = working || props.fromEditor117?.leaving === true;
  const picked = props.fromEditor117?.label;

  useEffect(() => {
    if (saved && props.onOrder && props.current()) props.onOrder(saved.id);
  }, [saved, props.onOrder, props.current]);

  useEffect(() => {
    if (!error) return;
    const field = calc?.errorField ?? null;
    const target = field === 'buyer' ? 'client' : field && ['day', 'hour', 'pickup'].includes(field)
      ? 'when'
      : field && ['zone', 'fee', 'addr', 'dest', 'phone', 'details', 'driver'].includes(field)
        ? 'delivery'
        : field && ['amt', 'at', 'method', 'receivedBy', 'fee'].includes(field)
          ? 'pay'
          : null;
    if (target === 'client') setClientOpen(true);
    else if (target !== null) setSheet(target);
    errorVersionRef.current += 1;
    const timer = setTimeout(() => focusField118(field), 0);
    return () => clearTimeout(timer);
  }, [error, calc?.errorField]);

  useEffect(() => {
    if (clientOpen) setClientError('');
  }, [clientOpen]);

  const today = localDate(new Date());
  const monthKey = month || (b?.day ? b.day.slice(0, 7) : today.slice(0, 7));
  const days = useMemo(() => monthDays118(monthKey), [monthKey]);
  const start = new Date(Number(monthKey.slice(0, 4)) || 1970, (Number(monthKey.slice(5, 7)) || 1) - 1, 1, 12);
  const startCol = (start.getDay() + 6) % 7;
  const cells: Array<{ key: string; day: number } | null> = Array.from({ length: 42 }, () => null);
  for (const entry of days) {
    const index = startCol + entry.day - 1;
    if (index >= 0 && index < 42) cells[index] = entry;
  }

  const filteredClients = useMemo(
    () => searchClients(clients.filter((client) => client.binnedAt117 === undefined), clientQuery).slice(0, 60),
    [clients, clientQuery],
  );

  const onCalendarKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'))
      .filter((button) => button.hasAttribute('data-day') && !button.disabled);
    const current = buttons.indexOf((typeof document !== 'undefined' ? document.activeElement : null) as HTMLButtonElement);
    if (current < 0) return;
    let next = current;
    if (event.key === 'ArrowLeft') next = current - 1;
    else if (event.key === 'ArrowRight') next = current + 1;
    else if (event.key === 'ArrowUp') next = current - 7;
    else if (event.key === 'ArrowDown') next = current + 7;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    next = Math.max(0, Math.min(buttons.length - 1, next));
    if (next === current) return;
    event.preventDefault();
    buttons[next]?.focus();
  };

  if (saved && props.onOrder) return null;

  if (saved) {
    const handleReverse = () => {
      if (busy) return;
      setConfirmReverse(false);
      reverse();
    };

    return (
      <BookingPage
        surface118
        back={() => {
          if (busy) return;
          props.close('answered');
        }}
      >
        <div className="b118-paper b118-saved" data-testid="book-saved">
          <h1>Pedido guardado</h1>
          <div className="b118-summary">
            <div className="row"><span>Folio</span><b>{saved.folio}</b></div>
            <div className="row"><span>Cliente</span><b>{saved.buyer}</b></div>
            <div className="row"><span>Ramo</span><b>{saved.name}</b></div>
            <div className="row"><span>Entrega</span><b>{saved.delivery}</b></div>
            <div className="row"><span>Fecha</span><b>{saved.day}</b></div>
            <div className="row"><span>Total</span><b>{money117(saved.total)}</b></div>
            <div className="row"><span>Pagado</span><b>{money117(saved.paid)}</b></div>
            <div className="row"><span>Saldo</span><b>{money117(saved.balance)}</b></div>
          </div>

          {error ? <p className="b118-err" role="alert">{error}</p> : null}

          {canOrders && saved.payment !== null ? (
            confirmReverse ? (
              <div className="b118-paper b118-sec">
                <p className="b118-err" role="alert">
                  ¿Deshacer el pago de {money117(saved.payment.amountCents)} con {paymentLabel(saved.payment.method)} del {saved.payment.effectiveDate}? El saldo resultante será {money117(saved.balance + saved.payment.amountCents)}.
                </p>
                <div className="b118-choices">
                  <button type="button" className="b118-primary" onClick={handleReverse} disabled={busy}>
                    Sí, deshacer pago
                  </button>
                  <button type="button" className="b118-secondary" onClick={() => setConfirmReverse(false)} disabled={busy}>
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="b118-secondary" onClick={() => setConfirmReverse(true)} disabled={busy}>
                Deshacer pago
              </button>
            )
          ) : null}

          <button type="button" className="b118-secondary" onClick={() => props.close('answered')} disabled={busy}>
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
      <BookingPage surface118 back={props.back}>
        <div className="b118-paper b118-saved">
          <h1>Pedido duplicado</h1>
          <p className="b118-err" role="alert">
            Ya existe un pedido parecido. Revisa antes de crear otro.
          </p>
          <div className="b118-summary">
            <div className="row"><span>Folio</span><b>{duplicate.folio}</b></div>
            <div className="row"><span>Cliente</span><b>{duplicate.buyer}</b></div>
            <div className="row"><span>Ramo</span><b>{duplicate.name}</b></div>
            <div className="row"><span>Entrega</span><b>{duplicate.delivery}</b></div>
            <div className="row"><span>Fecha</span><b>{duplicate.day}</b></div>
            <div className="row"><span>Total</span><b>{money117(duplicate.total)}</b></div>
          </div>

          {error ? <p className="b118-err" role="alert">{error}</p> : null}

          <div className="b118-choices">
            <button type="button" className="b118-primary" onClick={handleCreateAnother} disabled={busy}>
              Crear otro pedido
            </button>
            <button type="button" className="b118-secondary" onClick={handleDuplicateBack} disabled={busy}>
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
        surface118
        back={() => {
          if (busy) return;
          props.back();
        }}
      >
        <div className="b118-paper b118-sec">
          {busy ? <p role="status">Cargando pedido…</p> : null}
          {error ? <p className="b118-err" role="alert">{error}</p> : null}
          {!busy && !error ? (
            <p className="b118-err" role="alert">
              No se pudo cargar la información del pedido.
            </p>
          ) : null}
        </div>
      </BookingPage>
    );
  }

  const zones = r.delivery.zones ?? [];
  const methodOptions: Option117[] = METHODS.map((method) => ({
    value: method,
    label: paymentLabel(method as BookForm117['method']),
  }));
  const channelOptions: Option117[] = BOOKING_CHANNELS_118.map((entry) => ({
    value: entry.value,
    label: entry.label,
  }));
  const rawChannel = (b.clientChannel ?? clientChannelFromBooking118(b.channel)) as ClientChannel;
  const currentChannel = BOOKING_CHANNELS_118.some((entry) => entry.value === rawChannel)
    ? rawChannel
    : clientChannelFromBooking118(b.channel);
  const warnings = calc.warnings;
  const errorText = error;
  const hourValue = b.hour !== undefined ? b.hour : (b.ship ? '' : b.pickup);
  const hourError = Boolean(error && calc.errorField === 'hour');
  const hourCount = b.day && hourValue.trim()
    ? (orderHours[`${b.day}T${hourValue.trim()}`] ?? 0)
    : 0;
  const errorsAt = (...fields: string[]) => Boolean(error && calc.errorField && fields.includes(calc.errorField));
  const errText = (fields: string[]) => errorsAt(...fields) ? (
    <p className="b118-err" id="b118-field-error">{error}</p>
  ) : null;
  const dayDisabled = (key: string) => key < today || (b.ship && r.delivery.noDeliveryDates.includes(key));
  const selectDay = (key: string) => {
    if (busy || dayDisabled(key)) return;
    edit({ day: key });
    setMonth(key.slice(0, 7));
  };
  const changeHour = (value: string) => {
    if (b.ship) edit({ hour: value, shift: value });
    else edit({ hour: value, pickup: value });
  };
  const changeZone = (name: string) => {
    const zone = zones.find((entry) => entry.name === name);
    edit({ zone: name, ...(zone ? { fee: centsToInput(zone.suggestedCents) } : {}) });
  };
  const setPay = (amount: string) => edit({ amt: amount });
  const chooseClient = (client: ClientRecord) => {
    edit({
      buyer: client.name,
      clientId: client.id,
      clientChannel: client.channel,
      channel: bookingChannelForClientChannel118(client.channel),
      phone: client.phone ?? '',
    });
    setClientOpen(false);
  };
  const saveNewClient = async () => {
    if (clientSaving) return;
    const input = { name: newName, phone: newPhone, channel: newChannel };
    const validation = newClientError118(input);
    if (validation) {
      setClientError(validation);
      return;
    }
    const phone = completePhone(newPhone);
    const match = phone ? clients.find((client) => client.binnedAt117 === undefined && client.phone && completePhone(client.phone) === phone) : undefined;
    if (match) {
      setClientMatch(match);
      setClientError(`Ya existe una clienta con ese teléfono: ${match.name}.`);
      return;
    }
    setClientMatch(null);
    setClientError('');
    setClientSaving(true);
    try {
      const result = await createClientForBooking({ name: newName.trim(), phone: newPhone.trim(), channel: newChannel });
      if (result.status === 'saved') {
        edit({
          buyer: newName.trim(),
          clientId: result.id,
          clientChannel: newChannel,
          channel: bookingChannelForClientChannel118(newChannel),
          phone: newPhone.trim(),
        });
        setClientOpen(false);
      } else if (result.status === 'duplicate') {
        setClientMatch(result.client);
        setClientError(`Ya existe una clienta con ese teléfono: ${result.client.name}.`);
      } else {
        setClientError(result.message);
      }
    } finally {
      setClientSaving(false);
    }
  };

  return (
    <BookingPage
      surface118
      back={() => {
        if (busy) return;
        props.back();
      }}
    >
      <div className="b118-wrap stack" aria-busy={busy}>
        <header className="b118-head">
          <h1 className="b118-h1">Apartar pedido</h1>
          <p className="b118-ramo">{a.name}{a.size ? ` · ${a.size}` : ''}</p>
          {picked !== undefined ? <p className="b118-picked" data-testid="book-option">{picked}</p> : null}
          <div className="b118-para">
            <span className="b118-para-hole" aria-hidden="true" />
            <span className="b118-para-label">Para</span>
            <b>{b.buyer || 'Sin clienta'}</b>
            <select
              id="b.channel"
              className="b118-channel-select"
              aria-label="Canal de la clienta"
              value={currentChannel}
              onChange={(event) => {
                const channel = event.target.value as ClientChannel;
                edit({ clientChannel: channel, channel: bookingChannelForClientChannel118(channel) });
              }}
              disabled={busy}
            >
              {channelOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={(event) => { if (!busy) { sheetTriggerRef.current = event.currentTarget; setSheet(null); setClientOpen(true); } }}
              disabled={busy}
              aria-haspopup="dialog"
              data-testid="book-client-open"
            >
              Cambiar
            </button>
          </div>
        </header>

        <section className="b118-tabla" aria-label="Entrega y pago">
          <span className="b118-clip" aria-hidden="true" />
          <div className="b118-rows">
            <button type="button" className="b118-frow b118-row-when" data-testid="book-row-when" aria-haspopup="dialog" onClick={(event) => { if (!busy) { sheetTriggerRef.current = event.currentTarget; setSheet('when'); } }} disabled={busy}>
              <span className="b118-fi" aria-hidden="true"><RowIcon118 name="when" /></span>
              <span className="b118-fgrow">
                <span className="b118-flbl">Cuándo</span>
                <span className="b118-fval">{b.day ? `${fmtDay118(b.day)} · ${hourValue.trim() ? hourValue.trim() : 'sin hora'}` : 'Elige el día y la hora'}</span>
                {errorsAt('day', 'hour', 'pickup') ? <span className="b118-row-err">{error}</span> : null}
              </span>
              <span className="b118-chev" aria-hidden="true">›</span>
            </button>
            <button type="button" className="b118-frow b118-row-delivery" data-testid="book-row-delivery" aria-haspopup="dialog" onClick={(event) => { if (!busy) { sheetTriggerRef.current = event.currentTarget; setSheet('delivery'); } }} disabled={busy}>
              <span className="b118-fi" aria-hidden="true"><RowIcon118 name="delivery" /></span>
              <span className="b118-fgrow">
                <span className="b118-flbl">Entrega</span>
                <span className="b118-fval">
                  {!b.ship ? 'Recoge en tienda' : `A domicilio${b.zone ? ` · ${b.zone}` : ' · falta zona'}${b.addr.trim() ? ` · ${b.addr.trim()}` : ''}${b.dest.trim() ? ` · recibe ${b.dest.trim()}` : ''}${calc.fee > 0 ? ` · ${money117(calc.fee)}` : ''}`}
                </span>
                {errorsAt('zone', 'fee', 'addr', 'dest', 'phone') ? <span className="b118-row-err">{error}</span> : null}
              </span>
              <span className="b118-chev" aria-hidden="true">›</span>
            </button>
            <button type="button" className="b118-frow b118-row-card" data-testid="book-row-card" aria-haspopup="dialog" onClick={(event) => { if (!busy) { sheetTriggerRef.current = event.currentTarget; setSheet('card'); } }} disabled={busy}>
              <span className="b118-fi" aria-hidden="true"><RowIcon118 name="card" /></span>
              <span className="b118-fgrow">
                <span className="b118-flbl">Dedicatoria</span>
                <span className="b118-fval">{b.card.trim() ? `«${b.card.trim()}»` : 'Sin dedicatoria'}</span>
              </span>
              <span className="b118-chev" aria-hidden="true">›</span>
            </button>
            <button type="button" className="b118-frow b118-row-pay" data-testid="book-row-pay" aria-haspopup="dialog" onClick={(event) => { if (!busy) { sheetTriggerRef.current = event.currentTarget; setSheet('pay'); } }} disabled={busy}>
              <span className="b118-fi" aria-hidden="true"><RowIcon118 name="pay" /></span>
              <span className="b118-fgrow">
                <span className="b118-flbl">Pago inicial</span>
                <span className="b118-fval">
                  {calc.amount > 0
                    ? `${calc.suggested > 0 && calc.amount === calc.suggested ? `Anticipo del ${a.percent} %` : calc.amount === calc.total ? 'Paga todo' : 'Otro importe'} · ${money117(calc.amount)}`
                    : 'Sin pago inicial'}
                </span>
                {errorsAt('amt', 'at') ? <span className="b118-row-err">{error}</span> : null}
              </span>
              <span className="b118-chev" aria-hidden="true">›</span>
            </button>
          </div>
        </section>

        <div className="b118-foot" data-testid="book-foot">
          <div className="b118-foot-inner">
            <div className="b118-summary">
              <span>{calc.fee > 0 ? 'Precio con envío' : 'Precio'}</span>
              <b id="bookTotal">{money117(calc.total)}</b>
              <small>{calc.amount > 0 ? `Anticipo ${money117(calc.amount)} · faltará ${money117(Math.max(0, calc.total - calc.amount))}` : 'Sin pago inicial'}</small>
            </div>
            {error && sheet === null && !clientOpen ? <p className="b118-err" role="alert">{error}</p> : null}
            {canOrders ? (
              <button
                type="button"
                className={`b118-primary${calc.error ? ' b118-pending' : ''}`}
                data-testid="book-confirm"
                onClick={() => save()}
                disabled={busy}
                aria-busy={busy}
              >
                <span>{calc.amount > 0 ? `Apartar con ${money117(calc.amount)}` : 'Apartar sin pago inicial'}</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {sheet === 'when' ? (
        <ModalDialog117
          className="b118-dialog b118-sheet"
          labelledBy="b118-when-sheet-title"
          testId="book-sheet-when"
          onEscape={() => setSheet(null)}
          canEscape={() => !busy}
          returnFocusTo={sheetTriggerRef.current}
          initialFocus={(dialog) => {
            const days = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'))
              .filter((button) => button.hasAttribute('data-day') && !button.disabled);
            return days.find((button) => button.getAttribute('aria-pressed') === 'true') ?? days[0] ?? null;
          }}
        >
          <div className="b118-sheet-body">
            <div className="b118-sheet-head">
              <h2 id="b118-when-sheet-title">¿Cuándo se entrega?</h2>
              <button type="button" className="b118-close" onClick={() => { if (!busy) setSheet(null); }} disabled={busy}>Cerrar</button>
            </div>
            <div className="b118-cal" role="group" aria-label="Calendario de entregas">
              <div className="b118-cal-head">
                <button
                  type="button"
                  aria-label="Mes anterior"
                  disabled={busy || monthKey <= today.slice(0, 7)}
                  onClick={() => setMonth(shiftMonth118(monthKey, -1))}
                >
                  ‹
                </button>
                <h3 aria-live="polite">{monthTitle118(monthKey)}</h3>
                <button
                  type="button"
                  aria-label="Mes siguiente"
                  disabled={busy}
                  onClick={() => setMonth(shiftMonth118(monthKey, 1))}
                >
                  ›
                </button>
              </div>
              <div className="b118-cal-grid" aria-hidden="true">
                {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((label) => (
                  <span className="b118-cal-wd" key={label}>{label}</span>
                ))}
              </div>
              <div className="b118-cal-grid" onKeyDown={onCalendarKeyDown}>
                {cells.map((cell, index) => {
                  if (!cell) return <span key={`empty-${index}`} className="b118-cal-empty" aria-hidden="true" />;
                  const count = orderDays[cell.key] ?? 0;
                  const disabled = dayDisabled(cell.key);
                  const label = `${fmtDay118(cell.key, true)}, ${count === 1 ? '1 pedido' : `${count} pedidos`}`;
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      className={`b118-cal-day${cell.key === today ? ' today' : ''}`}
                      aria-label={label}
                      aria-pressed={b.day === cell.key}
                      aria-current={cell.key === today ? 'date' : undefined}
                      disabled={busy || disabled}
                      onClick={() => selectDay(cell.key)}
                      data-day={cell.key}
                    >
                      <span>{cell.day}</span>
                      {count > 0 ? (
                        <span className="dots" aria-hidden="true">
                          {Array.from({ length: Math.min(count, 3) }, (_, dot) => <i key={dot} />)}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="b118-fields">
              <BField
                id="b.day"
                label="Fecha de entrega"
                type="date"
                value={b.day}
                onChange={(value) => { edit({ day: value }); if (value) setMonth(value.slice(0, 7)); }}
                disabled={busy}
                required
                invalid={errorsAt('day')}
                describedBy={errorsAt('day') ? 'b118-field-error' : undefined}
              />
              <div className="b118-field">
                <label htmlFor="b.hour">Hora acordada <small>opcional · 24 horas</small></label>
                <input
                  id="b.hour"
                  type="text"
                  inputMode="decimal"
                  value={hourValue}
                  onChange={(event) => changeHour(event.target.value)}
                  disabled={busy}
                  placeholder="16:00"
                  autoComplete="off"
                  aria-invalid={hourError ? true : undefined}
                  aria-describedby={hourError ? 'b118-field-error' : 'b118-hour-hint'}
                />
                <small id="b118-hour-hint">
                  {hourCount > 0
                    ? `Ya hay ${hourCount === 1 ? '1 entrega' : `${hourCount} entregas`} a esa hora.`
                    : 'De 7:00 a 21:00; déjala vacía si no hay hora.'}
                </small>
              </div>
              {errText(['day', 'hour', 'pickup'])}
            </div>
            <div className="b118-sheet-foot">
              <button type="button" className="b118-primary" data-testid="book-when-done" onClick={() => { if (!busy) setSheet(null); }} disabled={busy}>Listo</button>
            </div>
          </div>
        </ModalDialog117>
      ) : null}

      {sheet === 'delivery' ? (
        <ModalDialog117
          className="b118-dialog b118-sheet"
          labelledBy="b118-delivery-sheet-title"
          testId="book-sheet-delivery"
          onEscape={() => setSheet(null)}
          canEscape={() => !busy}
          returnFocusTo={sheetTriggerRef.current}
          initialFocus={(dialog) => {
            const choices = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'))
              .filter((button) => !button.disabled && button.hasAttribute('aria-pressed'));
            return choices.find((button) => button.getAttribute('aria-pressed') === 'true') ?? choices[0] ?? null;
          }}
        >
          <div className="b118-sheet-body">
            <div className="b118-sheet-head">
              <h2 id="b118-delivery-sheet-title">Entrega</h2>
              <button type="button" className="b118-close" onClick={() => { if (!busy) setSheet(null); }} disabled={busy}>Cerrar</button>
            </div>
            <div className="b118-choices" role="group" aria-label="Entrega">
              <button
                type="button"
                className="b118-choice"
                aria-pressed={!b.ship}
                onClick={() => edit({ ship: false })}
                disabled={busy}
              >
                Recoge en tienda
              </button>
              <button
                type="button"
                className="b118-choice"
                aria-pressed={b.ship}
                onClick={() => edit({ ship: true })}
                disabled={busy}
              >
                A domicilio
              </button>
            </div>
            <div className="b118-fields">
              {b.ship ? (
                <>
                  {zones.length > 0 ? (
                    <div className="b118-field">
                      <label htmlFor="b.zone">Zona o colonia</label>
                      <select
                        id="b.zone"
                        value={b.zone}
                        onChange={(event) => changeZone(event.target.value)}
                        disabled={busy}
                        aria-invalid={errorsAt('zone') ? true : undefined}
                        aria-describedby={errorsAt('zone') ? 'b118-field-error' : undefined}
                      >
                        <option value="">Elige una zona</option>
                        {zones.map((zone) => (
                          <option key={zone.id} value={zone.name}>
                            {zone.name} · {money117(zone.suggestedCents)}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <BField
                      id="b.zone"
                      label="Zona o colonia"
                      value={b.zone}
                      onChange={(value) => edit({ zone: value })}
                      disabled={busy}
                      required
                      invalid={errorsAt('zone')}
                      describedBy={errorsAt('zone') ? 'b118-field-error' : undefined}
                    />
                  )}
                  <BField
                    id="b.fee"
                    label="Costo de envío · MXN"
                    type="number"
                    step="0.01"
                    min="0"
                    value={b.fee}
                    onChange={(value) => edit({ fee: value })}
                    disabled={busy}
                    invalid={errorsAt('fee')}
                    describedBy={errorsAt('fee') ? 'b118-field-error' : undefined}
                  />
                  <BField
                    id="b.addr"
                    label="Calle y número"
                    value={b.addr}
                    onChange={(value) => edit({ addr: value })}
                    disabled={busy}
                    required
                    invalid={errorsAt('addr')}
                    describedBy={errorsAt('addr') ? 'b118-field-error' : undefined}
                  />
                  <BField
                    id="b.dest"
                    label="Nombre del destinatario"
                    value={b.dest}
                    onChange={(value) => edit({ dest: value })}
                    disabled={busy}
                    required
                    invalid={errorsAt('dest')}
                    describedBy={errorsAt('dest') ? 'b118-field-error' : undefined}
                  />
                  <BField
                    id="b.phone"
                    label="Teléfono de quien recibe (opcional)"
                    type="tel"
                    inputMode="tel"
                    value={b.phone ?? ''}
                    onChange={(value) => edit({ phone: value })}
                    disabled={busy}
                    invalid={errorsAt('phone')}
                    describedBy={errorsAt('phone') ? 'b118-field-error' : undefined}
                    autoComplete="off"
                  />
                  <BField
                    id="b.details"
                    label="Referencias del domicilio"
                    value={b.details}
                    onChange={(value) => edit({ details: value })}
                    disabled={busy}
                  />
                  <BField
                    id="b.driver"
                    label="Quién reparte (opcional)"
                    value={b.driver}
                    onChange={(value) => edit({ driver: value })}
                    disabled={busy}
                  />
                  <label className="b118-check" htmlFor="b.surprise">
                    <input
                      id="b.surprise"
                      type="checkbox"
                      checked={b.surprise}
                      onChange={(event) => edit({ surprise: event.target.checked })}
                      disabled={busy}
                    />
                    Es sorpresa
                  </label>
                </>
              ) : (
                <p className="b118-hint">Recoge en tienda a la hora acordada.</p>
              )}
              {errText(['zone', 'fee', 'addr', 'dest', 'phone'])}
            </div>
            <details className="b118-more">
              <summary>Adicionales y notas del taller</summary>
              <div className="b118-fields">
                <BField
                  id="b.job"
                  label="Nombre del encargo"
                  value={b.job}
                  onChange={(value) => edit({ job: value })}
                  disabled={busy}
                />
                <Additions117
                  ctx={props.ctx}
                  a={a}
                  extras={b.extras ?? []}
                  busy={busy}
                  ideas={r?.detailIdeas ?? []}
                  onChange={(extras) => edit({ extras })}
                />
              </div>
            </details>
            <div className="b118-sheet-foot">
              <button type="button" className="b118-primary" data-testid="book-delivery-done" onClick={() => { if (!busy) setSheet(null); }} disabled={busy}>Listo</button>
            </div>
          </div>
        </ModalDialog117>
      ) : null}

      {sheet === 'card' ? (
        <ModalDialog117
          className="b118-dialog b118-sheet"
          labelledBy="b118-card-sheet-title"
          testId="book-sheet-card"
          onEscape={() => setSheet(null)}
          canEscape={() => !busy}
          returnFocusTo={sheetTriggerRef.current}
          initialFocus={(dialog) => fieldById118(dialog, 'b.card')}
        >
          <div className="b118-sheet-body">
            <div className="b118-sheet-head">
              <h2 id="b118-card-sheet-title">Dedicatoria</h2>
              <button type="button" className="b118-close" onClick={() => { if (!busy) setSheet(null); }} disabled={busy}>Cerrar</button>
            </div>
            <div className="b118-fields">
              <BField
                id="b.card"
                label="Mensaje de la tarjeta"
                multiline
                value={b.card}
                onChange={(value) => edit({ card: value })}
                disabled={busy}
                placeholder="Sin dedicatoria"
              />
            </div>
            <div className="b118-sheet-foot">
              <button type="button" className="b118-primary" data-testid="book-card-done" onClick={() => { if (!busy) setSheet(null); }} disabled={busy}>Listo</button>
            </div>
          </div>
        </ModalDialog117>
      ) : null}

      {sheet === 'pay' ? (
        <ModalDialog117
          className="b118-dialog b118-sheet"
          labelledBy="b118-pay-sheet-title"
          testId="book-sheet-pay"
          onEscape={() => setSheet(null)}
          canEscape={() => !busy}
          returnFocusTo={sheetTriggerRef.current}
          initialFocus={(dialog) => fieldById118(dialog, 'b.amt') ?? Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'))
            .find((button) => !button.disabled && button.getAttribute('aria-pressed') === 'true') ?? null}
        >
          <div className="b118-sheet-body">
            <div className="b118-sheet-head">
              <h2 id="b118-pay-sheet-title">Pago inicial</h2>
              <button type="button" className="b118-close" onClick={() => { if (!busy) setSheet(null); }} disabled={busy}>Cerrar</button>
            </div>
            <div className="b118-choices" role="group" aria-label="Pago inicial">
              <button
                type="button"
                className="b118-choice"
                aria-pressed={calc.amount === calc.suggested && calc.suggested > 0}
                onClick={() => setPay(centsToInput(calc.suggested))}
                disabled={busy}
              >
                Anticipo {a.percent} % · {money117(calc.suggested)}
              </button>
              <button
                type="button"
                className="b118-choice"
                aria-pressed={calc.amount === calc.total && calc.total > 0}
                onClick={() => setPay(centsToInput(calc.total))}
                disabled={busy}
              >
                Todo · {money117(calc.total)}
              </button>
              <button
                type="button"
                className="b118-choice"
                aria-pressed={calc.amount === 0}
                onClick={() => setPay('0')}
                disabled={busy}
              >
                Sin pago inicial
              </button>
            </div>
            <div className="b118-fields">
              <BField
                id="b.amt"
                label="Anticipo recibido"
                type="number"
                step="0.01"
                min="0"
                value={b.amt}
                onChange={(value) => edit({ amt: value })}
                disabled={busy}
                invalid={errorsAt('amt', 'at')}
                describedBy={errorsAt('amt', 'at') ? 'b118-field-error' : undefined}
              />
              <div className="b118-field">
                <label htmlFor="b.method">Forma de pago</label>
                <select
                  id="b.method"
                  value={b.method}
                  onChange={(event) => edit({ method: event.target.value as BookForm117['method'] })}
                  disabled={busy}
                >
                  {methodOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <BField
                id="b.at"
                label="Fecha y hora en que se recibió"
                type="datetime-local"
                value={b.at}
                onChange={(value) => edit({ at: value })}
                disabled={busy}
                invalid={errorsAt('amt', 'at')}
                describedBy={errorsAt('amt', 'at') ? 'b118-field-error' : undefined}
              />
              <div className="b118-field">
                <label htmlFor="b.receivedBy">Recibió el pago</label>
                <select
                  id="b.receivedBy"
                  value={b.receivedBy ?? props.recorder ?? 'Tú'}
                  onChange={(event) => edit({ receivedBy: event.target.value })}
                  disabled={busy}
                >
                  {(props.receivers ?? ['Tú']).map((receiver) => (
                    <option key={receiver} value={receiver}>{receiver}</option>
                  ))}
                </select>
              </div>
              <small>
                Lo anota {props.recorder ?? 'la persona en sesión'}. Confirma el ingreso en caja o banco. MACA no mueve dinero.
              </small>
              {errText(['amt', 'at', 'fee'])}
            </div>
            <div className="b118-paper b118-rules">
              <RulesPanel117
                warnings={warnings}
                errorText={errorText}
                invalid={Boolean(calc.error)}
                reason={b.reason}
                onReason={(value) => edit({ reason: value })}
                busy={busy}
                errorVersion={errorVersionRef.current}
              />
            </div>
            <div className="b118-sheet-foot">
              <button type="button" className="b118-primary" data-testid="book-pay-done" onClick={() => { if (!busy) setSheet(null); }} disabled={busy}>Listo</button>
            </div>
          </div>
        </ModalDialog117>
      ) : null}

      {clientOpen ? (
        <ModalDialog117
          className="b118-dialog"
          labelledBy="b118-client-dialog-title"
          testId="book-client-dialog"
          onEscape={() => setClientOpen(false)}
          canEscape={() => !busy}
          returnFocusTo={sheetTriggerRef.current}
          initialFocus={(dialog) => fieldById118(dialog, clientMode === 'existente' ? 'b118-client-search' : 'b118-new-name')}
        >
          <div className="b118-dialog-body">
            <div className="b118-dialog-head">
              <h2 id="b118-client-dialog-title">Clienta</h2>
              <button type="button" className="b118-close" onClick={() => setClientOpen(false)} disabled={busy}>Cerrar</button>
            </div>
            <div className="b118-choices" role="group" aria-label="Clienta">
              <button type="button" className="b118-choice" aria-pressed={clientMode === 'existente'} onClick={() => { setClientMode('existente'); setClientError(''); setClientMatch(null); }}>
                Existente
              </button>
              <button type="button" className="b118-choice" aria-pressed={clientMode === 'nueva'} onClick={() => { setClientMode('nueva'); setClientError(''); setClientMatch(null); }}>
                Nueva
              </button>
            </div>
            {clientMode === 'existente' ? (
              <>
                <div className="b118-field">
                  <label htmlFor="b118-client-search">Buscar clienta</label>
                  <input
                    id="b118-client-search"
                    type="search"
                    value={clientQuery}
                    onChange={(event) => setClientQuery(event.target.value)}
                    placeholder="Nombre o teléfono"
                    autoComplete="off"
                  />
                </div>
                <div className="b118-client-list">
                  {filteredClients.length === 0 ? (
                    <p className="b118-hint">No encontramos esa clienta. Puedes crearla en «Nueva».</p>
                  ) : filteredClients.map((client) => (
                    <button
                      key={client.id}
                      type="button"
                      className="b118-client-row"
                      aria-pressed={b.buyer === client.name}
                      onClick={() => chooseClient(client)}
                      data-testid={`book-client-${client.id}`}
                    >
                      <b>{client.name}</b>
                      <small>{client.phone ?? 'Sin teléfono'} · {clientChannelLabel118(client.channel)}</small>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="b118-fields">
                <BField
                  id="b118-new-name"
                  label="Nombre"
                  value={newName}
                  onChange={(value) => { setNewName(value); setClientError(''); setClientMatch(null); }}
                  required
                />
                <div className="b118-field">
                  <label>Canal</label>
                  <div className="b118-choices" role="group" aria-label="Canal de la clienta">
                    {BOOKING_CHANNELS_118.map((entry) => (
                      <button
                        key={entry.value}
                        type="button"
                        className="b118-choice"
                        aria-pressed={newChannel === entry.value}
                        onClick={() => { setNewChannel(entry.value); setClientError(''); setClientMatch(null); }}
                      >
                        {entry.label}
                      </button>
                    ))}
                  </div>
                </div>
                <BField
                  id="b118-new-phone"
                  label={`Teléfono${clientPhoneRequired118(newChannel) ? ' (obligatorio)' : ' (opcional)'}`}
                  type="tel"
                  inputMode="tel"
                  value={newPhone}
                  onChange={(value) => { setNewPhone(value); setClientError(''); setClientMatch(null); }}
                  required={clientPhoneRequired118(newChannel)}
                  invalid={Boolean(clientError)}
                  describedBy={clientError ? 'b118-client-error' : undefined}
                  autoComplete="off"
                />
                <small>
                  {clientPhoneRequired118(newChannel)
                    ? `Es obligatorio por ${clientChannelLabel118(newChannel)}.`
                    : `Opcional por ${clientChannelLabel118(newChannel)}.`}
                </small>
                {clientError ? <p className="b118-err" id="b118-client-error" role="alert">{clientError}</p> : null}
                {clientMatch ? (
                  <button type="button" className="b118-secondary" onClick={() => chooseClient(clientMatch)}>
                    Usar la ficha de {clientMatch.name}
                  </button>
                ) : null}
                <button type="button" className="b118-primary" onClick={() => { void saveNewClient(); }} disabled={busy || clientSaving} aria-busy={clientSaving} data-testid="book-new-client-save">
                  {clientSaving ? 'Guardando clienta…' : 'Guardar clienta y usar'}
                </button>
              </div>
            )}
          </div>
        </ModalDialog117>
      ) : null}
    </BookingPage>
  );
}
