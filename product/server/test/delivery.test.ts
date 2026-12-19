import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import { encodeDates547, defaultDates547 } from '../../shared/src/domain/dates117';
import {
  deliveryFields, MAX_SHIFTS, planShiftAdd, planShiftEdit, planShiftRemove, planShiftUnreplace, planZoneRemove, readDeliveryRules, type DeliveryOp,
} from '../../shared/src/domain/delivery';
import {
  answerDeliveryQuestion,
  DELIVERY_OPS_META,
  DELIVERY_RETRY_STOPS,
  DeliveryLockMovedError,
  DeliveryRefusedError,
  hasDeliveryRetries,
  readDeliveryQuestions,
  rebaseDeliveryConflicts,
  saveDeliveryOps,
} from '../../shared/src/protocol/delivery-sync';
import { LocalWriteScopeError, SyncEngine } from '../../shared/src/protocol/index';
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

it('#541 shelf117 exige baseRevision y rechaza escritura obsoleta', async () => {
  const first = await device();
  const second = await device();
  const initial = (await readLocal(first))!;
  const canonical = JSON.stringify({ v: 1, modes: [], counts: [[1000, 'rose|tallo', 250]], bought: [] });
  const baseOp: Operation = {
    opId: crypto.randomUUID(), deviceId: first.link.deviceId, entity: 'setting', entityId: SETTING_ID,
    kind: 'update', protocolVersion: PROTOCOL_VERSION, fields: { shelf117: canonical },
  };
  const missing = await first.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: first.link.epoch, ops: [baseOp] });
  expect((missing.body as PushResponse).results[0]).toMatchObject({ status: 'invalid', reason: 'missing_revision' });
  const accepted = await first.transport.push({
    protocolVersion: PROTOCOL_VERSION, epoch: first.link.epoch,
    ops: [{ ...baseOp, opId: crypto.randomUUID(), baseRevision: initial.revision }],
  });
  expect((accepted.body as PushResponse).results[0]).toMatchObject({ status: 'applied' });
  const stored = await serverRecord('setting', SETTING_ID);
  expect(stored?.revision).toBe(initial.revision + 1);
  expect(JSON.parse(stored!.fields)).toMatchObject({ shelf117: canonical });
  const stale = {
    ...baseOp, opId: crypto.randomUUID(), deviceId: second.link.deviceId, baseRevision: initial.revision,
    fields: { shelf117: JSON.stringify({ v: 1, modes: [], counts: [[1000, 'rose|tallo', 999]], bought: [] }) },
  };
  const conflict = await second.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: second.link.epoch, ops: [stale] });
  expect((conflict.body as PushResponse).results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
  const after = await serverRecord('setting', SETTING_ID);
  expect(after?.revision).toBe(initial.revision + 1);
  expect(JSON.parse(after!.fields)).toMatchObject({ shelf117: canonical });
});

