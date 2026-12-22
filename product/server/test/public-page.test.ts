// Mi página (#565, task 3.1): GET /api/v1/public/page and its image route. Read-only, no device, whitelist only.
// Records go straight into D1 because page117 is not in the dictionary yet (hot-patch.md, parche 1). Fictitious data.
import { env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import worker from '../src/index';
import type { Env } from '../src/env';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { PROTOCOL_VERSION, type Operation } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import { push } from '../src/sync';
import { deviceOf, newClient, serverRecord } from './helpers';
import {
  PROXY_CLIENT_IP_HEADER,
  PROXY_SECRET_HEADER,
  PUBLIC_IMAGE_LIMIT_PER_MINUTE,
  PUBLIC_PAGE_KV_TTL,
  PUBLIC_PAGE_LIMIT_PER_MINUTE,
  clientAddress,
  publishedWorkshop,
  referencePhotoKeys,
} from '../src/public-page';

const KEY = (c: string) => c.repeat(32);
const js = (value: unknown) => JSON.stringify(value);
let workshopCount = 0;
/** A new workshop name per test: KV keeps an answer per workshop and records revision. */
const nextWorkshop = () => `taller-ficticio-${Date.now().toString(36)}-${workshopCount++}`;

const PRIVATE = {
  clientName: 'Clienta Ficticia Privada',
  clientPhone: '+525500000000',
  address: 'Calle Ficticia 123',
  recipient: 'Destinataria Ficticia',
  materialName: 'Rosa ficticia de costo',
  referenceKey: KEY('9'),
};

let seq = 0;
async function insert(entity: string, id: string, fields: Record<string, unknown>, deleted = false): Promise<void> {
  seq += 1;
  await env.DB.prepare(
    'INSERT INTO records (entity, id, revision, seq, created_seq, deleted_at, fields) VALUES (?, ?, 1, ?, ?, ?, ?)',
  ).bind(entity, id, seq, seq, deleted ? '2026-12-18T00:00:00Z' : null, js(fields)).run();
}

const recipe = [{ materialId: 'mat-1', measure: 'unidad', qty: '12', alternatives: [] }];
const modelFields = (name: string, page: unknown, patch: Record<string, unknown> = {}) => ({
  createdBy: 'uid-ficticio', createdAt: '2026-11-13T18:00:00Z', name, description: 'Descripción ficticia',
  technique: 'Técnica ficticia', wrapping: 'Envoltura privada', prepMinutes: 40, photoKey: KEY('1'),
  recipe: js(recipe), sizeName: 'Chico', variants: js([{ id: 'v1', label: 'Grande', multiplier: '1.5' }]), active: true,
  ...(page === undefined ? {} : { page117: js(page) }),
  ...patch,
});
const settingFields = (page: unknown, posts: unknown = []) => ({
  createdBy: 'uid-ficticio', createdAt: '2026-11-13T18:00:00Z',
  factors: js([{ id: 'f1', label: 'Base', multiplier: '2.6', isBase: true }]), depositPercent: 50, leadTimeHours: 48,
  shifts: js([{ id: 't1', label: 'Turno ficticio', start: '10:00', end: '14:00', weekdays: [1, 2, 3, 4, 5] }]), cancelWindowHours: 24,
  settleBeforeShipping: true, retentionClientMonths: 24, retentionRecipientDays: 90, retentionOpenQuoteDays: 30,
  page117: js(page), pagePosts117: js(posts),
});
const price = { sizes: { base: 85000, v1: 120000 }, authorizedAt: '2026-12-15T00:00:00Z' };

/** A full fictitious workshop: one visible bouquet, one hidden, private records and a reference photo. */
async function seedWorkshop(prices: 'off' | 'all' | 'some' = 'off'): Promise<void> {
  await insert('material', 'mat-1', {
    createdBy: 'uid-ficticio', createdAt: '2026-11-13T18:00:00Z', name: PRIVATE.materialName, kind: 'flor',
    recipeUnit: 'tallo', packagePriceCents: 4321, unitsPerPackage: 1, applyFactor: true, active: true,
    costChecked117: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  });
  await insert('model', 'modelo-visible', modelFields('Ramo visible', { visible: true, slug: 'ramo-visible', glb: 'assets/3d-web-v2/ramo-visible.glb', price }));
  await insert('model', 'modelo-oculto', modelFields('Ramo oculto', { visible: false, price }));
  await insert('model', 'modelo-borrado', modelFields('Ramo borrado', { visible: true }), true);
  await insert('model', 'modelo-papelera', modelFields('Ramo en Papelera', { visible: true, slug: 'ramo-papelera' }, { binnedAt117: '2026-12-17T00:00:00Z' }));
  await insert('setting', 'global', settingFields(
    {
      prices,
      featuredModelId: 'modelo-oculto',
      nosotras: { 'las-dos': KEY('a'), 'taller-1': PRIVATE.referenceKey },
      reviews: [
        { id: 'r1', key: KEY('b'), alt: 'Reseña ficticia visible', visible: true },
        { id: 'r2', key: KEY('c'), alt: 'Reseña ficticia oculta', visible: false },
      ],
    },
    [{ id: 'p1', kind: 'red', title: 'Publicación ficticia', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/', visible: true }],
  ));
  await insert('client', 'cliente-1', { name: PRIVATE.clientName, phone: PRIVATE.clientPhone, channel: 'whatsapp' });
  await insert('quote', 'cotizacion-1', { title: 'Cotización privada', costCents: 4321, imageKeys: js([PRIVATE.referenceKey]) });
  await insert('order', 'pedido-1', { address: PRIVATE.address, recipientName: PRIVATE.recipient, imageKeys: js([KEY('d')]) });
}

const allow = { limit: async () => ({ success: true }) } as unknown as RateLimit;

/** A Rate Limiting stand-in that lets `max` requests per key pass, and records the keys it saw. */
function countingLimiter(max: number): { limiter: RateLimit; counts: Map<string, number> } {
  const counts = new Map<string, number>();
  const limiter = {
    limit: async ({ key }: { key: string }) => {
      const used = (counts.get(key) ?? 0) + 1;
      counts.set(key, used);
      return { success: used <= max };
    },
  } as unknown as RateLimit;
  return { limiter, counts };
}

function call(path: string, patch: Partial<Env> = {}, init: RequestInit = {}): Promise<Response> {
  const request = new Request(`https://api.ficticia.example${path}`, { headers: { 'cf-connecting-ip': '203.0.113.7' }, ...init });
  return worker.fetch(request, { ...env, ...patch } as Env);
}

beforeEach(async () => {
  await env.DB.prepare('DELETE FROM records').run();
});

describe('ruta apagada sin PUBLIC_PAGE_WORKSHOP', () => {
  it('ambas rutas responden 404', async () => {
    for (const path of ['/api/v1/public/page', `/api/v1/public/page/img/${KEY('a')}`]) {
      const response = await call(path);
      expect(response.status, path).toBe(404);
      expect(await response.json()).toEqual({ error: 'not_found' });
    }
  });

  it('un valor inválido o de otro taller aislado la deja apagada', () => {
    expect(publishedWorkshop({ ...env, PUBLIC_PAGE_WORKSHOP: '' } as Env)).toBeNull();
    expect(publishedWorkshop({ ...env, PUBLIC_PAGE_WORKSHOP: 'Taller Mal' } as Env)).toBeNull();
    expect(publishedWorkshop({ ...env, PUBLIC_PAGE_WORKSHOP: 'lab-a', isolatedWorkshop: { id: 'lab-b' } } as Env)).toBeNull();
    expect(publishedWorkshop({ ...env, PUBLIC_PAGE_WORKSHOP: 'lab-a', isolatedWorkshop: { id: 'lab-a' } } as Env)).toBe('lab-a');
    expect(publishedWorkshop({ ...env, PUBLIC_PAGE_WORKSHOP: 'lab-a' } as Env)).toBe('lab-a');
  });
});

describe('GET /api/v1/public/page', () => {
  it('contrato: sin dispositivo, caché pública de 5 minutos y lista blanca', async () => {
    await seedWorkshop();
    const response = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('public, max-age=300');
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(await response.json()).toEqual({
      version: 1,
      capabilities: ['bouquets-explicit-v118'],
      published: { bouquets: true, reviews: true, blog: true, redes: true },
      bouquets: [{
        id: 'modelo-visible', slug: 'ramo-visible', name: 'Ramo visible', description: 'Descripción ficticia',
        technique: 'Técnica ficticia', photoKey: KEY('1'), glb: 'assets/3d-web-v2/ramo-visible.glb',
      }],
      showcase: 'modelo-visible',
      nosotras: { 'las-dos': KEY('a') },
      reviews: [{ key: KEY('b'), alt: 'Reseña ficticia visible' }],
      posts: [{ id: 'p1', kind: 'red', title: 'Publicación ficticia', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/' }],
    });
  });

  it('proyecta metadatos laterales solo si la resena sigue visible y con su misma clave', async () => {
    await seedWorkshop();
    await insert('pageMeta118', 'global', {
      version: 1,
      featuredReviewId: 'r2',
      reviews: js([
        { id: 'r1', key: KEY('b'), source: 'whatsapp', quote: 'Cita ficticia visible', tag: 'Pedido ficticio', background: '#F5E6D8' },
        { id: 'r2', key: KEY('c'), source: 'instagram', quote: 'Cita oculta que no sale', tag: 'Oculto' },
        { id: 'r9', key: KEY('e'), source: 'facebook', quote: 'Reseña inexistente' },
      ]),
    });
    await insert('calendarMeta118', 'global', { version: 1, removedAnnual: js(['navidad']) });
    const response = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() });
    const body = (await response.json()) as {
      reviews: Record<string, unknown>[];
      featuredReviewId?: string;
    };
    expect(body.reviews).toEqual([{
      key: KEY('b'), alt: 'Reseña ficticia visible', id: 'r1', source: 'whatsapp',
      quote: 'Cita ficticia visible', tag: 'Pedido ficticio', background: '#F5E6D8',
    }]);
    // La destacada oculta cae a la primera visible; la oculta y su metadata nunca salen.
    expect(body.featuredReviewId).toBe('r1');
    const text = JSON.stringify(body);
    for (const secret of ['Cita oculta', 'r2', 'r9', 'navidad', 'calendarMeta118', 'pageMeta118']) {
      expect(text, secret).not.toContain(secret);
    }

    // A malformed or future lateral is ignored as a whole, keeping the old response shape.
    await env.DB.prepare("DELETE FROM records WHERE entity IN ('pageMeta118', 'calendarMeta118')").run();
    await insert('pageMeta118', 'global', { version: 2, reviews: '[]' });
    const fallback = (await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() })).json()) as {
      reviews: Record<string, unknown>[];
      featuredReviewId?: string;
    };
    expect(fallback.reviews).toEqual([{ key: KEY('b'), alt: 'Reseña ficticia visible' }]);
    expect(fallback.featuredReviewId).toBeUndefined();
  });

  it('la lectura de ajuste y lateral es una sola consulta y un estado intermedio no filtra el lateral', async () => {
    await seedWorkshop();
    await env.KV.put(`img:${KEY('b')}`, new Uint8Array([1, 2, 3]), { metadata: { type: 'image/png' } });
    // Intermediate state: sidecar for r1 exists, while canonical still has r1 hidden and r2 visible.
    await env.DB.prepare(
      "UPDATE records SET fields = json_set(fields, '$.page117', ?) WHERE entity = 'setting' AND id = 'global'",
    ).bind(js({
      prices: 'off',
      reviews: [
        { id: 'r1', key: KEY('b'), alt: 'Reseña r1 oculta', visible: false },
        { id: 'r2', key: KEY('c'), alt: 'Reseña r2 visible', visible: true },
      ],
    })).run();
    await env.DB.prepare(
      "UPDATE records SET seq = (SELECT COALESCE(MAX(seq), 0) + 1 FROM records) WHERE entity = 'setting' AND id = 'global'",
    ).run();
    await insert('pageMeta118', 'global', {
      version: 1,
      featuredReviewId: 'r1',
      reviews: js([
        { id: 'r1', key: KEY('b'), source: 'whatsapp', quote: 'Cita de r1 oculta', tag: 'Motivo oculto', background: '#F5E6D8' },
        { id: 'r2', key: KEY('b'), source: 'instagram', quote: 'Clave equivocada', tag: 'Clave equivocada' },
      ]),
    });
    const queries: string[] = [];
    const DB = new Proxy(env.DB, {
      get(target, property) {
        if (property === 'prepare') return (query: string) => { queries.push(query); return target.prepare(query); };
        const value = Reflect.get(target, property, target) as unknown;
        return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
    });
    const workshop = nextWorkshop();
    const patch = { PUBLIC_PAGE_WORKSHOP: workshop, DB };
    const response = await call('/api/v1/public/page', patch);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { reviews: Record<string, unknown>[]; featuredReviewId?: string };
    expect(body.reviews).toEqual([{ key: KEY('c'), alt: 'Reseña r2 visible', id: 'r2' }]);
    expect(body.featuredReviewId).toBe('r2');
    const text = JSON.stringify(body);
    for (const hidden of ['Cita de r1 oculta', 'Motivo oculto', 'Clave equivocada', '#F5E6D8']) {
      expect(text).not.toContain(hidden);
    }
    // No separate pageMeta118-only read: canonical and lateral share one consistent statement.
    expect(queries.some((query) => /FROM records WHERE entity = 'pageMeta118'/.test(query))).toBe(false);
    expect(queries.filter((query) => query.includes("entity = 'setting'"))).toHaveLength(1);
    const join = queries.find((query) => query.includes("entity = 'setting'"));
    expect(join).toContain("LEFT JOIN records m");
    expect(join).toContain("m.entity = 'pageMeta118'");
    // Hidden photo is not served; visible photo is.
    expect((await call(`/api/v1/public/page/img/${KEY('b')}`, patch)).status).toBe(404);
    await env.KV.put(`img:${KEY('c')}`, new Uint8Array([4, 5, 6]), { metadata: { type: 'image/png' } });
    expect((await call(`/api/v1/public/page/img/${KEY('c')}`, patch)).status).toBe(200);
    await env.KV.delete(`img:${KEY('b')}`);
    await env.KV.delete(`img:${KEY('c')}`);
  });

  it('un legado realista con published.bouquets=true y cero visibles cae al paquete; solo el lateral v1.18 conserva el vacio', async () => {
    await seedWorkshop();
    // v1.17 already writes published.bouquets=true; with zero visible and no lateral marker it is not an explicit v1.18 decision.
    await env.DB.prepare(
      "UPDATE records SET fields = json_set(fields, '$.page117', ?), seq = (SELECT COALESCE(MAX(seq), 0) + 1 FROM records) WHERE entity = 'setting' AND id = 'global'",
    ).bind(js({ prices: 'off', published: { bouquets: true } })).run();
    await env.DB.prepare(
      "UPDATE records SET fields = json_set(fields, '$.page117', ?) WHERE entity = 'model' AND id = 'modelo-visible'",
    ).bind(js({ visible: false })).run();
    const legacyResponse = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() });
    const legacy = (await legacyResponse.json()) as {
      capabilities: string[];
      published: Record<string, boolean>;
      bouquets: unknown[];
    };
    expect(legacy.capabilities).toContain('bouquets-explicit-v118');
    expect(legacy.published.bouquets).toBe(false);
    expect(legacy.bouquets).toEqual([]);

    // Explicit v1.18 decision in the lateral sidecar keeps zero authoritative while the old fields remain for old readers.
    await insert('pageMeta118', 'global', {
      version: 1, reviews: '[]', publishedBouquets: true,
    });
    const explicitResponse = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() });
    const explicit = (await explicitResponse.json()) as {
      version: number;
      capabilities: string[];
      published: Record<string, boolean>;
      bouquets: unknown[];
    };
    expect(explicit.version).toBe(1);
    expect(explicit.capabilities).toContain('bouquets-explicit-v118');
    expect(explicit.published.bouquets).toBe(true);
    expect(explicit.bouquets).toEqual([]);
  });

  it('el Worker nuevo escribe pageMeta118 en D1 con el compañero v1.18 y el público distingue vacío intencional de legado v1.17', async () => {
    await seedWorkshop();
    const client = await newClient();
    const model = (await serverRecord('model', 'modelo-visible'))!;
    let setting = (await serverRecord('setting', SETTING_ID))!;
    const settingFieldsRow = JSON.parse(setting.fields) as Record<string, unknown>;
    const currentSettingPage = JSON.parse(String(settingFieldsRow.page117)) as Record<string, unknown>;
    // Quita la llave de referencia privada del fixture de lectura: el Worker rechaza escrituras que la incluyan.
    const sanitizedPage = {
      ...currentSettingPage,
      nosotras: { 'las-dos': KEY('a') },
      published: { bouquets: true },
    };
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'setting' AND id = ?")
      .bind(js({ ...settingFieldsRow, page117: js(sanitizedPage) }), SETTING_ID).run();
    setting = (await serverRecord('setting', SETTING_ID))!;
    const companionPage = js(sanitizedPage);
    const operation: Operation = {
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'model',
      entityId: 'modelo-visible',
      kind: 'update',
      fields: { page117: js({ visible: false }) },
      baseRevision: model.revision,
      prevOpId: null,
      pageVisibility117: {
        settingId: SETTING_ID,
        settingBaseRevision: setting.revision,
        visible: false,
        fields: { page117: companionPage },
        pageMeta: {
          create: true,
          baseRevision: 0,
          fields: { version: 1, reviews: '[]', publishedBouquets: true },
        },
      },
    };
    const outcome = await push(
      { ...env, PAGE_EDITOR117_ENABLED: 'true' } as Env,
      deviceOf(client),
      [operation],
      new QueryBudget(),
    );
    expect(outcome.results[0]?.status, JSON.stringify(outcome.results[0])).toBe('applied');
    expect(outcome.results[0]).toMatchObject({
      status: 'applied',
      record: { entity: 'model', id: 'modelo-visible' },
    });
    expect(outcome.results[0]?.related).toHaveLength(2);
    expect(await serverRecord('pageMeta118', 'global')).toMatchObject({ last_op_id: operation.opId });
    // La marca canónica y el lateral v1.18 quedan en la misma transacción D1: vacío autoritativo con capacidad.
    const explicitResponse = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() });
    const explicit = (await explicitResponse.json()) as {
      capabilities: string[]; published: Record<string, boolean>; bouquets: unknown[];
    };
    expect(explicit.capabilities).toContain('bouquets-explicit-v118');
    expect(explicit.published.bouquets).toBe(true);
    expect(explicit.bouquets).toEqual([]);
    // Si sólo queda el estado legado v1.17 (sin lateral), el mismo D1 con published=true y cero visibles cae al paquete.
    await env.DB.prepare("DELETE FROM records WHERE entity = 'pageMeta118'").run();
    const legacyResponse = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() });
    const legacy = (await legacyResponse.json()) as {
      capabilities: string[]; published: Record<string, boolean>; bouquets: unknown[];
    };
    expect(legacy.capabilities).toContain('bouquets-explicit-v118');
    expect(legacy.published.bouquets).toBe(false);
    expect(legacy.bouquets).toEqual([]);
  });

  it('no sale ningún dato privado ni foto de referencia', async () => {
    await seedWorkshop('all');
    const text = await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() })).text();
    for (const secret of [...Object.values(PRIVATE), 'Ramo oculto', 'Ramo borrado', 'Ramo en Papelera', 'ramo-papelera', 'Cotización privada', '4321', 'mat-1',
      'recipe', 'factors', 'Envoltura privada', 'prepMinutes', 'Turno ficticio', 'uid-ficticio', KEY('c'), KEY('d'), 'authorizedAt']) {
      expect(text, secret).not.toContain(secret);
    }
  });

  it('con precios mostrados lleva los autorizados; apagados, ninguno', async () => {
    await seedWorkshop('all');
    const on = (await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() })).json()) as { bouquets: { prices?: unknown }[] };
    expect(on.bouquets[0]?.prices).toEqual({ fromCents: 85000, sizes: [{ label: 'Chico', cents: 85000 }, { label: 'Grande', cents: 120000 }] });
    await env.DB.prepare('DELETE FROM records').run();
    await seedWorkshop('off');
    const off = (await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() })).json()) as { bouquets: { prices?: unknown }[] };
    expect(off.bouquets[0]?.prices).toBeUndefined();
  });

  it('solo publica la decisión vigente y revisa la presentación de la línea', async () => {
    const presentations = (patch: Record<string, unknown>) => js([{
      id: 'p1', label: 'Paquete', unitsPerPackage: 1, packagePriceCents: 1000, active: true, ...patch,
    }]);
    const updated = (patch: Record<string, unknown>) => env.DB.prepare(
      "UPDATE records SET fields = json_set(fields, '$.presentations', ?) WHERE entity = 'material' AND id = 'mat-p'",
    ).bind(presentations(patch)).run();
    await insert('material', 'mat-p', {
      createdBy: 'uid-ficticio', createdAt: '2026-11-13T18:00:00Z', name: 'Flor ficticia', kind: 'flor', recipeUnit: 'tallo',
      packagePriceCents: 1000, unitsPerPackage: 1, applyFactor: true, active: true,
      costChecked117: new Date(Date.now() - 60 * 60 * 1000).toISOString(), presentations: presentations({ packagePriceCents: null }),
    });
    await insert('model', 'modelo-pres', modelFields('Ramo con presentación', {
      visible: true, price: { ...price, generation: 'g1' },
    }, {
      recipe: js([{ materialId: 'mat-p', measure: 'unidad', qty: '1', alternatives: [], presentationId: 'p1' }]),
    }));
    await insert('model', 'modelo-excluido', modelFields('Ramo excluido', {
      visible: true, price: { ...price, generation: 'g1' },
    }));
    await insert('setting', 'global', settingFields({
      prices: 'some', priceDecision: { generation: 'g1', selected: ['modelo-pres'] },
    }));
    type Body = { bouquets: { id: string; prices?: { fromCents: number } }[] };
    const pending = (await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() })).json()) as Body;
    expect(pending.bouquets.map((b) => [b.id, b.prices])).toEqual([
      ['modelo-pres', undefined], ['modelo-excluido', undefined],
    ]);
    await updated({ packagePriceCents: 0 });
    const zero = (await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() })).json()) as Body;
    expect(zero.bouquets.map((b) => [b.id, b.prices?.fromCents])).toEqual([
      ['modelo-pres', 85000], ['modelo-excluido', undefined],
    ]);
    await updated({ active: false, binnedAt117: '2026-12-17T00:00:00Z', previousActive117: true });
    const retired = (await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() })).json()) as Body;
    expect(retired.bouquets[0]?.prices).toBeUndefined();
  });

  it('costea una presentación con color serializado y colorId igual en la receta; el distinto no publica', async () => {
    await insert('material', 'mat-color', {
      createdBy: 'uid-ficticio', createdAt: '2026-11-13T18:00:00Z', name: 'Flor ficticia roja', kind: 'flor', recipeUnit: 'tallo',
      packagePriceCents: 1000, unitsPerPackage: 1, applyFactor: true, active: true,
      costChecked117: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      colors: js([{ id: 'rojo', label: 'Rojo ficticio', hex: '#FF0000', active: true }]),
      presentations: js([{
        id: 'p-color', label: 'Caja roja ficticia', unitsPerPackage: 1, packagePriceCents: 1000, active: true, colorId: 'rojo',
      }]),
    });
    const coloredRecipe = (colorId: string) => js([{
      materialId: 'mat-color', measure: 'unidad', qty: '1', alternatives: [], presentationId: 'p-color', colorId,
    }]);
    await insert('model', 'modelo-color', modelFields('Ramo rojo', {
      visible: true, price: { ...price, generation: 'g-color' },
    }, { recipe: coloredRecipe('rojo') }));
    await insert('model', 'modelo-color-distinto', modelFields('Ramo azul', {
      visible: true, price: { ...price, generation: 'g-color' },
    }, { recipe: coloredRecipe('azul') }));
    await insert('setting', 'global', settingFields({
      prices: 'some', priceDecision: { generation: 'g-color', selected: ['modelo-color', 'modelo-color-distinto'] },
    }));
    const body = (await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() })).json()) as {
      bouquets: { id: string; prices?: { fromCents: number } }[];
    };
    expect(body.bouquets.map((b) => [b.id, b.prices?.fromCents])).toEqual([
      ['modelo-color', 85000], ['modelo-color-distinto', undefined],
    ]);
  });

  it('sin nada guardado responde vacío y la landing conserva su paquete', async () => {
    const body = await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() })).json();
    expect(body).toEqual({
      version: 1,
      capabilities: ['bouquets-explicit-v118'],
      published: { bouquets: false, reviews: false, blog: false, redes: false },
      bouquets: [], showcase: null, nosotras: {}, reviews: [], posts: [],
    });
  });

  it('guarda la respuesta en KV por revisión: un cambio sin guardar no se ve, uno guardado sí', async () => {
    await seedWorkshop();
    const workshop = nextWorkshop();
    const first = await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: workshop })).text();
    // Same revision (seq unchanged): the kept answer comes back.
    await env.DB.prepare("UPDATE records SET fields = json_set(fields, '$.name', 'Nombre sin revisión') WHERE id = 'modelo-visible'").run();
    const second = await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: workshop })).text();
    expect(second).toBe(first);
    // A saved change moves MAX(seq): the next read builds again.
    await insert('model', 'modelo-nuevo', modelFields('Ramo nuevo', { visible: true }));
    const third = await (await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: workshop })).json() as { bouquets: { name: string }[] };
    expect(third.bouquets.map((b) => b.name)).toEqual(['Nombre sin revisión', 'Ramo nuevo']);
  });

  it('el último visible oculto deja el grupo guardado vacío y autoritativo, sin filtrar sus ids', async () => {
    await insert('model', 'modelo-oculto', modelFields('Ramo oculto', { visible: false }));
    await insert('pageMeta118', 'global', { version: 1, reviews: '[]', publishedBouquets: true });
    await insert('setting', 'global', settingFields(
      {
        prices: 'off',
        published: { bouquets: true },
        reviews: [{ id: 'r-oculta', key: KEY('c'), alt: 'Reseña oculta', visible: false }],
      },
      [
        { id: 'p-blog-oculta', kind: 'blog', title: 'Blog oculto', date: '2026-12-18', visible: false },
        { id: 'p-red-oculta', kind: 'red', title: 'Red oculta', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/', visible: false },
      ],
    ));
    const response = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() });
    const body = await response.json() as {
      published: Record<string, boolean>; bouquets: unknown[]; reviews: unknown[]; posts: unknown[];
    };
    expect(body.published).toEqual({ bouquets: true, reviews: true, blog: true, redes: true });
    expect(body.bouquets).toEqual([]);
    expect(body.reviews).toEqual([]);
    expect(body.posts).toEqual([]);
    const text = JSON.stringify(body);
    for (const hidden of ['modelo-oculto', 'Ramo oculto', 'r-oculta', 'Reseña oculta', 'p-blog-oculta', 'p-red-oculta', KEY('c')]) {
      expect(text, hidden).not.toContain(hidden);
    }
  });

  it('la caché se ata a época y secuencia: una restauración con la misma secuencia se lee de nuevo', async () => {
    await seedWorkshop();
    const workshop = nextWorkshop();
    const patch = { PUBLIC_PAGE_WORKSHOP: workshop };
    await env.KV.put(`img:${KEY('1')}`, new Uint8Array([1]), { metadata: { type: 'image/png' } });
    await env.KV.put(`img:${KEY('2')}`, new Uint8Array([2]), { metadata: { type: 'image/png' } });
    const before = await env.DB.prepare('SELECT MAX(seq) AS seq FROM records').first<{ seq: number }>();
    const first = await (await call('/api/v1/public/page', patch)).json() as { bouquets: { name: string; photoKey?: string }[] };
    expect(first.bouquets[0]).toMatchObject({ name: 'Ramo visible', photoKey: KEY('1') });
    expect((await call(`/api/v1/public/page/img/${KEY('1')}`, patch)).status).toBe(200);
    // Restauración en el mismo D1: otra historia en la misma secuencia y una época nueva.
    await env.DB.prepare(
      "UPDATE records SET fields = json_set(fields, '$.name', 'Ramo restaurado', '$.photoKey', ?) WHERE entity = 'model' AND id = 'modelo-visible'",
    ).bind(KEY('2')).run();
    await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind('f'.repeat(32)).run();
    expect((await env.DB.prepare('SELECT MAX(seq) AS seq FROM records').first<{ seq: number }>())?.seq).toBe(before?.seq);
    const second = await (await call('/api/v1/public/page', patch)).json() as { bouquets: { name: string; photoKey?: string }[] };
    expect(second.bouquets[0]).toMatchObject({ name: 'Ramo restaurado', photoKey: KEY('2') });
    expect((await call(`/api/v1/public/page/img/${KEY('1')}`, patch)).status).toBe(404);
    expect((await call(`/api/v1/public/page/img/${KEY('2')}`, patch)).status).toBe(200);
  });

  it('una restauración a mitad de lectura no mezcla historia ni guarda la mezcla en caché', async () => {
    await seedWorkshop();
    const workshop = nextWorkshop();
    let raced = false;
    const DB = new Proxy(env.DB, {
      get(target, property) {
        if (property === 'prepare') {
          return (query: string) => {
            const statement = target.prepare(query);
            if (!raced && query.includes("entity = 'model'")) {
              return new Proxy(statement, {
                get(st: object, prop) {
                  if (prop === 'all') {
                    return async (...args: unknown[]) => {
                      const raw = statement as unknown as { all: (...a: unknown[]) => Promise<unknown> };
                      const result = await raw.all(...args);
                      raced = true;
                      await target.prepare(
                        "UPDATE records SET fields = json_set(fields, '$.name', 'Ramo restaurado en carrera') WHERE entity = 'model' AND id = 'modelo-visible'",
                      ).run();
                      await target.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind('e'.repeat(32)).run();
                      return result;
                    };
                  }
                  const value = Reflect.get(st, prop, st) as unknown;
                  return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(statement) : value;
                },
              });
            }
            return statement;
          };
        }
        const value = Reflect.get(target, property, target) as unknown;
        return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
      },
    });
    const patch = { PUBLIC_PAGE_WORKSHOP: workshop, DB };
    const body = await (await call('/api/v1/public/page', patch)).json() as { bouquets: { name: string }[] };
    expect(raced).toBe(true);
    expect(body.bouquets[0]?.name).toBe('Ramo restaurado en carrera');
    const stored = await env.KV.list({ prefix: 'public-page:v1:' });
    expect(stored.keys.some((key) => key.name.includes(`:${'e'.repeat(32)}:`))).toBe(true);
  });

  it('la segunda lectura no vuelve a recorrer cotizaciones ni pedidos (M2)', async () => {
    await seedWorkshop();
    await env.KV.put(`img:${KEY('a')}`, new Uint8Array([1, 2, 3]), { metadata: { type: 'image/png' } });
    const seen: string[] = [];
    const DB = new Proxy(env.DB, {
      get(target, property) {
        if (property === 'prepare') return (query: string) => { seen.push(query); return target.prepare(query); };
        const value = Reflect.get(target, property, target) as unknown;
        return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
    });
    const patch = { PUBLIC_PAGE_WORKSHOP: nextWorkshop(), DB };
    const walks = () => seen.filter((query) => query.includes('imageKeys')).length;
    expect((await call('/api/v1/public/page', patch)).status).toBe(200);
    expect(walks()).toBe(1);
    const stored = await env.KV.list({ prefix: 'public-page:v1:' });
    expect(stored.keys.some((key) => key.name.startsWith(`public-page:v1:${patch.PUBLIC_PAGE_WORKSHOP}:`))).toBe(true);
    expect((await call('/api/v1/public/page', patch)).status).toBe(200);
    const image = await call(`/api/v1/public/page/img/${KEY('a')}`, patch);
    expect(image.status).toBe(200);
    await image.arrayBuffer();
    expect(walks()).toBe(1);
    expect(seen.filter((query) => query.includes("entity = 'model'")).length).toBe(1);
    expect(PUBLIC_PAGE_KV_TTL).toBeGreaterThanOrEqual(60);
  });

  it('es de solo lectura: otro método responde 404 y no cambia nada', async () => {
    await seedWorkshop();
    const before = await env.DB.prepare('SELECT COUNT(*) AS n FROM records').first<{ n: number }>();
    for (const method of ['POST', 'PUT', 'DELETE']) {
      const response = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop() }, { method, body: '{}' });
      expect(response.status, method).toBe(404);
    }
    const after = await env.DB.prepare('SELECT COUNT(*) AS n FROM records').first<{ n: number }>();
    expect(after?.n).toBe(before?.n);
  });

  it(`pasa de ${PUBLIC_PAGE_LIMIT_PER_MINUTE} peticiones por minuto y responde 429`, async () => {
    const counts = new Map<string, number>();
    const limiter = {
      limit: async ({ key }: { key: string }) => {
        const used = (counts.get(key) ?? 0) + 1;
        counts.set(key, used);
        return { success: used <= PUBLIC_PAGE_LIMIT_PER_MINUTE };
      },
    } as unknown as RateLimit;
    const workshop = nextWorkshop();
    for (let i = 0; i < PUBLIC_PAGE_LIMIT_PER_MINUTE; i += 1) {
      expect((await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: workshop, PUBLIC_RATE_LIMITER: limiter })).status).toBe(200);
    }
    const blocked = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: workshop, PUBLIC_RATE_LIMITER: limiter });
    expect(blocked.status).toBe(429);
    expect([...counts.keys()]).toEqual(['public:ip:203.0.113.7']);
  });

  it('su límite va antes de las lecturas del taller aislado', async () => {
    const deny = { limit: async () => ({ success: false }) } as unknown as RateLimit;
    // Without the meta rows the isolated guard would answer server_error; the public limit answers first.
    const response = await call('/api/v1/public/page', {
      PUBLIC_PAGE_WORKSHOP: 'lab-sin-filas', isolatedWorkshop: { id: 'lab-sin-filas' }, PUBLIC_RATE_LIMITER: deny,
    });
    expect(response.status).toBe(429);
    const open = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: 'lab-sin-filas', isolatedWorkshop: { id: 'lab-sin-filas' } });
    expect(open.status).toBe(500);
  });

  it('sin el limitador público y fuera de diagnóstico, falla cerrado con 429', async () => {
    const response = await call('/api/v1/public/page', { PUBLIC_PAGE_WORKSHOP: nextWorkshop(), DIAGNOSTICS: undefined, RATE_LIMITER: allow });
    expect(response.status).toBe(429);
  });
});

