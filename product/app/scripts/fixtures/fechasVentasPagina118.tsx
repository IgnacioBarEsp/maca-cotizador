// Fixture local v1.18 para QA de F19 Fechas, F20 Ventas y F21 Mi página (#653).
// Datos ficticios, sin red ni datos reales. Usa los componentes y almacenes reales de la app sobre
// MemoryRecordStore + SyncEngine sin transporte: toda la persistencia vive en memoria durante la sesión.
import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { defaultDates547, encodeDates547 } from '../../../shared/src/domain/dates117';
import { encodeCalendarMeta118, encodePageMeta118, readCalendarMeta118, readPageMeta118 } from '../../../shared/src/domain/sidecars118';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../../src/sync/http-transport';
import type { CatalogDeps } from '../../src/catalog/repository';
import { Dates117 } from '../../src/ui/Dates117.web';
import { Sales117 } from '../../src/ui/Sales117.web';
import { MyPage117 } from '../../src/ui/MyPage117.web';
import { themeStyle117 } from '../../src/ui/themeStyle117';
import { useKit118Surface } from '../../src/ui/kit118Surface';
import { loadDates547, saveDates547, type Calendar547 } from '../../src/order/dateStore117';
import { readSales117 } from '../../src/order/salesRead117';
import { loadPage117, savePage117 } from '../../src/page/pageStore117';
import type { PageChange117, PageSource117 } from '../../src/page/myPageTypes117';
import type { OrdersProps117 } from '../../src/order/orderTypes117';

const NOW = '2026-12-21T18:00:00.000Z';
const TODAY = '2026-12-21';
const KEY_A = 'a'.repeat(32);
const KEY_B = 'b'.repeat(32);
const KEY_C = 'c'.repeat(32);

const rec = (entity: LocalRecord['entity'], id: string, fields: Fields, revision = 1, seq = 1): LocalRecord => ({
  entity, id, revision, lastOpId: null, updatedBy: 'ficticio', seq, deleted: false, fields,
});

function makeDeps(): CatalogDeps {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `f653-${++next}`;
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
  return { store, engine, author: 'u1', now: () => NOW, newId };
}

async function seedDates(deps: CatalogDeps): Promise<void> {
  const dates = defaultDates547();
  dates.enabled = true;
  dates.peaks.push({ id: 'peak-ficticio', name: 'Semana rosa ficticia', from: '2026-12-18', to: '2026-12-22' });
  dates.promos.push({ id: 'promo-ficticia', name: 'Taller 20 ficticio', from: '2026-12-18', to: '2026-12-31', pct: '20' });
  await deps.store.applyPullPage([
    rec('setting', SETTING_ID, {
      ...SEED_SETTINGS,
      dates117: encodeDates547(dates),
      noDeliveryDates: JSON.stringify(['2026-12-24']),
    }, 1, 1),
    rec('calendarMeta118', 'global', encodeCalendarMeta118({ version: 1, removedAnnual: ['valentin'] }), 1, 2),
  ], {});
}

function orderFields(folio: string, description: string, items: number, day: string): Fields {
  return {
    quoteId: `q-${folio}`, folio, createdAt: NOW, createdBy: 'u1', origin: 'propio',
    description, lines: JSON.stringify([{ type: 'ajuste', label: description, amountCents: items, applyFactor: false }]),
    itemsCents: items, shippingCents: 0, totalCents: items, deliveryDate: day,
    state: 'confirmado', stateHistory: '[]', modality: 'recoleccion',
  };
}

function paymentFields(orderId: string, amount: number, day: string): Fields {
  return {
    orderId, amountCents: amount, method: 'efectivo', effectiveDate: day,
    createdAt: NOW, createdBy: 'u1', note: null, reverses: null,
  };
}

