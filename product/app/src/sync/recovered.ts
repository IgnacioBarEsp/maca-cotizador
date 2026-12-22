// Records the account lost when the server went back to a copy (#262, M3). The engine keeps them in META.recovered
// for the florist to capture again; before this nothing in the app read them, so they were invisible.
import { META, hiddenKeys, type RecoveredRecord } from '../../../shared/src/protocol/engine';
import { recordKey, type RecordStore } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import { ORDER_STATES, orderLabel, type OrderState } from '../../../shared/src/domain/order';
import { readDeliveryRules, shownShifts } from '../../../shared/src/domain/delivery';
import { localDate } from '../../../shared/src/domain/quote';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { formatMoney, formatShopClockTime, formatShopDate } from '../catalog/format';
import type { MaterialRecord } from '../catalog/repository';
import { isReversal, paymentAttempt } from '../order/payments';
import { clientContactLine } from '../quote/clientRelationship';
import { hoursText, noDeliveryDateText, upcomingDates, weekdaysText } from '../ui/deliveryRules';
import { KIND_NAMES, phoneForDisplay, priceLine, theUnit, unitWord, type Kind } from '../ui/labels';
import { pricingMoney } from '../ui/pricingPreview';
import { SWITCH_COPY } from '../ui/switchCopy';

export interface RecoveredEntry {
  entity: EntityName;
  id: string;
  label: string;
  /**
   * What she needs to capture it again, one idea per line (revisión nube 262a, M1 and N1; re-revisión 2, m2): this copy
   * is the only one left, so what she types in the app for that record is here. Left out: what the app fills by itself
   * (dates of each step, history, folio review), what she cannot type in this version (preparation time, delivery
   * medium) and photos. Shifts, days without delivery and zones (#95, m-B) and the client's amount of «Por presupuesto»
   * (#48; re-revisión 4 nube, m-1) are typed in this version, so they are shown. It holds personal data, so it is drawn
   * only on this phone, under its row; the label stays without it.
   */
  detail?: string[];
  /**
   * The account has this record too, in another version (re-revisión nube 262a, N2): what is lost is the change, not the
   * record, so the row says so and its action removes only the copy.
   */
  inAccount?: boolean;
  /**
   * This phone has not read the whole account since the restore (re-revisión 2 nube 262a, m3): `inAccount` cannot be
   * known yet, so the row neither says the copy is the only one nor offers to erase it.
   */
  unchecked?: boolean;
  /** Where she compares a setting, by what changed (re-revisión 2 nube 262a, m1); the other entities have one place. */
  place?: string;
  /** She marked it «Ya lo capturé» (P-19): the copy stays on this phone, the row leaves the list until she shows it. */
  hidden?: boolean;
}

