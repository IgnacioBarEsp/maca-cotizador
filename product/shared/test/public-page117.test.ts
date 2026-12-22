import { describe, expect, it } from 'vitest';
import {
  buildPublicPage117,
  candidatePageImageKeys117,
  modelMaterialIds117,
  modelSizes117,
  publicPageImageKeys117,
  resolveShowcase117,
  showcaseRowLabel117,
  type PageRecord117,
  type PublicPageInput117,
} from '../src/domain/public-page117';
import type { CostReview117 } from '../src/domain/page-prices117';
import { checkModelPage117, modelPageDecidesVisibility117 } from '../src/domain/page117';

// Fictitious workshop data only.
const now = '2026-12-18T22:00:00Z';
const checked = '2026-12-17T12:00:00Z';
const KEY = (c: string) => c.repeat(32);
const js = (value: unknown) => JSON.stringify(value);

const recipe = [{ materialId: 'mat-rosa', measure: 'unidad', qty: '12', alternatives: ['mat-alt'] }];
const model = (id: string, page: unknown, patch: Record<string, unknown> = {}): PageRecord117 => ({
  id,
  fields: {
    createdBy: 'uid-ficticio', createdAt: '2026-11-13T18:00:00Z',
    name: `Ramo ${id}`, description: 'Descripción ficticia', technique: 'Técnica ficticia', wrapping: 'Papel ficticio',
    prepMinutes: 30, photoKey: KEY('1'), recipe: js(recipe), sizeName: 'Chico',
    variants: js([{ id: 'v1', label: 'Grande', multiplier: '1.5' }]), active: true, seedDigest: 'semilla',
    ...(page === undefined ? {} : { page117: js(page) }),
    ...patch,
  },
});
const price = { sizes: { base: 85000, v1: 120000 }, authorizedAt: '2026-12-15T00:00:00Z' };
const materials = new Map<string, CostReview117>([
  ['mat-rosa', { costChecked117: checked }],
  ['mat-alt', { costChecked117: checked }],
]);
const setting = (page: unknown, posts?: unknown): Record<string, unknown> => ({
  factors: js([{ id: 'f1', label: 'Base', multiplier: '2.6', isBase: true }]),
  depositPercent: 50, leadTimeHours: 48, shifts: '[]', cancelWindowHours: 24, settleBeforeShipping: true,
  zones: js([{ id: 'z1', name: 'Zona ficticia', shippingCents: 9000 }]),
  retentionClientMonths: 24, retentionRecipientDays: 90, retentionOpenQuoteDays: 30,
  page117: js(page),
  ...(posts === undefined ? {} : { pagePosts117: js(posts) }),
});
const input = (patch: Partial<PublicPageInput117>): PublicPageInput117 => ({
  models: [], setting: null, materials, blockedKeys: new Set(), now, ...patch,
});

