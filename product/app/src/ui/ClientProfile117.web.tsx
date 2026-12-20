import type { ClientRecord } from '../quote/repository';
import type { OrderRecord } from '../order/repository';
import { orderLabel } from '../../../shared/src/domain/order';
import { channels117 } from '../quote/clientTypes117';
import type { ClientsProps117 } from '../quote/clientTypes117';
import { useEffect, useRef, useState } from 'react';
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

export function ClientProfile117({ client, props, back, edit, club, toBin }: { client: ClientRecord; props: ClientsProps117; back: () => void; edit: () => void; club?: Omit<ClubPanelProps117, 'openOrder' | 'canOpen'> | undefined; toBin?: () => void }) {
  const [paired, setPaired] = useState<DraftRow117[] | null>(null);
  const [pairedState, setPairedState] = useState<'loading' | 'ready' | 'error'>('loading');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const startDialogRef = useRef<HTMLDialogElement>(null);
  const [contactStatus, setContactStatus] = useState('');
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
  const initials = current.name.trim().split(/\s+/).map((part) => part[0] ?? '').filter(Boolean);
  const initialsText = `${initials[0] ?? ''}${initials.length > 1 ? initials[initials.length - 1] : ''}`.toUpperCase();

  const orders = newest(props.people.orders.filter((order) => order.clientId === current.id && !order.practice));
  const quotes = newest(props.people.quotes.filter((quote) => quote.clientId === current.id));
  const start = props.start;
  const openOrder = props.order;

  return (
    <div className="stack" data-testid="client-profile">
      <div className="head">
        <button type="button" className="btn light" data-testid="client-back" onClick={back}>Volver</button>
        <h1>{current.name}</h1>
        <button type="button" className="btn light" data-testid="client-edit" onClick={edit}>Editar ficha</button>
      </div>

      <section className="panel stack">
        <div className="clientIntro">
          <span className="initials" aria-hidden="true">{initialsText}</span>
          <p>{current.phone ?? 'Sin teléfono'} · {channels117[current.channel]}</p>
        </div>
        {current.notes ? <p className="joinNotes">{current.notes}</p> : null}
        <div className="actions">
          {start === undefined ? null : <button type="button" className="btn" data-testid="client-start" onClick={() => startDialogRef.current?.showModal()}>Cotizar para este cliente</button>}
          <button type="button" className="btn light" data-testid="client-contact" onClick={() => dialogRef.current?.showModal()}>Contactar</button>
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
        <dialog ref={dialogRef} className="clientDialog" aria-label={`Contactar a ${current.name}`} style={{ maxHeight: '80vh', overflowY: 'auto', padding: '1rem' }}>
          <h2>Contactar a {current.name}</h2>
          <p>Prueba de contacto. No saldrán llamadas ni mensajes reales.</p>
          <div className="actions">
            <button type="button" className="btn light" onClick={() => { dialogRef.current?.close(); setContactStatus('WhatsApp abierto · Simulación'); }}>WhatsApp</button>
            <button type="button" className="btn light" onClick={() => { dialogRef.current?.close(); setContactStatus('Instagram abierto · Simulación'); }}>Instagram</button>
            <button type="button" className="btn light" onClick={() => { dialogRef.current?.close(); setContactStatus('Llamada simulada'); }}>Llamada</button>
            <button type="button" className="btn light" onClick={() => dialogRef.current?.close()}>Cerrar</button>
          </div>
        </dialog>
        {contactStatus ? <p role="status">{contactStatus}</p> : null}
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
