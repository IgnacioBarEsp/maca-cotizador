import { expect, it } from 'vitest';
import { catalog117 } from '../src/domain/bouquet-filter117';
import { pricedSize117, type Bouquet117, type Size117, type Supply117 } from '../src/domain/bouquet-size117';
type RLine = Size117['recipe'][number];
type Factor117 = Parameters<typeof pricedSize117>[3][number];
const factor: Factor117 = { id: 'base', label: 'Base', multiplier: '2', isBase: true }; const factors = [factor];
const line = (materialId: string, qty = '1'): RLine => ({ materialId, measure: 'unidad', qty, alternatives: [] });
const size = (id: string | null, recipe: RLine[], label = 'Base'): Size117 => ({ id, label, recipe, multiplier: '1' });
const bouquet = (id: string, sizes: Size117[], extra: Partial<Pick<Bouquet117, 'name' | 'group' | 'favorite' | 'active'>> = {}): Bouquet117 => ({ id, name: id, active: true, ...extra, sizes });
const supply = (id: string, name: string, kind: string, packagePriceCents: number, extra: Partial<Pick<Supply117, 'family' | 'pending' | 'active'>> = {}): Supply117 => ({
  id, name, kind, synonyms: [], recipeUnit: 'unidad', packagePriceCents, unitsPerPackage: 1, applyFactor: true, active: true, ...extra,
});
const mapOf = (...items: Supply117[]): Map<string, Supply117> => new Map(items.map((s) => [s.id, s] as const));
const rose1 = supply('rose1', 'Rosa roja', 'flor', 150, { family: 'Rósa' });
const rose2 = supply('rose2', 'Rosa blanca', 'flor', 100, { family: 'Rosa' });
const lily = supply('lily', 'Lirio', 'flor', 80);
const paper = supply('paper', 'Papel Seda', 'insumo', 30);
const supplies = mapOf(rose1, rose2, lily, paper);
const A = bouquet('A', [size(null, [line('lily')]), size('a', [line('rose1', '2')], 'Rosa x2'), size('b', [line('rose2')], 'Rosa x1')]);
const B = bouquet('B', [size(null, [line('rose1'), line('lily')])], { favorite: true });

it('prices independently and finds first rosa size with overall minimum', () => {
  const snapshot = JSON.stringify(A);
  const suppliesSnapshot = JSON.stringify([...supplies]);
  expect([null, 'a', 'b'].map((id) => { const p = pricedSize117(A, id, supplies, factors, false); return p && [p.priceCents, p.costCents]; })).toEqual([[160, 80], [600, 300], [200, 100]]);
  const res = catalog117([A], supplies, factors, false, { kind: 'flower', key: 'f:rosa' }, '');
  expect(res.cards).toHaveLength(1);
  expect(res.cards[0]).toMatchObject({ id: 'A', sizeId: 'a', minimumCents: 200, review: false });
  expect(res.families.map((f) => f.key)).toEqual(['f:lirio', 'f:rosa']);
  expect(JSON.stringify(A)).toBe(snapshot);
  expect(JSON.stringify([...supplies])).toBe(suppliesSnapshot);
});

it('counts families once per bouquet, flags only same-size mixes and preserves order', () => {
  const res = catalog117([B, A], supplies, factors, false, { kind: 'all' }, '');
  expect(res.cards.map((c) => c.id)).toEqual(['B', 'A']);
  expect(res.families.map((f) => f.key)).toEqual(['*mix', 'f:lirio', 'f:rosa']);
  expect(res.families.find((f) => f.key === '*mix')).toMatchObject({ name: 'Mixtos', count: 1 });
  expect(res.families.find((f) => f.key === 'f:rosa')).toMatchObject({ count: 2, name: 'Rosa' });
  expect(catalog117([A], supplies, factors, false, { kind: 'all' }, '').families.some((f) => f.key === '*mix')).toBe(false);
  expect(catalog117([A, B], supplies, factors, false, { kind: 'favorites' }, '').cards.map((c) => c.id)).toEqual(['B']);
  const C = bouquet('C', [size(null, [line('rose1'), line('rose2')])]);
  expect(catalog117([C], supplies, factors, false, { kind: 'all' }, '').families.map((f) => f.key)).toEqual(['f:rosa']);
});

