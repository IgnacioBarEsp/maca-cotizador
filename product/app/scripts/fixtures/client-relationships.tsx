// Fictitious offline data for the Edge walkthrough. Gate mounts the production shell and routes.
import { LibreCaslonText_400Regular } from '@expo-google-fonts/libre-caslon-text';
import { PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { useEffect, useState, type ComponentType } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { RemoteRecord } from '../../../shared/src/protocol/types';
import { loadCatalog, saveMaterial, saveModel, type CatalogDeps } from '../../src/catalog/repository';
import { readOrders, type OrderRecord } from '../../src/order/repository';
import { editDraft, loadQuotes, openBouquetQuote, saveClient, saveDraft, transitionQuote } from '../../src/quote/repository';
import type { SessionApi } from '../../src/shell/useSession';
import { UnlinkedTransport } from '../../src/sync/http-transport';

const store = new MemoryRecordStore();
const transport = new UnlinkedTransport();
const newId = () => crypto.randomUUID();
const deps: CatalogDeps = {
  store, newId, now: () => '2026-03-03T18:00:00Z', author: 'florista-ficticia',
  engine: new SyncEngine(store, transport, { deviceId: 'fixture', deviceCode: 'D1' }, newId),
};
const session = { store, images: transport, linkedCode: null };
const browser = globalThis as typeof globalThis & Record<string, unknown>;

async function seed() {
  await store.applyPullPage([{
    entity: 'setting', id: SETTING_ID, revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false, fields: SEED_SETTINGS,
  }], {});
  const { id: materialId } = await saveMaterial(deps, null, {
    name: 'Peonía ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 45000, unitsPerPackage: 5,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const photoKey = '0123456789abcdef0123456789abcdef';
  const photo = await fetch('/fixture-bouquet.webp');
  if (!photo.ok) throw new Error('Falta la foto de muestra.');
  const bytes = new Uint8Array(await photo.arrayBuffer());
  await store.setMeta({ ['img:' + photoKey]: 'image/webp;' + btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')) });
  await saveModel(deps, null, {
    name: 'Ramo de muestra', description: '', variants: [], active: true, photoKey,
    recipe: [{ materialId, measure: 'unidad', qty: '4', alternatives: [] }],
  });
  const catalog = await loadCatalog(store);
  const draft = openBouquetQuote(catalog.models[0]!, catalog.materials, catalog.factors, null, false, catalog.pricing.mode);
  const people = new Map<string, string>();
  for (const name of ['Ada', 'Cora', 'Lía', 'Mara', 'Nora', 'Pía', 'Vera']) {
    const lia = name === 'Lía';
    const client = await saveClient(deps, null, {
      name: name + ' Ficticia', phone: lia ? '+525550000001' : '', channel: 'whatsapp', notes: lia ? 'Prefiere peonías blancas' : '',
    });
    if (client.status !== 'saved') throw new Error('No se creó la ficha ficticia.');
    people.set(name, client.id);
  }
  const liaId = people.get('Lía')!;
  const dated = (day: string): CatalogDeps => ({ ...deps, now: () => '2026-' + day + 'T18:00:00Z' });
  async function sent(clientId: string, title: string, day: string) {
    const at = dated(day);
    const quote = await saveDraft(at, editDraft(draft, { clientId, title }));
    return transitionQuote(at, quote.id, 'enviada');
  }
  const orders: OrderRecord[] = [];
  function delivery(clientId: string, quoteId: string, description: string, day: string) {
    const id = newId();
    orders.push({
      id, folio: 'D1-' + String(orders.length + 1).padStart(4, '0'), quoteId, clientId, modelId: null,
      origin: 'propio', description, itemsCents: 93600, shippingCents: 0, totalCents: 93600,
      state: 'entregado', stateHistory: [], modality: 'recoleccion', deliveryDate: '2026-' + day,
      shiftId: null, deliveryTime: null, createdAt: dated(day).now(), createdBy: deps.author,
      pending: false, practice: false, lines: draft.lines, fields: {}, folioReview: false,
    });
  }
  const activity = [
    ['Peonías de papel', '11-30', true], ['Tulipanes de muestra', '11-02', false],
    ['Ramo de papel', '10-18', true], ['Dalias de muestra', '09-27', true],
    ['Ramo del patio', '08-19', true], ['Ramo de la ventana', '07-05', false],
    ['Peonías del jardín', '06-20', true], ['Peonías de colores', '05-10', false],
  ] as const;
  for (const [title, day, converted] of activity) {
    const quote = await sent(liaId, title, day);
    if (converted) delivery(liaId, quote.id, title, day);
  }
  delivery(liaId, newId(), 'Tulipanes de papel', '04-11');
  for (const [name, deliveries, quotes] of [['Ada', 3, 0], ['Cora', 1, 0], ['Mara', 5, 0], ['Nora', 0, 1], ['Pía', 0, 2]] as const) {
    const clientId = people.get(name)!;
    for (let i = 0; i < deliveries; i++) delivery(clientId, newId(), 'Ramo ficticio', '11-19');
    for (let i = 0; i < quotes; i++) await sent(clientId, 'Ramo ficticio', '11-20');
  }
  const reading = new URL(location.href).searchParams.get('read');
  const unreadable: RemoteRecord[] = reading ? [{
    entity: 'order', id: 'pedido-ilegible', revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false,
    fields: { clientId: reading === 'known' ? people.get('Vera')! : null, state: 'invalid' },
  }] : [];
  return { catalog, quoteData: await loadQuotes(store), orderData: { ...readOrders(unreadable), orders }, liaId };
}

let initial: ReturnType<typeof seed> | null = null;

export function ClientRelationshipsFixture({ Gate }: { Gate: ComponentType<{ api: SessionApi }> }) {
  const [fonts] = useFonts({ LibreCaslonText_400Regular, PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold });
  const [data, setData] = useState<Awaited<ReturnType<typeof seed>> | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { void (initial ??= seed()).then(setData); }, []);
  if (!fonts || !data) return null;
  browser.quoteState = async () => (await loadQuotes(store)).quotes.map(({ id, status, clientId }) => ({ id, status, clientId }));
  browser.liaId = data.liaId;
  const api = {
    ...data, phase: 'lista', session, message, setMessage, pending: 0, ordersEnabled: true,
    preferences: { vibration: false, reminders: false, motion: 'reducido' },
    failed: [], conflicts: [], remindersAvailable: false,
    change: async (action: (deps: CatalogDeps) => Promise<unknown>) => {
      try {
        const result = await action(deps);
        const quoteData = await loadQuotes(store);
        setData((current) => current && { ...current, quoteData });
        return result;
      } catch (error) {
        setMessage(String(error));
        return null;
      }
    },
  } as unknown as SessionApi;
  return <SafeAreaProvider><Gate api={api} /></SafeAreaProvider>;
}
