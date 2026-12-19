import { describe, expect, it } from 'vitest';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { defaultDates547, encodeDates547, readDates547, type Dates547 } from '../../shared/src/domain/dates117';
import {
  answerDeliveryQuestion,
  DELIVERY_OPS_META,
  readDeliveryQuestions,
  rebaseDeliveryConflicts,
  saveDatesWrite,
} from '../../shared/src/protocol/delivery-sync';
import { newClient, type TestClient } from './helpers';

const today = '2026-12-18';

const cloneDates = (dates: Dates547): Dates547 => JSON.parse(JSON.stringify(dates)) as Dates547;

async function device(): Promise<TestClient> {
  const client = await newClient();
  await client.engine.sync();
  return client;
}

async function resetCalendar(client: TestClient): Promise<void> {
  await client.engine.update('setting', SETTING_ID, {
    dates117: encodeDates547(defaultDates547()),
    noDeliveryDates: JSON.stringify([]),
  });
  expect(await client.engine.sync()).toMatchObject({ state: 'synced', conflicts: 0 });
}

async function datesOf(client: TestClient): Promise<Dates547> {
  const record = await client.store.getRecord('setting', SETTING_ID);
  const parsed = readDates547(record?.fields.dates117 ?? undefined);
  if (!parsed) throw new Error('dates117 missing');
  return parsed;
}

async function writeDates(client: TestClient, mutate: (dates: Dates547) => void): Promise<void> {
  const next = cloneDates(await datesOf(client));
  mutate(next);
  await saveDatesWrite(client, { dates117: encodeDates547(next) });
}

