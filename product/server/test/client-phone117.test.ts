import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { countingDb, QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { push } from '../src/sync';
import { clientFields, deviceOf, newClient, serverRecord, type TestClient } from './helpers';

// Camino real de escritura de clientas en Workerd + D1 (#645). Datos ficticios únicamente.
const asOf = Date.parse('2026-11-29T06:00:00Z');
const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

function op(client: TestClient, entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation {
  return {
    opId: crypto.randomUUID(),
    deviceId: client.link.deviceId,
    entity: 'client',
    entityId,
    kind,
    fields,
    protocolVersion: PROTOCOL_VERSION,
    ...extras,
  };
}

async function send(client: TestClient, operation: Operation) {
  const budget = new QueryBudget();
  const { results } = await push(
    { ...env, DB: countingDb(env.DB, budget) } as Env,
    deviceOf(client),
    [operation],
    budget,
    asOf,
  );
  return results[0]!;
}

async function stored(clientId: string) {
  return JSON.parse((await serverRecord('client', clientId))!.fields) as Fields;
}

async function revision(clientId: string) {
  return (await serverRecord('client', clientId))?.revision ?? 0;
}

async function putLegacy(client: TestClient, clientId: string, fields: Fields): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
     VALUES ('client', ?, 1, NULL, ?, (SELECT COALESCE(MAX(seq), 0) + 1 FROM records),
             (SELECT COALESCE(MAX(seq), 0) + 1 FROM records), NULL, ?)`,
  ).bind(clientId, client.link.deviceId, JSON.stringify(fields)).run();
}

function withoutPhone(client: TestClient, patch: Fields = {}): Fields {
  const fields = clientFields(client, patch);
  delete fields.phone;
  return fields;
}

describe('teléfono condicional de clientas en Worker/D1 (#645)', () => {
  it('rechaza crear WhatsApp o Teléfono sin número y guarda los otros cinco canales vacíos', async () => {
    const user = await newClient();
    const whatsapp = id('cli-wa');
    expect(await send(user, op(user, whatsapp, 'create', withoutPhone(user, { channel: 'whatsapp' }))))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:phone:obligatorio' });
    expect(await serverRecord('client', whatsapp)).toBeNull();

    const telefono = id('cli-tel');
    expect(await send(user, op(user, telefono, 'create', withoutPhone(user, { channel: 'telefono' }))))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:phone:obligatorio' });
    expect(await serverRecord('client', telefono)).toBeNull();

    const badPhone = id('cli-bad');
    expect(await send(user, op(user, badPhone, 'create', clientFields(user, { channel: 'whatsapp', phone: '5550000' }))))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:phone:telefono' });
    expect(await serverRecord('client', badPhone)).toBeNull();

    for (const channel of ['instagram', 'visita', 'facebook', 'plataforma', 'otro']) {
      const clientId = id(`cli-${channel}`);
      expect(await send(user, op(user, clientId, 'create', withoutPhone(user, { channel }))))
        .toMatchObject({ status: 'applied' });
      expect(await stored(clientId)).toMatchObject({ channel });
      expect(await stored(clientId)).not.toHaveProperty('phone');
    }
  });

  it('un UPDATE que cambia canal o teléfono se rechaza completo y no deja escritura parcial', async () => {
    const user = await newClient();
    const clientId = id('cli-upd');
    const base = clientFields(user, { name: 'Clienta Ficticia', channel: 'instagram', phone: '+525550002222' });
    delete base.phone;
    expect(await send(user, op(user, clientId, 'create', base))).toMatchObject({ status: 'applied' });
    const before = await stored(clientId);
    const beforeRevision = await revision(clientId);

    const toPhone = await send(user, op(user, clientId, 'update', {
      channel: 'telefono', phone: null, notes: 'No debe guardarse',
    }, { baseRevision: beforeRevision }));
    expect(toPhone).toMatchObject({ status: 'invalid', reason: 'bad_fields:phone:obligatorio' });
    expect(await stored(clientId)).toEqual(before);
    expect(await revision(clientId)).toBe(beforeRevision);

    const toWhatsApp = await send(user, op(user, clientId, 'update', {
      channel: 'whatsapp', phone: null,
    }, { baseRevision: beforeRevision }));
    expect(toWhatsApp).toMatchObject({ status: 'invalid', reason: 'bad_fields:phone:obligatorio' });
    expect(await stored(clientId)).toEqual(before);
    expect(await revision(clientId)).toBe(beforeRevision);

    const valid = await send(user, op(user, clientId, 'update', {
      channel: 'whatsapp', phone: '+525550002222', notes: 'Cambio válido',
    }, { baseRevision: beforeRevision }));
    expect(valid).toMatchObject({ status: 'applied' });
    expect(await stored(clientId)).toMatchObject({
      channel: 'whatsapp', phone: '+525550002222', notes: 'Cambio válido',
    });

    const cleared = await send(user, op(user, clientId, 'update', { phone: null }, { baseRevision: beforeRevision + 1 }));
    expect(cleared).toMatchObject({ status: 'invalid', reason: 'bad_fields:phone:obligatorio' });
    expect(await stored(clientId)).toMatchObject({ channel: 'whatsapp', phone: '+525550002222', notes: 'Cambio válido' });
    expect(await revision(clientId)).toBe(beforeRevision + 1);
  });

  it('una fila legacy WhatsApp sin teléfono se edita en nombre/notas y rechaza canal obligatorio sin número', async () => {
    const user = await newClient();
    const clientId = id('cli-legacy-wa');
    await putLegacy(user, clientId, {
      createdBy: user.link.uid, createdAt: '2025-09-01T18:00:00Z',
      name: 'Clienta WhatsApp heredada', channel: 'whatsapp', notes: 'Ficha anterior',
    });
    expect(await revision(clientId)).toBe(1);

    const renamed = await send(user, op(user, clientId, 'update', { name: 'Clienta WhatsApp heredada editada', notes: 'Nota nueva' }, { baseRevision: 1 }));
    expect(renamed).toMatchObject({ status: 'applied' });
    expect(await stored(clientId)).toEqual({
      createdBy: user.link.uid, createdAt: '2025-09-01T18:00:00Z',
      name: 'Clienta WhatsApp heredada editada', channel: 'whatsapp', notes: 'Nota nueva',
    });

    const changed = await send(user, op(user, clientId, 'update', { channel: 'telefono', notes: 'No guardar' }, { baseRevision: 2 }));
    expect(changed).toMatchObject({ status: 'invalid', reason: 'bad_fields:phone:obligatorio' });
    const afterReject = await stored(clientId);
    expect(afterReject).toMatchObject({ channel: 'whatsapp', notes: 'Nota nueva' });
    expect(await revision(clientId)).toBe(2);
  });

  it('conserva plataforma/legacy sin coerción y permite cambiarlo a un canal opcional sin número', async () => {
    const user = await newClient();
    const clientId = id('cli-legacy-plat');
    await putLegacy(user, clientId, {
      createdBy: user.link.uid, createdAt: '2025-10-01T18:00:00Z',
      name: 'Clienta Plataforma heredada', channel: 'plataforma', notes: null,
    });
    expect(await send(user, op(user, clientId, 'update', { name: 'Clienta Plataforma editada' }, { baseRevision: 1 })))
      .toMatchObject({ status: 'applied' });
    expect(await stored(clientId)).toMatchObject({ channel: 'plataforma', name: 'Clienta Plataforma editada' });
    expect(await stored(clientId)).not.toHaveProperty('phone');

    const toWhatsApp = await send(user, op(user, clientId, 'update', { channel: 'whatsapp' }, { baseRevision: 2 }));
    expect(toWhatsApp).toMatchObject({ status: 'invalid', reason: 'bad_fields:phone:obligatorio' });
    expect(await stored(clientId)).toMatchObject({ channel: 'plataforma' });
    expect(await revision(clientId)).toBe(2);

    const toInstagram = await send(user, op(user, clientId, 'update', { channel: 'instagram' }, { baseRevision: 2 }));
    expect(toInstagram).toMatchObject({ status: 'applied' });
    expect(await stored(clientId)).toMatchObject({ channel: 'instagram' });
    expect(await stored(clientId)).not.toHaveProperty('phone');
  });

  it('dos altas con el mismo teléfono siguen separadas: el Worker no fusiona automáticamente', async () => {
    const user = await newClient();
    const first = id('cli-dup-a');
    const second = id('cli-dup-b');
    const fields = { name: 'Duplicada Ficticia', channel: 'whatsapp', phone: '+525550009999' };
    expect(await send(user, op(user, first, 'create', clientFields(user, fields)))).toMatchObject({ status: 'applied' });
    expect(await send(user, op(user, second, 'create', clientFields(user, { ...fields, name: 'Duplicada Ficticia Dos' }))))
      .toMatchObject({ status: 'applied' });
    expect(await serverRecord('client', first)).not.toBeNull();
    expect(await serverRecord('client', second)).not.toBeNull();
    expect(await stored(first)).toMatchObject({ name: 'Duplicada Ficticia', phone: '+525550009999' });
    expect(await stored(second)).toMatchObject({ name: 'Duplicada Ficticia Dos', phone: '+525550009999' });
    expect(await stored(first)).not.toHaveProperty('mergedInto');
    expect(await stored(second)).not.toHaveProperty('mergedInto');
  });
});