it('ignores inactive, pending, foliage, missing, zero and exponent quantities in families', () => {
  const inv = supply('inv', 'Flor muerta', 'flor', 50, { family: 'Inactiva', active: false }), pend = supply('pend', 'Flor pendiente', 'flor', 50, { family: 'Pendiente', pending: true });
  const leaf = supply('leaf', 'Helecho', 'follaje', 20), zero = supply('zero', 'Flor cero', 'flor', 50, { family: 'Cero' }), exp = supply('exp', 'Flor exp', 'flor', 50, { family: 'Exponente' });
  const s = mapOf(rose1, rose2, lily, inv, pend, leaf, zero, exp);
  const I = bouquet('I', [size(null, [line('lily'), line('inv'), line('pend'), line('leaf'), line('missing'), line('zero', '0'), line('exp', '1e2')])]);
  const dead = bouquet('D', [size(null, [line('rose2')])], { active: false });
  expect(catalog117([I, dead], s, factors, false, { kind: 'all' }, '').families.map((f) => f.key)).toEqual(['f:lirio']);
  expect(catalog117([I], s, factors, false, { kind: 'all' }, 'pendiente').cards.map((c) => c.id)).toEqual(['I']);
});

it('normalizes accents and case for name, group, family and nonflower search', () => {
  const hort = supply('hort', 'Flor azul', 'flor', 70, { family: 'Hortensia' }), S = bouquet('S', [size(null, [line('rose1'), line('paper'), line('hort')])], { name: 'Ramo Corazón', group: 'Boda Élite' });
  for (const q of ['CORAZON', 'boda elite', 'ROSA', 'papel', 'HORTENSIA']) {
    expect(catalog117([S], mapOf(rose1, rose2, lily, paper, hort), factors, false, { kind: 'all' }, q).cards.map((c) => c.id)).toEqual(['S']);
  }
});

it('sorts Mixtos first, then count descending, then Spanish name', () => {
  const g = supply('g', 'Margarita', 'flor', 90, { family: 'Girasol' }), s = mapOf(rose1, rose2, lily, g);
  const many = [
    bouquet('M', [size(null, [line('rose1'), line('lily')])]), bouquet('R1', [size(null, [line('rose1')])]),
    bouquet('R2', [size(null, [line('rose2')])]), bouquet('G1', [size(null, [line('g')])]),
    bouquet('G2', [size(null, [line('g')])]), bouquet('L2', [size(null, [line('lily')])]),
  ];
  expect(catalog117(many, s, factors, false, { kind: 'all' }, '').families.map((f) => f.key)).toEqual(['*mix', 'f:rosa', 'f:girasol', 'f:lirio']);
});

it('resets a stale flower filter to all when its family disappears', () => {
  const stale = { kind: 'flower' as const, key: 'f:rosa' };
  expect(catalog117([A], supplies, factors, false, stale, '').filter).toEqual(stale);
  const res = catalog117([bouquet('L', [size(null, [line('lily')])])], supplies, factors, false, stale, '');
  expect(res.filter).toEqual({ kind: 'all' });
  expect(res.cards.map((c) => c.id)).toEqual(['L']);
});