describe('respuesta pública de Mi página (#565, tarea 3.1)', () => {
  it('sin nada guardado: sin ramos, sin vitrina, sin precios', () => {
    expect(buildPublicPage117(input({ models: [model('a', undefined)] }))).toEqual({
      version: 1,
      capabilities: ['bouquets-explicit-v118'],
      published: { bouquets: false, reviews: false, blog: false, redes: false },
      bouquets: [], showcase: null, nosotras: {}, reviews: [], posts: [],
    });
  });

  it('borrador de medios sigue oculto y un legado sin ramos visibles no vacía la landing; el marcador explícito sí conserva el vacío', () => {
    expect(checkModelPage117(js({ visible: false, draft: true }))).toBeNull();
    expect(checkModelPage117(js({ visible: true, draft: true }))).toBe('borrador');
    expect(checkModelPage117(js({ visible: false, draft: 'sí' }))).toBe('borrador');
    expect(modelPageDecidesVisibility117(js({ visible: false, draft: true }))).toBe(false);
    expect(modelPageDecidesVisibility117(js({ visible: false }))).toBe(true);
    const draft = buildPublicPage117(input({
      models: [model('a', { visible: false, draft: true, slug: 'ramo-a', glb: 'assets/3d-web-v2/ramo-a.glb' })],
      setting: setting({ prices: 'off' }),
    }));
    expect(draft.published.bouquets).toBe(false);
    expect(draft.bouquets).toEqual([]);
    const legacy = buildPublicPage117(input({
      models: [model('a', { visible: false })],
      setting: setting({ prices: 'off' }),
    }));
    expect(legacy.published.bouquets).toBe(false);
    expect(legacy.bouquets).toEqual([]);
    // Real v1.17 legacy already writes `published.bouquets=true`: without the v1.18 lateral marker it still falls back.
    const legacyMarkedEmpty = buildPublicPage117(input({
      models: [model('a', { visible: false })],
      setting: setting({ prices: 'off', published: { bouquets: true } }),
    }));
    expect(legacyMarkedEmpty.published.bouquets).toBe(false);
    expect(legacyMarkedEmpty.bouquets).toEqual([]);
    expect(legacyMarkedEmpty.capabilities).toContain('bouquets-explicit-v118');
    // Explicit v1.18 decision lives in pageMeta118 and keeps an empty group authoritative.
    const explicitEmpty = buildPublicPage117(input({
      models: [model('a', { visible: false })],
      setting: setting({ prices: 'off', published: { bouquets: true } }),
      pageMeta: { version: 1, publishedBouquets: true, reviews: '[]' },
    }));
    expect(explicitEmpty.published.bouquets).toBe(true);
    expect(explicitEmpty.bouquets).toEqual([]);
    // Un legado con algún ramo visible sigue publicando solo los visibles, sin revivir los ocultos.
    const legacySome = buildPublicPage117(input({
      models: [model('a', { visible: true }), model('b', { visible: false })],
      setting: setting({ prices: 'off' }),
    }));
    expect(legacySome.published.bouquets).toBe(true);
    expect(legacySome.bouquets.map((bouquet) => bouquet.id)).toEqual(['a']);
  });

  it('señal canónica: distingue grupos guardados y vacíos a propósito de grupos sin configurar', () => {
    const hidden = buildPublicPage117(input({
      models: [model('a', { visible: false })],
      setting: setting(
        {
          prices: 'off',
          reviews: [{ id: 'r1', key: KEY('c'), alt: 'Reseña oculta', visible: false }],
        },
        [
          { id: 'p1', kind: 'blog', title: 'Blog oculto', date: '2026-12-18', visible: false },
          { id: 'p2', kind: 'red', title: 'Red oculta', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/', visible: false },
        ],
      ),
    }));
    expect(hidden.bouquets).toEqual([]);
    expect(hidden.reviews).toEqual([]);
    expect(hidden.posts).toEqual([]);
    expect(hidden.published).toEqual({ bouquets: false, reviews: true, blog: true, redes: true });
    const text = JSON.stringify(hidden);
    expect(text).not.toContain('"a"');
    expect(text).not.toContain('r1');
    expect(text).not.toContain('p1');
    expect(text).not.toContain(KEY('c'));

    // Guardar solo precios no vuelve autoritativa la sección de reseñas.
    const partial = buildPublicPage117(input({
      models: [model('a', { visible: true })],
      setting: setting({ prices: 'all' }),
    }));
    expect(partial.published).toEqual({ bouquets: true, reviews: false, blog: false, redes: false });
    // Guardar Blog y redes con un solo tipo (o una lista vacía) vuelve autoritativos ambos grupos.
    const oneKind = buildPublicPage117(input({
      setting: setting({ prices: 'off' }, [
        { id: 'p1', kind: 'blog', title: 'Blog visible', date: '2026-12-18', visible: true },
      ]),
    }));
    expect(oneKind.published).toEqual({ bouquets: false, reviews: false, blog: true, redes: true });
    const empty = buildPublicPage117(input({ setting: setting({ prices: 'off' }, []) }));
    expect(empty.published).toEqual({ bouquets: false, reviews: false, blog: true, redes: true });
  });

  it('marcador durable: ramos sigue guardado con el último ramo eliminado y Blog no depende de Redes', () => {
    const marker = { bouquets: true, reviews: false, blog: true, redes: false };
    const removed = buildPublicPage117(input({
      models: [],
      setting: setting({ prices: 'off', published: marker }),
      pageMeta: { version: 1, publishedBouquets: true, reviews: '[]' },
    }));
    expect(removed.bouquets).toEqual([]);
    expect(removed.published).toEqual(marker);
    // Legacy p5 fields absent from the marker still use their old reading; explicit false wins over the shared array.
    const partial = buildPublicPage117(input({
      models: [model('a', { visible: false })],
      setting: setting(
        { prices: 'off', published: { bouquets: false, redes: false } },
        [{ id: 'p1', kind: 'blog', title: 'Blog visible', date: '2026-12-18', visible: true }],
      ),
    }));
    expect(partial.published).toEqual({ bouquets: false, reviews: false, blog: true, redes: false });
    expect(partial.posts.map((post) => post.id)).toEqual(['p1']);
    // Explicit v1.18 marker respects each visibility and the authorized price rules.
    const explicitVisible = buildPublicPage117(input({
      models: [
        model('a', { visible: true, price }),
        model('b', { visible: false, price }),
      ],
      setting: setting({ prices: 'all' }),
      pageMeta: { version: 1, publishedBouquets: true, reviews: '[]' },
    }));
    expect(explicitVisible.published.bouquets).toBe(true);
    expect(explicitVisible.bouquets.map((bouquet) => bouquet.id)).toEqual(['a']);
    expect(explicitVisible.bouquets[0]?.prices?.fromCents).toBe(85000);
  });

  it('lista solo ramos visibles, activos y fuera de la Papelera, campo por campo', () => {
    const page = buildPublicPage117(input({
      models: [
        model('a', { visible: true, slug: 'ramo-a', glb: 'assets/3d-web-v2/ramo-a.glb' }),
        model('b', { visible: false }),
        model('c', { visible: true }, { active: false }),
        model('d', { visible: true }, { binnedAt117: '2026-12-17T00:00:00Z' }),
        model('e', { visible: 'sí' }),
      ],
      setting: setting({ prices: 'off' }),
    }));
    expect(page.bouquets).toEqual([{
      id: 'a', slug: 'ramo-a', name: 'Ramo a', description: 'Descripción ficticia', technique: 'Técnica ficticia',
      photoKey: KEY('1'), glb: 'assets/3d-web-v2/ramo-a.glb',
    }]);
  });

  it('nunca lleva costos, recetas, insumos, factores, notas ni datos de reglas', () => {
    const page = buildPublicPage117(input({
      models: [model('a', { visible: true, price })],
      setting: setting({ prices: 'all' }),
    }));
    const text = JSON.stringify(page);
    for (const forbidden of ['recipe', 'mat-rosa', 'mat-alt', 'multiplier', 'factors', 'wrapping', 'prepMinutes', 'seedDigest',
      'createdBy', 'uid-ficticio', 'cost', 'Zona ficticia', 'shippingCents', 'depositPercent', 'authorizedAt', 'retention']) {
      expect(text, forbidden).not.toContain(forbidden);
    }
  });

  it('precios apagados por defecto: no salen aunque haya copias', () => {
    const page = buildPublicPage117(input({ models: [model('a', { visible: true, price })], setting: null }));
    expect(page.bouquets[0]?.prices).toBeUndefined();
  });

  it('con precios mostrados, sale la copia por tamaño y «Desde» el menor', () => {
    const page = buildPublicPage117(input({ models: [model('a', { visible: true, price })], setting: setting({ prices: 'all' }) }));
    expect(page.bouquets[0]?.prices).toEqual({ fromCents: 85000, sizes: [{ label: 'Chico', cents: 85000 }, { label: 'Grande', cents: 120000 }] });
  });

  it('una copia de un tamaño que ya no existe no sale', () => {
    const stale = { sizes: { base: 85000, gone: 50000 }, authorizedAt: price.authorizedAt };
    const page = buildPublicPage117(input({ models: [model('a', { visible: true, price: stale })], setting: setting({ prices: 'all' }) }));
    expect(page.bouquets[0]?.prices).toEqual({ fromCents: 85000, sizes: [{ label: 'Chico', cents: 85000 }] });
  });

  it('juntos: un costo sin revisar de un ramo visible pausa todos los precios', () => {
    const unreviewed = new Map<string, CostReview117>([...materials, ['mat-sin', { costChecked117: null }]]);
    const models = [
      model('a', { visible: true, price }),
      model('b', { visible: true, price }, { recipe: js([{ materialId: 'mat-sin', measure: 'unidad', qty: '1', alternatives: [] }]) }),
    ];
    const all = buildPublicPage117(input({ models, materials: unreviewed, setting: setting({ prices: 'all' }) }));
    expect(all.bouquets.map((b) => b.prices)).toEqual([undefined, undefined]);
    const some = buildPublicPage117(input({ models, materials: unreviewed, setting: setting({ prices: 'some' }) }));
    expect(some.bouquets.map((b) => b.prices?.fromCents)).toEqual([85000, undefined]);
  });

  it('un costo cambiado y revisado después de autorizar conserva el precio autorizado', () => {
    const later = new Map<string, CostReview117>([['mat-rosa', { costChecked117: '2026-12-18T12:00:00Z' }], ['mat-alt', { costChecked117: checked }]]);
    const page = buildPublicPage117(input({ models: [model('a', { visible: true, price })], materials: later, setting: setting({ prices: 'all' }) }));
    expect(page.bouquets[0]?.prices?.fromCents).toBe(85000);
  });

  it('vitrina: el protagonista oculto cede al primer visible con modelo', () => {
    const glb = (slug: string) => `assets/3d-web-v2/${slug}.glb`;
    const models = [
      model('a', { visible: true }),
      model('b', { visible: true, glb: glb('b') }),
      model('c', { visible: false, glb: glb('c') }),
      model('d', { visible: true, glb: glb('d') }),
    ];
    expect(buildPublicPage117(input({ models, setting: setting({ prices: 'off', featuredModelId: 'd' }) })).showcase).toBe('d');
    expect(buildPublicPage117(input({ models, setting: setting({ prices: 'off', featuredModelId: 'c' }) })).showcase).toBe('b');
    expect(buildPublicPage117(input({ models, setting: setting({ prices: 'off', featuredModelId: 'a' }) })).showcase).toBe('b');
    expect(buildPublicPage117(input({ models: [models[0]!], setting: setting({ prices: 'off', featuredModelId: 'a' }) })).showcase).toBeNull();
    expect(resolveShowcase117([], undefined)).toBeNull();
    expect(showcaseRowLabel117('Ramo b')).toBe('Abre con Ramo b');
    expect(showcaseRowLabel117(null)).toBe('Elige un ramo visible');
  });

  it('Nosotras, reseñas visibles y entradas visibles, sin ocultas', () => {
    const page = buildPublicPage117(input({
      setting: setting(
        {
          prices: 'off',
          nosotras: { 'las-dos': KEY('a'), 'taller-2': KEY('b') },
          reviews: [
            { id: 'r1', key: KEY('c'), alt: 'Reseña ficticia uno', visible: true },
            { id: 'r2', key: KEY('d'), alt: 'Reseña ficticia oculta', visible: false },
          ],
        },
        [
          { id: 'p1', kind: 'blog', title: 'Entrada ficticia', text: 'Texto ficticio', date: '2026-12-18', photoKey: KEY('e'), visible: true },
          { id: 'p2', kind: 'red', title: 'Red ficticia', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/', visible: true },
          { id: 'p3', kind: 'blog', title: 'Oculta', date: '2026-12-16', visible: false },
        ],
      ),
    }));
    expect(page.nosotras).toEqual({ 'las-dos': KEY('a'), 'taller-2': KEY('b') });
    expect(page.reviews).toEqual([{ key: KEY('c'), alt: 'Reseña ficticia uno' }]);
    expect(page.posts).toEqual([
      { id: 'p1', kind: 'blog', title: 'Entrada ficticia', text: 'Texto ficticio', date: '2026-12-18', photoKey: KEY('e') },
      { id: 'p2', kind: 'red', title: 'Red ficticia', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/' },
    ]);
    expect(JSON.stringify(page)).not.toContain(KEY('d'));
    expect(JSON.stringify(page)).not.toContain('Oculta');
  });

  it('una llave de foto de referencia nunca sale', () => {
    const blocked = new Set([KEY('1'), KEY('a'), KEY('c'), KEY('e')]);
    const base = {
      models: [model('a', { visible: true })],
      setting: setting(
        { prices: 'off', nosotras: { 'las-dos': KEY('a') }, reviews: [{ id: 'r1', key: KEY('c'), alt: 'Reseña ficticia', visible: true }] },
        [{ id: 'p1', kind: 'blog', title: 'Entrada ficticia', date: '2026-12-18', photoKey: KEY('e'), visible: true }],
      ),
    };
    expect(candidatePageImageKeys117({ ...base, materials, now }).sort()).toEqual([KEY('1'), KEY('a'), KEY('c'), KEY('e')]);
    const page = buildPublicPage117(input({ ...base, blockedKeys: blocked }));
    expect(publicPageImageKeys117(page).size).toBe(0);
    expect(page.bouquets[0]?.photoKey).toBeUndefined();
    expect(page.reviews).toEqual([]);
    expect(page.posts[0]?.photoKey).toBeUndefined();
  });

  it('una foto de catálogo que no es llave del pipeline no sale', () => {
    const page = buildPublicPage117(input({ models: [model('a', { visible: true }, { photoKey: 'https://otro.example/x.jpg' })] }));
    expect(page.bouquets[0]?.photoKey).toBeUndefined();
  });

  it('decisión coherente: excluye copias viejas y apagado no expone ninguna', () => {
    const modelA = model('a', { visible: true, price: { ...price, generation: 'g2' } });
    const modelB = model('b', { visible: true, price: { ...price, generation: 'g2' } });
    const decision = { generation: 'g2', selected: ['a'] };
    const some = buildPublicPage117(input({
      models: [modelA, modelB],
      setting: setting({ prices: 'some', priceDecision: decision }),
    }));
    expect(some.bouquets.map((b) => b.prices?.fromCents)).toEqual([85000, undefined]);

    const stale = buildPublicPage117(input({
      models: [model('a', { visible: true, price: { ...price, generation: 'g1' } })],
      setting: setting({ prices: 'all', priceDecision: { generation: 'g2', selected: ['a'] } }),
    }));
    expect(stale.bouquets[0]?.prices).toBeUndefined();

    const off = buildPublicPage117(input({
      models: [modelA],
      setting: setting({ prices: 'off', priceDecision: decision }),
    }));
    expect(off.bouquets[0]?.prices).toBeUndefined();

    const mixed = buildPublicPage117(input({
      models: [modelA],
      setting: setting({ prices: 'all' }),
    }));
    expect(mixed.bouquets[0]?.prices).toBeUndefined();
  });

  it('revisa la presentación de cada línea, no solo el sello del material', () => {
    const line = (presentationId: string) => [
      { materialId: 'mat-rosa', measure: 'unidad', qty: '3', alternatives: [], presentationId },
    ];
    const withLine = (presentationId: string) => model('a', { visible: true, price }, { recipe: js(line(presentationId)) });
    const present = (presentation: Record<string, unknown>, patch: Record<string, unknown> = {}) => new Map<string, CostReview117>([
      ['mat-rosa', {
        costChecked117: checked,
        packagePriceCents: 30000,
        unitsPerPackage: 3,
        active: true,
        presentations: [{ id: 'p1', label: 'Paquete', unitsPerPackage: 1, packagePriceCents: 1000, active: true, ...presentation }],
      }],
      ['mat-alt', { costChecked117: checked }],
      ...(Object.entries(patch) as [string, CostReview117][]),
    ]);

    const pending = buildPublicPage117(input({
      models: [withLine('p1')], materials: present({ packagePriceCents: null }),
      setting: setting({ prices: 'some' }),
    }));
    expect(pending.bouquets[0]?.prices).toBeUndefined();

    const retired = buildPublicPage117(input({
      models: [withLine('p1')],
      materials: present({ active: false, binnedAt117: '2026-12-17T00:00:00Z', previousActive117: true }),
      setting: setting({ prices: 'some' }),
    }));
    expect(retired.bouquets[0]?.prices).toBeUndefined();

    const zero = buildPublicPage117(input({
      models: [withLine('p1')], materials: present({ packagePriceCents: 0 }),
      setting: setting({ prices: 'some' }),
    }));
    expect(zero.bouquets[0]?.prices?.fromCents).toBe(85000);

    const aliased = buildPublicPage117(input({
      models: [withLine('p1')],
      materials: present({ packagePriceCents: 0 }, { 'mat-rosa': { mergedInto117: 'mat-alt' } }),
      setting: setting({ prices: 'some' }),
    }));
    expect(aliased.bouquets[0]?.prices).toBeUndefined();
  });
});

describe('tamaños e insumos de un ramo', () => {
  it('ordena la receta propia y luego sus tamaños', () => {
    expect(modelSizes117(model('a', undefined).fields)).toEqual([{ id: 'base', label: 'Chico' }, { id: 'v1', label: 'Grande' }]);
    expect(modelSizes117({ variants: 'no es json' })).toEqual([{ id: 'base', label: 'Ramo' }]);
  });
  it('junta insumos de receta, alternativas y recetas de tamaño', () => {
    const fields = {
      recipe: js(recipe),
      variants: js([{ id: 'v1', label: 'Grande', multiplier: '1', recipe117: [{ materialId: 'mat-v', alternatives: [] }] }]),
    };
    expect(modelMaterialIds117(fields).sort()).toEqual(['mat-alt', 'mat-rosa', 'mat-v']);
  });
});