it('#547 dates117 exige baseRevision, rechaza contenido inválido y no altera noDeliveryDates', async () => {
  const first = await device();
  const second = await device();
  const initial = (await readLocal(first))!;
  const beforeRemote = JSON.parse((await serverRecord('setting', SETTING_ID))!.fields) as Record<string, unknown>;
  const noDeliveryBefore = beforeRemote.noDeliveryDates;
  const canonical = encodeDates547({ ...defaultDates547(), enabled: true });
  const baseOp: Operation = {
    opId: crypto.randomUUID(), deviceId: first.link.deviceId, entity: 'setting', entityId: SETTING_ID,
    kind: 'update', protocolVersion: PROTOCOL_VERSION, fields: { dates117: canonical },
  };
  const missing = await first.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: first.link.epoch, ops: [baseOp] });
  expect((missing.body as PushResponse).results[0]).toMatchObject({ status: 'invalid', reason: 'missing_revision' });
  const invalid = await first.transport.push({
    protocolVersion: PROTOCOL_VERSION, epoch: first.link.epoch,
    ops: [{ ...baseOp, opId: crypto.randomUUID(), baseRevision: initial.revision, fields: { dates117: '{' } }],
  });
  expect((invalid.body as PushResponse).results[0]).toMatchObject({ status: 'invalid' });
  expect((await serverRecord('setting', SETTING_ID))?.revision).toBe(initial.revision);
  const accepted = await first.transport.push({
    protocolVersion: PROTOCOL_VERSION, epoch: first.link.epoch,
    ops: [{ ...baseOp, opId: crypto.randomUUID(), baseRevision: initial.revision }],
  });
  expect((accepted.body as PushResponse).results[0]).toMatchObject({ status: 'applied' });
  const stored = await serverRecord('setting', SETTING_ID);
  expect(stored?.revision).toBe(initial.revision + 1);
  const storedFields = JSON.parse(stored!.fields) as Record<string, unknown>;
  expect(storedFields).toMatchObject({ dates117: canonical });
  expect(storedFields.noDeliveryDates).toEqual(noDeliveryBefore);
  const stale = {
    ...baseOp, opId: crypto.randomUUID(), deviceId: second.link.deviceId, baseRevision: initial.revision,
    fields: { dates117: encodeDates547({ ...defaultDates547(), enabled: false }) },
  };
  const conflict = await second.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: second.link.epoch, ops: [stale] });
  expect((conflict.body as PushResponse).results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
  const after = await serverRecord('setting', SETTING_ID);
  expect(after?.revision).toBe(initial.revision + 1);
  const afterFields = JSON.parse(after!.fields) as Record<string, unknown>;
  expect(afterFields).toMatchObject({ dates117: canonical });
  expect(afterFields.noDeliveryDates).toEqual(noDeliveryBefore);
});

it('#547 el mismo dispositivo encadena depositPercent → dates117 sin conflicto', async () => {
  const client = await device();
  const initial = (await readLocal(client))!;
  const deposit = await client.engine.update('setting', SETTING_ID, { depositPercent: 40 });
  const datesOp = await client.engine.update('setting', SETTING_ID, {
    dates117: encodeDates547({ ...defaultDates547(), enabled: true }),
  });
  expect(datesOp.baseRevision).toBe(initial.revision);
  expect(datesOp.prevOpId).toBe(deposit.opId);
  expect(await client.engine.sync()).toMatchObject({ state: 'synced', conflicts: 0, failed: 0 });
  expect(await client.store.listConflicts()).toEqual([]);
  expect(await client.store.listPending()).toEqual([]);
  const stored = JSON.parse((await serverRecord('setting', SETTING_ID))!.fields) as Record<string, unknown>;
  expect(stored).toMatchObject({ depositPercent: 40 });
  expect(typeof stored['dates117']).toBe('string');
});

it('#547 rechaza promociones con descuento 0 y 100 por ciento', async () => {
  const client = await device();
  const current = (await readLocal(client))!;
  for (const pct of ['0', '100']) {
    const raw = JSON.stringify({
      ...defaultDates547(),
      promos: [{ id: 'promo-ficticia', name: 'Promo ficticia', from: '2026-12-01', to: '2026-12-31', pct }],
    });
    const op: Operation = {
      opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity: 'setting', entityId: SETTING_ID,
      kind: 'update', protocolVersion: PROTOCOL_VERSION, baseRevision: current.revision,
      fields: { dates117: raw },
    };
    const response = await client.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch, ops: [op] });
    expect((response.body as PushResponse).results[0]).toMatchObject({ status: 'invalid' });
    expect((await serverRecord('setting', SETTING_ID))?.revision).toBe(current.revision);
  }
});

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

describe('segunda re-revisión en la nube de #95: un «Deshacer» reaplicado que ya no cabe no corta el reintento', () => {
  const shownOf = async (client: TestClient) => (await rulesOf(client)).shifts.filter((shift) => !shift.replacedBy).length;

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
    // Y no queda como reintento pendiente: la siguiente sincronización no la vuelve a mandar (re-revisión 4, Q1).
    expect(await hasDeliveryRetries(second.store)).toBe(false);
  });
});

