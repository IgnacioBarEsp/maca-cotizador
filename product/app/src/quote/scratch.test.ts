// Ramo especial (#49, P-09 A, F-03): una cotización desde cero con flores del catálogo. Datos ficticios.
import { describe, expect, it } from 'vitest';
import { activeQuotePromo } from '../../../shared/src/domain/quote';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, type CatalogDeps } from '../catalog/repository';
import { UnlinkedTransport } from '../sync/http-transport';
import {
  anotherVersion, draftFromRecord, draftStaleLines, editDraft, loadQuotes, openScratchQuote, reopenScratchQuote, saveClient, saveDraft, scratchCardList,
  scratchFullCents, scratchLines, scratchPicks, samePicks, toggleSeasonPrices, transitionQuote, type QuoteRecord,
} from './repository';
import { buildSharedQuote } from './share';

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

// La tarjeta que vio la florista contra la que resulta de lo guardado, como QuoteShareScreen.changeStatus (revisión nube #49, B1).
function cardCheck(description: string | null) {
  const card = (quote: QuoteRecord, text: string | null) => buildSharedQuote(
    { title: quote.title, finalPriceCents: quote.finalPriceCents!, validUntil: quote.validUntil! },
    { description: text, depositPercent: quote.shareDepositPercent ?? 0, promo: activeQuotePromo({ references: quote.references, finalPriceCents: quote.finalPriceCents }) },
  );
  return (candidate: QuoteRecord) => {
    if (JSON.stringify(card(candidate, candidate.shareDescription)) !== JSON.stringify(card(candidate, description))) {
      throw new Error('Esta cotización cambió mientras la enviabas. Revísala y envíala otra vez.');
    }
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

  // Revisión nube #49, B1: la tarjeta lleva la lista, pero enviar escribía la descripción del ramo (ninguno) y lanzaba.
  it('marcar como enviado un Ramo especial guarda la lista que vio la clienta, y la escrita a mano también', async () => {
    const { deps, catalog, rose, leaf } = await fixture();
    const client = await saveClient(deps, null, { name: 'Clienta ficticia', channel: 'whatsapp', phone: '', notes: '' });
    if (client.status !== 'saved') throw new Error('sin clienta');
    const picks = [{ materialId: rose.id, qty: '12' }, { materialId: leaf.id, qty: '2' }];
    const saved = await saveDraft(deps, editDraft(openScratchQuote(catalog.materials, catalog.factors, picks), { clientId: client.id }));
    const list = scratchCardList(saved.lines);
    const sent = await transitionQuote(deps, saved.id, 'enviada', { expected: saved, description: list, checkPreview: cardCheck(list) });
    expect(sent).toMatchObject({ status: 'enviada', shareDescription: list });
    expect((await loadQuotes(deps.store)).quotes[0]).toMatchObject({ status: 'enviada', shareDescription: list });

    // «No la mandé» y la florista cambia la lista antes de mandarla otra vez: se guarda la que escribió.
    const unsent = await transitionQuote(deps, saved.id, 'borrador', { expected: sent });
    const written = 'Doce rosas ficticias\nY follaje';
    const again = await transitionQuote(deps, saved.id, 'enviada', { expected: unsent, description: written, checkPreview: cardCheck(written) });
    expect(again.shareDescription).toBe(written);
  });

  it('sin la lista de la tarjeta, enviar un Ramo especial guarda la que se arma con su receta', async () => {
    const { deps, catalog, rose } = await fixture();
    const client = await saveClient(deps, null, { name: 'Clienta ficticia', channel: 'whatsapp', phone: '', notes: '' });
    if (client.status !== 'saved') throw new Error('sin clienta');
    const saved = await saveDraft(deps, editDraft(openScratchQuote(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '12' }]), { clientId: client.id }));
    const sent = await transitionQuote(deps, saved.id, 'enviada', { expected: saved });
    expect(sent.shareDescription).toBe('Rosa ficticia, 12 tallos');
  });

  // Revisión nube #49, M1: «.5» se veía en el cuadro pero no entraba a la receta; «5.» (escribiendo) tampoco.
  it('una cantidad escrita «.5» o «5.» entra a la receta y al pie', async () => {
    const { catalog, rose } = await fixture();
    const lines = scratchLines(catalog.materials, [{ materialId: rose.id, qty: '.5' }]);
    expect(lines.map((line) => line.qty)).toEqual(['0.5']);
    expect(scratchLines(catalog.materials, [{ materialId: rose.id, qty: '5.' }]).map((line) => line.qty)).toEqual(['5']);
    // 0.5 × $10 × 2.6 = $13.00
    expect(scratchFullCents(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '.5' }])).toBe(1300);
    expect(scratchLines(catalog.materials, [{ materialId: rose.id, qty: '0.' }, { materialId: rose.id, qty: '.' }])).toEqual([]);
  });

  // Revisión nube #49, m1: al reabrir con temporada encendida, la flor nueva entraba a precio normal.
  it('al reabrir con precios de temporada, una flor nueva entra con precio de temporada', async () => {
    const { deps, rose } = await fixture();
    const lily = await saveMaterial(deps, null, { ...base, name: 'Lirio ficticio', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1500, seasonPriceCents: 3000 });
    const catalog = await loadCatalog(deps.store);
    const opened = openScratchQuote(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '1' }]);
    const saved = await saveDraft(deps, toggleSeasonPrices(opened, catalog.materials, true));
    const reopened = reopenScratchQuote(saved, catalog.materials, [{ materialId: rose.id, qty: '1' }, { materialId: lily.id, qty: '1' }]);
    expect(reopened.lines.at(-1)).toMatchObject({ materialId: lily.id, seasonApplied: true, packagePriceCents: 3000 });
    expect(draftStaleLines({ ...reopened, status: 'borrador' }, catalog.materials)).toEqual([]);
  });

  // Revisión nube #49, m2: una flor que el editor pasó a «paquete» no sale en la lista; elegirla por unidad se perdía.
  it('elegir por unidad una flor que el borrador tiene por paquete la agrega por unidad y deja el paquete', async () => {
    const { deps, catalog, rose, paper } = await fixture();
    const opened = openScratchQuote(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '1' }, { materialId: paper.id, qty: '2' }]);
    const byPackage = editDraft(opened, { lines: opened.lines.map((line) => line.type === 'material' && line.materialId === paper.id ? { ...line, measure: 'paquete' as const, qty: '1' } : line) });
    const saved = await saveDraft(deps, byPackage);
    const picks = scratchPicks(saved.lines);
    expect(picks).toEqual([{ materialId: rose.id, qty: '1' }]);
    const reopened = reopenScratchQuote(saved, catalog.materials, [...picks, { materialId: paper.id, qty: '3' }]);
    const papers = reopened.lines.flatMap((line) => line.type === 'material' && line.materialId === paper.id ? [[line.measure, line.qty]] : []);
    expect(papers).toEqual([['paquete', '1'], ['unidad', '3']]);
  });
});