it('blocks bouquet price on any missing material and repairs review state', () => {
  const X = bouquet('X', [size('ok', [line('rose1')], 'Ok'), size('bad', [line('ribbon')], 'Bad')]);
  const broken = catalog117([X], supplies, factors, false, { kind: 'flower', key: 'f:rosa' }, '');
  expect(broken.cards.find((c) => c.id === 'X')).toMatchObject({ review: true, minimumCents: null });
  expect(broken.hasReview).toBe(true);
  expect(broken.filter).toEqual({ kind: 'flower', key: 'f:rosa' });
  expect(pricedSize117(X, 'ok', supplies, factors, false)?.priceCents).toBe(300);
  expect(pricedSize117(X, 'bad', supplies, factors, false)).toBeNull();
  const rev = catalog117([X], supplies, factors, false, { kind: 'review' }, '');
  expect(rev.hasReview).toBe(true);
  expect(rev.cards.map((c) => c.id)).toEqual(['X']);
  const ribbon = supply('ribbon', 'Cinta', 'insumo', 10), repairedSupplies = mapOf(rose1, rose2, lily, paper, ribbon);
  const repaired = catalog117([X], repairedSupplies, factors, false, { kind: 'review' }, '');
  expect(repaired.hasReview).toBe(false);
  expect(repaired.filter).toEqual({ kind: 'all' });
  const fixedCard = repaired.cards.find((c) => c.id === 'X');
  expect(fixedCard).toMatchObject({ review: false });
  expect(fixedCard?.minimumCents).not.toBeNull();
  expect(pricedSize117(X, 'bad', repairedSupplies, factors, false)).not.toBeNull();
});
type CatParam117 = Parameters<typeof catalog117>[4];
const flower117 = (family: string): CatParam117 => ({ kind: 'flower', key: family === '*mix' ? '*mix' : `f:${family.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()}` });
const famA = supply('famA', 'Flor A', 'flor', 120, { family: 'Rosa  Inglesa' });
const famB = supply('famB', 'Flor B', 'flor', 130, { family: 'RÓSA inglesa' });
const famC = supply('famC', 'Flor C', 'flor', 90, { family: 'Tulipán' });
const famMap = mapOf(famA, famB, famC);
const famMono = bouquet('Mono', [size(null, [line('famA'), line('famB')])]);
const famMix = bouquet('Mix', [size(null, [line('famA')]), size('mix2', [line('famA'), line('famC')], 'Mixto')]);
it('applies search and flower filter together and clears stale family', () => {
  const famTulipCopy = bouquet('Rosa Tulip', [size(null, [line('famC')])], { name: 'Mono especial' });
  const both = catalog117([famMono, famTulipCopy, famMix], famMap, factors, false, flower117('Rosa Inglesa'), 'mono');
  expect(both.cards.map((c) => c.id)).toEqual(['Mono']);
  expect(both.filter).toEqual(flower117('Rosa Inglesa'));
  const stale = catalog117([famMono], famMap, factors, false, flower117('Tulipán'), '');
  expect(stale.cards.map((c) => c.id)).toEqual(['Mono']);
  expect(stale.filter).toEqual({ kind: 'all' });
});

it('selects *mix across sizes and normalizes flower families', () => {
  const mixed = catalog117([famMono, famMix], famMap, factors, false, flower117('*mix'), '');
  expect(mixed.cards.map((c) => c.id)).toEqual(['Mix']);
  expect(mixed.cards[0]?.sizeId).toBe('mix2');
  const found = catalog117([famMono], famMap, factors, false, { kind: 'all' }, 'rosa inglesa');
  expect(found.cards.map((c) => c.id)).toEqual(['Mono']);
  expect(found.families).toHaveLength(1);
});

it('validates recipe quantities', () => {
  const qty = (q: string) => bouquet('Q', [size('s', [line('famA', q)])]);
  expect(pricedSize117(qty('01.50'), 's', famMap, factors, false)).not.toBeNull();
  expect(pricedSize117(qty('1000000000'), 's', famMap, factors, false)).toBeNull();
});

it('emits one exact-price card per real size, including base null, without mutating sources', () => {
  const bouquetSnapshot = JSON.stringify(A);
  const suppliesSnapshot = JSON.stringify([...supplies]);
  const res = catalog117([A], supplies, factors, false, { kind: 'all' }, '', { view: 'separate' });
  expect(res.cards).toEqual([
    { id: 'A', sizeId: null, label: 'Base', minimumCents: 160, review: false },
    { id: 'A', sizeId: 'a', label: 'Rosa x2', minimumCents: 600, review: false },
    { id: 'A', sizeId: 'b', label: 'Rosa x1', minimumCents: 200, review: false },
  ]);
  expect(res.hasReview).toBe(false);
  expect(res.families.find((f) => f.key === 'f:rosa')).toMatchObject({ count: 2 });
  expect(res.families.find((f) => f.key === 'f:lirio')).toMatchObject({ count: 1 });
  const grouped = catalog117([A], supplies, factors, false, { kind: 'all' }, '');
  expect(grouped.cards).toEqual([{ id: 'A', sizeId: null, minimumCents: 160, review: false }]);
  expect(JSON.stringify(A)).toBe(bouquetSnapshot);
  expect(JSON.stringify([...supplies])).toBe(suppliesSnapshot);
});

