import { describe, expect, it } from 'vitest';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { planShiftEdit, planZoneRemove, readDeliveryRules, type DeliveryOp } from '../../shared/src/domain/delivery';
import {
  answerDeliveryQuestion,
  DELIVERY_OPS_META,
  readDeliveryQuestions,
  rebaseDeliveryConflicts,
  saveDeliveryOps,
} from '../../shared/src/protocol/delivery-sync';
import { PROTOCOL_VERSION, type Operation, type PushResponse } from '../../shared/src/protocol/types';
import { newClient, serverRecord, type TestClient } from './helpers';

// Fictitious shop rules: the seeded shifts (t1, t1-lunes, t2 «Turno 2» 15:00 a 18:00).
const today = '2026-12-11';
const readLocal = (client: TestClient) => client.store.getRecord('setting', SETTING_ID);
const rulesOf = async (client: TestClient) => readDeliveryRules((await readLocal(client))!.fields);

async function device() {
  const client = await newClient();
  await client.engine.sync();
  return client;
}

async function endOfTurno2(client: TestClient, end: string): Promise<DeliveryOp[]> {
  return planShiftEdit(await rulesOf(client), 't2', { label: 'Turno 2', start: '15:00', end }, 0, () => 'sin-uso').ops;
}

/** One pass as the app does it: sync, apply the stale delivery writes again on the list that won, sync again. */
async function syncAndRebase(client: TestClient) {
  const report = await client.engine.sync();
  const rebase = await rebaseDeliveryConflicts(client, today);
  if (rebase.rebased) await client.engine.sync();
  return { report, rebase };
}

describe('turnos, fechas y zonas con baseRevision (P-11, #95)', () => {
  it('el Worker exige baseRevision para turnos, zonas y fechas sin envío, como para los precios', async () => {
    const client = await device();
    const current = (await readLocal(client))!;
    const op: Operation = {
      opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity: 'setting', entityId: SETTING_ID, kind: 'update',
      protocolVersion: PROTOCOL_VERSION, fields: { noDeliveryDates: JSON.stringify(['2026-12-25']) },
    };
    const response = await client.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch, ops: [op] });
    expect((response.body as PushResponse).results[0]).toMatchObject({ status: 'invalid', reason: 'missing_revision' });
    const stale = { ...op, opId: crypto.randomUUID(), baseRevision: current.revision - 1 };
    const conflict = await client.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch, ops: [stale] });
    expect((conflict.body as PushResponse).results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect((await serverRecord('setting', SETTING_ID))?.revision).toBe(current.revision);
  });

  it('otros guardados de ajustes siguen sin baseRevision, y la escritura de turnos lo lleva', async () => {
    const client = await device();
    const before = (await readLocal(client))!.revision;
    const op = (await saveDeliveryOps(client, await endOfTurno2(client, '19:00'), today)).op;
    expect(op).toMatchObject({ baseRevision: before });
    expect(op?.fields).not.toHaveProperty('zones');
    const rules = await client.engine.update('setting', SETTING_ID, { quoteValidDays: 9 });
    expect(rules.baseRevision).toBeUndefined();
    expect(await client.engine.sync()).toMatchObject({ state: 'synced', pushed: 2, conflicts: 0 });
  });

  it('dos teléfonos cambian filas distintas: el segundo reaplica su operación sobre la lista nueva y entran las dos, sin preguntar', async () => {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(first, await endOfTurno2(first, '19:30'), today);
    await saveDeliveryOps(second, [{ kind: 'date-add', date: '2026-12-25' }, { kind: 'zone-add', zone: { id: 'centro', name: 'Zona Centro', suggestedCents: 6000 }, index: 0 }], today);
    expect(await first.engine.sync()).toMatchObject({ pushed: 1, conflicts: 0 });
    const { report, rebase } = await syncAndRebase(second);
    expect(report).toMatchObject({ conflicts: 1 });
    expect(rebase).toEqual({ rebased: 1, questions: 0 });
    expect(await second.store.listConflicts()).toEqual([]);
    expect(await second.store.listPending()).toEqual([]);
    await first.engine.sync();
    for (const client of [first, second]) {
      const rules = await rulesOf(client);
      expect(rules.shifts.find(({ id }) => id === 't2')).toMatchObject({ end: '19:30' });
      expect(rules.noDeliveryDates).toContain('2026-12-25');
      expect(rules.zones).toContainEqual({ id: 'centro', name: 'Zona Centro', suggestedCents: 6000 });
    }
    expect((await readLocal(first))?.fields).toEqual((await readLocal(second))?.fields);
  });

  it('los dos cambian las horas del mismo turno: queda la del otro teléfono y se pregunta; «Usar la mía» la escribe encima', async () => {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(first, await endOfTurno2(first, '19:00'), today);
    await saveDeliveryOps(second, await endOfTurno2(second, '20:00'), today);
    await first.engine.sync();
    const { rebase } = await syncAndRebase(second);
    expect(rebase).toEqual({ rebased: 0, questions: 1 });
    expect((await rulesOf(second)).shifts.find(({ id }) => id === 't2')).toMatchObject({ end: '19:00' });
    const [question] = await readDeliveryQuestions(second.store);
    expect(question?.conflict).toMatchObject({ kind: 'changed', label: 'Turno 2', theirs: { end: '19:00' }, mine: { end: '20:00' } });
    await answerDeliveryQuestion(second, 0, 'mine', today);
    expect(await readDeliveryQuestions(second.store)).toEqual([]);
    await second.engine.sync();
    await first.engine.sync();
    expect((await rulesOf(first)).shifts.find(({ id }) => id === 't2')).toMatchObject({ end: '20:00' });
  });

  it('«Conservar la otra» no escribe nada', async () => {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(first, await endOfTurno2(first, '18:30'), today);
    await saveDeliveryOps(second, await endOfTurno2(second, '21:00'), today);
    await first.engine.sync();
    await syncAndRebase(second);
    const revision = (await serverRecord('setting', SETTING_ID))?.revision;
    await answerDeliveryQuestion(second, 0, 'theirs', today);
    expect(await second.store.listPending()).toEqual([]);
    expect(await readDeliveryQuestions(second.store)).toEqual([]);
    expect((await serverRecord('setting', SETTING_ID))?.revision).toBe(revision);
  });

  it('el otro teléfono quitó la zona que este cambiaba: se pregunta y «Volver a ponerla» la devuelve con el cambio', async () => {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(first, [{ kind: 'zone-add', zone: { id: 'sur', name: 'Zona Sur', suggestedCents: 8000 }, index: 0 }], today);
    await first.engine.sync();
    await second.engine.sync();
    await saveDeliveryOps(first, [planZoneRemove(await rulesOf(first), 'sur').op], today);
    await saveDeliveryOps(second, [{ kind: 'zone-edit', id: 'sur', to: { name: 'Zona Sur', suggestedCents: 9000 }, was: { name: 'Zona Sur', suggestedCents: 8000 } }], today);
    await first.engine.sync();
    const { rebase } = await syncAndRebase(second);
    expect(rebase.questions).toBe(1);
    const [question] = await readDeliveryQuestions(second.store);
    expect(question).toMatchObject({ conflict: { kind: 'removed', id: 'sur' }, restore: { kind: 'zone-restore', zone: { id: 'sur', suggestedCents: 9000 } } });
    await answerDeliveryQuestion(second, 0, 'mine', today);
    await second.engine.sync();
    await first.engine.sync();
    expect((await rulesOf(first)).zones).toContainEqual({ id: 'sur', name: 'Zona Sur', suggestedCents: 9000 });
  });
});

