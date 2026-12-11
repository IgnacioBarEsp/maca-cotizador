import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import {
  MAX_SHIFTS, planShiftAdd, planShiftEdit, planShiftRemove, planShiftUnreplace, planZoneRemove, readDeliveryRules, type DeliveryOp,
} from '../../shared/src/domain/delivery';
import {
  answerDeliveryQuestion,
  DELIVERY_OPS_META,
  readDeliveryQuestions,
  rebaseDeliveryConflicts,
  saveDeliveryOps,
} from '../../shared/src/protocol/delivery-sync';
import { SyncEngine } from '../../shared/src/protocol/index';
import type { Conflict } from '../../shared/src/protocol/store';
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

/**
 * A phone whose store lists its conflicts in another order than they were written, as IndexedDB does (by `opId`, a
 * random UUID in the app), and whose next opIds are taken from `ids` (re-review of #95, N1).
 */
async function deviceListing(order: (conflicts: Conflict[]) => Conflict[], ids: string[]): Promise<TestClient> {
  const base = await newClient();
  const list = base.store.listConflicts.bind(base.store);
  base.store.listConflicts = async () => order(await list());
  const engine = new SyncEngine(base.store, base.transport, { deviceId: base.link.deviceId, deviceCode: base.link.deviceCode },
    () => ids.shift() ?? crypto.randomUUID());
  const client: TestClient = { ...base, engine };
  await client.engine.sync();
  return client;
}

const byOpId = (conflicts: Conflict[]) => [...conflicts].sort((a, b) => a.opId.localeCompare(b.opId));
const reversed = (conflicts: Conflict[]) => [...conflicts].reverse();

describe('re-revisión en la nube de #95: reaplicar en el orden en que se guardó, liste como liste la tienda', () => {
  it('N1: apagar, encender y volver a apagar el sábado deja el sábado apagado aunque la tienda liste los conflictos por opId, como IndexedDB', async () => {
    const first = await device();
    // UUID al azar en la app: aquí quedan de modo que «encender» sea el último por opId.
    const second = await deviceListing(byOpId, [
      '10000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
    ]);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2026-12-26' }], today);
    await first.engine.sync();
    await saveDeliveryOps(second, [{ kind: 'shift-day', id: 't2', day: 6, on: false }], today);
    await saveDeliveryOps(second, [{ kind: 'shift-day', id: 't2', day: 6, on: true }], today);
    await saveDeliveryOps(second, [{ kind: 'shift-day', id: 't2', day: 6, on: false }], today);
    const { report } = await syncAndRebase(second);
    expect(report.conflicts).toBe(3);
    await first.engine.sync();
    expect((await rulesOf(second)).shifts.find(({ id }) => id === 't2')?.weekdays).not.toContain(6);
    expect((await rulesOf(first)).shifts.find(({ id }) => id === 't2')?.weekdays).not.toContain(6);
    expect(await second.store.listConflicts()).toEqual([]);
  });

  it('N1: renombrar A a B y luego B a C con la tienda listando al revés deja C, sin pregunta falsa', async () => {
    const first = await device();
    const second = await deviceListing(reversed, []);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2026-12-31' }], today);
    await first.engine.sync();
    const t2 = (await rulesOf(second)).shifts.find(({ id }) => id === 't2')!;
    const was = { label: t2.label, start: t2.start, end: t2.end };
    const middle = { ...was, label: 'Tarde de entregas' };
    const last = { ...was, label: 'Tarde larga' };
    await saveDeliveryOps(second, [{ kind: 'shift-edit', id: 't2', to: middle, was }], today);
    await saveDeliveryOps(second, [{ kind: 'shift-edit', id: 't2', to: last, was: middle }], today);
    const { report, rebase } = await syncAndRebase(second);
    expect(report.conflicts).toBe(2);
    expect(rebase.questions).toBe(0);
    await first.engine.sync();
    expect((await rulesOf(second)).shifts.find(({ id }) => id === 't2')?.label).toBe('Tarde larga');
    expect((await rulesOf(first)).shifts.find(({ id }) => id === 't2')?.label).toBe('Tarde larga');
    expect(await readDeliveryQuestions(second.store)).toEqual([]);
  });
});

describe('D-057: el Worker cuenta 10 turnos a la vista; las filas anteriores escondidas solo cuentan en el tope técnico', () => {
  const row = (id: string, start: string, extra: Record<string, unknown> = {}) =>
    ({ id, label: 'Turno ficticio', start, end: '23:00', weekdays: [1, 2, 3], ...extra });
  const shown = (count: number) => Array.from({ length: count }, (_, index) => row(`v${index}`, `${String(index).padStart(2, '0')}:00`));
  const hidden = (count: number) => Array.from({ length: count }, (_, index) =>
    row(`h${index}`, '10:30', { weekdays: [], off: true, replacedBy: index === count - 1 ? 'v0' : `h${index + 1}` }));

  async function pushShifts(client: TestClient, shifts: unknown[]) {
    const current = (await readLocal(client))!;
    const op: Operation = {
      opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity: 'setting', entityId: SETTING_ID, kind: 'update',
      protocolVersion: PROTOCOL_VERSION, baseRevision: current.revision, fields: { shifts: JSON.stringify(shifts) },
    };
    const response = await client.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch, ops: [op] });
    await client.engine.sync();
    return (response.body as PushResponse).results[0];
  }

  it('acepta 10 a la vista con filas anteriores escondidas, y rechaza 11 a la vista o más filas que el tope técnico', async () => {
    const client = await device();
    expect(await pushShifts(client, [...shown(10), ...hidden(5)])).toMatchObject({ status: 'applied' });
    expect(await pushShifts(client, [...shown(11), ...hidden(1)])).toMatchObject({ status: 'invalid' });
    expect(await pushShifts(client, [...shown(3), ...hidden(27)])).toMatchObject({ status: 'applied' });
    expect(await pushShifts(client, [...shown(3), ...hidden(28)])).toMatchObject({ status: 'invalid' });
    expect(readDeliveryRules((await readLocal(client))!.fields).shifts).toHaveLength(30);
  });
});

