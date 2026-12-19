import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import {
  applyDeliveryOps,
  deliveryFields,
  planShiftRemove,
  readDeliveryRules,
} from '../../../shared/src/domain/delivery';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { DELIVERY_OPS_META } from '../../../shared/src/protocol/delivery-sync';
import type { CatalogDeps } from '../catalog/repository';
import type { Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import { loadCatalog, saveMaterial, saveModel } from '../catalog/repository';
import { editDraft, openBouquetQuote, saveClient, saveDraft, transitionQuote } from '../quote/repository';
import { formFromRules117, rebaseRulesDraft117, validateRules117 } from './rules117';
import { readRulesFromRecords117, saveRules117 } from './rulesStore117';

function allow(): boolean {
  return true;
}

function makeDeps(): CatalogDeps {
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
    author: 'local',
    now: () => '2026-12-18T12:00:00.000Z',
    newId,
  };
}

async function seed(d: CatalogDeps, revision: number, fields: Fields = {}): Promise<void> {
  await d.store.applyPullPage(
    [
      {
        entity: 'setting',
        id: SETTING_ID,
        revision,
        lastOpId: null,
        updatedBy: null,
        seq: revision,
        deleted: false,
        fields: { ...SEED_SETTINGS, ...fields },
      },
    ],
    {},
  );
}

const parseJson = <T,>(value: unknown): T => JSON.parse(String(value)) as T;

