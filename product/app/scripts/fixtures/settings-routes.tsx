// Offline fixture used by test-settings-routes.mjs. The only substituted services are storage, auth and the notification platform.
import { LibreCaslonText_400Regular } from '@expo-google-fonts/libre-caslon-text';
import { PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { useEffect, useState, type ComponentType } from 'react';
import { BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Fields } from '../../../shared/src/protocol/types';
import { LEGACY_PRICING_V3 } from './legacy-pricing-v3';
import { loadCatalog, readWorkshopPricing, saveMaterial, saveModel, type CatalogDeps } from '../../src/catalog/repository';
import { readOrders, type OrderRecord } from '../../src/order/repository';
import { loadQuotes, openBouquetQuote, saveClient, saveDraft } from '../../src/quote/repository';
import { selectQuoteReference } from '../../src/quote/repository';
import type { SessionApi } from '../../src/shell/useSession';
import { DEFAULT_SPECIAL_DATES, DEFAULT_SPECIAL_DATES_STATE, type SpecialDatesState } from '../../src/specialDates/dates';
import { UnlinkedTransport } from '../../src/sync/http-transport';
import { color } from '../../src/ui/theme';
import { createLastPullStore } from '../../src/shell/syncRefresh';

const transport = new UnlinkedTransport();
const store = new MemoryRecordStore();
const newId = () => crypto.randomUUID();
const deps: CatalogDeps = {
  store, newId, now: () => '2026-11-30T00:00:00Z', author: 'florista-ficticia',
  engine: new SyncEngine(store, transport, { deviceId: 'fixture', deviceCode: 'D1' }, newId),
};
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
  const fields: Fields = { ...SEED_SETTINGS, ...(flags.has('legacy-v3') ? LEGACY_PRICING_V3 : {}) };
  if (flags.has('long')) {
    const count = Number(flags.get('long'));
    const [base] = JSON.parse(String(fields.factors));
    fields.pricingMode = 'independent';
    fields.factors = JSON.stringify([base, ...Array.from({ length: count - 1 }, (_, index) => ({
      ...base, isBase: false, id: 'long-' + index, label: 'Precio ficticio ' + (index + 2),
      multiplier: (2.45 - index * 0.12).toFixed(2),
    }))]);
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
    name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 30000, unitsPerPackage: 3,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const photoKey = flags.has('photo') ? '0123456789abcdef0123456789abcdef' : undefined;
  if (photoKey) {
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
  const catalog = await loadCatalog(store);
  const client = await saveClient(deps, null, { name: 'Florista ficticia', channel: 'whatsapp', phone: '', notes: '' });
  if (client.status !== 'saved') throw new Error('No se creó la ficha de prueba.');
  const clientId = client.id;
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

let initial: ReturnType<typeof seed> | null = null;
const lastPull = createLastPullStore();
const session = { store, images: transport, linkedCode: null };

export function SettingsFixture({ Gate }: { Gate: ComponentType<{ api: SessionApi }> }) {
  const [fonts] = useFonts({ LibreCaslonText_400Regular, PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold });
  const [data, setData] = useState<Awaited<ReturnType<typeof seed>> | null>(null);
  const [phase, setPhase] = useState('lista');
  const [dataScope, setDataScope] = useState('taller-ficticio-A');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(0);
  const [specialDates, setSpecialDates] = useState<SpecialDatesState>(() => new URL(location.href).searchParams.has('sin-fechas')
    ? { ...DEFAULT_SPECIAL_DATES_STATE, dates: [] } : DEFAULT_SPECIAL_DATES_STATE);
  useEffect(() => { void (initial ??= seed()).then(setData); }, []);
  browser.lockFixture = () => setPhase('bloqueada');
  browser.changeScopeFixture = () => setDataScope('taller-ficticio-B');
  browser.pricingFixture = async () => (await loadCatalog(store)).pricing;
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
    ...data, phase, session: { ...session, dataScope }, message, setMessage, pending, ordersEnabled: true,
    preferences: { vibration: false, sounds: true, reminders: true, motion: 'reducido' },
    specialDates, specialDateReminderStatus: 'ready',
    toggleSpecialDates: async (enabled: boolean) => setSpecialDates((current) => ({ ...current, enabled })),
    saveSpecialDate: async ({ id, ...input }: { id?: string; name: string; day: number; month: number }) => {
      const key = id ?? newId();
      setSpecialDates((current) => ({
        ...current,
        dates: id
          ? current.dates.map((date) => date.id === id ? { ...date, ...input } : date)
          : [...current.dates, { ...input, id: key, custom: true }],
      }));
    },
    removeSpecialDate: async (id: string) => setSpecialDates((current) => ({
      ...current, dates: current.dates.filter((date) => date.id !== id),
    })),
    restoreSpecialDates: async () => setSpecialDates((current) => ({
      ...current, dates: [...DEFAULT_SPECIAL_DATES, ...current.dates.filter((date) => date.custom)],
    })),
    lastPull,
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
  } as unknown as SessionApi;
  return <SafeAreaProvider><View style={{ flex: 1, backgroundColor: color.cream }}><Gate api={api} /></View></SafeAreaProvider>;
}
