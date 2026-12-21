import type { ClientRecord } from '../quote/repository';
import type { OrderRecord } from '../order/repository';
import { orderLabel } from '../../../shared/src/domain/order';
import { openClientContact } from '../platform/clientContact';
import { completePhone } from '../quote/phone';
import { channels117, clientInstagram117, clientPortrait117, type ClientsProps117, type PortraitUndo117 } from '../quote/clientTypes117';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { mxn117 } from './budgetPanel117';
import type { DraftRow117 } from '../quote/listDrafts117';
import { ClubPanel117, type ClubPanelProps117 } from './ClubPanel117.web';

const day = (value: string): string => value.slice(0, 10);

const canOrder = (order: OrderRecord): boolean => {
  const fields: unknown = order.fields;
  return typeof fields === 'object' && fields !== null && typeof (fields as Record<string, unknown>)['booking117'] === 'string';
};

const newest = <T extends { createdAt: string }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export function ClientProfile117({ client, props, back, edit, club, toBin, photoUndo, onPhotoUndone, focusHeading, onHeadingFocused, aggregateClientIds, reunification }: { client: ClientRecord; props: ClientsProps117; back: () => void; edit: () => void; club?: Omit<ClubPanelProps117, 'openOrder' | 'canOpen'> | undefined; toBin?: () => void; photoUndo?: PortraitUndo117; onPhotoUndone?: () => void; focusHeading?: boolean; onHeadingFocused?: () => void; aggregateClientIds?: readonly string[]; reunification?: ReactNode }) {
  const writers = process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED === 'true';
  const [paired, setPaired] = useState<DraftRow117[] | null>(null);
  const [pairedState, setPairedState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [undoBusy, setUndoBusy] = useState(false);
  const [undoError, setUndoError] = useState('');
  const [undoDone, setUndoDone] = useState(false);
  const [undoResolved, setUndoResolved] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const startDialogRef = useRef<HTMLDialogElement>(null);
  const contactRef = useRef<HTMLButtonElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const restoredRef = useRef<HTMLParagraphElement>(null);
  const undoErrorRef = useRef<HTMLParagraphElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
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

  const current = props.people.clients.find((item) => item.id === client.id);
  if (current === undefined) return null;
  const currentId = current.id;
  const initials = current.name.trim().split(/\s+/).map((part) => part[0] ?? '').filter(Boolean);
  const initialsText = `${initials[0] ?? ''}${initials.length > 1 ? initials[initials.length - 1] : ''}`.toUpperCase();

  const aggregateIds = aggregateClientIds && aggregateClientIds.length > 0
    ? new Set([current.id, ...aggregateClientIds])
    : null;
  const belongsToProfile = (clientId: string | null): boolean => (
    aggregateIds === null ? clientId === current.id : clientId !== null && aggregateIds.has(clientId)
  );
  const orders = newest(props.people.orders.filter((order) => belongsToProfile(order.clientId) && !order.practice));
  const quotes = newest(props.people.quotes.filter((quote) => belongsToProfile(quote.clientId)));
  const start = props.start;
  const openOrder = props.order;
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
  const closeContact = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    returnToContact();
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

  return (
    <div className="stack" data-testid="client-profile">
      <div className="head">
        <button type="button" className="btn light" data-testid="client-back" onClick={back}>Volver</button>
        <h1 ref={headingRef} tabIndex={-1}>{current.name}</h1>
        <button type="button" className="btn light" data-testid="client-edit" onClick={edit}>Editar ficha</button>
      </div>

      <section className="panel stack">
        <div className="clientIntro">
          {portrait
            ? <span className="initials clientPortraitPhoto" data-testid="client-portrait"><img src={portrait} alt={`Foto de ${current.name}`} /></span>
            : <span className="initials" aria-hidden="true">{initialsText}</span>}
          <p>{current.phone ?? 'Sin teléfono'} · {channels117[current.channel]}</p>
        </div>
        {current.notes ? <p className="joinNotes">{current.notes}</p> : null}
        {writers && photoUndo && !undoResolved ? (
          <div className="photoUndoNotice" role="status" data-testid="client-photo-undo-notice">
            <span>Foto retirada.</span>
            <button ref={undoRef} type="button" className="link" data-testid="client-photo-undo" disabled={undoBusy} onClick={() => void undoPortrait()}>Deshacer</button>
          </div>
        ) : null}
        {writers && undoDone ? <p ref={restoredRef} tabIndex={-1} className="msg" role="status" data-testid="client-photo-restored">Foto recuperada.</p> : null}
        {writers && undoError ? <p ref={undoErrorRef} tabIndex={-1} className="msg warn" role="alert" data-testid="client-photo-undo-error">{undoError}</p> : null}
        <div className="actions">
          {start === undefined ? null : <button type="button" className="btn" data-testid="client-start" onClick={() => startDialogRef.current?.showModal()}>Cotizar para este cliente</button>}
          <button ref={contactRef} type="button" className="btn light" data-testid="client-contact" onClick={() => dialogRef.current?.showModal()}>Contactar</button>
        </div>
        {toBin ? <button type="button" className="link red" data-testid="client-bin" onClick={toBin}>Mover a la papelera</button> : null}
        {start === undefined ? null : (
          <dialog ref={startDialogRef} className="clientDialog" aria-label={`Cotizar para ${current.name}`} style={{ maxHeight: '80vh', overflowY: 'auto', padding: '1rem' }}>
            <h2>Cotizar para {current.name}</h2>
            <div className="actions">
              {(props.people.models as readonly { id: string; sizeId: string | null; name: string; price: number }[]).map((m) => (
                <button key={`${m.id}-${m.sizeId ?? ''}`} type="button" className="btn light" data-testid="client-model" onClick={() => { startDialogRef.current?.close(); start(current.id, { id: m.id, sizeId: m.sizeId }); }}>{m.name} · {mxn117(m.price)}</button>
              ))}
              <button type="button" className="btn light" data-testid="client-blank" onClick={() => { startDialogRef.current?.close(); start(current.id); }}>Desde cero</button>
              <button type="button" className="btn light" onClick={() => startDialogRef.current?.close()}>Cerrar</button>
            </div>
          </dialog>
        )}
        <dialog ref={dialogRef} className="clientDialog" aria-label={`Contactar a ${current.name}`} style={{ maxHeight: '80vh', overflowY: 'auto', padding: '1rem' }} onCancel={(event) => { event.preventDefault(); closeContact(); }}>
          <h2>Contactar a {current.name}</h2>
          <div className="actions">
            <button type="button" className="btn light" disabled={!canWhatsApp} onClick={() => contact('write')}>WhatsApp</button>
            <button type="button" className="btn light" disabled={!canInstagram} onClick={() => contact('instagram')}>Instagram</button>
            <button type="button" className="btn light" disabled={!canCall} onClick={() => contact('call')}>Llamada</button>
            <button type="button" className="btn light" onClick={closeContact}>Cerrar</button>
          </div>
        </dialog>
      </section>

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

      <section className="panel stack">
        <h2>Pedidos · {orders.length}</h2>
        {orders.length === 0 ? <p>Todavía no hay pedidos.</p> : orders.map((order) => {
          const open = openOrder !== undefined && canOrder(order);
          return (
            <div className="stack" key={order.id}>
              <div className="spread"><strong>{order.folio}</strong><span>{orderLabel(order.state, order.modality)}</span></div>
              <p>{order.description}</p>
              <div className="spread">
                <time dateTime={order.createdAt}>{day(order.createdAt)}</time>
                {open ? <button type="button" className="btn light" aria-label={`Ver pedido ${order.folio}`} onClick={() => openOrder?.(order.id)}>Ver pedido</button> : null}
              </div>
            </div>
          );
        })}
      </section>

      <section className="panel stack">
        <h2>Cotizaciones · {quotes.length + (paired?.length ?? 0)}</h2>
        {quotes.map((quote) => (
          <div className="stack" key={quote.id}>
            <div className="spread"><strong>{quote.title}</strong><span>{quote.status}</span></div>
            <time dateTime={quote.createdAt}>{day(quote.createdAt)}</time>
          </div>
        ))}
        {pairedState === 'loading' ? <p>Cargando cotizaciones…</p> : null}
        {pairedState === 'error' ? <p>No se pudieron cargar las cotizaciones.</p> : null}
        {pairedState === 'ready' && paired !== null ? paired.map((row) => (
          <div className="stack" key={row.id}>
            <div className="spread"><strong>{row.title}</strong><span>{row.booked ? 'Con pedido' : row.sent ? 'Enviada' : 'Borrador'}</span></div>
            <p>{row.detail}</p>
            <span>{row.when}</span>
          </div>
        )) : null}
        {pairedState === 'ready' && quotes.length === 0 && paired !== null && paired.length === 0 ? <p>Todavía no hay cotizaciones.</p> : null}
      </section>
    </div>
  );
}