describe('re-revisión 3 en la nube de #95: el reintento no se come las operaciones si el motor ya no escribe (m-C)', () => {
  /** Two writes of the second phone (a date, then a zone) answered `stale_revision` because the first phone won. */
  async function twoStaleWrites(zoneId: string, mine: string, theirs: string) {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(second, [{ kind: 'date-add', date: mine }], today);
    await saveDeliveryOps(second, [{ kind: 'zone-add', zone: { id: zoneId, name: 'Zona Poniente ficticia', suggestedCents: 5500 }, index: 0 }], today);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: theirs }], today);
    await first.engine.sync();
    const report = await second.engine.sync();
    expect(report.conflicts).toBe(2);
    expect(JSON.parse((await second.store.getMeta(DELIVERY_OPS_META))!) as unknown[]).toHaveLength(2);
    return { first, second, dates: [mine, theirs] };
  }

  /** The account change did not finish (COPY_FAILED, no network): the session opens the same store with a new engine. */
  const reopened = (client: TestClient): TestClient => ({
    ...client,
    engine: new SyncEngine(client.store, client.transport, { deviceId: client.link.deviceId, deviceCode: client.link.deviceCode }, () => crypto.randomUUID()),
  });

  async function nextPassLandsBoth(first: TestClient, second: TestClient, dates: string[]) {
    const again = reopened(second);
    expect(await rebaseDeliveryConflicts(again, today)).toEqual({ rebased: 2, questions: 0 });
    await again.engine.sync();
    await first.engine.sync();
    // La fecha de la primera escritura tampoco se pierde: su entrada vuelve al meta.
    expect((await rulesOf(first)).noDeliveryDates).toEqual(expect.arrayContaining(dates));
    expect(await again.store.listConflicts()).toEqual([]);
    expect(await readDeliveryQuestions(again.store)).toEqual([]);
  }

  it('con el motor ya retirado, la pasada lanza el error de alcance y no consume nada; la siguiente reaplica la fecha y la zona', async () => {
    const { first, second, dates } = await twoStaleWrites('rr3-poniente', '2027-02-08', '2027-02-09');
    await second.engine.retire();
    await expect(rebaseDeliveryConflicts(second, today)).rejects.toBeInstanceOf(LocalWriteScopeError);
    expect(JSON.parse((await second.store.getMeta(DELIVERY_OPS_META))!) as unknown[]).toHaveLength(2);
    expect((await second.store.listConflicts())).toHaveLength(2);
    await nextPassLandsBoth(first, second, dates);
    expect((await rulesOf(first)).zones.map(({ id }) => id)).toContain('rr3-poniente');
  });

  it('si el motor se retira a media pasada, la escritura que no se reguardó vuelve al meta y la siguiente pasada la reaplica', async () => {
    const { first, second, dates } = await twoStaleWrites('rr3-poniente-2', '2027-02-10', '2027-02-11');
    // La sesión retira el motor justo cuando el reintento reguarda la primera escritura (un cambio de cuenta, #262).
    const retiring = Object.create(second.engine) as SyncEngine;
    retiring.update = async (...args: Parameters<SyncEngine['update']>) => {
      await second.engine.retire();
      return second.engine.update(...args);
    };
    await expect(rebaseDeliveryConflicts({ store: second.store, engine: retiring }, today)).rejects.toBeInstanceOf(LocalWriteScopeError);
    expect(JSON.parse((await second.store.getMeta(DELIVERY_OPS_META))!) as unknown[]).toHaveLength(2);
    await nextPassLandsBoth(first, second, dates);
    expect((await rulesOf(first)).zones.map(({ id }) => id)).toContain('rr3-poniente-2');
  });

  it('si el motor se retira a media pasada, las preguntas de esa escritura no quedan: la siguiente pasada las hace una sola vez', async () => {
    const first = await seededDevice();
    const second = await device();
    // Una sola escritura: otra hora de fin para «Turno 2» y una fecha sin envío. El otro teléfono cambia la misma hora.
    await saveDeliveryOps(second, [...await endOfTurno2(second, '19:00'), { kind: 'date-add', date: '2027-02-12' }], today);
    await saveDeliveryOps(first, await endOfTurno2(first, '20:00'), today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(1);
    const retiring = Object.create(second.engine) as SyncEngine;
    retiring.update = async (...args: Parameters<SyncEngine['update']>) => {
      await second.engine.retire();
      return second.engine.update(...args);
    };
    await expect(rebaseDeliveryConflicts({ store: second.store, engine: retiring }, today)).rejects.toBeInstanceOf(LocalWriteScopeError);
    expect(await readDeliveryQuestions(second.store)).toEqual([]);
    expect(JSON.parse((await second.store.getMeta(DELIVERY_OPS_META))!) as unknown[]).toHaveLength(1);
    const again = reopened(second);
    expect(await rebaseDeliveryConflicts(again, today)).toEqual({ rebased: 1, questions: 1 });
    expect((await readDeliveryQuestions(again.store)).map(({ conflict }) => conflict.kind)).toHaveLength(1);
    await again.engine.sync();
    await first.engine.sync();
    expect((await rulesOf(first)).noDeliveryDates).toContain('2027-02-12');
    expect((await rulesOf(first)).shifts.find(({ id }) => id === 't2')).toMatchObject({ end: '20:00' });
  });
});