const NAMES: Record<EntityName, string> = {
  quote: 'Cotización', quoteMarks118: 'Marcas de cotización', quoteDiscount118: 'Descuento de cotización', client: 'Ficha', material: 'Flor o insumo', model: 'Ramo',
  setting: 'Precios', order: 'Pedido', orderMarks118: 'Marcas del pedido',
  retentionPolicy118: 'Limpieza del taller', retentionAction118: 'Limpieza del taller', retentionAudit118: 'Limpieza del taller',
  payment: 'Pago', redemption: 'Canje',
  calendarMeta118: 'Fechas', pageMeta118: 'Mi página',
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

/**
 * «12 tallos de Rosa roja», with the amount first because her names cannot be put in plural safely, and what goes with
 * that line in parentheses: its options (m2) and its note.
 */
function amountOf(qty: unknown, unit: string, name: string, note: unknown, options = ''): string {
  const amount = text(qty);
  const what = amount ? `${amount} ${unit ? `${unitWord(unit, Number(amount))} de ` : 'de '}${name}` : name;
  const extra = [options && `opciones: ${options}`, text(note)].filter(Boolean).join('; ');
  return extra ? `${what} (${extra})` : what;
}

/** A recipe of a bouquet: each line names its material, from the lost list or this phone (N1). */
async function recipeOfModel(recipe: unknown, find: Lookup): Promise<string> {
  const lines = await Promise.all(list(recipe).map(async (line) => {
    const material = await find('material', line.materialId);
    const name = text(material?.name);
    // m2: the options she chose for the line (RamoScreen's «Opciones: …»), named like the line itself.
    const options = (await Promise.all(items(line.alternatives).map(async (id) => text((await find('material', id))?.name) || GONE_MATERIAL)))
      .join(', ');
    if (!name) return amountOf(line.qty, '', GONE_MATERIAL, line.note, options);
    return amountOf(line.qty, line.measure === 'paquete' ? 'paquete' : text(material?.recipeUnit), name, line.note, options);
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
 * What she can change of the shop's settings, in the words of each screen where she types it, keyed by field (N1). A
 * price that is a promotion says so (re-revisión 2, m1). Shifts, dates without delivery and zones are typed in this
 * branch (#95), so they are here too (re-revisión 3 de #95, m-B): each shift shown in «Envíos» with its
 * hours and days, each upcoming date and each zone with its cost. A list the copy emptied says so, since that is what
 * the account lacks. The rest of the record (retention, lead times, earlier shifts hidden behind the one that replaced
 * them…) is not typed in the app, so there is nothing to recapture.
 */
function settingLines(fields: Fields, now: Date): Map<string, string[]> {
  const prices = list(fields.factors)
    .map((item) => `${text(item.label)} ×${text(item.multiplier)}${item.isPromo === true ? ' (promoción)' : ''}`).join(', ');
  const deposit = count(fields.depositPercent);
  const valid = count(fields.quoteValidDays);
  const rules = readDeliveryRules(fields);
  const today = localDate(now);
  const shifts = shownShifts(rules.shifts).map((shift) => {
    const days = weekdaysText(shift);
    return `Turno «${text(shift.label)}»: ${hoursText(text(shift.start), text(shift.end))}, ${days.charAt(0).toLowerCase()}${days.slice(1)}`;
  });
  const dates = upcomingDates(rules.noDeliveryDates, today).map((date) => noDeliveryDateText(date, today));
  const zones = rules.zones.map((zone) => {
    const cost = cents(zone.suggestedCents);
    return `Zona «${text(zone.name)}»${cost !== null ? `: ${pricingMoney(cost)}` : ''}`;
  });
  const has = (field: string) => typeof fields[field] === 'string';
  const lines: [string, string[]][] = [
    ['factors', prices ? [`Precios: ${prices}`] : []],
    ['depositPercent', deposit !== null ? [`Anticipo para reservar: ${deposit} %`] : []],
    ['quoteValidDays', valid !== null ? [`Las cotizaciones valen ${valid} días`] : []],
    ['shifts', has('shifts') ? shifts.length ? shifts : ['Turnos: ninguno'] : []],
    ['noDeliveryDates', has('noDeliveryDates') ? [`Días sin envío: ${dates.length ? dates.join(', ') : 'ninguno'}`] : []],
    ['zones', has('zones') ? zones.length ? zones : ['Zonas: ninguna'] : []],
  ];
  return new Map(lines.filter(([, shown]) => shown.length > 0));
}

/** The keys of the lines of a setting she has to type again: the ones that differ from the account's (N1). */
function settingChanges(fields: Fields, account: Fields | null, now: Date): [string, string[]][] {
  const before = account ? settingLines(account, now) : new Map<string, string[]>();
  return [...settingLines(fields, now)].filter(([key, shown]) => !account || before.get(key)?.join('\n') !== shown.join('\n'));
}

/**
 * m1: where each setting is typed, named as its row in Ajustes: prices in «Precios», the deposit and how long a quote
 * lasts in «Reglas de cotización», and shifts, dates without delivery and zones in «Envíos» (m-B, #95; #416, 5.2).
 */
const SETTING_PLACES: Record<string, string> = {
  factors: 'Precios', depositPercent: 'Reglas de cotización', quoteValidDays: 'Reglas de cotización',
  shifts: 'Envíos', noDeliveryDates: 'Envíos', zones: 'Zonas y costos',
};
/** The way to a screen that does not open from Ajustes itself (re-revisión 4, nit 5): the zones open from «Envíos». */
function placePath(place: string): string {
  return place === SETTING_PLACES.zones ? `Ajustes › ${SETTING_PLACES.shifts} › ${place}` : place;
}
function settingPlace(changes: readonly [string, string[]][]): string {
  const places = new Set(changes.map(([key]) => SETTING_PLACES[key] ?? 'Ajustes'));
  // Nothing she types changed: the row names no screen of its own (re-revisión 3, nit of the setting with no lines).
  if (places.size === 0) return 'Ajustes';
  if (places.size === 1) return [...places][0]!;
  // Shifts and zones share «Envíos»; any other mix starts from Ajustes, which opens them all.
  return [...places].every((place) => place === SETTING_PLACES.shifts || place === SETTING_PLACES.zones) ? SETTING_PLACES.shifts! : 'Ajustes';
}

const QUOTE_STATES: Record<string, string> = {
  borrador: 'Borrador', enviada: 'Enviada', aceptada: 'Aceptada', rechazada: 'Rechazada', cancelada: 'Cancelada',
};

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
    const recipient = text(fields.recipientName);
    if (fields.modality === 'envio') {
      // m2: the zone she picked, by its name in the shop's settings.
      const zone = text(list((await find('setting', SETTING_ID))?.zones).find((item) => item.id === fields.zoneId)?.name);
      const where = [text(fields.address), zone && `zona ${zone}`].filter(Boolean).join(', ');
      if (where || recipient) push([where && `Envío a ${where}`, recipient && `recibe ${recipient}`].filter(Boolean).join('; '));
    } else if (fields.pickupByOther === true) {
      push(`Recoge otra persona${recipient ? `: ${recipient}` : ''}`);
    } else if (recipient) {
      push(`Recoge ${recipient}`);
    }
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
    if (text(fields.note)) push(`Nota: ${text(fields.note)}`);
  } else if (entity === 'quote') {
    if (clientName) push(`Para ${clientName}`);
    // m2: sent or accepted is often what the account has different, when the quote became an order after the copy.
    if (QUOTE_STATES[text(fields.status)]) push(`Estado: ${QUOTE_STATES[text(fields.status)]}`);
    const source = await find('model', fields.modelId);
    const model = text(source?.name);
    const size = text(list(source?.variants).find((item) => item.id === fields.variantId)?.label);
    if (model) push(`Del ramo «${model}»${size ? `, tamaño ${size}` : ''}`);
    const recipe = recipeOfQuote(fields.lines);
    if (recipe) push(`Receta: ${recipe}`);
    // #112: the switch «Precios de temporada» changes the suggested price of each line (re-revisión de #49 m-1, Q1).
    if (fields.useSeasonPrices === true) push('Con precios de temporada');
    const price = cents(fields.finalPriceCents);
    if (price !== null) push(`Precio ${formatMoney(price)}`);
    // #48: «Por presupuesto» saves what the client has; this copy may be the only one (re-revisión 4 nube, m-1).
    const budget = cents(fields.budgetCents);
    if (budget !== null && budget > 0) push(`Presupuesto de la clienta ${formatMoney(budget)}`);
    if (text(fields.finalReason)) push(`Motivo del precio: ${text(fields.finalReason)}`);
    if (text(fields.shareDescription)) push(`Texto para la clienta: «${text(fields.shareDescription)}»`);
  } else if (entity === 'client') {
    const channel = typeof fields.channel === 'string' ? clientContactLine({ channel: fields.channel as never, createdAt: '' }).channel : '';
    if (channel) push(channel);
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
    // Typed in «Más» → «También le dicen» (re-revisión 3 nube 262a, m-D), with the same commas.
    const synonyms = items(fields.synonyms).map(text).filter(Boolean).join(', ');
    if (synonyms) push(`También le dicen: ${synonyms}`);
    if (text(fields.notes)) push(`Nota: ${text(fields.notes)}`);
  } else if (entity === 'setting') {
    // A setting always exists in the account: only what this copy changed has to be typed again.
    for (const [, shown] of settingChanges(fields, account, now)) shown.forEach(push);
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
  // m3: until a pull reaches its last page after the restore, a record missing here may still be in the account.
  const unchecked = raw.length > 0 && (await store.getMeta(META.restorePull)) !== null;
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
  const hidden = new Set(hiddenKeys(await store.getMeta(META.recoveredHidden)));
  return Promise.all(raw.filter((entry) => !entry.deleted).map(async (entry) => {
    // N2: the account gave it back in the version of the copy; what is lost is this phone's change.
    const account = await saved(entry.entity, entry.id);
    const place = entry.entity === 'setting' ? settingPlace(settingChanges(entry.fields, account, now)) : undefined;
    return {
      entity: entry.entity, id: entry.id, label: place ?? label(entry), detail: await detail(entry, find, now, account),
      inAccount: account !== null, ...(unchecked && account === null && { unchecked: true }), ...(place && { place }),
      ...(hidden.has(recordKey(entry.entity, entry.id)) && { hidden: true }),
    };
  }));
}

/** «Borrar …»: the copy leaves the list, and with it the only trace of that record. */
export async function dismissRecovered(store: RecordStore, entity: EntityName, id: string): Promise<void> {
  const kept = (await readRaw(store)).filter((entry) => entry.entity !== entity || entry.id !== id);
  const key = recordKey(entity, id);
  const hidden = hiddenKeys(await store.getMeta(META.recoveredHidden)).filter((other) => other !== key);
  await store.setMeta({
    [META.recovered]: kept.length > 0 ? JSON.stringify(kept) : null,
    [META.recoveredHidden]: hidden.length > 0 ? JSON.stringify(hidden) : null,
  });
}

/**
 * «Ya lo capturé» (sync-perdidas, P-19): the row leaves the list and the copy stays on this phone, so nothing saved
 * after a restore is erased by one tap. Only a record that is in the list can be hidden.
 */
export async function hideRecovered(store: RecordStore, entity: EntityName, id: string): Promise<void> {
  if (!(await readRaw(store)).some((entry) => entry.entity === entity && entry.id === id)) return;
  const key = recordKey(entity, id);
  const hidden = hiddenKeys(await store.getMeta(META.recoveredHidden));
  if (hidden.includes(key)) return;
  await store.setMeta({ [META.recoveredHidden]: JSON.stringify([...hidden, key]) });
}

/** «Volver a mostrarlos» (P-19 B): every record she hid comes back to the list. */
export async function showHiddenRecovered(store: RecordStore): Promise<void> {
  await store.setMeta({ [META.recoveredHidden]: null });
}

/**
 * The raw list, to carry it across a wipe of the store (P-13). It belongs to the account whose restore took it (D-056):
 * the caller carries it only for that account, and another account never sees it. The wiped store has read nothing of
 * the account yet, so it goes with the mark that the account is still to be read (m3).
 */
export async function recoveredMeta(store: RecordStore): Promise<Record<string, string>> {
  const raw = await readRaw(store);
  if (raw.length === 0) return {};
  // P-19: what she already marked «Ya lo capturé» stays hidden after the wipe.
  const hidden = hiddenKeys(await store.getMeta(META.recoveredHidden));
  return {
    [META.recovered]: JSON.stringify(raw), [META.restorePull]: '1',
    ...(hidden.length > 0 && { [META.recoveredHidden]: JSON.stringify(hidden) }),
  };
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
   * «Quitar la copia de …»: the record stays, only this phone's version goes. While the account is still to be read
   * after the restore (re-revisión 2, m3), `action` is null: neither is known to be true yet.
   */
  rows: {
    key: string; entity: EntityName; id: string; label: string; detail: string[];
    action: string | null; datum: string; tone: 'danger'; text: string; spoken: string;
    /**
     * «Ya lo capturé» (sync-perdidas, P-19 B), only on a row whose copy is the only one: it hides the row and keeps the
     * copy, with its own «Deshacer» line. Null on the other rows, where «Quitar la copia» or the account read applies.
     */
    hide: { label: string; text: string; spoken: string } | null;
  }[];
  /**
   * How many she marked «Ya lo capturé» (P-19 B), with the line that says they stay on this phone and the step that
   * shows them again; null when she hid none. Nothing hidden is out of her reach.
   */
  hidden: { text: string; action: string } | null;
}

/** Her own name for a record without one, as P-07's notices say it: «Borrar este ramo». */
const NAMELESS: Record<EntityName, string> = {
  quote: 'esta cotización', quoteMarks118: 'estas marcas', quoteDiscount118: 'este descuento', client: 'esta clienta', material: 'este insumo', model: 'este ramo',
  setting: 'este ajuste', order: 'este pedido', orderMarks118: 'estas marcas del pedido',
  retentionPolicy118: 'esta política de limpieza', retentionAction118: 'esta acción de limpieza', retentionAudit118: 'esta auditoría de limpieza',
  payment: 'este pago', redemption: 'este canje',
  calendarMeta118: 'estas fechas', pageMeta118: 'esta página',
};

/** Where she finds the account's version of a record, to compare it (N2). */
const PLACES: Record<EntityName, string> = {
  quote: 'Cotizar', quoteMarks118: 'Cotizar', quoteDiscount118: 'Cotizar', client: 'Clientes', material: 'Catálogo', model: 'Catálogo',
  setting: 'Precios', order: 'Pedidos', orderMarks118: 'Pedidos',
  retentionPolicy118: 'Ajustes', retentionAction118: 'Ajustes', retentionAudit118: 'Ajustes',
  payment: 'Pedidos', redemption: 'Clientes',
  calendarMeta118: 'Fechas', pageMeta118: 'Mi página',
};

/**
 * `signIn`: «Tu cuenta» shows the sign-in form instead of «Guardar todo ahora» (no account, or its password expired), so a
 * row that still has to read the account names the control that is there (re-revisión 3 nube 262a, nit).
 */
export function recoveredSection(
  entries: readonly RecoveredEntry[],
  { signIn = false, deciding = false }: { signIn?: boolean; deciding?: boolean } = {},
): RecoveredSection | null {
  if (entries.length === 0) return null;
  const hiddenCount = entries.filter((entry) => entry.hidden).length;
  const hidden = hiddenCount === 0 ? null : {
    text: hiddenCount === 1
      ? 'Marcaste 1 registro como ya capturado; su copia sigue guardada en este teléfono.'
      : `Marcaste ${hiddenCount} registros como ya capturados; sus copias siguen guardadas en este teléfono.`,
    action: hiddenCount === 1 ? 'Volver a mostrarlo' : 'Volver a mostrarlos',
  };
  const visible = entries.filter((entry) => !entry.hidden);
  // A copy with nothing she types differently (a setting whose change is not typed in the app) asks to correct nothing.
  const changed = visible.some((entry) => entry.inAccount && (entry.detail?.length ?? 0) > 0);
  const unchecked = visible.some((entry) => entry.unchecked);
  return {
    heading: 'Se perdió al restaurar tu cuenta',
    hidden,
    intro: visible.length === 0
      ? 'Tu cuenta volvió a una copia anterior. Ya capturaste lo que quedó en este teléfono.'
      : unchecked
      ? 'Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono; antes de volver a capturarlo, conéctate para revisar qué tiene tu cuenta.'
      : changed
        ? 'Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono: vuelve a capturar lo que falta y corrige lo que tu cuenta tiene distinto.'
        : 'Tu cuenta volvió a una copia anterior. Esto quedó en este teléfono para que lo vuelvas a capturar.',
    rows: visible.map(({ entity, id, label, detail = [], inAccount, unchecked: notRead, place }) => {
      // A setting is named by where it is typed (m1); its own name in an action stays «este ajuste».
      const about = entity === 'setting' || label === NAMES[entity] ? NAMELESS[entity] : label.charAt(0).toLowerCase() + label.slice(1);
      const capital = about.charAt(0).toUpperCase() + about.slice(1);
      const base = { key: `recuperado:${entity}:${id}`, entity, id, label, detail, tone: 'danger' as const };
      if (notRead) {
        // m3: «Solo está en este teléfono.» and «Borrar …» could both be false until the account is read.
        // While «Esta cuenta es otra» waits for her answer, «Tu cuenta» draws neither the form nor «Guardar todo ahora»:
        // the row names the question she sees instead (fourth re-review, nit 1).
        const datum = deciding
          ? `Falta revisar si tu cuenta lo tiene: primero contesta «${SWITCH_COPY.heading}», arriba.`
          : signIn
            ? 'Falta revisar si tu cuenta lo tiene: escribe tu correo y contraseña y toca «Entrar con mi cuenta».'
            : 'Falta revisar si tu cuenta lo tiene: conéctate y toca «Guardar todo ahora».';
        return { ...base, action: null, datum, text: '', spoken: '', hide: null };
      }
      if (inAccount) {
        const datum = detail.length > 0
          ? `Tu cuenta tiene otra versión, en ${placePath(place ?? PLACES[entity])}: compárala y corrige lo que falte.`
          : 'Tu cuenta tiene otra versión; lo que cambió no se escribe en la app, así que no hay nada que corregir.';
        return { ...base, action: `Quitar la copia de ${about}`, datum,
          text: `La copia de ${about} se borra al salir de aquí.`, spoken: `conservar la copia de ${about}`, hide: null };
      }
      return { ...base, action: `Borrar ${about}`, datum: 'Solo está en este teléfono.',
        text: `${capital} se borra al salir de aquí.`, spoken: `conservar ${about}`,
        hide: { label: 'Ya lo capturé', text: `${capital} se quita de la lista al salir de aquí; su copia sigue en este teléfono.`,
          spoken: `dejar ${about} en la lista` } };
    }),
  };
}
