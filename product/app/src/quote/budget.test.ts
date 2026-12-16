// Por presupuesto (#48, P-09 A): el borrador que abre un ramo elegido por monto. Datos ficticios.
import { describe, expect, it } from 'vitest';
import { normalFloorCents } from '../../../shared/src/domain/budget';
import { reasonSuggested } from '../../../shared/src/domain/quote';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, saveModel, type CatalogDeps } from '../catalog/repository';
import { UnlinkedTransport } from '../sync/http-transport';
import {
  anotherVersion, budgetChoices, changedPriceSuggestion, draftFromRecord, editDraft, loadQuotes, openBouquetQuote, openBudgetQuote, saveDraft,
} from './repository';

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

// Una rosa de $100.00: al 100 % $260.00 y el precio más bajo normal $175.00 (×2.6, ×1.8 y ×1.75 de la precarga).
async function fixture() {
  const deps = dependencies();
  const rose = await saveMaterial(deps, null, {
    name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 10000, unitsPerPackage: 1,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const { id: modelId } = await saveModel(deps, null, {
    name: 'Ramo de prueba', description: '', recipe: [{ materialId: rose.id, measure: 'unidad', qty: '1', alternatives: [] }],
    variants: [{ id: 'grande', label: 'Grande', multiplier: '2' }], active: true,
  });
  const catalog = await loadCatalog(deps.store);
  const model = catalog.models.find(({ id }) => id === modelId)!;
  return { deps, catalog, model };
}

describe('Por presupuesto (#48)', () => {
  it('cobra el monto cuando el 100 % lo pasa, y el monto se queda al cambiar la receta', async () => {
    const { catalog, model } = await fixture();
    const draft = openBudgetQuote(model, catalog.materials, catalog.factors, null, 20000, catalog.pricing.mode);
    expect(draft).toMatchObject({ entry: 'presupuesto', modelId: model.id, budgetCents: 20000, finalPriceCents: 20000 });
    expect(draft.references[0]?.priceCents).toBe(26000);
    const line = draft.lines[0]!;
    // 1.1 rosas: el 100 % sube a $286.00 y el precio más bajo normal a $192.50; el monto sigue dentro de la regla.
    const more = editDraft(draft, { lines: [{ ...line, qty: '1.1' } as typeof line] });
    expect(more.finalPriceCents).toBe(20000);
    expect(normalFloorCents(more.references)).toBe(19250);
    // El aviso «El precio al 100 % cambió…» se calla mientras se cobra el presupuesto y este no queda bajo la regla.
    expect(changedPriceSuggestion(more)).toBeNull();
  });

  it('avisa del 100 % cuando la receta crece hasta dejar el monto bajo el precio más bajo normal (revisión nube #48, m1)', async () => {
    const { catalog, model } = await fixture();
    // $200 entra: 100 % $260.00 y precio más bajo normal $175.00.
    const draft = openBudgetQuote(model, catalog.materials, catalog.factors, null, 20000, catalog.pricing.mode);
    const line = draft.lines[0]!;
    // Dos rosas: 100 % $520.00 y precio más bajo normal $350.00; el monto queda $150.00 bajo la regla.
    const grown = editDraft(draft, { lines: [{ ...line, qty: '2' } as typeof line] });
    expect(grown.finalPriceCents).toBe(20000);
    expect(normalFloorCents(grown.references)).toBe(35000);
    // Ya es un descuento (D-013): pide motivo, y el aviso dice por qué y ofrece «Usar $520.00».
    expect(reasonSuggested(grown.lines, grown.references, 20000)).toBe(true);
    expect(changedPriceSuggestion(grown)).toBe(52000);
  });

  it('cobra el 100 % ligado a la regla cuando queda por debajo del monto', async () => {
    const { catalog, model } = await fixture();
    const draft = openBudgetQuote(model, catalog.materials, catalog.factors, null, 30000, catalog.pricing.mode);
    expect(draft).toMatchObject({ budgetCents: 30000, finalPriceCents: 26000, manualPriceReferenceCents: null });
  });

  it('si ninguno entra, abre al 100 % para ir quitando flores', async () => {
    const { catalog, model } = await fixture();
    const draft = openBudgetQuote(model, catalog.materials, catalog.factors, null, 10000, catalog.pricing.mode);
    expect(draft).toMatchObject({ budgetCents: 10000, finalPriceCents: 26000, manualPriceReferenceCents: null });
  });

  it('respeta el tamaño elegido', async () => {
    const { catalog, model } = await fixture();
    const draft = openBudgetQuote(model, catalog.materials, catalog.factors, 'grande', 45000, catalog.pricing.mode);
    expect(draft).toMatchObject({ variantId: 'grande', finalPriceCents: 45000 });
    expect(draft.references[0]?.priceCents).toBe(52000);
  });

  it('avisa del 100 % si la receta baja por debajo del presupuesto', async () => {
    const { catalog, model } = await fixture();
    const sized = openBudgetQuote(model, catalog.materials, catalog.factors, 'grande', 45000, catalog.pricing.mode);
    const line = sized.lines[0]!;
    const fewer = editDraft(sized, { lines: [{ ...line, qty: '1' } as typeof line] });
    expect(fewer.finalPriceCents).toBe(45000);
    expect(changedPriceSuggestion(fewer)).toBe(26000);
  });

  it('guarda el presupuesto y la entrada, los lee de vuelta y «Hacer otra versión» los conserva', async () => {
    const { deps, catalog, model } = await fixture();
    const saved = await saveDraft(deps, openBudgetQuote(model, catalog.materials, catalog.factors, null, 20000, catalog.pricing.mode));
    expect(saved).toMatchObject({ entry: 'presupuesto', budgetCents: 20000 });
    const read = (await loadQuotes(deps.store)).quotes[0]!;
    expect(read).toMatchObject({ entry: 'presupuesto', budgetCents: 20000, finalPriceCents: 20000 });
    expect(draftFromRecord(read).budgetCents).toBe(20000);
    const copy = await anotherVersion(deps, read);
    expect(copy).toMatchObject({ entry: 'presupuesto', budgetCents: 20000, finalPriceCents: 20000 });
  });

  it('una cotización desde un ramo no lleva presupuesto ni lo escribe', async () => {
    const { deps, catalog, model } = await fixture();
    const saved = await saveDraft(deps, openBouquetQuote(model, catalog.materials, catalog.factors));
    expect(saved.budgetCents).toBeNull();
    const record = await deps.store.getRecord('quote', saved.id);
    expect(record && 'budgetCents' in record.fields).toBe(false);
  });

  it('lista los ramos que entran con el último precio cobrado del mismo ramo y tamaño', async () => {
    const { deps, catalog, model } = await fixture();
    const saved = await saveDraft(deps, editDraft(openBouquetQuote(model, catalog.materials, catalog.factors), { finalPriceCents: 24000 }));
    const stored = (await deps.store.getRecord('quote', saved.id))!;
    await deps.store.applyPullPage([{
      ...stored, revision: stored.revision + 1, seq: stored.seq + 1,
      fields: { ...stored.fields, clientId: 'cliente-ficticio', status: 'aceptada', sentAt: '2026-12-01T10:00:00Z', acceptedAt: '2026-12-01T11:00:00Z', validUntil: '2099-12-31', shareDepositPercent: 50 },
    }], {});
    const quotes = (await loadQuotes(deps.store)).quotes;
    const { fits, closest } = budgetChoices(catalog, quotes, 25000);
    expect(fits.map((option) => [option.variantId, option.chargeCents, option.lastChargedCents])).toEqual([[null, 25000, 24000]]);
    expect(closest).toEqual([]);
  });
});
