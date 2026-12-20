import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { countingDb, QueryBudget } from '../src/db-budget';
import type { DeviceContext, Env } from '../src/env';
import { CLIENT_PROFILE_EXTENSIONS_DISABLED_REASON117, push } from '../src/sync';
import { allow, clientFields, deviceOf, newClient, serverRecord, type TestClient } from './helpers';

const asOf = Date.parse('2026-11-29T06:00:00Z');
const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const ENABLED = { CLIENT_PROFILE_EXTENSIONS117_ENABLED: 'true' } as const;

function portraitFixture(): string {
  const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0xff, 0xd9]);
  return `data:image/jpeg;base64,${btoa(String.fromCharCode(...bytes))}`;
}

describe('perfil de clienta en el Worker (#636)', () => {
  it('pausa retrato e Instagram con la capacidad fuera y los escribe validados con la bandera exacta', async () => {
    const handle = 'clienta.ficticia_117';
    const portrait = portraitFixture();
    const user = await newClient();
    const clientOp = (entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation => ({
      opId: crypto.randomUUID(),
      deviceId: user.link.deviceId,
      entity: 'client',
      entityId,
      kind,
      fields,
      protocolVersion: PROTOCOL_VERSION,
      ...extras,
    });
    const send = (
      operation: Operation,
      overrides: Partial<Env> = {},
      options: { device?: DeviceContext; epoch?: string; db?: D1Database } = {},
    ) => {
      const budget = new QueryBudget();
      return push(
        { ...env, ...overrides, DB: countingDb(options.db ?? env.DB, budget) } as Env,
        options.device ?? deviceOf(user),
        [operation],
        budget,
        asOf,
        undefined,
        options.epoch,
      );
    };
    const stored = async (clientId: string) => JSON.parse((await serverRecord('client', clientId))!.fields) as Fields;
    const clientId = id('cli');

    expect((await send(clientOp(clientId, 'create', clientFields(user, { portrait117: portrait })))).results[0])
      .toMatchObject({ status: 'invalid', reason: CLIENT_PROFILE_EXTENSIONS_DISABLED_REASON117 });
    expect(await serverRecord('client', clientId)).toBeNull();

    expect((await send(clientOp(clientId, 'create', clientFields(user, { name: 'Clienta corriente ficticia' })))).results[0]?.status).toBe('applied');
    expect((await send(clientOp(clientId, 'update', { notes: 'Nota corriente' }))).results[0]?.status).toBe('applied');
    expect((await stored(clientId)).notes).toBe('Nota corriente');
    expect((await send(clientOp(clientId, 'update', { instagramHandle117: handle }, { baseRevision: 2 }))).results[0])
      .toMatchObject({ status: 'invalid', reason: CLIENT_PROFILE_EXTENSIONS_DISABLED_REASON117 });
    expect((await stored(clientId)).instagramHandle117).toBeUndefined();
    for (const value of ['1', 'TRUE', 'false', '']) {
      expect((await send(
        clientOp(clientId, 'update', { instagramHandle117: handle }, { baseRevision: 2 }),
        { CLIENT_PROFILE_EXTENSIONS117_ENABLED: value },
      )).results[0]).toMatchObject({ status: 'invalid', reason: CLIENT_PROFILE_EXTENSIONS_DISABLED_REASON117 });
    }

    const enabledId = id('cli');
    expect((await send(
      clientOp(enabledId, 'create', clientFields(user, { portrait117: portrait, instagramHandle117: handle })),
      ENABLED,
    )).results[0]?.status).toBe('applied');
    expect(await stored(enabledId)).toMatchObject({ portrait117: portrait, instagramHandle117: handle });
    expect((await send(
      clientOp(id('cli'), 'create', clientFields(user, { portrait117: 'data:image/jpeg;base64,AAAA' })),
      ENABLED,
    )).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:portrait117:retrato' });
    expect((await send(
      clientOp(id('cli'), 'create', clientFields(user, { instagramHandle117: 'May uscula' })),
      ENABLED,
    )).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:instagramHandle117:instagram' });

    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    await env.DB.prepare("INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'colaboradora', 'activa', '[]')").bind(uid).run();
    const collaborator = await newClient(uid);
    const collaboratorDevice: DeviceContext = {
      id: collaborator.link.deviceId, code: collaborator.link.deviceCode, uid, role: 'colaboradora', permissions: [],
    };
    expect((await send(
      { ...clientOp(enabledId, 'update', { instagramHandle117: 'colaboradora_117' }, { baseRevision: 1 }), deviceId: collaborator.link.deviceId },
      ENABLED,
      { device: collaboratorDevice },
    )).results[0]?.status).toBe('applied');

    const revision = (await serverRecord('client', enabledId))!.revision;
    expect((await send(clientOp(enabledId, 'update', { instagramHandle117: 'sin_revision_117' }), ENABLED)).results[0])
      .toMatchObject({ status: 'invalid', reason: 'missing_revision' });
    expect((await send(clientOp(enabledId, 'update', { instagramHandle117: 'vieja_117' }, { baseRevision: revision - 1 }), ENABLED)).results[0])
      .toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect((await send(clientOp(enabledId, 'update', { instagramHandle117: 'nueva_117' }, { baseRevision: revision }), ENABLED)).results[0]?.status).toBe('applied');
    expect((await stored(enabledId)).instagramHandle117).toBe('nueva_117');

    const intercept = (run: (next: () => Promise<D1Result[]>) => Promise<D1Result[]>): D1Database => new Proxy(env.DB, {
      get(target, property) {
        if (property === 'batch') return (statements: D1PreparedStatement[]) => run(() => target.batch(statements));
        const value = Reflect.get(target, property, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    const revokedRevision = (await serverRecord('client', enabledId))!.revision;
    const revokedOp = clientOp(enabledId, 'update', { portrait117: portrait }, { baseRevision: revokedRevision });
    try {
      const revokedDb = intercept(async (next) => {
        await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?')
          .bind(new Date(asOf).toISOString(), user.link.deviceId).run();
        return next();
      });
      const revoked = await send(revokedOp, ENABLED, { db: revokedDb });
      expect(revoked.results).toEqual([{ opId: revokedOp.opId, status: 'invalid', record: null, reason: 'device_revoked' }]);
      expect(revoked.retries).toBe(0);
      expect((await serverRecord('client', enabledId))?.revision).toBe(revokedRevision);
    } finally {
      await env.DB.prepare('UPDATE devices SET revoked_at = NULL WHERE id = ?').bind(user.link.deviceId).run();
    }

    const epoch = (await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>())!.value;
    const epochRevision = (await serverRecord('client', enabledId))!.revision;
    const epochOp = clientOp(enabledId, 'update', { instagramHandle117: 'epoca_117' }, { baseRevision: epochRevision });
    try {
      const epochDb = intercept(async (next) => {
        await env.DB.prepare("UPDATE meta SET value = 'epoca-cambiada-636' WHERE key = 'epoch'").run();
        return next();
      });
      await expect(send(epochOp, ENABLED, { db: epochDb, epoch })).rejects.toMatchObject({
        code: 'epoch_changed',
        extra: { epoch: 'epoca-cambiada-636' },
      });
      expect((await serverRecord('client', enabledId))?.revision).toBe(epochRevision);
    } finally {
      await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(epoch).run();
    }
  });
});
