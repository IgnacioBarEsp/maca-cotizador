import { SELF, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import type { LinkResponse } from '../../shared/src/protocol/types';
import { BASE_URL, callLink, clientFields, materialFields, newClient, acceptedQuote, orderFields, signToken } from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

describe('sesión del dispositivo, época y versión', () => {
  it('un dispositivo revocado recibe device_revoked y borra sus datos locales', async () => {
    const a = await newClient();
    const b = await newClient(a.link.uid);
    await b.engine.create('material', id('mat'), materialFields());
    await b.engine.sync();
    const revoke = await SELF.fetch(`${BASE_URL}/api/v1/devices/${b.link.deviceId}/revoke`, {
      method: 'POST',
      headers: { authorization: `Device ${a.link.credential}`, 'content-type': 'application/json' },
      body: JSON.stringify({ idToken: await signToken({ sub: a.link.uid }) }),
    });
    expect(revoke.status).toBe(200);
    const report = await b.engine.sync();
    expect(report.state).toBe('revoked');
    expect(await b.store.listRecords()).toEqual([]);
  });

  it('una cuenta que sale del allowlist borra solo lo suyo: lo apartado de otras cuentas se conserva (D-054)', async () => {
    const a = await newClient();
    await a.engine.create('material', id('mat'), materialFields());
    await a.engine.sync();
    await a.store.setAside('{"parked":[{"uid":"otra-cuenta-ficticia","ops":[]}]}');
    await env.DB.prepare('DELETE FROM allowlist WHERE uid = ?').bind(a.link.uid).run();
    const report = await a.engine.sync();
    expect(report.state).toBe('revoked');
    expect(report.revoked).toBe('account');
    expect(await a.store.listRecords()).toEqual([]);
    expect(await a.store.getMeta('syncState')).toBe('revoked');
    expect(await a.store.getAside()).toBe('{"parked":[{"uid":"otra-cuenta-ficticia","ops":[]}]}');
  });

  it('un dispositivo revocado borra también lo apartado (D-053)', async () => {
    const a = await newClient();
    const b = await newClient(a.link.uid);
    await b.store.setAside('{"parked":[{"uid":"otra-cuenta-ficticia","ops":[]}]}');
    await SELF.fetch(`${BASE_URL}/api/v1/devices/${b.link.deviceId}/revoke`, {
      method: 'POST',
      headers: { authorization: `Device ${a.link.credential}`, 'content-type': 'application/json' },
      body: JSON.stringify({ idToken: await signToken({ sub: a.link.uid }) }),
    });
    const report = await b.engine.sync();
    expect(report.state).toBe('revoked');
    expect(report.revoked).toBe('device');
    expect(await b.store.getAside()).toBeNull();
  });

  it('revocar exige una contraseña reciente', async () => {
    const a = await newClient();
    const b = await newClient(a.link.uid);
    const response = await SELF.fetch(`${BASE_URL}/api/v1/devices/${b.link.deviceId}/revoke`, {
      method: 'POST',
      headers: { authorization: `Device ${a.link.credential}`, 'content-type': 'application/json' },
      body: JSON.stringify({ idToken: await signToken({ sub: a.link.uid, authTimeOffsetSeconds: -900 }) }),
    });
    expect(response.status).toBe(401);
  });

  it('un dispositivo caducado conserva su outbox, pide la contraseña y sincroniza al volver a vincularse', async () => {
    const a = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields({ name: 'Pendiente sin conexión' }));
    const old = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare('UPDATE devices SET last_seen = ? WHERE id = ?').bind(old, a.link.deviceId).run();

    const expired = await a.engine.sync();
    expect(expired.state).toBe('needs_password');
    expect(expired.pending).toBe(1);

    const relink = await callLink({ idToken: await signToken({ sub: a.link.uid }), relinkDeviceId: a.link.deviceId });
    expect(relink.status).toBe(200);
    const renewed = (await relink.json()) as LinkResponse;
    expect(renewed.deviceCode).toBe(a.link.deviceCode);
    expect(renewed.credential).not.toBe(a.link.credential);
    a.transport.credential = renewed.credential;
    await a.store.setMeta({ syncState: null });

    const report = await a.engine.sync();
    expect(report).toMatchObject({ state: 'synced', pending: 0 });
    expect((await env.DB.prepare("SELECT id FROM records WHERE entity = 'material' AND id = ?").bind(material).first())).not.toBeNull();
  });

  it('la credencial anterior deja de servir después de volver a vincular', async () => {
    const a = await newClient();
    const relink = await callLink({ idToken: await signToken({ sub: a.link.uid }), relinkDeviceId: a.link.deviceId });
    expect(relink.status).toBe(200);
    expect((await a.engine.sync()).state).toBe('needs_password');
  });

  it('tras una restauración, guarda como recuperados los cambios posteriores y vuelve a converger', async () => {
    const a = await newClient();
    const kept = id('mat');
    await a.engine.create('material', kept, materialFields({ name: 'Antes del respaldo' }));
    await a.engine.sync();
    const restorePoint = await env.DB.prepare('SELECT MAX(seq) AS seq FROM change_log').first<{ seq: number }>();
    const lost = id('mat');
    await a.engine.create('material', lost, materialFields({ name: 'Después del respaldo' }));
    await a.engine.sync();

    // Simulates the runbook: the database goes back to the restore point and the epoch rotates.
    await env.DB.batch([
      env.DB.prepare('DELETE FROM records WHERE seq > ?').bind(restorePoint?.seq ?? 0),
      env.DB.prepare("UPDATE meta SET value = 'epoch-restaurada' WHERE key = 'epoch'"),
      env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'restored_at_seq'").bind(String(restorePoint?.seq ?? 0)),
    ]);

    const pending = id('mat');
    await a.engine.create('material', pending, materialFields({ name: 'Capturado durante la restauración' }));
    const report = await a.engine.sync();
    expect(report).toMatchObject({ state: 'synced', epochChanged: true, pending: 0 });
    const recovered = JSON.parse((await a.store.getMeta('recovered')) ?? '[]') as Array<{ id: string }>;
    expect(recovered.map((entry) => entry.id)).toContain(lost);
    expect(await a.store.getRecord('material', lost)).toBeNull();
    expect((await a.store.getRecord('material', kept))?.fields.name).toBe('Antes del respaldo');
    expect((await a.store.getRecord('material', pending))?.seq).toBeGreaterThan(0);
    expect(await a.store.getMeta('epoch')).toBe('epoch-restaurada');
  });

  it('tras una restauración, una edición pendiente de un registro posterior al punto restaurado pasa a recuperados (A8)', async () => {
    const a = await newClient();
    await a.engine.create('material', id('mat'), materialFields({ name: 'Antes del respaldo' }));
    await a.engine.sync();
    const restorePoint = (await env.DB.prepare('SELECT MAX(seq) AS seq FROM change_log').first<{ seq: number }>())?.seq ?? 0;
    const late = id('mat');
    await a.engine.create('material', late, materialFields({ name: 'Confirmado después del respaldo' }));
    await a.engine.sync();
    await a.engine.update('material', late, { name: 'Editado sin conexión' });

    await env.DB.batch([
      env.DB.prepare('DELETE FROM records WHERE seq > ?').bind(restorePoint),
      env.DB.prepare("UPDATE meta SET value = 'epoch-restaurada-2' WHERE key = 'epoch'"),
      env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'restored_at_seq'").bind(String(restorePoint)),
    ]);

    const report = await a.engine.sync();
    expect(report).toMatchObject({ state: 'synced', epochChanged: true, pending: 0, failed: 0 });
    expect(await a.store.getRecord('material', late)).toBeNull();
    expect(await a.store.listFailed()).toEqual([]);
    const recovered = JSON.parse((await a.store.getMeta('recovered')) ?? '[]') as Array<{ id: string; fields: { name?: string } }>;
    expect(recovered.find((entry) => entry.id === late)?.fields.name).toBe('Editado sin conexión');
    expect(await env.DB.prepare("SELECT id FROM records WHERE entity = 'material' AND id = ?").bind(late).first()).toBeNull();
  });

  it('un borrado posterior a la restauración también quita la copia guardada en recuperados (A9)', async () => {
    const a = await newClient();
    const b = await newClient(a.link.uid);
    const client = id('cli');
    await a.engine.create('client', client, clientFields(a, { name: 'Nombre anterior ficticio', phone: '+525550000003' }));
    await a.engine.sync();
    const restorePoint = (await env.DB.prepare('SELECT MAX(seq) AS seq FROM change_log').first<{ seq: number }>())?.seq ?? 0;
    const before = await env.DB.prepare("SELECT revision, seq, fields FROM records WHERE entity = 'client' AND id = ?")
      .bind(client)
      .first<{ revision: number; seq: number; fields: string }>();
    await a.engine.update('client', client, { name: 'Nombre nuevo ficticio' });
    await a.engine.sync();

    // The restore brings back the older version of the record.
    await env.DB.batch([
      env.DB.prepare("UPDATE records SET revision = ?, seq = ?, fields = ? WHERE entity = 'client' AND id = ?").bind(
        before?.revision ?? 1,
        before?.seq ?? restorePoint,
        before?.fields ?? '{}',
        client,
      ),
      env.DB.prepare("UPDATE meta SET value = 'epoch-restaurada-3' WHERE key = 'epoch'"),
      env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'restored_at_seq'").bind(String(restorePoint)),
    ]);
    expect((await a.engine.sync()).epochChanged).toBe(true);
    const recoveredBefore = JSON.parse((await a.store.getMeta('recovered')) ?? '[]') as Array<{ id: string }>;
    expect(recoveredBefore.some((entry) => entry.id === client)).toBe(true);

    // The other device erases the client on request (D-019).
    await b.store.setMeta({ epoch: 'epoch-restaurada-3' });
    await b.engine.sync();
    await b.engine.remove('client', client);
    await b.engine.sync();

    await a.engine.sync();
    const recoveredAfter = JSON.parse((await a.store.getMeta('recovered')) ?? '[]') as Array<{ id: string }>;
    expect(recoveredAfter.some((entry) => entry.id === client)).toBe(false);
    expect((await a.store.getRecord('client', client))?.deleted).toBe(true);
    expect(JSON.stringify(await a.store.getMeta('recovered'))).not.toContain('Nombre nuevo ficticio');
  });

  it('tras una restauración, también salen los fallidos de los registros perdidos (N3)', async () => {
    const a = await newClient();
    await a.engine.create('material', id('mat'), materialFields({ name: 'Antes del respaldo' }));
    await a.engine.sync();
    const restorePoint = (await env.DB.prepare('SELECT MAX(seq) AS seq FROM change_log').first<{ seq: number }>())?.seq ?? 0;
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote);
    await a.engine.createOrder(order, orderFields(a, quote, accepted));
    await a.engine.sync();
    await a.engine.update('order', order, { state: 'estado-inexistente' });
    expect((await a.engine.sync()).failed).toBe(1);

    await env.DB.batch([
      env.DB.prepare('DELETE FROM records WHERE seq > ?').bind(restorePoint),
      env.DB.prepare("UPDATE meta SET value = 'epoch-restaurada-4' WHERE key = 'epoch'"),
      env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'restored_at_seq'").bind(String(restorePoint)),
    ]);

    expect(await a.engine.sync()).toMatchObject({ state: 'synced', epochChanged: true, pending: 0 });
    expect(await a.store.listFailed()).toEqual([]);
    expect(await a.store.getRecord('order', order)).toBeNull();
    const recovered = JSON.parse((await a.store.getMeta('recovered')) ?? '[]') as Array<{ id: string }>;
    expect(recovered.some((entry) => entry.id === order)).toBe(true);
  });

  it('borrar en el dispositivo quita en la misma transacción la copia en recuperados (N7)', async () => {
    const a = await newClient();
    const client = id('cli');
    await a.engine.create('client', client, clientFields(a, { name: 'Nombre ficticio', phone: '+525550000004' }));
    await a.engine.sync();
    // A copy of this record already sits in "recuperados" from an earlier restore.
    await a.store.setMeta({ recovered: JSON.stringify([{ entity: 'client', id: client, deleted: false, fields: { name: 'Copia ficticia' } }]) });
    await a.engine.remove('client', client);
    expect(JSON.parse((await a.store.getMeta('recovered')) ?? '[]')).toEqual([]);
    expect((await a.store.listPending()).some((entry) => entry.op.entityId === client && entry.op.kind === 'delete')).toBe(true);
  });

  it('descartar un unknown_record de un registro confirmado lo deja como tombstone local (A8)', async () => {
    const a = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields({ name: 'Material ficticio' }));
    await a.engine.sync();
    // The record disappears from the server without an epoch change (an operator mistake).
    await env.DB.prepare("DELETE FROM records WHERE entity = 'material' AND id = ?").bind(material).run();
    await a.engine.update('material', material, { name: 'Edición local' });
    const report = await a.engine.sync();
    expect(report.failed).toBe(1);
    const [failed] = await a.store.listFailed();
    expect(failed?.reason).toBe('unknown_record');
    await a.engine.discardFailed(failed?.op.opId ?? '');
    expect((await a.store.getRecord('material', material))?.deleted).toBe(true);
    expect(await a.store.listFailed()).toEqual([]);
  });

  it('una versión de protocolo no soportada detiene la sincronización sin perder el outbox', async () => {
    const a = await newClient();
    await a.engine.create('material', id('mat'), materialFields({ name: 'Versión vieja' }));
    const response = await SELF.fetch(`${BASE_URL}/api/v1/push`, {
      method: 'POST',
      headers: { authorization: `Device ${a.link.credential}`, 'content-type': 'application/json' },
      body: JSON.stringify({ protocolVersion: 0, epoch: a.link.epoch, ops: [] }),
    });
    expect(response.status).toBe(426);
    a.transport.tamper = (request) => ({ ...request, protocolVersion: 0 });
    const report = await a.engine.sync();
    expect(report).toMatchObject({ state: 'update_required', pending: 1 });
  });
});