describe('GET /api/v1/public/page/img/<llave>', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

  it('sirve una llave publicada con caché de una hora', async () => {
    await seedWorkshop();
    await env.KV.put(`img:${KEY('a')}`, png, { metadata: { type: 'image/png', size: png.byteLength, sha256: 'x', uploadedAt: '2026-12-18T00:00:00Z' } });
    const response = await call(`/api/v1/public/page/img/${KEY('a')}`, { PUBLIC_PAGE_WORKSHOP: nextWorkshop() });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('cache-control')).toBe('public, max-age=3600');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(png);
  });

  it('una llave existente que no está publicada responde 404 sin decir si existe', async () => {
    await seedWorkshop();
    for (const key of [KEY('c'), PRIVATE.referenceKey, KEY('d')]) {
      await env.KV.put(`img:${key}`, png, { metadata: { type: 'image/png' } });
    }
    const workshop = nextWorkshop();
    const missing = await (await call(`/api/v1/public/page/img/${KEY('e')}`, { PUBLIC_PAGE_WORKSHOP: workshop })).text();
    for (const key of [KEY('c'), PRIVATE.referenceKey, KEY('d'), 'no-es-llave', '..%2Fimg']) {
      const response = await call(`/api/v1/public/page/img/${key}`, { PUBLIC_PAGE_WORKSHOP: workshop });
      expect(response.status, key).toBe(404);
      expect(await response.text(), key).toBe(missing);
    }
  });

  it('una llave publicada sin imagen en KV responde 404', async () => {
    await seedWorkshop();
    const response = await call(`/api/v1/public/page/img/${KEY('b')}`, { PUBLIC_PAGE_WORKSHOP: nextWorkshop() });
    expect(response.status).toBe(404);
  });
});

