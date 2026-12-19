import { describe, expect, it } from 'vitest';
import {
  defaultDates547,
  encodeDates547,
  readDates547,
  type Annual547,
  type Dates547,
  type Promo547,
} from '../src/domain/dates117';
import { SEED_SETTINGS, SETTING_ID } from '../src/domain/seed';
import {
  answerDeliveryQuestion,
  DELIVERY_OPS_META,
  DELIVERY_QUESTIONS_META,
  MAX_DELIVERY_QUESTIONS,
  readDeliveryNotices,
  readDeliveryQuestions,
  rebaseDeliveryConflicts,
  saveDatesWrite,
  type DeliveryQuestion,
} from '../src/protocol/delivery-sync';
import type { Fields } from '../src/protocol/types';
import { SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';

const FIRST = 2 ** 32;
const today = '2026-12-18';

function offlineTransport(): Transport {
  return {
    async push() {
      throw new Error('offline');
    },
    async pull() {
      throw new Error('offline');
    },
  };
}

async function fixture(dates: Dates547) {
  const store = new MemoryRecordStore();
  let next = 0;
  const engine = new SyncEngine(store, offlineTransport(), { deviceId: 'dev-572', deviceCode: 'D5' }, () => `op-${++next}`);
  await store.applyPullPage(
    [{
      entity: 'setting',
      id: SETTING_ID,
      revision: 1,
      lastOpId: null,
      updatedBy: null,
      seq: 1,
      deleted: false,
      fields: {
        ...SEED_SETTINGS,
        dates117: encodeDates547(dates),
        noDeliveryDates: JSON.stringify([]),
      },
    }],
    {},
  );
  return { store, engine, deps: { store, engine } };
}

async function putQuestions(store: MemoryRecordStore, questions: readonly DeliveryQuestion[]): Promise<void> {
  await store.setMeta({ [DELIVERY_QUESTIONS_META]: JSON.stringify(questions) });
}

const promo = (id: string, name: string, pct = '10'): Promo547 => ({
  id,
  name,
  from: '2026-12-01',
  to: '2026-12-31',
  pct,
});

async function noBaseConflict(theirsFields: Fields, mineFields: Fields) {
  const store = new MemoryRecordStore();
  let next = 0;
  const engine = new SyncEngine(store, offlineTransport(), { deviceId: 'dev-572', deviceCode: 'D5' }, () => `op-${++next}`);
  await store.applyPullPage(
    [{
      entity: 'setting', id: SETTING_ID, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false,
      fields: { ...SEED_SETTINGS, noDeliveryDates: JSON.stringify([]), ...theirsFields },
    }],
    {},
  );
  const deps = { store, engine };
  await saveDatesWrite(deps, mineFields);
  const pending = (await store.listPending()).find(({ op }) => op.entity === 'setting')!;
  const local = (await store.getRecord('setting', SETTING_ID))!;
  const remote = {
    ...local, revision: local.revision + 1, seq: local.seq + 1,
    fields: { ...local.fields, ...theirsFields },
  };
  await store.applyPushResults({
    removeOpIds: [pending.op.opId], records: [remote], failed: [],
    conflicts: [{ opId: pending.op.opId, op: pending.op, current: remote }],
  });
  const saved = JSON.parse((await store.getMeta(DELIVERY_OPS_META)) ?? '[]') as { base?: Fields }[];
  delete saved[0]!.base;
  await store.setMeta({ [DELIVERY_OPS_META]: JSON.stringify(saved) });
  return { store, deps };
}

describe('#572 preguntas de fechas sin escribir el JSON completo sobre lo ajeno', () => {
  it('cola vieja sin base: si el otro editó la misma fila, pregunta por fila y no escribe', async () => {
    const base = defaultDates547();
    const theirs = { ...base, promos: [promo('promo-p', 'Promo P', '20')] };
    const mine = { ...base, promos: [promo('promo-p', 'Promo P', '30')] };
    const { store, deps } = await noBaseConflict(
      { dates117: encodeDates547(theirs) },
      { dates117: encodeDates547(mine) },
    );

    expect(await rebaseDeliveryConflicts(deps, today)).toEqual({ rebased: 0, questions: 1 });
    const questions = await readDeliveryQuestions(store);
    expect(questions).toHaveLength(1);
    expect(questions[0]!.conflict).toMatchObject({
      kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-p', theirs: promo('promo-p', 'Promo P', '20'),
      mine: promo('promo-p', 'Promo P', '30'),
    });
    expect(await store.listPending()).toEqual([]);
    const record = await store.getRecord('setting', SETTING_ID);
    expect(readDates547(record!.fields.dates117)!.promos[0]!.pct).toBe('20');
  });

  it('cola vieja sin base: si el otro borró la fila, pregunta y no la revive', async () => {
    const base = defaultDates547();
    const theirs = base;
    const mine = { ...base, promos: [promo('promo-p', 'Promo P', '20')] };
    const { store, deps } = await noBaseConflict(
      { dates117: encodeDates547(theirs) },
      { dates117: encodeDates547(mine) },
    );

    expect(await rebaseDeliveryConflicts(deps, today)).toEqual({ rebased: 0, questions: 1 });
    const [question] = await readDeliveryQuestions(store);
    expect(question!.conflict).toMatchObject({
      kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-p', theirs: null,
    });
    expect(await store.listPending()).toEqual([]);
    const record = await store.getRecord('setting', SETTING_ID);
    expect(readDates547(record!.fields.dates117)!.promos).toEqual([]);
  });

  it('cola vieja sin base: si enabled es distinto, pregunta por enabled y no lo cambia', async () => {
    const base = defaultDates547();
    const theirs = { ...base, enabled: false };
    const mine = { ...base, enabled: true };
    const { store, deps } = await noBaseConflict(
      { dates117: encodeDates547(theirs) },
      { dates117: encodeDates547(mine) },
    );

    expect(await rebaseDeliveryConflicts(deps, today)).toEqual({ rebased: 0, questions: 1 });
    const [question] = await readDeliveryQuestions(store);
    expect(question!.conflict).toMatchObject({
      kind: 'dates', field: 'dates117', list: 'enabled', id: 'enabled', theirs: false, mine: true,
    });
    expect(await store.listPending()).toEqual([]);
    const record = await store.getRecord('setting', SETTING_ID);
    expect(readDates547(record!.fields.dates117)!.enabled).toBe(false);
  });

  it('cola vieja sin base: días distintos se preguntan uno por uno sin revivir los borrados', async () => {
    const { store, deps } = await noBaseConflict(
      { noDeliveryDates: JSON.stringify(['2026-12-24', '2026-12-26']) },
      { noDeliveryDates: JSON.stringify(['2026-12-24', '2026-12-25']) },
    );

    expect(await rebaseDeliveryConflicts(deps, today)).toEqual({ rebased: 0, questions: 2 });
    const questions = await readDeliveryQuestions(store);
    const conflictId = (conflict: DeliveryQuestion['conflict']): string => conflict.kind === 'full' ? '' : conflict.id;
    expect(questions.map((question) => question.conflict).sort((a, b) => conflictId(a).localeCompare(conflictId(b))))
      .toMatchObject([
        { kind: 'dates', field: 'noDeliveryDates', id: '2026-12-25', theirs: false, mine: true },
        { kind: 'dates', field: 'noDeliveryDates', id: '2026-12-26', theirs: true, mine: false },
      ]);
    expect(await store.listPending()).toEqual([]);
  });

  it('cola vieja sin base: las altas de cada teléfono quedan como preguntas, sin fusionarse solas', async () => {
    const base = defaultDates547();
    const theirs = { ...base, promos: [promo('promo-nueva', 'Promo nueva')] };
    const mine = { ...base, promos: [promo('promo-vieja', 'Promo vieja')] };
    const { store, deps } = await noBaseConflict(
      { dates117: encodeDates547(theirs) },
      { dates117: encodeDates547(mine) },
    );

    expect(await rebaseDeliveryConflicts(deps, today)).toEqual({ rebased: 0, questions: 2 });
    const questions = await readDeliveryQuestions(store);
    const conflictId = (conflict: DeliveryQuestion['conflict']): string => conflict.kind === 'full' ? '' : conflict.id;
    expect(questions.map((question) => question.conflict).sort((a, b) => conflictId(a).localeCompare(conflictId(b))))
      .toMatchObject([
        { kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-nueva', theirs: promo('promo-nueva', 'Promo nueva'), mine: null },
        { kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-vieja', theirs: null, mine: promo('promo-vieja', 'Promo vieja') },
      ]);
    expect(await store.listPending()).toEqual([]);
    const record = await store.getRecord('setting', SETTING_ID);
    const current = readDates547(record!.fields.dates117)!;
    expect(current.promos.map((entry) => entry.id)).toEqual(['promo-nueva']);
  });

  it('con 30 fechas propias guardadas rechaza recuperar otra con un aviso claro y sin escribir', async () => {
    const dates = defaultDates547();
    for (let index = 1; index <= 30; index += 1) {
      const entry: Annual547 = {
        id: `custom-${index}`, name: `Fecha propia ${index}`, m: 1, d: index, lead: 7, on: true, custom: true,
      };
      dates.annual.push(entry);
    }
    const { store, deps } = await fixture(dates);
    const question: DeliveryQuestion = {
      id: FIRST + 2,
      conflict: {
        kind: 'dates', field: 'dates117', list: 'annual', id: 'custom-extra', label: 'Fecha extra',
        theirs: null,
        mine: { id: 'custom-extra', name: 'Fecha extra', m: 2, d: 1, lead: 7, on: true, custom: true },
      },
      restore: null,
    };
    await putQuestions(store, [question]);

    await expect(answerDeliveryQuestion(deps, question.id, 'mine', today))
      .rejects.toThrow('Tienes 30 fechas propias; quita una para recuperar esta.');
    expect(await store.listPending()).toEqual([]);
    expect(await readDeliveryQuestions(store)).toHaveLength(1);
  });
});

describe('#572 preguntas viejas de fechas', () => {
  it('caduca cuando la fila cambia', async () => {
    const current = { ...defaultDates547(), promos: [promo('promo-p', 'Promo C', '30')] };
    const { store } = await fixture(current);
    const question: DeliveryQuestion = {
      id: FIRST + 3,
      conflict: {
        kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-p', label: 'Promo P',
        theirs: promo('promo-p', 'Promo B'), mine: promo('promo-p', 'Promo A'),
      },
      restore: null,
    };
    await putQuestions(store, [question]);
    expect(await readDeliveryQuestions(store)).toEqual([]);
  });

  it('caduca cuando la fila desaparece y «Usar la mía» no la revive', async () => {
    const { store, deps } = await fixture(defaultDates547());
    const question: DeliveryQuestion = {
      id: FIRST + 4,
      conflict: {
        kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-p', label: 'Promo P',
        theirs: promo('promo-p', 'Promo B'), mine: promo('promo-p', 'Promo A'),
      },
      restore: null,
    };
    await putQuestions(store, [question]);
    expect(await readDeliveryQuestions(store)).toEqual([]);

    await answerDeliveryQuestion(deps, question.id, 'mine', today);
    expect(await store.listPending()).toEqual([]);
    const record = await store.getRecord('setting', SETTING_ID);
    expect(readDates547(record!.fields.dates117)!.promos).toEqual([]);
  });

  it('conserva las 20 preguntas más nuevas de cada lista', async () => {
    const { store } = await fixture(defaultDates547());
    const questions: DeliveryQuestion[] = Array.from({ length: 25 }, (_, index) => ({
      id: FIRST + 100 + index,
      conflict: { kind: 'full', op: { kind: 'date-add', date: '2027-01-01' }, list: 'noDeliveryDates' },
      restore: null,
    }));
    const shiftOp = { kind: 'shift-add' as const, shift: { id: 'nuevo', label: 'Nuevo', start: '10:00', end: '12:00', weekdays: [1] }, index: 0 };
    const zoneOp = { kind: 'zone-add' as const, zone: { id: 'zona', name: 'Zona', suggestedCents: 9000 }, index: 0 };
    const removedShift = { kind: 'removed' as const, op: { kind: 'shift-remove' as const, id: 'turno', label: 'Turno' }, id: 'turno', label: 'Turno' };
    const removedZone = { kind: 'removed' as const, op: zoneOp, id: 'zona', label: 'Zona' };
    const mixed: DeliveryQuestion[] = [
      ...questions,
      ...Array.from({ length: 25 }, (_, index) => ({
        id: FIRST + 200 + index,
        conflict: { kind: 'full' as const, op: shiftOp, list: 'shifts' as const },
        restore: null,
      })),
      ...Array.from({ length: 25 }, (_, index) => ({
        id: FIRST + 300 + index,
        conflict: { kind: 'full' as const, op: zoneOp, list: 'zones' as const },
        restore: null,
      })),
      ...Array.from({ length: 25 }, (_, index) => ({
        id: FIRST + 400 + index,
        conflict: { ...removedShift, op: { ...removedShift.op, id: `turno-${index}`, label: `Turno ${index}` }, id: `turno-${index}`, label: `Turno ${index}` },
        restore: null,
      })),
      ...Array.from({ length: 25 }, (_, index) => ({
        id: FIRST + 500 + index,
        conflict: { ...removedZone, op: { ...zoneOp, id: `zona-${index}`, zone: { ...zoneOp.zone, id: `zona-${index}`, name: `Zona ${index}` } }, id: `zona-${index}`, label: `Zona ${index}` },
        restore: null,
      })),
    ];
    await putQuestions(store, mixed);
    const read = await readDeliveryQuestions(store);
    expect(read).toHaveLength(MAX_DELIVERY_QUESTIONS * 3);
    expect(read.filter((entry) => entry.conflict.kind === 'full' && entry.conflict.list === 'noDeliveryDates')).toHaveLength(MAX_DELIVERY_QUESTIONS);
    // Full-list questions and per-row questions of the same list share its cap; the newest of each are kept.
    expect(read.filter((entry) => entry.conflict.kind === 'removed' && entry.conflict.id.startsWith('turno-'))).toHaveLength(MAX_DELIVERY_QUESTIONS);
    expect(read.filter((entry) => entry.conflict.kind === 'removed' && entry.conflict.id.startsWith('zona-'))).toHaveLength(MAX_DELIVERY_QUESTIONS);
    expect(read.some((entry) => entry.conflict.kind === 'removed' && entry.conflict.id === 'turno-0')).toBe(false);
    expect(read.some((entry) => entry.conflict.kind === 'removed' && entry.conflict.id === 'zona-0')).toBe(false);
    expect(read.some((entry) => entry.conflict.kind === 'full' && entry.conflict.list === 'shifts')).toBe(false);
    expect(read.some((entry) => entry.conflict.kind === 'full' && entry.conflict.list === 'zones')).toBe(false);
  });

  it('una pregunta de campo completo no caduca con cambios propios ni al quitar una fila', async () => {
    const theirs = { ...defaultDates547(), promos: [promo('promo-b', 'Promo B', '20')] };
    const mine = { ...defaultDates547(), promos: [promo('promo-b', 'Promo B', '30')] };
    const theirsRaw = encodeDates547(theirs);
    const mineRaw = encodeDates547(mine);
    const { store, engine } = await fixture(theirs);
    const question: DeliveryQuestion = {
      id: FIRST + 400,
      conflict: {
        kind: 'dates', field: 'dates117', id: 'dates117', label: 'Fechas',
        theirs: theirsRaw, mine: mineRaw,
      },
      restore: null,
      fields: { dates117: mineRaw },
    };
    await putQuestions(store, [question]);

    await engine.update('setting', SETTING_ID, { dates117: encodeDates547(defaultDates547()) });
    expect((await readDeliveryQuestions(store)).map((entry) => entry.id)).toEqual([question.id]);
  });

  it('una pregunta de campo completo no caduca al quitar un día sin envío', async () => {
    const { store, engine } = await fixture(defaultDates547());
    const record = (await store.getRecord('setting', SETTING_ID))!;
    await engine.update('setting', SETTING_ID, { noDeliveryDates: JSON.stringify(['2026-12-24', '2026-12-25']) });
    const current = (await store.getRecord('setting', SETTING_ID))!;
    const question: DeliveryQuestion = {
      id: FIRST + 401,
      conflict: {
        kind: 'dates', field: 'noDeliveryDates', id: 'noDeliveryDates', label: 'Días sin envío',
        theirs: JSON.stringify(['2026-12-24', '2026-12-25']), mine: JSON.stringify(['2026-12-24']),
      },
      restore: null,
    };
    await putQuestions(store, [question]);
    await engine.update('setting', SETTING_ID, { noDeliveryDates: JSON.stringify(['2026-12-25']) });
    expect((await readDeliveryQuestions(store)).map((entry) => entry.id)).toEqual([question.id]);
    expect(record.revision).toBe(1);
    expect(current.revision).toBe(1);
  });

  it('una pregunta de campo completo caduca cuando cambia la versión del otro teléfono', async () => {
    const theirs = { ...defaultDates547(), promos: [promo('promo-b', 'Promo B', '20')] };
    const theirsRaw = encodeDates547(theirs);
    const mineRaw = encodeDates547({ ...defaultDates547(), promos: [promo('promo-b', 'Promo B', '30')] });
    const { store } = await fixture(theirs);
    const question: DeliveryQuestion = {
      id: FIRST + 402,
      conflict: {
        kind: 'dates', field: 'dates117', id: 'dates117', label: 'Fechas',
        theirs: theirsRaw, mine: mineRaw,
      },
      restore: null,
      fields: { dates117: mineRaw },
    };
    await putQuestions(store, [question]);
    const record = (await store.getRecord('setting', SETTING_ID))!;
    const other = { ...defaultDates547(), promos: [promo('promo-b', 'Promo B', '40')] };
    await store.applyPullPage(
      [{ ...record, revision: record.revision + 1, seq: record.seq + 1, fields: { ...record.fields, dates117: encodeDates547(other) } }],
      {},
    );
    expect(await readDeliveryQuestions(store)).toEqual([]);
  });

  it('al pasar el límite no crea una pregunta de campo completo sino la de lista llena', async () => {
    const base = defaultDates547();
    for (let index = 1; index <= 29; index += 1) {
      base.annual.push({
        id: `custom-${index}`, name: `Propia ${index}`, m: 1, d: index, lead: 7, on: true, custom: true,
      });
    }
    const theirs = { ...base, annual: [...base.annual, { id: 'custom-theirs', name: 'Ajena', m: 2, d: 1, lead: 7, on: true, custom: true }] };
    const mine = { ...base, annual: [...base.annual, { id: 'custom-mine', name: 'Mía', m: 2, d: 2, lead: 7, on: true, custom: true }] };
    const store = new MemoryRecordStore();
    let next = 0;
    const engine = new SyncEngine(store, offlineTransport(), { deviceId: 'dev-572', deviceCode: 'D5' }, () => `op-${++next}`);
    await store.applyPullPage(
      [{
        entity: 'setting', id: SETTING_ID, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false,
        fields: { ...SEED_SETTINGS, dates117: encodeDates547(base), noDeliveryDates: JSON.stringify([]) },
      }],
      {},
    );
    const deps = { store, engine };
    await saveDatesWrite(deps, { dates117: encodeDates547(mine) });
    const pending = (await store.listPending()).find(({ op }) => op.entity === 'setting')!;
    const local = (await store.getRecord('setting', SETTING_ID))!;
    const remote = {
      ...local, revision: local.revision + 1, seq: local.seq + 1,
      fields: { ...local.fields, dates117: encodeDates547(theirs) },
    };
    await store.applyPushResults({
      removeOpIds: [pending.op.opId], records: [remote], failed: [],
      conflicts: [{ opId: pending.op.opId, op: pending.op, current: remote }],
    });

    expect(await rebaseDeliveryConflicts(deps, today)).toEqual({ rebased: 0, questions: 1 });
    const [question] = await readDeliveryQuestions(store);
    expect(question!.conflict).toMatchObject({ kind: 'full', list: 'annual' });
    expect(await store.listPending()).toEqual([]);
  });
});

describe('#572 la lista llena guarda lo que cabe y deja huella', () => {
  it('guarda todos los días que caben y nombra los que no cupieron', async () => {
    const day = (index: number): string => new Date(Date.UTC(2027, 0, 1 + index)).toISOString().slice(0, 10);
    const theirsDays = Array.from({ length: 58 }, (_, index) => day(index));
    const mineDays = [day(59), day(60), day(61), day(62)];
    const store = new MemoryRecordStore();
    let next = 0;
    const engine = new SyncEngine(store, offlineTransport(), { deviceId: 'dev-572', deviceCode: 'D5' }, () => `op-${++next}`);
    await store.applyPullPage(
      [{
        entity: 'setting', id: SETTING_ID, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false,
        fields: { ...SEED_SETTINGS, dates117: encodeDates547(defaultDates547()), noDeliveryDates: JSON.stringify([]) },
      }],
      {},
    );
    const deps = { store, engine };
    await saveDatesWrite(deps, { noDeliveryDates: JSON.stringify(mineDays) });
    const pending = (await store.listPending()).find(({ op }) => op.entity === 'setting')!;
    const local = (await store.getRecord('setting', SETTING_ID))!;
    const remote = {
      ...local, revision: local.revision + 1, seq: local.seq + 1,
      fields: { ...local.fields, noDeliveryDates: JSON.stringify(theirsDays) },
    };
    await store.applyPushResults({
      removeOpIds: [pending.op.opId], records: [remote], failed: [],
      conflicts: [{ opId: pending.op.opId, op: pending.op, current: remote }],
    });

    expect(await rebaseDeliveryConflicts(deps, today)).toEqual({ rebased: 1, questions: 1 });
    const saved = await store.listPending();
    expect(saved).toHaveLength(1);
    const written = JSON.parse(String(saved[0]!.op.fields.noDeliveryDates)) as string[];
    expect(written).toHaveLength(60);
    expect(written).toContain(day(59));
    expect(written).toContain(day(60));
    expect(written).not.toContain(day(61));
    expect(written).not.toContain(day(62));
    const [question] = await readDeliveryQuestions(store);
    expect(question!.conflict).toMatchObject({
      kind: 'full', list: 'noDeliveryDates', dates: [day(61), day(62)],
    });

    await answerDeliveryQuestion(deps, question!.id, 'theirs', today);
    expect(await readDeliveryQuestions(store)).toEqual([]);
    const notices = await readDeliveryNotices(store);
    expect(notices).toHaveLength(1);
    expect(notices[0]!.conflict).toMatchObject({ kind: 'full', list: 'noDeliveryDates', dates: [day(61), day(62)] });
    expect(await store.listPending()).toHaveLength(1);
  });
});
