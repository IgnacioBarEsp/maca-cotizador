// Offline fixture used by test-catalog-tabs.mjs with fictitious catalog data and versioned demo photos only.
import { LibreCaslonText_400Regular } from '@expo-google-fonts/libre-caslon-text';
import { LibreFranklin_400Regular } from '@expo-google-fonts/libre-franklin/400Regular';
import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_600SemiBold } from '@expo-google-fonts/libre-franklin/600SemiBold';
import { useFonts } from 'expo-font';
import { useEffect, useState, type ComponentType } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, saveModel, type CatalogDeps } from '../../src/catalog/repository';
import { readOrders } from '../../src/order/repository';
import { loadQuotes } from '../../src/quote/repository';
import type { SessionApi } from '../../src/shell/useSession';
import { UnlinkedTransport } from '../../src/sync/http-transport';
import { color } from '../../src/ui/theme';

const transport = new UnlinkedTransport();
const store = new MemoryRecordStore();
const newId = () => crypto.randomUUID();
const deps: CatalogDeps = {
  store, newId, now: () => '2026-12-04T00:00:00Z', author: 'florista-ficticia',
  engine: new SyncEngine(store, transport, { deviceId: 'fixture', deviceCode: 'D1' }, newId),
};

const DEMO_PHOTOS = [
  ['11111111111111111111111111111111', '/demo-rosas-pastel.webp'],
  ['22222222222222222222222222222222', '/demo-girasoles.webp'],
  ['33333333333333333333333333333333', '/demo-tulipanes.webp'],
  ['44444444444444444444444444444444', '/demo-blanco-hortensia.webp'],
  ['55555555555555555555555555555555', '/demo-silvestres.webp'],
  ['66666666666666666666666666666666', '/demo-rosas-rojas.webp'],
] as const;

