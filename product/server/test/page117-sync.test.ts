import { SELF, env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { PROTOCOL_VERSION, type EntityName, type Fields, type Operation, type OperationKind } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { PAGE_EDITOR117_DISABLED_REASON117, PAGE_VISIBILITY_COMPANION_REQUIRED117, push } from '../src/sync';
import { BASE_URL, deviceOf, newClient, quoteFields, serverRecord, signToken, type TestClient } from './helpers';

const imageKey = () => crypto.randomUUID().replaceAll('-', '');
const modelFields = (patch: Fields = {}): Fields => ({
  createdBy: 'uid-ficticio',
  createdAt: '2026-11-13T18:00:00Z',
  name: 'Ramo ficticio',
  description: 'Descripción ficticia',
  technique: 'Técnica ficticia',
  recipe: JSON.stringify([{ materialId: 'm-rosa', measure: 'unidad', qty: '1', alternatives: [] }]),
  active: true,
  ...patch,
});

async function pushOne(
  client: TestClient,
  entity: EntityName,
  entityId: string,
  kind: OperationKind,
  fields: Fields,
  baseRevision = 0,
  overrides: Partial<Env> = { PAGE_EDITOR117_ENABLED: 'true' },
) {
  const operation: Operation = {
    opId: crypto.randomUUID(),
    deviceId: client.link.deviceId,
    protocolVersion: PROTOCOL_VERSION,
    entity,
    entityId,
    kind,
    fields,
    baseRevision,
    prevOpId: null,
  };
  const outcome = await push({ ...env, ...overrides } as Env, deviceOf(client), [operation], new QueryBudget());
  return outcome.results[0];
}

describe('Mi página rechaza fotos de referencia (#565)', () => {
  it('rechaza una llave de imageKeys de una cotización en Nosotras, una reseña o una entrada del blog', async () => {
    const client = await newClient();
    const k = imageKey();
    const k2 = imageKey();
    const quoteId = crypto.randomUUID();
    expect(await pushOne(client, 'quote', quoteId, 'create', quoteFields(client, 1000, { imageKeys: JSON.stringify([k]) })))
      .toMatchObject({ status: 'applied' });

    const initial = (await serverRecord('setting', SETTING_ID))!;
    const initialRevision = initial.revision;
    const page = (patch: object) => ({ page117: JSON.stringify(patch) });

    expect(await pushOne(client, 'setting', SETTING_ID, 'update', page({ prices: 'off', nosotras: { 'las-dos': k } }), initialRevision))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:referencia', record: { revision: initialRevision } });
    const unchanged = (await serverRecord('setting', SETTING_ID))!;
    expect(unchanged.revision).toBe(initialRevision);
    expect(JSON.parse(unchanged.fields) as Fields).not.toHaveProperty('page117');

    expect(await pushOne(client, 'setting', SETTING_ID, 'update', page({ prices: 'off', nosotras: { 'las-dos': k2 } }), initialRevision))
      .toMatchObject({ status: 'applied', record: { revision: initialRevision + 1 } });

    expect(await pushOne(client, 'setting', SETTING_ID, 'update',
      page({ prices: 'off', reviews: [{ id: 'r1', key: k, alt: 'Reseña ficticia', visible: true }] }), initialRevision + 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:referencia', record: { revision: initialRevision + 1 } });

    expect(await pushOne(client, 'setting', SETTING_ID, 'update', {
      pagePosts117: JSON.stringify([{ id: 'b1', kind: 'blog', title: 'Nota ficticia', date: '2026-12-18', photoKey: k, visible: true }]),
    }, initialRevision + 1)).toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:referencia', record: { revision: initialRevision + 1 } });

    // La cotización sigue viva y el registro del ajuste conserva la última escritura válida.
    expect(await serverRecord('quote', quoteId)).toMatchObject({ deleted_at: null });
    expect(JSON.parse((await serverRecord('setting', SETTING_ID))!.fields) as Fields)
      .toMatchObject({ page117: JSON.stringify({ prices: 'off', nosotras: { 'las-dos': k2 } }) });
  });
});

describe('revisión obsoleta entre dos sesiones en Mi página (#565, tarea 4.1)', () => {
  async function pushOp(client: TestClient, op: {
    entity: EntityName;
    entityId: string;
    fields: Fields;
    baseRevision?: number;
  }, overrides: Partial<Env> = { PAGE_EDITOR117_ENABLED: 'true' }) {
    const operation: Operation = {
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      kind: 'update',
      prevOpId: null,
      ...op,
    };
    const outcome = await push({ ...env, ...overrides } as Env, deviceOf(client), [operation], new QueryBudget());
    return outcome.results[0];
  }

  it('el segundo teléfono recibe stale_revision y no pisa lo guardado del primero', async () => {
    const first = await newClient();
    const second = await newClient(first.link.uid);
    const initial = (await serverRecord('setting', SETTING_ID))!;
    const firstPage = JSON.stringify({ prices: 'all', featuredModelId: 'modelo-uno' });
    expect(await pushOp(first, { entity: 'setting', entityId: SETTING_ID, fields: { page117: firstPage }, baseRevision: initial.revision }))
      .toMatchObject({ status: 'applied', record: { revision: initial.revision + 1 } });

    const stalePage = JSON.stringify({ prices: 'off', featuredModelId: 'modelo-dos' });
    expect(await pushOp(second, { entity: 'setting', entityId: SETTING_ID, fields: { page117: stalePage }, baseRevision: initial.revision }))
      .toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await pushOp(second, { entity: 'setting', entityId: SETTING_ID, fields: { page117: stalePage } }))
      .toMatchObject({ status: 'invalid', reason: 'missing_revision' });

    const after = (await serverRecord('setting', SETTING_ID))!;
    expect(after.revision).toBe(initial.revision + 1);
    expect(JSON.parse(after.fields) as Fields).toMatchObject({ page117: firstPage });

    const modelId = 'modelo-ficticio-565';
    expect(await pushOne(first, 'model', modelId, 'create', modelFields({ page117: JSON.stringify({ visible: true }) }), 0))
      .toMatchObject({ status: 'applied' });
    const model = (await serverRecord('model', modelId))!;
    expect(await pushOp(first, { entity: 'model', entityId: modelId, fields: { page117: JSON.stringify({ visible: true, slug: 'ramo-uno' }) }, baseRevision: model.revision }))
      .toMatchObject({ status: 'applied', record: { revision: model.revision + 1 } });
    expect(await pushOp(second, { entity: 'model', entityId: modelId, fields: { page117: JSON.stringify({ visible: false }) }, baseRevision: model.revision }))
      .toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(JSON.parse((await serverRecord('model', modelId))!.fields) as Fields)
      .toMatchObject({ page117: JSON.stringify({ visible: true, slug: 'ramo-uno' }) });
  });

  it('una sesión revocada no guarda Mi página y el registro queda intacto', async () => {
    const admin = await newClient();
    const revoked = await newClient(admin.link.uid);
    const before = (await serverRecord('setting', SETTING_ID))!;
    const revoke = await SELF.fetch(`${BASE_URL}/api/v1/devices/${revoked.link.deviceId}/revoke`, {
      method: 'POST',
      headers: { authorization: `Device ${admin.link.credential}`, 'content-type': 'application/json' },
      body: JSON.stringify({ idToken: await signToken({ sub: admin.link.uid }) }),
    });
    expect(revoke.status).toBe(200);
    const response = await revoked.transport.push({
      protocolVersion: PROTOCOL_VERSION,
      epoch: revoked.link.epoch,
      ops: [{
        opId: crypto.randomUUID(), deviceId: revoked.link.deviceId, protocolVersion: PROTOCOL_VERSION,
        entity: 'setting', entityId: SETTING_ID, kind: 'update', baseRevision: before.revision, prevOpId: null,
        fields: { page117: JSON.stringify({ prices: 'all' }) },
      }],
    });
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: 'device_revoked' });
    const after = (await serverRecord('setting', SETTING_ID))!;
    expect(after.revision).toBe(before.revision);
    expect(after.fields).toBe(before.fields);
  });
});

