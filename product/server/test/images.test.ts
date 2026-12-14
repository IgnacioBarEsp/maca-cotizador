import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { IMAGE_MAX_BYTES } from '../src/images';
import { BASE_URL, linkDevice } from './helpers';

const key = () => crypto.randomUUID().replaceAll('-', '');
const jpeg = (size: number, fill = 7) => {
  const bytes = new Uint8Array(size).fill(fill);
  bytes.set([0xff, 0xd8, 0xff]);
  return bytes;
};

async function put(credential: string | null, imageKey: string, body: BodyInit, type = 'image/jpeg') {
  const headers: Record<string, string> = { 'content-type': type };
  if (credential) headers.authorization = `Device ${credential}`;
  return SELF.fetch(`${BASE_URL}/api/v1/images/${imageKey}`, { method: 'PUT', headers, body });
}

async function get(credential: string | null, imageKey: string) {
  const headers: Record<string, string> = {};
  if (credential) headers.authorization = `Device ${credential}`;
  return SELF.fetch(`${BASE_URL}/api/v1/images/${imageKey}`, { headers });
}

describe('fotos del catálogo (D-044, ADR-001 §5.1)', () => {
  it('una foto subida por un dispositivo la descarga el otro dispositivo vinculado', async () => {
    const a = await linkDevice();
    const b = await linkDevice();
    const k = key();
    const body = jpeg(1234);
    const stored = await put(a.credential, k, body);
    expect(stored.status).toBe(201);
    const fetched = await get(b.credential, k);
    expect(fetched.status).toBe(200);
    expect(fetched.headers.get('content-type')).toBe('image/jpeg');
    expect(fetched.headers.get('cache-control')).toContain('no-store');
    expect(fetched.headers.get('x-content-type-options')).toBe('nosniff');
    expect(new Uint8Array(await fetched.arrayBuffer())).toEqual(body);
  });

  it('sin credencial no se sube ni se descarga nada', async () => {
    const a = await linkDevice();
    const k = key();
    expect((await put(null, k, jpeg(10))).status).toBe(401);
    await put(a.credential, k, jpeg(10));
    expect((await get(null, k)).status).toBe(401);
  });

  it('rechaza una foto de más de 400 KB, vacía o de otro tipo', async () => {
    const a = await linkDevice();
    const big = await put(a.credential, key(), jpeg(IMAGE_MAX_BYTES + 1));
    expect(big.status).toBe(413);
    expect(await big.json()).toMatchObject({ error: 'payload_too_large' });
    expect((await put(a.credential, key(), jpeg(IMAGE_MAX_BYTES))).status).toBe(201);
    expect((await put(a.credential, key(), new Uint8Array(0))).status).toBe(400);
    expect((await put(a.credential, key(), jpeg(10), 'text/html')).status).toBe(400);
  });

  it.each([
    { type: 'image/jpeg', signature: [0xff, 0xd8, 0xff] },
    { type: 'image/png', signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
    { type: 'image/webp', signature: [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50] },
  ])('comprueba la firma de $type', async ({ type, signature }) => {
    const a = await linkDevice();
    const k = key();
    const broken = new Uint8Array(signature.slice(0, -1));
    const response = await put(a.credential, k, broken, type);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'bad_request' });
    expect((await get(a.credential, k)).status).toBe(404);
    expect((await put(a.credential, k, new Uint8Array(signature), type)).status).toBe(201);
  });

  it('rechaza llaves que no son 32 caracteres hexadecimales', async () => {
    const a = await linkDevice();
    expect((await put(a.credential, '../setting', jpeg(10))).status).toBe(404);
    expect((await put(a.credential, 'ABCDEF', jpeg(10))).status).toBe(400);
    expect((await get(a.credential, 'z'.repeat(32))).status).toBe(400);
  });

  it('una llave no se sobrescribe con otra imagen, pero el reintento idéntico se acepta', async () => {
    const a = await linkDevice();
    const b = await linkDevice();
    const k = key();
    expect((await put(a.credential, k, jpeg(500))).status).toBe(201);
    expect((await put(a.credential, k, jpeg(500))).status).toBe(201);
    const other = await put(b.credential, k, jpeg(600));
    expect(other.status).toBe(403);
    // Same size, other bytes: still another image (the hash decides, not the size).
    const sameSize = await put(b.credential, k, jpeg(500, 9));
    expect(sameSize.status).toBe(403);
    expect(new Uint8Array(await (await get(a.credential, k)).arrayBuffer()).length).toBe(500);
  });

  it('una llave sin foto responde 404', async () => {
    const a = await linkDevice();
    const missing = await get(a.credential, key());
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ error: 'not_found' });
  });
});
