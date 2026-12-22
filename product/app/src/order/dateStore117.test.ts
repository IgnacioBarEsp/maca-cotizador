import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { Fields } from '../../../shared/src/protocol/types';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { encodeCalendarMeta118, readCalendarMeta118 } from '../../../shared/src/domain/sidecars118';
import { DELIVERY_OPS_META, readDeliveryQuestions, rebaseDeliveryConflicts, saveDeliveryOps } from '../../../shared/src/protocol/delivery-sync';
import type { Transport } from '../../../shared/src/protocol/engine';
import type { OpResult, RemoteRecord } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import { loadDates547, saveDates547 } from './dateStore117';
import type { Calendar547 } from './dateStore117';

function allow(): boolean {
  return true;
}

function makeDeps(author = 'local'): CatalogDeps {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(
    store,
    new UnlinkedTransport(),
    { deviceId: 'local', deviceCode: 'L0' },
    newId,
  );
  return {
    store,
    engine,
    author,
    now: () => '2026-12-18T12:00:00.000Z',
    newId,
  };
}

async function seed(d: CatalogDeps, extra: Fields = {}): Promise<void> {
  await d.store.applyPullPage(
    [
      {
        entity: 'setting',
        id: SETTING_ID,
        revision: 1,
        lastOpId: null,
        updatedBy: null,
        seq: 1,
        deleted: false,
        fields: { ...SEED_SETTINGS, ...extra },
      },
    ],
    {},
  );
}

function clone547(c: Calendar547): Calendar547 {
  return {
    dates: {
      ...c.dates,
      annual: c.dates.annual.map((x) => ({ ...x })),
      peaks: c.dates.peaks.map((x) => ({ ...x })),
      promos: c.dates.promos.map((x) => ({ ...x })),
    },
    closed: [...c.closed],
  };
}

