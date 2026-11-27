import { describe, expect, it } from 'vitest';
import { PACKAGE_FORMAT, planCatalogPackage } from '../../../shared/src/domain/catalog-package';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import { pendingImages, readImage } from './images';
import { importCatalogPackage } from './package';
import { loadCatalog, type CatalogDeps } from './repository';

// Fictitious package only: no MACA flower, price, recipe or photo (D-031, D-048).
const WEBP = 'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';

function deps(): CatalogDeps {
  const store = new MemoryRecordStore();
  let n = 0;
  const newId = () => `id-${++n}`;
  return {
    store,
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author: 'uid-ficticio',
    now: () => '2026-11-27T18:00:00.000Z',
    newId,
  };
}

const file = JSON.stringify({
  formato: PACKAGE_FORMAT,
  version: 1,
  materiales: [
    { nombre: 'Flor ficticia', tipo: 'flor', unidad: 'tallo', precioPaqueteCentavos: 20000, unidadesPorPaquete: 10, aplicaFactor: true, sinonimos: ['flor de prueba'], precioTemporadaCentavos: 30000 },
    { nombre: 'Papel ficticio', tipo: 'insumo', unidad: 'pliego', precioPaqueteCentavos: 12000, unidadesPorPaquete: 20, aplicaFactor: true },
  ],
  ramos: [{
    nombre: 'Ramo ficticio',
    descripcion: 'Ramo redondo ficticio',
    receta: [{ material: 'Flor ficticia', medida: 'unidad', cantidad: '12', nota: 'roja' }, { material: 'Papel ficticio', medida: 'unidad', cantidad: '2.5' }],
    tamanos: [{ nombre: 'Jumbo', multiplicador: '2' }],
    fotoWebpBase64: WEBP,
  }],
});

let bytes = 0;
const randomBytes = (count: number) => Uint8Array.from({ length: count }, () => (bytes += 7) % 256);

describe('cargar el catálogo completo (#43)', () => {
  it('crea flores, insumos y ramos con receta, tamaños y foto, listos para sincronizar', async () => {
    const d = deps();
    const result = await importCatalogPackage(d, planCatalogPackage(file, [], []), randomBytes);
    expect(result).toEqual({ materials: 2, bouquets: 1, photos: 1 });
    const catalog = await loadCatalog(d.store);
    const flor = catalog.materials.find((m) => m.name === 'Flor ficticia');
    expect(flor).toMatchObject({ packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: 30000, synonyms: ['flor de prueba'] });
    const ramo = catalog.models[0];
    expect(ramo).toMatchObject({ name: 'Ramo ficticio', description: 'Ramo redondo ficticio', variants: [{ id: 'jumbo', label: 'Jumbo', multiplier: '2' }] });
    expect(ramo?.recipe).toEqual([
      { materialId: flor?.id, measure: 'unidad', qty: '12', alternatives: [], note: 'roja' },
      { materialId: catalog.materials.find((m) => m.name === 'Papel ficticio')?.id, measure: 'unidad', qty: '2.5', alternatives: [] },
    ]);
    expect(ramo?.photoKey).toMatch(/^[0-9a-f]{32}$/);
    expect(await readImage(d.store, ramo?.photoKey as string)).toEqual({ type: 'image/webp', base64: WEBP });
    expect(await pendingImages(d.store)).toBe(1);
    expect((await d.store.listPending()).length).toBe(3);
  });

  it('cargar el mismo archivo otra vez no duplica nada', async () => {
    const d = deps();
    await importCatalogPackage(d, planCatalogPackage(file, [], []), randomBytes);
    const catalog = await loadCatalog(d.store);
    const again = planCatalogPackage(file, catalog.materials.map((m) => m.name), catalog.models.map((m) => m.name));
    expect(await importCatalogPackage(d, again, randomBytes)).toEqual({ materials: 0, bouquets: 0, photos: 0 });
    const after = await loadCatalog(d.store);
    expect(after.materials).toHaveLength(2);
    expect(after.models).toHaveLength(1);
  });
});