describe('referencePhotoKeys (parche 2 de hot-patch.md)', () => {
  it('encuentra llaves de imageKeys de cotizaciones y pedidos, borrados o no, y nada más', async () => {
    await insert('quote', 'q1', { imageKeys: js([KEY('1'), KEY('2')]) });
    await insert('order', 'o1', { imageKeys: js([KEY('3')]) }, true);
    await insert('model', 'm1', { photoKey: KEY('4'), imageKeys: js([KEY('5')]) });
    await insert('quote', 'q2', { imageKeys: 'no es json' });
    const found = await referencePhotoKeys(env, [KEY('1'), KEY('3'), KEY('4'), KEY('5'), KEY('6')]);
    expect([...found].sort()).toEqual([KEY('1'), KEY('3')]);
    expect(await referencePhotoKeys(env, [])).toEqual(new Set());
  });
});

describe('límite propio de las imágenes (respuesta 3 del orquestador)', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9]);

  it(`las imágenes no gastan el límite de la página y pasan de ${PUBLIC_IMAGE_LIMIT_PER_MINUTE} con 429`, async () => {
    await seedWorkshop();
    await env.KV.put(`img:${KEY('a')}`, png, { metadata: { type: 'image/png' } });
    const page = countingLimiter(PUBLIC_PAGE_LIMIT_PER_MINUTE);
    const images = countingLimiter(PUBLIC_IMAGE_LIMIT_PER_MINUTE);
    const patch = { PUBLIC_PAGE_WORKSHOP: nextWorkshop(), PUBLIC_RATE_LIMITER: page.limiter, PUBLIC_IMAGE_RATE_LIMITER: images.limiter };
    for (let i = 0; i < PUBLIC_IMAGE_LIMIT_PER_MINUTE; i += 1) {
      const response = await call(`/api/v1/public/page/img/${KEY('a')}`, patch);
      expect(response.status).toBe(200);
      await response.arrayBuffer();
    }
    expect((await call(`/api/v1/public/page/img/${KEY('a')}`, patch)).status).toBe(429);
    expect(page.counts.size).toBe(0);
    expect((await call('/api/v1/public/page', patch)).status).toBe(200);
    expect([...images.counts.keys()]).toEqual(['public-img:ip:203.0.113.7']);
    expect([...page.counts.keys()]).toEqual(['public:ip:203.0.113.7']);
  });

  it('sin el limitador de imágenes y fuera de diagnóstico, la imagen falla cerrada con 429', async () => {
    const response = await call(`/api/v1/public/page/img/${KEY('a')}`, {
      PUBLIC_PAGE_WORKSHOP: nextWorkshop(), DIAGNOSTICS: undefined, RATE_LIMITER: allow, PUBLIC_RATE_LIMITER: allow,
    });
    expect(response.status).toBe(429);
  });
});

