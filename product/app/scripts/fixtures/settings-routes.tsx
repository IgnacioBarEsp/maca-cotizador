// Offline fixture used by test-settings-routes.mjs. The only substituted services are storage, auth and the notification platform.
import { LibreCaslonText_400Regular } from '@expo-google-fonts/libre-caslon-text';
import { PublicSans_400Regular } from '@expo-google-fonts/public-sans/400Regular';
import { PublicSans_500Medium } from '@expo-google-fonts/public-sans/500Medium';
import { PublicSans_600SemiBold } from '@expo-google-fonts/public-sans/600SemiBold';
import { useFonts } from 'expo-font';
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from 'react';
import { BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { MAX_SHIFTS, MAX_STORED_SHIFTS, type DeliveryShift } from '../../../shared/src/domain/delivery';
import { erasingNotices, LocalWriteScopeError, META, SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Fields } from '../../../shared/src/protocol/types';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { LEGACY_PRICING_V3 } from './legacy-pricing-v3';
import { loadCatalog, readWorkshopPricing, saveMaterial, saveModel, type CatalogDeps } from '../../src/catalog/repository';
import { readOrders, type OrderRecord } from '../../src/order/repository';
import { loadQuotes, openBouquetQuote, saveClient, saveDraft } from '../../src/quote/repository';
import { editDraft as editBudgetDraft, selectQuoteReference } from '../../src/quote/repository';
import type { SessionApi } from '../../src/shell/useSession';
import { createSpecialDatesStore, saveSpecialDateBack, withDateOff, withoutSpecialDate, withSpecialDate, type SpecialDate } from '../../src/specialDates/dates';
import { planSpecialDateReminders } from '../../src/specialDates/notifications';
import { IndexedDbRecordStore } from '../../src/storage/indexeddb-store';
import { UnlinkedTransport } from '../../src/sync/http-transport';
import { color } from '../../src/ui/theme';
import { createLastPullStore } from '../../src/shell/syncRefresh';
import { maskEmail, switchWarning } from '../../src/shell/accountLink';
import { readRecovered, type RecoveredEntry } from '../../src/sync/recovered';
import { readDeliveryQuestions, rebaseDeliveryConflicts, type DeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import { localDate } from '../../../shared/src/domain/quote';
import type { AccountAction, AccountEntry, MyAccount } from '../../../shared/src/domain/accounts';

// «Días y horas de envío» and «Zonas de envío» (P-11, F-18): ?turnos seeds the shifts, dates and zones of the prototype,
// with orders waiting in «Tarde» and «Sábado temprano» and none in «Domingo», so the walkthrough measures a day left
// without shifts and a shift turned off with orders. Fictitious data only (D-031).
const TODAY = localDate(new Date());
const nextDay = (weekday: number, weeksLater = 0) => {
  const date = new Date(`${TODAY}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + ((weekday - date.getUTCDay() + 7) % 7 || 7) + weeksLater * 7);
  return date.toISOString().slice(0, 10);
};
const DELIVERY_SEED: Fields = {
  shifts: JSON.stringify([
    { id: 'manana', label: 'Mañana', start: '11:00', end: '14:00', weekdays: [2, 3, 4, 5, 6] },
    { id: 'manana-lunes', label: 'Mañana de lunes', start: '12:00', end: '14:00', weekdays: [1] },
    { id: 'tarde', label: 'Tarde', start: '16:00', end: '19:00', weekdays: [1, 2, 3, 4, 5, 6] },
    { id: 'noche', label: 'Noche', start: '19:00', end: '21:00', weekdays: [2, 3, 4, 5] },
    { id: 'sabado-temprano', label: 'Sábado temprano', start: '09:00', end: '11:00', weekdays: [6] },
    { id: 'domingo', label: 'Domingo', start: '11:00', end: '13:00', weekdays: [0] },
  ]),
  noDeliveryWeekdays: JSON.stringify([]),
  noDeliveryDates: JSON.stringify([`${TODAY.slice(0, 4)}-12-25` >= TODAY ? `${TODAY.slice(0, 4)}-12-25` : `${Number(TODAY.slice(0, 4)) + 1}-12-25`,
    `${Number(TODAY.slice(0, 4)) + 1}-01-01`]),
  zones: JSON.stringify([
    { id: 'zona-centro', name: 'Zona Centro', suggestedCents: 9000 },
    { id: 'zona-norte', name: 'Zona Norte', suggestedCents: 15000 },
    { id: 'zona-poniente', name: 'Zona Poniente', suggestedCents: 18000 },
    { id: 'zona-sur', name: 'Zona Sur', suggestedCents: 25000 },
  ]),
};
const deliveryCase = new URL(location.href).searchParams.get('turnos');
const deliveryFlag = deliveryCase !== null;
const EARLIER_TARDE: DeliveryShift = {
  id: 'tarde-anterior', label: 'Tarde', start: '16:00', end: '20:00', weekdays: [], off: true, lastWeekdays: [1, 2, 3, 4, 5, 6], replacedBy: 'tarde',
};

function deliverySeedShifts(): DeliveryShift[] {
  const shifts = JSON.parse(String(DELIVERY_SEED.shifts)) as DeliveryShift[];
  if (deliveryCase === 'deshacer') shifts.splice(shifts.findIndex(({ id }) => id === 'tarde') + 1, 0, EARLIER_TARDE);
  if (deliveryCase === 'guardados') return [...shifts, ...Array.from({ length: MAX_STORED_SHIFTS - 1 - shifts.length }, (_, index) => ({
    ...EARLIER_TARDE, id: `tarde-anterior-${index}`, label: `Tarde anterior ${index + 1}`,
  }))];
  const limit = deliveryCase === 'visible' ? MAX_SHIFTS - 1 : deliveryCase === 'reintento' ? MAX_SHIFTS : shifts.length;
  return [...shifts, ...Array.from({ length: limit - shifts.length }, (_, index): DeliveryShift => ({
    id: `turno-ficticio-${index}`, label: `Turno ficticio ${index + 1}`, start: '08:00', end: '09:00', weekdays: [], off: true, lastWeekdays: [1],
  }))];
}
// Built from the fixture's first order, so seed() keeps the lines other walkthroughs replace.
const deliveryOrders = (base: OrderRecord): OrderRecord[] => [
  ['tarde-1', 'D1-0003', 'Pedido ficticio de la tarde', 'tarde', nextDay(3)],
  ['tarde-2', 'D1-0004', 'Pedido ficticio de la tarde', 'tarde', nextDay(5)],
  ['tarde-3', 'D1-0005', 'Pedido ficticio de la tarde', 'tarde', nextDay(5, 1)],
  ['sabado-1', 'D1-0006', 'Pedido ficticio del sábado', 'sabado-temprano', nextDay(6)],
  ['sabado-2', 'D1-0007', 'Pedido ficticio del sábado', 'sabado-temprano', nextDay(6, 1)],
  ...(deliveryCase === 'deshacer' ? [['pedido-del-turno-anterior', 'D1-0008', 'Pedido ficticio del turno anterior', EARLIER_TARDE.id, nextDay(3)]] : []),
].map(([id, folio, description, shiftId, deliveryDate]) => ({ ...base, id: id!, folio: folio!, description: description!, modality: 'envio',
  shiftId: shiftId!, deliveryDate: deliveryDate! }));

async function seedRecoveredDelivery() {
  await store.setMeta({ [META.recovered]: JSON.stringify([{
    entity: 'setting', id: SETTING_ID, deleted: false, fields: {
      shifts: JSON.stringify([{ id: 'turno-perdido', label: 'Turno de recuperación', start: '10:00', end: '14:00', weekdays: [1, 2, 3, 4, 5] }]),
      noDeliveryDates: JSON.stringify([`${Number(TODAY.slice(0, 4)) + 1}-01-15`]),
      zones: JSON.stringify([{ id: 'zona-perdida', name: 'Zona ficticia de recuperación', suggestedCents: 5500 }]),
    },
  }]) });
  return readRecovered(store);
}

// «Cuenta» (#262): ?recuperado fills «Se perdió al restaurar tu cuenta», ?apartado the work of another
// account kept aside (?apartado=sin-correo as a phone linked before #262 keeps it: with no e-mail), and ?cambio makes «Entrar con mi cuenta» open the decision another account gets, as the app's
// link() does; ?cambio=lento answers after LINK_DELAY, to leave the screen before it ends. Fictitious data only (D-031).
const screenFlags = new URL(location.href).searchParams;
const RECOVERED: RecoveredEntry[] = [
  { entity: 'order', id: 'pedido-ficticio', label: 'Pedido D1-0007' },
  { entity: 'payment', id: 'pago-ficticio', label: 'Pago de $350.00' },
];
type Parked = { uid: string; account: string | null; needsEmail: boolean; parkedAt: string; unsent: string; onlyLost: boolean };
// ?apartado=perdido: a row with only what a restore took from that account, nothing to send (rerevisión 2 de 262b, m4).
const PARKED: Parked[] = screenFlags.get('apartado') === 'sin-correo' ? [{
  uid: 'cuenta-ficticia-b', account: null, needsEmail: true, parkedAt: '2026-12-08T18:00:00Z', unsent: '2 pedidos y 1 pago', onlyLost: false,
}] : screenFlags.get('apartado') === 'perdido' ? [{
  uid: 'cuenta-ficticia-b', account: maskEmail('bety.ficticia@floreria-con-un-dominio-largo-ficticio.com'), needsEmail: false,
  parkedAt: '2026-12-08T18:00:00Z', unsent: '3 cosas perdidas al restaurar', onlyLost: true,
}] : [{
  uid: 'cuenta-ficticia-b', account: maskEmail('bety.ficticia@floreria-con-un-dominio-largo-ficticio.com'), needsEmail: false,
  parkedAt: '2026-12-08T18:00:00Z', unsent: '2 pedidos y 1 pago', onlyLost: false,
}];
const SWITCH_PROMPT = { account: maskEmail('ana.ficticia@floreria-con-un-dominio-largo-ficticio.com'), needsEmail: false, unsent: '2 pedidos y 1 pago' };
const LINK_DELAY = 1500;
// The password the fixture takes as another account's, to walk «Esa contraseña es de otra cuenta».
const OTHER_PASSWORD = 'otra-cuenta';

const transport = new UnlinkedTransport();
// With ?guardado the records live in the browser's own store, the one of the web app, so a reload is a closed app.
const keepsRecords = new URL(location.href).searchParams.has('guardado');
const opened = keepsRecords ? IndexedDbRecordStore.open('maca-fixture') : null;
const store = (opened ? new Proxy({}, { get: (_, name: keyof RecordStore) =>
  async (...args: never[]) => ((await opened)[name] as (...values: never[]) => unknown)(...args) }) : new MemoryRecordStore()) as RecordStore;
const newId = () => crypto.randomUUID();
const deps: CatalogDeps = {
  store, newId, now: () => '2026-11-30T00:00:00Z', author: 'florista-ficticia',
  engine: new SyncEngine(store, transport, { deviceId: 'fixture', deviceCode: 'D1' }, newId),
};
if (screenFlags.has('especial') || screenFlags.has('presupuesto')) deps.now = () => new Date().toISOString();
// The app's own store of special dates. With ?fechas-guardadas it lives in localStorage, so it survives a reload.
const memoryDates = new Map<string, string>();
const keepsDates = new URL(location.href).searchParams.has('fechas-guardadas');
const dateStore = createSpecialDatesStore({
  read: async (key) => keepsDates ? localStorage.getItem(key) : memoryDates.get(key) ?? null,
  write: async (key, json) => { if (keepsDates) localStorage.setItem(key, json); else memoryDates.set(key, json); },
});
let scope = 'taller-ficticio-A';
const browser = globalThis as typeof globalThis & Record<string, unknown>;
const backListeners: Array<Parameters<typeof BackHandler.addEventListener>[1]> = [];
BackHandler.addEventListener = (_event, listener) => {
  backListeners.push(listener);
  return { remove() {
    const index = backListeners.indexOf(listener);
    if (index !== -1) backListeners.splice(index, 1);
  } };
};
browser.backFixture = () => [...backListeners].reverse().some((listener) => listener({ type: 'hardwareBackPress', timeStamp: performance.now() }));

async function seed() {
  const flags = new URL(location.href).searchParams;
  if (keepsRecords && (await store.listRecords()).length) {
    return { catalog: await loadCatalog(store), quoteData: await loadQuotes(store), orderData: { ...readOrders([]), orders: [] as OrderRecord[] } };
  }
  const fields: Fields = { ...SEED_SETTINGS, ...(flags.has('legacy-v3') ? LEGACY_PRICING_V3 : {}) };
  if (deliveryFlag) Object.assign(fields, DELIVERY_SEED, { shifts: JSON.stringify(deliverySeedShifts()) });
  if (flags.has('long')) {
    const count = Number(flags.get('long'));
    const [base] = JSON.parse(String(fields.factors));
    fields.pricingMode = 'independent';
    fields.factors = JSON.stringify([base, ...Array.from({ length: count - 1 }, (_, index) => ({
      ...base, isBase: false, id: 'long-' + index, label: 'Precio ficticio ' + (index + 2),
      multiplier: (2.45 - index * 0.12).toFixed(2),
    }))]);
  }
  // A saved list can hold the full price in any place; the screen shows it first.
  if (flags.has('completo-al-final')) {
    const { prices } = readWorkshopPricing(fields);
    fields.pricingMode = 'independent';
    fields.factors = JSON.stringify([...prices.filter(({ isBase }) => !isBase), ...prices.filter(({ isBase }) => isBase)]);
  }
  if (flags.has('full')) {
    const starter = JSON.parse(String(fields.factors));
    fields.factors = JSON.stringify([...starter, ...Array.from({ length: 7 }, (_, index) => ({
      ...starter[2], id: 'f-extra-' + index, label: 'Precio ' + (index + 4),
    }))]);
  }
  if (flags.has('promo')) {
    const { prices } = readWorkshopPricing(fields);
    fields.pricingMode = 'independent';
    fields.factors = JSON.stringify([...prices, {
      id: 'fiesta-promo', label: 'Promoción de Fiesta ficticia', multiplier: '1.6', percent: '60',
      isBase: false, isPromo: true,
    }]);
  }
  await store.applyPullPage([{
    entity: 'setting', id: SETTING_ID, revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false, fields,
  }], {});
  const { id } = await saveMaterial(deps, null, {
    name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: flags.has('caro') ? 712_345 : 30000, unitsPerPackage: 3,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  // La pantalla ya dice que Pedidos está abierto; el motor también, para poder apartar de verdad.
  await store.setMeta({ [META.ordersCapability]: 'orders-v1' });
  // ?fotos: un ramo de demostración distinto en cada ficha (las públicas de landing-archivo). Quien exporta las copia a public/.
  const demoPhoto = async (index: number): Promise<string | undefined> => {
    if (!flags.has('fotos')) return undefined;
    const file = ['demo-rosas-rojas', 'demo-tulipanes', 'demo-rosas-pastel', 'demo-girasoles', 'demo-blanco-hortensia'][index % 5]!;
    const response = await fetch(`/${file}.webp`);
    if (!response.ok) throw new Error(`Falta la foto de demostración ${file}.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const key = String(index + 1).repeat(32);
    await store.setMeta({ ['img:' + key]: 'image/webp;' + btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')) });
    return key;
  };
  const photoKey = flags.has('fotos') ? await demoPhoto(0) : flags.has('photo') ? '0123456789abcdef0123456789abcdef' : undefined;
  if (photoKey && !flags.has('fotos')) {
    const response = await fetch('/fixture-bouquet.webp');
    if (!response.ok) throw new Error('Falta la foto ficticia.');
    const bytes = new Uint8Array(await response.arrayBuffer());
    const base64 = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
    await store.setMeta({ ['img:' + photoKey]: 'image/webp;' + base64 });
  }
  await saveModel(deps, null, {
    name: 'Ramo ficticio', description: '', variants: [], active: true, photoKey,
    recipe: [{ materialId: id, measure: 'unidad', qty: '2', alternatives: [] }],
  });
  // «Por presupuesto» (#48, F-04): ?presupuesto adds bouquets at $780, $1,040 and $1,560 al 100 % (Luna also in «Grande»),
  // one of five figures, Jardín at $10,400.00, for text at 200 % at 320 dp (revisión nube #48, m2), and an accepted Luna
  // at $750.00 for «último». Fictitious data only (D-031).
  const budgetModels: Record<string, string> = {};
  if (flags.has('presupuesto')) {
    let shown = 0;
    for (const [name, qty, variants] of [
      ['Ramo Luna', '3', [{ id: 'grande', label: 'Grande', multiplier: '2' }]], ['Ramo Sol', '4', []], ['Ramo Atardecer', '6', []],
      ['Ramo Jardín', '40', []],
    ] as const) {
      const saved = await saveModel(deps, null, {
        name, description: '', variants: [...variants], active: true, photoKey: await demoPhoto(shown += 1) ?? photoKey,
        recipe: [{ materialId: id, measure: 'unidad', qty, alternatives: [] }],
      });
      budgetModels[name] = saved.id;
    }
  }
  // «Ramo especial» (#49, F-03): ?especial adds a flower (with season price), a foliage, a paper and a ribbon by the meter
  // (Rosa ficticia is already there at $100.00 el tallo). Fictitious data only (D-031).
  if (flags.has('especial')) {
    for (const [name, kind, recipeUnit, packagePriceCents, seasonPriceCents] of [
      ['Lisianthus ficticio', 'flor', 'tallo', 1800, 3000], ['Eucalipto ficticio', 'follaje', 'varita', 1200, null],
      ['Papel kraft ficticio', 'insumo', 'pliego', 1600, null], ['Cinta de satín ficticia', 'insumo', 'metro', 2000, null],
    ] as const) {
      await saveMaterial(deps, null, {
        name, kind, recipeUnit, packagePriceCents, unitsPerPackage: 1, seasonPriceCents, applyFactor: true, synonyms: [], notes: '', active: true,
      });
    }
  }
  const catalog = await loadCatalog(store);
  const client = await saveClient(deps, null, { name: 'Florista ficticia', channel: 'whatsapp', phone: '', notes: '' });
  if (client.status !== 'saved') throw new Error('No se creó la ficha de prueba.');
  const clientId = client.id;
  const luna = catalog.models.find((model) => model.id === budgetModels['Ramo Luna']);
  if (luna) {
    const charged = await saveDraft(deps, editBudgetDraft(openBouquetQuote(luna, catalog.materials, catalog.factors, null, false, catalog.pricing.mode), { clientId, finalPriceCents: 75000 }));
    const record = (await store.getRecord('quote', charged.id))!;
    await store.applyPullPage([{ ...record, revision: record.revision + 1, seq: record.seq + 1, fields: { ...record.fields, status: 'aceptada',
      sentAt: '2026-11-20T10:00:00Z', acceptedAt: '2026-11-20T11:00:00Z', validUntil: '2099-12-31', shareDepositPercent: 50, shareImage: false } }], {});
  }
  const draft = openBouquetQuote(catalog.models[0]!, catalog.materials, catalog.factors, null, false, catalog.pricing.mode);
  await saveDraft(deps, { ...draft, clientId, title: 'Cotización de prueba' });
  if (flags.has('promo')) {
    const promoQuote = (await loadQuotes(store)).quotes.find((quote) => quote.title === 'Cotización de prueba');
    if (promoQuote) await saveDraft(deps, { ...selectQuoteReference(draft, 'fiesta-promo'), id: promoQuote.id, clientId, title: 'Cotización de prueba' });
  }
  const orderQuote = await saveDraft(deps, { ...draft, title: 'Cotización de otro pedido' });
  const order = (id: string, folio: string, description: string): OrderRecord => ({
    id, folio, quoteId: orderQuote.id, clientId: null, modelId: null, origin: 'propio', description, itemsCents: 52000, shippingCents: 0,
    totalCents: 52000, state: 'confirmado', stateHistory: [], modality: 'recoleccion', deliveryDate: '2026-11-30', shiftId: null,
    deliveryTime: null, createdAt: deps.now(), createdBy: deps.author, pending: false, practice: false, lines: draft.lines,
    fields: {}, folioReview: false,
  });
  const orderData = { ...readOrders([]), orders: [order('other-order', 'D1-0001', 'Otro pedido'), order('target-order', 'D1-0002', 'Pedido seleccionado')] };
  return { catalog, quoteData: await loadQuotes(store), orderData };
}

let lunaId = '';
/** «Ramo Luna» never reached the account; «Ramo Sol» did, and only its last change was refused; a client was edited twice.
 * With ?avisos=doble, «Ramo Luna» was saved again before the first answer, so the account refused it twice. */
async function seedNotices() {
  const flags = new URL(location.href).searchParams;
  if (!flags.has('avisos')) return null;
  if (keepsRecords && (await store.listFailed()).length) return { ...await readNotices(), catalog: await loadCatalog(store) };
  await store.applyPushResults({ records: [], conflicts: [], failed: [], removeOpIds: (await store.listPending()).map(({ op }) => op.opId) });
  const material = (await loadCatalog(store)).materials[0]!;
  const recipe = [{ materialId: material.id, measure: 'unidad' as const, qty: '2', alternatives: [] }];
  for (const name of ['Ramo Luna', 'Ramo Sol']) await saveModel(deps, null, { name, description: '', variants: [], active: true, recipe });
  const [luna, sol] = await store.listPending();
  lunaId = luna!.op.entityId;
  if (flags.get('avisos') === 'doble') await deps.engine.update('model', lunaId, { description: 'Más rosas' });
  const again = (await store.listPending()).slice(2);
  const records = await store.listRecords();
  const remote = (id: string) => ({ ...records.find((entry) => entry.id === id)!, revision: 2, seq: 9, updatedBy: null, lastOpId: null });
  const client = records.find(({ entity }) => entity === 'client')!;
  await store.applyPushResults({
    records: [remote(sol!.op.entityId)], removeOpIds: [],
    failed: [{ ...luna!, reason: 'bad_fields:name:texto', record: null }, ...again.map((entry) => ({ ...entry, reason: 'unknown_record', record: null })),
      { ...sol!, reason: 'bad_fields:name:texto', record: remote(sol!.op.entityId) }],
    conflicts: [{ opId: 'op-clienta', current: remote(client.id), op: { ...luna!.op, opId: 'op-clienta', entity: 'client', entityId: client.id, kind: 'update', fields: { notes: 'Nota ficticia' } } }],
  });
  return { ...await readNotices(), catalog: await loadCatalog(store) };
}

async function readNotices() {
  const [records, pending, failed, conflicts] = await Promise.all([store.listRecords(), store.listPending(), store.listFailed(), store.listConflicts()]);
  return { failed, conflicts, erasingFailed: erasingNotices({ records, pending, failed, conflicts }) };
}

let initial: ReturnType<typeof seed> | null = null;
let seededNotices: ReturnType<typeof seedNotices> | null = null;
const lastPull = createLastPullStore();
// P-21/P-22 «Cuenta» (?cuenta=admin|colaboradora): a linked phone of an administrator with a request waiting, or of a
// helper. Fictitious names and addresses only (D-031, D-060).
const accountFlag = screenFlags.get('cuenta');
const SELF: MyAccount | null = accountFlag === 'admin' ? { uid: 'ficticia-1', name: 'Ana Ficticia', role: 'admin', permissions: ['catalogo', 'pedidos'], pending: 1 }
  : accountFlag === 'colaboradora' ? { uid: 'ficticia-3', name: 'Berta Ficticia', role: 'colaboradora', permissions: ['pedidos'] } : null;
// A linked phone has read its account: «Guardado y avisos» says «Guardado · 10:42 a. m.», as B-R2 (NUBE-174C).
// Fictitious time; the app sets it after each full read (META.lastPullAt).
const FIXTURE_LAST_PULL = '2026-12-14T16:42:00Z';
if (SELF) lastPull.set(FIXTURE_LAST_PULL);
// That read came with a sync report that left nothing waiting (#402, review 6: without a report a linked phone says
// «Comprobando…»). A phone with no account has no report.
const FIXTURE_REPORT = SELF ? { state: 'synced' as const, pushed: 0, conflicts: 0, gone: 0, failed: 0, pulled: 0, pending: 0, epochChanged: false } : null;
const PEOPLE: AccountEntry[] = [
  { uid: 'ficticia-1', name: 'Ana Ficticia', email: 'ana@ejemplo.test', emailVerified: true, role: 'admin', status: 'activa', permissions: ['catalogo', 'pedidos'], requestedAt: null },
  { uid: 'ficticia-2', name: 'Carla Ficticia', email: 'carla@ejemplo.test', emailVerified: true, role: 'admin', status: 'activa', permissions: ['catalogo', 'pedidos'], requestedAt: null },
  { uid: 'ficticia-3', name: 'Berta Ficticia', email: 'berta@ejemplo.test', emailVerified: true, role: 'colaboradora', status: 'activa', permissions: ['pedidos'], requestedAt: null },
  { uid: 'ficticia-4', name: 'Dora Ficticia', email: 'dora@ejemplo.test', emailVerified: false, role: 'colaboradora', status: 'pendiente', permissions: [], requestedAt: '2026-12-13T18:00:00.000Z' },
];
const session = { store, images: transport, linkedCode: SELF ? 'TALLER-FICTICIO' : null };
// #352 (P-39, ?tutorial): the tutorial of Precios not seen yet on this phone; «Entendido» counts its marks.
const tutorialFlag = screenFlags.has('tutorial');

export function SettingsFixture({ Gate }: { Gate: ComponentType<{ api: SessionApi }> }) {
  const [fonts] = useFonts({ LibreCaslonText_400Regular, PublicSans_400Regular, PublicSans_500Medium, PublicSans_600SemiBold });
  const [data, setData] = useState<Awaited<ReturnType<typeof seed>> | null>(null);
  const [phase, setPhase] = useState('lista');
  const [account, setAccount] = useState<MyAccount | null>(SELF);
  const [people, setPeople] = useState<AccountEntry[] | null>(null);
  const [accountNote, setAccountNote] = useState('');
  const [dataScope, setDataScope] = useState('taller-ficticio-A');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(0);
  const [deliveryQuestions, setDeliveryQuestions] = useState<DeliveryQuestion[]>([]);
  const [tutorialSeen, setTutorialSeen] = useState(!tutorialFlag);
  // The delivery rules and their questions are read from the store, as the app's session does after each write.
  const refreshDelivery = async () => {
    const records = await store.listRecords();
    setData((current) => current && { ...current, orderData: { ...readOrders(records), orders: current.orderData.orders } });
    setDeliveryQuestions(await readDeliveryQuestions(store));
  };
  // The other phone wrote the same shift first: its record wins and this phone's waiting write comes back as a conflict,
  // as the server answers `stale_revision`. The app applies its operations again and only asks about the same datum.
  const syncDelivery = async (change: (shifts: DeliveryShift[]) => DeliveryShift[], accepted = false) => {
    const existing = (await store.getRecord('setting', SETTING_ID))!;
    const shifts = JSON.parse(String(existing.fields.shifts)) as DeliveryShift[];
    const remote = { ...existing, revision: existing.revision + 1, seq: existing.seq + 1,
      fields: { ...existing.fields, shifts: JSON.stringify(change(shifts)) } };
    const waiting = (await store.listPending()).filter(({ op }) => op.entity === 'setting');
    if (waiting.length === 0) {
      await store.applyPullPage([remote], {});
    } else {
      const removeOpIds = waiting.map(({ op }) => op.opId);
      await store.applyPushResults({ records: [remote], removeOpIds, failed: [],
        conflicts: accepted ? [] : waiting.map(({ op }) => ({ opId: op.opId, op, current: remote })) });
      if (!accepted) await rebaseDeliveryConflicts(deps, TODAY);
    }
    await refreshDelivery();
    return readDeliveryQuestions(store);
  };
  browser.deliveryFromOtherPhone = async (id: string, start: string, end: string) => {
    const questions = await syncDelivery((shifts) => shifts.map((shift) => shift.id === id ? { ...shift, start, end } : shift));
    return { questions: questions.length };
  };
  browser.deliveryAcceptHours = () => syncDelivery((shifts) => shifts, true);
  browser.deliveryFullFromOtherPhone = (shifts: DeliveryShift[]) => syncDelivery(() => shifts);
  browser.deliveryTakeOrder = (shiftId: string) => {
    setData((current) => {
      if (!current) return current;
      const { orders } = current.orderData;
      const order = { ...orders[0]!, id: 'pedido-nuevo-de-turno', folio: 'D1-0009', description: 'Pedido ficticio nuevo',
        modality: 'envio' as const, shiftId, deliveryDate: nextDay(1) };
      return { ...current, orderData: { ...current.orderData, orders: [...orders, order] } };
    });
  };
  browser.deliveryFixture = async () => {
    const existing = (await store.getRecord('setting', SETTING_ID))!;
    return { shifts: JSON.parse(String(existing.fields.shifts)), zones: JSON.parse(String(existing.fields.zones)),
      noDeliveryDates: JSON.parse(String(existing.fields.noDeliveryDates)), questions: (await readDeliveryQuestions(store)).length,
      orderShiftIds: data?.orderData.orders.map(({ shiftId }) => shiftId) ?? [] };
  };
  const [recovered, setRecovered] = useState<RecoveredEntry[]>(screenFlags.has('recuperado') ? RECOVERED : []);
  const [parked, setParked] = useState<Parked[]>(screenFlags.has('apartado') ? PARKED : []);
  const [switchPrompt, setSwitchPrompt] = useState<typeof SWITCH_PROMPT | null>(null);
  // What the screen asked of the session, so the walkthrough checks the keep went with the e-mail she typed.
  const [links, setLinks] = useState<{ email: string; keepUnsent: boolean }[]>([]);
  browser.accountFixture = () => ({
    recovered: recovered.filter(({ hidden }) => !hidden).map(({ label }) => label), parked: parked.map(({ uid }) => uid), switchPrompt: switchPrompt !== null, links,
  });
  const specialDates = useSyncExternalStore(dateStore.subscribe, dateStore.getSnapshot);
  useEffect(() => { void dateStore.load(); }, []);
  // With ?avisos, the rejected changes and the conflict of the store; without it, the lists the other walkthroughs fill.
  const [notices, setNotices] = useState<Awaited<ReturnType<typeof seedNotices>>>(null);
  useEffect(() => { void (initial ??= seed()).then(async (seeded) => {
    setNotices(await (seededNotices ??= seedNotices()));
    if (deliveryCase === 'recuperado') setRecovered(await seedRecoveredDelivery());
    setData(seeded);
  }); }, []);
  // P-11 (?turnos), apart from seed(): the shifts come from the stored setting, and orders wait in «Tarde» and «Sábado
  // temprano».
  const deliverySeeded = useRef(false);
  useEffect(() => {
    if (!deliveryFlag || !data || deliverySeeded.current) return;
    deliverySeeded.current = true;
    void store.listRecords().then((records) => setData((current) => current && { ...current,
      orderData: { ...readOrders(records), orders: [...current.orderData.orders, ...deliveryOrders(current.orderData.orders[0]!)] } }));
  }, [data]);
  browser.lockFixture = () => setPhase('bloqueada');
  browser.changeScopeFixture = () => { scope = 'taller-ficticio-B'; setDataScope(scope); };
  browser.remindersFixture = () => dateStore.getSnapshot().enabled
    ? planSpecialDateReminders(dateStore.getSnapshot().dates, new Date()).map(({ content }) => content.data.name) : [];
  browser.noticesFixture = async () => ({
    failed: (await store.listFailed()).map(({ op }) => String(op.fields.name)), conflicts: (await store.listConflicts()).length,
    models: (await loadCatalog(store)).models.map(({ name }) => name),
  });
  // The other ways a notice changes while «Deshacer» is open: the bouquet is saved again, and the account refuses that too.
  browser.saveAgainFixture = async (refused: boolean) => {
    const op = await deps.engine.update('model', lunaId, { description: 'Otra vez' });
    if (refused) {
      const entry = (await store.listPending()).find((item) => item.op.opId === op.opId)!;
      await store.applyPushResults({ records: [], removeOpIds: [], conflicts: [], failed: [{ ...entry, reason: 'unknown_record', record: null }] });
    }
    setNotices({ ...await readNotices(), catalog: await loadCatalog(store) });
  };
  const removeNotice = async (from: string | undefined, write: () => Promise<void>) => {
    if (from !== undefined && from !== scope) throw new LocalWriteScopeError();
    await write();
    setNotices({ ...await readNotices(), catalog: await loadCatalog(store) });
    return true;
  };
  browser.pricingFixture = async () => (await loadCatalog(store)).pricing;
  browser.quotesFixture = async () => (await loadQuotes(store)).quotes;
  browser.pricingPendingFixture = async () => (await store.listPending()).filter(({ op }) => op.entity === 'setting').length;
  browser.priceFromOtherPhone = async (base = false) => {
    const existing = (await store.getRecord('setting', SETTING_ID))!;
    const pricing = readWorkshopPricing(existing.fields);
    const fields = { ...existing.fields, pricingMode: 'independent', factors: JSON.stringify(pricing.prices.map((row) =>
      base && row.isBase ? { ...row, multiplier: '3' }
        : !base && row.id === 'f80' ? { ...row, multiplier: '1.65', isPromo: true } : row)) };
    await store.applyPullPage([{ ...existing, revision: existing.revision + 1, seq: existing.seq + 1, fields }], {});
    const catalog = await loadCatalog(store);
    setData((current) => current && { ...current, catalog });
  };
  browser.movePriceFromOtherPhone = async (id: string) => {
    const existing = (await store.getRecord('setting', SETTING_ID))!;
    const { prices } = readWorkshopPricing(existing.fields);
    const moved = prices.find((price) => price.id === id)!;
    const fields = { ...existing.fields, factors: JSON.stringify([...prices.filter((price) => price.id !== id), moved]) };
    await store.applyPullPage([{ ...existing, revision: existing.revision + 1, seq: existing.seq + 1, fields }], {});
    const catalog = await loadCatalog(store);
    setData((current) => current && { ...current, catalog });
  };
  if (!fonts || !data) return null;
  const api = {
    busy: false, report: FIXTURE_REPORT, web: null,
    ...data, phase, session: { ...session, dataScope }, message, setMessage, pending, ordersEnabled: true,
    deliveryQuestions,
    account, people, accountNote, clearAccountNote: () => setAccountNote(''),
    refreshAccount: async () => undefined,
    loadPeople: async () => setPeople((current) => current ?? PEOPLE),
    changePerson: async (uid: string, change: AccountAction) => {
      setPeople((current) => (current ?? PEOPLE).flatMap((entry) => entry.uid !== uid ? [entry]
        : change.action === 'rechazar' || change.action === 'quitar' ? []
          : [{ ...entry, status: 'activa' as const, role: change.role, permissions: change.permissions }]));
      if (change.action === 'aprobar' || change.action === 'rechazar') setAccount((current) => current && { ...current, pending: 0 });
      return true;
    },
    register: async () => { setAccountNote('Listo: tu solicitud llegó a las administradoras. Cuando te aprueben, entra con «Iniciar sesión».'); return true; },
    signOut: async () => { setAccount(null); setAccountNote('Cerraste sesión. Lo que guardes ahora se queda solo en este teléfono.'); return true; },
    // #174: «Cambiar contraseña» never reaches a server here; «mala» stands for a wrong current password.
    changeMyPassword: async (current: string) => current === 'mala'
      ? { ok: false as const, message: 'Tu contraseña actual no es correcta.', field: 'current' as const }
      : { ok: true as const },
    deleteMyAccount: async () => { setAccount(null); setAccountNote('Borraste tu cuenta. Este teléfono ya no entra con ella.'); return true; },
    preferences: { vibration: false, sounds: true, reminders: true, motion: 'reducido' },
    specialDates, specialDateReminderStatus: 'ready', specialDatesSupported: !new URL(location.href).searchParams.has('web'),
    toggleSpecialDates: (enabled: boolean) => dateStore.save((current) => ({ ...current, enabled })),
    saveSpecialDate: (date: SpecialDate) => dateStore.save((current) => withSpecialDate(current, date)),
    turnSpecialDate: (id: string, on: boolean) => dateStore.save((current) => withDateOff(current, id, !on)),
    removeSpecialDate: (id: string) => dateStore.save((current) => withoutSpecialDate(current, id)),
    // True only when the date is in the list once saved, as in the app (r3).
    bringBackSpecialDate: (date: SpecialDate) => saveSpecialDateBack((update) => dateStore.save(update), date),
    erasingFailed: new Map(),
    lastPull,
    // Every session field «Cuenta» reads (DeviceScreen), so its walkthrough draws what the app draws.
    sync: async () => true,
    link: async (email: string, password: string, { keepUnsent = false }: { keepUnsent?: boolean } = {}) => {
      setLinks((current) => [...current, { email, keepUnsent }]);
      if (!screenFlags.has('cambio') || !email || !password) {
        setMessage('En esta prueba no se entra a ninguna cuenta.');
        return false;
      }
      if (screenFlags.get('cambio') === 'lento') await new Promise((resolve) => setTimeout(resolve, LINK_DELAY));
      // As the app: another account with this phone's unsent work opens the decision and refuses until she answers it.
      if (!keepUnsent) {
        setSwitchPrompt(SWITCH_PROMPT);
        setMessage(switchWarning(3));
        return false;
      }
      setSwitchPrompt(null);
      setMessage('');
      return true;
    },
    recovered,
    dismissRecovered: async (entity: string, id: string) => {
      setRecovered((current) => current.filter((entry) => entry.entity !== entity || entry.id !== id));
      return true;
    },
    // P-19 B: hides the row and keeps it, like the session does with META.recoveredHidden.
    hideRecovered: async (entity: string, id: string) => {
      setRecovered((current) => current.map((entry) => (entry.entity === entity && entry.id === id ? { ...entry, hidden: true } : entry)));
      return true;
    },
    showHiddenRecovered: async () => {
      setRecovered((current) => current.map(({ hidden: _hidden, ...entry }) => entry));
      return true;
    },
    switchPrompt,
    clearSwitchPrompt: () => setSwitchPrompt(null),
    localPrompt: null,
    clearLocalPrompt: () => undefined,
    returnToPrevious: async (password: string) => {
      if (!password) return false;
      setSwitchPrompt(null);
      return true;
    },
    parked,
    signInParked: async (uid: string, password: string, { email = '' }: { keepUnsent?: boolean; email?: string } = {}) => {
      if (!password || (parked.find((entry) => entry.uid === uid)?.needsEmail && !email.trim())) return false;
      setParked((current) => current.filter((entry) => entry.uid !== uid));
      return true;
    },
    discardParked: async (uid: string, password: string, email = '') => {
      const needsEmail = parked.find((entry) => entry.uid === uid)?.needsEmail ?? false;
      if (needsEmail && !email.trim()) return false;
      if (password === OTHER_PASSWORD) {
        setMessage(needsEmail ? 'Ese correo es de otra cuenta. No se borró nada.' : 'Esa contraseña es de otra cuenta. No se borró nada.');
        return false;
      }
      setParked((current) => current.filter((entry) => entry.uid !== uid));
      return true;
    },
    welcomeReady: true, welcomeOpen: false, firstTip: false,
    pricingTutorialSeen: tutorialSeen,
    finishPricingTutorial: () => { setTutorialSeen(true); browser.tutorialMarks = (Number(browser.tutorialMarks) || 0) + 1; },
    failed: [], conflicts: [], remindersAvailable: true, reminderStatus: 'ready',
    requestUnlock: async () => setPhase('lista'), dismissConflict: async () => true,
    change: async (action: (deps: CatalogDeps) => Promise<unknown>) => {
      try {
        const result = await action(deps);
        const catalog = await loadCatalog(store);
        const quoteData = await loadQuotes(store);
        setData((current) => current && { ...current, catalog, quoteData });
        setPending(1);
        return result;
      } catch (error) {
        setMessage(String(error));
        return null;
      }
    },
    ...(notices && {
      ...notices,
      discardFailed: (opId: string | readonly string[], { dataScope: from, erases }: { dataScope?: string; erases?: boolean } = {}) =>
        removeNotice(from, () => deps.engine.discardFailed(opId, erases)),
      dismissConflict: (opId: string, from?: string) => removeNotice(from, () => store.clearConflict(opId)),
    }),
  } as unknown as SessionApi;
  // ?presupuesto (#416): los pedidos guardados de verdad se suman a los de ejemplo, que solo viven en la pantalla.
  if (new URLSearchParams(location.search).has('presupuesto')) {
    const plain = api.change;
    api.change = (async (action: (deps: CatalogDeps) => Promise<unknown>) => {
      const result = await plain(action as never);
      const real = readOrders(await store.listRecords());
      setData((current) => current && { ...current, orderData: { ...real,
        orders: [...current.orderData.orders.filter(({ id }) => !real.orders.some((order) => order.id === id)), ...real.orders] } });
      return result;
    }) as SessionApi['change'];
  }
  // P-11 (?turnos), apart from the change() other walkthroughs replace: after each write the delivery rules and their
  // questions are read again, and an error shows its own words, as the app's session does.
  if (deliveryFlag) {
    const plain = api.change;
    api.change = (async (action: (deps: CatalogDeps) => Promise<unknown>) => {
      const result = await plain(action as never);
      await refreshDelivery();
      if (result === null) setMessage((current) => current.replace(/^Error: /, ''));
      return result;
    }) as SessionApi['change'];
  }
  return <SafeAreaProvider><View style={{ flex: 1, backgroundColor: color.cream }}><Gate api={api} /></View></SafeAreaProvider>;
}