async function seedSales(deps: CatalogDeps): Promise<void> {
  await deps.store.applyPullPage([
    rec('setting', SETTING_ID, { ...SEED_SETTINGS }, 1, 1),
    rec('order', 'o-7d-luna', orderFields('D1-0001', 'Ramo Luna', 50000, '2026-12-20'), 1, 2),
    rec('order', 'o-7d-cielo', orderFields('D1-0002', 'Ramo Cielo', 15000, '2026-12-18'), 1, 3),
    rec('order', 'o-7d-bosque', orderFields('D1-0003', 'Ramo Bosque', 10000, '2026-12-17'), 1, 4),
    rec('order', 'o-7d-campo', orderFields('D1-0004', 'Ramo Campo', 5000, '2026-12-16'), 1, 5),
    rec('order', 'o-30d-sol', orderFields('D1-0005', 'Ramo Sol', 30000, '2026-12-10'), 1, 6),
    rec('order', 'o-90d-mar', orderFields('D1-0006', 'Ramo Mar', 20000, '2026-11-01'), 1, 7),
    rec('payment', 'p-luna', paymentFields('o-7d-luna', 30000, '2026-12-18'), 1, 8),
    rec('payment', 'p-cielo', paymentFields('o-7d-cielo', 5000, '2026-12-18'), 1, 9),
    rec('payment', 'p-bosque', paymentFields('o-7d-bosque', 10000, '2026-12-17'), 1, 10),
    rec('payment', 'p-sol', paymentFields('o-30d-sol', 30000, '2026-12-10'), 1, 11),
  ], {});
}

async function seedPage(deps: CatalogDeps): Promise<void> {
  await deps.store.applyPullPage([
    rec('setting', SETTING_ID, {
      ...SEED_SETTINGS,
      page117: JSON.stringify({
        prices: 'all',
        featuredModelId: 'r-luna',
        reviews: [
          { id: 'r1', key: KEY_A, alt: 'Reseña ficticia visible', visible: true },
          { id: 'r2', key: KEY_B, alt: 'Reseña ficticia segunda', visible: true },
          { id: 'r3', key: KEY_C, alt: 'Reseña ficticia guardada', visible: false },
        ],
      }),
      pagePosts117: JSON.stringify([
        { id: 'p1', kind: 'blog', title: 'Nota ficticia del taller', text: 'Texto ficticio de blog.', date: '2026-12-18', visible: true },
        { id: 'p2', kind: 'red', title: 'Publicación ficticia', text: 'Texto ficticio de redes.', date: '2026-12-19', url: 'https://www.instagram.com/p/Ficticio653/', visible: true },
      ]),
    }, 1, 1),
    rec('material', 'm-rosa', {
      createdBy: 'u1', createdAt: NOW, name: 'Rosa ficticia', kind: 'flor', synonyms: '[]', recipeUnit: 'tallo',
      packagePriceCents: 30000, unitsPerPackage: 3, seasonPriceCents: null, applyFactor: true, active: true,
      notes: null, photoKey: null, costChecked117: '2026-12-21T12:00:00.000Z',
    } as Fields, 1, 2),
    rec('material', 'm-eucalipto', {
      createdBy: 'u1', createdAt: NOW, name: 'Eucalipto ficticio', kind: 'follaje', synonyms: '[]', recipeUnit: 'tallo',
      packagePriceCents: 12000, unitsPerPackage: 5, seasonPriceCents: null, applyFactor: true, active: true,
      notes: null, photoKey: null, costChecked117: '2026-12-21T12:00:00.000Z',
    } as Fields, 1, 3),
    rec('model', 'r-luna', {
      createdBy: 'u1', createdAt: NOW, name: 'Ramo Luna ficticio', description: 'Ramo ficticio de muestra',
      recipe: JSON.stringify([
        { materialId: 'm-rosa', measure: 'unidad', qty: '3', alternatives: [] },
        { materialId: 'm-eucalipto', measure: 'unidad', qty: '2', alternatives: [] },
      ]),
      variants: '[]', active: true, photoKey: null,
      page117: JSON.stringify({ visible: true, glb: 'assets/3d-web-v2/luna-ficticio.glb' }),
    } as Fields, 1, 4),
    rec('model', 'r-sol', {
      createdBy: 'u1', createdAt: NOW, name: 'Ramo Sol ficticio', description: 'Ramo ficticio oculto',
      recipe: JSON.stringify([{ materialId: 'm-rosa', measure: 'unidad', qty: '1', alternatives: [] }]),
      variants: '[]', active: true, photoKey: null,
      page117: JSON.stringify({ visible: false }),
    } as Fields, 1, 5),
    rec('pageMeta118', 'global', encodePageMeta118({
      version: 1,
      publishedBouquets: true,
      featuredReviewId: 'r1',
      reviews: [
        { id: 'r1', key: KEY_A, source: 'instagram', quote: 'Cita ficticia visible de la reseña', tag: 'Pedido ficticio', background: '#F5E6D8' },
        { id: 'r2', key: KEY_B, source: 'whatsapp', quote: 'Cita ficticia de la segunda reseña', tag: 'Agradecimiento ficticio' },
        { id: 'r3', key: KEY_C, source: 'facebook', quote: 'Cita oculta que no debe salir en la vista previa', tag: 'Oculta ficticia' },
      ],
    }), 1, 6),
  ], {});
}

