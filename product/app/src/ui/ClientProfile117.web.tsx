import type { ClientRecord } from '../quote/repository';
import type { OrderRecord } from '../order/repository';
import type { Payment } from '../order/payments';
import { openClientContact } from '../platform/clientContact';
import { completePhone } from '../quote/phone';
import { channels117, clientInstagram117, clientPortrait117, type ClientProfileIntent118, type ClientsProps117, type PortraitUndo117 } from '../quote/clientTypes117';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { mxn117 } from './budgetPanel117';
import { formatMoney } from '../catalog/format';
import type { DraftRow117 } from '../quote/listDrafts117';
import { ClubPanel117, type ClubPanelProps117 } from './ClubPanel117.web';
import { registrarFilaGestos118 } from './gestosWeb118';
import { hayDomGestos118 } from './gestosAdaptadores118';
import { crearSpecCotizacionFicha118, crearSpecPedidoFicha118 } from './gestosFilas118';
import { useAppLocked117 } from './appLock117';
import {
  clientCreditCents,
  clientFacts,
  clientInitials,
  deliveryShort,
  isLiveOrder,
  nextLiveOrder,
  orderDueCents,
  orderState,
  quoteStateText,
  shortName,
  clientToday,
} from './clientV118';

const canOrder = (order: OrderRecord): boolean => {
  const fields: unknown = order.fields;
  return typeof fields === 'object' && fields !== null && typeof (fields as Record<string, unknown>)['booking117'] === 'string';
};