describe('dateStore117', () => {
  it('guardados consecutivos offline mantienen revisión 1 y recargan lo último', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadDates547(d, allow);
    const one = clone547(base);
    one.dates.enabled = true;
    one.closed.push('2026-12-24');
    const s1 = await saveDates547(d, allow, base, one);
    const two = clone547(s1);
    two.dates.annual[0]!.on = false;
    const s2 = await saveDates547(d, allow, s1, two);
    expect(s2.dates).toEqual(two.dates);
    expect((await d.store.getRecord('setting', SETTING_ID))?.revision).toBe(1);
    expect(await d.store.listPending()).toHaveLength(2);
    const pending = await d.store.listPending();
    expect(pending[1]!.op.prevOpId).toBe(pending[0]!.op.opId);
    const r = await loadDates547(d, allow);
    expect(r.dates).toEqual(two.dates);
    expect(r.closed).toEqual(two.closed);
  });

  it('guarda Fechas con calendarMeta118 existente y encadena guardados sin dar la base por vieja', async () => {
    const d = makeDeps();
    await seed(d);
    await d.store.applyPullPage([{
      entity: 'calendarMeta118',
      id: 'global',
      revision: 1,
      lastOpId: null,
      updatedBy: null,
      seq: 2,
      deleted: false,
      fields: encodeCalendarMeta118({ version: 1, removedAnnual: ['valentin'] }),
    }], {});

    const base = await loadDates547(d, allow);
    expect(base.removedAnnual).toEqual(['valentin']);
    expect(base.metaRevision).toBe(1);

    const one = clone547(base);
    one.closed = ['2026-12-24'];
    const saved = await saveDates547(d, allow, base, one);
    expect(saved.closed).toEqual(['2026-12-24']);
    expect(saved.removedAnnual).toEqual(['valentin']);

    const two = clone547(saved);
    two.closed = ['2026-12-24', '2026-12-25'];
    const again = await saveDates547(d, allow, saved, two);
    expect(again.closed).toEqual(['2026-12-24', '2026-12-25']);
    expect(again.removedAnnual).toEqual(['valentin']);
  });

  it('actualiza calendarMeta118 al retirar una fecha fija y conserva una base encadenable', async () => {
    const d = makeDeps();
    await seed(d);
    await d.store.applyPullPage([{
      entity: 'calendarMeta118',
      id: 'global',
      revision: 1,
      lastOpId: null,
      updatedBy: null,
      seq: 2,
      deleted: false,
      fields: encodeCalendarMeta118({ version: 1, removedAnnual: ['valentin'] }),
    }], {});

    const base = await loadDates547(d, allow);
    const retired = clone547(base);
    retired.removedAnnual = ['valentin', 'madres'];
    const saved = await saveDates547(d, allow, base, retired);
    expect(saved.removedAnnual).toEqual(['valentin', 'madres']);
    const stored = await d.store.getRecord('calendarMeta118', 'global');
    expect(saved.metaRevision).toBe(stored?.revision);
    expect(readCalendarMeta118(stored!.fields)?.removedAnnual).toEqual(['valentin', 'madres']);

    const next = clone547(saved);
    next.closed = ['2026-12-24'];
    const chained = await saveDates547(d, allow, saved, next);
    expect(chained.closed).toEqual(['2026-12-24']);
    expect(chained.removedAnnual).toEqual(['valentin', 'madres']);

    const undone = clone547(base);
    undone.removedAnnual = ['valentin'];
    const restored = await saveDates547(d, allow, chained, undone);
    expect(restored.closed).toEqual([]);
    expect(restored.removedAnnual).toEqual(['valentin']);
    expect(readCalendarMeta118((await d.store.getRecord('calendarMeta118', 'global'))!.fields)?.removedAnnual).toEqual(['valentin']);
  });

  it('permite deshacer tras ACK del calendario', async () => {
    const d = makeDeps();
    await seed(d);
    const initial = await loadDates547(d, allow);
    const changed = clone547(initial);
    changed.dates.enabled = true;
    changed.closed.push('2026-12-24');
    const saved = await saveDates547(d, allow, initial, changed);
    const rec = (await d.store.getRecord('setting', SETTING_ID))!;
    await d.store.applyPullPage(
      [
        {
          entity: 'setting',
          id: SETTING_ID,
          revision: rec.revision + 1,
          lastOpId: null,
          updatedBy: null,
          seq: rec.seq + 1,
          deleted: false,
          fields: { ...rec.fields },
        },
      ],
      {},
    );
    expect((await d.store.getRecord('setting', SETTING_ID))!.revision).toBe(rec.revision + 1);
    const undone = await saveDates547(d, allow, saved, initial);
    expect(undone.dates).toEqual(initial.dates);
    expect(undone.closed).toEqual(initial.closed);
  });

  it('rechaza la edición si cambia la huella de noDeliveryDates', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadDates547(d, allow);
    const changed = clone547(base);
    changed.closed.push('2026-12-24');
    const saved = await saveDates547(d, allow, base, changed);
    const rec = (await d.store.getRecord('setting', SETTING_ID))!;
    await d.store.applyPullPage(
      [
        {
          entity: 'setting',
          id: SETTING_ID,
          revision: rec.revision + 1,
          lastOpId: null,
          updatedBy: null,
          seq: rec.seq + 1,
          deleted: false,
          fields: { ...rec.fields, noDeliveryDates: JSON.stringify(['2099-12-31']) },
        },
      ],
      {},
    );
    expect((await d.store.getRecord('setting', SETTING_ID))!.revision).toBe(rec.revision + 1);
    const next = clone547(saved);
    next.closed.push('2026-12-25');
    await expect(saveDates547(d, allow, saved, next)).rejects.toThrow();
  });

  it('carga valores por defecto cuando dates117 es null', async () => {
    const plain = makeDeps();
    await seed(plain);
    const expected = await loadDates547(plain, allow);
    const d = makeDeps();
    await seed(d, { dates117: null });
    const loaded = await loadDates547(d, allow);
    expect(loaded).toEqual(expected);
  });

  it('permite deshacer y recargar el estado previo', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadDates547(d, allow);
    const changed = clone547(base);
    changed.dates.enabled = true;
    changed.closed.push('2026-12-24');
    const saved = await saveDates547(d, allow, base, changed);
    const restored = await saveDates547(d, allow, saved, clone547(base));
    expect(restored.dates).toEqual(base.dates);
    expect(restored.closed).toEqual([]);
    const r = await loadDates547(d, allow);
    expect(r.dates).toEqual(base.dates);
    expect(r.closed).toEqual([]);
  });

  it('rechaza bases obsoletas o mutadas', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadDates547(d, allow);
    const one = clone547(base);
    one.dates.enabled = true;
    const saved = await saveDates547(d, allow, base, one);
    await expect(saveDates547(d, allow, base, clone547(saved))).rejects.toThrow();
    const m1 = await loadDates547(d, allow);
    m1.dates.enabled = false;
    await expect(saveDates547(d, allow, m1, clone547(m1))).rejects.toThrow();
    const m2 = await loadDates547(d, allow);
    m2.closed.push('2026-12-24');
    await expect(saveDates547(d, allow, m2, clone547(m2))).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(1);
  });

  it('rechaza pérdida de sesión y bases de otro taller', async () => {
    const a = makeDeps();
    const b = makeDeps();
    await seed(a);
    await seed(b);
    const base = await loadDates547(a, allow);
    const next = clone547(base);
    next.dates.enabled = true;
    await expect(saveDates547(b, allow, base, next)).rejects.toThrow();
    let live = false;
    await expect(saveDates547(a, () => live, base, next)).rejects.toThrow();
    await expect(loadDates547(a, () => live)).rejects.toThrow();
    let checks = 0;
    await expect(loadDates547(a, () => ++checks < 2)).rejects.toThrow();
    expect(await a.store.listPending()).toHaveLength(0);
    expect(await b.store.listPending()).toHaveLength(0);
  });

  it('preserva otros campos del ajuste', async () => {
    const d = makeDeps();
    await seed(d);
    await d.engine.update('setting', SETTING_ID, { depositPercent: 40 });
    const base = await loadDates547(d, allow);
    const next = clone547(base);
    next.dates.enabled = true;
    await saveDates547(d, allow, base, next);
    const pending = await d.store.listPending();
    expect(pending).toHaveLength(2);
    expect(pending[1]!.op.prevOpId).toBe(pending[0]!.op.opId);
    expect(pending[1]!.op.baseRevision).toBe(1);
    const rec = await d.store.getRecord('setting', SETTING_ID);
    expect(rec?.fields['depositPercent']).toBe(40);
    expect(typeof rec?.fields['dates117']).toBe('string');
    expect((await loadDates547(d, allow)).dates.enabled).toBe(true);
  });

  it('rechaza ajustes malformados y calendarios inválidos sin escribir', async () => {
    const badStore = makeDeps();
    await seed(badStore, { dates117: 'not-json' });
    await expect(loadDates547(badStore, allow)).rejects.toThrow();
    const d = makeDeps();
    await seed(d);
    const base = await loadDates547(d, allow);
    const cases: ((c: Calendar547) => void)[] = [
      (c) => {
        c.dates.annual[0]!.m = 2;
        c.dates.annual[0]!.d = 30;
      },
      (c) => {
        const a = c.dates.annual[0]!;
        c.dates.annual.push({ ...a });
      },
      (c) => {
        c.dates.annual[0]!.lead = 366;
      },
      (c) => {
        c.closed = Array.from(
          { length: 61 },
          (_, i) =>
            `2027-${String(Math.floor(i / 28) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
        );
      },
    ];
    for (const mutate of cases) {
      const bad = clone547(base);
      mutate(bad);
      await expect(saveDates547(d, allow, base, bad)).rejects.toThrow();
    }
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('lee días sin envío ordenados e ignora fechas imposibles guardadas', async () => {
    const d = makeDeps();
    await seed(d, {
      noDeliveryDates: JSON.stringify(['2026-12-25', '2026-02-30', '2026-12-24', '2026-12-25', 'basura']),
    });
    const loaded = await loadDates547(d, allow);
    expect(loaded.closed).toEqual(['2026-12-24', '2026-12-25']);
  });

  it('si el chequeo posterior a la cola falla, devuelve el calendario guardado y no duplica', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadDates547(d, allow);
    const next = clone547(base);
    next.dates.enabled = true;
    next.closed.push('2026-12-24');
    let checks = 0;
    const liveUntilQueued = () => ++checks <= 5;
    const saved = await saveDates547(d, liveUntilQueued, base, next);
    expect(saved.dates).toEqual(next.dates);
    expect(saved.closed).toEqual(['2026-12-24']);
    expect(await d.store.listPending()).toHaveLength(1);
    const again = await saveDates547(d, allow, saved, clone547(next));
    expect(again.closed).toEqual(['2026-12-24']);
    expect(await d.store.listPending()).toHaveLength(1);
  });

  it('dos guardados seguidos sin sincronizar (anual y fecha fuerte) conservan ambos', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadDates547(d, allow);
    const withAnnual = clone547(base);
    withAnnual.dates.annual.push({
      id: 'anual-ensayo',
      name: 'Ensayo anual',
      m: 5,
      d: 15,
      lead: 4,
      on: true,
      custom: true,
    });
    const savedAnnual = await saveDates547(d, allow, base, withAnnual);
    const withPeak = clone547(savedAnnual);
    withPeak.dates.peaks.push({
      id: 'peak-ensayo',
      name: 'Ensayo oferta',
      from: '2025-01-01',
      to: '2030-12-31',
    });
    const savedPeak = await saveDates547(d, allow, savedAnnual, withPeak);
    expect(savedPeak.dates.annual.find((a) => a.id === 'anual-ensayo')).toMatchObject({ name: 'Ensayo anual' });
    expect(savedPeak.dates.peaks.find((p) => p.id === 'peak-ensayo')).toMatchObject({ name: 'Ensayo oferta' });
    await d.engine.sync();
    const final = await loadDates547(d, allow);
    expect(final.dates.annual.find((a) => a.id === 'anual-ensayo')).toMatchObject({ name: 'Ensayo anual' });
    expect(final.dates.peaks.find((p) => p.id === 'peak-ensayo')).toMatchObject({ name: 'Ensayo oferta' });
  });

  it('secuencia completa del recorrido: dia sin envio, quitar, deshacer, anual y fecha fuerte', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadDates547(d, allow);
    const added = clone547(base);
    added.closed = ['2026-12-19'];
    const s1 = await saveDates547(d, allow, base, added);
    const removed = clone547(s1);
    removed.closed = [];
    const s2 = await saveDates547(d, allow, s1, removed);
    const undone = await saveDates547(d, allow, s2, s1);
    expect(undone.closed).toEqual(['2026-12-19']);
    const withAnnual = clone547(undone);
    withAnnual.dates.annual.push({
      id: 'anual-ensayo', name: 'Ensayo anual', m: 5, d: 15, lead: 4, on: true, custom: true,
    });
    const s4 = await saveDates547(d, allow, undone, withAnnual);
    const withPeak = clone547(s4);
    withPeak.dates.peaks.push({ id: 'peak-ensayo', name: 'Ensayo oferta', from: '2025-01-01', to: '2030-12-31' });
    const s5 = await saveDates547(d, allow, s4, withPeak);
    expect(s5.dates.annual.find((a) => a.id === 'anual-ensayo')).toBeTruthy();
    expect(s5.dates.peaks.find((p) => p.id === 'peak-ensayo')).toBeTruthy();
    await d.engine.sync();
    const final = await loadDates547(d, allow);
    expect(final.dates.annual.find((a) => a.id === 'anual-ensayo')).toBeTruthy();
    expect(final.dates.peaks.find((p) => p.id === 'peak-ensayo')).toBeTruthy();
  });

  it('ordena los días sin envío al guardar y registra la escritura en DELIVERY_OPS_META', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadDates547(d, allow);
    const next = clone547(base);
    next.closed = ['2026-12-25', '2026-12-24'];
    const saved = await saveDates547(d, allow, base, next);
    expect(saved.closed).toEqual(['2026-12-24', '2026-12-25']);
    const pending = await d.store.listPending();
    const meta = JSON.parse((await d.store.getMeta(DELIVERY_OPS_META)) ?? '[]') as { opId: string | null; fields?: Fields; base?: Fields }[];
    expect(meta).toHaveLength(1);
    expect(meta[0]).toMatchObject({
      opId: pending[0]!.op.opId,
      fields: { noDeliveryDates: JSON.stringify(['2026-12-24', '2026-12-25']) },
      base: { noDeliveryDates: JSON.stringify([]) },
    });
  });
});

function remoteSetting() {
  let revision = 1;
  let lastOpId: string | null = null;
  let updatedBy: string | null = null;
  let seq = 1;
  let fields: Fields = { ...SEED_SETTINGS };

  const record = (): RemoteRecord => ({
    entity: 'setting',
    id: SETTING_ID,
    revision,
    lastOpId,
    updatedBy,
    seq,
    deleted: false,
    fields: { ...fields },
  });

  const transport = (deviceCode: string): Transport => ({
    async push(request) {
      const results: OpResult[] = request.ops.map((op) => {
        const chained = op.prevOpId != null && lastOpId === op.prevOpId && updatedBy === deviceCode;
        if (op.baseRevision !== revision && !chained) {
          return { opId: op.opId, status: 'conflict', reason: 'stale_revision', record: record() };
        }
        const merged = { ...fields, ...op.fields };
        const problem = validateRecord('setting', merged);
        if (problem) return { opId: op.opId, status: 'invalid', reason: problem, record: record() };
        revision += 1;
        seq += 1;
        lastOpId = op.opId;
        updatedBy = deviceCode;
        fields = merged;
        return { opId: op.opId, status: 'applied', record: record() };
      });
      return { status: 200, body: { epoch: '', results } };
    },
    async pull(cursor) {
      return {
        status: 200,
        body: { epoch: '', records: [record()], nextCursor: cursor, hasMore: false, folioHighWater: 0 },
      };
    },
  });

  return { record, transport };
}

async function linkedDeps(
  server: ReturnType<typeof remoteSetting>,
  deviceId: string,
  deviceCode: string,
): Promise<CatalogDeps> {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `${deviceCode}-id-${++next}`;
  const engine = new SyncEngine(store, server.transport(deviceCode), { deviceId, deviceCode }, newId);
  await store.applyPullPage([{ ...server.record() }], {});
  return { store, engine, author: 'uid-ficticio', now: () => '2026-12-18T12:00:00.000Z', newId };
}

describe('dateStore117 con dos dispositivos', () => {
  it('dos guardados pendientes con revisión vieja: sincroniza, reaprovecha y conserva ambos', async () => {
    const server = remoteSetting();
    const first = await linkedDeps(server, 'dev-a', 'D1');
    const second = await linkedDeps(server, 'dev-b', 'D2');
    const secondBase = await loadDates547(second, allow);

    const firstBase = await loadDates547(first, allow);
    const firstNext = clone547(firstBase);
    firstNext.dates.promos.push({ id: 'promo-x', name: 'Promo X', from: '2026-12-01', to: '2026-12-31', pct: '10' });
    await saveDates547(first, allow, firstBase, firstNext);
    await first.engine.sync();

    const withAnnual = clone547(secondBase);
    withAnnual.dates.annual.push({ id: 'anual-ensayo', name: 'Ensayo anual', m: 5, d: 15, lead: 4, on: true, custom: true });
    const s4 = await saveDates547(second, allow, secondBase, withAnnual);
    const withPeak = clone547(s4);
    withPeak.dates.peaks.push({ id: 'peak-ensayo', name: 'Ensayo oferta', from: '2025-01-01', to: '2030-12-31' });
    await saveDates547(second, allow, s4, withPeak);

    const report = await second.engine.sync();
    expect(report.conflicts).toBeGreaterThan(0);
    await rebaseDeliveryConflicts(second, '2026-12-18');
    await second.engine.sync();
    await first.engine.sync();
    const merged = await loadDates547(first, allow);
    expect(merged.dates.annual.find((a) => a.id === 'anual-ensayo')).toBeTruthy();
    expect(merged.dates.peaks.find((p) => p.id === 'peak-ensayo')).toBeTruthy();
    expect(merged.dates.promos.find((p) => p.id === 'promo-x')).toBeTruthy();
  });

  it('repite dates117 sobre la revisión nueva y conserva noDeliveryDates del otro teléfono', async () => {
    const server = remoteSetting();
    const first = await linkedDeps(server, 'dev-a', 'D1');
    const second = await linkedDeps(server, 'dev-b', 'D2');

    const firstBase = await loadDates547(first, allow);
    const firstNext = clone547(firstBase);
    firstNext.closed.push('2026-12-24');
    await saveDates547(first, allow, firstBase, firstNext);
    await first.engine.sync();

    const secondBase = await loadDates547(second, allow);
    const secondNext = clone547(secondBase);
    secondNext.dates.enabled = true;
    secondNext.dates.promos.push({ id: 'promo-b', name: 'Promo B', from: '2026-12-01', to: '2026-12-31', pct: '10' });
    await saveDates547(second, allow, secondBase, secondNext);
    expect(JSON.parse((await second.store.getMeta(DELIVERY_OPS_META)) ?? '[]') as unknown[]).toHaveLength(1);

    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, '2026-12-18')).toEqual({ rebased: 1, questions: 0 });
    await second.engine.sync();
    await first.engine.sync();

    const merged = await loadDates547(first, allow);
    expect(merged.closed).toContain('2026-12-24');
    expect(merged.dates.enabled).toBe(true);
    expect(merged.dates.promos).toContainEqual({ id: 'promo-b', name: 'Promo B', from: '2026-12-01', to: '2026-12-31', pct: '10' });
    expect(await second.store.listConflicts()).toEqual([]);
    expect(await second.store.listPending()).toEqual([]);
  });

  it('junta promociones añadidas en los dos teléfonos', async () => {
    const server = remoteSetting();
    const first = await linkedDeps(server, 'dev-a', 'D1');
    const second = await linkedDeps(server, 'dev-b', 'D2');

    const firstBase = await loadDates547(first, allow);
    const firstNext = clone547(firstBase);
    firstNext.dates.promos.push({ id: 'promo-x', name: 'Promo X', from: '2026-12-01', to: '2026-12-31', pct: '10' });
    await saveDates547(first, allow, firstBase, firstNext);
    await first.engine.sync();

    const secondBase = await loadDates547(second, allow);
    const secondNext = clone547(secondBase);
    secondNext.dates.promos.push({ id: 'promo-y', name: 'Promo Y', from: '2026-12-01', to: '2026-12-31', pct: '20' });
    await saveDates547(second, allow, secondBase, secondNext);

    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, '2026-12-18')).toEqual({ rebased: 1, questions: 0 });
    await second.engine.sync();
    await first.engine.sync();
    const merged = await loadDates547(first, allow);
    expect(merged.dates.promos.map((p) => p.id)).toEqual(['promo-x', 'promo-y']);
  });

  it('conserva el alta de un teléfono cuando el otro quita una fecha fuerte', async () => {
    const server = remoteSetting();
    const first = await linkedDeps(server, 'dev-a', 'D1');
    const second = await linkedDeps(server, 'dev-b', 'D2');

    const firstBase = await loadDates547(first, allow);
    const seeded = clone547(firstBase);
    seeded.dates.peaks.push({ id: 'peak-old', name: 'Fecha vieja', from: '2026-12-01', to: '2026-12-31' });
    await saveDates547(first, allow, firstBase, seeded);
    await first.engine.sync();
    await second.engine.sync();

    const removeBase = await loadDates547(first, allow);
    const removed = clone547(removeBase);
    removed.dates.peaks = [];
    await saveDates547(first, allow, removeBase, removed);
    await first.engine.sync();

    const addBase = await loadDates547(second, allow);
    const added = clone547(addBase);
    added.dates.peaks.push({ id: 'peak-new', name: 'Fecha nueva', from: '2027-01-01', to: '2027-01-31' });
    await saveDates547(second, allow, addBase, added);

    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, '2026-12-18')).toEqual({ rebased: 1, questions: 0 });
    await second.engine.sync();
    await first.engine.sync();
    const merged = await loadDates547(first, allow);
    expect(merged.dates.peaks.map((p) => p.id)).toEqual(['peak-new']);
  });

  it('pregunta sin escribir cuando los dos teléfonos cambian la misma promoción distinto', async () => {
    const server = remoteSetting();
    const first = await linkedDeps(server, 'dev-a', 'D1');
    const second = await linkedDeps(server, 'dev-b', 'D2');

    const seedBase = await loadDates547(first, allow);
    const seeded = clone547(seedBase);
    seeded.dates.promos.push({ id: 'promo-p', name: 'Promo P', from: '2026-12-01', to: '2026-12-31', pct: '10' });
    await saveDates547(first, allow, seedBase, seeded);
    await first.engine.sync();
    await second.engine.sync();

    const firstBase = await loadDates547(first, allow);
    const firstNext = clone547(firstBase);
    firstNext.dates.promos[0]!.name = 'Promo de A';
    await saveDates547(first, allow, firstBase, firstNext);
    await first.engine.sync();

    const secondBase = await loadDates547(second, allow);
    const secondNext = clone547(secondBase);
    secondNext.dates.promos[0]!.name = 'Promo de B';
    await saveDates547(second, allow, secondBase, secondNext);

    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, '2026-12-18')).toEqual({ rebased: 0, questions: 1 });
    const questions = await readDeliveryQuestions(second.store);
    expect(questions).toHaveLength(1);
    expect(questions[0]!.conflict).toMatchObject({ kind: 'dates', field: 'dates117', list: 'promos', id: 'promo-p' });
    expect(await second.store.listPending()).toEqual([]);
    expect(await second.store.listConflicts()).toEqual([]);
    await first.engine.sync();
    const merged = await loadDates547(first, allow);
    expect(merged.dates.promos[0]!.name).toBe('Promo de A');
  });

  it('funde días sin envío de Dates117 en los dos teléfonos', async () => {
    const server = remoteSetting();
    const first = await linkedDeps(server, 'dev-a', 'D1');
    const second = await linkedDeps(server, 'dev-b', 'D2');

    const firstBase = await loadDates547(first, allow);
    const firstNext = clone547(firstBase);
    firstNext.closed = ['2026-12-24'];
    await saveDates547(first, allow, firstBase, firstNext);
    await first.engine.sync();

    const secondBase = await loadDates547(second, allow);
    const secondNext = clone547(secondBase);
    secondNext.closed = ['2026-12-25'];
    await saveDates547(second, allow, secondBase, secondNext);

    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, '2026-12-18')).toEqual({ rebased: 1, questions: 0 });
    await second.engine.sync();
    await first.engine.sync();
    const merged = await loadDates547(first, allow);
    expect(merged.closed).toEqual(['2026-12-24', '2026-12-25']);
  });

  it('funde días sin envío entre la pantalla de reparto y Dates117', async () => {
    for (const deliveryFirst of [true, false]) {
      const server = remoteSetting();
      const first = await linkedDeps(server, 'dev-a', 'D1');
      const second = await linkedDeps(server, 'dev-b', 'D2');
      const today = '2026-12-18';

      if (deliveryFirst) {
        await saveDeliveryOps(first, [{ kind: 'date-add', date: '2026-12-24' }], today);
        await first.engine.sync();
        const secondBase = await loadDates547(second, allow);
        const secondNext = clone547(secondBase);
        secondNext.closed = ['2026-12-25'];
        await saveDates547(second, allow, secondBase, secondNext);
      } else {
        const firstBase = await loadDates547(first, allow);
        const firstNext = clone547(firstBase);
        firstNext.closed = ['2026-12-24'];
        await saveDates547(first, allow, firstBase, firstNext);
        await first.engine.sync();
        await saveDeliveryOps(second, [{ kind: 'date-add', date: '2026-12-25' }], today);
      }

      expect((await second.engine.sync()).conflicts).toBe(1);
      expect(await rebaseDeliveryConflicts(second, today)).toEqual({ rebased: 1, questions: 0 });
      await second.engine.sync();
      await first.engine.sync();
      const merged = await loadDates547(first, allow);
      expect(merged.closed).toEqual(['2026-12-24', '2026-12-25']);
    }
  });

  it('repite noDeliveryDates sobre la revisión nueva y conserva dates117 del otro teléfono', async () => {
    const server = remoteSetting();
    const first = await linkedDeps(server, 'dev-a', 'D1');
    const second = await linkedDeps(server, 'dev-b', 'D2');

    const firstBase = await loadDates547(first, allow);
    const firstNext = clone547(firstBase);
    firstNext.dates.enabled = true;
    await saveDates547(first, allow, firstBase, firstNext);
    await first.engine.sync();

    const secondBase = await loadDates547(second, allow);
    const secondNext = clone547(secondBase);
    secondNext.closed.push('2026-12-25');
    await saveDates547(second, allow, secondBase, secondNext);

    expect((await second.engine.sync()).conflicts).toBe(1);
    expect(await rebaseDeliveryConflicts(second, '2026-12-18')).toEqual({ rebased: 1, questions: 0 });
    await second.engine.sync();
    await first.engine.sync();

    const merged = await loadDates547(first, allow);
    expect(merged.dates.enabled).toBe(true);
    expect(merged.closed).toContain('2026-12-25');
    expect(await second.store.listConflicts()).toEqual([]);
    expect(await second.store.listPending()).toEqual([]);
  });
});
