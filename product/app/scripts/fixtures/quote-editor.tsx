import { LibreCaslonText_400Regular } from '@expo-google-fonts/libre-caslon-text';
import { LibreFranklin_400Regular } from '@expo-google-fonts/libre-franklin/400Regular';
import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_600SemiBold } from '@expo-google-fonts/libre-franklin/600SemiBold';
import { useFonts } from 'expo-font';
import { useEffect, useState, type ComponentType } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { lineFromMaterial } from '../../../shared/src/domain/quote';
import { LocalWriteScopeError, SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, saveModel, type CatalogDeps } from '../../src/catalog/repository';
import { readOrders } from '../../src/order/repository';
import { editDraft, loadQuotes, openBouquetQuote, resizeDraft, saveClient, toggleSeasonPrices } from '../../src/quote/repository';
import type { Phase, Session, SessionApi } from '../../src/shell/useSession';
import { UnlinkedTransport } from '../../src/sync/http-transport';

const store = new MemoryRecordStore();
const transport = new UnlinkedTransport();
const newId = () => crypto.randomUUID();
const deps: CatalogDeps = {
  store, newId, now: () => new Date().toISOString(), author: 'florista-ficticia',
  engine: new SyncEngine(store, transport, { deviceId: 'fixture', deviceCode: 'D1' }, newId),
};
const session: Session = { dataScope: 'editor-fixture', store, engine: deps.engine, author: deps.author, images: null, accounts: null, linkedCode: null };
const browser = globalThis as typeof globalThis & Record<string, unknown>;

async function seed() {
  const roses = await saveMaterial(deps, null, {
    name: 'Rosas rojas', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 9001, unitsPerPackage: 10,
    seasonPriceCents: 12555, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const extras = await Promise.all([
    { name: 'Eucalipto', packagePriceCents: 819, recipeUnit: 'varita', kind: 'follaje', applyFactor: true },
    { name: 'Ruscus', packagePriceCents: 1625, recipeUnit: 'manojo', kind: 'follaje', applyFactor: true },
    { name: 'Salal', packagePriceCents: 710, recipeUnit: 'manojo', kind: 'follaje', applyFactor: true },
    { name: 'Listón de satén', packagePriceCents: 2210, recipeUnit: 'pieza', kind: 'insumo', applyFactor: false },
    { name: 'Rosa blanca', packagePriceCents: 967, recipeUnit: 'tallo', kind: 'flor', applyFactor: true },
    { name: 'Papel de muestra', packagePriceCents: 1150, recipeUnit: 'pliego', kind: 'insumo', applyFactor: true },
  ].map((material) => saveMaterial(deps, null, {
    ...material, unitsPerPackage: 1, seasonPriceCents: null, synonyms: [], notes: '', active: true,
  })));
  const photoKey = '0123456789abcdef0123456789abcdef';
  const response = await fetch('/fixture-bouquet.webp');
  if (!response.ok) throw new Error('Falta la foto de muestra.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  await store.setMeta({ ['img:' + photoKey]: 'image/webp;' + btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')) });
  const count = Number(new URL(location.href).searchParams.get('lines') ?? 5);
  await saveModel(deps, null, {
    name: 'Ramo de rosas de muestra', description: '', photoKey: new URL(location.href).searchParams.has('sinfoto') ? null : photoKey, active: true,
    variants: [{ id: 'mediano', label: 'Mediano', multiplier: '1.5' }, { id: 'grande', label: 'Grande', multiplier: '2' }],
    recipe: [roses, ...extras.slice(0, 4)].slice(0, count).map(({ id }, index) => ({
      materialId: id, measure: 'unidad', qty: ['12', '3', '2', '2', '1'][index]!,
      alternatives: index === 0 ? [extras[4]!.id] : [],
    })),
  });
  await saveClient(deps, null, { name: 'Lía Ficticia', phone: '+525550000001', channel: 'whatsapp', notes: '' });
  const catalog = await loadCatalog(store);
  const initial = openBouquetQuote(catalog.models[0]!, catalog.materials, catalog.factors, null, false, catalog.pricing.mode);
  const [first, ...rest] = initial.lines;
  if (first?.type !== 'material') throw new Error('Falta la rosa ficticia.');
  const white = catalog.materials.find(({ name }) => name === 'Rosa blanca')!;
  const paper = catalog.materials.find(({ name }) => name === 'Papel de muestra')!;
  const step = editDraft(initial, { lines: [{ ...first, qty: '13' }, ...rest] });
  const replace = editDraft(step, { lines: [lineFromMaterial(white, 'unidad', '13', false), ...rest] });
  const add = editDraft(replace, { lines: [...replace.lines, lineFromMaterial(paper, 'unidad', '1', false)] });
  const size = resizeDraft(initial, 'grande', catalog.models[0]!.variants);
  const season = toggleSeasonPrices(size, catalog.materials, true);
  const manual = editDraft(season, { finalPriceCents: 48015, finalReason: 'Cliente recurrente' });
  browser.editorPrices = Object.fromEntries(Object.entries({ initial, step, replace, add, size, season, manual }).map(([key, quote]) => [
    key, { price: quote.finalPriceCents, cost: quote.costCents, refs: quote.references.map(({ priceCents }) => priceCents) },
  ]));
  const quoteData = await loadQuotes(store);
  browser.editorQuotes = quoteData.quotes;
  return { catalog, quoteData };
}

