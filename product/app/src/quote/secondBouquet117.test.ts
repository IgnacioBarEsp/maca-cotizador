import { describe, expect, it } from 'vitest';
import { addSecond117, secondChoices117 } from './secondBouquet117';
import { type Binding117, type Catalog117, open117 } from './openEditor117';
import { read117 } from './readEditor117';
import { undo117, update117 } from './updateEditor117';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';

type Bouquet = Catalog117['data']['bouquets'][number];
type Size = Bouquet['sizes'][number];
type Line = Size['recipe'][number];
type Supply = Catalog117['data']['supplies'] extends Map<string, infer S> ? S : never;

const INITIAL: Scope117 = { workshop: 'w', session: 's', proposal: 'p', option: 'a', revision: 0 };

const line = (materialId: string, qty = '2'): Line => ({ materialId, measure: 'unidad', qty, alternatives: [] });
const size = (id: string | null, recipe: Line[], label = 'Normal', multiplier = '1'): Size => ({
  id,
  label,
  multiplier,
  source: 'explicit',
  recipe,
});
const bouquet = (id: string, name: string, sizes: Size[], active = true): Bouquet => ({ id, name, active, sizes });
const normal = (): Size => size(null, [line('r')]);

const mainBouquets = (): Catalog117['data']['bouquets'] => [
  bouquet('roto', 'Roto', [normal(), size('h', [line('missing')], 'Grande')]),
  bouquet('apagado', 'Apagado', [normal()], false),
  bouquet('ramo-a', 'Ramo A', [normal(), size('g', [line('r')], 'Grande')]),
  bouquet('ramo-b', 'Ramo B', [normal()]),
];

const makeCtx = (
  bouquets: Catalog117['data']['bouquets'],
  photos?: ReadonlyMap<string, string>,
  packagePriceCents = 200,
): Catalog117 => {
  const supply: Supply = {
    id: 'r',
    name: 'Rosa',
    active: true,
    recipeUnit: 'pieza',
    unitsPerPackage: 1,
    kind: 'flor',
    synonyms: [],
    applyFactor: true,
    packagePriceCents,
  };
  return {
    key: 'k',
    data: {
      workshop: 'w',
      sessionKey: 's',
      dateLabel: 'Hoy',
      save: 'local',
      feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
      season: false,
      sales: [],
      supplies: new Map([['r', supply]]),
      bouquets,
      factors: [
        { id: 'p', label: 'Base', multiplier: '2.6', isBase: true },
        { id: 'l', label: 'Min', multiplier: '1.75', isBase: false },
      ],
      ...(photos ? { photos } : {}),
    },
  };
};

const ctx = makeCtx(mainBouquets(), new Map([['ramo-a', 'x']]));
const opened = open117(ctx, INITIAL, {
  workshop: 'w',
  session: 's',
  catalogKey: 'k',
  pick: { kind: 'start' },
  amountCents: 900,
  priceCents: null,
});
if (!opened) throw new Error('open');

const readOpts = (state: Binding117, c: Catalog117) =>
  read117(state, c, state.pair.scope, {
    job: '',
    clientName: null,
    channel: 'WhatsApp',
    channels: ['WhatsApp'],
  })?.options ?? [];

