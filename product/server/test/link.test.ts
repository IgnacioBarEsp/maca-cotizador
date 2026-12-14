import { SELF, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { BASE_URL, allow, callLink, linkDevice, signToken } from './helpers';

async function devicesFor(uid: string): Promise<number> {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM devices WHERE uid = ?').bind(uid).first<{ n: number }>();
  return row?.n ?? 0;
}

describe('vínculo de dispositivo', () => {
  it('vincula una cuenta del allowlist y emite una credencial que solo se guarda como hash', async () => {
    const link = await linkDevice();
    expect(link.credential).toMatch(/^[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/);
    expect(link.deviceCode).toMatch(/^D\d+$/);
    const secret = link.credential.split('.')[1] ?? '';
    const stored = await env.DB.prepare('SELECT credential_hash FROM devices WHERE id = ?').bind(link.deviceId).first<{ credential_hash: string }>();
    expect(stored?.credential_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(stored?.credential_hash).not.toContain(secret);
  });

  it('nunca reutiliza un código de dispositivo', async () => {
    const first = await linkDevice();
    const second = await linkDevice(first.uid);
    expect(second.deviceCode).not.toBe(first.deviceCode);
    expect(Number(second.deviceCode.slice(1))).toBeGreaterThan(Number(first.deviceCode.slice(1)));
  });

  it('rechaza una cuenta autorregistrada que no está en el allowlist, sin crear dispositivo', async () => {
    const uid = `uid-${crypto.randomUUID()}`;
    const response = await callLink({ idToken: await signToken({ sub: uid }) });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: 'not_allowed' });
    expect(await devicesFor(uid)).toBe(0);
  });

  const negativeTokens: Array<[string, Parameters<typeof signToken>[0] extends infer T ? Omit<T & object, 'sub'> : never]> = [
    ['firmado con una llave desconocida', { foreignKey: true }],
    ['de otro proyecto (aud)', { audience: 'otro-proyecto' }],
    ['de otro proyecto (iss)', { issuer: 'https://securetoken.google.com/otro-proyecto' }],
    ['vencido', { expiresInSeconds: -60 }],
    ['con contraseña de hace más de 5 minutos', { authTimeOffsetSeconds: -600 }],
  ];

  for (const [name, options] of negativeTokens) {
    it(`rechaza un token ${name}`, async () => {
      const uid = `uid-${crypto.randomUUID()}`;
      await allow(uid);
      const response = await callLink({ idToken: await signToken({ sub: uid, ...options }) });
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({ error: 'unauthenticated' });
      expect(await devicesFor(uid)).toBe(0);
    });
  }

  it('rechaza un token mal formado', async () => {
    const response = await callLink({ idToken: 'no-es-un-jwt' });
    expect(response.status).toBe(401);
  });

  it('una credencial con secreto equivocado no revela el estado del dispositivo', async () => {
    const link = await linkDevice();
    await env.DB.prepare("UPDATE devices SET revoked_at = '2026-10-01T00:00:00Z' WHERE id = ?").bind(link.deviceId).run();
    const response = await SELF.fetch(`${BASE_URL}/api/v1/pull?cursor=0&epoch=${link.epoch}`, {
      headers: { authorization: `Device ${link.deviceId}.${'A'.repeat(43)}`, 'x-protocol-version': '1' },
    });
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: 'unauthenticated' });
  });

  it('la misma instalación que reintenta el vínculo recupera su dispositivo con una credencial nueva', async () => {
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    const installId = crypto.randomUUID();
    const first = (await (await callLink({ idToken: await signToken({ sub: uid }), installId })).json()) as { deviceCode: string; credential: string };
    const second = (await (await callLink({ idToken: await signToken({ sub: uid }), installId })).json()) as { deviceCode: string; credential: string };
    expect(second.deviceCode).toBe(first.deviceCode);
    expect(second.credential).not.toBe(first.credential);
    expect(await devicesFor(uid)).toBe(1);
    const pull = (credential: string) =>
      SELF.fetch(`${BASE_URL}/api/v1/pull?cursor=0&epoch=x`, { headers: { authorization: `Device ${credential}`, 'x-protocol-version': '1' } });
    expect((await pull(first.credential)).status).toBe(401);
    expect((await pull(second.credential)).status).not.toBe(401);
  });

  it('dos vínculos simultáneos de la misma instalación dejan un solo dispositivo', async () => {
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    const installId = crypto.randomUUID();
    const responses = await Promise.all([0, 1].map(async () => callLink({ idToken: await signToken({ sub: uid }), installId })));
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(await devicesFor(uid)).toBe(1);
  });

  it('una instalación distinta, o la misma después de revocarla, recibe un dispositivo nuevo', async () => {
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    const installId = crypto.randomUUID();
    const first = (await (await callLink({ idToken: await signToken({ sub: uid }), installId })).json()) as { deviceId: string; deviceCode: string };
    const other = (await (await callLink({ idToken: await signToken({ sub: uid }), installId: crypto.randomUUID() })).json()) as { deviceCode: string };
    expect(other.deviceCode).not.toBe(first.deviceCode);
    await env.DB.prepare("UPDATE devices SET revoked_at = '2026-10-01T00:00:00Z' WHERE id = ?").bind(first.deviceId).run();
    const again = (await (await callLink({ idToken: await signToken({ sub: uid }), installId })).json()) as { deviceCode: string };
    expect(again.deviceCode).not.toBe(first.deviceCode);
  });

  it('rechaza un installId con formato inválido', async () => {
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    const response = await callLink({ idToken: await signToken({ sub: uid }), installId: 'no-es-uuid' });
    expect(response.status).toBe(400);
    expect(await devicesFor(uid)).toBe(0);
  });

  it('una cuenta que sale del allowlist deja de sincronizar', async () => {
    const link = await linkDevice();
    await env.DB.prepare('DELETE FROM allowlist WHERE uid = ?').bind(link.uid).run();
    const response = await SELF.fetch(`${BASE_URL}/api/v1/pull?cursor=0&epoch=${link.epoch}`, {
      headers: { authorization: `Device ${link.credential}`, 'x-protocol-version': '1' },
    });
    expect(response.status).toBe(401);
    // D-054: the app can tell a removed account from a revoked device, and erases only that account's data.
    expect(await response.json()).toMatchObject({ error: 'device_revoked', revoked: 'account' });
  });

  it('un dispositivo revocado no dice que fue la cuenta, aunque la cuenta también haya salido (D-054)', async () => {
    const link = await linkDevice();
    await env.DB.prepare("UPDATE devices SET revoked_at = '2026-12-01T00:00:00Z' WHERE id = ?").bind(link.deviceId).run();
    const pull = () => SELF.fetch(`${BASE_URL}/api/v1/pull?cursor=0&epoch=${link.epoch}`, {
      headers: { authorization: `Device ${link.credential}`, 'x-protocol-version': '1' },
    });
    const revoked = await (await pull()).json() as Record<string, unknown>;
    expect(revoked).toMatchObject({ error: 'device_revoked' });
    expect(revoked.revoked).toBeUndefined();
    await env.DB.prepare('DELETE FROM allowlist WHERE uid = ?').bind(link.uid).run();
    const both = await (await pull()).json() as Record<string, unknown>;
    expect(both.revoked).toBeUndefined();
  });
});