const syntheticPhotos = {
  pick: async () => ({ cancelled: true }),
  stage: () => '',
  preview: async () => null,
  prepare: () => new Map<string, string>(),
  retain: () => undefined,
  clear: () => undefined,
} as unknown as NonNullable<ComponentProps<typeof MyPage117>['photos']>;

function Frame({ night, still, children }: { night: boolean; still: boolean; children: ReactNode }) {
  useKit118Surface();
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('night', night);
    root.classList.toggle('still', still);
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1';
    document.head.appendChild(meta);
    document.body.style.margin = '0';
    document.body.style.height = '100vh';
    const rootNode = document.getElementById('root');
    if (rootNode) rootNode.style.height = '100vh';
    return () => {
      meta.remove();
      root.classList.remove('night', 'still');
      document.body.style.margin = '';
      document.body.style.height = '';
      if (rootNode) rootNode.style.height = '';
    };
  }, [night, still]);
  return (
    <>
      <style>{`${themeStyle117}\nhtml,body,#root{margin:0;height:100%;}\n${night ? 'html{background:#16232d}' : 'html{background:#fbfaf6}'}`}</style>
      {children}
    </>
  );
}

function DatesFixture({ night, still, canEdit, fail }: { night: boolean; still: boolean; canEdit: boolean; fail: string }) {
  const deps = useMemo(makeDeps, []);
  const [ready, setReady] = useState(false);
  const failedSave = useRef(false);
  useEffect(() => {
    let alive = true;
    void seedDates(deps).then(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [deps]);
  useEffect(() => {
    (globalThis as typeof globalThis & { f653?: unknown }).f653 = {
      screen: 'dates',
      storedDates: async () => {
        const records = await deps.store.listRecords();
        const setting = records.find((record) => record.entity === 'setting' && record.id === SETTING_ID);
        const meta = records.find((record) => record.entity === 'calendarMeta118' && record.id === 'global');
        return {
          dates117: typeof setting?.fields.dates117 === 'string' ? setting.fields.dates117 : null,
          meta: readCalendarMeta118(meta?.fields ?? null),
        };
      },
    };
  }, [deps]);
  if (!ready) return <p role="status">Preparando fechas ficticias…</p>;
  return (
    <Frame night={night} still={still}>
      <Dates117
        today={TODAY}
        canEdit={canEdit}
        load={async () => {
          if (fail === 'dates-load') throw new Error('No se pudieron cargar las fechas ficticias.');
          return loadDates547(deps, () => true);
        }}
        save={async (base: Calendar547, next: Calendar547) => {
          if (fail === 'dates-save' && !failedSave.current) {
            failedSave.current = true;
            throw new Error('Sin conexión ficticia al guardar fechas.');
          }
          return saveDates547(deps, () => true, base, next);
        }}
        back={() => undefined}
        newId={deps.newId}
        alertsOnly={false}
        openDates={() => undefined}
      />
    </Frame>
  );
}

function SalesFixture({ night, still, fail }: { night: boolean; still: boolean; fail: string }) {
  const deps = useMemo(makeDeps, []);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void seedSales(deps).then(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [deps]);
  if (!ready) return <p role="status">Preparando ventas ficticias…</p>;
  const port = { current: () => true, deps: { store: deps.store } } as unknown as OrdersProps117['port'];
  return (
    <Frame night={night} still={still}>
      <Sales117
        today={TODAY}
        snapshot="f653-fixture"
        load={async () => {
          if (fail === 'sales-load') throw new Error('No se pudieron cargar las ventas ficticias.');
          return readSales117({
            port,
            ctx: { data: { workshop: 'taller-ficticio', sessionKey: 'sesion-ficticia' } } as unknown as OrdersProps117['ctx'],
            current: () => true,
          });
        }}
        back={() => undefined}
      />
    </Frame>
  );
}

function MyPageFixture({ night, still, canEdit, fail }: { night: boolean; still: boolean; canEdit: boolean; fail: string }) {
  const deps = useMemo(makeDeps, []);
  const [ready, setReady] = useState(false);
  const failedSave = useRef(false);
  const previewCalls = useRef(0);
  useEffect(() => {
    let alive = true;
    void seedPage(deps).then(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [deps]);
  useEffect(() => {
    (globalThis as typeof globalThis & { f653?: unknown }).f653 = {
      screen: 'mypage',
      previewCalls: () => previewCalls.current,
      openMaterialsCalls: () => (globalThis as typeof globalThis & { f653Materials?: number }).f653Materials ?? 0,
      storedPage: async () => {
        const records = await deps.store.listRecords();
        const setting = records.find((record) => record.entity === 'setting' && record.id === SETTING_ID);
        const meta = records.find((record) => record.entity === 'pageMeta118' && record.id === 'global');
        return {
          page117: typeof setting?.fields.page117 === 'string' ? JSON.parse(setting.fields.page117) : null,
          meta: readPageMeta118(meta?.fields ?? null),
        };
      },
    };
  }, [deps]);
  if (!ready) return <p role="status">Preparando Mi página ficticia…</p>;
  return (
    <Frame night={night} still={still}>
      <MyPage117
        today={TODAY}
        now={() => NOW}
        canEdit={canEdit}
        load={async (): Promise<PageSource117> => {
          if (fail === 'mypage-load') throw new Error('No se pudo abrir Mi página ficticia.');
          return loadPage117(deps, () => true, NOW);
        }}
        save={async (base: PageSource117, change: PageChange117): Promise<PageSource117> => {
          if (fail === 'mypage-save' && !failedSave.current) {
            failedSave.current = true;
            throw new Error('Sin conexión ficticia al guardar Mi página.');
          }
          return savePage117(deps, () => true, base, change, NOW);
        }}
        back={() => undefined}
        preview={() => { previewCalls.current += 1; }}
        newId={deps.newId}
        photos={syntheticPhotos}
        openMaterials={() => {
          const global = globalThis as typeof globalThis & { f653Materials?: number };
          global.f653Materials = (global.f653Materials ?? 0) + 1;
        }}
      />
    </Frame>
  );
}

export function FechasVentasPagina118Fixture({ Gate: _Gate }: { Gate: unknown }) {
  void _Gate;
  const params = new URLSearchParams(window.location.search);
  const screen = params.get('screen') ?? 'dates';
  const night = params.get('night') === '1';
  const still = params.get('still') === '1' || params.get('reduce') === '1';
  const canEdit = params.get('readonly') !== '1';
  const fail = params.get('fail') ?? '';
  if (screen === 'sales') return <SalesFixture night={night} still={still} fail={fail} />;
  if (screen === 'mypage') return <MyPageFixture night={night} still={still} canEdit={canEdit} fail={fail} />;
  return <DatesFixture night={night} still={still} canEdit={canEdit} fail={fail} />;
}