let initial: ReturnType<typeof seed> | null = null;
let failNextChange = false;
browser.failNextQuoteEditorChange = () => { failNextChange = true; };

export function QuoteEditorFixture({ Gate }: { Gate: ComponentType<{ api: SessionApi }> }) {
  const [fonts] = useFonts({ LibreCaslonText_400Regular, LibreFranklin_400Regular, LibreFranklin_500Medium, LibreFranklin_600SemiBold });
  const [data, setData] = useState<Awaited<ReturnType<typeof seed>> | null>(null);
  const [phase, setPhase] = useState<Phase>('lista');
  const [message, setMessage] = useState('');
  useEffect(() => { void (initial ??= seed()).then(setData); }, []);
  browser.lockQuoteEditorFixture = () => setPhase('bloqueada');
  browser.raiseFlowerPrice = async () => {
    const catalog = await loadCatalog(store);
    const { id, ...roses } = catalog.materials.find(({ name }) => name === 'Rosas rojas')!;
    await saveMaterial(deps, id, { ...roses, notes: roses.notes ?? '', seasonPriceCents: roses.seasonPriceCents ?? null, packagePriceCents: 15000 });
    setData({ catalog: await loadCatalog(store), quoteData: await loadQuotes(store) });
  };
  if (!fonts || !data) return null;
  browser.editorState = async () => ({
    quotes: (await loadQuotes(store)).quotes,
    models: (await loadCatalog(store)).models,
    writes: (await store.listPending()).map(({ op }) => op).filter(({ entity }) => entity === 'quote'),
  });
  const api = {
    ...data, phase, session, message, setMessage, pending: 0, ordersEnabled: true, orderData: readOrders([]),
    preferences: { vibration: false, reminders: false, motion: 'reducido' },
    rejectedPhotoKeys: new Set<string>(),
    failed: [], conflicts: [], recovered: [], remindersAvailable: false,
    welcomeReady: true, welcomeOpen: false, requestUnlock: async () => setPhase('lista'),
    change: async (action: (deps: CatalogDeps) => Promise<unknown>, dataScope?: string) => {
      if (dataScope !== undefined && dataScope !== session.dataScope) throw new LocalWriteScopeError();
      if (failNextChange) {
        failNextChange = false;
        return null;
      }
      try {
        const result = await action(deps);
        const quoteData = await loadQuotes(store);
        browser.editorQuotes = quoteData.quotes;
        setData({ catalog: await loadCatalog(store), quoteData });
        return result;
      } catch (error) {
        setMessage(String(error));
        return null;
      }
    },
  } as unknown as SessionApi;
  return <SafeAreaProvider><Gate api={api} /></SafeAreaProvider>;
}