describe('re-revisión 4 en la nube de #95: la lista que se mueve bajo el candado no se come la escritura (Q1)', () => {
  /** Two writes of the second phone (a date, then a zone) answered `stale_revision` because the first phone won. */
  async function twoStaleWrites(zoneId: string, mine: string, theirs: string) {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(second, [{ kind: 'date-add', date: mine }], today);
    await saveDeliveryOps(second, [{ kind: 'zone-add', zone: { id: zoneId, name: 'Zona Sur ficticia', suggestedCents: 4500 }, index: 0 }], today);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: theirs }], today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(2);
    return { first, second, dates: [mine, theirs] };
  }

  /**
   * A pull that lands between the read and the lock: the first `times` locks see one more date without delivery than the
   * read did, as if the other phone's next write had just come in.
   */
  function movingUnderLock(client: TestClient, times: number, extraDate: string): SyncEngine {
    let left = times;
    const moving = Object.create(client.engine) as SyncEngine;
    moving.update = async (entity, id, patch, guard) => client.engine.update(entity, id, patch, (current) => {
      if (left > 0 && guard) {
        left -= 1;
        const rules = readDeliveryRules(current.fields);
        return guard({ ...current, fields: { ...current.fields, noDeliveryDates: JSON.stringify([...rules.noDeliveryDates, extraDate]) } });
      }
      return guard?.(current);
    });
    return moving;
  }

  it('si la lista se mueve una vez bajo el candado, la misma pasada vuelve a planear la escritura y entran la fecha y la zona', async () => {
    const { first, second, dates } = await twoStaleWrites('rr4-sur', '2027-03-08', '2027-03-09');
    const moving = movingUnderLock(second, 1, '2027-03-31');
    expect(await rebaseDeliveryConflicts({ store: second.store, engine: moving }, today)).toEqual({ rebased: 2, questions: 0 });
    await second.engine.sync();
    await first.engine.sync();
    expect((await rulesOf(first)).noDeliveryDates).toEqual(expect.arrayContaining(dates));
    expect((await rulesOf(first)).zones.map(({ id }) => id)).toContain('rr4-sur');
    expect(await second.store.listConflicts()).toEqual([]);
    expect(await hasDeliveryRetries(second.store)).toBe(false);
  });

  it('si la lista no deja de moverse, la pasada para sin consumir nada y la siguiente sincronización lo reintenta', async () => {
    const { first, second, dates } = await twoStaleWrites('rr4-sur-2', '2027-03-10', '2027-03-11');
    const moving = movingUnderLock(second, 99, '2027-03-31');
    await expect(rebaseDeliveryConflicts({ store: second.store, engine: moving }, today)).rejects.toBeInstanceOf(DeliveryLockMovedError);
    expect(JSON.parse((await second.store.getMeta(DELIVERY_OPS_META))!) as unknown[]).toHaveLength(2);
    expect(await second.store.listConflicts()).toHaveLength(2);
    expect(await readDeliveryQuestions(second.store)).toEqual([]);
    // Ningún conflicto nuevo llega, pero la app sabe que hay un reintento pendiente.
    expect((await second.engine.sync()).conflicts).toBe(0);
    expect(await hasDeliveryRetries(second.store)).toBe(true);
    expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 2, questions: 0 });
    await second.engine.sync();
    await first.engine.sync();
    expect((await rulesOf(first)).noDeliveryDates).toEqual(expect.arrayContaining(dates));
    expect((await rulesOf(first)).zones.map(({ id }) => id)).toContain('rr4-sur-2');
    expect(await hasDeliveryRetries(second.store)).toBe(false);
  });

  /** From call `from` on, every lock sees a list the read did not (the reviewer's helper, re-review of Q1). */
  function alwaysMovingFrom(client: TestClient, from: number): SyncEngine {
    let call = 0;
    const moving = Object.create(client.engine) as SyncEngine;
    moving.update = async (entity, id, patch, guard) => {
      call += 1;
      const now = call >= from;
      return client.engine.update(entity, id, patch, (current) => {
        if (!now || !guard) return guard?.(current);
        const rules = readDeliveryRules(current.fields);
        return guard({ ...current, fields: { ...current.fields, noDeliveryDates: JSON.stringify([...rules.noDeliveryDates, '2027-09-30']) } });
      });
    };
    return moving;
  }

  it('m-1 de la re-revisión de Q1: si la pasada para en la segunda escritura, el meta queda en el orden en que se guardó', async () => {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(second, [{ kind: 'date-add', date: '2027-05-13' }], today);
    await saveDeliveryOps(second, [{ kind: 'date-remove', date: '2027-05-13' }], today);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-05-14' }], today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(2);
    await expect(rebaseDeliveryConflicts({ store: second.store, engine: alwaysMovingFrom(second, 2) }, today)).rejects.toThrow();
    const meta = JSON.parse((await second.store.getMeta(DELIVERY_OPS_META))!) as { ops: DeliveryOp[] }[];
    expect(meta.map(({ ops }) => ops[0]!.kind)).toEqual(['date-add', 'date-remove']);
  });

  it('m-1: si la reenviada también choca, la siguiente pasada aplica «agregar» y luego «quitar», y la fecha no vuelve', async () => {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(second, [{ kind: 'date-add', date: '2027-05-15' }], today);
    await saveDeliveryOps(second, [{ kind: 'date-remove', date: '2027-05-15' }], today);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-05-16' }], today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(2);
    await expect(rebaseDeliveryConflicts({ store: second.store, engine: alwaysMovingFrom(second, 2) }, today)).rejects.toThrow();
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-05-17' }], today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(1);
    await rebaseDeliveryConflicts(second, today);
    await second.engine.sync();
    await first.engine.sync();
    expect((await rulesOf(first)).noDeliveryDates).not.toContain('2027-05-15');
    expect((await rulesOf(first)).noDeliveryDates).toEqual(expect.arrayContaining(['2027-05-16', '2027-05-17']));
  });

  it('en pantalla, la lista que se mueve bajo el candado sigue siendo un rechazo con su texto, y no deja entrada en el meta', async () => {
    const client = await device();
    const moving = movingUnderLock(client, 1, '2027-03-31');
    const save = saveDeliveryOps({ store: client.store, engine: moving }, [{ kind: 'date-add', date: '2027-03-12' }], today);
    await expect(save).rejects.toBeInstanceOf(DeliveryRefusedError);
    await expect(save).rejects.toThrow('Los turnos cambiaron mientras guardabas. Vuelve a intentarlo.');
    expect(await client.store.getMeta(DELIVERY_OPS_META)).toBeNull();
  });
});