describe('dirección de la visitante desde la función de Pages (M1)', () => {
  const SECRET = 's'.repeat(40);
  const viaPages = (path: string, secret: string | null, ip = '198.51.100.9') => {
    const headers: Record<string, string> = { 'cf-connecting-ip': '203.0.113.200', [PROXY_CLIENT_IP_HEADER]: ip };
    if (secret !== null) headers[PROXY_SECRET_HEADER] = secret;
    return new Request(`https://api.ficticia.example${path}`, { headers });
  };

  it('con el secreto compartido cuenta la dirección reenviada, cada visitante en su cubeta', async () => {
    const page = countingLimiter(PUBLIC_PAGE_LIMIT_PER_MINUTE);
    const main = countingLimiter(300);
    const patch = { PUBLIC_PAGE_WORKSHOP: nextWorkshop(), PUBLIC_PAGE_PROXY_SECRET: SECRET, PUBLIC_RATE_LIMITER: page.limiter, RATE_LIMITER: main.limiter };
    for (const ip of ['198.51.100.9', '198.51.100.10', '2001:db8:1:2:3:4:5:6']) {
      const response = await worker.fetch(viaPages('/api/v1/public/page', SECRET, ip), { ...env, ...patch } as Env);
      expect(response.status).toBe(200);
    }
    expect([...page.counts.keys()]).toEqual(['public:ip:198.51.100.9', 'public:ip:198.51.100.10', 'public:ip:2001:db8:1:2::/64']);
    expect([...main.counts.keys()]).toEqual(['ip:198.51.100.9', 'ip:198.51.100.10', 'ip:2001:db8:1:2::/64']);
  });

  it('sin secreto, con uno corto o uno equivocado, la cabecera no cuenta', () => {
    const path = '/api/v1/public/page';
    expect(clientAddress(viaPages(path, SECRET), {}, path)).toBe('203.0.113.200');
    expect(clientAddress(viaPages(path, 'corto'), { PUBLIC_PAGE_PROXY_SECRET: 'corto' }, path)).toBe('203.0.113.200');
    expect(clientAddress(viaPages(path, `${SECRET}x`), { PUBLIC_PAGE_PROXY_SECRET: SECRET }, path)).toBe('203.0.113.200');
    expect(clientAddress(viaPages(path, null), { PUBLIC_PAGE_PROXY_SECRET: SECRET }, path)).toBe('203.0.113.200');
    expect(clientAddress(viaPages(path, SECRET, 'no-es-ip'), { PUBLIC_PAGE_PROXY_SECRET: SECRET }, path)).toBe('203.0.113.200');
    expect(clientAddress(viaPages(path, SECRET), { PUBLIC_PAGE_PROXY_SECRET: SECRET }, path)).toBe('198.51.100.9');
    expect(clientAddress(viaPages(`/api/v1/public/page/img/${KEY('a')}`, SECRET), { PUBLIC_PAGE_PROXY_SECRET: SECRET }, `/api/v1/public/page/img/${KEY('a')}`)).toBe('198.51.100.9');
  });

  it('fuera de las rutas públicas la cabecera nunca cuenta', () => {
    for (const path of ['/api/v1/pull', '/api/v1/push', '/api/v1/link', `/api/v1/images/${KEY('a')}`]) {
      expect(clientAddress(viaPages(path, SECRET), { PUBLIC_PAGE_PROXY_SECRET: SECRET }, path), path).toBe('203.0.113.200');
    }
  });
});
