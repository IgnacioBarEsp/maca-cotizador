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