describe('revisión en la nube de #95: reaplicar con la operación de cada escritura', () => {
  it('M1: apagar, encender y volver a apagar el lunes sin red deja el lunes apagado en los dos teléfonos y ningún conflicto suelto', async () => {
    const first = await device();
    const second = await device();
    // El otro teléfono guarda cualquier cosa de turnos, zonas o fechas: sube la revisión.
    expect((await saveDeliveryOps(first, [{ kind: 'date-add', date: '2026-12-24' }], today)).op).not.toBeNull();
    await first.engine.sync();
    // Este teléfono, antes de sincronizar: dos escrituras con el mismo parche (lunes apagado) y una en medio.
    await saveDeliveryOps(second, [{ kind: 'shift-day', id: 't2', day: 1, on: false }], today);
    await saveDeliveryOps(second, [{ kind: 'shift-day', id: 't2', day: 1, on: true }], today);
    await saveDeliveryOps(second, [{ kind: 'shift-day', id: 't2', day: 1, on: false }], today);
    expect((await rulesOf(second)).shifts.find(({ id }) => id === 't2')?.weekdays).not.toContain(1);
    const { report } = await syncAndRebase(second);
    expect(report.conflicts).toBe(3);
    await first.engine.sync();
    expect((await rulesOf(first)).shifts.find(({ id }) => id === 't2')?.weekdays).not.toContain(1);
    expect((await rulesOf(second)).shifts.find(({ id }) => id === 't2')?.weekdays).not.toContain(1);
    expect((await rulesOf(first)).noDeliveryDates).toContain('2026-12-24');
    expect(await second.store.listConflicts()).toEqual([]);
    expect(await second.store.listPending()).toEqual([]);
  });

  it('m1: las operaciones guardadas para reaplicar no se acumulan: solo quedan las de escrituras que el Worker no ha aceptado', async () => {
    const client = await device();
    let last: Operation | null = null;
    for (const day of [1, 2, 3, 4, 5]) {
      last = (await saveDeliveryOps(client, [{ kind: 'shift-day', id: 't2', day, on: false }], today)).op;
      await client.engine.sync();
    }
    expect(await client.store.listPending()).toEqual([]);
    // Cada guardado olvida las escrituras ya aceptadas; solo puede quedar la última hasta el siguiente guardado.
    const kept = JSON.parse((await client.store.getMeta(DELIVERY_OPS_META)) ?? '[]') as { opId: string | null }[];
    expect(kept.map(({ opId }) => opId)).toEqual([last!.opId]);
  });
});