describe('segunda re-revisión en la nube de #95: un «Deshacer» reaplicado que ya no cabe no corta el reintento', () => {
  const shownOf = async (client: TestClient) => (await rulesOf(client)).shifts.filter((shift) => !shift.replacedBy).length;

  /** The Worker's store is shared by the file: the tests above leave other shifts. Starts again from the seeded ones. */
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

  it('m-N2: el otro teléfono quitó la fila nueva y volvió a 10 turnos; el «Deshacer» se pregunta y la zona guardada después sí entra', async () => {
    const first = await seededDevice();
    // Diez turnos a la vista: los tres del seed y siete ficticios.
    const adds: DeliveryOp[] = [];
    let view = await rulesOf(first);
    for (let index = 0; index < MAX_SHIFTS - 3; index += 1) {
      const op = planShiftAdd(view, 1, { label: `Ficticio ${index}`, start: `0${index}:00`, end: '09:30' }, `f${index}`);
      adds.push(op);
      view = { ...view, shifts: [...view.shifts, (op as Extract<DeliveryOp, { kind: 'shift-add' }>).shift] };
    }
    await saveDeliveryOps(first, adds, today);
    // «Turno 2» tiene pedidos apartados y cambia de horas: la fila anterior queda escondida detrás de «t2-nueva».
    const plan = planShiftEdit(await rulesOf(first), 't2', { label: 'Turno 2', start: '15:00', end: '20:00' }, 2, () => 't2-nueva', 0);
    await saveDeliveryOps(first, plan.ops, today);
    await first.engine.sync();
    expect(await shownOf(first)).toBe(MAX_SHIFTS);
    const second = await device();
    // Este teléfono, sin red: «Deshacer» de las horas (nadie tomó las nuevas) y luego una zona.
    await saveDeliveryOps(first, [planShiftUnreplace('t2', 't2-nueva', 0)], today);
    await saveDeliveryOps(first, [{ kind: 'zone-add', zone: { id: 'oriente', name: 'Zona Oriente', suggestedCents: 7000 }, index: 0 }], today);
    // El otro teléfono quita «t2-nueva», que no tiene pedidos, y agrega otro turno: vuelve a 10 a la vista.
    const removed = planShiftRemove(await rulesOf(second), 't2-nueva', 0).op;
    await saveDeliveryOps(second, [removed], today);
    await saveDeliveryOps(second, [planShiftAdd(await rulesOf(second), 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo')], today);
    await second.engine.sync();
    const { report, rebase } = await syncAndRebase(first);
    expect(report.conflicts).toBe(2);
    expect(rebase).toEqual({ rebased: 1, questions: 1 });
    expect((await readDeliveryQuestions(first.store)).map(({ conflict }) => conflict))
      .toMatchObject([{ kind: 'full', list: 'shifts', op: { kind: 'shift-unreplace' } }]);
    await second.engine.sync();
    for (const client of [first, second]) {
      expect(await shownOf(client)).toBe(MAX_SHIFTS);
      expect((await rulesOf(client)).zones.map(({ id }) => id)).toContain('oriente');
    }
    expect(await first.store.listConflicts()).toEqual([]);
    expect(await first.store.listPending()).toEqual([]);
  });

  it('una escritura reaplicada que el validador rechaza queda como aviso común y las siguientes sí se reaplican', async () => {
    const first = await seededDevice();
    const second = await device();
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2026-12-30' }], today);
    await first.engine.sync();
    // Una escritura cuyas operaciones guardadas dan un turno imposible al reaplicarse (escritas por otra versión).
    const t2 = (await rulesOf(second)).shifts.find(({ id }) => id === 't2')!;
    const was = { label: t2.label, start: t2.start, end: t2.end };
    const bad = (await saveDeliveryOps(second, [{ kind: 'shift-edit', id: 't2', to: { ...was, label: 'Tarde de entregas' }, was }], today)).op!;
    const saved = JSON.parse((await second.store.getMeta(DELIVERY_OPS_META))!) as { opId: string; ops: DeliveryOp[] }[];
    saved.find(({ opId }) => opId === bad.opId)!.ops = [{ kind: 'shift-edit', id: 't2', to: { ...was, start: '20:00', end: '10:00' }, was }];
    await second.store.setMeta({ [DELIVERY_OPS_META]: JSON.stringify(saved) });
    await saveDeliveryOps(second, [{ kind: 'zone-add', zone: { id: 'norte', name: 'Zona Norte', suggestedCents: 6500 }, index: 0 }], today);
    const { report, rebase } = await syncAndRebase(second);
    expect(report.conflicts).toBe(2);
    expect(rebase).toEqual({ rebased: 1, questions: 0 });
    await first.engine.sync();
    expect((await rulesOf(first)).zones.map(({ id }) => id)).toContain('norte');
    expect((await rulesOf(first)).shifts.find(({ id }) => id === 't2')).toMatchObject({ start: '15:00', end: '18:00' });
    // La que no se pudo reaplicar sigue como aviso de conflicto común; no se pierde en silencio.
    expect((await second.store.listConflicts()).map(({ opId }) => opId)).toEqual([bad.opId]);
  });
});
