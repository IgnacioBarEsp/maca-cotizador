// Ramo especial (#49, P-09 A, F-03): una cotización desde cero con flores del catálogo. Datos ficticios.
import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, type CatalogDeps } from '../catalog/repository';
import { UnlinkedTransport } from '../sync/http-transport';
import { anotherVersion, draftFromRecord, editDraft, loadQuotes, openScratchQuote, reopenScratchQuote, saveDraft, scratchCardList, scratchFullCents, scratchLines, scratchPicks, samePicks } from './repository';

function dependencies(): CatalogDeps {
  const store = new MemoryRecordStore();
  let nextId = 0;
  const newId = () => `id-${++nextId}`;
  return {
    store,
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author: 'uid-ficticio',
    now: () => '2026-12-11T10:00:00.000Z',
    newId,
  };
}

const base = { seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true, unitsPerPackage: 1 };

// Rosa $10.00 el tallo, eucalipto $4.00 la varita, papel $5.00 el pliego y un listón dado de baja (×2.6 de la precarga).
async function fixture() {
  const deps = dependencies();
  const rose = await saveMaterial(deps, null, { ...base, name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1000 });
  const leaf = await saveMaterial(deps, null, { ...base, name: 'Eucalipto ficticio', kind: 'follaje', recipeUnit: 'varita', packagePriceCents: 400 });
  const paper = await saveMaterial(deps, null, { ...base, name: 'Papel ficticio', kind: 'insumo', recipeUnit: 'pliego', packagePriceCents: 500 });
  const ribbon = await saveMaterial(deps, null, { ...base, name: 'Listón dado de baja', kind: 'insumo', recipeUnit: 'metro', packagePriceCents: 300, active: false });
  const catalog = await loadCatalog(deps.store);
  return { deps, catalog, rose, leaf, paper, ribbon };
}

