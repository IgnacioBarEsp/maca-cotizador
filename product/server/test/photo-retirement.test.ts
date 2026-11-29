import { env } from 'cloudflare:test';
import { expect, it, vi } from 'vitest';
import { IMAGE_GRACE_MS, sweepImages } from '../src/images';
import { newClient, quoteFields } from './helpers';

const now = Date.UTC(2026, 10, 28);
const stored = now - 2 * IMAGE_GRACE_MS;
const key = (initial: string) => initial.repeat(32);

async function seedPhoto(key: string, uploadedAt?: number): Promise<void> {
  const metadata = uploadedAt === undefined ? {} : { uploadedAt: new Date(uploadedAt).toISOString() };
  await env.KV.put(`img:${key}`, 'foto ficticia', { metadata });
}

async function record(entity: string, id: string, fields: Record<string, string>): Promise<void> {
  await env.DB.prepare('INSERT INTO records (entity, id, revision, seq, created_seq, fields) VALUES (?, ?, 1, 0, 0, ?)')
    .bind(entity, id, JSON.stringify(fields)).run();
}

it('retira solo fotos huérfanas tras la gracia y protege todas las referencias vigentes', async () => {
  const orphan = key('a'), model = key('b'), shared = key('c'), quoteImage = key('d'), recent = key('e'), unknown = key('f');
  await Promise.all([orphan, model, shared, quoteImage].map((k) => seedPhoto(k, stored)));
  await seedPhoto(recent, now + IMAGE_GRACE_MS - 1);
  await seedPhoto(unknown);
  await record('model', 'ramo-ficticio', { photoKey: model });
  await record('quote', 'cotizacion-ficticia', { sharePhotoKey: shared, imageKeys: JSON.stringify([quoteImage]) });
  await record('model', 'ramo-borrado', { photoKey: orphan });
  await env.DB.prepare("UPDATE records SET deleted_at = 'ayer' WHERE id = 'ramo-borrado'").run();

  await sweepImages(env, now);
  await sweepImages(env, now + IMAGE_GRACE_MS - 1);
  expect(await env.KV.get(`img:${orphan}`)).not.toBeNull();
  await sweepImages(env, now + IMAGE_GRACE_MS);
  expect(await env.KV.get(`img:${orphan}`)).toBeNull();
  for (const k of [model, shared, quoteImage, recent, unknown]) expect(await env.KV.get(`img:${k}`)).not.toBeNull();

  const client = await newClient();
  await client.engine.create('quote', 'cotizacion-posterior', quoteFields(client, 1000, { imageKeys: JSON.stringify([orphan]) }));
  await client.engine.sync();
  expect(await client.store.listFailed()).toMatchObject([{ reason: 'photo_key_retired' }]);
});

it('reinicia la gracia si reaparece una referencia entre dos barridos', async () => {
  const photo = key('1');
  await seedPhoto(photo, stored);
  await sweepImages(env, now);
  await record('model', 'ramo-temporal', { photoKey: photo });
  await env.DB.prepare("UPDATE records SET fields = '{}' WHERE id = 'ramo-temporal'").run();
  await sweepImages(env, now + IMAGE_GRACE_MS);
  expect(await env.KV.get(`img:${photo}`)).not.toBeNull();
  await sweepImages(env, now + IMAGE_GRACE_MS * 2);
  expect(await env.KV.get(`img:${photo}`)).toBeNull();
});


it('conserva el retiro y reintenta si el primer borrado de KV falla', async () => {
  const photo = key('2');
  await seedPhoto(photo, stored);
  await sweepImages(env, now);
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const bucket = new Proxy(env.KV, {
    get(target, property) {
      if (property === 'delete') return async () => { throw new Error('Fallo simulado de KV'); };
      const value = Reflect.get(target, property);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  try {
    await sweepImages({ ...env, KV: bucket }, now + IMAGE_GRACE_MS);
    expect(warning).toHaveBeenCalledWith('photo_cleanup_retry');
    expect(await env.KV.get(`img:${photo}`)).not.toBeNull();
    await expect(record('model', 'ramo-tardio', { photoKey: photo })).rejects.toThrow('photo_key_retired');
  } finally {
    warning.mockRestore();
  }
  await sweepImages(env, now + IMAGE_GRACE_MS + 1);
  expect(await env.KV.get(`img:${photo}`)).toBeNull();
});