const newest = <T extends { createdAt: string }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export function ClientProfile117({ client, props, back, edit, club, toBin, photoUndo, onPhotoUndone, focusHeading, onHeadingFocused, aggregateClientIds, reunification, inSplit = false, profileIntent, onProfileIntentHandled }: { client: ClientRecord; props: ClientsProps117; back: () => void; edit: () => void; club?: Omit<ClubPanelProps117, 'openOrder' | 'canOpen'> | undefined; toBin?: () => void; photoUndo?: PortraitUndo117; onPhotoUndone?: () => void; focusHeading?: boolean; onHeadingFocused?: () => void; aggregateClientIds?: readonly string[]; reunification?: ReactNode; inSplit?: boolean; profileIntent?: ClientProfileIntent118 | null; onProfileIntentHandled?: (token: number) => void }) {
  const writers = process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED === 'true';
  const appLocked = useAppLocked117();
  const [paired, setPaired] = useState<DraftRow117[] | null>(null);
  const [pairedState, setPairedState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [undoBusy, setUndoBusy] = useState(false);
  const [undoError, setUndoError] = useState('');
  const [undoDone, setUndoDone] = useState(false);
  const [undoResolved, setUndoResolved] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const startDialogRef = useRef<HTMLDialogElement>(null);
  const actionsDialogRef = useRef<HTMLDialogElement>(null);
  const contactRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const actionsRef = useRef<HTMLButtonElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const restoredRef = useRef<HTMLParagraphElement>(null);
  const undoErrorRef = useRef<HTMLParagraphElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const alive = useRef(true);
  const handledIntentRef = useRef(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!profileIntent) return;
    if (profileIntent.clientId !== client.id) return;
    if (handledIntentRef.current === profileIntent.token) return;
    const sessionLive = typeof props.people.current === 'function' ? props.people.current() : false;
    if (appLocked || !sessionLive) {
      onProfileIntentHandled?.(profileIntent.token);
      return;
    }
    handledIntentRef.current = profileIntent.token;
    const dialog = profileIntent.kind === 'start' ? startDialogRef.current : dialogRef.current;
    if (dialog && !dialog.open) {
      try { dialog.showModal?.(); } catch { /* Sin showModal en pruebas mínimas. */ }
    }
    onProfileIntentHandled?.(profileIntent.token);
  }, [profileIntent, client.id, appLocked, props.people, onProfileIntentHandled]);
  useEffect(() => {
    if (!appLocked) return;
    for (const ref of [dialogRef, startDialogRef, actionsDialogRef]) {
      const dialog = ref.current;
      if (dialog?.open) dialog.close?.();
    }
  }, [appLocked]);
  useEffect(() => { if (photoUndo) { setUndoResolved(false); undoRef.current?.focus?.(); } }, [photoUndo]);
  useEffect(() => {
    if (!writers || !undoResolved) return;
    const target = undoDone ? restoredRef.current : undoError ? undoErrorRef.current : null;
    if (!target) return;
    try { target.focus({ preventScroll: true }); } catch { target.focus?.(); }
    const rect = typeof target.getBoundingClientRect === 'function' ? target.getBoundingClientRect() : null;
    const viewport = typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : null;
    if (rect && viewport !== null && (rect.top < 0 || rect.bottom > viewport)) target.scrollIntoView?.({ block: 'nearest' });
  }, [undoDone, undoError, undoResolved, writers]);
  useEffect(() => {
    if (!focusHeading) return;
    if (photoUndo || club?.status || club?.club?.notice) { onHeadingFocused?.(); return; }
    const heading = headingRef.current;
    if (!heading) return;
    try { heading.focus({ preventScroll: true }); } catch { heading.focus?.(); }
    onHeadingFocused?.();
  }, [focusHeading]);
  useEffect(() => {
    let live = true;
    setPaired(null);
    setPairedState('loading');
    props.people.paired().then((rows) => {
      if (!live) return;
      if (rows === null) {
        setPairedState('error');
        return;
      }
      setPaired(rows.filter((row) => row.clientId === client.id));
      setPairedState('ready');
    }).catch(() => {
      if (live) setPairedState('error');
    });
    return () => { live = false; };
  }, [props.people, client.id]);
  const pedidosFichaRef = useRef(props.people.orders);
  pedidosFichaRef.current = props.people.orders;
  const cotizacionesFichaRef = useRef(props.people.quotes);
  cotizacionesFichaRef.current = props.people.quotes;
  const abrirPedidoRef = useRef(props.order);
  abrirPedidoRef.current = props.order;
  const abrirRegistroRef = useRef(props.openRecord);
  abrirRegistroRef.current = props.openRecord;
  const clienteActualIdRef = useRef(client.id);
  useEffect(() => {
    if (!hayDomGestos118()) return;
    const spec = crearSpecPedidoFicha118({
      pedidoDe: (el) => {
        const id = el.getAttribute('data-order-id') ?? '';
        if (!id) return null;
        const pedido = pedidosFichaRef.current.find((item) => item.id === id);
        if (!pedido || !canOrder(pedido)) return null;
        return {
          id: pedido.id,
          titulo: pedido.description || pedido.folio,
          resumen: `${pedido.folio} · ${orderState(pedido, clientToday()).word}`,
        };
      },
      puede: () => typeof abrirRegistroRef.current === 'function' || typeof abrirPedidoRef.current === 'function',
      abrirPedido: (pedido) => {
        const port = abrirRegistroRef.current;
        if (port) port({ kind: 'order', id: pedido.id });
        else abrirPedidoRef.current?.(pedido.id);
      },
    });
    const specCotizacion = crearSpecCotizacionFicha118({
      cotizacionDe: (el) => {
        const id = el.getAttribute('data-quote-id') ?? '';
        if (!id) return null;
        const cotizacion = cotizacionesFichaRef.current.find((item) => item.id === id);
        if (!cotizacion) return null;
        const pedido = pedidosFichaRef.current.find((item) => item.quoteId === cotizacion.id);
        return {
          id: cotizacion.id,
          titulo: cotizacion.title || 'Ramo a medida',
          resumen: `${deliveryShort(cotizacion.createdAt, clientToday())} · ${quoteStateText(cotizacion, pedido, clientToday())}`,
        };
      },
      puede: () => typeof abrirRegistroRef.current === 'function',
      abrirCotizacion: (cotizacion) => {
        abrirRegistroRef.current?.({ kind: 'quote', id: cotizacion.id, clientId: clienteActualIdRef.current });
      },
    });
    const desregistrar = registrarFilaGestos118(spec);
    const desregistrarCotizacion = registrarFilaGestos118(specCotizacion);
    return () => { desregistrar(); desregistrarCotizacion(); };
  }, []);

  const current = props.people.clients.find((item) => item.id === client.id);
  if (current === undefined) return null;
  const currentId = current.id;
  clienteActualIdRef.current = currentId;
  const initialsText = clientInitials(current.name);
  const aggregateIds = aggregateClientIds && aggregateClientIds.length > 0
    ? new Set([current.id, ...aggregateClientIds])
    : null;
  const belongsToProfile = (clientId: string | null): boolean => (
    aggregateIds === null ? clientId === current.id : clientId !== null && aggregateIds.has(clientId)
  );
  const orders = newest(props.people.orders.filter((order) => belongsToProfile(order.clientId) && !order.practice));
  const quotes = newest(props.people.quotes.filter((quote) => belongsToProfile(quote.clientId)));
  const liveSession = props.people.current();
  const canShowBalance = liveSession && props.people.payments !== undefined;
  const payments: readonly Payment[] = canShowBalance ? props.people.payments ?? [] : [];
  const today = clientToday();
  const now = orders.filter(isLiveOrder).sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate) || a.createdAt.localeCompare(b.createdAt));
  const past = orders.filter((order) => !isLiveOrder(order)).sort((a, b) => b.deliveryDate.localeCompare(a.deliveryDate) || b.createdAt.localeCompare(a.createdAt));
  const next = nextLiveOrder(orders, today);
  const credit = canShowBalance ? clientCreditCents(orders, payments) : 0;
  const facts = clientFacts(orders, quotes, payments);
  const start = props.start;
  const openOrder = (id: string) => {
    if (props.openRecord) { props.openRecord({ kind: 'order', id }); return; }
    props.order?.(id);
  };
  const openOrderAvailable = Boolean(props.openRecord || props.order);
  const portrait = writers ? clientPortrait117(current) : null;
  const instagramHandle = clientInstagram117(current);
  const contactPhone = current.phone === null ? null : completePhone(current.phone);
  const canCall = contactPhone !== null;
  const canWhatsApp = contactPhone !== null && current.channel === 'whatsapp';
  const canInstagram = writers && current.channel === 'instagram' && instagramHandle !== null;
  const returnToContact = () => {
    const opener = contactRef.current;
    if (opener?.isConnected) opener.focus();
  };
  const closeStart = () => {
    const dialog = startDialogRef.current;
    if (dialog?.open) dialog.close();
    const opener = startRef.current;
    if (opener?.isConnected) opener.focus();
  };
  const closeContact = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    returnToContact();
  };
  const closeActions = () => {
    const dialog = actionsDialogRef.current;
    if (dialog?.open) dialog.close();
    try { actionsRef.current?.focus(); } catch { actionsRef.current?.focus?.(); }
  };
  const openActions = () => {
    const dialog = actionsDialogRef.current;
    try { if (dialog && !dialog.open) dialog.showModal(); } catch { /* Sin showModal en pruebas. */ }
  };
  const contact = (action: 'call' | 'write' | 'instagram') => {
    if (action === 'instagram') {
      if (!writers || !canInstagram || instagramHandle === null) return;
      closeContact();
      void openClientContact('instagram', instagramHandle).catch(() => { returnToContact(); });
      return;
    }
    if (contactPhone === null) return;
    if (action === 'write' && current.channel !== 'whatsapp') return;
    closeContact();
    void openClientContact(action, contactPhone).catch(() => { returnToContact(); });
  };
  async function undoPortrait() {
    if (!writers || undoBusy || !photoUndo) return;
    if (!props.people.current()) { setUndoError('La ficha ya no está disponible. Cierra y vuelve a abrirla.'); return; }
    setUndoBusy(true);
    setUndoError('');
    setUndoDone(false);
    try {
      const input = { ...photoUndo.base, portrait117: photoUndo.photo };
      const result = await props.people.save(currentId, input, photoUndo.base);
      if (!alive.current) return;
      if (!props.people.current()) {
        setUndoError('La ficha ya no está disponible. Cierra y vuelve a abrirla.');
        setUndoResolved(true);
        onPhotoUndone?.();
        return;
      }
      if (result.status === 'saved') {
        setUndoDone(true);
        setUndoResolved(true);
        onPhotoUndone?.();
        return;
      }
      if (result.status === 'conflict') {
        setUndoError('No se recuperó la foto: la ficha cambió mientras tanto.');
        setUndoResolved(true);
        onPhotoUndone?.();
        return;
      }
      if (result.status === 'duplicate') {
        setUndoError('No se recuperó la foto: el teléfono ya está en otra ficha.');
        setUndoResolved(true);
        onPhotoUndone?.();
        return;
      }
      setUndoError('No se pudo recuperar la foto. Inténtalo de nuevo.');
    } catch {
      if (alive.current) setUndoError('No se pudo recuperar la foto. Inténtalo de nuevo.');
    } finally {
      if (alive.current) setUndoBusy(false);
    }
  }

  const renderOrder = (order: OrderRecord) => {
    const state = orderState(order, today);
    const due = canShowBalance ? orderDueCents(order, payments) : 0;
    const open = openOrderAvailable && canOrder(order);
    const date = deliveryShort(order.deliveryDate || order.createdAt, today);
    const label = `${order.description}, ${date}, ${state.word}${due > 0 ? `, resta ${formatMoney(due)}` : ''}`;
    const body = (
      <>
        <span className="k2-ph k2-ph-empty" aria-hidden="true" />
        <span className="k2-mid">
          <span className="k2-name">{order.description}</span>
          <small>{order.modality === 'envio' ? 'A domicilio' : 'En tienda'} · <span className={`k2-st k2-${state.token}`} data-k2st>{state.word}</span></small>
          <small className="k2-folio">{order.folio}</small>
        </span>
        <span className="k2-end">
          <span className={`k2-when${state.late ? ' late' : ''}`}>{date}</span>
          {due > 0 ? <small className="k2-due">Resta <b>{formatMoney(due)}</b></small> : canShowBalance && order.state !== 'cancelado' ? <small className="k2-paid">Pagado</small> : null}
        </span>
      </>
    );
    return open ? (
      <button key={order.id} type="button" className="k2-row k2-o" data-testid="client-order-row" data-order-id={order.id} aria-label={label} onClick={() => openOrder(order.id)}>
        {body}
      </button>
    ) : (
      <div key={order.id} className="k2-row k2-o k2-static" data-testid="client-order-row" data-order-id={order.id} aria-label={label}>
        {body}
      </div>
    );
  };

  const renderQuote = (quote: typeof quotes[number]) => {
    const order = orders.find((item) => item.quoteId === quote.id);
    const status = quoteStateText(quote, order, today);
    const price = quote.finalPriceCents;
    const label = `${quote.title}, ${deliveryShort(quote.createdAt, today)}, ${status}${price != null ? `, ${formatMoney(price)}` : ''}`;
    const body = (
      <>
        <span className="k2-mid">
          <span className="k2-name">{quote.title}</span>
          <small>{status}</small>
        </span>
        <span className="k2-end">
          {price != null ? <span className="k2-price">{formatMoney(price)}</span> : null}
          <small>{deliveryShort(quote.createdAt, today)}</small>
        </span>
      </>
    );
    return props.openRecord ? (
      <button
        key={quote.id}
        type="button"
        className="k2-row k2-o"
        data-testid="client-quote-row"
        data-quote-id={quote.id}
        aria-label={label}
        onClick={() => props.openRecord?.({ kind: 'quote', id: quote.id, clientId: currentId })}
      >
        {body}
      </button>
    ) : (
      <div key={quote.id} className="k2-row k2-o k2-static" data-testid="client-quote-row" data-quote-id={quote.id} aria-label={label}>
        {body}
      </div>
    );
  };

  const pendingPaired = pairedState === 'ready' && paired !== null ? paired : [];
  const quoteCount = quotes.length + pendingPaired.length;

  return (
    <div className={`stack k2-profile${inSplit ? ' in-split' : ''}`} data-testid="client-profile" data-client-id={currentId} data-workshop-screen="ClientProfile117">
      <div className="k2-head">
        <div className="k2-headTop">
          {!inSplit ? <button type="button" className="k2-back" data-testid="client-back" onClick={back}>Volver</button> : <button type="button" className="k2-back k2-hidden" tabIndex={-1} aria-hidden="true" data-testid="client-back" onClick={back}>Volver</button>}
          <div className="k2-headActions">
            <button type="button" className="k2-edit" data-testid="client-edit" onClick={edit}>Editar</button>
            {toBin ? <button ref={actionsRef} type="button" className="k2-more" data-testid="client-actions" aria-label="Acciones de la clienta" onClick={openActions}>?</button> : null}
          </div>
        </div>
        <div className="k2-id">
          <span className={`k2-face big${portrait ? ' has-photo' : ''}`} data-testid={portrait ? 'client-portrait' : undefined} aria-hidden={portrait ? undefined : true}>
            {portrait ? <img src={portrait} alt={`Foto de ${current.name}`} /> : <span className="k2-ini">{initialsText}</span>}
            <svg className="k2-ring" viewBox="0 0 44 44" aria-hidden="true"><path d="M22.4 3.1c10.7.2 18.7 8.7 18.4 19.1-.3 10.3-8.8 18.7-19.2 18.5C11.2 40.5 3 32 3.3 21.6 3.6 11.4 12.1 2.9 22.4 3.1Z" /></svg>
          </span>
          <div className="k2-hd">
            <h1 ref={headingRef} tabIndex={-1}>{current.name}</h1>
            <p className="k2-sub">{current.phone ?? 'Sin teléfono'} · {channels117[current.channel] ?? current.channel}</p>
          </div>
        </div>
      </div>

      <p className="k2-facts">{facts}</p>
      {credit > 0 ? (
        <p className="k2-credit">
          <span>Saldo a favor</span>
          <b>{formatMoney(credit)}</b>
          <small>Lo pagó en un pedido cancelado.</small>
        </p>
      ) : null}
      {liveSession && current.notes && current.notes.trim() ? <p className="k2-note"><span className="k2-lbl">Nota interna</span>{current.notes}</p> : null}
      <div className="k2-acts">
        {start !== undefined ? (
          <button ref={startRef} type="button" className="btn k2-primary" data-testid="client-start" onClick={() => startDialogRef.current?.showModal()}>Cotizar para {shortName(current.name) || 'ella'}</button>
        ) : null}
        <button ref={contactRef} type="button" className="btn light k2-contact" data-testid="client-contact" onClick={() => dialogRef.current?.showModal()}>Contactar</button>
      </div>

      {writers && photoUndo && !undoResolved ? (
        <div className="photoUndoNotice" role="status" data-testid="client-photo-undo-notice">
          <span>Foto retirada.</span>
          <button ref={undoRef} type="button" className="link" data-testid="client-photo-undo" disabled={undoBusy} onClick={() => void undoPortrait()}>Deshacer</button>
        </div>
      ) : null}
      {writers && undoDone ? <p ref={restoredRef} tabIndex={-1} className="msg" role="status" data-testid="client-photo-restored">Foto recuperada.</p> : null}
      {writers && undoError ? <p ref={undoErrorRef} tabIndex={-1} className="msg warn" role="alert" data-testid="client-photo-undo-error">{undoError}</p> : null}

      <dialog ref={dialogRef} className="clientDialog" aria-label={`Contactar a ${current.name}`} style={{ maxHeight: '80vh', overflowY: 'auto', padding: '1rem' }} onCancel={(event) => { event.preventDefault(); closeContact(); }}>
        <h2>Contactar a {current.name}</h2>
        <div className="actions">
          <button type="button" className="btn light" disabled={!canWhatsApp} onClick={() => contact('write')}>WhatsApp</button>
          <button type="button" className="btn light" disabled={!canInstagram} onClick={() => contact('instagram')}>Instagram</button>
          <button type="button" className="btn light" disabled={!canCall} onClick={() => contact('call')}>Llamada</button>
          <button type="button" className="btn light" onClick={closeContact}>Cerrar</button>
        </div>
      </dialog>

      {start !== undefined ? (
        <dialog ref={startDialogRef} className="clientDialog" aria-label={`Cotizar para ${current.name}`} style={{ maxHeight: '80vh', overflowY: 'auto', padding: '1rem' }} onCancel={(event) => { event.preventDefault(); closeStart(); }}>
          <h2>Cotizar para {current.name}</h2>
          <div className="actions">
            {(props.people.models as readonly { id: string; sizeId: string | null; name: string; price: number }[]).map((m) => (
              <button key={`${m.id}-${m.sizeId ?? ''}`} type="button" className="btn light" data-testid="client-model" onClick={() => { closeStart(); start(current.id, { id: m.id, sizeId: m.sizeId }); }}>{m.name} · {mxn117(m.price)}</button>
            ))}
            <button type="button" className="btn light" data-testid="client-blank" onClick={() => { closeStart(); start(current.id); }}>Desde cero</button>
            <button type="button" className="btn light" onClick={closeStart}>Cerrar</button>
          </div>
        </dialog>
      ) : null}

      {toBin ? (
        <dialog ref={actionsDialogRef} className="clientDialog k2-actionsDialog" aria-label="Acciones de la clienta" onCancel={(event) => { event.preventDefault(); closeActions(); }}>
          <div className="k2-actionsBody">
            <div className="k2-actionsWho">
              <span className={`k2-face${portrait ? ' has-photo' : ''}`} aria-hidden="true">
                {portrait ? <img src={portrait} alt="" /> : <span className="k2-ini">{initialsText}</span>}
                <svg className="k2-ring" viewBox="0 0 44 44" aria-hidden="true"><path d="M22.4 3.1c10.7.2 18.7 8.7 18.4 19.1-.3 10.3-8.8 18.7-19.2 18.5C11.2 40.5 3 32 3.3 21.6 3.6 11.4 12.1 2.9 22.4 3.1Z" /></svg>
              </span>
              <div>
                <small>{current.phone ?? 'Sin teléfono'}{current.channel ? ` · ${channels117[current.channel] ?? current.channel}` : ''}</small>
                {next ? (
                  <small className={orderState(next, today).late ? 'k11-tarde' : ''}>
                    {orderState(next, today).late ? 'Atrasado · ' : 'Entrega '}{deliveryShort(next.deliveryDate, today)}
                    {orderDueCents(next, canShowBalance ? payments : []) > 0 && canShowBalance ? ` · Resta ${formatMoney(orderDueCents(next, payments))}` : canShowBalance ? ' · Pagado' : ''}
                  </small>
                ) : <small>Sin pedidos en curso</small>}
                {club?.club && club.club.count > 0 ? <small>Club Florece · {club.club.count} de 8</small> : null}
              </div>
            </div>
            <button type="button" className="link k2-binAction" data-testid="client-bin" onClick={() => { closeActions(); toBin(); }}>Mover a la papelera</button>
            <button type="button" className="btn light" onClick={closeActions}>Cerrar</button>
          </div>
        </dialog>
      ) : null}

      {club === undefined ? null : (
        <ClubPanel117
          {...club}
          openOrder={openOrder}
          canOpen={(id) => {
            const order = props.people.orders.find((item) => item.id === id);
            return order !== undefined && canOrder(order);
          }}
        />
      )}

      {reunification ?? null}

      <section className="k2-sec" aria-labelledby={`k2-po-${currentId}`}>
        <h2 id={`k2-po-${currentId}`}>Pedidos · {orders.length}</h2>
        {now.length ? <div className="k2-list">{now.map(renderOrder)}</div> : null}
        {past.length ? (
          <>
            {now.length ? <h3 className="k2-sub2">Anteriores</h3> : null}
            <div className="k2-list">{past.map(renderOrder)}</div>
          </>
        ) : null}
        {orders.length === 0 ? <p className="k2-none">Todavía no tiene pedidos.</p> : null}
      </section>

      <section className="k2-sec" aria-labelledby={`k2-pq-${currentId}`}>
        <h2 id={`k2-pq-${currentId}`}>Cotizaciones · {quoteCount}</h2>
        {quotes.length ? <div className="k2-list">{quotes.map(renderQuote)}</div> : null}
        {pairedState === 'loading' ? <p className="k2-none">Cargando cotizaciones…</p> : null}
        {pairedState === 'error' ? <p className="k2-none">No se pudieron cargar las cotizaciones.</p> : null}
        {pendingPaired.length ? (
          <div className="k2-list">
            {pendingPaired.map((row) => (
              <div className="k2-row k2-o k2-static" key={row.id} data-testid="client-paired-quote">
                <span className="k2-mid">
                  <span className="k2-name">{row.title}</span>
                  <small>{row.booked ? 'Con pedido' : row.sent ? 'Enviada' : 'Borrador'}</small>
                  <small>{row.detail}</small>
                </span>
                <span className="k2-end"><small>{row.when}</small></span>
              </div>
            ))}
          </div>
        ) : null}
        {pairedState === 'ready' && quotes.length === 0 && pendingPaired.length === 0 ? <p className="k2-none">Todavía no hay cotizaciones.</p> : null}
      </section>
    </div>
  );
}
