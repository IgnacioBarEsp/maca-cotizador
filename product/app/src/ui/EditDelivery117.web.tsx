import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { BookForm117, Rules117 } from '../order/bookingRules117';
import { readDeliveryRules } from '../../../shared/src/domain/delivery';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import {
  BookingFooter117,
  BookingHeader117,
  BookingPage,
  CheckIcon,
  DeliveryFields117,
  RulesPanel117,
} from './bookingParts117.web';
import {
  EDIT_DELIVERY_CONFLICT_NOTICE_117,
  EDIT_DELIVERY_OFFLINE_NOTICE_117,
  EDIT_DELIVERY_PENDING_NOTICE_117,
  EDIT_DELIVERY_REJECTED_NOTICE_117,
  EDIT_DELIVERY_SAVE_ERROR_117,
  assessEditDelivery117,
  clearEditDeliveryDraft117,
  clearEditDeliveryPending117,
  editDeliveryRequest117,
  isEditDeliveryConflict117,
  readEditDeliveryAck117,
  readEditDeliveryDraft117,
  readEditDeliveryPending117,
  startEditDelivery117,
  writeEditDeliveryDraft117,
  writeEditDeliveryPending117,
  type EditDeliveryDraftScope117,
  type EditDeliveryPort117,
  type EditDeliverySaveResult117,
} from './editDelivery117';

export type EditDelivery117Props = {
  props: OrdersProps117;
  item: AgendaItem117;
  /** Optional preloaded rules for direct rendering; the connected route reads the current setting from the store. */
  rules?: Rules117;
  /** Injected save port; the connected route passes `props.editDelivery`. */
  save?: EditDeliveryPort117;
  /** Inside the orders shell, the outer `.orders117` is the only scroll owner and padding parent. */
  embedded?: boolean;
  onBack: () => void;
  onSaved: (item?: AgendaItem117) => void;
  onConflict: (current: AgendaItem117 | undefined, message: string) => void;
};

const STICKY_CUSHION_117 = 16;
const FIELD_FOCUS_SELECTOR_117 =
  'input, select, textarea, button, summary, a[href], [tabindex]:not([tabindex="-1"])';
function editDeliveryFooterRule117(tail: string, body: string): string {
  return (
    `.answer117[data-testid="edit-delivery-page"] .sticky.actions${tail},` +
    `.orders117 [data-testid="edit-delivery-page"] .sticky.actions${tail}{${body}}`
  );
}
const EDIT_DELIVERY_FOOTER_STYLE_117 =
  editDeliveryFooterRule117(
    '',
    'padding-inline:16px;' +
    'display:flex;' +
    'flex-wrap:wrap;' +
    'align-items:center;' +
    'justify-content:flex-end;' +
    'gap:8px 12px;' +
    'min-width:0;' +
    'max-width:100%;' +
    'box-sizing:border-box;',
  ) +
  editDeliveryFooterRule117(' > *', 'min-width:0;') +
  editDeliveryFooterRule117(
    ' .editDeliveryPending117',
    'flex:1 1 150px;' +
    'display:flex;' +
    'flex-wrap:wrap;' +
    'align-items:center;' +
    'gap:4px 10px;' +
    'min-width:0;' +
    'max-width:100%;',
  ) +
  editDeliveryFooterRule117(
    ' .editDeliveryPending117 p',
    'flex:1 1 120px;' +
    'margin:0;' +
    'min-width:0;' +
    'overflow-wrap:anywhere;',
  ) +
  editDeliveryFooterRule117(
    ' .editDeliveryPending117 progress',
    'flex:0 1 96px;' +
    'width:96px;' +
    'min-width:48px;' +
    'max-width:100%;' +
    'height:.5rem;',
  ) +
  editDeliveryFooterRule117(
    ' .editDeliveryPending117 small',
    'flex:1 1 100%;' +
    'min-width:0;' +
    'overflow-wrap:anywhere;',
  ) +
  editDeliveryFooterRule117(
    ' > .btn',
    'flex:0 1 auto;' +
    'min-width:0;' +
    'max-width:100%;' +
    'min-height:48px;' +
    'white-space:normal;' +
    'overflow-wrap:anywhere;' +
    'text-align:center;' +
    'line-height:1.2;',
  ) +
  editDeliveryFooterRule117(' > .btn svg', 'flex:0 0 auto;') +
  editDeliveryFooterRule117(
    ' > .btn span',
    'min-width:0;overflow-wrap:anywhere;',
  );

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function releasePreview(url: string | null): void {
  if (url === null || url === '') return;
  if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // The preview is already gone.
    }
  }
}

