import { describe, expect, it } from 'vitest';
import { PACKAGE_FORMAT, planCatalogPackage } from '../src/domain/catalog-package';

// Fictitious package only: no MACA flower, price, recipe or photo appears here (D-031, D-048).
const WEBP = 'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';
const material = (nombre: string, patch: Record<string, unknown> = {}) => ({
  nombre, tipo: 'flor', unidad: 'tallo', precioPaqueteCentavos: 20000, unidadesPorPaquete: 10, aplicaFactor: true, sinonimos: [], ...patch,
});
const ramo = (nombre: string, patch: Record<string, unknown> = {}) => ({
  nombre,
  descripcion: 'Ramo redondo ficticio',
  receta: [{ material: 'Flor ficticia', medida: 'unidad', cantidad: '12', nota: 'roja' }, { material: 'Papel ficticio', medida: 'unidad', cantidad: '2.5' }],
  tamanos: [{ nombre: 'Jumbo', multiplicador: '2' }],
  fotoWebpBase64: WEBP,
  ...patch,
});
const pack = (patch: Record<string, unknown> = {}) => JSON.stringify({
  formato: PACKAGE_FORMAT, version: 1,
  materiales: [material('Flor ficticia'), material('Papel ficticio', { tipo: 'insumo', unidad: 'pliego', unidadesPorPaquete: 20 })],
  ramos: [ramo('Ramo ficticio')],
  ...patch,
});

describe('catálogo completo en un archivo (#43)', () => {
  it('planea flores, insumos y ramos con receta, tamaños y foto', () => {
    const plan = planCatalogPackage(pack(), [], []);
    expect(plan.fatal).toBeNull();
    expect(plan.problems).toEqual([]);
    expect(plan.materials.map((m) => m.name)).toEqual(['Flor ficticia', 'Papel ficticio']);
    expect(plan.bouquets).toHaveLength(1);
    expect(plan.bouquets[0]).toMatchObject({
      name: 'Ramo ficticio',
      recipe: [{ materialName: 'Flor ficticia', measure: 'unidad', qty: '12', note: 'roja' }, { materialName: 'Papel ficticio', qty: '2.5', note: null }],
      variants: [{ id: 'jumbo', label: 'Jumbo', multiplier: '2' }],
      photo: { type: 'image/webp' },
    });
  });

  it('una segunda carga no duplica: lo que ya existe se deja como está', () => {
    const plan = planCatalogPackage(pack(), ['flor FICTICIA', 'Papel ficticio'], ['Ramo ficticio']);
    expect(plan.materials).toEqual([]);
    expect(plan.bouquets).toEqual([]);
    expect(plan.existingMaterials).toEqual(['Flor ficticia', 'Papel ficticio']);
    expect(plan.existingBouquets).toEqual(['Ramo ficticio']);
  });

  it('un ramo con una flor que no existe no se planea a medias y se reporta', () => {
    const plan = planCatalogPackage(pack({ ramos: [ramo('Ramo raro', { receta: [{ material: 'Flor inexistente', medida: 'unidad', cantidad: '3' }] })] }), [], []);
    expect(plan.bouquets).toEqual([]);
    expect(plan.problems).toEqual(['«Ramo raro» usa «Flor inexistente», que no está en el catálogo ni en el archivo.']);
  });

  it('un ramo puede usar una flor que ya estaba en el catálogo', () => {
    const plan = planCatalogPackage(pack({ materiales: [] }), ['Flor ficticia', 'Papel ficticio'], []);
    expect(plan.bouquets).toHaveLength(1);
  });

  it('rechaza lo que no cumple el diccionario y sigue con lo demás', () => {
    const plan = planCatalogPackage(pack({
      materiales: [material('Flor ficticia'), material('Papel ficticio', { tipo: 'insumo', unidad: 'kilo' }), material('Sin precio', { precioPaqueteCentavos: -1 })],
      ramos: [ramo('Ramo ficticio', { receta: [{ material: 'Flor ficticia', medida: 'unidad', cantidad: '12' }] })],
    }), [], []);
    expect(plan.materials.map((m) => m.name)).toEqual(['Flor ficticia']);
    expect(plan.problems).toHaveLength(2);
    expect(plan.bouquets).toHaveLength(1);
  });

  it('una foto que no es imagen o pesa más de 400 KB deja el ramo sin foto, con aviso', () => {
    const big = 'UklGR' + 'A'.repeat(560 * 1024);
    const plan = planCatalogPackage(pack({ ramos: [ramo('Ramo uno', { fotoWebpBase64: 'PHN2Zz48L3N2Zz4=' }), ramo('Ramo dos', { fotoWebpBase64: big })] }), [], []);
    expect(plan.bouquets.map((b) => b.photo)).toEqual([null, null]);
    expect(plan.problems).toHaveLength(2);
  });

  it('un archivo que no es catálogo, o de otra versión, se rechaza entero', () => {
    expect(planCatalogPackage('{nada', [], []).fatal).toBe('Ese archivo no es un catálogo de MACA.');
    expect(planCatalogPackage(JSON.stringify({ formato: PACKAGE_FORMAT, version: 2, materiales: [], ramos: [] }), [], []).fatal).toContain('otra versión');
    expect(planCatalogPackage(JSON.stringify({ formato: PACKAGE_FORMAT, version: 1, materiales: [], ramos: [] }), [], []).fatal).toContain('no trae');
  });

  it('un nombre repetido dentro del archivo se carga una sola vez', () => {
    const plan = planCatalogPackage(pack({ materiales: [material('Flor ficticia'), material('flor ficticia'), material('Papel ficticio')] }), [], []);
    expect(plan.materials.map((m) => m.name)).toEqual(['Flor ficticia', 'Papel ficticio']);
    expect(plan.problems).toHaveLength(1);
  });
});
