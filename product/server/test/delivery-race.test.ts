// Carreras reales del reintento de turnos y zonas (#95, Q1): un pull de verdad entre la lectura y el candado. Vienen de
// la re-revisión de Q1 (nit 2): la prueba del commit simula el guard y nunca replanea sobre la lista nueva.
import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import { planShiftEdit, readDeliveryRules, type DeliveryOp } from '../../shared/src/domain/delivery';
import {
  readDeliveryQuestions,
  rebaseDeliveryConflicts,
  saveDeliveryOps,
} from '../../shared/src/protocol/delivery-sync';
import type { SyncEngine } from '../../shared/src/protocol/index';
import { PROTOCOL_VERSION, type Operation, type PushResponse } from '../../shared/src/protocol/types';
import { newClient, type TestClient } from './helpers';

const today = '2026-12-11';
const readLocal = (client: TestClient) => client.store.getRecord('setting', SETTING_ID);
const rulesOf = async (client: TestClient) => readDeliveryRules((await readLocal(client))!.fields);

async function device() {
  const client = await newClient();
  await client.engine.sync();
  return client;
}

async function seededDevice(): Promise<TestClient> {
  const client = await device();
  const op: Operation = {
    opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity: 'setting', entityId: SETTING_ID, kind: 'update',
    protocolVersion: PROTOCOL_VERSION, baseRevision: (await readLocal(client))!.revision,
    fields: { shifts: SEED_SETTINGS.shifts as string, zones: JSON.stringify([]) },
  };
  const response = await client.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch, ops: [op] });
  expect((response.body as PushResponse).results[0]).toMatchObject({ status: 'applied' });
  await client.engine.sync();
  return client;
}

async function endOfTurno2(client: TestClient, end: string): Promise<DeliveryOp[]> {
  return planShiftEdit(await rulesOf(client), 't2', { label: 'Turno 2', start: '15:00', end }, 0, () => 'sin-uso').ops;
}

/**
 * Carrera real (no simulada en el guard): la primera vez que el reintento llama a `engine.update`, antes del candado, el
 * otro teléfono guarda y este teléfono hace un pull de verdad. El registro local cambia entre la lectura y el candado.
 */
function realPullBeforeLock(client: TestClient, other: (call: number) => Promise<void>, calls = new Set([1])): SyncEngine {
  let call = 0;
  const engine = Object.create(client.engine) as SyncEngine;
  engine.update = async (...args: Parameters<SyncEngine['update']>) => {
    call += 1;
    if (calls.has(call)) {
      await other(call);
      await client.engine.sync();
    }
    return client.engine.update(...args);
  };
  return engine;
}

describe('reintento de turnos y zonas con una carrera real (#95, Q1)', () => {
  it('T1 carrera real: un pull de verdad entre la lectura y el candado no se come la fecha ni la zona', async () => {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(second, [{ kind: 'date-add', date: '2027-05-03' }], today);
    await saveDeliveryOps(second, [{ kind: 'zone-add', zone: { id: 'q1-real', name: 'Zona ficticia real', suggestedCents: 4000 }, index: 0 }], today);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-05-04' }], today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(2);
    const engine = realPullBeforeLock(second, async () => {
      await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-05-05' }], today);
      await first.engine.sync();
    });
    expect(await rebaseDeliveryConflicts({ store: second.store, engine }, today)).toEqual({ rebased: 2, questions: 0 });
    await second.engine.sync();
    await first.engine.sync();
    expect((await rulesOf(first)).noDeliveryDates).toEqual(expect.arrayContaining(['2027-05-03', '2027-05-04', '2027-05-05']));
    expect((await rulesOf(first)).zones.map(({ id }) => id)).toContain('q1-real');
    expect(await second.store.listConflicts()).toEqual([]);
  });

  it('T2 carrera real que trae el mismo dato: la segunda vuelta pregunta una sola vez y la fecha entra', async () => {
    const first = await seededDevice();
    const second = await device();
    await saveDeliveryOps(second, [...await endOfTurno2(second, '19:00'), { kind: 'date-add', date: '2027-05-06' }], today);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-05-07' }], today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(1);
    // Entre la lectura y el candado, el otro teléfono cambia la misma hora de fin.
    const engine = realPullBeforeLock(second, async () => {
      await saveDeliveryOps(first, await endOfTurno2(first, '20:00'), today);
      await first.engine.sync();
    });
    expect(await rebaseDeliveryConflicts({ store: second.store, engine }, today)).toEqual({ rebased: 1, questions: 1 });
    const questions = await readDeliveryQuestions(second.store);
    expect(questions.map(({ conflict }) => conflict.kind)).toEqual(['changed']);
    await second.engine.sync();
    await first.engine.sync();
    expect((await rulesOf(first)).noDeliveryDates).toContain('2027-05-06');
    expect((await rulesOf(first)).shifts.find(({ id }) => id === 't2')).toMatchObject({ end: '20:00' });
  });

  it('T3 la primera vuelta ya pregunta y la lista se mueve bajo el candado: pregunta y cuenta una sola vez', async () => {
    const first = await seededDevice();
    const second = await device();
    await saveDeliveryOps(second, [...await endOfTurno2(second, '19:00'), { kind: 'date-add', date: '2027-05-09' }], today);
    await saveDeliveryOps(first, await endOfTurno2(first, '18:30'), today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(1);
    const engine = realPullBeforeLock(second, async () => {
      await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-05-10' }], today);
      await first.engine.sync();
    });
    expect(await rebaseDeliveryConflicts({ store: second.store, engine }, today)).toEqual({ rebased: 1, questions: 1 });
    expect((await readDeliveryQuestions(second.store)).map(({ conflict }) => conflict.kind)).toEqual(['changed']);
    await second.engine.sync();
    await first.engine.sync();
    expect((await rulesOf(first)).noDeliveryDates).toEqual(expect.arrayContaining(['2027-05-09', '2027-05-10']));
  });
});