function EditDeliveryPage({
  embedded,
  back,
  busy,
  children,
}: {
  embedded: boolean;
  back: () => void;
  busy: boolean;
  children: ReactNode;
}) {
  if (!embedded) {
    return (
      <BookingPage back={back} testId="edit-delivery-page" busy={busy}>
        {children}
      </BookingPage>
    );
  }
  return (
    <div data-testid="edit-delivery-page">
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
  );
}

function nowOf(props: OrdersProps117): string {
  const deps = props.port.deps as { now?: () => string };
  try {
    return typeof deps.now === 'function' ? deps.now() : new Date().toISOString();
  } catch {
    return new Date().toISOString();
  }
}

export async function loadRules117(
  props: OrdersProps117,
  item: AgendaItem117,
): Promise<Rules117> {
  try {
    const store = props.port.deps.store as { getRecord?: OrdersProps117['port']['deps']['store']['getRecord'] } | undefined;
    if (store && typeof store.getRecord === 'function') {
      const rec = await store.getRecord('setting', SETTING_ID);
      if (rec !== null && !rec.deleted) {
        const delivery = readDeliveryRules(rec.fields);
        const leadHours = rec.fields.leadTimeHours;
        if (typeof leadHours === 'number' && Number.isInteger(leadHours) && leadHours >= 0) {
          return { delivery, leadHours };
        }
      }
    }
  } catch {
    // Fall through to the order's current delivery values below.
  }
  // A read-only fallback for stores without the setting yet (and isolated screens): the editor still opens with the saved data.
  const meta = item.meta as unknown as Record<string, unknown>;
  const shiftLabel = typeof meta.shift === 'string' ? meta.shift : '';
  const zoneName = typeof meta.zone === 'string' ? meta.zone : '';
  return {
    delivery: {
      shifts: shiftLabel
        ? [{
            id: item.order.shiftId || 'current117',
            label: shiftLabel,
            start: '00:00',
            end: '23:59',
            weekdays: [0, 1, 2, 3, 4, 5, 6],
          }]
        : [],
      zones: zoneName ? [{ id: 'current117', name: zoneName, suggestedCents: 0 }] : [],
      noDeliveryDates: [],
    },
    leadHours: 0,
  };
}

