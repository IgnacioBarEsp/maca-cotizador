// #597 (P-122 A-R2) · «Apartar pedido» del borrador. Apartar exige una cotización enviada y aceptada en una opción; el
// borrador la anota como enviada por otro medio (lo mismo que «Ya la mandé» de F-05), sin folio y con la tarjeta que
// propone la revisión, y aceptada en la opción que se ve. «Volver» en Apartar lo deshace mientras no exista el pedido.
// Son dos escrituras en orden, las mismas de «Ya la mandé» y «Aceptó»: el servidor solo admite el envío sin respuesta y
// el regreso a borrador sin respuesta, así que una sola escritura con las dos cosas se rechaza al sincronizar. Si la
// segunda falla, se deshace la primera; si eso tampoco entra, se dice dónde quedó.
import type { Fields } from '../../../shared/src/protocol/types';
import type { ReviewProps117 } from '../ui/reviewProps117';
import { choice117 } from './choice117';
import { readReview117 } from './review117';

export type BookStart117 =
  /** Enviada y aceptada: se abre Apartar sobre `base`. */
  | { kind: 'booked'; base: Fields }
  /** No quedó nada anotado. `wrote`: se anotó el envío y se quitó; el borrador abierto quedó viejo y hay que reabrirlo. */
  | { kind: 'draft'; wrote?: true }
  /** Quedó enviada sin respuesta y no se pudo quitar el envío: está en «Por responder». */
  | { kind: 'waiting' };

/** Anota `props.base` (un borrador guardado) como enviada y luego aceptada en `option`. `live` se consulta antes de cada escritura. */
export async function acceptFromEditor117(props: ReviewProps117, option: string, live: () => boolean): Promise<BookStart117> {
  const data = await readReview117(props);
  if (data === null || data.sent || !live()) return { kind: 'draft' };
  const choice = choice117(data);
  if (choice === null || !choice.options.some((selection) => selection.option === option)) return { kind: 'draft' };
  const sentAt = props.port.deps.now();
  const sent = await props.write(props.base, { kind: 'confirm', choice, sentAt, validUntil: data.expiry });
  if (sent === null) return { kind: 'draft' };
  const read = live() ? await readReview117({ ...props, base: sent }) : null;
  const booked = read !== null && read.sent && live()
    ? await props.write(sent, { kind: 'answer', answer: { kind: 'accepted', option, version: read.version, at: props.port.deps.now() } })
    : null;
  if (booked !== null) return { kind: 'booked', base: booked };
  // La aceptación no entró: se quita el envío para no dejar en «Por responder» algo que la florista no mandó así.
  const undone = await props.write(sent, { kind: 'undo' });
  return undone !== null ? { kind: 'draft', wrote: true } : { kind: 'waiting' };
}

export type BookLeave117 =
  /** Volvió a borrador. */
  | 'draft'
  /** Ya hay un pedido de esta cotización: no se deshace nada. */
  | 'booked'
  /** No se pudo quitar la aceptación: sigue en «Falta apartar». */
  | 'accepted'
  /** Se quitó la aceptación pero no el envío: está en «Por responder». */
  | 'waiting';

async function hasOrder117(props: ReviewProps117): Promise<boolean | null> {
  const records = await props.port.deps.store.listRecords();
  if (!Array.isArray(records)) return null;
  return records.some((record) => {
    if (!record || record.deleted || record.entity !== 'order') return false;
    const fields = record.fields;
    return !!fields && typeof fields === 'object' && !Array.isArray(fields) && fields.quoteId === props.proposal;
  });
}

/** «Volver» en Apartar: quita la aceptación y luego el envío de `base`, salvo que la cotización ya tenga pedido. */
export async function undoFromEditor117(props: ReviewProps117, base: Fields): Promise<BookLeave117> {
  const linked = await hasOrder117(props);
  if (linked === null) return 'accepted';
  if (linked) return 'booked';
  const cleared = await props.write(base, { kind: 'answer', answer: null });
  // El pedido pudo crearse mientras se deshacía: el motor rechaza la escritura y aquí se dice la verdad.
  if (cleared === null) return (await hasOrder117(props)) === true ? 'booked' : 'accepted';
  const draft = await props.write(cleared, { kind: 'undo' });
  return draft !== null ? 'draft' : 'waiting';
}