describe('Ramo especial (#49)', () => {
  it('arma las líneas en el orden elegido y deja fuera cantidades en cero, vacías o de un insumo dado de baja', async () => {
    const { catalog, rose, leaf, paper, ribbon } = await fixture();
    const lines = scratchLines(catalog.materials, [
      { materialId: leaf.id, qty: '2' }, { materialId: rose.id, qty: '12' }, { materialId: paper.id, qty: '' },
      { materialId: ribbon.id, qty: '1' }, { materialId: 'otra', qty: '3' },
    ]);
    expect(lines.map((line) => [line.name, line.qty])).toEqual([['Eucalipto ficticio', '2'], ['Rosa ficticia', '12']]);
  });

  it('el pie suma al 100 % mientras se eligen flores, y sin flores no hay suma', async () => {
    const { catalog, rose, leaf } = await fixture();
    expect(scratchFullCents(catalog.materials, catalog.factors, [])).toBeNull();
    // (12 × $10 + 2 × $4) × 2.6 = $332.80
    expect(scratchFullCents(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '12' }, { materialId: leaf.id, qty: '2' }])).toBe(33280);
  });

  it('abre al 100 %, ligado a la regla, sin ramo detrás, y guarda con entry «cero»', async () => {
    const { deps, catalog, rose } = await fixture();
    const draft = openScratchQuote(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '12' }], null, catalog.pricing.mode);
    expect(draft).toMatchObject({ entry: 'cero', modelId: null, variantId: null, title: 'Ramo especial', budgetCents: null, finalPriceCents: 31200, manualPriceReferenceCents: null });
    const saved = await saveDraft(deps, draft);
    expect(saved).toMatchObject({ entry: 'cero', modelId: null, status: 'borrador' });
    const again = draftFromRecord((await loadQuotes(deps.store)).quotes[0]!);
    expect(again.lines).toHaveLength(1);
    expect((await anotherVersion(deps, saved)).entry).toBe('cero');
  });

  it('desde Por presupuesto el monto viaja hasta la cotización guardada', async () => {
    const { deps, catalog, rose } = await fixture();
    const draft = openScratchQuote(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '12' }], 30000, catalog.pricing.mode);
    expect(draft).toMatchObject({ budgetCents: 30000, finalPriceCents: 31200 });
    expect(await saveDraft(deps, draft)).toMatchObject({ entry: 'cero', budgetCents: 30000 });
  });

  it('sin flores no abre: el modelo pide al menos una línea', async () => {
    const { catalog } = await fixture();
    expect(() => openScratchQuote(catalog.materials, catalog.factors, [])).toThrow('Elige al menos una flor o un insumo.');
  });

  it('la tarjeta lleva lo que la clienta ve: flores y follaje con su cantidad, sin precios ni insumos', async () => {
    const { catalog, rose, leaf, paper } = await fixture();
    const lines = scratchLines(catalog.materials, [{ materialId: rose.id, qty: '12' }, { materialId: leaf.id, qty: '1' }, { materialId: paper.id, qty: '1' }]);
    const list = scratchCardList(lines);
    expect(list).toBe('Rosa ficticia, 12 tallos\nEucalipto ficticio, 1 varita');
    expect(list).not.toMatch(/\$|Papel/);
    // Solo insumos: la lista los nombra, porque si no la tarjeta quedaría sin nada.
    expect(scratchCardList(scratchLines(catalog.materials, [{ materialId: paper.id, qty: '2' }]))).toBe('Papel ficticio, 2 pliegos');
  });

  it('la lista cabe en los 500 caracteres de la tarjeta y cuenta lo que no cupo', () => {
    const lines = Array.from({ length: 40 }, (_, index) => ({
      type: 'material' as const, measure: 'unidad' as const, qty: '3', packagePriceCents: 100, unitsPerPackage: 1, applyFactor: true,
      materialId: `m${index}`, name: `Flor ficticia de nombre largo ${index}`, kind: 'flor', recipeUnit: 'tallo', seasonApplied: false,
    }));
    const list = scratchCardList(lines);
    expect(list.length).toBeLessThanOrEqual(500);
    expect(list).toMatch(/\ny \d+ más$/);
    const kept = list.split('\n').length - 1;
    expect(list.endsWith(`y ${40 - kept} más`)).toBe(true);
  });

  // Revisión de Orquestador en Edge: volver del editor y «Seguir» abría otro borrador.
  it('al volver del editor, la lista muestra lo que tiene el borrador y sin cambios lo reabre igual', async () => {
    const { deps, catalog, rose, leaf } = await fixture();
    const picks = [{ materialId: rose.id, qty: '2' }, { materialId: leaf.id, qty: '1' }];
    const saved = await saveDraft(deps, editDraft(openScratchQuote(catalog.materials, catalog.factors, picks), { clientId: null, finalPriceCents: 9000 }));
    expect(scratchPicks(saved.lines)).toEqual(picks);
    expect(samePicks(picks, [{ materialId: rose.id, qty: '2.0' }, { materialId: leaf.id, qty: '1' }])).toBe(true);
    expect(samePicks(picks, [{ materialId: rose.id, qty: '3' }, { materialId: leaf.id, qty: '1' }])).toBe(false);
    const again = reopenScratchQuote(saved, catalog.materials, picks);
    expect(again.id).toBe(saved.id);
    expect(again.finalPriceCents).toBe(9000);
    expect(again.lines).toEqual(saved.lines);
  });

  it('con otras flores actualiza la receta del mismo borrador: un precio escrito se queda, uno ligado sigue la regla', async () => {
    const { deps, catalog, rose, leaf, paper } = await fixture();
    const picks = [{ materialId: rose.id, qty: '2' }, { materialId: leaf.id, qty: '1' }];
    const typed = await saveDraft(deps, editDraft(openScratchQuote(catalog.materials, catalog.factors, picks, 30000), { finalPriceCents: 9000 }));
    const changed = [{ materialId: rose.id, qty: '3' }, { materialId: paper.id, qty: '1' }];
    const revised = reopenScratchQuote(typed, catalog.materials, changed);
    expect(revised.id).toBe(typed.id);
    expect(revised.budgetCents).toBe(30000);
    expect(revised.lines.map((line) => line.type === 'material' && [line.materialId, line.qty])).toEqual([[rose.id, '3'], [paper.id, '1']]);
    expect(revised.finalPriceCents).toBe(9000);
    expect(revised.references[0]?.priceCents).toBe(scratchFullCents(catalog.materials, catalog.factors, changed));

    const linked = await saveDraft(deps, openScratchQuote(catalog.materials, catalog.factors, picks));
    const followed = reopenScratchQuote(linked, catalog.materials, changed);
    expect(followed.id).toBe(linked.id);
    expect(followed.finalPriceCents).toBe(scratchFullCents(catalog.materials, catalog.factors, changed));
  });
});
