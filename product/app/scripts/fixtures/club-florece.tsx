// Fictitious offline data for the Club Florece v1.18 walkthrough (#645). Mounts the current web shell.
import { LibreCaslonText_400Regular } from '@expo-google-fonts/libre-caslon-text';
import { PublicSans_400Regular } from '@expo-google-fonts/public-sans/400Regular';
import { PublicSans_500Medium } from '@expo-google-fonts/public-sans/500Medium';
import { PublicSans_600SemiBold } from '@expo-google-fonts/public-sans/600SemiBold';
import { useFonts } from 'expo-font';
import { useEffect, useState, type ComponentType } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { OrderState } from '../../../shared/src/domain/order';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, type CatalogDeps } from '../../src/catalog/repository';
import { CLUB_META, readEntityRedemptions } from '../../src/club/clubFlorece';
import type { Payment } from '../../src/order/payments';
import { readOrders, type OrderRecord } from '../../src/order/repository';
import { loadQuotes, saveClient } from '../../src/quote/repository';
import { ConnectedQuote117 } from '../../src/shell/ConnectedQuote117';
import type { SessionApi } from '../../src/shell/useSession';
import { UnlinkedTransport } from '../../src/sync/http-transport';

const WORKSHOP = 'taller-ficticio-club';
const AUTHOR = 'florista-ficticia-club';
const store = new MemoryRecordStore();
const transport = new UnlinkedTransport();
const newId = () => crypto.randomUUID();
const deps: CatalogDeps = {
  store, newId, now: () => '2026-12-14T18:00:00Z', author: AUTHOR,
  engine: new SyncEngine(store, transport, { deviceId: 'fixture-club', deviceCode: 'L0' }, newId),
};
const browser = globalThis as typeof globalThis & Record<string, unknown>;
const line = { name: 'Peonía ficticia', qty: '4', measure: 'unidad', unitsPerPackage: 1, recipeUnit: 'tallo' };

async function seed() {
  await store.applyPullPage([{
    entity: 'setting', id: SETTING_ID, revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false, fields: SEED_SETTINGS,
  }], {});
  const ids: Record<string, string> = {};
  for (const [name, phone] of [['Sofía', '+525550000101'], ['Elena', '+525550000102'], ['Inés', '+525550000103']] as const) {
    const client = await saveClient(deps, null, { name: name + ' Ficticia', phone, channel: 'whatsapp', notes: '' });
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
      modality: 'recoleccion', deliveryDate: day, shiftId: null, deliveryTime: null, createdAt, createdBy: AUTHOR,
      pending: false, practice: false, lines: [line] as unknown as OrderRecord['lines'], fields: {}, folioReview: false,
    });
    if (paid) payments.push({ id: newId(), orderId: id, amountCents: paid, method: 'efectivo', effectiveDate: day, createdAt, createdBy: AUTHOR, note: null, reverses: null } as Payment);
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
  for (let index = 1; index <= 8; index += 1) order('Elena', 'Ramo ' + index, `2026-${String(3 + index).padStart(2, '0')}-10`);
  // Inés: redeemed card 1, gift delivered, then one counted order was cancelled: «debe 1».
  for (let index = 1; index <= 7; index += 1) order('Inés', 'Ramo ' + index, `2026-${String(3 + index).padStart(2, '0')}-12`);
  order('Inés', 'Ramo Luna Grande', '2026-12-08', { state: 'cancelado', cents: 94000 });
  order('Inés', 'Detalle sorpresa', '2026-12-10', { cents: 0, paid: 0, id: `cf-${ids['Inés']}-1-r1` });
  const catalog = await loadCatalog(store);
  const quoteData = await loadQuotes(store);
  const baseOrderData = readOrders([]);
  return { catalog, quoteData, orderData: { ...baseOrderData, orders, payments }, clientIds: ids };
}

let initial: ReturnType<typeof seed> | null = null;
// Stable identities: `connectedQuote117` compares them when deciding whether Clientes stays mounted after a write.
const session = { store, engine: deps.engine, images: transport, linkedCode: null, author: AUTHOR, dataScope: 'club-ficticio-645', hasCredential: () => true };
const account = { uid: AUTHOR, name: 'Florista Ficticia', role: 'admin' as const, permissions: ['catalogo', 'pedidos'], pending: 0 };

browser.clubMeta = async () => store.getMeta(CLUB_META);
browser.clubRedemptions = async () => readEntityRedemptions(await store.listRecords());
browser.clubOrders = async () => {
  const records = (await store.listRecords()).filter((record) => record.entity === 'order');
  return records.map((record) => ({ id: record.id, fields: record.fields }));
};

export function ClubFloreceFixture({ Gate: _Gate }: { Gate: ComponentType<{ api: SessionApi }> }) {
  const [fonts] = useFonts({ LibreCaslonText_400Regular, PublicSans_400Regular, PublicSans_500Medium, PublicSans_600SemiBold });
  const [data, setData] = useState<Awaited<ReturnType<typeof seed>> | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { void (initial ??= seed()).then(setData); }, []);
  if (!fonts || !data) return null;
  // Mounted browser fixture: local (unlinked) session so the queued Club write settles against the in-memory store
  // without pretending this is a Worker end-to-end test. The real Worker path is covered in product/server.
  const api = {
    ...data,
    phase: 'lista', welcomeReady: true, welcomeOpen: false, requestUnlock: async () => {},
    session,
    account,
    accountPending: 0, message, setMessage, pending: 0, ordersEnabled: true, maxSecurity: false,
    preferences: { vibration: false, reminders: false, motion: 'reducido' },
    failed: [], conflicts: [], recovered: [], remindersAvailable: false, people: [], accountNote: '',
    reread: async () => true,
    sync: async () => {},
    change: async (action: (deps: CatalogDeps) => Promise<unknown>) => {
      try {
        const result = await action(deps);
        const [quoteData, records] = await Promise.all([loadQuotes(store), store.listRecords()]);
        const stored = readOrders(records);
        setData((current) => {
          if (!current) return current;
          const baseOrders = current.orderData.orders;
          const storedOrders = new Map(stored.orders.map((order) => [order.id, order]));
          const basePayments = current.orderData.payments;
          const storedPayments = new Map(stored.payments.map((payment) => [payment.id, payment]));
          return {
            ...current,
            quoteData,
            orderData: {
              ...current.orderData, ...stored,
              orders: [
                ...baseOrders.map((order) => storedOrders.get(order.id) ?? order),
                ...stored.orders.filter((order) => !baseOrders.some((entry) => entry.id === order.id)),
              ],
              payments: [
                ...basePayments.map((payment) => storedPayments.get(payment.id) ?? payment),
                ...stored.payments.filter((payment) => !basePayments.some((entry) => entry.id === payment.id)),
              ],
            },
          };
        });
        return result;
      } catch (error) {
        browser.lastFixtureError = String(error);
        setMessage(String(error));
        return null;
      }
    },
  } as unknown as SessionApi;
  return <SafeAreaProvider><ConnectedQuote117 api={api} workshop={WORKSHOP} /></SafeAreaProvider>;
}
