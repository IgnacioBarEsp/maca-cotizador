import { SELF, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type Fields, type Operation, type OperationKind } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import { push } from '../src/sync';
import { BASE_URL, deviceOf, materialFields, newClient, serverRecord, type TestClient } from './helpers';

// #120: a flower or supply may carry an optional photo key, like a bouquet. Two fictitious devices of one account.
const imageKey = () => crypto.randomUUID().replaceAll('-', '');

function operation(client: TestClient, entityId: string, kind: OperationKind, fields: Fields): Operation {
  return { opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity: 'material', entityId, kind, fields, protocolVersion: PROTOCOL_VERSION };
}

async function pushOne(client: TestClient, op: Operation) {
  return (await push(env, deviceOf(client), [op], new QueryBudget(1000))).results[0];
}

async function image(client: TestClient, key: string, body?: Uint8Array) {
  const headers: Record<string, string> = { authorization: `Device ${client.link.credential}` };
  if (body) headers['content-type'] = 'image/jpeg';
  return SELF.fetch(`${BASE_URL}/api/v1/images/${key}`, body ? { method: 'PUT', headers, body } : { headers });
}

describe('foto de una flor o insumo (#120)', () => {
  it('la llave y la foto de un insumo llegan al otro teléfono, y editar otro campo conserva la llave', async () => {
    const a = await newClient();
    const b = await newClient(a.link.uid);
    const material = `mat-${crypto.randomUUID()}`;
    const key = imageKey();
    const photo = new Uint8Array(2048).fill(9);
    photo.set([0xff, 0xd8, 0xff]);
    expect((await image(a, key, photo)).status).toBe(201);
    expect(await pushOne(a, operation(a, material, 'create', materialFields({ name: 'Rosa ficticia', photoKey: key })))).toMatchObject({ status: 'applied' });

    await b.engine.sync();
    expect((await b.store.getRecord('material', material))?.fields.photoKey).toBe(key);
    const fetched = await image(b, key);
    expect(fetched.status).toBe(200);
    expect(new Uint8Array(await fetched.arrayBuffer())).toEqual(photo);

    expect(await pushOne(b, operation(b, material, 'update', { packagePriceCents: 2400 }))).toMatchObject({ status: 'applied' });
    const stored = JSON.parse((await serverRecord('material', material))?.fields ?? '{}') as Fields;
    expect(stored).toMatchObject({ packagePriceCents: 2400, photoKey: key });
  });

  it('un insumo anterior sin llave sigue válido y quitar la foto deja el registro sin llave', async () => {
    const a = await newClient();
    const material = `mat-${crypto.randomUUID()}`;
    expect(await pushOne(a, operation(a, material, 'create', materialFields()))).toMatchObject({ status: 'applied' });
    expect(await pushOne(a, operation(a, material, 'update', { photoKey: imageKey() }))).toMatchObject({ status: 'applied' });
    expect(await pushOne(a, operation(a, material, 'update', { photoKey: null }))).toMatchObject({ status: 'applied' });
    const stored = JSON.parse((await serverRecord('material', material))?.fields ?? '{}') as Fields;
    expect(stored.photoKey ?? null).toBeNull();
  });

  it('rechaza una llave vacía, demasiado larga o que no es texto, y deja el insumo como estaba', async () => {
    const a = await newClient();
    const material = `mat-${crypto.randomUUID()}`;
    await pushOne(a, operation(a, material, 'create', materialFields()));
    for (const photoKey of ['', 'k'.repeat(201), 42]) {
      expect(await pushOne(a, operation(a, material, 'update', { photoKey }))).toMatchObject({ status: 'invalid', reason: 'bad_fields:photoKey:texto' });
    }
    expect(JSON.parse((await serverRecord('material', material))?.fields ?? '{}').photoKey).toBeUndefined();
  });
});
