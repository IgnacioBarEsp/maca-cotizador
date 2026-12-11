// Records the account lost when the server went back to a copy (#262, M3). The engine keeps them in META.recovered
// for the florist to capture again; before this nothing in the app read them, so they were invisible.
import { META, type RecoveredRecord } from '../../../shared/src/protocol/engine';
import type { RecordStore } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import { ORDER_STATES, orderLabel, type OrderState } from '../../../shared/src/domain/order';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { formatMoney, formatShopClockTime, formatShopDate } from '../catalog/format';
import type { MaterialRecord } from '../catalog/repository';
import { isReversal, paymentAttempt } from '../order/payments';
import { KIND_NAMES, phoneForDisplay, priceLine, theUnit, unitWord, type Kind } from '../ui/labels';

export interface RecoveredEntry {
  entity: EntityName;
  id: string;
  label: string;
  /**
   * What she needs to capture it again, one idea per line (revisión nube 262a, M1 and N1): this copy is the only one
   * left, so every field she typed that the app cannot rebuild is here. It holds personal data, so it is drawn only on
   * this phone, under its row; the label stays without it.
   */
  detail?: string[];
  /**
   * The account has this record too, in another version (re-revisión nube 262a, N2): what is lost is the change, not the
   * record, so the row says so and its action removes only the copy.
   */
  inAccount?: boolean;
}

const NAMES: Record<EntityName, string> = {
  quote: 'Cotización', client: 'Ficha', material: 'Flor o insumo', model: 'Ramo',
  setting: 'Precios y descuentos', order: 'Pedido', payment: 'Pago',
};

const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const cents = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) ? value : null;
const count = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : null;

/** A JSON list as the dictionary stores it (`recipe`, `lines`, `shifts`…), or nothing when it is not one. */
function items(value: unknown): unknown[] {
  let parsed = value;
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value); } catch { return []; }
  }
  return Array.isArray(parsed) ? parsed : [];
}
const list = (value: unknown) =>
  items(value).filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);

function label({ entity, fields }: RecoveredRecord): string {
  if (entity === 'order' && text(fields.folio)) return `Pedido ${text(fields.folio)}`;
  const amount = entity === 'payment' ? cents(fields.amountCents) : null;
  if (amount !== null) return `${isReversal(fields) ? 'Anulación' : 'Pago'} de ${formatMoney(Math.abs(amount))}`;
  const name = text(entity === 'quote' ? fields.title : fields.name);
  return name ? `${NAMES[entity]} «${name}»` : NAMES[entity];
}

/** Looks a related record up in the lost list first and then in this phone, without failing on a missing one. */
type Lookup = (entity: EntityName, id: unknown) => Promise<Fields | null>;

const GONE_MATERIAL = 'un insumo que ya no está';

/** «12 tallos de Rosa roja», with the amount first because her names cannot be put in plural safely. */
function amountOf(qty: unknown, unit: string, name: string, note: unknown): string {
  const amount = text(qty);
  const what = amount ? `${amount} ${unit ? `${unitWord(unit, Number(amount))} de ` : 'de '}${name}` : name;
  return text(note) ? `${what} (${text(note)})` : what;
}

/** A recipe of a bouquet: each line names its material, from the lost list or this phone (N1). */
async function recipeOfModel(recipe: unknown, find: Lookup): Promise<string> {
  const lines = await Promise.all(list(recipe).map(async (line) => {
    const material = await find('material', line.materialId);
    const name = text(material?.name);
    if (!name) return amountOf(line.qty, '', GONE_MATERIAL, line.note);
    return amountOf(line.qty, line.measure === 'paquete' ? 'paquete' : text(material?.recipeUnit), name, line.note);
  }));
  return lines.join(' · ');
}

/** A recipe of a quote or an order: each line carries its own name, so nothing else is looked up. */
function recipeOfQuote(lines: unknown): string {
  return list(lines).map((line) => {
    if (line.type === 'ajuste') {
      const amount = cents(line.amountCents);
      return [text(line.label), amount !== null ? formatMoney(amount) : ''].filter(Boolean).join(' ');
    }
    return amountOf(line.qty, line.measure === 'paquete' ? 'paquete' : text(line.recipeUnit), text(line.name) || GONE_MATERIAL, line.note);
  }).filter(Boolean).join(' · ');
}