describe('#549: escalares y filas como dos escrituras sobre la revisión leída', () => {
  it('si la escritura escalar entra y la de filas choca, el estado intermedio vale y la pregunta es solo para la fila', async () => {
    const first = await seededDevice();
    const second = await device();
    const before = (await readLocal(first))!;
    const currentDeposit = typeof before.fields.depositPercent === 'number' ? before.fields.depositPercent : 50;
    const mineDeposit = currentDeposit === 60 ? 61 : 60;

    await first.engine.update('setting', SETTING_ID, { depositPercent: mineDeposit });
    expect(await first.engine.sync()).toMatchObject({ state: 'synced', pending: 0 });
    expect((await readLocal(first))?.fields.depositPercent).toBe(mineDeposit);
    expect((await rulesOf(first)).shifts.find(({ id }) => id === 't2')).toMatchObject({ end: '18:00' });

    await saveDeliveryOps(second, await endOfTurno2(second, '19:00'), today);
    expect(await syncAndRebase(second)).toMatchObject({ rebase: { rebased: 1, questions: 0 } });
    expect((await rulesOf(second)).shifts.find(({ id }) => id === 't2')).toMatchObject({ end: '19:00' });

    // La primera escritura ya quedó; esta segunda se planeó sobre la fila anterior y choca al llegar.
    await saveDeliveryOps(first, await endOfTurno2(first, '20:00'), today);
    const { report, rebase } = await syncAndRebase(first);
    expect(report.conflicts).toBe(1);
    expect(rebase).toEqual({ rebased: 0, questions: 1 });

    const server = await serverRecord('setting', SETTING_ID);
    const fields = JSON.parse(server!.fields) as Record<string, unknown>;
    expect(fields.depositPercent).toBe(mineDeposit);
    expect(readDeliveryRules(fields).shifts.find(({ id }) => id === 't2')).toMatchObject({ end: '19:00' });
    const questions = await readDeliveryQuestions(first.store);
    expect(questions).toHaveLength(1);
    expect(questions[0]?.conflict).toMatchObject({
      kind: 'changed', id: 't2', theirs: { end: '19:00' }, mine: { end: '20:00' },
    });
  });
});

