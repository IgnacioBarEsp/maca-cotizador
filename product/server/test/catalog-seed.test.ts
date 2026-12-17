import { env } from 'cloudflare:test';
import { describe, expect, it, vi } from 'vitest';
import { deviceOf, newClient, serverRecord } from './helpers';
import { applySeed } from '../src/catalog-seed';
import { planSeed } from '../src/seed-plan';
import { push } from '../src/sync';
import { QueryBudget } from '../src/db-budget';
import { PROTOCOL_VERSION } from '../../shared/src/protocol/types';
import * as syncModule from '../src/sync';
type Client = Awaited<ReturnType<typeof newClient>>;

const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

async function grant(uid: string, role: string): Promise<void> {
  await env.DB.prepare(
    "INSERT OR REPLACE INTO accounts(uid,role,status) VALUES(?, ?, 'activa')"
  )
    .bind(uid, role)
    .run();
}

let workshopId = 'lab-a';

async function configure(client: Client, role = 'admin'): Promise<void> {
  workshopId = 'lab-' + crypto.randomUUID();
  await env.DB.prepare(
    "INSERT OR REPLACE INTO meta(key,value) VALUES('workshop_id',?),('firebase_project_id',?)"
  )
    .bind(workshopId, env.FIREBASE_PROJECT_ID)
    .run();
  await env.KV.put('workshop_id', workshopId);
  await grant(client.link.uid, role);
}

function makeRequest(client: Client): Request {
  return new Request('https://seed.invalid', {
    headers: { authorization: 'Device ' + client.link.credential },
  });
}

function materialRow(price = 10000): Record<string, unknown> {
  return {
    source: 'm1',
    entity: 'material',
    fields: {
      name: 'Rosa ficticia',
      kind: 'flor',
      recipeUnit: 'tallo',
      unitsPerPackage: 10,
      packagePriceCents: price,
      applyFactor: true,
      active: true,
      synonyms: '[]',
      presentations: JSON.stringify([
        {
          id: 'p1',
          label: 'Caja',
          unitsPerPackage: 10,
          packagePriceCents: 20000,
          active: true,
        },
      ]),
    },
    proofs: { base: 'proof1', p1: 'proof2' },
  };
}

function modelRow(photo?: Record<string, unknown>): Record<string, unknown> {
  const row: Record<string, unknown> = {
    source: 'b1',
    entity: 'model',
    fields: { name: 'Ramo ficticio', active: true },
    recipe: [
      {
        source: 'm1',
        qty: '2',
        measure: 'unidad',
        presentationId: 'p1',
      },
    ],
  };
  if (photo) row['photo'] = photo;
  return row;
}

function manifest(rows: unknown[], workshop = workshopId): string {
  return JSON.stringify({ workshop, version: 'v1', rows });
}

