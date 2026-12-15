// Fotos de la clienta guardadas en la cotización y traspasadas al pedido (#92, #416 paso 4). Llaves ficticias.
import { describe, expect, it } from 'vitest';
import { orderQuoteSnapshot } from '../../../shared/src/domain/order';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, type CatalogDeps } from '../catalog/repository';
import { UnlinkedTransport } from '../sync/http-transport';
import { photoFields, readPhotos } from './referencePhotos';
import { anotherVersion, draftFromRecord, editDraft, loadQuotes, openScratchQuote, saveDraft, saveQuotePhotos } from './repository';

const key = (digit: string) => digit.repeat(32);

async function fixture() {
  const store = new MemoryRecordStore();
  let nextId = 0;
  const newId = () => `id-${++nextId}`;
  const deps: CatalogDeps = { store, engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author: 'uid-ficticio', now: () => '2026-12-15T18:00:00.000Z', newId };
  const rose = await saveMaterial(deps, null, { name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1000, unitsPerPackage: 1,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true });
  const catalog = await loadCatalog(store);
  const quote = await saveDraft(deps, openScratchQuote(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '12' }]));
  const read = async () => (await loadQuotes(store)).quotes.find(({ id }) => id === quote.id)!;
  return { deps, quote, read };
}

describe('fotos de la clienta en la cotización', () => {
  it('se guardan en el borrador, se conservan al editar la receta y llegan al pedido', async () => {
    const { deps, quote, read } = await fixture();
    expect(quote.photos).toBeUndefined();
    await saveQuotePhotos(deps, quote.id, [{ key: key('a') }, { key: key('b') }]);
    expect((await read()).photos).toEqual([{ key: key('a') }, { key: key('b') }]);
    await saveDraft(deps, editDraft(draftFromRecord(await read()), { title: 'Otro nombre ficticio' }));
    expect(await read()).toMatchObject({ title: 'Otro nombre ficticio', photos: [{ key: key('a') }, { key: key('b') }] });
    const { fields } = (await deps.store.getRecord('quote', quote.id))!;
    expect(orderQuoteSnapshot(fields).imageKeys).toBe(JSON.stringify([key('a'), key('b')]));
  });

  it('quitarlas todas deja la cotización sin fotos, y «Hacer otra versión» las copia', async () => {
    const { deps, quote, read } = await fixture();
    await saveQuotePhotos(deps, quote.id, [{ key: key('a') }]);
    expect((await anotherVersion(deps, await read())).photos).toEqual([{ key: key('a') }]);
    await saveQuotePhotos(deps, quote.id, []);
    expect((await read()).photos).toBeUndefined();
  });

  it('no acepta una cuarta foto', async () => {
    const { deps, quote, read } = await fixture();
    await expect(saveQuotePhotos(deps, quote.id, ['a', 'b', 'c', 'd'].map((digit) => ({ key: key(digit) })))).rejects.toThrow();
    expect((await read()).photos).toBeUndefined();
  });

  it('no escribe notas si no hay, y las quita con la foto que las tenía', () => {
    expect(photoFields([{ key: key('a') }], {})).toEqual({ imageKeys: JSON.stringify([key('a')]) });
    const noted = { imageKeys: JSON.stringify([key('a')]), imageNotes: JSON.stringify({ [key('a')]: 'Como esta' }) };
    expect(readPhotos(noted)).toEqual([{ key: key('a'), note: 'Como esta' }]);
    expect(photoFields([], noted)).toEqual({ imageKeys: null, imageNotes: null });
    expect(readPhotos({ imageKeys: 'dañado' })).toEqual([]);
  });
});