it('filters and searches real sizes without cross-size flower contamination', () => {
  const rosa = catalog117([A], supplies, factors, false, flower117('Rosa'), '', { bySize: true });
  expect(rosa.cards).toEqual([
    { id: 'A', sizeId: 'a', label: 'Rosa x2', minimumCents: 600, review: false },
    { id: 'A', sizeId: 'b', label: 'Rosa x1', minimumCents: 200, review: false },
  ]);
  const onlyLily = catalog117([A], supplies, factors, false, { kind: 'all' }, 'lirio', { perSize: true });
  expect(onlyLily.cards).toEqual([
    { id: 'A', sizeId: null, label: 'Base', minimumCents: 160, review: false },
  ]);
  const both = catalog117([A], supplies, factors, false, flower117('Rosa'), 'rosa x1', { view: 'separate' });
  expect(both.cards).toEqual([
    { id: 'A', sizeId: 'b', label: 'Rosa x1', minimumCents: 200, review: false },
  ]);
  const split = bouquet('C', [size(null, [line('lily')]), size('r', [line('rose1')])]);
  const splitRosa = catalog117([split], supplies, factors, false, flower117('Rosa'), '', { bySize: true });
  expect(splitRosa.cards.map((c) => [c.id, c.sizeId])).toEqual([['C', 'r']]);
  expect(splitRosa.families.map((f) => [f.key, f.count])).toEqual([['f:lirio', 1], ['f:rosa', 1]]);
});

it('prices and flags review per size in separate mode and keeps grouped review', () => {
  const X = bouquet('X', [size('ok', [line('rose1')], 'Ok'), size('bad', [line('ribbon')], 'Bad')]);
  const all = catalog117([X], supplies, factors, false, { kind: 'all' }, '', { bySize: true });
  expect(all.cards).toEqual([
    { id: 'X', sizeId: 'ok', label: 'Ok', minimumCents: 300, review: false },
    { id: 'X', sizeId: 'bad', label: 'Bad', minimumCents: null, review: true },
  ]);
  expect(all.hasReview).toBe(true);
  const review = catalog117([X], supplies, factors, false, { kind: 'review' }, '', { bySize: true });
  expect(review.cards).toEqual([
    { id: 'X', sizeId: 'bad', label: 'Bad', minimumCents: null, review: true },
  ]);
  const ribbon = supply('ribbon', 'Cinta', 'insumo', 10);
  const repairedSupplies = mapOf(rose1, rose2, lily, paper, ribbon);
  const repaired = catalog117([X], repairedSupplies, factors, false, { kind: 'review' }, '', { bySize: true });
  expect(repaired.filter).toEqual({ kind: 'all' });
  expect(repaired.hasReview).toBe(false);
  expect(repaired.cards).toEqual([
    { id: 'X', sizeId: 'ok', label: 'Ok', minimumCents: 300, review: false },
    { id: 'X', sizeId: 'bad', label: 'Bad', minimumCents: 20, review: false },
  ]);
  const grouped = catalog117([X], supplies, factors, false, { kind: 'all' }, '');
  expect(grouped.cards).toEqual([{ id: 'X', sizeId: 'ok', minimumCents: null, review: true }]);
});

it('keeps colliding bouquet names, size ids and labels distinct by real ids', () => {
  const D1 = bouquet('dup-a', [size(null, [line('lily')]), size('s', [line('rose1')], 'Grande')], { name: 'Ramo Rosa' });
  const D2 = bouquet('dup-b', [size(null, [line('rose2')]), size('s', [line('lily')], 'Grande')], { name: 'Ramo Rosa' });
  const found = catalog117([D1, D2], supplies, factors, false, { kind: 'all' }, 'grande', { bySize: true });
  expect(found.cards.map((c) => [c.id, c.sizeId, c.label])).toEqual([
    ['dup-a', 's', 'Grande'],
    ['dup-b', 's', 'Grande'],
  ]);
  const filtered = catalog117([D1, D2], supplies, factors, false, flower117('Rosa'), '', { bySize: true });
  expect(filtered.cards.map((c) => [c.id, c.sizeId])).toEqual([
    ['dup-a', 's'],
    ['dup-b', null],
  ]);
});

it('keeps the grouped default without search but opens the explicit size id on search', () => {
  const R = bouquet(
    'R',
    [size(null, [line('lily')], 'Base'), size('g', [line('rose1', '2')], 'Grande')],
    { name: 'Ramo Inicial' },
  );
  const byDefault = catalog117([R], supplies, factors, false, { kind: 'all' }, '');
  expect(byDefault.cards).toEqual([
    { id: 'R', sizeId: null, minimumCents: 160, review: false },
  ]);
  const byName = catalog117([R], supplies, factors, false, { kind: 'all' }, 'ramo inicial');
  expect(byName.cards).toEqual([
    { id: 'R', sizeId: null, minimumCents: 160, review: false },
  ]);
  const bySize = catalog117([R], supplies, factors, false, { kind: 'all' }, 'Ramo Inicial Grande');
  expect(bySize.cards).toEqual([
    { id: 'R', sizeId: 'g', minimumCents: 600, review: false },
  ]);
  const onlySize = catalog117([R], supplies, factors, false, { kind: 'all' }, 'grande');
  expect(onlySize.cards).toEqual([
    { id: 'R', sizeId: 'g', minimumCents: 600, review: false },
  ]);
});