describe('rulesStore117', () => {
  it('guarda escalares sobre la revisión leída y las filas con saveDeliveryOps', async () => {
    const d = makeDeps();
    await seed(d, 1);
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = {
      ...formFromRules117(loaded.values),
      advance: '60',
      turns: [...loaded.values.turns, { id: 'nuevo', label: 'Noche' }],
    };

    const result = await saveRules117(d, allow, loaded.values, form);
    expect(result.status).toBe('saved');
    const pending = await d.store.listPending();
    expect(pending).toHaveLength(2);
    const scalarOp = pending.find(({ op }) => Object.hasOwn(op.fields, 'depositPercent'))?.op;
    const deliveryOp = pending.find(({ op }) => Object.hasOwn(op.fields, 'shifts'))?.op;
    expect(scalarOp?.fields).toEqual({ depositPercent: 60 });
    expect(deliveryOp?.baseRevision).toBe(1);
    const saved = await d.store.getRecord('setting', SETTING_ID);
    expect(saved?.fields.depositPercent).toBe(60);
    expect(String(saved?.fields.shifts)).toContain('Noche');
    const meta = parseJson<{ ops: { kind: string; shift?: { id: string } }[] }[]>(await d.store.getMeta(DELIVERY_OPS_META));
    expect(meta).toHaveLength(1);
    expect(meta[0]?.ops).toEqual([expect.objectContaining({ kind: 'shift-add', shift: expect.objectContaining({ id: 'nuevo', label: 'Noche' }) })]);
  });

  it('dos sesiones: otro teléfono que renombra un turno conserva su cambio al recibir un turno nuevo', async () => {
    const d = makeDeps();
    await seed(d, 1);
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = {
      ...formFromRules117(loaded.values),
      turns: [...loaded.values.turns, { id: 'nuevo', label: 'Noche' }],
    };
    const shifts = parseJson<{ id: string; label: string }[]>(SEED_SETTINGS.shifts);
    shifts[shifts.length - 1]!.label = 'Tarde';
    await seed(d, 2, { shifts: JSON.stringify(shifts) });

    const result = await saveRules117(d, allow, loaded.values, form, 1);
    expect(result.status).toBe('saved');
    const saved = await d.store.getRecord('setting', SETTING_ID);
    const labels = parseJson<{ id: string; label: string }[]>(saved?.fields.shifts).map((shift) => `${shift.id}:${shift.label}`);
    expect(labels).toContain('t2:Tarde');
    expect(labels).toContain('nuevo:Noche');
    const meta = parseJson<{ ops: { kind: string }[] }[]>(await d.store.getMeta(DELIVERY_OPS_META));
    expect(meta[0]?.ops.map((op) => op.kind)).toEqual(['shift-add']);
  });

  it('dos sesiones: otro teléfono que agrega una zona conserva su cambio al renombrar una existente', async () => {
    const d = makeDeps();
    await seed(d, 1, { zones: JSON.stringify([{ id: 'z1', name: 'Norte', suggestedCents: 5000 }]) });
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = {
      ...formFromRules117(loaded.values),
      zones: [{ id: 'z1', label: 'Sur' }],
    };
    await seed(d, 2, { zones: JSON.stringify([{ id: 'z1', name: 'Norte', suggestedCents: 5000 }, { id: 'z2', name: 'Centro', suggestedCents: 9000 }]) });

    const result = await saveRules117(d, allow, loaded.values, form, 1);
    expect(result.status).toBe('saved');
    const saved = await d.store.getRecord('setting', SETTING_ID);
    const zones = parseJson<{ id: string; name: string; suggestedCents: number }[]>(saved?.fields.zones);
    expect(zones).toEqual([
      { id: 'z1', name: 'Sur', suggestedCents: 5000 },
      { id: 'z2', name: 'Centro', suggestedCents: 9000 },
    ]);
  });

  it('dos sesiones: una revisión local más nueva reaplica las filas y conserva lo ajeno', async () => {
    const d = makeDeps();
    await seed(d, 1);
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = {
      ...formFromRules117(loaded.values),
      advance: '60',
      turns: [
        { id: 't1', label: 'Turno 1' },
        { id: 't1-lunes', label: 'Turno 1 (lunes)' },
        { id: 't2', label: 'Tarde' },
      ],
    };

    const zones = JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]);
    await seed(d, 2, { zones, retentionRecipientDays: 45 });

    const result = await saveRules117(d, allow, loaded.values, form, 1);
    expect(result.status).toBe('saved');
    const saved = await d.store.getRecord('setting', SETTING_ID);
    expect(saved?.revision).toBe(2);
    expect(saved?.fields.depositPercent).toBe(60);
    expect(String(saved?.fields.shifts)).toContain('Tarde');
    expect(String(saved?.fields.shifts)).not.toContain('Turno 2');
    expect(String(saved?.fields.zones)).toContain('Centro');
    expect(saved?.fields.retentionRecipientDays).toBe(45);
    const pending = await d.store.listPending();
    const deliveryOp = pending.find(({ op }) => Object.hasOwn(op.fields, 'shifts'))?.op;
    expect(deliveryOp?.baseRevision).toBe(2);
  });

  it('dos sesiones: renombre contra renombre devuelve conflicto de la fila sin escribir', async () => {
    const d = makeDeps();
    await seed(d, 1, { zones: JSON.stringify([{ id: 'z1', name: 'Norte', suggestedCents: 9000 }]) });
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = {
      ...formFromRules117(loaded.values),
      zones: [{ id: 'z1', label: 'Sur', suggestedCents: 9000 }],
    };
    await seed(d, 2, { zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]) });

    const result = await saveRules117(d, allow, loaded.values, form, 1);
    expect(result).toEqual({ status: 'conflict', message: 'Otra persona cambió esta fila. Elige cuál queda.' });
    const saved = await d.store.getRecord('setting', SETTING_ID);
    expect(parseJson<{ name: string }[]>(saved?.fields.zones).map((zone) => zone.name)).toEqual(['Centro']);
  });

  it('turno con pedidos apagado en el otro teléfono y renombrado aquí: pregunta y «Usar la mía» lo enciende con mi nombre', async () => {
    const d = makeDeps();
    await seed(d, 1);
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const previous = formFromRules117(loaded.values);
    const last = previous.turns.length - 1;
    const id = previous.turns[last]!.id;
    const draft = {
      ...previous,
      turns: previous.turns.map((row, index) => (index === last ? { ...row, label: 'Tarde' } : row)),
    };
    const base = readDeliveryRules({ ...SEED_SETTINGS });
    const offOp = planShiftRemove(base, id, 1).op;
    const offShifts = parseJson<Record<string, unknown>[]>(
      deliveryFields(applyDeliveryOps(base, [offOp]).rules, '2026-12-18').shifts!,
    );
    await seed(d, 2, { shifts: JSON.stringify(offShifts) });

    const first = await saveRules117(d, allow, loaded.values, draft, 1);
    expect(first.status).toBe('conflict');
    const untouched = await d.store.getRecord('setting', SETTING_ID);
    expect(parseJson<{ id: string; label: string; off?: boolean }[]>(untouched?.fields.shifts).find((shift) => shift.id === id))
      .toMatchObject({ id, label: 'Turno 2', off: true });

    const fresh = readRulesFromRecords117(await d.store.listRecords());
    const rebased = rebaseRulesDraft117(previous, draft, formFromRules117(fresh.values));
    expect(rebased.conflicts).toEqual([{ field: `turns:${id}`, theirs: '', mine: 'Tarde' }]);
    const second = await saveRules117(d, allow, fresh.values, rebased.form, 2);
    expect(second.status).toBe('saved');
    const saved = await d.store.getRecord('setting', SETTING_ID);
    const shift = parseJson<{ id: string; label: string; off?: boolean; weekdays: number[] }[]>(saved?.fields.shifts)
      .find((row) => row.id === id);
    expect(shift).toMatchObject({ id, label: 'Tarde' });
    expect(shift?.off).toBeUndefined();
    expect(shift?.weekdays.length).toBeGreaterThan(0);
  });

  it('guardar sin cambios devuelve noop', async () => {
    const d = makeDeps();
    await seed(d, 1);
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const result = await saveRules117(d, allow, loaded.values, formFromRules117(loaded.values), 1);
    expect(result).toEqual({ status: 'noop' });
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('devuelve conflicto cuando otro teléfono cambió el mismo escalar a otro valor', async () => {
    const d = makeDeps();
    await seed(d, 1);
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = { ...formFromRules117(loaded.values), advance: '60' };
    await seed(d, 2, { depositPercent: 70 });

    const result = await saveRules117(d, allow, loaded.values, form, 1);
    expect(result.status).toBe('conflict');
    if (result.status === 'conflict') {
      expect(result.message).toContain('70 %');
      expect(result.message).toContain('60 %');
    }
    expect(await d.store.listPending()).toHaveLength(0);
    const saved = await d.store.getRecord('setting', SETTING_ID);
    expect(saved?.fields.depositPercent).toBe(70);
  });

  it('las etiquetas repetidas guardadas no bloquean otros campos; crear o renombrar a repetido se rechaza', async () => {
    const d = makeDeps();
    const shifts = parseJson<Record<string, unknown>[]>(SEED_SETTINGS.shifts);
    shifts.push({ ...shifts[0], id: 'dup', weekdays: [6] });
    await seed(d, 1, { shifts: JSON.stringify(shifts) });
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = { ...formFromRules117(loaded.values), advance: '60' };
    expect(loaded.values.turns.map((row) => row.label)).toEqual(['Turno 1', 'Turno 1 (lunes)', 'Turno 2', 'Turno 1']);
    const validation = validateRules117(loaded.values, form, { today: '2026-12-18' });
    expect(validation).toEqual({ valid: true, errors: {} });

    const added = { ...form, turns: [...form.turns, { id: 'nuevo', label: 'Turno 1' }] };
    await expect(saveRules117(d, allow, loaded.values, added, 1)).rejects.toThrow('Ya existe un turno con ese nombre.');
    expect(await d.store.listPending()).toHaveLength(0);

    const result = await saveRules117(d, allow, loaded.values, form, 1);
    expect(result.status).toBe('saved');
    const saved = await d.store.getRecord('setting', SETTING_ID);
    expect(saved?.fields.depositPercent).toBe(60);
  });

  it('dos sesiones: otra cambia una promoción y aquí un factor; se conservan los dos', async () => {
    const d = makeDeps();
    const prices = [
      { id: 'f100', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'f80', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'f75', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
      { id: 'promo', label: 'Promo', multiplier: '1.5', isBase: false, percent: '57.6923', isPromo: true },
    ];
    await seed(d, 1, { factors: JSON.stringify(prices), pricingMode: 'independent' });
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = {
      ...formFromRules117(loaded.values),
      factors: loaded.values.factors.map((row, index) => index === 0 ? { ...row, multiplier: '3' } : row),
    };
    const otherPrices = prices.map((row) => row.id === 'f75' ? { ...row, multiplier: '1.7' } : row);
    await seed(d, 2, { factors: JSON.stringify(otherPrices), pricingMode: 'independent' });

    const result = await saveRules117(d, allow, loaded.values, form, 1);
    expect(result.status).toBe('saved');
    const saved = await d.store.getRecord('setting', SETTING_ID);
    const factors = parseJson<typeof prices>(saved?.fields.factors);
    expect(factors.find((row) => row.id === 'f100')).toMatchObject({ multiplier: '3', isPromo: false });
    expect(factors.find((row) => row.id === 'f75')).toMatchObject({ multiplier: '1.7', isPromo: true });
    expect(factors.find((row) => row.id === 'promo')).toEqual(prices[3]);
  });

  it('una etiqueta con coma se guarda completa sin partirla', async () => {
    const d = makeDeps();
    const shifts = parseJson<{ id: string; label: string }[]>(SEED_SETTINGS.shifts);
    shifts[0]!.label = 'Mañana, temprano';
    await seed(d, 1, { shifts: JSON.stringify(shifts) });
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    expect(loaded.values.turns[0]).toEqual({ id: 't1', label: 'Mañana, temprano' });
    const form = { ...formFromRules117(loaded.values), advance: '60' };
    const result = await saveRules117(d, allow, loaded.values, form, 1);
    expect(result.status).toBe('saved');
    const saved = await d.store.getRecord('setting', SETTING_ID);
    const labels = parseJson<{ label: string }[]>(saved?.fields.shifts).map((shift) => shift.label);
    expect(labels).toEqual(['Mañana, temprano', 'Turno 1 (lunes)', 'Turno 2']);
  });

  it('quitar un turno usado y agregar otro lo apaga y agrega, nunca como renombre', async () => {
    const d = makeDeps();
    await seed(d, 1);
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const used = { ...loaded.values, usedShiftIds: ['t1', 't1-lunes', 't2'] };
    const form = {
      ...formFromRules117(used),
      turns: [
        { id: 't1', label: 'Turno 1' },
        { id: 't1-lunes', label: 'Turno 1 (lunes)' },
        { id: 'nuevo', label: 'Noche' },
      ],
    };
    const result = await saveRules117(d, allow, used, form, 1);
    expect(result.status).toBe('saved');
    const saved = await d.store.getRecord('setting', SETTING_ID);
    const shifts = parseJson<{ id: string; label: string; off?: boolean }[]>(saved?.fields.shifts);
    expect(shifts.find((shift) => shift.id === 't2')).toMatchObject({ id: 't2', label: 'Turno 2', off: true });
    expect(shifts.find((shift) => shift.id === 'nuevo')).toMatchObject({ id: 'nuevo', label: 'Noche' });
    expect(shifts.some((shift) => shift.id === 't2' && shift.label === 'Noche')).toBe(false);
    const meta = parseJson<{ ops: { kind: string }[] }[]>(await d.store.getMeta(DELIVERY_OPS_META));
    expect(meta[0]?.ops.map((op) => op.kind)).toEqual(['shift-off', 'shift-add']);
  });

  it('una cotización enviada conserva su factor efectivo y su precio final tras guardar precios nuevos', async () => {
    const d = makeDeps();
    await seed(d, 1);
    const { id: materialId } = await saveMaterial(d, null, {
      name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 10000, unitsPerPackage: 1,
      seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
    });
    const { id: modelId } = await saveModel(d, null, {
      name: 'Ramo ficticio', description: '', recipe: [{ materialId, measure: 'unidad', qty: '1', alternatives: [] }],
      variants: [], active: true,
    });
    const client = await saveClient(d, null, { name: 'Lía Ficticia', phone: '(555) 000 0001', channel: 'whatsapp', notes: '' });
    if (client.status !== 'saved') throw new Error('No se creó la clienta ficticia.');
    const catalog = await loadCatalog(d.store);
    const model = catalog.models.find((entry) => entry.id === modelId)!;
    const draft = editDraft(openBouquetQuote(model, catalog.materials, catalog.factors), { clientId: client.id });
    const savedDraft = await saveDraft(d, draft);
    await transitionQuote(d, savedDraft.id, 'enviada');
    const before = await d.store.getRecord('quote', savedDraft.id);
    expect(before?.fields.effectiveFactor).toBe('2.6000');
    expect(before?.fields.finalPriceCents).toBe(26000);

    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = {
      ...formFromRules117(loaded.values),
      factors: loaded.values.factors.map((row, index) => index === 0 ? { ...row, multiplier: '3' } : row),
    };
    const result = await saveRules117(d, allow, loaded.values, form, loaded.values.baseRevision);
    expect(result.status).toBe('saved');
    const after = await d.store.getRecord('quote', savedDraft.id);
    expect(after?.fields).toMatchObject({ status: 'enviada', effectiveFactor: '2.6000', finalPriceCents: 26000 });
  });

  it('no escribe si la sesión ya no está vigente', async () => {
    const d = makeDeps();
    await seed(d, 1);
    const loaded = readRulesFromRecords117(await d.store.listRecords());
    const form = { ...formFromRules117(loaded.values), advance: '60' };

    await expect(saveRules117(d, () => false, loaded.values, form)).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
    const saved = await d.store.getRecord('setting', SETTING_ID);
    expect(saved?.fields.depositPercent).toBe(SEED_SETTINGS.depositPercent);
  });
});
