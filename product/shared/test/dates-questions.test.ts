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
  DELIVERY_QUESTIONS_META,
  MAX_DELIVERY_QUESTIONS,
  readDeliveryQuestions,
  type DeliveryQuestion,
} from '../src/protocol/delivery-sync';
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

describe('#572 preguntas de fechas sin escribir el JSON completo sobre lo ajeno', () => {
  it('cola vieja sin base: «Usar la mía» agrega su fila y conserva la que agregó el otro teléfono', async () => {
    const base = defaultDates547();
    const theirs = { ...base, promos: [promo('promo-nueva', 'Promo nueva')] };
    const mine = { ...base, promos: [promo('promo-vieja', 'Promo vieja')] };
    const theirsRaw = encodeDates547(theirs);
    const mineRaw = encodeDates547(mine);
    const { store, deps } = await fixture(theirs);
    const question: DeliveryQuestion = {
      id: FIRST + 1,
      conflict: {
        kind: 'dates', field: 'dates117', id: 'dates117', label: 'Fechas',
        theirs: theirsRaw, mine: mineRaw,
      },
      restore: null,
      fields: { dates117: mineRaw },
    };
    await putQuestions(store, [question]);

    await answerDeliveryQuestion(deps, question.id, 'mine', today);

    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
    const written = readDates547(pending[0]!.op.fields.dates117)!;
    expect(written.promos.map((entry) => entry.name).sort()).toEqual(['Promo nueva', 'Promo vieja']);
    expect(await readDeliveryQuestions(store)).toEqual([]);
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

  it('conserva las 20 preguntas más nuevas y descarta las más viejas', async () => {
    const { store } = await fixture(defaultDates547());
    const questions: DeliveryQuestion[] = Array.from({ length: 25 }, (_, index) => ({
      id: FIRST + 100 + index,
      conflict: { kind: 'full', op: { kind: 'date-add', date: '2027-01-01' }, list: 'noDeliveryDates' },
      restore: null,
    }));
    await putQuestions(store, questions);
    const read = await readDeliveryQuestions(store);
    expect(read).toHaveLength(MAX_DELIVERY_QUESTIONS);
    expect(read.map((entry) => entry.id)).toEqual(questions.slice(-MAX_DELIVERY_QUESTIONS).map((entry) => entry.id));
  });
});
