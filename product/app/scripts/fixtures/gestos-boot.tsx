// Bootstrap mínimo E3 (#657): siembra identidad/dispositivo sintéticos en la IDB cifrada real, crea por la API
// real (push con ACK del Worker local) un material y un ramo ficticios de arranque, y monta ConnectedQuote117 real
// con useSession real. No presiembra cotizaciones, pedidos, pagos, archivos ni resultados de recorrido.
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { saveMaterial, saveModel, type CatalogDeps } from '../../src/catalog/repository';
import { workshopStoreName117 } from '../../src/platform/store';
import { ConnectedQuote117 } from '../../src/shell/ConnectedQuote117';
import { useSession } from '../../src/shell/useSession';
import { IndexedDbRecordStore } from '../../src/storage/indexeddb-store';
import { openWithDeviceKey } from '../../src/storage/web-crypto';
import { HttpTransport } from '../../src/sync/http-transport';
import { fontSources } from '../../src/ui/fontSources';
import { PublicTrack117 } from '../../src/ui/PublicTrack117';
import { isPublicTrackPath117 } from '../../src/ui/publicTrackGate';
import { META, SyncEngine } from '../../../shared/src/protocol/engine';

type BootLink = {
  deviceId: string;
  deviceCode: string;
  uid: string;
  credential: string;
  epoch: string;
  folioHighWater?: number;
};

type LabInfo = { workshop?: string; uid?: string; project?: string };

const STORE_NAME = workshopStoreName117(process.env.EXPO_PUBLIC_STORAGE_WORKSHOP);
const LAB = (globalThis as unknown as { __MACA_GESTOS_LAB__?: LabInfo }).__MACA_GESTOS_LAB__;
const WORKSHOP = LAB?.workshop ?? 'taller-ficticio';
export const BOOT_MATERIAL_ID = 'material-arranque-118';
export const BOOT_SUPPLY_ID = 'insumo-arranque-118';
export const BOOT_MODEL_ID = 'ramo-arranque-118';
export const BOOT_MATERIAL_NAME = 'Rosa de arranque ficticia 118';
export const BOOT_SUPPLY_NAME = 'Cinta de arranque ficticia 118';
export const BOOT_MODEL_NAME = 'Ramo de arranque ficticio 118';

type SeedState = {
  seeded: boolean;
  error: string;
  wrote: boolean;
  materialId: string;
  supplyId: string;
  modelId: string;
  materialName: string;
  supplyName: string;
  modelName: string;
};

const EMPTY_SEED: SeedState = {
  seeded: false, error: '', wrote: false, materialId: '', supplyId: '', modelId: '', materialName: '', supplyName: '', modelName: '',
};

function MountedWorkshop({ seed }: { seed: SeedState }) {
  const [fonts] = useFonts(fontSources);
  const api = useSession();
  const session = api.session;
  const [recordCounts, setRecordCounts] = useState<{ orders: number; quotes: number } | null>(null);
  useEffect(() => {
    if (api.phase !== 'lista' || session === null) return;
    let alive = true;
    void session.store.listRecords().then((records) => {
      if (!alive) return;
      setRecordCounts({
        orders: records.filter((record) => record.entity === 'order' && !record.deleted).length,
        quotes: records.filter((record) => record.entity === 'quote' && !record.deleted).length,
      });
    }).catch(() => { if (alive) setRecordCounts(null); });
    return () => { alive = false; };
  }, [api.phase, session, api.pending, api.report?.state]);
  const ready = fonts && api.phase === 'lista' && session !== null && api.catalog !== null && recordCounts !== null;
  const attrs = {
    'data-seeded': 'true',
    'data-ready': ready ? 'true' : 'false',
    'data-error': api.message ?? '',
    'data-idb': STORE_NAME,
    'data-wrote': seed.wrote ? 'true' : 'false',
    'data-phase': api.phase,
    'data-linked': session?.linkedCode ?? '',
    'data-sync': api.report?.state ?? '',
    'data-orders': String(recordCounts?.orders ?? api.orderData?.orders.length ?? 0),
    'data-quotes': String(recordCounts?.quotes ?? api.quoteData?.quotes.length ?? 0),
    'data-models': String(api.catalog?.models.length ?? 0),
    'data-materials': String(api.catalog?.materials.length ?? 0),
    'data-boot-material': seed.materialId,
    'data-boot-supply': seed.supplyId,
    'data-boot-model': seed.modelId,
    'data-boot-material-name': seed.materialName,
    'data-boot-supply-name': seed.supplyName,
    'data-boot-model-name': seed.modelName,
    'data-pending': String(api.pending ?? 0),
    'data-account': api.account?.uid ?? '',
    'data-ui': ready ? 'connected-quote' : '',
  };
  return (
    <>
      <output data-testid="gestos-boot-status" {...attrs}
        style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
        {ready ? 'ConnectedQuote montado' : api.message ? `Error: ${api.message}` : 'Abriendo sesión y catálogo…'}
      </output>
      {ready ? (
        <SafeAreaProvider>
          <ConnectedQuote117 api={api} workshop={WORKSHOP} />
        </SafeAreaProvider>
      ) : null}
    </>
  );
}

export function GestosBootFixture() {
  const publicTrack = typeof window !== 'undefined' && isPublicTrackPath117(window.location);
  return publicTrack ? <PublicTrack117 /> : <WorkshopBootFixture />;
}

