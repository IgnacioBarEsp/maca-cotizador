// Fictitious offline data for the Club Florece walkthrough (#199, P-28). Gate mounts the production shell and routes.
import { LibreCaslonText_400Regular } from '@expo-google-fonts/libre-caslon-text';
import { LibreFranklin_400Regular } from '@expo-google-fonts/libre-franklin/400Regular';
import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_600SemiBold } from '@expo-google-fonts/libre-franklin/600SemiBold';
import { useFonts } from 'expo-font';
import { useEffect, useState, type ComponentType } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { OrderState } from '../../../shared/src/domain/order';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, type CatalogDeps } from '../../src/catalog/repository';
import { CLUB_META } from '../../src/club/clubFlorece';
import type { Payment } from '../../src/order/payments';
import { readOrders, type OrderRecord } from '../../src/order/repository';
import { loadQuotes, saveClient } from '../../src/quote/repository';
import type { SessionApi } from '../../src/shell/useSession';
import { UnlinkedTransport } from '../../src/sync/http-transport';

const store = new MemoryRecordStore();
const transport = new UnlinkedTransport();
const newId = () => crypto.randomUUID();
const deps: CatalogDeps = {
  store, newId, now: () => '2026-12-14T18:00:00Z', author: 'florista-ficticia',
  engine: new SyncEngine(store, transport, { deviceId: 'fixture', deviceCode: 'D1' }, newId),
};
const browser = globalThis as typeof globalThis & Record<string, unknown>;
const line = { name: 'Peonía ficticia', qty: '4', measure: 'unidad', unitsPerPackage: 1, recipeUnit: 'tallo' };

async function seed() {
  await store.applyPullPage([{
    entity: 'setting', id: SETTING_ID, revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false, fields: SEED_SETTINGS,
  }], {});
  const ids: Record<string, string> = {};
  for (const name of ['Sofía', 'Elena', 'Inés']) {
    const client = await saveClient(deps, null, { name: name + ' Ficticia', phone: '', channel: 'whatsapp', notes: '' });
    if (client.status !== 'saved') throw new Error('No se creó la ficha ficticia.');
    ids[name] = client.id;
  }
  const orders: OrderRecord[] = [];
  const payments: Payment[] = [];
  function order(client: string, description: string, day: string, opts: { cents?: number; state?: OrderState; paid?: number; id?: string } = {}) {
    const { cents = 68000, state = 'entregado', id = newId() as string } = opts;
    const paid = opts.paid ?? cents;
    const createdAt = day + 'T18:00:00Z';
    orders.push({
      id, folio: 'D1-' + String(orders.length + 1).padStart(4, '0'), quoteId: newId(), clientId: ids[client]!, modelId: null,
      origin: 'propio', description, itemsCents: cents, shippingCents: 0, totalCents: cents, state, stateHistory: [],
      modality: 'recoleccion', deliveryDate: day, shiftId: null, deliveryTime: null, createdAt, createdBy: deps.author,
      pending: false, practice: false, lines: [line] as unknown as OrderRecord['lines'], fields: {}, folioReview: false,
    });
    if (paid) payments.push({ id: newId(), orderId: id, amountCents: paid, method: 'efectivo', effectiveDate: day, createdAt, createdBy: deps.author, note: null, reverses: null } as Payment);
  }
  // Sofía: 3 de 8 and one order for each calculated reason.
  order('Sofía', 'Ramo Alba', '2026-12-02');
  order('Sofía', 'Ramo Rocío', '2026-11-20');
  order('Sofía', 'Ramo Lirio', '2026-10-08');
  order('Sofía', 'Ramo Sol', '2026-12-13', { cents: 125000, state: 'listo' });
  order('Sofía', 'Ramo Bruma', '2026-12-12', { paid: 48000 });
  order('Sofía', 'Detalle Brisa', '2026-11-19', { cents: 45000 });
  order('Sofía', 'Ramo Nube', '2026-02-18');
  // Elena: 8 de 8, ready to redeem.
  for (let i = 1; i <= 8; i++) order('Elena', 'Ramo ' + i, `2026-${String(3 + i).padStart(2, '0')}-10`);
  // Inés: redeemed card 1, gift delivered, then one counted order was cancelled: «debe 1».
  for (let i = 1; i <= 7; i++) order('Inés', 'Ramo ' + i, `2026-${String(3 + i).padStart(2, '0')}-12`);
  order('Inés', 'Ramo Luna Grande', '2026-12-08', { state: 'cancelado', cents: 94000 });
  order('Inés', "D'tallito sorpresa", '2026-12-10', { cents: 0, paid: 0, id: `cf-${ids['Inés']}-1-r1` });
  const catalog = await loadCatalog(store);
  const quoteData = await loadQuotes(store);
  return { catalog, quoteData, orderData: { ...readOrders([]), orders, payments } };
}

let initial: ReturnType<typeof seed> | null = null;
browser.clubMeta = async () => store.getMeta(CLUB_META);

export function ClubFloreceFixture({ Gate }: { Gate: ComponentType<{ api: SessionApi }> }) {
  const [fonts] = useFonts({ LibreCaslonText_400Regular, LibreFranklin_400Regular, LibreFranklin_500Medium, LibreFranklin_600SemiBold });
  const [data, setData] = useState<Awaited<ReturnType<typeof seed>> | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { void (initial ??= seed()).then(setData); }, []);
  if (!fonts || !data) return null;
  const api = {
    ...data, phase: 'lista', welcomeReady: true, welcomeOpen: false, requestUnlock: async () => {}, session: { store, images: transport, linkedCode: null, dataScope: 'taller-ficticio', author: deps.author },
    message, setMessage, pending: 0, ordersEnabled: true,
    preferences: { vibration: false, reminders: false, motion: 'reducido' },
    failed: [], conflicts: [], recovered: [], remindersAvailable: false,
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
