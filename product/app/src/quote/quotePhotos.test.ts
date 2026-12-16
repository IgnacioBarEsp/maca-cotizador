// Fotos de la clienta guardadas en la cotización y traspasadas al pedido (#92, #416 paso 4). Llaves ficticias.
import { describe, expect, it } from 'vitest';
import { orderQuoteSnapshot } from '../../../shared/src/domain/order';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, type CatalogDeps } from '../catalog/repository';
import { UnlinkedTransport } from '../sync/http-transport';
import { convertOrder, defaultDelivery, readOrders } from '../order/repository';
import { registerStoreSale } from '../order/storeSale';
import { addPhoto, photoFields, readPhotos, removePhoto } from './referencePhotos';
import { anotherVersion, closeSoldDraft, draftFromRecord, editDraft, loadQuotes, openScratchQuote, saveDraft, saveQuotePhotos } from './repository';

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

  it('el taller las ve en el pedido, leído como lo lee la app', async () => {
    const { deps, quote, read } = await fixture();
    await saveQuotePhotos(deps, quote.id, [{ key: key('a') }]);
    const saved = (await deps.store.getRecord('quote', quote.id))!;
    await deps.engine.update('quote', quote.id, { status: 'aceptada', acceptedAt: deps.now(), finalPriceCents: (await read()).finalPriceCents ?? 50000 });
    expect(saved.fields.imageKeys).toBeTruthy();
    const order = await convertOrder(deps, 'pedido-1', { kind: 'quote', id: quote.id }, defaultDelivery(new Date(deps.now())));
    const listed = readOrders(await deps.store.listRecords()).orders.find(({ id }) => id === order.id)!;
    expect(readPhotos(listed.fields)).toEqual([{ key: key('a') }]);
  });

  it('una foto que llegó del otro teléfono mientras se elegía la mía no se pierde', async () => {
    const { deps, quote, read } = await fixture();
    await saveQuotePhotos(deps, quote.id, [{ key: key('a') }]);
    // Se abrió la galería con una foto; mientras tanto llegó «b».
    await saveQuotePhotos(deps, quote.id, (saved) => addPhoto(saved, key('b')));
    await saveQuotePhotos(deps, quote.id, (saved) => addPhoto(saved, key('c')));
    expect((await read()).photos?.map((photo) => photo.key)).toEqual([key('a'), key('b'), key('c')]);
    await saveQuotePhotos(deps, quote.id, (saved) => removePhoto(saved, key('a')).photos);
    expect((await read()).photos?.map((photo) => photo.key)).toEqual([key('b'), key('c')]);
  });

  it('si la foto llega justo entre leer y guardar, se vuelve a unir', async () => {
    const { deps, quote, read } = await fixture();
    let late = true;
    await saveQuotePhotos(deps, quote.id, (saved) => {
      if (late) { late = false; void deps.engine.update('quote', quote.id, photoFields([{ key: key('b') }], {}) as never); }
      return addPhoto(saved, key('c'));
    });
    expect((await read()).photos?.map((photo) => photo.key)).toEqual([key('b'), key('c')]);
  });

  it('la venta en tienda cierra el borrador del que salió, y solo si sigue siendo borrador', async () => {
    const { deps, quote, read } = await fixture();
    await closeSoldDraft(deps, quote.id);
    expect((await read()).status).toBe('cancelada');
    await closeSoldDraft(deps, quote.id);
    await closeSoldDraft(deps, 'no-existe');
    expect((await read()).status).toBe('cancelada');
  });

  it('guarda las fotos privadas y sus notas en la cotización y el pedido de una venta en tienda', async () => {
    const { deps, quote, read } = await fixture();
    const photos = [{ key: key('a'), note: 'Como esta' }, { key: key('b') }];
    await saveQuotePhotos(deps, quote.id, photos);
    // El recorrido real arma el borrador de la venta desde la cotización guardada, con sus fotos.
    const draft = editDraft(draftFromRecord(await read()), { finalPriceCents: 50000 });
    expect(draft.photos).toEqual(photos);
    const order = await registerStoreSale(deps, 'pedido-venta', { kind: 'counter', id: 'cotizacion-venta', draft }, {
      method: 'efectivo', name: '', note: '',
    });

    const counter = (await deps.store.getRecord('quote', 'cotizacion-venta'))!;
    expect(readPhotos(counter.fields)).toEqual(photos);
    expect(counter.fields).toMatchObject({ shareImage: false });
    expect(counter.fields.sharePhotoKey ?? null).toBeNull();
    const listed = readOrders(await deps.store.listRecords()).orders.find(({ id }) => id === order.id)!;
    expect(readPhotos(listed.fields)).toEqual(photos);
    expect(listed.fields.sharePhotoKey).toBeFalsy();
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