function WorkshopBootFixture() {
  const [seed, setSeed] = useState<SeedState>(EMPTY_SEED);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const store = await (async () => {
        const boot = (globalThis as unknown as { __MACA_GESTOS_BOOT__?: BootLink }).__MACA_GESTOS_BOOT__;
        if (!boot) throw new Error('Falta bootstrap sintético de dispositivo.');
        const { codec, fresh } = await openWithDeviceKey(STORE_NAME);
        const opened = await IndexedDbRecordStore.open(STORE_NAME, indexedDB, codec);
        if (fresh) await opened.wipe();
        try {
          await opened.setMeta({
            deviceId: boot.deviceId,
            deviceCode: boot.deviceCode,
            credential: boot.credential,
            uid: boot.uid,
            [META.epoch]: boot.epoch,
            [META.folioServerHigh]: String(boot.folioHighWater ?? 0),
          });
          const deps: CatalogDeps = {
            store: opened,
            engine: new SyncEngine(opened, new HttpTransport('', () => boot.credential), { deviceId: boot.deviceId, deviceCode: boot.deviceCode }, () => crypto.randomUUID()),
            author: boot.uid,
            now: () => new Date().toISOString(),
            newId: () => crypto.randomUUID(),
          };
          let wrote = false;
          const existingMaterial = await opened.getRecord('material', BOOT_MATERIAL_ID);
          if (!existingMaterial) {
            const { id } = await saveMaterial({ ...deps, newId: () => BOOT_MATERIAL_ID }, null, {
              name: BOOT_MATERIAL_NAME, kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1200, unitsPerPackage: 10,
              seasonPriceCents: null, applyFactor: true, synonyms: [], notes: 'Material ficticio de arranque E3', active: true,
            });
            if (id !== BOOT_MATERIAL_ID) throw new Error('No se creó el material ficticio de arranque.');
            wrote = true;
          }
          const existingSupply = await opened.getRecord('material', BOOT_SUPPLY_ID);
          if (!existingSupply) {
            const { id } = await saveMaterial({ ...deps, newId: () => BOOT_SUPPLY_ID }, null, {
              name: BOOT_SUPPLY_NAME, kind: 'insumo', recipeUnit: 'pieza', packagePriceCents: 300, unitsPerPackage: 1,
              seasonPriceCents: null, applyFactor: true, synonyms: [], notes: 'Insumo ficticio de arranque E3', active: true,
            });
            if (id !== BOOT_SUPPLY_ID) throw new Error('No se creó el insumo ficticio de arranque.');
            wrote = true;
          }
          const existingModel = await opened.getRecord('model', BOOT_MODEL_ID);
          if (!existingModel) {
            const { id } = await saveModel({ ...deps, newId: () => BOOT_MODEL_ID }, null, {
              name: BOOT_MODEL_NAME, description: 'Ramo ficticio de arranque E3', variants: [], active: true,
              recipe: [{ materialId: BOOT_MATERIAL_ID, measure: 'unidad', qty: '4', alternatives: [] }],
            });
            if (id !== BOOT_MODEL_ID) throw new Error('No se creó el ramo ficticio de arranque.');
            wrote = true;
          }
          if ((await opened.listPending()).length > 0 || wrote) {
            const report = await deps.engine.sync();
            if (report.state !== 'synced') throw new Error(`Sin ACK del Worker local: ${report.state}`);
            if ((await opened.listPending()).length !== 0) throw new Error('El bootstrap quedó con operaciones pendientes.');
            if ((await opened.listFailed()).length !== 0) throw new Error('El Worker rechazó el bootstrap ficticio.');
          }
          const material = await opened.getRecord('material', BOOT_MATERIAL_ID);
          const supply = await opened.getRecord('material', BOOT_SUPPLY_ID);
          const model = await opened.getRecord('model', BOOT_MODEL_ID);
          if (!material || !supply || !model || material.deleted || supply.deleted || model.deleted) {
            throw new Error('El bootstrap no quedó confirmado en IDB.');
          }
          if (material.revision < 1 || supply.revision < 1 || model.revision < 1) throw new Error('El bootstrap no recibió ACK de revisión.');
          return { wrote };
        } finally {
          opened.close();
        }
      })();
      if (alive) setSeed({
        seeded: true, error: '', wrote: store.wrote,
        materialId: BOOT_MATERIAL_ID, supplyId: BOOT_SUPPLY_ID, modelId: BOOT_MODEL_ID,
        materialName: BOOT_MATERIAL_NAME, supplyName: BOOT_SUPPLY_NAME, modelName: BOOT_MODEL_NAME,
      });
    })().catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      if (alive) setSeed({ ...EMPTY_SEED, error: message });
    });
    return () => { alive = false; };
  }, []);

  if (!seed.seeded) {
    const attrs = {
      'data-seeded': 'false',
      'data-ready': 'false',
      'data-error': seed.error,
      'data-idb': STORE_NAME,
    };
    return (
      <output data-testid="gestos-boot-status" {...attrs}
        style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
        {seed.error ? `Error: ${seed.error}` : 'Sembrando dispositivo y catálogo ficticios…'}
      </output>
    );
  }
  return <MountedWorkshop seed={seed} />;
}