describe('archivo de #95: un guardado que espera al motor no pierde sus operaciones (Q-N1, D-059)', () => {
  /** An engine whose `update` waits for `open` before taking the lock, as when a sync holds it. */
  function waitingEngine(client: TestClient) {
    let open!: () => void;
    const gate = new Promise<void>((resolve) => { open = resolve; });
    const waiting = Object.create(client.engine) as SyncEngine;
    waiting.update = async (...args: Parameters<SyncEngine['update']>) => {
      await gate;
      return client.engine.update(...args);
    };
    return { engine: waiting, open };
  }

  const savedOps = async (client: TestClient) =>
    JSON.parse((await client.store.getMeta(DELIVERY_OPS_META)) ?? '[]') as { opId: string | null; ops: DeliveryOp[] }[];

  it('el reintento en segundo plano no poda la entrada de un guardado que todavía espera el candado', async () => {
    const first = await device();
    const second = await device();
    // Un conflicto vivo hace que el reintento corra y pode el meta.
    await saveDeliveryOps(second, [{ kind: 'date-add', date: '2027-06-01' }], today);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-06-02' }], today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(1);
    const { engine, open } = waitingEngine(second);
    const save = saveDeliveryOps({ store: second.store, engine }, [{ kind: 'zone-add', zone: { id: 'qn1-oriente', name: 'Zona Oriente ficticia', suggestedCents: 7000 }, index: 0 }], today);
    // Espera a que el guardado deje su entrada y quede detrás del candado.
    for (let tries = 0; tries < 50 && (await savedOps(second)).length < 2; tries += 1) await new Promise((resolve) => setTimeout(resolve, 1));
    expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 1, questions: 0 });
    // La poda no la quitó: sigue en el meta, todavía sin opId, mientras espera (revisión independiente, Major 2).
    expect((await savedOps(second)).filter((saved) => saved.opId === null).map((saved) => saved.ops[0]?.kind)).toEqual(['zone-add']);
    open();
    const { op } = await save;
    const entry = (await savedOps(second)).find((saved) => saved.opId === op?.opId);
    expect(entry?.ops.map(({ kind }) => kind)).toEqual(['zone-add']);
    // Y si esa escritura también llega tarde, se reaplica en lugar de quedar como aviso suelto.
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-06-03' }], today);
    await first.engine.sync();
    await syncAndRebase(second);
    await first.engine.sync();
    expect((await rulesOf(first)).zones.map(({ id }) => id)).toContain('qn1-oriente');
    expect((await rulesOf(first)).noDeliveryDates).toEqual(expect.arrayContaining(['2027-06-01', '2027-06-02', '2027-06-03']));
    expect(await second.store.listConflicts()).toEqual([]);
  });

  it('si la entrada se pierde mientras la escritura espera al motor, vuelve con el opId de la escritura', async () => {
    const client = await device();
    const clearing = Object.create(client.engine) as SyncEngine;
    clearing.update = async (...args: Parameters<SyncEngine['update']>) => {
      await client.store.setMeta({ [DELIVERY_OPS_META]: null });
      return client.engine.update(...args);
    };
    const { op } = await saveDeliveryOps({ store: client.store, engine: clearing }, [{ kind: 'date-add', date: '2027-06-04' }], today);
    expect((await savedOps(client)).map((saved) => saved.opId)).toEqual([op?.opId]);
  });
});