describe('catalog seed', () => {
  it('rejects seeded material pushes and stale seeded model dependencies after an update', async () => {
    const client = await newClient();
    await configure(client, 'admin');
    const scoped = { ...env, isolatedWorkshop: { id: workshopId } };
    const request = makeRequest(client);
    const device = deviceOf(client);

    const materialInput = materialRow();
    const modelInput = modelRow();
    const plan = await planSeed(manifest([materialInput, modelInput]));
    const materialSeed = plan.rows[0]!;
    const modelSeed = plan.rows[1]!;
    expect(materialSeed.fields).toMatchObject({ seedDigest: expect.any(String) });

    const operationFor = (row: (typeof plan.rows)[number]) => ({
      opId: crypto.randomUUID(),
      kind: 'create' as const,
      protocolVersion: PROTOCOL_VERSION,
      deviceId: device.id,
      entity: row.entity,
      entityId: row.id,
      fields: {
        ...row.fields,
        createdAt: new Date().toISOString(),
        createdBy: device.uid,
      },
    });

    const materialPush = await push(
      scoped,
      deviceOf(client),
      [operationFor(materialSeed)],
      new QueryBudget()
    );
    expect(materialPush.results[0]?.status).toBe('invalid');

    const materialRaw = manifest([materialInput]);
    const materialPlan = await planSeed(materialRaw);
    await applySeed(scoped, request, materialRaw, materialPlan.approval, client.link.epoch);

    await client.engine.sync();
    await client.engine.update(materialSeed.entity, materialSeed.id, { active: false });
    await client.engine.sync();

    await expect(
      push(
        scoped,
        device,
        [operationFor(modelSeed)],
        new QueryBudget(),
        Date.now(),
        {
          workshop: workshopId,
          epoch: client.link.epoch,
          dependencies: [{ id: materialSeed.id, revision: 1 }],
        }
      )
    ).rejects.toThrow();
    expect(await serverRecord(modelSeed.entity, modelSeed.id)).toBeFalsy();
  });

  it('preserves edits after a lost response and keeps recipe references', async () => {
    const client = await newClient();
    await configure(client);
    const scoped = { ...env, isolatedWorkshop: { id: workshopId } };
    const request = makeRequest(client);

    const initialRaw = manifest([materialRow(), modelRow()]);
    const initialPlan = await planSeed(initialRaw);
    const original = syncModule.push;
    const pushSpy = vi.spyOn(syncModule, 'push').mockImplementationOnce(async (...args) => {
      await original(...args);
      throw new Error('lost');
    });
    try {
      await expect(
        applySeed(
          scoped,
          request,
          initialRaw,
          initialPlan.approval,
          client.link.epoch
        )
      ).rejects.toThrow('seed apply failed');
    } finally {
      pushSpy.mockRestore();
    }
    const materialId = initialPlan.rows[0]!.id;
    expect((await serverRecord('material', materialId))?.revision).toBe(1);
    expect(await serverRecord('model', initialPlan.rows[1]!.id)).toBeNull();

    const engine = await newClient();
    await grant(engine.link.uid, 'admin');
    await engine.engine.sync();
    await engine.engine.update('material', materialId, {
      name: 'Rosa renombrada',
      packagePriceCents: 30000,
    });
    await engine.engine.sync();

    const edited = JSON.parse(
      (await serverRecord('material', materialId))!.fields
    );
    expect(edited.name).toBe('Rosa renombrada');
    expect(edited.packagePriceCents).toBe(30000);

    const fullRaw = manifest([materialRow(), modelRow()]);
    const fullPlan = await planSeed(fullRaw);
    const results = await applySeed(
      scoped,
      request,
      fullRaw,
      fullPlan.approval,
      client.link.epoch
    );

    expect(results[0]!.status).toBe('edited');
    expect(results[1]!.status).toBe('created');

    const material = JSON.parse(
      (await serverRecord('material', materialId))!.fields
    );
    expect(material.name).toBe('Rosa renombrada');
    expect(material.packagePriceCents).toBe(30000);

    const modelId = fullPlan.rows[1]!.id;
    const model = JSON.parse((await serverRecord('model', modelId))!.fields);
    const recipe = JSON.parse(model.recipe);
    expect(recipe[0].materialId).toBe(materialId);
  });

  it('races identical full batches with photo content addressing', async () => {
    const client = await newClient();
    await configure(client);
    const second = await newClient();
    await grant(second.link.uid, 'admin');
    const scoped = { ...env, isolatedWorkshop: { id: workshopId } };

    const raw = manifest([
      materialRow(),
      modelRow({
        source: 'ph1',
        approved: true,
        type: 'image/png',
        base64: PNG_BASE64,
      }),
    ]);
    const plan = await planSeed(raw);

    const [a, b] = await Promise.all([
      applySeed(
        scoped,
        makeRequest(client),
        raw,
        plan.approval,
        client.link.epoch
      ),
      applySeed(
        scoped,
        makeRequest(second),
        raw,
        plan.approval,
        second.link.epoch
      ),
    ]);

    const combined = [...a, ...b];
    const statuses = (source: string): string[] =>
      combined
        .filter((result) => result.source === source)
        .map((result) => result.status)
        .sort();
    expect(statuses('m1')).toEqual(['created', 'repeat']);
    expect(statuses('b1')).toEqual(['created', 'repeat']);

    const again = await applySeed(
      scoped,
      makeRequest(client),
      raw,
      plan.approval,
      client.link.epoch
    );
    expect(again[0]!.status).toBe('repeat');
    expect(again[1]!.status).toBe('repeat');

    const materialId = plan.rows[0]!.id;
    const modelId = plan.rows[1]!.id;
    const materialRecord = await serverRecord('material', materialId);
    const modelRecord = await serverRecord('model', modelId);
    expect(materialRecord!.revision).toBe(1);
    expect(modelRecord!.revision).toBe(1);

    const photo = plan.rows[1]!.photo!;
    expect(photo.type).toBe('image/png');
    const keys = (await env.KV.list({ prefix: 'img:' })).keys;
    expect(keys).toHaveLength(1);
    expect(keys[0]!.name).toBe('img:' + photo.key);

    const stored = await env.KV.get('img:' + photo.key, { type: 'arrayBuffer' });
    expect(stored).not.toBeNull();
    expect(new Uint8Array(stored as ArrayBuffer)).toEqual(photo.bytes);
    expect(JSON.parse(modelRecord!.fields).photoKey).toBe(photo.key);
  });

  it('treats a changed cost for the same identity as conflict and blocks the model', async () => {
    const client = await newClient();
    await configure(client);
    const scoped = { ...env, isolatedWorkshop: { id: workshopId } };
    const request = makeRequest(client);

    const firstRaw = manifest([materialRow(10000)]);
    const firstPlan = await planSeed(firstRaw);
    await applySeed(
      scoped,
      request,
      firstRaw,
      firstPlan.approval,
      client.link.epoch
    );
    const materialId = firstPlan.rows[0]!.id;

    const changedRaw = manifest([materialRow(13000), modelRow()]);
    const changedPlan = await planSeed(changedRaw);
    const results = await applySeed(
      scoped,
      request,
      changedRaw,
      changedPlan.approval,
      client.link.epoch
    );

    expect(results[0]!.status).toBe('conflict');
    expect(results[1]!.status).toBe('pending');

    const record = await serverRecord('material', materialId);
    expect(record!.revision).toBe(1);
    const fields = JSON.parse(record!.fields);
    expect(fields.packagePriceCents).toBe(10000);
    expect(fields.seedDigest).toBe(firstPlan.rows[0]!.digest);

    const modelId = changedPlan.rows[1]!.id;
    expect(await serverRecord('model', modelId)).toBeNull();
  });

  it('denies bad approval, epoch, workshop, marker, scope and role before catalog writes', async () => {
    const client = await newClient();
    await configure(client);
    const scoped = { ...env, isolatedWorkshop: { id: workshopId } };
    const request = makeRequest(client);

    const raw = manifest([materialRow(), modelRow()]);
    const plan = await planSeed(raw);
    const materialId = plan.rows[0]!.id;
    const modelId = plan.rows[1]!.id;

    const noWrites = async (): Promise<void> => {
      expect(await serverRecord('material', materialId)).toBeNull();
      expect(await serverRecord('model', modelId)).toBeNull();
    };

    await expect(
      applySeed(scoped, request, raw, '0'.repeat(64), client.link.epoch)
    ).rejects.toThrow();
    await noWrites();

    await expect(
      applySeed(scoped, request, raw, plan.approval, 'wrong-epoch')
    ).rejects.toThrow();
    await noWrites();

    const wrongWorkshopRaw = manifest([materialRow(), modelRow()], 'lab-b');
    const wrongWorkshopPlan = await planSeed(wrongWorkshopRaw);
    await expect(
      applySeed(
        scoped,
        request,
        wrongWorkshopRaw,
        wrongWorkshopPlan.approval,
        client.link.epoch
      )
    ).rejects.toThrow();
    await noWrites();

    const wrongScoped = { ...env, isolatedWorkshop: { id: 'lab-b' } };
    await expect(
      applySeed(
        wrongScoped,
        request,
        raw,
        plan.approval,
        client.link.epoch
      )
    ).rejects.toThrow();
    await noWrites();

    await env.KV.put('workshop_id', 'lab-b');
    await expect(
      applySeed(scoped, request, raw, plan.approval, client.link.epoch)
    ).rejects.toThrow();
    await noWrites();
    await env.KV.put('workshop_id', workshopId);

    await env.DB.prepare('UPDATE accounts SET role = ? WHERE uid = ?')
      .bind('colaboradora', client.link.uid)
      .run();
    await expect(
      applySeed(scoped, request, raw, plan.approval, client.link.epoch)
    ).rejects.toThrow();
    await noWrites();
  });
  it('pages two rows per call and replays the offset page', async () => {
    const client = await newClient();
    await configure(client);
    const scoped = { ...env, isolatedWorkshop: { id: workshopId } };
    const raw = manifest([
      materialRow(),
      {
        ...materialRow(),
        source: 'm2',
        fields: { ...(materialRow().fields as object), name: 'Otra' },
      },
      modelRow(),
    ]);
    const plan = await planSeed(raw);

    await expect(
      applySeed(scoped, makeRequest(client), raw, plan.approval, '')
    ).rejects.toThrow();

    const first = await applySeed(
      scoped,
      makeRequest(client),
      raw,
      plan.approval,
      client.link.epoch
    );
    expect(first).toEqual([
      { source: 'm1', id: plan.rows.find((row) => row.source === 'm1')!.id, status: 'created' },
      { source: 'm2', id: plan.rows.find((row) => row.source === 'm2')!.id, status: 'created' },
    ]);

    const second = await applySeed(
      scoped,
      makeRequest(client),
      raw,
      plan.approval,
      client.link.epoch,
      2
    );
    expect(second).toEqual([{ source: 'b1', id: plan.rows.find((row) => row.source === 'b1')!.id, status: 'created' }]);

    const replay = await applySeed(
      scoped,
      makeRequest(client),
      raw,
      plan.approval,
      client.link.epoch,
      2
    );
    expect(replay).toEqual([{ source: 'b1', id: plan.rows.find((row) => row.source === 'b1')!.id, status: 'repeat' }]);

    const material = plan.rows.find((row) => row.source === 'm1')!;
    const modelPlan = plan.rows.find((row) => row.source === 'b1')!;
    const model = JSON.parse((await serverRecord('model', modelPlan.id))!.fields);
    const recipe = JSON.parse(model.recipe);
    expect(recipe[0].materialId).toBe(material.id);
  });

  it('replays when image KV put fails after the D1 model write', async () => {
    const client = await newClient();
    await configure(client);
    const scoped = { ...env, isolatedWorkshop: { id: workshopId } };
    const raw = manifest([
      materialRow(),
      modelRow({
        source: 'ph1',
        approved: true,
        type: 'image/png',
        base64: PNG_BASE64,
      }),
    ]);
    const plan = await planSeed(raw);
    const kv = new Proxy(env.KV, {
      get(target, prop) {
        if (prop === 'put') {
          return (key: string, ...args: unknown[]) => {
            if (key.startsWith('img:')) {
              return Promise.reject(new Error('KV lost'));
            }
            return Reflect.apply(target.put, target, [key, ...args]);
          };
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    const broken = { ...scoped, KV: kv };

    await expect(
      applySeed(broken, makeRequest(client), raw, plan.approval, client.link.epoch)
    ).rejects.toThrow();

    const modelPlan = plan.rows.find((row) => row.source === 'b1')!;
    expect((await serverRecord('model', modelPlan.id))!.revision).toBe(1);
    const photo = modelPlan.photo!;
    expect(await scoped.KV.get('img:' + photo.key)).toBeNull();

    await applySeed(scoped, makeRequest(client), raw, plan.approval, client.link.epoch);

    expect((await serverRecord('model', modelPlan.id))!.revision).toBe(1);
    const stored = await scoped.KV.get('img:' + photo.key, { type: 'arrayBuffer' });
    expect(stored).not.toBeNull();
    expect(new Uint8Array(stored as ArrayBuffer)).toEqual(photo.bytes);
  });
});