describe('primera visibilidad de Mi página con compañero atómico (#565 p7)', () => {
  beforeEach(async () => {
    await env.DB.prepare(
      "UPDATE records SET fields = json_remove(fields, '$.page117', '$.pagePosts117') WHERE entity = 'setting' AND id = ?",
    ).bind(SETTING_ID).run();
    await env.DB.prepare("DELETE FROM records WHERE entity = 'pageMeta118'").run();
  });

  const companionPage = JSON.stringify({ prices: 'off', published: { bouquets: true } });
  const visibleModelPage = JSON.stringify({ visible: true, slug: 'ramo-companion' });

  function pushWith(client: TestClient, operation: Operation, overrides: Partial<Env> = {}) {
    return push({ ...env, ...overrides } as Env, deviceOf(client), [operation], new QueryBudget());
  }

  async function seedCompanion(client: TestClient) {
    const modelId = `modelo-${crypto.randomUUID()}`;
    expect(await pushOne(client, 'model', modelId, 'create', modelFields(), 0)).toMatchObject({ status: 'applied' });
    const currentSetting = (await serverRecord('setting', SETTING_ID))!;
    expect(await pushWith(client, {
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'setting',
      entityId: SETTING_ID,
      kind: 'update',
      fields: { page117: JSON.stringify({ prices: 'off' }) },
      baseRevision: currentSetting.revision,
      prevOpId: null,
    }, { PAGE_EDITOR117_ENABLED: 'true' })).toMatchObject({ results: [{ status: 'applied' }] });
    return {
      modelId,
      model: (await serverRecord('model', modelId))!,
      setting: (await serverRecord('setting', SETTING_ID))!,
    };
  }

  async function seedLegacyPage(client: TestClient) {
    const modelId = `legacy-${crypto.randomUUID()}`;
    expect(await pushOne(client, 'model', modelId, 'create', modelFields({ page117: JSON.stringify({ visible: false }) }), 0))
      .toMatchObject({ status: 'applied' });
    const currentSetting = (await serverRecord('setting', SETTING_ID))!;
    const reviews = [{ id: 'r-legacy', key: imageKey(), alt: 'Reseña ficticia', visible: true }];
    const posts = JSON.stringify([
      { id: 'p-legacy', kind: 'blog', title: 'Nota ficticia', date: '2026-11-13', visible: true },
    ]);
    const page = { prices: 'off', reviews };
    expect(await pushWith(client, {
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'setting',
      entityId: SETTING_ID,
      kind: 'update',
      fields: { page117: JSON.stringify(page), pagePosts117: posts },
      baseRevision: currentSetting.revision,
      prevOpId: null,
    }, { PAGE_EDITOR117_ENABLED: 'true' })).toMatchObject({ results: [{ status: 'applied' }] });
    return {
      modelId,
      model: (await serverRecord('model', modelId))!,
      setting: (await serverRecord('setting', SETTING_ID))!,
      page,
      posts,
    };
  }

  function legacyCompanionPage(
    legacy: { page: { prices: string; reviews: unknown[] } },
    published: Record<string, boolean>,
    overrides: Record<string, unknown> = {},
  ): string {
    return JSON.stringify({
      prices: legacy.page.prices,
      reviews: legacy.page.reviews,
      ...overrides,
      published,
    });
  }

  function visibilityOp(
    client: TestClient,
    fixture: { modelId: string; model: { revision: number }; setting: { revision: number } },
    overrides: {
      opId?: string; modelRevision?: number; settingRevision?: number; companionPage?: string;
      pageMeta?: { create: boolean; baseRevision: number; fields: Fields };
    } = {},
  ): Operation {
    return {
      opId: overrides.opId ?? crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'model',
      entityId: fixture.modelId,
      kind: 'update',
      fields: { page117: visibleModelPage },
      baseRevision: overrides.modelRevision ?? fixture.model.revision,
      prevOpId: null,
      pageVisibility117: {
        settingId: SETTING_ID,
        settingBaseRevision: overrides.settingRevision ?? fixture.setting.revision,
        visible: true,
        fields: { page117: overrides.companionPage ?? companionPage },
        ...(overrides.pageMeta === undefined ? {} : { pageMeta: overrides.pageMeta }),
      },
    };
  }

  it('con PAGE_EDITOR117_ENABLED=true publica modelo y ajuste juntos', async () => {
    const client = await newClient();
    const fixture = await seedCompanion(client);
    const operation = visibilityOp(client, fixture);
    const result = (await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;

    expect(result).toMatchObject({
      opId: operation.opId,
      status: 'applied',
      record: {
        entity: 'model',
        id: fixture.modelId,
        revision: fixture.model.revision + 1,
        lastOpId: operation.opId,
        fields: { page117: visibleModelPage },
      },
    });
    expect(result.related).toHaveLength(1);
    expect(result.related?.[0]).toMatchObject({
      entity: 'setting',
      id: SETTING_ID,
      revision: fixture.setting.revision + 1,
      lastOpId: operation.opId,
      fields: { page117: companionPage },
    });

    const storedModel = (await serverRecord('model', fixture.modelId))!;
    expect(storedModel.revision).toBe(fixture.model.revision + 1);
    expect(storedModel.last_op_id).toBe(operation.opId);
    expect(JSON.parse(storedModel.fields) as Fields).toMatchObject({ page117: visibleModelPage });
    const storedSetting = (await serverRecord('setting', SETTING_ID))!;
    expect(storedSetting.revision).toBe(fixture.setting.revision + 1);
    expect(storedSetting.last_op_id).toBe(operation.opId);
    expect(JSON.parse(storedSetting.fields) as Fields).toMatchObject({ page117: companionPage });
    // Legacy v1.17 companion never writes the v1.18 lateral marker.
    expect(await serverRecord('pageMeta118', 'global')).toBeNull();
  });

  it('reproduce exacta la op v1.17 sin pageMeta: lote legado sin lateral y respuesta del Worker candidato', async () => {
    const client = await newClient();
    const fixture = await seedCompanion(client);
    const operation = visibilityOp(client, fixture);
    expect(operation.pageVisibility117).not.toHaveProperty('pageMeta');
    expect(operation.pageVisibility117).not.toHaveProperty('previousPageMetaFields');
    const result = (await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(result).toMatchObject({
      status: 'applied',
      record: { entity: 'model', id: fixture.modelId, revision: fixture.model.revision + 1 },
    });
    expect(result.related).toHaveLength(1);
    expect(result.related?.[0]).toMatchObject({ entity: 'setting', id: SETTING_ID });
    expect(await serverRecord('pageMeta118', 'global')).toBeNull();
    // Replaying the same v1.17 op is idempotent and still leaves no lateral marker.
    const replay = (await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(replay.status).toBe('duplicate');
    expect(replay.related?.some((record) => record.entity === 'pageMeta118')).toBe(false);
    expect(await serverRecord('pageMeta118', 'global')).toBeNull();
  });

  it('un tombstone de pageMeta118 nunca se pisa al crear el lateral: conflicto limpio sin lote ni error 500', async () => {
    const client = await newClient();
    const fixture = await seedCompanion(client);
    await env.DB.prepare(
      "INSERT INTO records (entity, id, revision, seq, created_seq, deleted_at, fields) VALUES ('pageMeta118', 'global', 1, 999, 999, ?, '{}')",
    ).bind(new Date().toISOString()).run();
    const operation = visibilityOp(client, fixture, {
      pageMeta: { create: true, baseRevision: 0, fields: { version: 1, reviews: '[]', publishedBouquets: true } },
    });
    const result = (await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(result).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await serverRecord('model', fixture.modelId)).toEqual(fixture.model);
    expect(await serverRecord('setting', SETTING_ID)).toEqual(fixture.setting);
    const tombstone = await serverRecord('pageMeta118', 'global');
    expect(tombstone).toMatchObject({ revision: 1, fields: '{}' });
    expect(tombstone?.deleted_at).not.toBeNull();
  });

  it('el escritor v1.18 escribe el lateral en el mismo lote, incluso sobre legado con published.bouquets=true', async () => {
    const client = await newClient();
    const fixture = await seedCompanion(client);
    await env.DB.prepare(
      "UPDATE records SET fields = json_set(fields, '$.page117', ?) WHERE entity = 'setting' AND id = ?",
    ).bind(JSON.stringify({ prices: 'off', published: { bouquets: true } }), SETTING_ID).run();
    const current = { ...fixture, setting: (await serverRecord('setting', SETTING_ID))! };
    const operation = visibilityOp(client, current, {
      pageMeta: { create: true, baseRevision: 0, fields: { version: 1, reviews: '[]', publishedBouquets: true } },
    });
    const result = (await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(result).toMatchObject({
      status: 'applied',
      record: { entity: 'model', id: fixture.modelId, revision: fixture.model.revision + 1 },
    });
    expect(result.related).toHaveLength(2);
    expect(result.related?.find((record) => record.entity === 'pageMeta118')?.fields).toMatchObject({
      version: 1, publishedBouquets: true,
    });
    const storedMeta = (await serverRecord('pageMeta118', 'global'))!;
    expect(storedMeta.last_op_id).toBe(operation.opId);
    expect(JSON.parse(storedMeta.fields) as Fields).toMatchObject({ version: 1, publishedBouquets: true });
  });

  it('rechaza una revisión obsoleta del modelo sin modificar modelo ni ajuste', async () => {
    const client = await newClient();
    const fixture = await seedCompanion(client);
    const operation = visibilityOp(client, fixture, { modelRevision: fixture.model.revision - 1 });
    const result = (await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;

    expect(result).toMatchObject({ opId: operation.opId, status: 'conflict', reason: 'stale_revision' });
    expect(await serverRecord('model', fixture.modelId)).toEqual(fixture.model);
    expect(await serverRecord('setting', SETTING_ID)).toEqual(fixture.setting);
  });

  it('rechaza una revisión obsoleta del ajuste sin modificar modelo ni ajuste', async () => {
    const client = await newClient();
    const fixture = await seedCompanion(client);
    const operation = visibilityOp(client, fixture, { settingRevision: fixture.setting.revision - 1 });
    const result = (await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;

    expect(result).toMatchObject({ opId: operation.opId, status: 'conflict', reason: 'stale_revision' });
    expect(await serverRecord('model', fixture.modelId)).toEqual(fixture.model);
    expect(await serverRecord('setting', SETTING_ID)).toEqual(fixture.setting);
  });

  it('con PAGE_EDITOR117_ENABLED=false no cambia registros y el mismo opId puede reintentarse', async () => {
    const client = await newClient();
    const fixture = await seedCompanion(client);
    const operation = visibilityOp(client, fixture);

    const disabled = (await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'false' })).results[0]!;
    expect(disabled).toMatchObject({
      opId: operation.opId,
      status: 'invalid',
      reason: PAGE_EDITOR117_DISABLED_REASON117,
    });
    expect(await serverRecord('model', fixture.modelId)).toEqual(fixture.model);
    expect(await serverRecord('setting', SETTING_ID)).toEqual(fixture.setting);

    const retried = (await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(retried).toMatchObject({
      opId: operation.opId,
      status: 'applied',
      record: { entity: 'model', id: fixture.modelId, revision: fixture.model.revision + 1, lastOpId: operation.opId },
    });
    expect(retried.related?.[0]).toMatchObject({
      entity: 'setting',
      id: SETTING_ID,
      revision: fixture.setting.revision + 1,
      lastOpId: operation.opId,
    });
    expect(await serverRecord('pageMeta118', 'global')).toBeNull();
    expect((await serverRecord('model', fixture.modelId))!.revision).toBe(fixture.model.revision + 1);
    expect((await serverRecord('setting', SETTING_ID))!.revision).toBe(fixture.setting.revision + 1);
  });

  it('PAGE_EDITOR117_ENABLED literal true gobierna toda escritura #565 y ningún alias la habilita', async () => {
    const client = await newClient();
    const fixture = await seedCompanion(client);
    const settingOp = (fields: Fields): Operation => ({
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'setting',
      entityId: SETTING_ID,
      kind: 'update',
      fields,
      baseRevision: fixture.setting.revision,
      prevOpId: null,
    });
    const modelOp: Operation = {
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'model',
      entityId: fixture.modelId,
      kind: 'update',
      fields: { page117: visibleModelPage },
      baseRevision: fixture.model.revision,
      prevOpId: null,
    };
    const writes = [
      settingOp({ page117: JSON.stringify({ prices: 'all' }) }),
      settingOp({ pagePosts117: JSON.stringify([]) }),
      modelOp,
      visibilityOp(client, fixture),
    ];
    const blockedEnvs: Partial<Env>[] = [
      {},
      { PAGE_EDITOR117_ENABLED: 'TRUE' },
      { PROD_PAGE_EDITOR117_ENABLED: 'true' } as unknown as Partial<Env>,
      { PROD_PAGE_EDITOR_ENABLED: 'true' } as unknown as Partial<Env>,
    ];
    for (const operation of writes) {
      for (const overrides of blockedEnvs) {
        expect((await pushWith(client, operation, overrides)).results[0])
          .toMatchObject({ status: 'invalid', reason: PAGE_EDITOR117_DISABLED_REASON117 });
      }
    }
    expect(await serverRecord('model', fixture.modelId)).toEqual(fixture.model);
    expect(await serverRecord('setting', SETTING_ID)).toEqual(fixture.setting);
  });

  it('el ajuste ordinario no pone bouquets en true aunque cambie precios, publicación o reseña; las otras secciones con bouquets igual sí guardan', async () => {
    const client = await newClient();
    const fixture = await seedCompanion(client);
    const key = imageKey();
    const reviews = [{ id: 'r-565', key, alt: 'Reseña ficticia', visible: true }];
    const posts = JSON.stringify([{ id: 'p-565', kind: 'blog', title: 'Nota ficticia', date: '2026-11-13', visible: true }]);
    const baseFields = {
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'setting' as const,
      entityId: SETTING_ID,
      kind: 'update' as const,
      baseRevision: fixture.setting.revision,
      prevOpId: null,
    };
    const rejected = await pushWith(client, {
      ...baseFields,
      fields: {
        page117: JSON.stringify({
          prices: 'all',
          reviews,
          published: { bouquets: true, reviews: true, blog: true, redes: false },
        }),
        pagePosts117: posts,
      },
    }, { PAGE_EDITOR117_ENABLED: 'true' });
    expect(rejected.results[0]).toMatchObject({
      status: 'invalid',
      reason: PAGE_VISIBILITY_COMPANION_REQUIRED117,
    });
    expect(await serverRecord('setting', SETTING_ID)).toEqual(fixture.setting);

    const allowed = await pushWith(client, {
      ...baseFields,
      opId: crypto.randomUUID(),
      fields: {
        page117: JSON.stringify({
          prices: 'all',
          reviews,
          published: { bouquets: false, reviews: true, blog: true, redes: false },
        }),
        pagePosts117: posts,
      },
    }, { PAGE_EDITOR117_ENABLED: 'true' });
    expect(allowed.results[0]).toMatchObject({ status: 'applied' });
    const storedFields = JSON.parse((await serverRecord('setting', SETTING_ID))!.fields) as Fields;
    const stored = JSON.parse(storedFields.page117 as string) as {
      prices: string;
      published: Record<string, boolean>;
    };
    expect(stored.prices).toBe('all');
    expect(stored.published).toEqual({ bouquets: false, reviews: true, blog: true, redes: false });
  });

  it('el compañero solo puede cambiar bouquets y compara normalizados los demás published flags sin borrarlos', async () => {
    const client = await newClient();
    const seed = await seedCompanion(client);
    const marked = await pushWith(client, {
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'setting',
      entityId: SETTING_ID,
      kind: 'update',
      fields: {
        page117: JSON.stringify({
          prices: 'off',
          published: { bouquets: false, reviews: true, blog: false, redes: true },
        }),
      },
      baseRevision: seed.setting.revision,
      prevOpId: null,
    }, { PAGE_EDITOR117_ENABLED: 'true' });
    expect(marked.results[0]).toMatchObject({ status: 'applied' });
    const fixture = { ...seed, setting: (await serverRecord('setting', SETTING_ID))! };
    const invalidPages = [
      { prices: 'off', published: { bouquets: true, reviews: false, blog: false, redes: true } },
      { prices: 'off', published: { bouquets: true, reviews: true, blog: true, redes: true } },
      { prices: 'off', published: { bouquets: true, reviews: true, blog: false, redes: false } },
      { prices: 'off', published: { bouquets: true } },
      { prices: 'all', published: { bouquets: true, reviews: true, blog: false, redes: true } },
    ];
    for (const page of invalidPages) {
      const operation = visibilityOp(client, fixture, { companionPage: JSON.stringify(page) });
      expect((await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0])
        .toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:publicado' });
    }
    expect(await serverRecord('model', fixture.modelId)).toEqual(fixture.model);
    expect(await serverRecord('setting', SETTING_ID)).toEqual(fixture.setting);

    const operation = visibilityOp(client, fixture, {
      companionPage: JSON.stringify({
        prices: 'off',
        published: { bouquets: true, reviews: true, blog: false, redes: true },
      }),
    });
    expect((await pushWith(client, operation, { PAGE_EDITOR117_ENABLED: 'true' })).results[0])
      .toMatchObject({ status: 'applied' });
    const storedFields = JSON.parse((await serverRecord('setting', SETTING_ID))!.fields) as Fields;
    const stored = JSON.parse(storedFields.page117 as string) as {
      published: Record<string, boolean>;
    };
    expect(stored.published).toEqual({ bouquets: true, reviews: true, blog: false, redes: true });
  });

  it('acepta el primer compañero sobre legado sin published y conserva las marcas ausentes o efectivas de otros grupos', async () => {
    const client = await newClient();
    const legacy = await seedLegacyPage(client);
    const result = (await pushWith(client, visibilityOp(client, legacy, {
      companionPage: legacyCompanionPage(legacy, { bouquets: true }),
    }), { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(result).toMatchObject({ status: 'applied' });
    const storedFields = JSON.parse((await serverRecord('setting', SETTING_ID))!.fields) as Fields;
    expect(JSON.parse(storedFields.page117 as string)).toEqual({
      prices: 'off', reviews: legacy.page.reviews, published: { bouquets: true },
    });
    expect(storedFields.pagePosts117).toBe(legacy.posts);
  });

  it('materializa bouquets en legacy ausente y deja las demás marcas en true', async () => {
    const client = await newClient();
    const legacy = await seedLegacyPage(client);
    const result = (await pushWith(client, visibilityOp(client, legacy, {
      companionPage: legacyCompanionPage(legacy, {
        bouquets: true, reviews: true, blog: true, redes: true,
      }),
    }), { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(result).toMatchObject({ status: 'applied' });
  });

  it('el compañero sobre legado rechaza cambios mixtos en otras marcas o secciones', async () => {
    const client = await newClient();
    const legacy = await seedLegacyPage(client);
    const invalidPages = [
      legacyCompanionPage(legacy, { bouquets: true, reviews: false }),
      legacyCompanionPage(legacy, { bouquets: true, blog: false, redes: false }),
      legacyCompanionPage(legacy, { bouquets: true }, { prices: 'all' }),
    ];
    for (const companionPage of invalidPages) {
      const result = (await pushWith(client, visibilityOp(client, legacy, { companionPage }), {
        PAGE_EDITOR117_ENABLED: 'true',
      })).results[0]!;
      expect(result).toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:publicado' });
      expect(await serverRecord('model', legacy.modelId)).toEqual(legacy.model);
      expect(await serverRecord('setting', SETTING_ID)).toEqual(legacy.setting);
    }
  });

  it('el ajuste ordinario sobre legado no materializa bouquets y conserva la autoridad durable true', async () => {
    const client = await newClient();
    const legacy = await seedLegacyPage(client);
    const escalation = (await pushWith(client, {
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'setting',
      entityId: SETTING_ID,
      kind: 'update',
      fields: {
        page117: JSON.stringify({
          prices: 'all',
          reviews: legacy.page.reviews,
          published: { bouquets: true, reviews: true, blog: true, redes: true },
        }),
        pagePosts117: JSON.stringify([
          {
            id: 'p-new', kind: 'red', title: 'Red ficticia', date: '2026-11-14',
            url: 'https://www.instagram.com/p/Ficticio1/', visible: true,
          },
        ]),
      },
      baseRevision: legacy.setting.revision,
      prevOpId: null,
    }, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(escalation).toMatchObject({ status: 'invalid', reason: PAGE_VISIBILITY_COMPANION_REQUIRED117 });
    expect(await serverRecord('setting', SETTING_ID)).toEqual(legacy.setting);

    const marked = (await pushWith(client, visibilityOp(client, legacy, {
      companionPage: legacyCompanionPage(legacy, { bouquets: true }),
    }), { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(marked).toMatchObject({ status: 'applied' });
    const currentSetting = (await serverRecord('setting', SETTING_ID))!;
    const droppedPages = [
      JSON.stringify({ prices: 'all', reviews: legacy.page.reviews }),
      JSON.stringify({ prices: 'all', reviews: legacy.page.reviews, published: { bouquets: false, reviews: true } }),
    ];
    for (const page117 of droppedPages) {
      const result = (await pushWith(client, {
        opId: crypto.randomUUID(),
        deviceId: client.link.deviceId,
        protocolVersion: PROTOCOL_VERSION,
        entity: 'setting',
        entityId: SETTING_ID,
        kind: 'update',
        fields: {
          page117,
          pagePosts117: JSON.stringify([
            {
              id: 'p-new', kind: 'red', title: 'Red ficticia', date: '2026-11-14',
              url: 'https://www.instagram.com/p/Ficticio1/', visible: true,
            },
          ]),
        },
        baseRevision: currentSetting.revision,
        prevOpId: null,
      }, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
      expect(result).toMatchObject({ status: 'invalid', reason: PAGE_VISIBILITY_COMPANION_REQUIRED117 });
      expect(await serverRecord('setting', SETTING_ID)).toEqual(currentSetting);
    }

    const kept = (await pushWith(client, {
      opId: crypto.randomUUID(),
      deviceId: client.link.deviceId,
      protocolVersion: PROTOCOL_VERSION,
      entity: 'setting',
      entityId: SETTING_ID,
      kind: 'update',
      fields: {
        page117: JSON.stringify({
          prices: 'all',
          reviews: legacy.page.reviews,
          published: { bouquets: true },
        }),
        pagePosts117: JSON.stringify([
          {
            id: 'p-new', kind: 'red', title: 'Red ficticia', date: '2026-11-14',
            url: 'https://www.instagram.com/p/Ficticio1/', visible: true,
          },
        ]),
      },
      baseRevision: currentSetting.revision,
      prevOpId: null,
    }, { PAGE_EDITOR117_ENABLED: 'true' })).results[0]!;
    expect(kept).toMatchObject({ status: 'applied' });
    const storedFields = JSON.parse((await serverRecord('setting', SETTING_ID))!.fields) as Fields;
    expect(JSON.parse(storedFields.page117 as string)).toMatchObject({
      published: { bouquets: true },
    });
  });
});

describe('borrador de medios de Mi página sin autoridad legacy (#565)', () => {
  beforeEach(async () => {
    await env.DB.prepare(
      "UPDATE records SET fields = json_remove(fields, '$.page117', '$.pagePosts117') WHERE entity = 'setting' AND id = ?",
    ).bind(SETTING_ID).run();
    await env.DB.prepare("DELETE FROM records WHERE entity = 'pageMeta118'").run();
  });

  const draftPage = (patch: Record<string, unknown> = {}) => JSON.stringify({
    visible: false,
    slug: 'ramo-borrador',
    glb: 'assets/3d-web-v2/ramo-borrador.glb',
    draft: true,
    ...patch,
  });

  it('acepta borrador oculto y rechaza patch ordinario que fabrique o promueva autoridad legacy', async () => {
    const client = await newClient();
    const modelId = `borrador-${crypto.randomUUID()}`;
    expect(await pushOne(client, 'model', modelId, 'create', modelFields(), 0)).toMatchObject({ status: 'applied' });
    const created = (await serverRecord('model', modelId))!;
    const settingBefore = (await serverRecord('setting', SETTING_ID))!;
    const noDraft = JSON.stringify({
      visible: false,
      slug: 'ramo-borrador',
      glb: 'assets/3d-web-v2/ramo-borrador.glb',
    });

    const fabricated = await pushOne(client, 'model', modelId, 'update', { page117: noDraft }, created.revision);
    expect(fabricated).toMatchObject({ status: 'invalid', reason: PAGE_VISIBILITY_COMPANION_REQUIRED117 });
    expect(await serverRecord('model', modelId)).toEqual(created);
    expect(await serverRecord('setting', SETTING_ID)).toEqual(settingBefore);

    const drafted = await pushOne(client, 'model', modelId, 'update', { page117: draftPage() }, created.revision);
    expect(drafted).toMatchObject({ status: 'applied', record: { revision: created.revision + 1 } });
    const withDraft = (await serverRecord('model', modelId))!;
    expect((JSON.parse(withDraft.fields) as Fields).page117).toBe(draftPage());
    expect(await serverRecord('setting', SETTING_ID)).toEqual(settingBefore);

    const promoted = await pushOne(client, 'model', modelId, 'update', { page117: noDraft }, withDraft.revision);
    expect(promoted).toMatchObject({ status: 'invalid', reason: PAGE_VISIBILITY_COMPANION_REQUIRED117 });
    expect(await serverRecord('model', modelId)).toEqual(withDraft);

    const visibleDraft = await pushOne(client, 'model', modelId, 'update', {
      page117: draftPage({ visible: true }),
    }, withDraft.revision);
    expect(visibleDraft).toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:borrador' });
    expect(await serverRecord('model', modelId)).toEqual(withDraft);

    const createdVisibleDraft = await pushOne(
      client, 'model', `borrador-visible-${crypto.randomUUID()}`, 'create', modelFields({ page117: draftPage({ visible: true }) }), 0,
    );
    expect(createdVisibleDraft).toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:borrador' });
  });

  it('conserva la interpretación de un oculto legado previo al editar su 3D', async () => {
    const client = await newClient();
    const modelId = `legado-oculto-${crypto.randomUUID()}`;
    expect(await pushOne(client, 'model', modelId, 'create',
      modelFields({ page117: JSON.stringify({ visible: false, slug: 'legado', glb: 'assets/3d-web-v2/legado.glb' }) }), 0))
      .toMatchObject({ status: 'applied' });
    const legacy = (await serverRecord('model', modelId))!;
    const nextPage = JSON.stringify({ visible: false, slug: 'legado-dos', glb: 'assets/3d-web-v2/legado-dos.glb' });
    const updated = await pushOne(client, 'model', modelId, 'update', { page117: nextPage }, legacy.revision);
    expect(updated).toMatchObject({ status: 'applied', record: { revision: legacy.revision + 1 } });
    const stored = (await serverRecord('model', modelId))!;
    expect((JSON.parse(stored.fields) as Fields).page117).toBe(nextPage);
  });
});