it('matches ingredient and traditional variant search on the real grouped size', () => {
  const T = bouquet(
    'T',
    [
      size(null, [line('lily')], 'Normal'),
      { ...size('trad', [line('paper')], 'Tradicional'), source: 'legacy' as const },
    ],
    { name: 'Ramo Clásico' },
  );
  const bySupply = catalog117([T], supplies, factors, false, { kind: 'all' }, 'papel');
  expect(bySupply.cards).toEqual([
    { id: 'T', sizeId: 'trad', minimumCents: 60, review: false },
  ]);
  expect(bySupply.families.map((f) => f.key)).toEqual(['f:lirio']);
  const byVariant = catalog117([T], supplies, factors, false, { kind: 'all' }, 'tradicional');
  expect(byVariant.cards).toEqual([
    { id: 'T', sizeId: 'trad', minimumCents: 60, review: false },
  ]);
});

it('keeps grouped search minimum coherent with family filter and family search', () => {
  const familyHit = catalog117([famMix], famMap, factors, false, { kind: 'all' }, 'tulipan');
  expect(familyHit.cards).toEqual([
    { id: 'Mix', sizeId: 'mix2', minimumCents: 420, review: false },
  ]);
  const F = bouquet(
    'F',
    [size(null, [line('lily')], 'Normal'), size('r', [line('rose1')], 'Rosa')],
    { name: 'Ramo Filtro' },
  );
  const filtered = catalog117([F], supplies, factors, false, flower117('Rosa'), 'ramo filtro');
  expect(filtered.filter).toEqual(flower117('Rosa'));
  expect(filtered.cards).toEqual([
    { id: 'F', sizeId: 'r', minimumCents: 300, review: false },
  ]);
  const G = bouquet(
    'G',
    [size(null, [line('rose1')], 'Normal'), size('g', [line('lily')], 'Grande')],
    { name: 'Ramo Filtro' },
  );
  const excluded = catalog117([G], supplies, factors, false, flower117('Rosa'), 'grande');
  expect(excluded.filter).toEqual(flower117('Rosa'));
  expect(excluded.cards).toEqual([]);
});

it('scopes grouped search review and price to matching sizes and keeps no-query legacy', () => {
  const mixed = bouquet(
    'MX',
    [
      size(null, [line('lily')], 'Normal'),
      size('chico', [line('ribbon')], 'Chico'),
      size('grande', [line('rose1', '2')], 'Grande'),
    ],
    { name: 'Ramo Mixto' },
  );
  const grande = catalog117([mixed], supplies, factors, false, { kind: 'all' }, 'grande');
  expect(grande.cards).toEqual([
    { id: 'MX', sizeId: 'grande', minimumCents: 600, review: false },
  ]);
  const normal = catalog117([mixed], supplies, factors, false, { kind: 'all' }, 'normal');
  expect(normal.cards).toEqual([
    { id: 'MX', sizeId: null, minimumCents: 160, review: false },
  ]);
  const pending = catalog117([mixed], supplies, factors, false, { kind: 'all' }, 'chico');
  expect(pending.cards).toEqual([
    { id: 'MX', sizeId: 'chico', minimumCents: null, review: true },
  ]);
  const legacy = catalog117([mixed], supplies, factors, false, { kind: 'all' }, '');
  expect(legacy.cards).toEqual([
    { id: 'MX', sizeId: null, minimumCents: null, review: true },
  ]);
  const reviewSearch = catalog117([mixed], supplies, factors, false, { kind: 'review' }, 'grande');
  expect(reviewSearch.cards).toEqual([]);
  const reviewLegacy = catalog117([mixed], supplies, factors, false, { kind: 'review' }, '');
  expect(reviewLegacy.cards).toEqual([
    { id: 'MX', sizeId: null, minimumCents: null, review: true },
  ]);
});