export function EditDelivery117({
  props,
  item,
  rules: suppliedRules,
  save: savePort,
  embedded = false,
  onBack,
  onSaved,
  onConflict,
}: EditDelivery117Props) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const saveRef = useRef(savePort);
  saveRef.current = savePort;
  const callbacksRef = useRef({ onBack, onSaved, onConflict });
  callbacksRef.current = { onBack, onSaved, onConflict };

  const [openedItem] = useState<AgendaItem117>(item);
  const scopeRef = useRef<EditDeliveryDraftScope117>({
    workshop: str((props.ctx as { data?: { workshop?: string } } | undefined)?.data?.workshop),
    session: str((props.ctx as { data?: { sessionKey?: string } } | undefined)?.data?.sessionKey),
    orderId: openedItem.order.id,
  });

  const aliveRef = useRef(true);
  const busyRef = useRef(false);
  const pendingOpRef = useRef<string | null>(null);
  const bRef = useRef<BookForm117 | null>(null);
  const rulesRef = useRef<Rules117 | null>(null);

  const [r, setR] = useState<Rules117 | null>(null);
  const [b, setB] = useState<BookForm117 | null>(null);
  const [loading, setLoading] = useState<boolean>(suppliedRules === undefined);
  const [saving, setSaving] = useState<boolean>(false);
  const [pendingOpId, setPendingOpId] = useState<string | null>(null);
  const [online, setOnline] = useState<boolean>(() => (
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  ));
  const [error, setError] = useState<string>('');
  const [errorVersion, setErrorVersion] = useState<number>(0);
  const [photo, setPhoto] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const titleFocusedRef = useRef(false);
  const ready = b !== null && r !== null;

  useEffect(() => {
    if (!ready || titleFocusedRef.current) return;
    const title = contentRef.current?.querySelector<HTMLHeadingElement>('h1');
    if (!title) return;
    titleFocusedRef.current = true;
    title.focus();
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const root = contentRef.current;
    const sticky = root?.querySelector<HTMLElement>('.sticky.actions') ?? null;
    const container = root?.closest<HTMLElement>('.orders117') ?? null;
    // Keep the sticky footer behavior; the pending notice lives in the normal flow, never as an overlay.
    if (root === null || sticky === null || container === null) return;

    const previousPadding = container.style.getPropertyValue('scroll-padding-block-end');
    const previousPriority = container.style.getPropertyPriority('scroll-padding-block-end');
    const updatePadding = (): void => {
      const height = Math.ceil(sticky.getBoundingClientRect().height);
      container.style.setProperty(
        'scroll-padding-block-end',
        `${height + STICKY_CUSHION_117}px`,
      );
    };
    updatePadding();
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updatePadding);
    resize?.observe(sticky);

    let frame: number | null = null;
    const adjustFocusedField = (target: HTMLElement): void => {
      if (!target.isConnected || document.activeElement !== target) return;
      const rect = target.getBoundingClientRect();
      const footer = sticky.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      if (rect.bottom <= footer.top || rect.top >= footer.bottom) return;
      const delta = rect.bottom - (footer.top - STICKY_CUSHION_117);
      if (delta <= 0) return;
      const max = Math.max(0, container.scrollHeight - container.clientHeight);
      const next = Math.min(container.scrollTop + delta, max);
      if (next > container.scrollTop) container.scrollTop = next;
    };
    const onFocusIn = (event: FocusEvent): void => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!root.contains(target) || sticky.contains(target)) return;
      if (!target.matches(FIELD_FOCUS_SELECTOR_117)) return;
      // Browsers without scroll-padding on Tab would leave the field under the sticky footer.
      // Scroll only the active field inside the existing .orders117 owner, never refocus it.
      adjustFocusedField(target);
      if (frame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      if (typeof requestAnimationFrame === 'function') {
        frame = requestAnimationFrame(() => {
          frame = null;
          adjustFocusedField(target);
        });
      }
    };
    container.addEventListener('focusin', onFocusIn);

    return () => {
      resize?.disconnect();
      container.removeEventListener('focusin', onFocusIn);
      if (frame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      if (previousPadding === '') {
        container.style.removeProperty('scroll-padding-block-end');
      } else {
        container.style.setProperty('scroll-padding-block-end', previousPadding, previousPriority);
      }
    };
  }, [ready]);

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

  // One queued delivery edit is followed by its real opId until the engine stores its ACK, conflict or rejection.
  useEffect(() => {
    if (pendingOpId === null) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const check = async (): Promise<void> => {
      if (cancelled || !aliveRef.current) return;
      const currentProps = propsRef.current;
      if (!currentProps.current()) return;
      const state = await readEditDeliveryAck117(currentProps, openedItem.order.id, pendingOpId);
      if (cancelled || !aliveRef.current || state.status === 'stale') return;
      if (state.status === 'pending') {
        timer = setTimeout(() => { void check(); }, 500);
        return;
      }
      clearEditDeliveryPending117(scopeRef.current);
      pendingOpRef.current = null;
      setPendingOpId(null);
      if (state.status === 'acknowledged') {
        clearEditDeliveryDraft117(scopeRef.current);
        callbacksRef.current.onSaved(undefined);
      } else if (state.status === 'conflict') {
        callbacksRef.current.onConflict(undefined, EDIT_DELIVERY_CONFLICT_NOTICE_117);
      } else {
        callbacksRef.current.onConflict(undefined, EDIT_DELIVERY_REJECTED_NOTICE_117);
      }
    };
    void check();
    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
    };
    // A fresh session snapshot or reconnection re-checks the outbox promptly; the timer covers the quiet gap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingOpId, openedItem.order.id, online, props.snapshot]);

  const begin = useCallback((rules: Rules117): void => {
    rulesRef.current = rules;
    setR(rules);
    const started = startEditDelivery117(openedItem, rules);
    const draft = readEditDeliveryDraft117(scopeRef.current);
    const form = draft === null ? started : { ...started, ...draft };
    bRef.current = form;
    setB(form);
    setError('');
    setLoading(false);
  }, [openedItem]);

  useEffect(() => {
    aliveRef.current = true;
    const resumedPending = readEditDeliveryPending117(scopeRef.current);
    if (resumedPending !== null) {
      pendingOpRef.current = resumedPending;
      setPendingOpId(resumedPending);
    }
    if (suppliedRules !== undefined) {
      begin(suppliedRules);
      return () => {
        aliveRef.current = false;
      };
    }
    const p = propsRef.current;
    if (!p.current()) {
      setLoading(false);
      setError('La sesión cambió. Vuelve a abrir el pedido.');
      return () => {
        aliveRef.current = false;
      };
    }
    void loadRules117(p, openedItem)
      .then((rules) => {
        if (!aliveRef.current) return;
        if (!propsRef.current.current()) {
          setLoading(false);
          return;
        }
        begin(rules);
      })
      .catch((cause: unknown) => {
        if (!aliveRef.current) return;
        setLoading(false);
        setError(cause instanceof Error && cause.message ? cause.message : 'No se pudieron cargar las reglas de entrega.');
      });
    return () => {
      aliveRef.current = false;
    };
    // The page is keyed by order in Orders117; the fields opened here define the base revision.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const key = openedItem.photoKey;
    const p = propsRef.current;
    if (!key || !p.current() || typeof p.photos?.preview !== 'function') {
      setPhoto(null);
      return;
    }
    let cancelled = false;
    let url: string | null = null;
    let request: Promise<string | null>;
    try {
      request = p.photos.preview(key);
    } catch {
      setPhoto(null);
      return;
    }
    void Promise.resolve(request).then(
      (next) => {
        if (cancelled || !aliveRef.current) {
          releasePreview(next ?? null);
          return;
        }
        url = next ?? null;
        setPhoto(url);
      },
      () => {
        if (!cancelled) setPhoto(null);
      },
    );
    return () => {
      cancelled = true;
      releasePreview(url);
    };
  }, [openedItem.photoKey]);

  const edit = useCallback((patch: Partial<BookForm117>): void => {
    const current = bRef.current;
    if (current === null) return;
    const next = { ...current, ...patch };
    bRef.current = next;
    setB(next);
    setError('');
    if (propsRef.current.current()) {
      writeEditDeliveryDraft117(scopeRef.current, next);
    }
  }, []);

  const back = (): void => {
    if (busyRef.current) return;
    callbacksRef.current.onBack();
  };

  const save = (): void => {
    if (busyRef.current || pendingOpRef.current !== null) return;
    const form = bRef.current;
    const rules = rulesRef.current;
    const p = propsRef.current;
    if (form === null || rules === null) {
      setError(EDIT_DELIVERY_SAVE_ERROR_117);
      setErrorVersion((value) => value + 1);
      return;
    }
    const allowed = p.canWrite ? p.canWrite('pedidos') : true;
    if (!allowed) {
      setError(NO_PEDIDOS_PERMISSION117);
      setErrorVersion((value) => value + 1);
      return;
    }
    if (!p.current()) {
      setError('La sesión cambió. Vuelve a abrir el pedido.');
      setErrorVersion((value) => value + 1);
      return;
    }
    const check = assessEditDelivery117(form, rules, nowOf(p));
    if (check.error !== '') {
      setError(check.error);
      setErrorVersion((value) => value + 1);
      return;
    }
    const port = saveRef.current;
    if (!port) {
      setError(EDIT_DELIVERY_SAVE_ERROR_117);
      setErrorVersion((value) => value + 1);
      return;
    }
    const request = editDeliveryRequest117(openedItem, form, check);
    busyRef.current = true;
    setSaving(true);
    setError('');
    void (async () => {
      try {
        const result: EditDeliverySaveResult117 | void = await port(request);
        if (!aliveRef.current) return;
        if (result === undefined) {
          setError('No se guardó tu cambio: la acción para guardar la entrega no está conectada.');
          setErrorVersion((value) => value + 1);
          return;
        }
        switch (result.status) {
          case 'pending': {
            if (typeof result.opId !== 'string' || result.opId.length === 0) {
              setError(EDIT_DELIVERY_SAVE_ERROR_117);
              setErrorVersion((value) => value + 1);
              return;
            }
            // The write is queued: keep the draft until the server ACK for this opId confirms it.
            writeEditDeliveryPending117(scopeRef.current, result.opId);
            pendingOpRef.current = result.opId;
            setPendingOpId(result.opId);
            return;
          }
          case 'saved':
            clearEditDeliveryPending117(scopeRef.current);
            clearEditDeliveryDraft117(scopeRef.current);
            callbacksRef.current.onSaved(result.item);
            return;
          case 'conflict':
            clearEditDeliveryPending117(scopeRef.current);
            callbacksRef.current.onConflict(result.current, result.message || EDIT_DELIVERY_CONFLICT_NOTICE_117);
            return;
          case 'rejected':
            clearEditDeliveryPending117(scopeRef.current);
            callbacksRef.current.onConflict(result.current, result.message || EDIT_DELIVERY_REJECTED_NOTICE_117);
            return;
          case 'error':
            if (isEditDeliveryConflict117(result.message)) {
              clearEditDeliveryPending117(scopeRef.current);
              callbacksRef.current.onConflict(undefined, result.message);
              return;
            }
            setError(result.message || EDIT_DELIVERY_SAVE_ERROR_117);
            setErrorVersion((value) => value + 1);
            return;
          default:
            setError(EDIT_DELIVERY_SAVE_ERROR_117);
            setErrorVersion((value) => value + 1);
            return;
        }
      } catch (cause) {
        if (!aliveRef.current) return;
        const latest = propsRef.current;
        const denied = latest.canWrite ? !latest.canWrite('pedidos') : false;
        if (!denied && isEditDeliveryConflict117(cause)) {
          const message = cause instanceof Error && cause.message ? cause.message : EDIT_DELIVERY_CONFLICT_NOTICE_117;
          callbacksRef.current.onConflict(undefined, message);
          return;
        }
        const message = denied
          ? NO_PEDIDOS_PERMISSION117
          : cause instanceof Error && cause.message
            ? cause.message
            : EDIT_DELIVERY_SAVE_ERROR_117;
        setError(message);
        setErrorVersion((value) => value + 1);
      } finally {
        busyRef.current = false;
        if (aliveRef.current) setSaving(false);
      }
    })();
  };

  if (b === null || r === null) {
    return (
      <EditDeliveryPage embedded={embedded} back={back} busy={saving}>
        <div className="panel stack" aria-busy={loading}>
          {loading ? <p role="status">Cargando entrega…</p> : null}
          {error ? (
            <p className="msg warn" role="alert">
              {error}
            </p>
          ) : null}
          {!loading && !error ? (
            <p className="msg warn" role="alert">
              No se pudo cargar la información de la entrega.
            </p>
          ) : null}
        </div>
      </EditDeliveryPage>
    );
  }

  let calc: ReturnType<typeof assessEditDelivery117> | null = null;
  try {
    calc = assessEditDelivery117(b, r, nowOf(props));
  } catch {
    calc = null;
  }
  if (calc === null) {
    return (
      <EditDeliveryPage embedded={embedded} back={back} busy={saving}>
        <div className="panel stack">
          <p className="msg warn" role="alert">No se pudo cargar la información de la entrega.</p>
        </div>
      </EditDeliveryPage>
    );
  }

  const shifts = (r.delivery.shifts ?? [])
    .filter((shift) => !shift.off && !shift.replacedBy)
    .map((shift) => shift.label);
  const zones = (r.delivery.zones ?? []).map((zone) => zone.name);
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  const pending = pendingOpId !== null;
  const busyFields = saving || pending;
  const showProgress = saving || pending;
  const progressNotice = pending && !online
    ? EDIT_DELIVERY_OFFLINE_NOTICE_117
    : EDIT_DELIVERY_PENDING_NOTICE_117;
  const meta = openedItem.meta as unknown as Record<string, unknown>;
  const name = openedItem.order.description.trim() || 'Ramo a medida';
  const buyer = str(meta.buyer);

  return (
    <EditDeliveryPage embedded={embedded} back={back} busy={saving}>
      <div className="stack" aria-busy={busyFields} ref={contentRef}>
        <style>{EDIT_DELIVERY_FOOTER_STYLE_117}</style>
        <BookingHeader117
          title="Editar entrega"
          photo={photo}
          name={name}
          size={openedItem.size}
          buyer={buyer}
          total={openedItem.order.totalCents}
        />

        <div className="split">
          <DeliveryFields117 b={b} edit={edit} busy={busyFields} shifts={shifts} zones={zones} />

          <div className="stack">
            <RulesPanel117
              warnings={calc.warnings}
              errorText={error}
              invalid={Boolean(calc.error)}
              reason={b.reason}
              onReason={(value) => edit({ reason: value })}
              busy={busyFields}
              errorVersion={errorVersion}
            />
          </div>
        </div>

        <BookingFooter117>
          {showProgress ? (
            <div
              className="editDeliveryPending117"
              role="status"
              aria-live="polite"
              aria-atomic="true"
              data-testid="edit-delivery-pending"
            >
              <p>{progressNotice}</p>
              <progress aria-label="Guardando entrega" aria-valuetext={progressNotice} />
              <small>Puedes volver: el borrador se conserva hasta confirmar el guardado.</small>
            </div>
          ) : null}
          {canOrders ? (
            <button
              type="button"
              className="btn"
              data-testid="edit-delivery-save"
              onClick={() => save()}
              disabled={busyFields}
              aria-busy={busyFields}
            >
              <CheckIcon />
              <span style={{ marginInlineStart: 6 }}>Guardar entrega</span>
            </button>
          ) : null}
        </BookingFooter117>
      </div>
    </EditDeliveryPage>
  );
}