describe('#547 calendario entre dos teléfonos', () => {
  it('M1: «Usar la mía» aplica solo la fila en disputa y conserva la promoción que agregó el otro teléfono', async () => {
    const first = await device();
    await resetCalendar(first);
    const second = await device();

    await writeDates(first, (dates) => {
      dates.annual.find((entry) => entry.id === 'navidad')!.lead = 10;
      dates.promos.push({ id: 'promo-z', name: 'Promo Z', from: '2026-12-01', to: '2026-12-31', pct: '15' });
    });
    await first.engine.sync();

    await writeDates(second, (dates) => {
      dates.annual.find((entry) => entry.id === 'navidad')!.lead = 3;
    });
    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 0, questions: 1 });

    const [question] = await readDeliveryQuestions(second.store);
    expect(question?.conflict).toMatchObject({ kind: 'dates', field: 'dates117', list: 'annual', id: 'navidad' });
    await answerDeliveryQuestion(second, question!.id, 'mine', today);
    expect(await readDeliveryQuestions(second.store)).toEqual([]);

    await second.engine.sync();
    await first.engine.sync();
    const merged = await datesOf(first);
    expect(merged.annual.find((entry) => entry.id === 'navidad')?.lead).toBe(3);
    expect(merged.promos).toContainEqual({
      id: 'promo-z', name: 'Promo Z', from: '2026-12-01', to: '2026-12-31', pct: '15',
    });
  });

  it('borrado contra edición: pregunta y «Conservar la otra» deja la fecha borrada', async () => {
    const first = await device();
    await resetCalendar(first);
    const second = await device();
    const peak = { id: 'peak-ficticia', name: 'Feria ficticia', from: '2027-05-01', to: '2027-05-03' };

    await writeDates(first, (dates) => { dates.peaks.push(peak); });
    await first.engine.sync();
    await second.engine.sync();
    await writeDates(first, (dates) => { dates.peaks = dates.peaks.filter((entry) => entry.id !== peak.id); });
    await first.engine.sync();
    await writeDates(second, (dates) => { dates.peaks.find((entry) => entry.id === peak.id)!.name = 'Feria editada'; });

    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 0, questions: 1 });
    const [question] = await readDeliveryQuestions(second.store);
    expect(question?.conflict).toMatchObject({
      kind: 'dates', field: 'dates117', list: 'peaks', id: peak.id, theirs: null, mine: { name: 'Feria editada' },
    });
    await answerDeliveryQuestion(second, question!.id, 'theirs', today);
    await second.engine.sync();
    await first.engine.sync();
    expect((await datesOf(first)).peaks.find((entry) => entry.id === peak.id)).toBeUndefined();
  });

  it('borrado contra edición: «Usar la mía» devuelve la fecha con la edición de quien la editó', async () => {
    const first = await device();
    await resetCalendar(first);
    const second = await device();
    const peak = { id: 'peak-ficticia-2', name: 'Feria ficticia', from: '2027-06-01', to: '2027-06-03' };

    await writeDates(first, (dates) => { dates.peaks.push(peak); });
    await first.engine.sync();
    await second.engine.sync();
    await writeDates(first, (dates) => { dates.peaks = dates.peaks.filter((entry) => entry.id !== peak.id); });
    await first.engine.sync();
    await writeDates(second, (dates) => { dates.peaks.find((entry) => entry.id === peak.id)!.name = 'Feria editada'; });

    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 0, questions: 1 });
    const [question] = await readDeliveryQuestions(second.store);
    await answerDeliveryQuestion(second, question!.id, 'mine', today);
    await second.engine.sync();
    await first.engine.sync();
    expect((await datesOf(first)).peaks.find((entry) => entry.id === peak.id)).toEqual({ ...peak, name: 'Feria editada' });
  });

  it('cola vieja sin base: pregunta en vez de repetir el JSON completo', async () => {
    const first = await device();
    await resetCalendar(first);
    const second = await device();

    await writeDates(second, (dates) => {
      dates.promos.push({ id: 'promo-vieja', name: 'Promo vieja', from: '2026-12-01', to: '2026-12-31', pct: '10' });
    });
    const saved = JSON.parse((await second.store.getMeta(DELIVERY_OPS_META)) ?? '[]') as Record<string, unknown>[];
    expect(saved).toHaveLength(1);
    expect(saved[0]).toHaveProperty('base');
    delete saved[0]!.base;
    await second.store.setMeta({ [DELIVERY_OPS_META]: JSON.stringify(saved) });

    await writeDates(first, (dates) => {
      dates.promos.push({ id: 'promo-nueva', name: 'Promo nueva', from: '2026-12-01', to: '2026-12-31', pct: '20' });
    });
    await first.engine.sync();

    expect((await second.engine.sync()).conflicts).toBe(1);
    // Without a base each phone's row is its own question (#572): nothing is written until she answers.
    expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 0, questions: 2 });
    const questions = await readDeliveryQuestions(second.store);
    expect(questions.map((question) => question.conflict)).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-nueva', mine: null, noBase: true }),
      expect.objectContaining({ kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-vieja', theirs: null, noBase: true }),
    ]));
    expect(questions).toHaveLength(2);

    await first.engine.sync();
    const current = await datesOf(first);
    expect(current.promos.map((entry) => entry.id)).toContain('promo-nueva');
    expect(current.promos.map((entry) => entry.id)).not.toContain('promo-vieja');
  });

  it('unión de días sin envío mayor a 60: pregunta tipo full en vez de rechazarla en silencio', async () => {
    const first = await device();
    await resetCalendar(first);
    const second = await device();
    const day = (offset: number): string => new Date(Date.UTC(2027, 0, 1 + offset)).toISOString().slice(0, 10);
    const firstDays = Array.from({ length: 60 }, (_, index) => day(index));
    const secondDays = Array.from({ length: 60 }, (_, index) => day(index + 1));

    await saveDatesWrite(first, { noDeliveryDates: JSON.stringify(firstDays) });
    await first.engine.sync();
    await saveDatesWrite(second, { noDeliveryDates: JSON.stringify(secondDays) });

    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 0, questions: 1 });
    const [question] = await readDeliveryQuestions(second.store);
    // The other phone's 60 days stay; only this phone's own day that found no place is named (#572).
    expect(question?.conflict).toMatchObject({ kind: 'full', list: 'noDeliveryDates', dates: [day(60)] });

    await first.engine.sync();
    const record = await first.store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(record?.fields.noDeliveryDates))).toEqual(firstDays);
  });
});