describe('secondBouquet117', () => {
  it('rejects a stale equal-price choice after in-place catalog changes', () => {
    const c = makeCtx(mainBouquets());
    const s = open117(c, INITIAL, {
      workshop: 'w',
      session: 's',
      catalogKey: 'k',
      pick: { kind: 'start' },
      amountCents: 900,
      priceCents: null,
    });
    if (!s) throw new Error('open');
    const oldChoice = secondChoices117(s, c, s.pair.scope)?.find((x) => x.modelId === 'ramo-b');
    expect(oldChoice).toBeDefined();
    const oldPrice = oldChoice?.priceCents;
    expect(oldPrice).toEqual(expect.any(Number));
    const b = c.data.bouquets.find((x) => x.id === 'ramo-b');
    const recipeLine = b?.sizes[0]?.recipe[0];
    if (!recipeLine) throw new Error('recipe');
    recipeLine.qty = '1';
    const supply = c.data.supplies.get('r');
    if (!supply) throw new Error('supply');
    supply.packagePriceCents = 400;
    const freshChoice = secondChoices117(s, c, s.pair.scope)?.find((x) => x.modelId === 'ramo-b');
    expect(freshChoice).toBeDefined();
    expect(freshChoice?.priceCents).toBe(oldPrice);
    expect(addSecond117(s, c, oldChoice!, "b")).toBeNull();
  });

  it('rejects a previous choice when the catalog is replaced with equal data and key', () => {
    const c = makeCtx(mainBouquets());
    const s = open117(c, INITIAL, {
      workshop: 'w',
      session: 's',
      catalogKey: 'k',
      pick: { kind: 'start' },
      amountCents: 900,
      priceCents: null,
    });
    if (!s) throw new Error('open');
    const oldChoice = secondChoices117(s, c, s.pair.scope)?.find((x) => x.modelId === 'ramo-b');
    expect(oldChoice).toBeDefined();
    const replacement = makeCtx(mainBouquets());
    expect(replacement.key).toBe(c.key);
    expect(replacement.data).toEqual(c.data);
    expect(addSecond117(s, replacement, oldChoice!, "b")).toBeNull();
  });

  it('rejects second choices when a catalog factor diverges from state', () => {
    const c = makeCtx(mainBouquets());
    const s = open117(c, INITIAL, {
      workshop: 'w',
      session: 's',
      catalogKey: 'k',
      pick: { kind: 'start' },
      amountCents: 900,
      priceCents: null,
    });
    if (!s) throw new Error('open');
    const factor = c.data.factors[1];
    if (!factor) throw new Error('factor');
    factor.multiplier = '1.8';
    expect(secondChoices117(s, c, s.pair.scope)).toBeNull();
  });
  it('returns eligible choices in catalog order with the normal first-size price and safe photo', () => {
    const list = secondChoices117(opened, ctx, opened.pair.scope);
    expect(list).not.toBeNull();
    expect(list?.map((c) => c.modelId)).toEqual(['ramo-a', 'ramo-b', null]);
    expect(list?.[0]?.scope).toBe(opened.pair.scope);
    expect(list?.[0]).toMatchObject({
      catalogKey: 'k',
      sizeId: null,
      priceCents: 1040,
      photo: undefined,
    });
    expect(list?.[1]?.priceCents).toBe(1040);
    const modelOffer = list?.[0];
    const blankOffer = list?.[2];
    expect(modelOffer).toBeDefined();
    expect(blankOffer).toBeDefined();
    if (modelOffer === undefined || blankOffer === undefined) throw new Error('offers');
    expect(Object.isFrozen(modelOffer)).toBe(true);
    expect(Object.isFrozen(blankOffer)).toBe(true);
    expect(list?.[2]).toEqual({
      scope: opened.pair.scope,
      catalogKey: 'k',
      modelId: null,
      sizeId: null,
      name: 'Otra desde cero',
      priceCents: null,
      photo: undefined,
    });
  });

  it('omits an overflowed model from second choices while keeping the single-size good one', () => {
    const edge = bouquet('edge', 'Edge overflow', [
      size(null, [line('r', '1')], 'Normal'),
      size('huge', [line('r', '2')], 'Grande'),
    ]);
    const good = bouquet('good', 'Good solo', [size(null, [line('r', '1')], 'Normal')]);
    const firstTwo = bouquet('first-two', 'First two', [size(null, [line('r', '2')], 'Normal')]);
    const edgeCtx = makeCtx([edge, good, firstTwo], undefined, 5000000);
    edgeCtx.data.factors[1]!.multiplier = '999999999';
    const fresh = open117(edgeCtx, INITIAL, {
      workshop: 'w',
      session: 's',
      catalogKey: 'k',
      pick: { kind: 'start' },
      amountCents: 900,
      priceCents: null,
    });
    expect(fresh).toBeTruthy();
    if (!fresh) throw new Error('open edge');
    const seen = secondChoices117(fresh, edgeCtx, fresh.pair.scope)?.map(o => o.modelId);
    expect(seen).toEqual(['good', null]);
  });

  it('accepts a safe local photo and blocks a stale choice after photo authorization is revoked', () => {
    const photo = 'data:image/png;base64,AAAA';
    const photos = new Map([['photo-good', photo]]);
    const photoCtx = makeCtx([bouquet('photo-good', 'Photo Good', [size(null, [line('r', '1')])])], photos);
    const fresh = open117(photoCtx, INITIAL, {
      workshop: 'w',
      session: 's',
      catalogKey: 'k',
      pick: { kind: 'start' },
      amountCents: 900,
      priceCents: null,
    });
    if (!fresh) throw new Error('open photo');
    const stale = secondChoices117(fresh, photoCtx, fresh.pair.scope)?.[0];
    expect(stale).toBeTruthy();
    expect(stale?.photo).toBe(photo);
    photos.delete('photo-good');
    expect(addSecond117(fresh, photoCtx, stale!, 'b')).toBeNull();
  });

  it('keeps the fixed 1600 final price on the first option after adding a second', () => {
    const base = open117(ctx, INITIAL, {
      workshop: 'w',
      session: 's',
      catalogKey: 'k',
      pick: { kind: 'bouquet', id: 'ramo-b', sizeId: null },
      amountCents: null,
      priceCents: null,
    });
    expect(base).toBeTruthy();
    if (!base) throw new Error('open base');
    const fixed = update117(base, ctx, base.pair.scope, {
      kind: 'price',
      option: 'a',
      id: 'a',
      value: '16',
      sessionKey: 's',
      workshop: 'w',
      proposal: 'p',
    });
    expect(fixed).toBeTruthy();
    if (!fixed) throw new Error('fixed');
    const before = readOpts(fixed, ctx)[0];
    expect(before?.final).toBe(1600);
    const choice = secondChoices117(fixed, ctx, fixed.pair.scope)?.[0];
    expect(choice).toBeTruthy();
    const added = addSecond117(fixed, ctx, choice!, 'b');
    expect(added).toBeTruthy();
    if (!added) throw new Error('added');
    const after = readOpts(added, ctx)[0];
    expect(after?.final).toBe(1600);
    expect(after).toEqual(before);
  });

  it('adds one second option, preserves the budget, and blocks a third', () => {
    const list = secondChoices117(opened, ctx, opened.pair.scope);
    const choice = list?.[0];
    expect(choice).toBeDefined();
    if (!choice) throw new Error('choice');
    const next = addSecond117(opened, ctx, choice, 'b');
    expect(next).not.toBeNull();
    if (!next) throw new Error('next');
    expect(next.pair.scope.option).toBe('b');
    expect(readOpts(next, ctx)).toHaveLength(2);
    expect(readOpts(next, ctx).map((o) => o.id)).toEqual(['a', 'b']);
    expect(readOpts(next, ctx)[1]?.final).toBe(900);
    expect(readOpts(opened, ctx)).toHaveLength(1);
    expect(secondChoices117(next, ctx, next.pair.scope)).toBeNull();
    expect(addSecond117(next, ctx, choice, 'c')).toBeNull();
  });

  it('appends and accepts the blank option even when catalog has no models', () => {
    const empty = makeCtx([]);
    const list = secondChoices117(opened, empty, opened.pair.scope);
    expect(list).toEqual([
      {
        scope: opened.pair.scope,
        catalogKey: 'k',
        modelId: null,
        sizeId: null,
        name: 'Otra desde cero',
        priceCents: null,
        photo: undefined,
      },
    ]);
    const blank = list?.[0];
    expect(blank).toBeDefined();
    if (!blank) throw new Error('blank');
    const next = addSecond117(opened, empty, blank, 'b');
    expect(next).not.toBeNull();
    expect(readOpts(next!, empty)).toHaveLength(2);
  });

  it('rejects cloned scope, workshop, session, catalog key, altered amount and stale price', () => {
    const choice = secondChoices117(opened, ctx, opened.pair.scope)?.[0];
    expect(choice).toBeDefined();
    if (!choice) throw new Error('choice');
    const clone: Scope117 = { ...opened.pair.scope };
    expect(secondChoices117(opened, ctx, clone)).toBeNull();
    expect(addSecond117(opened, ctx, { ...choice, scope: clone }, 'b')).toBeNull();
    const wrongWorkshop: Scope117 = { ...opened.pair.scope, workshop: 'w2' };
    const wrongSession: Scope117 = { ...opened.pair.scope, session: 's2' };
    expect(secondChoices117(opened, ctx, wrongWorkshop)).toBeNull();
    expect(secondChoices117(opened, ctx, wrongSession)).toBeNull();
    expect(addSecond117(opened, ctx, { ...choice, scope: wrongWorkshop }, 'b')).toBeNull();
    expect(addSecond117(opened, ctx, { ...choice, scope: wrongSession }, 'b')).toBeNull();
    const wrongKey: Catalog117 = { ...ctx, key: 'otro' };
    expect(secondChoices117(opened, wrongKey, opened.pair.scope)).toBeNull();
    expect(addSecond117(opened, wrongKey, choice, 'b')).toBeNull();
    expect(addSecond117(opened, ctx, { ...choice, priceCents: 1041 }, 'b')).toBeNull();
    const raised = makeCtx(mainBouquets(), undefined, 210);
    expect(addSecond117(opened, raised, choice, 'b')).toBeNull();
  });

  it('excludes all models sharing an ambiguous id while keeping eligible choices and blank', () => {
    const dupModel = makeCtx([
      bouquet('roto', 'Roto', [normal(), size('h', [line('missing')], 'Grande')]),
      bouquet('apagado', 'Apagado', [normal()], false),
      bouquet('d', 'D1', [normal()]),
      bouquet('d', 'D2', [normal()]),
      bouquet('ramo-a', 'Ramo A', [normal(), size('g', [line('r')], 'Grande')]),
      bouquet('ramo-b', 'Ramo B', [normal()]),
    ]);
    expect(secondChoices117(opened, dupModel, opened.pair.scope)?.map((c) => [c.modelId, c.sizeId, c.name])).toEqual([
      ['ramo-a', null, 'Ramo A'],
      ['ramo-b', null, 'Ramo B'],
      [null, null, 'Otra desde cero'],
    ]);
  });

  it('excludes models with duplicate size ids while keeping eligible choices and blank', () => {
    const dupSize = bouquet('s', 'S', [
      normal(),
      size('g', [line('r')], 'G1'),
      size('g', [line('r')], 'G2'),
    ]);
    const mixed = makeCtx([
      bouquet('roto', 'Roto', [normal(), size('h', [line('missing')], 'Grande')]),
      bouquet('apagado', 'Apagado', [normal()], false),
      dupSize,
      bouquet('ramo-a', 'Ramo A', [normal(), size('g', [line('r')], 'Grande')]),
      bouquet('ramo-b', 'Ramo B', [normal()]),
    ]);
    expect(secondChoices117(opened, mixed, opened.pair.scope)?.map((c) => [c.modelId, c.sizeId, c.name])).toEqual([
      ['ramo-a', null, 'Ramo A'],
      ['ramo-b', null, 'Ramo B'],
      [null, null, 'Otra desde cero'],
    ]);
  });

  it('rejects replay from a formerly unique model that becomes ambiguous', () => {
    const unique = secondChoices117(opened, ctx, opened.pair.scope)?.find((c) => c.modelId === 'ramo-b');
    expect(unique).toBeDefined();
    if (!unique) throw new Error('unique');
    const dupModel = makeCtx([
      bouquet('ramo-b', 'Ramo B 1', [normal()]),
      bouquet('ramo-b', 'Ramo B 2', [normal()]),
      bouquet('ramo-a', 'Ramo A', [normal()]),
    ]);
    expect(secondChoices117(opened, dupModel, opened.pair.scope)?.map((c) => [c.modelId, c.name])).toEqual([
      ['ramo-a', 'Ramo A'],
      [null, 'Otra desde cero'],
    ]);
    expect(addSecond117(opened, dupModel, unique, 'b')).toBeNull();
    const dupSize = makeCtx([
      bouquet('ramo-b', 'Ramo B', [normal(), size('g', [line('r')], 'G1'), size('g', [line('r')], 'G2')]),
      bouquet('ramo-a', 'Ramo A', [normal()]),
    ]);
    expect(secondChoices117(opened, dupSize, opened.pair.scope)?.map((c) => [c.modelId, c.name])).toEqual([
      ['ramo-a', 'Ramo A'],
      [null, 'Otra desde cero'],
    ]);
    expect(addSecond117(opened, dupSize, unique, 'b')).toBeNull();
  });

  it('removes the second option and undo restores it', () => {
    const choice = secondChoices117(opened, ctx, opened.pair.scope)?.[0];
    expect(choice).toBeDefined();
    if (!choice) throw new Error('choice');
    const next = addSecond117(opened, ctx, choice, 'b');
    expect(next).not.toBeNull();
    if (!next) throw new Error('next');
    const removed = update117(next, ctx, next.pair.scope, {
      sessionKey: 's',
      workshop: 'w',
      proposal: 'p',
      option: 'b',
      kind: 'removeOpt',
      id: 'b',
    });
    expect(removed).not.toBeNull();
    if (!removed) throw new Error('removed');
    expect(readOpts(removed, ctx)).toHaveLength(1);
    const undone = undo117(removed, ctx, removed.pair.scope);
    expect(undone).not.toBeNull();
    expect(readOpts(undone!, ctx)).toHaveLength(2);
    expect(readOpts(undone!, ctx)[1]?.final).toBe(900);
  });

  it('keeps a partial price on active b through remove and undo', () => {
    const choice = secondChoices117(opened, ctx, opened.pair.scope)?.[0];
    expect(choice).toBeDefined();
    if (!choice) throw new Error('choice');
    const next = addSecond117(opened, ctx, choice, 'b');
    expect(next).not.toBeNull();
    if (!next) throw new Error('next');
    expect(next.pair.scope.option).toBe('b');
    const priceEvent = {
      sessionKey: 's',
      workshop: 'w',
      proposal: 'p',
      option: 'b',
      kind: 'price' as const,
      id: 'b',
      value: '12.',
    };
    const priced = update117(next, ctx, next.pair.scope, priceEvent);
    expect(priced).not.toBeNull();
    if (!priced) throw new Error('priced');
    const pricedB = readOpts(priced, ctx).find((o) => o.id === 'b');
    expect(pricedB).toBeDefined();
    if (!pricedB) throw new Error('pricedB');
    expect(pricedB.price).toBe('12.');
    expect(pricedB.final).toBeNull();
    const removed = update117(priced, ctx, priced.pair.scope, {
      sessionKey: 's',
      workshop: 'w',
      proposal: 'p',
      option: 'b',
      kind: 'removeOpt',
      id: 'b',
    });
    expect(removed).not.toBeNull();
    if (!removed) throw new Error('removed');
    const undone = undo117(removed, ctx, removed.pair.scope);
    expect(undone).not.toBeNull();
    if (!undone) throw new Error('undone');
    const restoredB = readOpts(undone, ctx).find((o) => o.id === 'b');
    expect(restoredB).toBeDefined();
    if (!restoredB) throw new Error('restoredB');
    expect(restoredB).toEqual(pricedB);
    expect(restoredB.price).toBe('12.');
  });

  it('roundtrips both active option ids and order when removing the first', () => {
    const choice = secondChoices117(opened, ctx, opened.pair.scope)?.[0];
    expect(choice).toBeDefined();
    if (!choice) throw new Error('choice');
    const next = addSecond117(opened, ctx, choice, 'b');
    expect(next).not.toBeNull();
    if (!next) throw new Error('next');
    expect(readOpts(next, ctx).map((o) => o.id)).toEqual(['a', 'b']);
    const active = update117(next, ctx, next.pair.scope, {
      sessionKey: 's',
      workshop: 'w',
      proposal: 'p',
      option: 'b',
      kind: 'option',
      id: 'a',
    });
    expect(active).not.toBeNull();
    if (!active) throw new Error('active');
    const removed = update117(active, ctx, active.pair.scope, {
      sessionKey: 's',
      workshop: 'w',
      proposal: 'p',
      option: 'a',
      kind: 'removeOpt',
      id: 'a',
    });
    expect(removed).not.toBeNull();
    if (!removed) throw new Error('removed');
    expect(readOpts(removed, ctx).map((o) => o.id)).toEqual(['b']);
    const undone = undo117(removed, ctx, removed.pair.scope);
    expect(undone).not.toBeNull();
    if (!undone) throw new Error('undone');
    expect(readOpts(undone, ctx).map((o) => o.id)).toEqual(['a', 'b']);
    expect(undone.pair.scope.option).toBe('a');
  });
});