describe('archivo de #95: las preguntas no se pisan entre el reintento y una respuesta en pantalla (D-059)', () => {
  async function endOf(client: TestClient, id: string, end: string): Promise<DeliveryOp[]> {
    const row = (await rulesOf(client)).shifts.find((item) => item.id === id)!;
    return planShiftEdit(await rulesOf(client), id, { label: row.label, start: row.start, end }, 0, () => 'sin-uso').ops;
  }

  it('una respuesta que espera al motor no borra la pregunta que el reintento agregó mientras tanto', async () => {
    const first = await seededDevice();
    const second = await device();
    await saveDeliveryOps(first, await endOf(first, 't2', '19:00'), today);
    await saveDeliveryOps(second, await endOf(second, 't2', '20:00'), today);
    await first.engine.sync();
    await second.engine.sync();
    expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 0, questions: 1 });
    await saveDeliveryOps(first, await endOf(first, 't1', '15:00'), today);
    await saveDeliveryOps(second, await endOf(second, 't1', '16:00'), today);
    await first.engine.sync();
    await second.engine.sync();
    let open!: () => void;
    const gate = new Promise<void>((resolve) => { open = resolve; });
    const waiting = Object.create(second.engine) as SyncEngine;
    waiting.update = async (...args: Parameters<SyncEngine['update']>) => {
      await gate;
      return second.engine.update(...args);
    };
    const answer = answerDeliveryQuestion({ store: second.store, engine: waiting }, 0, 'mine', today);
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 0, questions: 1 });
    expect(await second.store.listConflicts()).toEqual([]);
    open();
    await answer;
    const left = await readDeliveryQuestions(second.store);
    expect(left).toHaveLength(1);
    expect(left[0]!.conflict).toMatchObject({ id: 't1' });
  });
  it('un guardado en pantalla que cae entre la lectura del reintento y su escritura no deja la escritura como aviso suelto', async () => {
    const first = await seededDevice();
    const second = await device();
    await saveDeliveryOps(first, await endOf(first, 't1', '15:00'), today);
    await saveDeliveryOps(second, await endOf(second, 't2', '20:00'), today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(1);
    // Justo después de que el reintento saca su entrada del meta, la pantalla quita t2 en este teléfono.
    const setMeta = second.store.setMeta.bind(second.store);
    let fired = false;
    second.store.setMeta = async (entries) => {
      await setMeta(entries);
      if (fired || !(DELIVERY_OPS_META in entries) || !('deliveryQuestions' in entries)) return;
      fired = true;
      const record = (await second.store.getRecord('setting', SETTING_ID))!;
      const rules = readDeliveryRules(record.fields);
      const after = deliveryFields({ ...rules, shifts: rules.shifts.filter((shift) => shift.id !== 't2') }, today);
      const patch = Object.fromEntries(Object.entries(after).filter(([field, value]) => record.fields[field] !== value));
      await second.engine.update('setting', SETTING_ID, patch);
    };
    try {
      expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 0, questions: 1 });
    } finally {
      second.store.setMeta = setMeta;
    }
    expect(fired).toBe(true);
    expect(await second.store.listConflicts()).toEqual([]);
    expect((await readDeliveryQuestions(second.store))[0]!.conflict).toMatchObject({ id: 't2', kind: 'removed' });
    expect(await hasDeliveryRetries(second.store)).toBe(false);
  });
});

