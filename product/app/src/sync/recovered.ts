// Records the account lost when the server went back to a copy (#262, M3). The engine keeps them in META.recovered
// for the florist to capture again; before this nothing in the app read them, so they were invisible.
import { META, type RecoveredRecord } from '../../../shared/src/protocol/engine';
import type { RecordStore } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import { formatMoney, formatShopClockTime, formatShopDate } from '../catalog/format';
import { isReversal, paymentAttempt } from '../order/payments';
import { phoneForDisplay } from '../ui/labels';

export interface RecoveredEntry {
  entity: EntityName;
  id: string;
  label: string;
  /**
   * What she needs to capture it again, one idea per line (revisión nube 262a, M1): this copy is the only one left. It
   * holds personal data, so it is drawn only on this phone, under its row; the label stays without it.
   */
  detail?: string[];
}

const NAMES: Record<EntityName, string> = {
  quote: 'Cotización', client: 'Ficha', material: 'Flor o insumo', model: 'Ramo',
  setting: 'Precios y descuentos', order: 'Pedido', payment: 'Pago',
};

const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const cents = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) ? value : null;

function label({ entity, fields }: RecoveredRecord): string {
  if (entity === 'order' && text(fields.folio)) return `Pedido ${text(fields.folio)}`;
  const amount = entity === 'payment' ? cents(fields.amountCents) : null;
  if (amount !== null) return `${isReversal(fields) ? 'Anulación' : 'Pago'} de ${formatMoney(Math.abs(amount))}`;
  const name = text(entity === 'quote' ? fields.title : fields.name);
  return name ? `${NAMES[entity]} «${name}»` : NAMES[entity];
}

/** Looks a related record up in the lost list first and then in this phone, without failing on a missing one. */
type Lookup = (entity: EntityName, id: unknown) => Promise<Fields | null>;

async function detail({ entity, fields }: RecoveredRecord, find: Lookup, now: Date): Promise<string[]> {
  const lines: string[] = [];
  const clientName = text((await find('client', fields.clientId))?.name);
  if (entity === 'order') {
    const description = text(fields.description);
    if (description || clientName) lines.push([description && `«${description}»`, clientName && `para ${clientName}`].filter(Boolean).join(' '));
    const day = text(fields.deliveryDate) ? formatShopDate(text(fields.deliveryDate), now) : '';
    const time = text(fields.deliveryTime) ? formatShopClockTime(text(fields.deliveryTime)) : '';
    if (day) lines.push(`Entrega el ${day}${time ? `, ${time}` : ''}`);
    const address = text(fields.address);
    const recipient = text(fields.recipientName);
    if (address || recipient) lines.push([address && `Envío a ${address}`, recipient && `recibe ${recipient}`].filter(Boolean).join('; '));
    const total = cents(fields.totalCents);
    if (total !== null) lines.push(`Total ${formatMoney(total)}`);
  } else if (entity === 'payment') {
    // «$350.00, del 8 de diciembre, en efectivo»: the amount is in the label already.
    const when = paymentAttempt(fields, now).split(', ').slice(1).join(', ');
    if (when) lines.push(when.charAt(0).toUpperCase() + when.slice(1));
    const order = await find('order', fields.orderId);
    if (order && text(order.folio)) lines.push(`Del pedido ${text(order.folio)}${text(order.description) ? ` · ${text(order.description)}` : ''}`);
  } else if (entity === 'quote') {
    if (clientName) lines.push(`Para ${clientName}`);
    const price = cents(fields.finalPriceCents);
    if (price !== null) lines.push(`Precio ${formatMoney(price)}`);
  } else if (entity === 'client' && text(fields.phone)) {
    lines.push(`Teléfono ${phoneForDisplay(text(fields.phone))}`);
  }
  return lines;
}

async function readRaw(store: RecordStore): Promise<RecoveredRecord[]> {
  try {
    const parsed: unknown = JSON.parse((await store.getMeta(META.recovered)) ?? '[]');
    return Array.isArray(parsed) ? parsed as RecoveredRecord[] : [];
  } catch {
    return [];
  }
}

/** What the restore took from the account and this phone still has, to capture again, with what she needs for it. */
export async function readRecovered(store: RecordStore, now = new Date()): Promise<RecoveredEntry[]> {
  const raw = await readRaw(store);
  const find: Lookup = async (entity, id) => {
    if (typeof id !== 'string' || !id) return null;
    const lost = raw.find((entry) => entry.entity === entity && entry.id === id && !entry.deleted);
    if (lost) return lost.fields;
    try {
      const record = await store.getRecord(entity, id);
      return record && !record.deleted ? record.fields : null;
    } catch {
      return null;
    }
  };
  return Promise.all(raw.filter((entry) => !entry.deleted).map(async (entry) =>
    ({ entity: entry.entity, id: entry.id, label: label(entry), detail: await detail(entry, find, now) })));
}

/** «Borrar …»: the copy leaves the list, and with it the only trace of that record. */
export async function dismissRecovered(store: RecordStore, entity: EntityName, id: string): Promise<void> {
  const kept = (await readRaw(store)).filter((entry) => entry.entity !== entity || entry.id !== id);
  await store.setMeta({ [META.recovered]: kept.length > 0 ? JSON.stringify(kept) : null });
}

/** The raw list, to carry it across a wipe of the store (P-13): it is the business's data, not one account's. */
export async function recoveredMeta(store: RecordStore): Promise<Record<string, string>> {
  const raw = await readRaw(store);
  return raw.length > 0 ? { [META.recovered]: JSON.stringify(raw) } : {};
}

/**
 * What the account screen shows of it (#262, M3): its heading, why it is there and one row per record with the step that
 * takes it off. The screen draws exactly this, so a test of this is a test of what she sees.
 */
export interface RecoveredSection {
  heading: string;
  intro: string;
  /**
   * `detail` is what to capture it again with. The action erases the only copy, so it says «Borrar» with its name, in
   * danger ink, with «Solo está en este teléfono.»; `text` and `spoken` are its «Deshacer» line until she leaves the
   * screen, word for word as P-07 erases a record that never reached the account (#256, revisión nube 262a, M1, P-18).
   */
  rows: {
    key: string; entity: EntityName; id: string; label: string; detail: string[];
    action: string; datum: string; tone: 'danger'; text: string; spoken: string;
  }[];
}

/** Her own name for a record without one, as P-07's notices say it: «Borrar este ramo». */
const NAMELESS: Record<EntityName, string> = {
  quote: 'esta cotización', client: 'esta clienta', material: 'este insumo', model: 'este ramo',
  setting: 'este ajuste', order: 'este pedido', payment: 'este pago',
};

export function recoveredSection(entries: readonly RecoveredEntry[]): RecoveredSection | null {
  if (entries.length === 0) return null;
  return {
    heading: 'Se perdió al restaurar tu cuenta',
    intro: 'Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono para que lo vuelvas a capturar.',
    rows: entries.map(({ entity, id, label, detail = [] }) => {
      const about = label === NAMES[entity] ? NAMELESS[entity] : label.charAt(0).toLowerCase() + label.slice(1);
      const capital = about.charAt(0).toUpperCase() + about.slice(1);
      return { key: `recuperado:${entity}:${id}`, entity, id, label, detail, action: `Borrar ${about}`,
        datum: 'Solo está en este teléfono.', tone: 'danger' as const,
        text: `${capital} se borra al salir de aquí.`, spoken: `conservar ${about}` };
    }),
  };
}