async function loadPhoto(key: string, path: string) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Falta la foto demo ${path}.`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const base64 = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
  await store.setMeta({ ['img:' + key]: 'image/webp;' + base64 });
}

async function seed() {
  await store.applyPullPage([{
    entity: 'setting', id: SETTING_ID, revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false,
    fields: { ...SEED_SETTINGS },
  }], {});

  for (const [key, path] of DEMO_PHOTOS) await loadPhoto(key, path);
  // `?vacio=1`: el catálogo sin ramos ni insumos, para la captura del estado vacío (Fable, #414).
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('vacio') === '1') {
    return { catalog: await loadCatalog(store), quoteData: await loadQuotes(store), orderData: readOrders([]) };
  }

  // Supplies have no photo here: the demo photos are finished bouquets, so supplies show their loose drawing (D-06).
  const supplies = [
    { name: 'Rosa pastel', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 24000, unitsPerPackage: 24, synonyms: ['rosa suave'], photoKey: null, active: true },
    { name: 'Eucalipto', kind: 'follaje', recipeUnit: 'manojo', packagePriceCents: 17000, unitsPerPackage: 10, synonyms: ['follaje'], photoKey: null, active: true },
    { name: 'Girasol', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 15000, unitsPerPackage: 10, synonyms: [], photoKey: null, active: true },
    { name: 'Tulipán', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 22000, unitsPerPackage: 10, synonyms: [], photoKey: null, active: true },
    { name: 'Hortensia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 28000, unitsPerPackage: 4, synonyms: [], photoKey: null, active: true },
    { name: 'Rosa roja', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 26000, unitsPerPackage: 24, synonyms: [], photoKey: null, active: true },
    { name: 'Pellón', kind: 'insumo', recipeUnit: 'pieza', packagePriceCents: 0, unitsPerPackage: 1, synonyms: [], photoKey: null, active: true },
    { name: 'Listón satinado', kind: 'insumo', recipeUnit: 'metro', packagePriceCents: 9000, unitsPerPackage: 30, synonyms: [], photoKey: null, active: true },
    { name: 'Papel mate', kind: 'insumo', recipeUnit: 'pliego', packagePriceCents: 11000, unitsPerPackage: 15, synonyms: [], photoKey: null, active: false },
  ] as const;

  const ids: Record<string, string> = {};
  for (const item of supplies) {
    // P-54: el tulipán tiene precio en temporada (del paquete), para la segunda línea de su fila.
    const saved = await saveMaterial(deps, null, {
      ...item, seasonPriceCents: item.name === 'Tulipán' ? 18000 : null, applyFactor: true, notes: '', synonyms: [...item.synonyms],
    });
    ids[item.name] = saved.id;
  }

  const bouquets = [
    { name: 'Rosas pastel', photoKey: DEMO_PHOTOS[0][0], active: true, recipe: [{ materialId: ids['Rosa pastel']!, measure: 'unidad' as const, qty: '12', alternatives: [] }] },
    { name: 'Girasoles de campo', photoKey: DEMO_PHOTOS[1][0], active: true, recipe: [{ materialId: ids['Girasol']!, measure: 'unidad' as const, qty: '10', alternatives: [] }] },
    { name: 'Tulipanes de primavera', photoKey: DEMO_PHOTOS[2][0], active: true, recipe: [{ materialId: ids['Tulipán']!, measure: 'unidad' as const, qty: '10', alternatives: [] }] },
    { name: 'Hortensia blanca', photoKey: DEMO_PHOTOS[3][0], active: true, recipe: [{ materialId: ids['Hortensia']!, measure: 'unidad' as const, qty: '4', alternatives: [] }] },
    { name: 'Silvestres de la casa', photoKey: DEMO_PHOTOS[4][0], active: true, recipe: [{ materialId: ids['Eucalipto']!, measure: 'unidad' as const, qty: '3', alternatives: [] }] },
    { name: 'Rosas para celebrar', photoKey: DEMO_PHOTOS[5][0], active: true, recipe: [{ materialId: ids['Rosa roja']!, measure: 'unidad' as const, qty: '18', alternatives: [] }] },
    { name: 'Tarde de girasoles', photoKey: DEMO_PHOTOS[1][0], active: true, recipe: [{ materialId: ids['Girasol']!, measure: 'unidad' as const, qty: '12', alternatives: [] }] },
    { name: 'Rosas y follaje', photoKey: DEMO_PHOTOS[0][0], active: true, recipe: [{ materialId: ids['Rosa pastel']!, measure: 'unidad' as const, qty: '20', alternatives: [] }] },
    // P-54: dos archivados, que viven en la hoja «Archivados (2)» al final de Ramos.
    { name: 'Lirios de otoño', photoKey: DEMO_PHOTOS[3][0], active: false, recipe: [{ materialId: ids['Hortensia']!, measure: 'unidad' as const, qty: '6', alternatives: [] }] },
    { name: 'Campo dorado', photoKey: null, active: false, recipe: [{ materialId: ids['Girasol']!, measure: 'unidad' as const, qty: '8', alternatives: [] }] },
  ];
  // P-54: con tamaños, la tarjeta dice «Desde» el menor precio.
  const sizes: Record<string, { id: string; label: string; multiplier: string }[]> = {
    'Rosas pastel': [{ id: 'mediano', label: 'Mediano', multiplier: '1.5' }, { id: 'grande', label: 'Grande', multiplier: '2' }],
    'Tarde de girasoles': [{ id: 'grande', label: 'Grande', multiplier: '1.5' }],
  };
  for (const bouquet of bouquets) {
    await saveModel(deps, null, { ...bouquet, description: '', variants: sizes[bouquet.name] ?? [] });
  }

  return { catalog: await loadCatalog(store), quoteData: await loadQuotes(store), orderData: readOrders([]) };
}

let initial: ReturnType<typeof seed> | null = null;
const session = { store, images: transport, linkedCode: null };

export function CatalogFixture({ Gate }: { Gate: ComponentType<{ api: SessionApi }> }) {
  const [fonts] = useFonts({ LibreCaslonText_400Regular, LibreFranklin_400Regular, LibreFranklin_500Medium, LibreFranklin_600SemiBold });
  const [data, setData] = useState<Awaited<ReturnType<typeof seed>> | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { void (initial ??= seed()).then(setData); }, []);
  if (!fonts || !data) return null;
  const api = {
    ...data, welcomeReady: true, welcomeOpen: false, phase: 'lista', session, message, setMessage, pending: 0, ordersEnabled: true,
    preferences: { vibration: false, reminders: false, motion: 'reducido' },
    failed: [], conflicts: [], recovered: [], rejectedPhotoKeys: new Set<string>(), remindersAvailable: false, reminderStatus: 'unavailable',
    requestUnlock: async () => {}, dismissConflict: async () => true,
    change: async (action: (d: CatalogDeps) => Promise<unknown>) => {
      const result = await action(deps);
      setData((current) => current && { ...current, catalog: current.catalog });
      const catalog = await loadCatalog(store);
      setData((current) => current && { ...current, catalog });
      return result;
    },
  } as unknown as SessionApi;
  return <SafeAreaProvider><View style={{ flex: 1, backgroundColor: color.cream }}><Gate api={api} /></View></SafeAreaProvider>;
}