describe('archivo de #95: un error que se repite deja de reintentarse solo, con el aviso a la vista (Q-1, D-059)', () => {
  it(`tras ${DELIVERY_RETRY_STOPS} pasadas que paran en la misma escritura, ya no se reintenta sola; el aviso y sus operaciones se quedan`, async () => {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(second, [{ kind: 'date-add', date: '2027-07-01' }], today);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-07-02' }], today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(1);
    // La tienda no puede leer el ajuste: cada pasada para igual (un ajuste que falta o una tienda que falla).
    const getRecord = second.store.getRecord.bind(second.store);
    second.store.getRecord = async () => { throw new Error('tienda sin el ajuste (ficticio)'); };
    const broken = second.store;
    for (let pass = 1; pass <= DELIVERY_RETRY_STOPS; pass += 1) {
      expect(await hasDeliveryRetries(second.store)).toBe(true);
      await expect(rebaseDeliveryConflicts({ store: broken, engine: second.engine }, today)).rejects.toThrow('tienda sin el ajuste');
    }
    expect(await hasDeliveryRetries(second.store)).toBe(false);
    // El aviso de conflicto sigue en «Tu cuenta y este teléfono» y la operación no se borra.
    expect(await second.store.listConflicts()).toHaveLength(1);
    const meta = JSON.parse((await second.store.getMeta(DELIVERY_OPS_META))!) as { ops: DeliveryOp[]; stops: number }[];
    expect(meta).toMatchObject([{ ops: [{ kind: 'date-add', date: '2027-07-01' }], stops: DELIVERY_RETRY_STOPS }]);
    // Una pasada más ya no la toca ni lanza.
    expect(await rebaseDeliveryConflicts({ store: broken, engine: second.engine }, today)).toEqual({ rebased: 0, questions: 0 });
    expect(await second.store.listConflicts()).toHaveLength(1);
    second.store.getRecord = getRecord;
  });

  it('el motor retirado por un cambio de cuenta no cuenta como pasada parada', async () => {
    const first = await device();
    const second = await device();
    await saveDeliveryOps(second, [{ kind: 'date-add', date: '2027-07-03' }], today);
    await saveDeliveryOps(first, [{ kind: 'date-add', date: '2027-07-04' }], today);
    await first.engine.sync();
    expect((await second.engine.sync()).conflicts).toBe(1);
    await second.engine.retire();
    for (let pass = 1; pass <= DELIVERY_RETRY_STOPS + 1; pass += 1) {
      await expect(rebaseDeliveryConflicts(second, today)).rejects.toBeInstanceOf(LocalWriteScopeError);
    }
    expect(await hasDeliveryRetries(second.store)).toBe(true);
  });
});