/**
 * What she can change of the shop's settings, in the words of Precios y descuentos and the quote rules, keyed by field
 * (N1). The rest of the record (shifts, zones, retention…) is not typed in the app, so there is nothing to recapture.
 */
function settingLines(fields: Fields): Map<string, string> {
  const prices = list(fields.factors).map((item) => `${text(item.label)} ×${text(item.multiplier)}`).join(', ');
  const deposit = count(fields.depositPercent);
  const valid = count(fields.quoteValidDays);
  const lines: [string, string][] = [
    ['factors', prices ? `Precios: ${prices}` : ''],
    ['depositPercent', deposit !== null ? `Anticipo para reservar: ${deposit} %` : ''],
    ['quoteValidDays', valid !== null ? `Las cotizaciones valen ${valid} días` : ''],
  ];
  return new Map(lines.filter(([, line]) => line !== ''));
}

async function detail({ entity, fields }: RecoveredRecord, find: Lookup, now: Date, account: Fields | null): Promise<string[]> {
  const lines: string[] = [];
  const push = (line: string) => { if (line) lines.push(line); };
  const clientName = text((await find('client', fields.clientId))?.name);
  if (entity === 'order') {
    const description = text(fields.description);
    if (description || clientName) push([description && `«${description}»`, clientName && `para ${clientName}`].filter(Boolean).join(' '));
    const state = text(fields.state);
    if ((ORDER_STATES as readonly string[]).includes(state)) push(`Estado: ${orderLabel(state as OrderState, fields.modality === 'envio' ? 'envio' : 'recoleccion')}`);
    const day = text(fields.deliveryDate) ? formatShopDate(text(fields.deliveryDate), now) : '';
    const shift = text(fields.deliveryTime) ? '' : text(list((await find('setting', SETTING_ID))?.shifts).find((item) => item.id === fields.shiftId)?.label);
    const time = text(fields.deliveryTime) ? formatShopClockTime(text(fields.deliveryTime)) : shift ? `turno ${shift}` : '';
    if (day) push(`Entrega el ${day}${time ? `, ${time}` : ''}`);
    const address = text(fields.address);
    const recipient = text(fields.recipientName);
    if (address || recipient) push([address && `Envío a ${address}`, recipient && `recibe ${recipient}`].filter(Boolean).join('; '));
    if (text(fields.addressRefs)) push(`Referencias: ${text(fields.addressRefs)}`);
    if (text(fields.recipientPhone)) push(`Tel. de quien recibe: ${phoneForDisplay(text(fields.recipientPhone))}`);
    if (text(fields.cardMessage)) push(`Tarjeta: «${text(fields.cardMessage)}»`);
    const recipe = recipeOfQuote(fields.lines);
    if (recipe) push(`Receta: ${recipe}`);
    if (text(fields.notes)) push(`Nota: ${text(fields.notes)}`);
    const total = cents(fields.totalCents);
    const shipping = cents(fields.shippingCents);
    if (total !== null) push(`Total ${formatMoney(total)}${shipping ? `, con envío de ${formatMoney(shipping)}` : ''}`);
  } else if (entity === 'payment') {
    // «$350.00, del 8 de diciembre, en efectivo»: the amount is in the label already.
    const when = paymentAttempt(fields, now).split(', ').slice(1).join(', ');
    if (when) push(when.charAt(0).toUpperCase() + when.slice(1));
    const order = await find('order', fields.orderId);
    if (order && text(order.folio)) push(`Del pedido ${text(order.folio)}${text(order.description) ? ` · ${text(order.description)}` : ''}`);
  } else if (entity === 'quote') {
    if (clientName) push(`Para ${clientName}`);
    const model = text((await find('model', fields.modelId))?.name);
    if (model) push(`Del ramo «${model}»`);
    const recipe = recipeOfQuote(fields.lines);
    if (recipe) push(`Receta: ${recipe}`);
    const price = cents(fields.finalPriceCents);
    if (price !== null) push(`Precio ${formatMoney(price)}`);
    if (text(fields.finalReason)) push(`Motivo del precio: ${text(fields.finalReason)}`);
  } else if (entity === 'client') {
    if (text(fields.phone)) push(`Teléfono ${phoneForDisplay(text(fields.phone))}`);
    if (text(fields.notes)) push(`Nota: ${text(fields.notes)}`);
  } else if (entity === 'model') {
    const recipe = await recipeOfModel(fields.recipe, find);
    if (recipe) push(`Receta: ${recipe}`);
    if (text(fields.description)) push(`Descripción: ${text(fields.description)}`);
    if (text(fields.technique)) push(`Técnica: ${text(fields.technique)}`);
    if (text(fields.wrapping)) push(`Envoltura: ${text(fields.wrapping)}`);
    const sizes = list(fields.variants).map((item) => `${text(item.label)} ×${text(item.multiplier)}`).join(', ');
    if (sizes) push(`Tamaños: ${sizes}`);
  } else if (entity === 'material') {
    const units = count(fields.unitsPerPackage);
    const price = cents(fields.packagePriceCents);
    const unit = text(fields.recipeUnit);
    const buy = price === null ? '' : units !== null && units > 1 && unit
      ? priceLine({ packagePriceCents: price, unitsPerPackage: units, recipeUnit: unit } as MaterialRecord)
      : `${formatMoney(price)}${unit ? ` ${theUnit(unit)}` : ''}`;
    push([KIND_NAMES[fields.kind as Kind] ?? '', buy].filter(Boolean).join(' · '));
    const season = cents(fields.seasonPriceCents);
    if (season !== null) push(`Temporada: ${formatMoney(season)}`);
    if (fields.applyFactor === false) push('Se cobra a su precio');
    if (text(fields.notes)) push(`Nota: ${text(fields.notes)}`);
  } else if (entity === 'setting') {
    // A setting always exists in the account: only what this copy changed has to be typed again.
    const before = account ? settingLines(account) : new Map<string, string>();
    for (const [key, line] of settingLines(fields)) {
      if (!account || before.get(key) !== line) push(line);
    }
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
  const saved = async (entity: EntityName, id: string) => {
    try {
      const record = await store.getRecord(entity, id);
      return record && !record.deleted ? record.fields : null;
    } catch {
      return null;
    }
  };
  const find: Lookup = async (entity, id) => {
    if (typeof id !== 'string' || !id) return null;
    const lost = raw.find((entry) => entry.entity === entity && entry.id === id && !entry.deleted);
    return lost ? lost.fields : saved(entity, id);
  };
  return Promise.all(raw.filter((entry) => !entry.deleted).map(async (entry) => {
    // N2: the account gave it back in the version of the copy; what is lost is this phone's change.
    const account = await saved(entry.entity, entry.id);
    return { entity: entry.entity, id: entry.id, label: label(entry), detail: await detail(entry, find, now, account), inAccount: account !== null };
  }));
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
   * When the account has the record in another version (N2), the row says where to compare it and the action is
   * «Quitar la copia de …»: the record stays, only this phone's version goes.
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

/** Where she finds the account's version of a record, to compare it (N2). */
const PLACES: Record<EntityName, string> = {
  quote: 'Cotizar', client: 'Clientes', material: 'Catálogo', model: 'Catálogo',
  setting: 'Precios y descuentos', order: 'Pedidos', payment: 'Pedidos',
};

export function recoveredSection(entries: readonly RecoveredEntry[]): RecoveredSection | null {
  if (entries.length === 0) return null;
  const changed = entries.some((entry) => entry.inAccount);
  return {
    heading: 'Se perdió al restaurar tu cuenta',
    intro: changed
      ? 'Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono: vuelve a capturar lo que falta y corrige lo que tu cuenta tiene distinto.'
      : 'Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono para que lo vuelvas a capturar.',
    rows: entries.map(({ entity, id, label, detail = [], inAccount }) => {
      const about = label === NAMES[entity] ? NAMELESS[entity] : label.charAt(0).toLowerCase() + label.slice(1);
      const capital = about.charAt(0).toUpperCase() + about.slice(1);
      const base = { key: `recuperado:${entity}:${id}`, entity, id, label, detail, tone: 'danger' as const };
      if (inAccount) {
        return { ...base, action: `Quitar la copia de ${about}`,
          datum: `Tu cuenta tiene otra versión, en ${PLACES[entity]}: compárala y corrige lo que falte.`,
          text: `La copia de ${about} se borra al salir de aquí.`, spoken: `conservar la copia de ${about}` };
      }
      return { ...base, action: `Borrar ${about}`, datum: 'Solo está en este teléfono.',
        text: `${capital} se borra al salir de aquí.`, spoken: `conservar ${about}` };
    }),
  };
}
