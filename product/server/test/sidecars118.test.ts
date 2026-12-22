import { env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { QueryBudget } from '../src/db-budget';
import type { DeviceContext, Env } from '../src/env';
import { PAGE_VISIBILITY_COMPANION_REQUIRED117, push } from '../src/sync';
import { deviceOf, newClient, serverRecord, type TestClient } from './helpers';

const asOf = Date.parse('2026-12-18T22:00:00Z');
const KEY = (c: string) => c.repeat(32);
const js = (value: unknown) => JSON.stringify(value);

type Role = 'admin' | 'colaboradora';
const device = (user: TestClient, role: Role = 'admin', permissions: DeviceContext['permissions'] = []): DeviceContext =>
  role === 'admin' ? deviceOf(user) : { ...deviceOf(user), role, permissions };

function op(user: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation {
  return { opId: crypto.randomUUID(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 1, ...extras };
}

async function send(user: TestClient, operation: Operation, options: { role?: Role; permissions?: DeviceContext['permissions'] } = {}) {
  const budget = new QueryBudget();
  return push({ ...env, PAGE_EDITOR117_ENABLED: 'true' } as Env, device(user, options.role, options.permissions), [operation], budget, asOf);
}

async function readFields(entity: string, id: string): Promise<Fields> {
  return JSON.parse((await serverRecord(entity, id))!.fields) as Fields;
}

const calendarFields = (removed: string[]) => ({ version: 1, removedAnnual: js(removed) });
const pageFields = (patch: Fields = {}): Fields => ({
  version: 1,
  featuredReviewId: 'r1',
  reviews: js([{ id: 'r1', key: KEY('a'), source: 'whatsapp', quote: 'Cita ficticia', tag: 'Pedido ficticio', background: '#F5E6D8' }]),
  ...patch,
});

describe('laterales v1.18 en el Worker (#653)', () => {
  beforeEach(async () => {
    await env.DB.prepare("DELETE FROM records WHERE entity IN ('calendarMeta118', 'pageMeta118')").run();
  });

  it('acepta crear y actualizar globales con permiso catalogo, con CAS y validacion estricta', async () => {
    const admin = await newClient();
    expect(await send(admin, op(admin, 'calendarMeta118', 'global', 'create', calendarFields(['navidad']), { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'applied' }] });
    expect(await send(admin, op(admin, 'pageMeta118', 'global', 'create', pageFields(), { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'applied' }] });
    expect(await readFields('calendarMeta118', 'global')).toEqual(calendarFields(['navidad']));
    expect(await readFields('pageMeta118', 'global')).toEqual(pageFields());
    // pageMeta118 has no delete kind: app/worker never creates server tombstones; a local rollback tombstone is only local.
    expect(await send(admin, op(admin, 'pageMeta118', 'global', 'delete', {}, { baseRevision: 1 })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'kind_not_allowed' }] });

    // Update needs the exact revision (CAS) and keeps unrelated fields when only one changes.
    const updated = await send(admin, op(admin, 'calendarMeta118', 'global', 'update', { removedAnnual: js([]) }, {
      baseRevision: 1, prevOpId: null,
    }));
    expect(updated).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await readFields('calendarMeta118', 'global')).toEqual(calendarFields([]));
    expect(await send(admin, op(admin, 'calendarMeta118', 'global', 'update', { removedAnnual: js(['navidad']) }, {
      baseRevision: 1, prevOpId: null,
    }))).toMatchObject({ results: [{ status: 'conflict', reason: 'stale_revision' }] });
    expect(await send(admin, op(admin, 'calendarMeta118', 'global', 'update', { removedAnnual: js(['navidad']) }, {})))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'missing_revision' }] });

    // Malformed sidecars, unknown fields, duplicate ids and invalid metadata never get stored.
    expect(await send(admin, op(admin, 'calendarMeta118', 'otro', 'create', { version: 2, removedAnnual: js([]) }, { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_id' }] });
    expect(await send(admin, op(admin, 'calendarMeta118', 'global', 'update', { version: 2 }, { baseRevision: 2, prevOpId: null })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_fields:version:version' }] });
    expect(await send(admin, op(admin, 'calendarMeta118', 'otro-2', 'create', calendarFields(['no-existe']), { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_id' }] });
    expect(await send(admin, op(admin, 'pageMeta118', 'otro', 'create', pageFields({ reviews: js([{ id: 'r1', key: KEY('a') }, { id: 'r1', key: KEY('b') }]) }), { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_id' }] });
    expect(await send(admin, op(admin, 'pageMeta118', 'otro-2', 'create', pageFields({ reviews: js([{ id: 'r1', key: KEY('a'), background: 'rojo' }]) }), { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_id' }] });
    expect(await send(admin, op(admin, 'pageMeta118', 'otro-3', 'create', pageFields({ extra: 'x' }), { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_id' }] });
    expect(await send(admin, op(admin, 'pageMeta118', 'global', 'update', { extra: 'x' }, { baseRevision: 1, prevOpId: null })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_fields:extra:desconocido' }] });
    expect(await send(admin, op(admin, 'calendarMeta118', 'otro-4', 'create', calendarFields(['navidad']), { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_id' }] });
    expect(await send(admin, op(admin, 'pageMeta118', 'otro-5', 'create', pageFields({ publishedBouquets: true }), { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_id' }] });
    expect(await send(admin, op(admin, 'pageMeta118', 'global', 'update', { publishedBouquets: 'sA-' }, { baseRevision: 1, prevOpId: null })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_fields:publishedBouquets:booleano' }] });
    expect(await send(admin, op(admin, 'pageMeta118', 'global', 'update', { publishedBouquets: true }, { baseRevision: 1, prevOpId: null })))
      .toMatchObject({ results: [{ status: 'invalid', reason: PAGE_VISIBILITY_COMPANION_REQUIRED117 }] });
    expect(JSON.parse(String((await readFields('pageMeta118', 'global')).reviews))).toHaveLength(1);
    expect((await readFields('pageMeta118', 'global')).publishedBouquets).toBeUndefined();
    expect(await send(admin, op(admin, 'pageMeta118', 'global', 'update', { reviews: js([{ id: 'r1', key: KEY('a') }, { id: 'r1', key: KEY('b') }]) }, { baseRevision: 1, prevOpId: null })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_fields:reviews:id' }] });
    expect(await send(admin, op(admin, 'pageMeta118', 'global', 'update', { reviews: js([{ id: 'r1', key: KEY('a'), background: 'rojo' }]) }, { baseRevision: 1, prevOpId: null })))
      .toMatchObject({ results: [{ status: 'invalid', reason: 'bad_fields:reviews:fondo' }] });
    expect(await serverRecord('calendarMeta118', 'otro')).toBeNull();
    expect(await serverRecord('pageMeta118', 'otro')).toBeNull();
    expect(await serverRecord('calendarMeta118', 'otro-4')).toBeNull();
    expect(await serverRecord('pageMeta118', 'otro-5')).toBeNull();
  });

  it('exige catalogo a la colaboradora y el escritor viejo de ajustes no toca los laterales', async () => {
    const admin = await newClient();
    await send(admin, op(admin, 'calendarMeta118', 'global', 'create', calendarFields(['navidad']), { baseRevision: 0 }));
    await send(admin, op(admin, 'pageMeta118', 'global', 'create', pageFields(), { baseRevision: 0 }));
    const metaBefore = await serverRecord('pageMeta118', 'global');
    const calendarBefore = await serverRecord('calendarMeta118', 'global');

    const helper = await newClient();
    expect(await send(helper, op(helper, 'pageMeta118', 'global', 'update', { featuredReviewId: 'r2' }, {
      baseRevision: 1, prevOpId: null,
    }), { role: 'colaboradora', permissions: ['pedidos'] })).toMatchObject({ results: [{ status: 'invalid', reason: 'sin_permiso' }] });
    expect(await send(helper, op(helper, 'calendarMeta118', 'global', 'update', { removedAnnual: js([]) }, {
      baseRevision: 1, prevOpId: null,
    }), { role: 'colaboradora', permissions: ['pedidos'] })).toMatchObject({ results: [{ status: 'invalid', reason: 'sin_permiso' }] });
    expect(await send(helper, op(helper, 'calendarMeta118', 'global', 'update', { removedAnnual: js([]) }, {
      baseRevision: 1, prevOpId: null,
    }), { role: 'colaboradora', permissions: ['catalogo'] })).toMatchObject({ results: [{ status: 'applied' }] });

    // v1.17 writer only updates the canonical setting; the latest page sidecar stays byte-identical.
    const setting = await serverRecord('setting', SETTING_ID);
    const storedCalendar = await serverRecord('calendarMeta118', 'global');
    expect(storedCalendar).not.toEqual(calendarBefore);
    expect(storedCalendar?.revision).toBe(2);
    const oldWriter = await send(admin, op(admin, 'setting', SETTING_ID, 'update', {
      page117: js({ prices: 'off', reviews: [{ id: 'r1', key: KEY('a'), alt: 'Reseña ficticia vieja', visible: true }] }),
    }, { baseRevision: setting!.revision, prevOpId: null }));
    expect(oldWriter).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await serverRecord('pageMeta118', 'global')).toEqual(metaBefore);
    expect(await serverRecord('calendarMeta118', 'global')).toEqual(storedCalendar);
    expect(JSON.parse(String((await readFields('setting', SETTING_ID)).page117)).reviews[0].alt).toBe('Reseña ficticia vieja');
    expect((await readFields('pageMeta118', 'global')).reviews).toBe(pageFields().reviews);
  });

  it('dos sesiones concurrentes sobre el lateral: el CAS deja una sola ganadora y el canónico no cambia', async () => {
    const first = await newClient();
    const second = await newClient();
    expect(await send(first, op(first, 'pageMeta118', 'global', 'create', pageFields(), { baseRevision: 0 })))
      .toMatchObject({ results: [{ status: 'applied' }] });
    const settingBefore = await serverRecord('setting', SETTING_ID);
    const [one, two] = await Promise.all([
      send(first, op(first, 'pageMeta118', 'global', 'update', { featuredReviewId: 'r1' }, { baseRevision: 1, prevOpId: null })),
      send(second, op(second, 'pageMeta118', 'global', 'update', { featuredReviewId: 'r2' }, { baseRevision: 1, prevOpId: null })),
    ]);
    const results = [one.results[0]!, two.results[0]!];
    expect(results.filter((result) => result.status === 'applied')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'conflict' && result.reason === 'stale_revision')).toHaveLength(1);
    expect(await serverRecord('setting', SETTING_ID)).toEqual(settingBefore);
    expect((await serverRecord('pageMeta118', 'global'))?.revision).toBe(2);
  });
});
