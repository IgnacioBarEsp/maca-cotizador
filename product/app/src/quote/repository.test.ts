import { afterEach, describe, expect, it, vi } from 'vitest';
import { PricingRangeError } from '../../../shared/src/domain/pricing';
import { ACCEPTED_VERSION, activeQuotePromo, isExpired, lineFromMaterial } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { resolveFactors } from '../../../shared/src/domain/workshop-pricing';
import { LEGACY_PRICING_V3 } from '../../scripts/fixtures/legacy-pricing-v3';
import { LocalWriteScopeError, SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { loadCatalog, materialInputOf, modelCost, modelInputOf, readWorkshopPricing, saveFactors, saveMaterial, saveModel, type CatalogDeps } from '../catalog/repository';
import { UnlinkedTransport } from '../sync/http-transport';
import { runSessionAction } from '../shell/session-action';
import {
  anotherVersion, changedPriceSuggestion, clientInputOf, createClientFromPicker, createQuoteAutosave, discardDraft, draftFromRecord, draftPricesChanged, draftStaleLines, editDraft, loadQuotes, openBouquetQuote,
  newClientName, readQuotes, repriceDraft, resizeDraft, saveClient, saveClientField, saveDraft, saveQuoteAsModel, searchClients, selectQuoteReference, toggleSeasonPrices, transitionQuote, useSuggestedPrice,
  type ClientInput,
} from './repository';
import { unreadableText } from '../ui/labels';
import { readClientRelationships } from './clientRelationship';

function dependencies(): CatalogDeps {
  const store = new MemoryRecordStore();
  let nextId = 0;
  const newId = () => `id-${++nextId}`;
  return {
    store,
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author: 'uid-ficticio',
    now: () => '2026-11-27T05:59:59.000Z',
    newId,
  };
}

async function fixture() {
  const deps = dependencies();
  const { id: materialId } = await saveMaterial(deps, null, {
    name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 10000, unitsPerPackage: 1,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const { id: modelId } = await saveModel(deps, null, {
    name: 'Ramo de prueba', description: '', recipe: [{ materialId, measure: 'unidad', qty: '1', alternatives: [] }],
    variants: [{ id: 'grande', label: 'Grande', multiplier: '2' }], active: true,
  });
  const catalog = await loadCatalog(deps.store);
  const model = catalog.models.find(({ id }) => id === modelId)!;
  const draft = openBouquetQuote(model, catalog.materials, catalog.factors);
  const operations = async () => (await deps.store.listPending()).map(({ op }) => op).filter(({ entity }) => entity === 'quote');
  return { deps, catalog, model, draft, materialId, operations };
}

const clientInput: ClientInput = { name: 'Lía Ficticia', phone: '(555) 000 0001', channel: 'whatsapp', notes: '' };

async function addClient(deps: CatalogDeps): Promise<string> {
  const result = await saveClient(deps, null, clientInput);
  if (result.status !== 'saved') throw new Error('No se creó la ficha ficticia.');
  return result.id;
}

describe('cotizaciones y clientes de la app', () => {
  afterEach(() => vi.useRealTimers());

  it('descarta el guardado pendiente de un editor revocado sin avisar de un error de guardado', async () => {
    const { deps, draft } = await fixture();
    const revoked = { status: 401, body: { error: 'device_revoked' } } as const;
    deps.engine = new SyncEngine(deps.store, {
      push: async () => revoked,
      pull: async () => revoked,
    }, { deviceId: 'linked-fixture', deviceCode: 'A1' }, deps.newId);
    const write = vi.fn((editing) => saveDraft(deps, editing));
    const onError = vi.fn();
    const onSaved = vi.fn();
    const save = createQuoteAutosave(write, { onError, onSaved });

    const sync = deps.engine.sync();
    save.change(draft);
    await expect(save.flush()).rejects.toBeInstanceOf(LocalWriteScopeError);
    await expect(sync).resolves.toMatchObject({ state: 'revoked', pending: 0 });
    expect(await deps.store.listRecords()).toEqual([]);
    expect(await deps.store.listPending()).toEqual([]);

    save.change(editDraft(draft, { title: 'Otro título de prueba' }));
    await expect(save.flush()).rejects.toBeInstanceOf(LocalWriteScopeError);
    expect(write).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('sigue el precio principal al ajustar cantidades, tamaño, temporada y líneas si se conserva la sugerencia', async () => {
    const { draft, model, catalog } = await fixture();
    const [line] = draft.lines;
    if (line?.type !== 'material') throw new Error('Falta la flor ficticia');
    const adjusted = editDraft(draft, { lines: [{ ...line, qty: '2' }] });
    expect(adjusted.finalPriceCents).toBe(52000);
    const resized = resizeDraft(adjusted, 'grande', model.variants);
    expect(resized.finalPriceCents).toBe(104000);
    const seasonal = toggleSeasonPrices(resized, catalog.materials.map((material) => ({ ...material, seasonPriceCents: 12000 })), true);
    expect(seasonal.finalPriceCents).toBe(124800);
    expect(editDraft(seasonal, { lines: [...seasonal.lines, line] }).finalPriceCents).toBe(150800);
    expect(changedPriceSuggestion(seasonal)).toBeNull();
  });

  it('avisa al retomar un borrador con precios antiguos y mantiene el precio escrito al aplicar los de hoy', async () => {
    const { deps, draft, catalog } = await fixture();
    const stored = await saveDraft(deps, draft);
    const reopened = draftFromRecord(stored);
    const formatOnly = catalog.factors.map((factor) => ({ ...factor, multiplier: factor.multiplier + '0' }));
    expect(draftPricesChanged(reopened, formatOnly)).toBe(false);

    const factors = catalog.factors.map((factor) => factor.isBase ? { ...factor, multiplier: '3.5' } : factor);
    expect(draftStaleLines(reopened, catalog.materials)).toEqual([]);
    expect(draftPricesChanged(reopened, factors)).toBe(true);
    const updated = repriceDraft(reopened, catalog.materials, undefined, factors);
    expect(updated.finalPriceCents).toBe(35000);
    expect(draftPricesChanged(updated, factors)).toBe(false);

    const negotiated = editDraft(reopened, { finalPriceCents: 27000, finalReason: 'Precio acordado' });
    const manual = repriceDraft(negotiated, catalog.materials, undefined, factors);
    expect(manual).toMatchObject({ finalPriceCents: 27000, finalReason: 'Precio acordado' });
    expect(changedPriceSuggestion(manual)).toBe(35000);
  });

  it('rechaza actualizar a un importe fuera de rango y conserva el borrador persistido', async () => {
    const { deps, catalog, draft, operations } = await fixture();
    const saved = await saveDraft(deps, draft);
    const current = draftFromRecord(saved);
    const oversized = catalog.materials.map((material) => ({ ...material, packagePriceCents: Number.MAX_SAFE_INTEGER }));
    const before = await operations();

    expect(() => repriceDraft(current, oversized, false, catalog.factors)).toThrow(PricingRangeError);
    expect((await loadQuotes(deps.store)).quotes.find(({ id }) => id === saved.id)).toEqual(saved);
    expect(await operations()).toEqual(before);
  });

  it('avisa aunque los dos modos den el mismo importe y preserva la procedencia hasta actualizar', async () => {
    const { deps, draft, catalog, model } = await fixture();
    expect(draftPricesChanged(draft, catalog.factors, 'independent')).toBe(false);
    expect(draftPricesChanged(draft, catalog.factors, 'percentage')).toBe(true);
    const updated = openBouquetQuote(model, catalog.materials, catalog.factors, null, false, 'percentage');
    const stored = await saveDraft(deps, updated);
    const reopened = draftFromRecord(stored);
    expect(reopened.references[0]?.pricingMode).toBe('percentage');
    expect(reopened.references.slice(1).some((ref) => ref.pricingMode)).toBe(false);
    expect(draftPricesChanged(reopened, catalog.factors, 'independent')).toBe(true);
    const manual = editDraft(reopened, { finalPriceCents: 25000, finalReason: 'Precio acordado' });
    expect(manual.references[0]?.pricingMode).toBe('percentage');
    const repriced = repriceDraft(manual, catalog.materials, undefined, catalog.factors, 'independent');
    expect(repriced).toMatchObject({ finalPriceCents: 25000, finalReason: 'Precio acordado' });
    expect(repriced.references[0]?.pricingMode).toBe('independent');
    expect(draftPricesChanged(repriced, catalog.factors, 'independent')).toBe(false);
    const copy = await anotherVersion(deps, stored);
    expect(copy.references[0]?.pricingMode).toBe('independent');
  });

  it('cuenta las cotizaciones que esta versión no puede abrir, sin contar los registros del spike', async () => {
    const { deps, draft } = await fixture();
    const saved = await saveDraft(deps, editDraft(draft, { finalPriceCents: 26000 }));
    const records = await deps.store.listRecords();
    const stored = records.find((record) => record.entity === 'quote' && record.id === saved.id)!;
    const newer = { ...stored, id: 'cotizacion-de-una-version-nueva', fields: { ...stored.fields, status: 'en_pedido' } };
    const spike = { ...stored, id: 'cotizacion-del-spike', fields: { name: 'Ramo del spike', totalCents: 1000 } };
    const forClient = { ...newer, id: 'cotizacion-de-lia', fields: { ...newer.fields, clientId: 'lia' } };
    const book = readQuotes([...records, newer, spike, forClient, { ...forClient, id: 'de-baja', deleted: true }]);
    expect(book.quotes.map(({ id }) => id)).toEqual([saved.id]);
    expect(book.unreadable).toBe(2);
    expect(book.unreadableWithoutClient).toBe(true);
    expect(book.unreadableClientIds).toEqual(new Set(['lia']));
    expect(readQuotes([...records, spike]).unreadableWithoutClient).toBe(false);
    expect(readQuotes(records).unreadable).toBe(0);
    expect(unreadableText(1)).toBe('Hay 1 cotización que esta versión de la app no puede mostrar. Actualiza la app para verla.');
    expect(unreadableText(3)).toContain('Hay 3 cotizaciones');
  });

  it.each(['references', 'lines'] as const)('proyecta huecos de Clientes para una enviada sin %s sin alterar el contador de Cotizar', async (field) => {
    const { deps, draft } = await fixture();
    const clientId = await addClient(deps);
    const saved = await saveDraft(deps, editDraft(draft, { clientId }));
    await transitionQuote(deps, saved.id, 'enviada');
    const record = (await deps.store.getRecord('quote', saved.id))!;
    const fields = { ...record.fields };
    delete fields[field];
    const spike = { ...record, id: 'spike', fields: { totalCents: 520, clientId, note: 'Prueba del spike' } };
    const knownBook = readQuotes([{ ...record, fields }, spike]);
    expect(knownBook).toMatchObject({ unreadable: 0, unreadableClientIds: new Set([clientId]), unreadableWithoutClient: false });
    expect(readClientRelationships(knownBook, null).figures(clientId)).toMatchObject({
      listDatum: 'Cifras incompletas', warning: 'Cifras incompletas', level: null, conversion: null,
    });
    const globalBook = readQuotes([{ ...record, fields: { ...fields, clientId: null } }, spike]);
    expect(globalBook).toMatchObject({ unreadable: 0, unreadableClientIds: new Set(), unreadableWithoutClient: true });
    expect(readClientRelationships(globalBook, null).figures(clientId)).toMatchObject({
      listDatum: null, warning: 'Algunas cifras pueden estar incompletas', level: null, conversion: null,
    });
  });

  it('conserva un precio escrito incluso si igualaba la sugerencia al guardar y reabrir', async () => {
    const { deps, draft, model } = await fixture();
    const saved = await saveDraft(deps, editDraft(draft, { finalPriceCents: 26000 }));
    const reopened = draftFromRecord((await loadQuotes(deps.store)).quotes.find(({ id }) => id === saved.id)!);
    const [line] = reopened.lines;
    if (line?.type !== 'material') throw new Error('Falta la flor ficticia');
    const adjusted = editDraft(reopened, { lines: [{ ...line, qty: '2' }] });
    expect(adjusted.finalPriceCents).toBe(26000);
    expect(changedPriceSuggestion(adjusted)).toBe(52000);
    const resized = resizeDraft(adjusted, 'grande', model.variants);
    expect(resized.finalPriceCents).toBe(26000);
    expect(changedPriceSuggestion(resized)).toBe(104000);
    const automatic = useSuggestedPrice(resized);
    expect(automatic.finalPriceCents).toBe(104000);
    expect(changedPriceSuggestion(automatic)).toBeNull();
    expect(resizeDraft(automatic, null, model.variants).finalPriceCents).toBe(52000);
  });

  it('un precio elegido de la regla sigue a la receta; solo el escrito se queda fijo (P-03, M1)', async () => {
    const { deps, draft, model } = await fixture();
    const [main, second] = draft.references;
    if (!main || !second) throw new Error('Faltan los precios de la regla ficticia');
    const withQty = (current: typeof draft, qty: string) => {
      const [line] = current.lines;
      if (line?.type !== 'material') throw new Error('Falta la flor ficticia');
      return editDraft(current, { lines: [{ ...line, qty }] });
    };
    // Tocar el 100 % que ya tiene el ✓ no congela el precio: con 2 tallos sigue a la regla.
    const confirmed = selectQuoteReference(draft, main.factorId);
    expect(confirmed.manualPriceReferenceCents).toBeNull();
    const doubled = withQty(confirmed, '2');
    expect(doubled.finalPriceCents).toBe(main.priceCents * 2);
    expect(changedPriceSuggestion(doubled)).toBeNull();
    // Un precio más bajo de la regla también sigue a su regla, no al 100 %.
    const lower = selectQuoteReference(draft, second.factorId);
    expect(lower.finalPriceCents).toBe(second.priceCents);
    const lowerDoubled = withQty(lower, '2');
    expect(lowerDoubled.finalPriceCents).toBe(second.priceCents * 2);
    expect(lowerDoubled.references.find((r) => r.factorId === second.factorId)?.selected).toBe(true);
    expect(changedPriceSuggestion(lowerDoubled)).toBeNull();
    expect(resizeDraft(lowerDoubled, 'grande', model.variants).finalPriceCents).toBe(second.priceCents * 4);
    expect(editDraft(lowerDoubled, { title: 'Otro nombre' }).finalPriceCents).toBe(second.priceCents * 2);
    // Guardado y reabierto, el vínculo sigue.
    const saved = await saveDraft(deps, lowerDoubled);
    const reopened = draftFromRecord((await loadQuotes(deps.store)).quotes.find(({ id }) => id === saved.id)!);
    expect(reopened.manualPriceReferenceCents).toBeNull();
    expect(withQty(reopened, '3').finalPriceCents).toBe(second.priceCents * 3);
    // Prueba negativa: escribir el mismo monto sí lo fija y la sugerencia aparece.
    const typed = editDraft(lower, { finalPriceCents: second.priceCents });
    const typedDoubled = withQty(typed, '2');
    expect(typedDoubled.finalPriceCents).toBe(second.priceCents);
    expect(changedPriceSuggestion(typedDoubled)).toBe(main.priceCents * 2);
  });

  it('conserva y reconoce un teléfono mexicano anterior al normalizarlo, incluso si ya estaba guardado', async () => {
    const deps = dependencies();
    await deps.store.applyPullPage([{
      entity: 'client', id: 'histórica', revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false,
      fields: { createdBy: deps.author, createdAt: deps.now(), name: 'Ficha ficticia', phone: '+5215550000001', channel: 'whatsapp' },
    }], {});
    expect(await saveClient(deps, null, { ...clientInput, phone: '+52 1 55 5000 0001' })).toMatchObject({
      status: 'duplicate', client: { id: 'histórica', phone: '+525550000001' },
    });
    expect(await saveClient(deps, null, clientInput)).toMatchObject({ status: 'duplicate' });
    expect(searchClients((await loadQuotes(deps.store)).clients, '+52 1 55 5000 0001')).toHaveLength(1);
  });

  it('solo mirar no guarda. El primer cambio crea el borrador y la ráfaga de cambios se encadena', async () => {
    vi.useFakeTimers();
    const { deps, draft, operations } = await fixture();
    const save = createQuoteAutosave(deps);
    expect(draft.finalPriceCents).toBe(26000);
    expect(await save.flush()).toBeNull();
    expect(await operations()).toEqual([]);

    save.change(editDraft(draft, { title: 'Primer nombre' }));
    await vi.advanceTimersByTimeAsync(0);
    const [first] = await operations();
    expect(first).toMatchObject({ kind: 'create', baseRevision: 0, prevOpId: null });

    save.change(editDraft(draft, { title: 'Segundo nombre' }));
    await vi.advanceTimersByTimeAsync(1000);
    save.change(editDraft(draft, { title: 'Tercer nombre' }));
    await vi.advanceTimersByTimeAsync(1499);
    expect(await operations()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    const [, second] = await operations();
    expect(second).toMatchObject({ kind: 'update', prevOpId: first?.opId, fields: { title: 'Tercer nombre' } });

    save.change(editDraft(draft, { title: 'Nombre al salir' }));
    expect(await save.flush()).toMatchObject({ id: first?.entityId, title: 'Nombre al salir' });
    const [, , third] = await operations();
    expect(third).toMatchObject({ kind: 'update', prevOpId: second?.opId });
  });


  it('descarta después de la escritura en curso sin guardar la edición en cola', async () => {
    vi.useFakeTimers();
    const { deps, draft, operations } = await fixture();
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    const write = vi.fn(async (editing: typeof draft) => {
      await held;
      return saveDraft(deps, editing);
    });
    const autosave = createQuoteAutosave(write);
    autosave.change(editDraft(draft, { title: 'Primer nombre' }));
    autosave.change(editDraft(draft, { title: 'Nombre sin escribir' }));
    const discarded = autosave.discardPending(async (latest) => {
      expect(latest?.title).toBe('Primer nombre');
      await discardDraft(deps, latest!);
    });
    release();
    await discarded;
    await vi.advanceTimersByTimeAsync(2000);
    expect(write).toHaveBeenCalledTimes(1);
    expect((await operations()).map(({ fields }) => fields.title)).not.toContain('Nombre sin escribir');
    expect((await loadQuotes(deps.store)).quotes[0]).toMatchObject({ title: 'Primer nombre', status: 'cancelada' });
  });

  it('rearma el autosave si falló el descarte y no cancela encima de cambios de otra cuenta', async () => {
    vi.useFakeTimers();
    const { deps, draft } = await fixture();
    const saved = await saveDraft(deps, draft);
    const base = draftFromRecord(saved);
    const autosave = createQuoteAutosave(deps);
    const next = editDraft(base, { title: 'Edición en cola' });
    autosave.change(next);
    await expect(autosave.discardPending(async () => { throw new Error('Sin conexión'); })).rejects.toThrow('Sin conexión');
    autosave.resumePending();
    await vi.advanceTimersByTimeAsync(1750);
    const updated = (await loadQuotes(deps.store)).quotes.find(({ id }) => id === saved.id);
    expect(updated).toMatchObject({ id: saved.id, title: 'Edición en cola' });
    await expect(discardDraft(deps, base)).rejects.toThrow('Esta cotización cambió');
    expect(await discardDraft(deps, draftFromRecord(updated!))).toMatchObject({ id: saved.id, status: 'cancelada' });
  });

  it('conserva el cambio más reciente mientras termina el guardado anterior', async () => {
    const { deps, draft, operations } = await fixture();
    const save = createQuoteAutosave(deps);
    save.change(editDraft(draft, { title: 'Primer cambio' }));
    save.change(editDraft(draft, { title: 'Último cambio' }));
    const result = await save.flush();
    const [first, second] = await operations();
    expect(result?.title).toBe('Último cambio');
    expect(first?.entityId).toBe(second?.entityId);
    expect(second?.prevOpId).toBe(first?.opId);
  });

  it('si falla un guardado en vuelo, el plazo de la edición siguiente todavía la guarda', async () => {
    vi.useFakeTimers();
    const { deps, draft, operations } = await fixture();
    let failFirst: (error: Error) => void = () => {};
    const firstAttempt = new Promise<never>((_, reject) => { failFirst = reject; });
    const writer = vi.fn((input: typeof draft) => saveDraft(deps, input)).mockImplementationOnce(() => firstAttempt);
    const onError = vi.fn();
    const save = createQuoteAutosave(writer, { onError });
    save.change(editDraft(draft, { title: 'Primer intento' }));
    save.change(editDraft(draft, { title: 'Cambio más reciente' }));
    await vi.advanceTimersByTimeAsync(1500);
    failFirst(new Error('Falló el primer intento'));
    await vi.advanceTimersByTimeAsync(0);
    expect(writer).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalled();
    expect(await operations()).toEqual([expect.objectContaining({ fields: expect.objectContaining({ title: 'Cambio más reciente' }) })]);
  });

  it('una lectura fallida después de crear no duplica el borrador al editar otra vez', async () => {
    const { deps, draft, operations } = await fixture();
    const onError = vi.fn();
    const readError = new Error('No se pudo leer la vista');
    const save = createQuoteAutosave(async (input) => {
      const result: Awaited<ReturnType<typeof saveDraft>>[] = [];
      const action = await runSessionAction(async () => { result.push(await saveDraft(deps, input)); }, async () => { throw readError; });
      expect(action).toEqual({ ok: true, refreshed: false });
      if (!result[0]) throw new Error('No se guardó el borrador ficticio');
      return result[0];
    }, { onError });

    save.change(editDraft(draft, { title: 'Primer guardado' }));
    const first = await save.flush();
    save.change(editDraft(draft, { title: 'Segundo guardado' }));
    expect(await save.flush()).toMatchObject({ id: first?.id, title: 'Segundo guardado' });
    expect((await operations()).map(({ kind }) => kind)).toEqual(['create', 'update']);
    expect(onError).not.toHaveBeenCalled();

    const writeError = new Error('No se pudo guardar');
    await expect(runSessionAction(async () => { throw writeError; }, async () => { throw readError; }))
      .resolves.toEqual({ ok: false, error: writeError });
  });

  it('CA-COT-04: ajustar, cambiar de tamaño o guardar como ramo nuevo conserva la receta original', async () => {
    const { deps, draft, model } = await fixture();
    const adjusted = editDraft(draft, {
      lines: draft.lines.map((line) => line.type === 'material' ? { ...line, qty: '1.5' } : line),
      finalPriceCents: 80000,
    });
    const sized = resizeDraft(adjusted, 'grande', model.variants);
    expect(sized.lines[0]).toMatchObject({ qty: '3' });
    expect(sized.costCents).toBe(30000);
    const saved = await saveDraft(deps, sized);
    const copied = await saveQuoteAsModel(deps, saved, 'Copia ficticia');
    const { models } = await loadCatalog(deps.store);
    expect(models.find(({ id }) => id === model.id)?.recipe).toEqual(model.recipe);
    expect(models.find(({ id }) => id === copied.id)?.recipe).toEqual([expect.objectContaining({ qty: '3' })]);
    expect(resizeDraft(sized, null, model.variants).lines[0]).toMatchObject({ qty: '1.5' });
  });

  it('un cambio de tamaño conserva tres decimales y se puede guardar como ramo nuevo', async () => {
    const { deps, draft } = await fixture();
    const sizes = [{ id: 'triple', label: 'Triple', multiplier: '3' }];
    const tripled = editDraft(resizeDraft(draft, 'triple', sizes), {
      lines: draft.lines.map((line) => line.type === 'material' ? { ...line, qty: '1' } : line),
    });
    const back = resizeDraft(tripled, null, sizes);
    expect(back.lines[0]).toMatchObject({ qty: '0.333' });
    const saved = await saveDraft(deps, back);
    await expect(saveQuoteAsModel(deps, saved, 'Copia ficticia de tamaño')).resolves.toBeTruthy();
  });

  it('avisa si la cantidad ajustada supera la precisión del catálogo y no la redondea', async () => {
    const { deps, draft } = await fixture();
    const exact = editDraft(draft, { lines: draft.lines.map((line) => line.type === 'material' ? { ...line, qty: '0.1234' } : line) });
    const saved = await saveDraft(deps, exact);
    await expect(saveQuoteAsModel(deps, saved, 'Copia ficticia')).rejects.toThrow('más de tres decimales');
    expect((await loadCatalog(deps.store)).models).toHaveLength(1);
    expect((await loadQuotes(deps.store)).quotes[0]?.lines[0]).toMatchObject({ qty: '0.1234' });
  });

  it('guarda y envía una cotización con descuento y sin motivo', async () => {
    const { deps, draft, operations } = await fixture();
    const save = createQuoteAutosave(deps);
    const clientId = await addClient(deps);
    const discounted = editDraft(draft, { finalPriceCents: 17000, clientId });
    save.change(discounted);
    const saved = await save.flush();
    expect(saved).toMatchObject({ finalPriceCents: 17000, finalReason: null, status: 'borrador' });
    if (!saved) throw new Error('No se guardó el borrador ficticio');
    await expect(transitionQuote(deps, saved.id, 'enviada')).resolves.toMatchObject({
      status: 'enviada', finalPriceCents: 17000, finalReason: null,
    });
    expect(await operations()).toHaveLength(2);
    expect((await loadQuotes(deps.store)).quotes[0]).toMatchObject({
      status: 'enviada', finalPriceCents: 17000, finalReason: null,
    });
  });

  it('CA-COT-09: la presentación usa su propia temporada y no hereda la del material', async () => {
    const rojo = { id: 'c-rojo', label: 'Rojo', hex: '#c1121f', active: true };
    const azul = { id: 'c-azul', label: 'Azul', hex: '#1d4ed8', active: true };
    const rosa = {
      id: 'm-rosa-presentacion', name: 'Rosa ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: null, applyFactor: true, active: true,
      colors: [rojo, azul],
      presentations: [
        { id: 'p-rosa-grande', label: 'Ramo Grande', size: 'Grande', unitsPerPackage: 10, packagePriceCents: 30000, seasonPriceCents: 36000, applyFactor: true, active: true },
      ],
    };
    const sinTemporada = lineFromMaterial(rosa, 'unidad', '12', false, null, 'p-rosa-grande');
    expect(sinTemporada).toMatchObject({
      materialId: 'm-rosa-presentacion', presentationId: 'p-rosa-grande', presentationLabel: 'Ramo Grande', presentationSize: 'Grande', measure: 'unidad', qty: '12', packagePriceCents: 30000, seasonApplied: false,
    });
    const conTemporada = lineFromMaterial(rosa, 'unidad', '12', true, null, 'p-rosa-grande');
    expect(conTemporada).toMatchObject({
      materialId: 'm-rosa-presentacion', presentationId: 'p-rosa-grande', presentationLabel: 'Ramo Grande', presentationSize: 'Grande', measure: 'unidad', qty: '12', packagePriceCents: 36000, seasonApplied: true,
    });
    const rosaConTemporadaBase = {
      ...rosa, id: 'm-rosa-base-temporada', seasonPriceCents: 26000,
      presentations: [
        { id: 'p-rosa-pequena', label: 'Ramo Pequeño', size: 'Pequeño', unitsPerPackage: 10, packagePriceCents: 18000, seasonPriceCents: null, applyFactor: true, active: true },
      ],
    };
    const sinTemporadaPropia = lineFromMaterial(rosaConTemporadaBase, 'unidad', '6', true, null, 'p-rosa-pequena');
    expect(sinTemporadaPropia).toMatchObject({
      materialId: 'm-rosa-base-temporada', presentationId: 'p-rosa-pequena', presentationLabel: 'Ramo Pequeño', presentationSize: 'Pequeño', measure: 'unidad', qty: '6', packagePriceCents: 18000, seasonApplied: false,
    });
    const { draft } = await fixture();
    const on = toggleSeasonPrices(editDraft(draft, { lines: [sinTemporada] }), [rosa], true);
    const off = toggleSeasonPrices(on, [rosa], false);
    expect(on.lines[0]).toMatchObject({ packagePriceCents: 36000, qty: '12', presentationId: 'p-rosa-grande' });
    expect(off.lines[0]).toMatchObject({ packagePriceCents: 30000, qty: '12', presentationId: 'p-rosa-grande' });
    expect(toggleSeasonPrices(editDraft(draft, { lines: [sinTemporadaPropia] }), [rosaConTemporadaBase], true).lines[0]).toMatchObject({ packagePriceCents: 18000, qty: '6', presentationId: 'p-rosa-pequena' });
  });

  it('CA-COT-10: la instantánea conserva color y presentación originales y rechaza un color distinto', () => {
    const rojo = { id: 'c-rojo', label: 'Rojo', hex: '#c1121f', active: true };
    const azul = { id: 'c-azul', label: 'Azul', hex: '#1d4ed8', active: true };
    const rosa = {
      id: 'm-rosa-color', name: 'Rosa ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: null, applyFactor: true, active: true,
      colors: [rojo, azul],
      presentations: [
        { id: 'p-rosa-roja', label: 'Ramo Rojo', size: 'Grande', colorId: 'c-rojo', unitsPerPackage: 10, packagePriceCents: 32000, seasonPriceCents: 38000, applyFactor: true, active: true },
      ],
    };
    const line = lineFromMaterial(rosa, 'unidad', '12', false, null, 'p-rosa-roja', 'c-rojo');
    expect(line).toMatchObject({
      materialId: 'm-rosa-color', presentationId: 'p-rosa-roja', colorId: 'c-rojo', colorLabel: 'Rojo', colorHex: '#c1121f', presentationLabel: 'Ramo Rojo', presentationSize: 'Grande', measure: 'unidad', qty: '12', packagePriceCents: 32000,
    });
    expect(() => lineFromMaterial(rosa, 'unidad', '12', false, null, 'p-rosa-roja', 'c-azul')).toThrow();
    rosa.colors[0]!.label = 'Azul';
    rosa.colors[0]!.hex = '#1d4ed8';
    rosa.presentations[0]!.label = 'Ramo Grande';
    rosa.presentations[0]!.size = 'Pequeño';
    expect(line).toMatchObject({
      materialId: 'm-rosa-color', presentationId: 'p-rosa-roja', colorId: 'c-rojo', colorLabel: 'Rojo', colorHex: '#c1121f', presentationLabel: 'Ramo Rojo', presentationSize: 'Grande', qty: '12',
    });
  });

  it('CA-COT-08: la temporada solo cambia las flores que la tienen y no borra el aviso de precios', async () => {
    const { draft } = await fixture();
    const rosa = { id: 'm-rosa-t', name: 'Rosa ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo', packagePriceCents: 20000, unitsPerPackage: 10, seasonPriceCents: 26000, applyFactor: true, active: true };
    const papel = { id: 'm-papel-t', name: 'Papel ficticio', kind: 'insumo', synonyms: [], recipeUnit: 'pliego', packagePriceCents: 1000, unitsPerPackage: 1, seasonPriceCents: null, applyFactor: true, active: true };
    const quoted = editDraft(draft, { lines: [lineFromMaterial(rosa, 'unidad', '12', false), lineFromMaterial(papel, 'unidad', '2', false)] });
    // The paper went up after it was quoted: the draft shows the price notice for that line.
    const today = [rosa, { ...papel, packagePriceCents: 1500 }];
    expect(draftStaleLines(quoted, today)).toEqual([1]);
    const seasonal = toggleSeasonPrices(quoted, today, true);
    expect(seasonal.lines[0]).toMatchObject({ packagePriceCents: 26000, seasonApplied: true });
    expect(seasonal.lines[1]).toMatchObject({ packagePriceCents: 1000 });
    expect(draftStaleLines(seasonal, today)).toEqual([1]);
  });

  it('CA-COT-06: avisa en borrador y conserva el precio final. Después de enviar congela la cotización', async () => {
    const { deps, catalog, draft, materialId, operations } = await fixture();
    const clientId = await addClient(deps);
    const material = catalog.materials.find(({ id }) => id === materialId)!;
    const seasonal = repriceDraft(draft, catalog.materials, true);
    const saved = await saveDraft(deps, editDraft(seasonal, { finalPriceCents: 50000, clientId }));
    await saveMaterial(deps, materialId, { ...materialInputOf(material), seasonPriceCents: 15000 });
    const changed = (await loadCatalog(deps.store)).materials;

    expect(draftStaleLines(saved, changed)).toEqual([0]);
    const refreshed = await saveDraft(deps, repriceDraft(draftFromRecord(saved), changed));
    expect(refreshed).toMatchObject({ finalPriceCents: 50000, costCents: 15000, lines: [expect.objectContaining({ seasonApplied: true })] });
    const sent = await transitionQuote(deps, saved.id, 'enviada');
    await saveMaterial(deps, materialId, { ...materialInputOf(material), seasonPriceCents: 20000 });
    const today = (await loadCatalog(deps.store)).materials;
    expect(draftStaleLines(sent, today)).toEqual([]);
    await expect(saveDraft(deps, editDraft(draftFromRecord(refreshed), { title: 'Cambio de prueba' }))).rejects.toThrow('ya no es un borrador');
    expect((await loadQuotes(deps.store)).quotes.find(({ id }) => id === sent.id)).toEqual(sent);

    const copy = await anotherVersion(deps, sent);
    expect(copy.id).not.toBe(sent.id);
    expect(copy).toMatchObject({ status: 'borrador', clientId, costCents: 20000, finalPriceCents: 50000, manualPriceReferenceCents: 39000, sentAt: null, validUntil: null });
    expect(changedPriceSuggestion(draftFromRecord(copy))).toBe(52000);
    expect(await operations()).toHaveLength(4);
  });

  it('conserva los nombres congelados aunque la lista histórica v3 se proyecte con nombres reales', async () => {
    const { deps, catalog, model } = await fixture();
    const fields = { ...SEED_SETTINGS, ...LEGACY_PRICING_V3 };
    const historical = readWorkshopPricing(fields);
    const draft = openBouquetQuote(model, catalog.materials, resolveFactors(historical)!, null, false, historical.mode);
    const saved = await saveDraft(deps, editDraft(draft, { clientId: await addClient(deps) }));
    const sent = await transitionQuote(deps, saved.id, 'enviada');
    const snapshot = await deps.store.getRecord('quote', sent.id);
    await deps.store.applyPullPage([{
      entity: 'setting', id: SETTING_ID, revision: 2, lastOpId: null, updatedBy: null, seq: 2, deleted: false, fields,
    }], {});

    expect((await loadCatalog(deps.store)).pricing.prices[1]?.label).toBe('Al 69 %');
    expect(sent.references[1]).toMatchObject({ label: '80 %', multiplier: '2.08', priceCents: 20800 });
    expect((await loadQuotes(deps.store)).quotes.find(({ id }) => id === sent.id)).toEqual(sent);
    expect(await deps.store.getRecord('quote', sent.id)).toEqual(snapshot);
    expect((await deps.store.listPending()).filter(({ op }) => op.entity === 'setting')).toHaveLength(0);
  });

  it('«No la mandé» deja un borrador común: sin envío ni vigencia, editable y con los precios de hoy a la vista (P-06)', async () => {
    const { deps, draft, materialId, catalog } = await fixture();
    const saved = await saveDraft(deps, editDraft(draft, { clientId: await addClient(deps) }));
    const sent = await transitionQuote(deps, saved.id, 'enviada');
    expect(sent).toMatchObject({ sentAt: deps.now(), shareDepositPercent: expect.any(Number) });
    const unsent = await transitionQuote(deps, saved.id, 'borrador', { expected: sent });
    expect(unsent).toEqual(saved);
    expect((await loadQuotes(deps.store)).quotes.find(({ id }) => id === saved.id)).toEqual(saved);

    const material = catalog.materials.find(({ id }) => id === materialId)!;
    await saveMaterial(deps, materialId, { ...materialInputOf(material), packagePriceCents: 12000 });
    expect(draftStaleLines(unsent, (await loadCatalog(deps.store)).materials)).toEqual([0]);
    await expect(saveDraft(deps, editDraft(draftFromRecord(unsent), { title: 'Ramo corregido' }))).resolves.toMatchObject({ title: 'Ramo corregido', status: 'borrador' });

    const again = await transitionQuote(deps, saved.id, 'enviada');
    const accepted = await transitionQuote(deps, saved.id, 'aceptada', { expected: again });
    await expect(transitionQuote(deps, saved.id, 'borrador', { expected: accepted })).rejects.toThrow('ya no se puede cambiar de estado');
  });

  it('la aceptación repite lo que escribió el envío y la versión que contestó la clienta (P-06, #262 n1)', async () => {
    const { deps, draft } = await fixture();
    const saved = await saveDraft(deps, editDraft(draft, { clientId: await addClient(deps) }));
    const sent = await transitionQuote(deps, saved.id, 'enviada');
    const answered = (await deps.store.getRecord('quote', saved.id))!.fields;
    await transitionQuote(deps, saved.id, 'aceptada', { expected: sent });
    // Receta, precios, clienta y textos: si la otra cuenta la mandó otra vez con otro precio, el servidor lo nota.
    const version = Object.fromEntries(ACCEPTED_VERSION.filter((key) => answered[key] !== undefined).map((key) => [key, answered[key]]));
    expect(version).toMatchObject({ lines: answered.lines, finalPriceCents: answered.finalPriceCents, clientId: answered.clientId, title: 'Ramo de prueba' });
    expect((await deps.store.listPending()).at(-1)?.op.fields).toEqual({
      ...version,
      status: 'aceptada', acceptedAt: deps.now(), sentAt: sent.sentAt, validUntil: sent.validUntil,
      shareDescription: sent.shareDescription, shareDepositPercent: sent.shareDepositPercent, sharePhotoKey: sent.sharePhotoKey,
    });
  });

  it('un «No la mandé» por error se corrige sin reescribir la fecha, la vigencia, el anticipo ni la foto (P-06)', async () => {
    const { deps, draft } = await fixture();
    const saved = await saveDraft(deps, editDraft(draft, { clientId: await addClient(deps) }));
    const first = await transitionQuote(deps, saved.id, 'enviada', { at: '2026-12-01T18:00:00.000Z' });
    await deps.store.applyPullPage([{
      entity: 'setting', id: SETTING_ID, revision: 2, lastOpId: null, updatedBy: null, seq: 2, deleted: false,
      fields: { ...SEED_SETTINGS, quoteValidDays: 9, depositPercent: 80 },
    }], {});
    const later = { ...deps, now: () => '2026-12-06T18:00:00.000Z' };
    const unsent = await transitionQuote(later, saved.id, 'borrador', { expected: first });
    expect(await transitionQuote(later, saved.id, 'enviada', { expected: unsent, restore: first })).toEqual(first);
    expect((await loadQuotes(deps.store)).quotes.find(({ id }) => id === saved.id)).toEqual(first);

    // What changed in between is not what the client has, so nothing is restored.
    const again = await transitionQuote(later, saved.id, 'borrador', { expected: first });
    const edited = await saveDraft(later, editDraft(draftFromRecord(again), { title: 'Ramo corregido' }));
    await expect(transitionQuote(later, saved.id, 'enviada', { expected: edited, restore: first })).rejects.toThrow('Esta cotización cambió');
  });

  it('si la socia cambió el borrador mientras salía el mensaje, el aviso lo dice (P-06)', async () => {
    const { deps, draft } = await fixture();
    const saved = await saveDraft(deps, editDraft(draft, { clientId: await addClient(deps) }));
    await saveDraft(deps, editDraft(draftFromRecord(saved), { title: 'Ramo corregido' }));
    await expect(transitionQuote(deps, saved.id, 'enviada', { expected: saved })).rejects.toThrow('cambió mientras la enviabas');
  });

  it('vencida, «No la mandé», corregida y enviada otra vez: la fecha, la vigencia y el orden son los del envío nuevo (P-06)', async () => {
    const { deps, draft } = await fixture();
    const saved = await saveDraft(deps, editDraft(draft, { clientId: await addClient(deps) }));
    const first = await transitionQuote(deps, saved.id, 'enviada', { at: '2026-12-01T18:00:00.000Z' });
    expect(first).toMatchObject({ sentAt: '2026-12-01T18:00:00.000Z', validUntil: '2026-12-04' });
    expect(isExpired(first, new Date('2026-12-06T18:00:00.000Z'))).toBe(true);

    const later = { ...deps, now: () => '2026-12-06T18:00:00.000Z' };
    const unsent = await transitionQuote(later, saved.id, 'borrador', { expected: first });
    const edited = await saveDraft(later, editDraft(draftFromRecord(unsent), { title: 'Ramo corregido', finalPriceCents: 30000 }));
    expect(edited).toMatchObject({ status: 'borrador', sentAt: null, validUntil: null });
    const again = await transitionQuote(later, saved.id, 'enviada');
    expect(again).toMatchObject({ title: 'Ramo corregido', finalPriceCents: 30000, sentAt: '2026-12-06T18:00:00.000Z', validUntil: '2026-12-09' });
    expect(isExpired(again, new Date('2026-12-06T18:00:00.000Z'))).toBe(false);
    expect((await loadQuotes(deps.store)).quotes.filter(({ id }) => id === saved.id)).toEqual([again]);
  });

  it('la fecha es la del toque en «Enviar», aunque la hoja regrese después de medianoche (P-06)', async () => {
    const { deps, draft } = await fixture();
    const saved = await saveDraft(deps, editDraft(draft, { clientId: await addClient(deps) }));
    // 23:59 on 10 December in the shop; the sheet returns at 00:03.
    const back = { ...deps, now: () => '2026-12-11T06:03:00.000Z' };
    expect(await transitionQuote(back, saved.id, 'enviada', { at: '2026-12-11T05:59:00.000Z' }))
      .toMatchObject({ sentAt: '2026-12-11T05:59:00.000Z', validUntil: '2026-12-13' });
  });

  it('descarta un borrador sin borrarlo y lo saca de la lista de borradores', async () => {
    const { deps, draft } = await fixture();
    const saved = await saveDraft(deps, draft);
    expect(await discardDraft(deps, saved)).toMatchObject({ id: saved.id, status: 'cancelada', sentAt: null, closedAt: deps.now() });
    const book = await loadQuotes(deps.store);
    expect(book.quotes.filter(({ status }) => status === 'borrador')).toHaveLength(0);
    expect(book.quotes.find(({ id }) => id === saved.id)?.status).toBe('cancelada');
  });

  it('otra versión conserva el importe y el motivo de la cotización negociada', async () => {
    const { deps, draft, materialId, catalog } = await fixture();
    const clientId = await addClient(deps);
    const saved = await saveDraft(deps, editDraft(draft, { clientId, finalPriceCents: 17000, finalReason: 'Cliente recurrente' }));
    const sent = await transitionQuote(deps, saved.id, 'enviada');
    const material = catalog.materials.find(({ id }) => id === materialId)!;
    await saveMaterial(deps, materialId, { ...materialInputOf(material), packagePriceCents: 12000 });
    const copy = await anotherVersion(deps, sent);
    expect(copy).toMatchObject({ finalPriceCents: 17000, finalReason: 'Cliente recurrente', manualPriceReferenceCents: 26000 });
    expect(changedPriceSuggestion(draftFromRecord(copy))).toBe(31200);
  });

  it('guarda el nombre para el cliente y lo conserva al enviar sin renombrar el ramo', async () => {
    const { deps, draft, model } = await fixture();
    const clientId = await addClient(deps);
    expect(draft.title).toBe(model.name);
    const saved = await saveDraft(deps, editDraft(draft, { title: 'Ramo para el aniversario', clientId }));
    const sent = await transitionQuote(deps, saved.id, 'enviada');
    expect(sent.title).toBe('Ramo para el aniversario');
    await expect(saveDraft(deps, editDraft(draftFromRecord(saved), { title: 'Otro nombre' }))).rejects.toThrow('ya no es un borrador');
    expect((await loadCatalog(deps.store)).models.find(({ id }) => id === model.id)?.name).toBe(model.name);
  });

  it('al enviar congela la foto del ramo del catálogo; si después cambia, la enviada conserva la suya', async () => {
    const { deps, draft, model } = await fixture();
    const first = 'a'.repeat(32);
    await saveModel(deps, model.id, { name: model.name, description: '', photoKey: first, recipe: model.recipe, variants: model.variants, active: true });
    const clientId = await addClient(deps);
    const saved = await saveDraft(deps, editDraft(draft, { clientId }));
    const sent = await transitionQuote(deps, saved.id, 'enviada');
    expect(sent.sharePhotoKey).toBe(first);
    expect(sent.shareImage).toBe(false);
    await saveModel(deps, model.id, { name: model.name, description: '', photoKey: 'b'.repeat(32), recipe: model.recipe, variants: model.variants, active: true });
    expect((await loadQuotes(deps.store)).quotes.find(({ id }) => id === sent.id)?.sharePhotoKey).toBe(first);
  });

  it('pide cliente antes de enviar, aplica la vigencia local y deriva vencida sin escribir', async () => {
    const { deps, draft, operations } = await fixture();
    const saved = await saveDraft(deps, draft);
    await expect(transitionQuote(deps, saved.id, 'enviada')).rejects.toThrow('elige para quién es');
    await expect(transitionQuote(deps, saved.id, 'aceptada')).rejects.toThrow('no se puede cambiar');
    expect(await operations()).toHaveLength(1);

    const clientId = await addClient(deps);
    await saveDraft(deps, editDraft(draftFromRecord(saved), { clientId }));
    const sent = await transitionQuote(deps, saved.id, 'enviada');
    expect(sent).toMatchObject({ sentAt: '2026-11-27T05:59:59.000Z', validUntil: '2026-11-29' });
    // Sending is never the client's consent to share her reference image (D-022, review Major).
    expect(sent.shareImage).toBe(false);
    expect(isExpired(sent, new Date('2026-11-30T05:59:59.000Z'))).toBe(false);
    expect(isExpired(sent, new Date('2026-11-30T06:00:00.000Z'))).toBe(true);
    expect(await transitionQuote(deps, sent.id, 'enviada')).toEqual(sent);
    expect(await operations()).toHaveLength(3);
    expect(await transitionQuote(deps, sent.id, 'aceptada')).toMatchObject({ acceptedAt: deps.now() });
    await expect(transitionQuote(deps, sent.id, 'cancelada')).rejects.toThrow('no se puede cambiar');
  });

  it('protege del envío cuando cambió la cotización vista o la tarjeta que se preparó', async () => {
    const { deps, draft, operations } = await fixture();
    const clientId = await addClient(deps);
    const opened = await saveDraft(deps, editDraft(draft, { clientId }));
    const edited = await saveDraft(deps, editDraft(draftFromRecord(opened), { title: 'Nombre después de la vista' }));
    await expect(transitionQuote(deps, opened.id, 'enviada', { expected: opened })).rejects.toThrow('cotización cambió');

    const review = vi.fn((candidate: typeof edited) => {
      expect(candidate).toMatchObject({ status: 'enviada', shareDepositPercent: 50, validUntil: '2026-11-29' });
      throw new Error('Vuelve a revisar la tarjeta');
    });
    await expect(transitionQuote(deps, opened.id, 'enviada', { expected: edited, checkPreview: review })).rejects.toThrow('revisar la tarjeta');
    expect(review).toHaveBeenCalledTimes(1);
    expect((await loadQuotes(deps.store)).quotes[0]).toMatchObject({ status: 'borrador' });
    expect(await operations()).toHaveLength(2);
  });

  it('confirma la versión dentro de la cola si otro guardado gana mientras prepara el envío', async () => {
    const { deps, draft, operations } = await fixture();
    const clientId = await addClient(deps);
    const opened = await saveDraft(deps, editDraft(draft, { clientId }));
    const sending = transitionQuote(deps, opened.id, 'enviada', { expected: opened });
    const editing = saveDraft(deps, editDraft(draftFromRecord(opened), { title: 'Cambio durante el envío' }));
    await expect(sending).rejects.toThrow('cotización cambió');
    await expect(editing).resolves.toMatchObject({ status: 'borrador', title: 'Cambio durante el envío' });
    expect(await operations()).toHaveLength(2);
  });

  it('lee la vigencia anterior como tres días, la puede cambiar y valida su rango', async () => {
    const { deps, draft, catalog } = await fixture();
    const setting: LocalRecord = {
      entity: 'setting', id: SETTING_ID, fields: SEED_SETTINGS, revision: 1, lastOpId: null,
      updatedBy: null, seq: 1, deleted: false,
    };
    await deps.store.applyPullPage([setting], {});
    expect(await loadQuotes(deps.store)).toMatchObject({ validDays: 3, depositPercent: 50 });
    await saveFactors(deps, catalog.pricing, { quoteValidDays: 7 });
    await expect(saveFactors(deps, catalog.pricing, { quoteValidDays: 61 })).rejects.toMatchObject({ reason: 'bad_fields:quoteValidDays:entero' });
    const clientId = await addClient(deps);
    const quote = await saveDraft(deps, editDraft(draft, { clientId }));
    expect(await transitionQuote(deps, quote.id, 'enviada')).toMatchObject({ validUntil: '2026-12-03' });
  });

  it('una cotización nueva aplica las reglas guardadas sin volver a escribir los precios', async () => {
    const { deps, draft } = await fixture();
    await deps.store.applyPullPage([{
      entity: 'setting', id: SETTING_ID, fields: SEED_SETTINGS, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false,
    }], {});
    await saveFactors(deps, undefined, { quoteValidDays: 10, depositPercent: 0 });
    const setting = (await deps.store.getRecord('setting', SETTING_ID))!;
    expect(setting.fields).toMatchObject({ factors: SEED_SETTINGS.factors, quoteValidDays: 10, depositPercent: 0 });
    const clientId = await addClient(deps);
    const quote = await saveDraft(deps, editDraft(draft, { clientId }));
    expect(await transitionQuote(deps, quote.id, 'enviada')).toMatchObject({ shareDepositPercent: 0, validUntil: '2026-12-06' });
  });

  it('al volver a compartir conserva la descripción y el anticipo que vio el cliente', async () => {
    const { deps, draft, model } = await fixture();
    const setting: LocalRecord = {
      entity: 'setting', id: SETTING_ID, fields: { ...SEED_SETTINGS, depositPercent: 35 }, revision: 1,
      lastOpId: null, updatedBy: null, seq: 1, deleted: false,
    };
    await deps.store.applyPullPage([setting], {});
    await saveModel(deps, model.id, { ...modelInputOf(model), description: 'Descripción pública ficticia' });
    const clientId = await addClient(deps);
    const saved = await saveDraft(deps, editDraft(draft, { clientId }));
    const sent = await transitionQuote(deps, saved.id, 'enviada');
    expect(sent).toMatchObject({ shareDescription: 'Descripción pública ficticia', shareDepositPercent: 35 });

    await saveFactors(deps, undefined, { depositPercent: 40 });
    await saveModel(deps, model.id, { ...modelInputOf(model), description: 'Descripción posterior' });
    expect(await transitionQuote(deps, sent.id, 'enviada')).toEqual(sent);
    const book = await loadQuotes(deps.store);
    expect(book.depositPercent).toBe(40);
    expect(book.quotes.find(({ id }) => id === sent.id)).toEqual(sent);
    const next = await anotherVersion(deps, sent);
    expect(next).toMatchObject({ status: 'borrador', shareDescription: null, shareDepositPercent: null });
    expect(await transitionQuote(deps, next.id, 'enviada')).toMatchObject({ shareDepositPercent: 40 });
  });

  it('un acuse propio permite editar; una versión distinta de la socia nunca se pisa', async () => {
    const { deps, draft, operations } = await fixture();
    const saved = await saveDraft(deps, draft);
    const record = (await deps.store.getRecord('quote', saved.id))!;
    await deps.store.applyPullPage([{ ...record, revision: 1, seq: 1 }], {});
    const localEdit = await saveDraft(deps, editDraft(draftFromRecord(saved), { title: 'Mi edición' }));
    expect((await operations()).at(-1)?.baseRevision).toBe(1);

    const inFlight = saveDraft(deps, editDraft(draftFromRecord(localEdit), { title: 'Segundo cambio local' }));
    const expectation = expect(inFlight).rejects.toThrow('Tu socia cambió');
    await deps.store.applyPullPage([{ ...record, revision: 2, seq: 2, fields: { ...record.fields, title: 'Edición de la socia' } }], {});
    await expectation;
    expect(await operations()).toHaveLength(2);
    expect((await loadQuotes(deps.store)).quotes[0]?.title).toBe('Edición de la socia');
  });

  it('normaliza, busca por nombre o teléfono y advierte un teléfono repetido en el mismo equipo', async () => {
    const deps = dependencies();
    const [a, b] = await Promise.all([
      saveClient(deps, null, clientInput),
      saveClient(deps, null, { ...clientInput, name: 'Otro nombre', phone: '+52 (555) 000-0001' }),
    ]);
    expect(a.status).toBe('saved');
    expect(b).toMatchObject({ status: 'duplicate', client: { name: 'Lía Ficticia', phone: '+525550000001' } });
    const { clients } = await loadQuotes(deps.store);
    expect(clients[0]?.createdAt).toBe(deps.now());
    expect(searchClients(clients, 'LIA FICT')).toEqual(clients);
    expect(searchClients(clients, '555 000-0001')).toEqual(clients);
    expect(searchClients(clients, '+52 (555) 000-0001')).toEqual(clients);
    expect(searchClients(clients, '555 000-0002')).toEqual([]);
    await expect(saveClient(deps, null, { ...clientInput, phone: '12' })).rejects.toThrow('Revisa el número');
    expect(await deps.store.listPending()).toHaveLength(1);
  });

  it('exige teléfono al crear WhatsApp o Teléfono y lo deja opcional en los demás canales', async () => {
    const deps = dependencies();
    await expect(saveClient(deps, null, { ...clientInput, name: 'WhatsApp sin teléfono', phone: '', channel: 'whatsapp' })).rejects.toThrow('Revisa el número');
    await expect(saveClient(deps, null, { ...clientInput, name: 'Teléfono sin teléfono', phone: '', channel: 'telefono' })).rejects.toThrow('Revisa el número');
    expect(await deps.store.listPending()).toEqual([]);
    for (const channel of ['instagram', 'visita', 'facebook', 'plataforma', 'otro'] as const) {
      await expect(saveClient(deps, null, { ...clientInput, name: `Canal ${channel}`, phone: '', channel })).resolves.toMatchObject({ status: 'saved' });
    }
    expect(await deps.store.listPending()).toHaveLength(5);
  });

  it('conserva canal y teléfono legacy en lectura y al editar un campo ajeno, y exige contacto al cambiarlo', async () => {
    const deps = dependencies();
    const legacyId = 'clienta-legacy-sin-telefono';
    await deps.store.applyPullPage([{
      entity: 'client', id: legacyId, revision: 1, seq: 5, lastOpId: null, updatedBy: null, deleted: false,
      fields: { createdBy: 'socia', createdAt: deps.now(), name: 'Legacy Ficticia', phone: null, channel: 'whatsapp', notes: 'Nota previa' },
    }], {});
    expect((await loadQuotes(deps.store)).clients).toMatchObject([{ id: legacyId, name: 'Legacy Ficticia', phone: null, channel: 'whatsapp' }]);
    const base = { name: 'Legacy Ficticia', phone: '', channel: 'whatsapp' as const, notes: 'Nota previa' };
    await expect(saveClientField(deps, legacyId, base, 'notes', 'Nota nueva')).resolves.toEqual({ status: 'saved', id: legacyId });
    await expect(saveClientField(deps, legacyId, { ...base, notes: 'Nota nueva' }, 'channel', 'telefono')).rejects.toThrow('Revisa el número');
    await expect(saveClientField(deps, legacyId, { ...base, notes: 'Nota nueva' }, 'phone', '+525550000099')).resolves.toEqual({ status: 'saved', id: legacyId });
    const saved = (await loadQuotes(deps.store)).clients.find(({ id }) => id === legacyId);
    expect(saved).toMatchObject({ phone: '+525550000099', channel: 'whatsapp', notes: 'Nota nueva' });
  });

  it('editar la nota a partir de la ficha vista conserva el teléfono y canal cambiados por la socia', async () => {
    const deps = dependencies();
    const id = await addClient(deps);
    const record = (await deps.store.getRecord('client', id))!;
    await deps.store.applyPullPage([{ ...record, revision: 2, seq: 2,
      fields: { ...record.fields, phone: '+525550000002', channel: 'instagram' },
    }], {});
    await expect(saveClientField(deps, id, clientInput, 'notes', 'Rosas blancas')).resolves.toEqual({ status: 'saved', id });
    expect((await loadQuotes(deps.store)).clients[0]).toMatchObject({
      id, phone: '+525550000002', channel: 'instagram', notes: 'Rosas blancas', createdAt: deps.now(),
    });
  });

  it('no lista ni ofrece una ficha anonimizada por la retención (#97)', async () => {
    const deps = dependencies();
    await deps.store.applyPullPage([{
      entity: 'client', id: 'clienta-anonimizada', revision: 2, seq: 2, lastOpId: null, updatedBy: 'retencion', deleted: false,
      fields: { channel: 'whatsapp', createdBy: 'socia', createdAt: deps.now(), anonymizedAt: deps.now() },
    }], {});
    expect((await loadQuotes(deps.store)).clients).toEqual([]);
  });

  it('guarda el nombre escrito sin inventar WhatsApp y conserva teléfono y canal explícitos (#416)', async () => {
    const deps = dependencies();
    const created = await createClientFromPicker(deps, '  Rosa Prueba  ');
    expect(created.status).toBe('saved');
    if (created.status !== 'saved') throw new Error('Falta la clienta');
    const clients = (await loadQuotes(deps.store)).clients;
    expect(searchClients(clients, 'Rosa Prueba')).toMatchObject([{ id: created.id, name: 'Rosa Prueba', phone: null, channel: 'otro' }]);
    const explicit = await addClient(deps);
    const saved = (await loadQuotes(deps.store)).clients.find(({ id }) => id === explicit);
    expect(clientInputOf(saved)).toMatchObject({ channel: 'whatsapp', phone: '+525550000001' });
  });

  it('revalida el alta del selector al escribir y conserva las homónimas en Clientes', async () => {
    const deps = dependencies();
    const store = deps.store;
    const getRecord = store.getRecord.bind(store);
    vi.spyOn(store, 'getRecord').mockImplementationOnce(async (entity, id) => {
      await store.applyPullPage([{
        entity: 'client', id: 'clienta-remota', revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false,
        fields: { name: 'Agata Carrera', channel: 'whatsapp', createdBy: 'socia', createdAt: deps.now() },
      }], {});
      return getRecord(entity, id);
    });
    expect(await createClientFromPicker(deps, ' Ágata  Carrera ')).toEqual({ status: 'exists' });
    expect((await loadQuotes(store)).clients.map(({ id }) => id)).toEqual(['clienta-remota']);
    expect(await store.listPending()).toEqual([]);
    expect(await saveClient(deps, null, { ...clientInput, phone: '', channel: 'otro', name: 'Ágata Carrera' })).toMatchObject({ status: 'saved' });
    expect((await loadQuotes(store)).clients).toHaveLength(2);
  });

  it.each(['name', 'notes'] as const)('preserva %s cuando la socia cambió ese mismo campo antes de guardar', async (field) => {
    const deps = dependencies();
    const id = await addClient(deps);
    const record = (await deps.store.getRecord('client', id))!;
    const pending = (await deps.store.listPending()).length;
    await deps.store.applyPullPage([{ ...record, revision: 2, seq: 2, fields: { ...record.fields, [field]: 'Valor remoto ficticio' } }], {});
    expect(await saveClientField(deps, id, clientInput, field, 'Valor local ficticio')).toMatchObject({
      status: 'conflict', field, client: { id, [field]: 'Valor remoto ficticio' },
    });
    expect(await saveClientField(deps, id, clientInput, field, 'Valor remoto ficticio')).toEqual({ status: 'saved', id });
    expect(await deps.store.listPending()).toHaveLength(pending);
    expect((await deps.store.getRecord('client', id))?.fields[field]).toBe('Valor remoto ficticio');
  });

  it.each(['notes', 'name'] as const)('conserva una revisión de %s llegada entre la lectura y la escritura', async (remoteField) => {
    const deps = dependencies();
    const id = await addClient(deps);
    const record = (await deps.store.getRecord('client', id))!;
    const read = deps.store.getRecord.bind(deps.store);
    vi.spyOn(deps.store, 'getRecord').mockImplementationOnce(async (entity, key) => {
      const old = await read(entity, key);
      await deps.store.applyPullPage([{ ...record, revision: 2, seq: 2, fields: { ...record.fields, [remoteField]: 'Valor remoto ficticio' } }], {});
      return old;
    });
    const result = await saveClientField(deps, id, clientInput, 'notes', 'Nota local ficticia');
    expect(result.status).toBe(remoteField === 'notes' ? 'conflict' : 'saved');
    const notes = remoteField === 'notes' ? 'Valor remoto ficticio' : 'Nota local ficticia';
    expect((await read('client', id))?.fields).toMatchObject({ notes, [remoteField]: 'Valor remoto ficticio' });
  });

  it.each([
    ['name', 'Lía de prueba', 'Lía de prueba'],
    ['notes', '', null],
    ['phone', '(555) 000-0002', '+525550000002'],
    ['channel', 'instagram', 'instagram'],
  ] as const)('la edición en el lugar de %s encola solo su campo', async (field, value, stored) => {
    const deps = dependencies();
    const base = { ...clientInput, notes: 'Prefiere peonías blancas' };
    const created = await saveClient(deps, null, base);
    if (created.status !== 'saved') throw new Error('No se creó la ficha ficticia.');
    expect(await saveClientField(deps, created.id, base, field, value)).toEqual(created);
    const pending = await deps.store.listPending();
    expect(pending).toHaveLength(2);
    expect(pending.at(-1)?.op.fields).toEqual({ [field]: stored });
  });

  it('rechaza el nombre vacío y el teléfono duplicado como cambios de un campo', async () => {
    const deps = dependencies();
    const existing = await addClient(deps);
    const base = { ...clientInput, name: 'Vera Ficticia', phone: '', channel: 'otro' as const };
    const created = await saveClient(deps, null, base);
    if (created.status !== 'saved') throw new Error('No se creó la ficha ficticia.');
    await expect(saveClientField(deps, created.id, base, 'name', ' ')).rejects.toThrow();
    expect(await saveClientField(deps, created.id, base, 'phone', clientInput.phone)).toMatchObject({
      status: 'duplicate', client: { id: existing },
    });
    expect(await deps.store.listPending()).toHaveLength(2);
    expect((await loadQuotes(deps.store)).clients.find(({ id }) => id === created.id)).toMatchObject({ name: base.name, phone: null });
  });

  it('sugiere el nombre de alta con sus acentos y omite coincidencias exactas y búsquedas por teléfono', async () => {
    const deps = dependencies();
    await addClient(deps);
    const { clients } = await loadQuotes(deps.store);
    expect(newClientName(clients, '  Ágata Ficticia  ')).toBe('Ágata Ficticia');
    expect(newClientName(clients, '  LIA FICTICIA ')).toBeNull();
    expect(newClientName(clients, '(555) 000-0001')).toBeNull();
    expect(newClientName(clients, '   ')).toBeNull();
  });

  it('conserva la selección de promoción al editar título y no la reactiva si el taller la retiró (#135)', async () => {
    const factors = [
      { id: 'base', label: 'Al 100 %', multiplier: '3', isBase: true },
      { id: 'habitual', label: 'Habitual', multiplier: '2', isBase: false },
      { id: 'promo', label: 'Promoción Día de Muertos', multiplier: '2', isBase: false, isPromo: true },
    ];
    const line = lineFromMaterial({
      id: 'm1', name: 'Flor ficticia', kind: 'flor', recipeUnit: 'tallo',
      packagePriceCents: 10000, unitsPerPackage: 1, seasonPriceCents: null, applyFactor: true, active: true, synonyms: [],
    }, 'unidad', '1', false);
    const initial = editDraft({
      entry: 'cero', modelId: null, variantId: null, clientId: null, title: 'Ramo promoción',
      lines: [line], useSeasonPrices: false, costCents: 10000, budgetCents: null,
      references: [
        { factorId: 'base', label: 'Al 100 %', multiplier: '3', priceCents: 30000 },
        { factorId: 'habitual', label: 'Habitual', multiplier: '2', priceCents: 20000 },
        { factorId: 'promo', label: 'Promoción Día de Muertos', multiplier: '2', priceCents: 20000, isPromo: true },
      ],
      finalPriceCents: 30000, manualPriceReferenceCents: null, effectiveFactor: '3.0000',
      finalReason: null, shareImage: false, id: null, status: 'borrador', base: null,
    }, {});

    const selected = selectQuoteReference(initial, 'promo');
    expect(selected.finalPriceCents).toBe(20000);
    expect(selected.references.find((r) => r.factorId === 'promo')?.selected).toBe(true);

    // Editar título mantiene selección e isPromo.
    const renamed = editDraft(selected, { title: 'Ramo renombrado' });
    expect(renamed.references.find((r) => r.factorId === 'promo')?.selected).toBe(true);

    // Editar precio manualmente limpia selected.
    const manual = editDraft(renamed, { finalPriceCents: 18000 });
    expect(manual.references.some((r) => r.selected)).toBe(false);

    const uniquePromo = repriceDraft(initial, [], false, factors.filter(({ id }) => id !== 'habitual'));
    const matchingManual = editDraft(uniquePromo, { finalPriceCents: 20000 });
    expect(activeQuotePromo(matchingManual)).toBeNull();
    expect(activeQuotePromo(editDraft(matchingManual, { title: 'Otro título' }))).toBeNull();
    expect(activeQuotePromo(selectQuoteReference(matchingManual, 'promo'))?.factorId).toBe('promo');

    const replacementPromo = { ...factors[2]!, id: 'otra-promo', label: 'Otra promoción' };
    expect(activeQuotePromo(repriceDraft(renamed, [], false, [factors[0]!, replacementPromo]))).toBeNull();

    // draftPricesChanged detecta cambio en isPromo y repriceDraft nunca reactiva promo retirada.
    const withoutPromo = factors.slice(0, 2);
    expect(draftPricesChanged(renamed, withoutPromo, 'independent')).toBe(true);
    const repriced = repriceDraft(renamed, [], false, withoutPromo, 'independent');
    expect(repriced.references.some((r) => r.isPromo)).toBe(false);
    expect(repriced.references.some((r) => r.selected)).toBe(false);
  });

  it('mantiene el mismo precio y hasta siete decimales al abrir un tamaño o cambiar dentro del cotizador (#180)', async () => {
    const deps = dependencies();
    const ribbon = await saveMaterial(deps, null, {
      name: 'Listón de muestra', kind: 'insumo', recipeUnit: 'pieza', packagePriceCents: 48000, unitsPerPackage: 1,
      seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
    });
    const extra = await saveMaterial(deps, null, {
      name: 'Hoja verde', kind: 'follaje', recipeUnit: 'manojo', packagePriceCents: 10000, unitsPerPackage: 1,
      seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
    });
    const created = await saveModel(deps, null, {
      name: 'Ramo de precisión', description: '', active: true,
      recipe: [{ materialId: ribbon.id, measure: 'paquete', qty: '0.5', alternatives: [] }],
      variants: [
        { id: 'v-frac', label: 'Fracción', multiplier: '1.3333' },
        { id: 'v-mid', label: 'Medio', multiplier: '1.5' },
        { id: 'v-small', label: 'Chico', multiplier: '0.2' },
        { id: 'v-third', label: 'Tercio', multiplier: '0.3333' },
        { id: 'v-triple', label: 'Triple', multiplier: '3' },
      ],
    });
    const { materials, models, factors } = await loadCatalog(deps.store);
    const model = models.find(({ id }) => id === created.id)!;

    // 1. Paridad 0.5 × 1.3333 = 0.66665 (0 centavos de diferencia respecto al catálogo y apertura directa).
    const catalogFrac = modelCost(model, materials, factors, 'v-frac');
    expect(catalogFrac.ok).toBe(true);
    if (!catalogFrac.ok) return;
    const direct = openBouquetQuote(model, materials, factors, 'v-frac');
    const fromBase = resizeDraft(openBouquetQuote(model, materials, factors), 'v-frac', model.variants);
    expect(direct.lines[0]).toMatchObject({ qty: '0.66665' });
    expect(fromBase.lines[0]).toMatchObject({ qty: '0.66665' });
    expect(fromBase.costCents).toBe(direct.costCents);
    expect(fromBase.finalPriceCents).toBe(catalogFrac.totals.references[0]?.priceCents);
    expect((await saveDraft(deps, fromBase)).finalPriceCents).toBe((await saveDraft(deps, direct)).finalPriceCents);

    // 2. Cambios sucesivos sin deriva + reapertura exacta al volver al tamaño original.
    const chain = resizeDraft(resizeDraft(fromBase, 'v-third', model.variants), 'v-triple', model.variants);
    expect(chain.lines[0]).toMatchObject({ qty: '1.5' });
    const savedFrac = await saveDraft(deps, fromBase);
    const reopenedBack = resizeDraft(
      draftFromRecord((await loadQuotes(deps.store)).quotes.find(({ id }) => id === savedFrac.id)!),
      null,
      model.variants,
    );
    expect(reopenedBack.lines[0]).toMatchObject({ qty: '0.5' });

    // 3. Conserva insumos agregados, ajustes libres y precio manual al cambiar de tamaño.
    const customized = editDraft(openBouquetQuote(model, materials, factors), {
      lines: [
        ...openBouquetQuote(model, materials, factors).lines,
        lineFromMaterial(materials.find(({ id }) => id === extra.id)!, 'unidad', '2', false),
        { type: 'ajuste', label: 'Mano de obra', amountCents: 15000, applyFactor: false },
      ],
      finalPriceCents: 99000,
    });
    const resizedCustom = resizeDraft(customized, 'v-mid', model.variants);
    expect(resizedCustom.lines[0]).toMatchObject({ qty: '0.75' });
    expect(resizedCustom.lines[1]).toMatchObject({ qty: '3' });
    expect(resizedCustom.lines[2]).toEqual({ type: 'ajuste', label: 'Mano de obra', amountCents: 15000, applyFactor: false });
    expect(resizedCustom.finalPriceCents).toBe(99000);

    // 4. Cantidad pequeña representable (0.001 × 0.2 = 0.0002) alcanzable por ambas rutas y rechazo fuera de rango.
    const tinyModel = await saveModel(deps, null, {
      name: 'Ramo mínimo', description: '', active: true,
      recipe: [{ materialId: ribbon.id, measure: 'paquete', qty: '0.001', alternatives: [] }],
      variants: [{ id: 'v-small', label: 'Chico', multiplier: '0.2' }],
    });
    const loadedTiny = (await loadCatalog(deps.store)).models.find(({ id }) => id === tinyModel.id)!;
    const tinyDirect = openBouquetQuote(loadedTiny, materials, factors, 'v-small');
    const tinyResized = resizeDraft(openBouquetQuote(loadedTiny, materials, factors), 'v-small', loadedTiny.variants);
    expect(tinyDirect.lines[0]).toMatchObject({ qty: '0.0002' });
    expect(tinyResized.lines[0]).toMatchObject({ qty: '0.0002' });

    const underflow = editDraft(openBouquetQuote(loadedTiny, materials, factors), {
      lines: [{ ...tinyDirect.lines[0] as Extract<typeof tinyDirect.lines[number], { type: 'material' }>, qty: '0.0000001' }],
    });
    expect(() => resizeDraft(underflow, 'v-small', loadedTiny.variants)).toThrow('quedaría en cero');

    const overflow = editDraft(openBouquetQuote(loadedTiny, materials, factors), {
      lines: [{ ...tinyDirect.lines[0] as Extract<typeof tinyDirect.lines[number], { type: 'material' }>, qty: '999999999' }],
    });
    expect(() => resizeDraft(overflow, 'v-mid', [{ id: 'v-mid', label: 'Medio', multiplier: '2' }])).toThrow('límite permitido');

    // 5. Editar o agregar otra línea conserva la base racional exacta de las líneas intactas.
    const tripleDraft = resizeDraft(openBouquetQuote(model, materials, factors), 'v-triple', model.variants);
    const editedAtTriple = editDraft(tripleDraft, {
      lines: [
        tripleDraft.lines[0]!,
        lineFromMaterial(materials.find(({ id }) => id === extra.id)!, 'unidad', '1', false),
      ],
    });
    const atNormal = resizeDraft(editedAtTriple, null, model.variants);
    const backNormalThenTriple = resizeDraft(
      editDraft(atNormal, {
        lines: [
          ...atNormal.lines,
          lineFromMaterial(materials.find(({ id }) => id === extra.id)!, 'unidad', '2', false),
        ],
      }),
      'v-triple',
      model.variants,
    );
    expect(backNormalThenTriple.lines[0]).toMatchObject({ qty: '1.5' });
    expect(backNormalThenTriple.lines[1]).toMatchObject({ qty: '1' });
    expect(backNormalThenTriple.lines[2]).toMatchObject({ qty: '6' });

    // 6. Cantidad pequeña con división no finita (0.001 / 3) usa 7 decimales válidos en vez de redondear a cero.
    const thirdTiny = resizeDraft(tinyDirect, null, [{ id: 'v-small', label: 'Chico', multiplier: '3' }]);
    expect(thirdTiny.lines[0]).toMatchObject({ qty: '0.0000667' });

    // 7. Apertura directa con desborde de enteros también se rechaza antes de crear borrador inválido.
    const hugeModel = await saveModel(deps, null, {
      name: 'Ramo enorme', description: '', active: true,
      recipe: [{ materialId: ribbon.id, measure: 'paquete', qty: '500000000', alternatives: [] }],
      variants: [{ id: 'v2', label: 'Doble', multiplier: '2' }],
    });
    const loadedHuge = (await loadCatalog(deps.store)).models.find(({ id }) => id === hugeModel.id)!;
    expect(() => openBouquetQuote(loadedHuge, materials, factors, 'v2')).toThrow('límite permitido');
  });

  it('guarda retrato e Instagram de la ficha, los borra con null y una edición antigua no los pisa (#636)', async () => {
    const deps = dependencies();
    const portrait117 = 'data:image/jpeg;base64,/9j/2Q==';
    const otherPortrait117 = 'data:image/jpeg;base64,/9j//v/Z';
    const created = await saveClient(deps, null, {
      ...clientInput, portrait117, instagramHandle117: 'lia.ficticia',
    });
    if (created.status !== 'saved') throw new Error('No se creó la ficha ficticia.');
    const stored = (await deps.store.getRecord('client', created.id))!;
    expect(stored.fields).toMatchObject({ portrait117, instagramHandle117: 'lia.ficticia' });

    const read = async (id: string) => (await loadQuotes(deps.store)).clients.find((client) => client.id === id)!;
    const loaded = await read(created.id);
    expect(loaded).toMatchObject({ portrait117, instagramHandle117: 'lia.ficticia' });
    expect(clientInputOf(loaded)).toMatchObject({ portrait117, instagramHandle117: 'lia.ficticia' });

    const base = clientInputOf(loaded);
    await expect(saveClient(deps, created.id, {
      ...base, portrait117: otherPortrait117, instagramHandle117: 'otra.cuenta',
    }, base)).resolves.toEqual({ status: 'saved', id: created.id });
    const updated = await read(created.id);
    expect(updated).toMatchObject({
      portrait117: otherPortrait117, instagramHandle117: 'otra.cuenta',
    });

    const legacy = { ...clientInput, notes: 'Nota antigua' };
    await expect(saveClient(deps, created.id, legacy, clientInput)).resolves.toEqual({ status: 'saved', id: created.id });
    expect((await deps.store.listPending()).at(-1)?.op.fields).toEqual({ notes: 'Nota antigua' });
    const afterLegacy = await read(created.id);
    expect(afterLegacy).toMatchObject({
      portrait117: otherPortrait117, instagramHandle117: 'otra.cuenta', notes: 'Nota antigua',
    });

    await expect(saveClient(deps, created.id, {
      ...clientInputOf(afterLegacy), portrait117: null, instagramHandle117: null,
    }, clientInputOf(afterLegacy))).resolves.toEqual({ status: 'saved', id: created.id });
    expect((await deps.store.getRecord('client', created.id))?.fields).toMatchObject({
      portrait117: null, instagramHandle117: null,
    });
    const cleared = await read(created.id);
    expect(cleared).not.toHaveProperty('portrait117');
    expect(cleared).not.toHaveProperty('instagramHandle117');
    expect(clientInputOf(cleared)).not.toHaveProperty('portrait117');
    expect(clientInputOf(cleared)).not.toHaveProperty('instagramHandle117');

    await expect(saveClient(deps, null, {
      ...clientInput, name: 'Retrato inválido', phone: '', portrait117: 'data:image/png;base64,AAAA',
    })).rejects.toThrow('retrato JPEG');
    await expect(saveClient(deps, null, {
      ...clientInput, name: 'Instagram inválido', phone: '', instagramHandle117: '@NoVálido',
    })).rejects.toThrow('Instagram');
  });
});
