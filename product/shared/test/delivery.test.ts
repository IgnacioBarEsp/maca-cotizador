import { describe, expect, it, vi } from 'vitest';
import {
  applyDeliveryOps,
  deliveryFields,
  insistOn,
  MAX_SHIFTS,
  noDeliveryWeekdays,
  planDateAdd,
  planEqualizeDays,
  planShiftAdd,
  planShiftEdit,
  planShiftRemove,
  planShiftUnreplace,
  planZoneRemove,
  readDeliveryRules,
  shiftOverlaps,
  shiftsForDate,
  type DeliveryOp,
  type DeliveryRules,
  type DeliveryShift,
} from '../src/domain/delivery';
import { validateRecord } from '../src/domain/dictionary';
import { SEED_SETTINGS, SETTING_ID } from '../src/domain/seed';
import {
  answerDeliveryQuestion, DELIVERY_OPS_META, DELIVERY_QUESTIONS_META, DELIVERY_RETRY_STOPS, DeliveryLockMovedError,
  hasDeliveryRetries, readDeliveryQuestions, rebaseDeliveryConflicts,
} from '../src/protocol/delivery-sync';
import { SyncEngine } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import type { Conflict, LocalRecord } from '../src/protocol/store';
import { PROTOCOL_VERSION } from '../src/protocol/types';

// Fictitious shifts: «Mañana» Tuesday to Saturday, «Tarde» Monday to Saturday, Sunday without delivery.
const manana: DeliveryShift = { id: 'manana', label: 'Mañana', start: '11:30', end: '14:30', weekdays: [2, 3, 4, 5, 6] };
const tarde: DeliveryShift = { id: 'tarde', label: 'Tarde', start: '16:00', end: '19:00', weekdays: [1, 2, 3, 4, 5, 6] };
const rules = (): DeliveryRules => ({
  shifts: [{ ...manana, weekdays: [...manana.weekdays] }, { ...tarde, weekdays: [...tarde.weekdays] }],
  zones: [{ id: 'sur', name: 'Zona Sur', suggestedCents: 8000 }],
  noDeliveryDates: ['2026-12-25'],
});
const today = '2026-12-11';
let ids = 0;
const newId = () => `nuevo-${(ids += 1)}`;

describe('turnos, días sin envío y zonas (P-11, #95)', () => {
  it('cuenta el día sin envío desde los turnos y lo escribe igual en noDeliveryWeekdays', () => {
    expect(noDeliveryWeekdays(rules().shifts)).toEqual([0]);
    const closed = applyDeliveryOps(rules(), [{ kind: 'shift-day', id: 'tarde', day: 1, on: false }]).rules;
    expect(noDeliveryWeekdays(closed.shifts)).toEqual([0, 1]);
    const fields = deliveryFields(closed, today);
    expect(JSON.parse(fields.noDeliveryWeekdays!)).toEqual([0, 1]);
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...fields })).toBeNull();
  });

  it('limpia al guardar las fechas sin envío que ya pasaron', () => {
    const fields = deliveryFields({ ...rules(), noDeliveryDates: ['2026-12-01', '2026-12-25', '2026-12-12'] }, today);
    expect(JSON.parse(fields.noDeliveryDates!)).toEqual(['2026-12-12', '2026-12-25']);
    expect(() => planDateAdd(rules(), '2026-12-10', today)).toThrow('ya pasó');
  });

  it('cambiar el nombre o las horas sin pedidos futuros edita el turno en su lugar', () => {
    const plan = planShiftEdit(rules(), 'tarde', { label: 'Tarde', start: '16:00', end: '20:00' }, 0, newId);
    expect(plan.replacementId).toBeNull();
    const after = applyDeliveryOps(rules(), plan.ops).rules;
    expect(after.shifts[1]).toEqual({ ...tarde, end: '20:00' });
  });

  it('nuevas horas con pedidos futuros crean un turno nuevo en su lugar y apagan el anterior, que conserva lo prometido', () => {
    const plan = planShiftEdit(rules(), 'tarde', { label: 'Tarde', start: '16:00', end: '20:00' }, 4, () => 'tarde-2');
    expect(plan).toMatchObject({ keptOrders: 4, replacementId: 'tarde-2' });
    const after = applyDeliveryOps(rules(), plan.ops).rules;
    expect(after.shifts.map(({ id }) => id)).toEqual(['manana', 'tarde-2', 'tarde']);
    expect(after.shifts[1]).toMatchObject({ id: 'tarde-2', start: '16:00', end: '20:00', weekdays: [1, 2, 3, 4, 5, 6] });
    expect(after.shifts[2]).toEqual({ ...tarde, weekdays: [], off: true, replacedBy: 'tarde-2', lastWeekdays: [1, 2, 3, 4, 5, 6] });
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(after, today) })).toBeNull();
  });

  it('«Deshacer» de horas nuevas deja la lista como estaba; si un pedido ya usa el turno nuevo, solo lo apaga (Orquestador)', () => {
    const replaced = applyDeliveryOps(rules(), planShiftEdit(rules(), 'tarde', { label: 'Tarde', start: '16:00', end: '20:00' }, 4, () => 'tarde-2').ops).rules;
    const undone = applyDeliveryOps(replaced, [planShiftUnreplace('tarde', 'tarde-2', 0)]);
    expect(undone.conflicts).toEqual([]);
    expect(undone.rules.shifts).toEqual(rules().shifts);
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(undone.rules, today) })).toBeNull();
    // An order already chose the new hours: the new shift stays, off, so that order keeps them.
    const kept = applyDeliveryOps(replaced, [planShiftUnreplace('tarde', 'tarde-2', 1)]).rules;
    expect(kept.shifts.map(({ id }) => id)).toEqual(['manana', 'tarde-2', 'tarde']);
    expect(kept.shifts[1]).toMatchObject({ id: 'tarde-2', weekdays: [], off: true, lastWeekdays: [1, 2, 3, 4, 5, 6] });
    expect(kept.shifts[2]).toEqual(tarde);
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(kept, today) })).toBeNull();
    // A day changed after the new hours is kept when going back.
    const lessDays = applyDeliveryOps(replaced, [{ kind: 'shift-day', id: 'tarde-2', day: 1, on: false }]).rules;
    expect(applyDeliveryOps(lessDays, [planShiftUnreplace('tarde', 'tarde-2', 0)]).rules.shifts[1]!.weekdays).toEqual([2, 3, 4, 5, 6]);
  });

  it('un turno con pedidos solo se apaga y vuelve con sus días; uno sin pedidos se quita y «Deshacer» lo devuelve en su lugar', () => {
    const off = planShiftRemove(rules(), 'manana', 2);
    expect(off.op).toEqual({ kind: 'shift-off', id: 'manana' });
    const apagado = applyDeliveryOps(rules(), [off.op]).rules;
    expect(apagado.shifts[0]).toMatchObject({ off: true, weekdays: [], lastWeekdays: [2, 3, 4, 5, 6] });
    expect(applyDeliveryOps(apagado, [off.undo]).rules.shifts[0]).toEqual(manana);

    const removal = planShiftRemove(rules(), 'manana', 0);
    const quitado = applyDeliveryOps(rules(), [removal.op]).rules;
    expect(quitado.shifts.map(({ id }) => id)).toEqual(['tarde']);
    expect(applyDeliveryOps(quitado, [removal.undo]).rules).toEqual(rules());
  });

  it('«Igualar» deja los días elegidos iguales al de origen: reemplaza sus turnos y nombra lo que se va', () => {
    const base = applyDeliveryOps(rules(), [planShiftAdd(rules(), 6, { label: 'Sábado temprano', start: '09:00', end: '11:00' }, 'sabado')]).rules;
    const plan = planEqualizeDays(base, 2, [3, 4, 5, 6]);
    expect(plan.losses).toEqual([{ day: 6, shiftId: 'sabado', label: 'Sábado temprano' }]);
    const after = applyDeliveryOps(base, plan.ops).rules;
    const names = (day: number) => after.shifts.filter((shift) => shift.weekdays.includes(day)).map(({ id }) => id).sort();
    for (const day of [3, 4, 5, 6]) expect(names(day)).toEqual(names(2));
    // The shift still exists, so its orders keep it; «Deshacer» puts every day back.
    expect(after.shifts.find(({ id }) => id === 'sabado')).toMatchObject({ weekdays: [] });
    expect(applyDeliveryOps(after, plan.undo).rules).toEqual(base);
  });

  it('avisa los cruces de un día sin bloquearlos, y bloquea un turno que termina antes de empezar', () => {
    const lunes = applyDeliveryOps(rules(), [planShiftAdd(rules(), 1, { label: 'Mañana de lunes', start: '12:00', end: '17:00' }, 'lunes')]).rules;
    expect(shiftOverlaps(lunes.shifts, 1)).toMatchObject([{ first: { id: 'lunes' }, second: { id: 'tarde' }, from: '16:00', until: '17:00' }]);
    expect(() => planShiftAdd(rules(), 1, { label: 'Al revés', start: '18:00', end: '17:00' }, 'x')).toThrow('terminar después');
    expect(validateRecord('setting', { ...SEED_SETTINGS, shifts: JSON.stringify([{ ...tarde, start: '19:00', end: '16:00' }]) })).toBe('bad_fields:shifts:elemento');
  });

  it('no deja pasar 10 turnos a la vista, contando los apagados; cambiar horas con pedidos no suma uno a la vista (D-057)', () => {
    const many: DeliveryRules = { ...rules(), shifts: Array.from({ length: MAX_SHIFTS }, (_, index) => ({ ...tarde, id: `t${index}` })) };
    expect(() => planShiftAdd(many, 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo')).toThrow('Caben 10 turnos');
    // Antes de D-057 esto también se bloqueaba; ahora la fila anterior queda escondida y no cuenta en los 10.
    const after = applyDeliveryOps(many, planShiftEdit(many, 't0', { label: 'Tarde', start: '16:00', end: '21:00' }, 1, newId).ops).rules;
    expect(after.shifts.filter((shift) => !shift.replacedBy)).toHaveLength(MAX_SHIFTS);
  });

  it('el asistente no ofrece turnos apagados ni en fechas sin envío, y conserva el turno que el pedido ya tiene', () => {
    const replaced = applyDeliveryOps(rules(), planShiftEdit(rules(), 'tarde', { label: 'Tarde', start: '16:00', end: '20:00' }, 1, () => 'tarde-2').ops).rules;
    expect(shiftsForDate(replaced, '2026-12-14').map(({ id }) => id)).toEqual(['tarde-2']);
    expect(shiftsForDate(replaced, '2026-12-14', 'tarde').map(({ id }) => id)).toEqual(['tarde-2', 'tarde']);
    expect(shiftsForDate(replaced, '2026-12-25')).toEqual([]);
    expect(shiftsForDate(replaced, '2026-12-13')).toEqual([]);
  });

  it('quitar una zona se deshace con la misma fila en su lugar', () => {
    const removal = planZoneRemove(rules(), 'sur');
    const after = applyDeliveryOps(rules(), [removal.op]).rules;
    expect(after.zones).toEqual([]);
    expect(applyDeliveryOps(after, [removal.undo]).rules.zones).toEqual(rules().zones);
  });

  it('lee el ajuste sembrado como válido y sin turnos apagados', () => {
    const seed = readDeliveryRules(SEED_SETTINGS);
    expect(seed.shifts.every((shift) => !shift.off)).toBe(true);
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(seed, today) })).toBeNull();
  });
});

describe('dos teléfonos: la misma operación sobre la lista nueva (P-11 ronda 2)', () => {
  const editTarde = () => planShiftEdit(rules(), 'tarde', { label: 'Tarde', start: '16:00', end: '20:00' }, 0, newId).ops;

  it('cambios en filas distintas, o en el mismo turno en días distintos, entran los dos sin preguntar', () => {
    const theirs = applyDeliveryOps(rules(), [{ kind: 'date-add', date: '2027-01-01' }, { kind: 'shift-day', id: 'tarde', day: 1, on: false }]).rules;
    const mine = applyDeliveryOps(theirs, [...editTarde(), { kind: 'shift-day', id: 'tarde', day: 2, on: false }]);
    expect(mine.conflicts).toEqual([]);
    expect(mine.rules.noDeliveryDates).toEqual(['2026-12-25', '2027-01-01']);
    expect(mine.rules.shifts[1]).toMatchObject({ end: '20:00', weekdays: [3, 4, 5, 6] });
  });

  it('si los dos hicieron lo mismo no cambia nada, y si el otro cambió el nombre entran el nombre y las horas', () => {
    const same = applyDeliveryOps(applyDeliveryOps(rules(), editTarde()).rules, editTarde());
    expect(same.conflicts).toEqual([]);
    const renamed = applyDeliveryOps(rules(), [{ kind: 'shift-edit', id: 'tarde', to: { label: 'Tarde larga', start: '16:00', end: '19:00' }, was: { label: 'Tarde', start: '16:00', end: '19:00' } }]).rules;
    const merged = applyDeliveryOps(renamed, editTarde());
    expect(merged.conflicts).toEqual([]);
    expect(merged.rules.shifts[1]).toMatchObject({ label: 'Tarde larga', end: '20:00' });
  });

  it('los dos cambiaron las horas con valores distintos: queda la otra y se pregunta; «Usar la mía» la escribe encima', () => {
    const theirs = applyDeliveryOps(rules(), [{ kind: 'shift-edit', id: 'tarde', to: { label: 'Tarde', start: '16:00', end: '21:00' }, was: { label: 'Tarde', start: '16:00', end: '19:00' } }]).rules;
    const result = applyDeliveryOps(theirs, editTarde());
    expect(result.rules).toEqual(theirs);
    expect(result.conflicts).toMatchObject([{ kind: 'changed', id: 'tarde', theirs: { end: '21:00' }, mine: { end: '20:00' } }]);
    const insisted = insistOn(result.conflicts[0]!);
    expect(applyDeliveryOps(theirs, [insisted!]).rules.shifts[1]).toMatchObject({ end: '20:00' });
  });

  it('el otro cambió las horas y creó un turno nuevo: la operación sigue replacedBy y cae en el vigente', () => {
    const theirs = applyDeliveryOps(rules(), planShiftEdit(rules(), 'tarde', { label: 'Tarde', start: '15:00', end: '19:00' }, 3, () => 'tarde-2').ops).rules;
    const mine = applyDeliveryOps(theirs, [{ kind: 'shift-day', id: 'tarde', day: 1, on: false }, { kind: 'shift-edit', id: 'tarde', to: { label: 'Tarde de semana', start: '16:00', end: '19:00' }, was: { label: 'Tarde', start: '16:00', end: '19:00' } }]);
    expect(mine.conflicts).toEqual([]);
    expect(mine.rules.shifts.find(({ id }) => id === 'tarde-2')).toMatchObject({ label: 'Tarde de semana', start: '15:00', weekdays: [2, 3, 4, 5, 6] });
    expect(mine.rules.shifts.find(({ id }) => id === 'tarde')).toMatchObject({ off: true, weekdays: [] });
  });

  it('el otro quitó el turno: la operación no lo inventa y lo pregunta', () => {
    const theirs = applyDeliveryOps(rules(), [{ kind: 'shift-remove', id: 'tarde' }]).rules;
    const mine = applyDeliveryOps(theirs, editTarde());
    expect(mine.rules).toEqual(theirs);
    expect(mine.conflicts).toMatchObject([{ kind: 'removed', id: 'tarde', label: 'Tarde' }]);
  });
});

describe('diccionario: el turno apagado que la app anterior sigue leyendo', () => {
  const withShifts = (shifts: unknown[]) => validateRecord('setting', { ...SEED_SETTINGS, shifts: JSON.stringify(shifts) });

  it('acepta off, replacedBy y lastWeekdays dentro de la fila, sin campos nuevos de primer nivel', () => {
    expect(withShifts([{ ...tarde, weekdays: [], off: true, replacedBy: 'tarde-2', lastWeekdays: [1, 2] }, { ...tarde, id: 'tarde-2' }])).toBeNull();
  });

  it('rechaza un turno apagado que todavía tiene días, uno que se reemplaza a sí mismo y tipos inválidos', () => {
    expect(withShifts([{ ...tarde, off: true }])).toBe('bad_fields:shifts:elemento');
    expect(withShifts([{ ...tarde, replacedBy: 'tarde' }])).toBe('bad_fields:shifts:elemento');
    expect(withShifts([{ ...tarde, off: 'sí' }])).toBe('bad_fields:shifts:elemento');
    expect(withShifts([{ ...tarde, lastWeekdays: [7] }])).toBe('bad_fields:shifts:elemento');
    expect(withShifts([{ ...tarde, start: '16:00', end: '16:00' }])).toBe('bad_fields:shifts:elemento');
  });
});

describe('revisión en la nube de #95: el tope de 10 turnos contando los apagados', () => {
  it('M2: cambiar de horario 8 veces un turno con pedidos apartados, volviendo a horas que ya tuvo, no deja a la tienda sin salida', () => {
    // Seed: 3 turnos; Turno 2 de 15:00 a 18:00. Cada cambio con pedidos esperando conserva la fila anterior.
    let current: DeliveryRules = readDeliveryRules(SEED_SETTINGS);
    let id = 't2';
    let error: string | null = null;
    for (const end of ['18:30', '19:00', '19:30', '20:00', '18:00', '18:30', '19:00', '19:30']) {
      try {
        const plan = planShiftEdit(current, id, { label: 'Turno 2', start: '15:00', end }, 3, newId);
        current = applyDeliveryOps(current, plan.ops).rules;
        id = plan.replacementId ?? id;
      } catch (caught) {
        error = caught instanceof Error ? caught.message : String(caught);
        break;
      }
    }
    expect(error).toBeNull();
    // Volver a unas horas que una fila apagada ya tiene la enciende otra vez: no hace falta otra fila.
    expect(current.shifts).toHaveLength(7);
    const live = current.shifts.filter((shift) => !shift.off);
    expect(live.map(({ id: shiftId, end }) => [shiftId, end])).toEqual([['t1', '14:30'], ['t1-lunes', '14:30'], [id, '19:30']]);
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(current, today) })).toBeNull();
    // Una operación vieja sobre cualquier fila de la cadena cae en el turno vigente.
    expect(applyDeliveryOps(current, [{ kind: 'shift-day', id: 't2', day: 1, on: false }]).rules.shifts.find((shift) => shift.id === id)!.weekdays)
      .not.toContain(1);
  });

  it('M2: la fila que vuelve conserva a sus pedidos lo prometido, y «Deshacer» la apaga otra vez detrás del turno que la reemplazó', () => {
    const replaced = applyDeliveryOps(rules(), planShiftEdit(rules(), 'tarde', { label: 'Tarde', start: '16:00', end: '20:00' }, 4, () => 'tarde-2').ops).rules;
    const plan = planShiftEdit(replaced, 'tarde-2', { label: 'Tarde', start: '16:00', end: '19:00' }, 2, () => 'tarde-3');
    expect(plan).toMatchObject({ replacementId: 'tarde', reused: true, keptOrders: 2 });
    const back = applyDeliveryOps(replaced, plan.ops).rules;
    expect(back.shifts.map(({ id }) => id)).toEqual(['manana', 'tarde', 'tarde-2']);
    expect(back.shifts[1]).toEqual(tarde);
    expect(back.shifts[2]).toMatchObject({ id: 'tarde-2', start: '16:00', end: '20:00', off: true, weekdays: [], replacedBy: 'tarde' });
    // Aplicar dos veces la misma operación no cambia nada.
    expect(applyDeliveryOps(back, plan.ops).rules).toEqual(back);
    // «Deshacer»: tarde-2 vuelve con sus días y la fila de 16:00 a 19:00 queda apagada y escondida otra vez, como estaba.
    const undone = applyDeliveryOps(back, [planShiftUnreplace('tarde-2', 'tarde', 4, true)]).rules;
    expect(undone).toEqual(replaced);
  });

  it('M2: si no hay fila que quitar, el aviso no pide quitar una que ningún pedido use', () => {
    const many: DeliveryRules = { ...rules(), shifts: Array.from({ length: MAX_SHIFTS }, (_, index) => ({ ...tarde, id: `t${index}`, start: `1${index}:00`, end: '20:00' })) };
    expect(() => planShiftAdd(many, 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo', 0)).toThrow(/^(?!.*Quita uno).*ninguno se puede quitar/);
    // Con una que sí se puede quitar, el aviso lo dice como antes. Cambiar horas ya no llega a este tope (D-057; ver su tope técnico abajo).
    expect(() => planShiftAdd(many, 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo', 1)).toThrow('Quita uno que ningún pedido use');
  });
});

describe('D-057: las filas anteriores escondidas no cuentan en el tope de 10 turnos (2b.4)', () => {
  // A chain of earlier rows of «Tarde», each hidden behind the next one, all off: kept only for their orders.
  const hidden = (count: number, head = 'tarde'): DeliveryShift[] => Array.from({ length: count }, (_, index) => ({
    id: `antes-${index}`, label: 'Tarde', start: '16:00', end: `${String(20 + (index % 3)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`,
    weekdays: [], off: true, lastWeekdays: [1, 2, 3, 4, 5, 6], replacedBy: index === count - 1 ? head : `antes-${index + 1}`,
  }));
  const visible = (count: number): DeliveryShift[] => Array.from({ length: count }, (_, index) => ({
    ...tarde, id: index === 0 ? 'tarde' : `t${index}`, start: `${String(index).padStart(2, '0')}:00`, end: '23:00', weekdays: [1, 2, 3, 4, 5, 6],
  }));
  const withShifts = (shifts: DeliveryShift[]) => validateRecord('setting', { ...SEED_SETTINGS, shifts: JSON.stringify(shifts) });

  it('ocho cambios de horario distintos en un turno con pedidos apartados no dejan a la tienda sin salida (re-revisión, resto de M2)', () => {
    let current: DeliveryRules = readDeliveryRules(SEED_SETTINGS);
    let id = 't2';
    let error: string | null = null;
    for (const end of ['18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00']) {
      try {
        const plan = planShiftEdit(current, id, { label: 'Turno 2', start: '15:00', end }, 3, newId, 0);
        current = applyDeliveryOps(current, plan.ops).rules;
        id = plan.replacementId ?? id;
      } catch (caught) {
        error = caught instanceof Error ? caught.message : String(caught);
        break;
      }
    }
    expect(error).toBeNull();
    // 3 turnos a la vista y 8 filas anteriores escondidas, sin borrar ninguna: los recibos siguen leyendo su turno.
    expect(current.shifts.filter((shift) => !shift.replacedBy)).toHaveLength(3);
    expect(current.shifts).toHaveLength(11);
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(current, today) })).toBeNull();
  });

  it('el Worker y la app validan 10 turnos a la vista y a lo más MAX_STORED_SHIFTS filas en total', async () => {
    const { MAX_STORED_SHIFTS } = await import('../src/domain/delivery');
    expect(MAX_STORED_SHIFTS).toBe(30);
    expect(withShifts([...visible(MAX_SHIFTS), ...hidden(5)])).toBeNull();
    expect(withShifts([...visible(MAX_SHIFTS + 1), ...hidden(2)])).toBe('bad_fields:shifts:lista');
    expect(withShifts([...visible(3), ...hidden(MAX_STORED_SHIFTS - 3)])).toBeNull();
    expect(withShifts([...visible(3), ...hidden(MAX_STORED_SHIFTS - 2)])).toBe('bad_fields:shifts:lista');
  });

  it('con 10 turnos a la vista se pueden cambiar horas con pedidos; agregar otro pide quitar uno y habla solo de los 10', () => {
    const full: DeliveryRules = { ...rules(), shifts: [...visible(MAX_SHIFTS), ...hidden(4)] };
    const plan = planShiftEdit(full, 'tarde', { label: 'Tarde', start: '00:00', end: '22:00' }, 2, () => 'tarde-nueva', 0);
    const after = applyDeliveryOps(full, plan.ops);
    expect(after.conflicts).toEqual([]);
    expect(after.rules.shifts.filter((shift) => !shift.replacedBy)).toHaveLength(MAX_SHIFTS);
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(after.rules, today) })).toBeNull();
    for (const removable of [undefined, 1, 0]) {
      let text = '';
      try {
        planShiftAdd(full, 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo', removable);
      } catch (caught) {
        text = caught instanceof Error ? caught.message : '';
      }
      expect(text).toMatch(/10 turnos/);
      expect(text).not.toMatch(/anteriores|guardados/);
      expect(text.includes('Quita uno')).toBe(removable !== 0);
    }
    // 9 a la vista y 4 escondidas: cabe otro.
    const nine: DeliveryRules = { ...rules(), shifts: [...visible(MAX_SHIFTS - 1), ...hidden(4)] };
    const added = applyDeliveryOps(nine, [planShiftAdd(nine, 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo')]);
    expect(added.conflicts).toEqual([]);
    expect(added.rules.shifts.filter((shift) => !shift.replacedBy)).toHaveLength(MAX_SHIFTS);
    // Al reaplicar sobre una lista con 10 a la vista, el turno nuevo no cabe y se pregunta.
    expect(applyDeliveryOps(full, [{ kind: 'shift-add', shift: { ...tarde, id: 'otro' }, index: 0 }]).conflicts).toMatchObject([{ kind: 'full', list: 'shifts' }]);
  });

  it('«Deshacer» unas horas con 10 turnos a la vista deja la fila que ya tiene pedidos escondida, sin pasar de 10', () => {
    const full: DeliveryRules = { ...rules(), shifts: visible(MAX_SHIFTS) };
    const plan = planShiftEdit(full, 'tarde', { label: 'Tarde', start: '00:00', end: '22:00' }, 2, () => 'tarde-nueva', 0);
    const replaced = applyDeliveryOps(full, plan.ops).rules;
    // Un pedido ya tomó las horas nuevas: la fila nueva se conserva para él.
    const undone = applyDeliveryOps(replaced, [planShiftUnreplace('tarde', 'tarde-nueva', 1)]).rules;
    expect(undone.shifts.filter((shift) => !shift.replacedBy)).toHaveLength(MAX_SHIFTS);
    expect(undone.shifts.find(({ id }) => id === 'tarde')).toMatchObject({ start: '00:00', end: '23:00', weekdays: [1, 2, 3, 4, 5, 6] });
    expect(undone.shifts.find(({ id }) => id === 'tarde-nueva')).toMatchObject({ off: true, weekdays: [], replacedBy: 'tarde' });
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(undone, today) })).toBeNull();
    // Con espacio, «Deshacer» sigue como antes: la fila nueva queda apagada a la vista.
    const roomy = applyDeliveryOps(rules(), planShiftEdit(rules(), 'tarde', { label: 'Tarde', start: '16:00', end: '20:00' }, 2, () => 'tarde-2').ops).rules;
    expect(applyDeliveryOps(roomy, [planShiftUnreplace('tarde', 'tarde-2', 1)]).rules.shifts.find(({ id }) => id === 'tarde-2'))
      .not.toHaveProperty('replacedBy');
  });

  it('al tope técnico el aviso es honesto: cuenta las anteriores guardadas y solo pide quitar una si se puede', async () => {
    const { MAX_STORED_SHIFTS } = await import('../src/domain/delivery');
    const stored: DeliveryRules = { ...rules(), shifts: [...visible(3), ...hidden(MAX_STORED_SHIFTS - 3)] };
    const edit = (removable?: number) => () => planShiftEdit(stored, 'tarde', { label: 'Tarde', start: '00:00', end: '21:45' }, 2, newId, removable);
    expect(edit(0)).toThrow(`Ya hay ${MAX_STORED_SHIFTS} turnos guardados, contando los anteriores que conservan sus pedidos, y ninguno se puede quitar. Por ahora no se pueden cambiar estas horas.`);
    expect(edit(1)).toThrow(`Ya hay ${MAX_STORED_SHIFTS} turnos guardados, contando los anteriores que conservan sus pedidos. Quita uno que ningún pedido use para cambiar estas horas.`);
    expect(() => planShiftAdd(stored, 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo', 0)).toThrow(`Ya hay ${MAX_STORED_SHIFTS} turnos guardados`);
    // Reaplicado en el otro teléfono: no cabe y se pregunta, sin escribir nada.
    const replace = { kind: 'shift-replace' as const, id: 'tarde', replacement: { ...tarde, id: 'tarde-x', start: '00:00', end: '21:45' }, was: { label: 'Tarde', start: '00:00', end: '23:00' } };
    expect(applyDeliveryOps(stored, [replace]).conflicts).toMatchObject([{ kind: 'full', list: 'shifts' }]);
    // Volver a horas que una fila anterior ya tiene sigue funcionando en el tope: no agrega fila.
    const back = planShiftEdit(stored, 'tarde', { label: 'Tarde', start: '16:00', end: '20:00' }, 2, newId, 0);
    expect(back.reused).toBe(true);
    expect(applyDeliveryOps(stored, back.ops).rules.shifts).toHaveLength(MAX_STORED_SHIFTS);
  });
});

describe('segunda re-revisión en la nube de #95: «Deshacer» reaplicado, fila escondida que vuelve y el tope de 16 KB', () => {
  const visible = (count: number): DeliveryShift[] => Array.from({ length: count }, (_, index) => ({
    id: index === 0 ? 'tarde' : `t${index}`, label: index === 0 ? 'Tarde' : `Turno ${index}`,
    start: `${String(index).padStart(2, '0')}:00`, end: '23:00', weekdays: [1, 2, 3, 4, 5, 6],
  }));
  const shown = (current: DeliveryRules) => current.shifts.filter((shift) => !shift.replacedBy).length;

  it('m-N2: el otro teléfono quitó la fila nueva y volvió a 10 turnos; «Deshacer» reaplicado se pregunta y no deja 11 a la vista', () => {
    const full: DeliveryRules = { ...rules(), shifts: visible(MAX_SHIFTS) };
    // Teléfono A: «Tarde» tiene pedidos apartados y cambia de horas; la fila anterior queda escondida (D-057).
    const plan = planShiftEdit(full, 'tarde', { label: 'Tarde', start: '00:00', end: '22:00' }, 2, () => 'tarde-nueva', 0);
    const server = applyDeliveryOps(full, plan.ops).rules;
    expect(shown(server)).toBe(MAX_SHIFTS);
    // Teléfono B: la fila nueva no tiene pedidos y la quita; luego agrega otro turno y vuelve a 10 a la vista.
    const removed = applyDeliveryOps(server, [planShiftRemove(server, 'tarde-nueva', 0).op]).rules;
    const other = applyDeliveryOps(removed, [planShiftAdd(removed, 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo')]).rules;
    expect(shown(other)).toBe(MAX_SHIFTS);
    // Teléfono A tocó «Deshacer» sin red: al reaplicarlo, «Tarde» volvería a la vista sin esconder nada a cambio.
    const rebased = applyDeliveryOps(other, [planShiftUnreplace('tarde', 'tarde-nueva', 0)]);
    expect(rebased.conflicts).toMatchObject([{ kind: 'full', list: 'shifts', op: { kind: 'shift-unreplace' } }]);
    expect(rebased.rules).toEqual(other);
    expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(rebased.rules, today) })).toBeNull();
    // Con espacio, el mismo «Deshacer» sí entra: «Tarde» vuelve a la vista con sus horas.
    const roomy = applyDeliveryOps(removed, [planShiftUnreplace('tarde', 'tarde-nueva', 0)]);
    expect(roomy.conflicts).toEqual([]);
    expect(shown(roomy.rules)).toBe(MAX_SHIFTS);
    expect(roomy.rules.shifts.find(({ id }) => id === 'tarde')).toMatchObject({ start: '00:00', end: '23:00', weekdays: [1, 2, 3, 4, 5, 6] });
    expect(roomy.rules.shifts.find(({ id }) => id === 'tarde')).not.toHaveProperty('replacedBy');
  });

  it('una fila anterior escondida vuelve («Volver a ponerlo») aunque haya 10 a la vista: no cuenta en los 10 (D-057)', () => {
    const full: DeliveryRules = { ...rules(), shifts: visible(MAX_SHIFTS) };
    const before: DeliveryShift = { ...tarde, id: 'tarde-antes', end: '18:00', weekdays: [], off: true, lastWeekdays: [1, 2], replacedBy: 'tarde' };
    for (const kind of ['shift-restore', 'shift-add'] as const) {
      const back = applyDeliveryOps(full, [{ kind, shift: before, index: 0 }]);
      expect(back.conflicts).toEqual([]);
      expect(back.rules.shifts).toHaveLength(MAX_SHIFTS + 1);
      expect(shown(back.rules)).toBe(MAX_SHIFTS);
      expect(validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields(back.rules, today) })).toBeNull();
    }
    // Una fila a la vista con 10 a la vista sí se pregunta.
    expect(applyDeliveryOps(full, [{ kind: 'shift-restore', shift: { ...before, replacedBy: undefined, off: undefined, weekdays: [1] }, index: 0 }]).conflicts)
      .toMatchObject([{ kind: 'full', list: 'shifts' }]);
  });

  it('m-N3: 30 filas con ids de 64 y nombres de 120 con acentos caben en los 16 KB; con caracteres de 3 bytes no, y se rechazan sin guardarse', async () => {
    const { MAX_STORED_SHIFTS } = await import('../src/domain/delivery');
    const { JSON_FIELD_MAX_BYTES, SHORT_TEXT_MAX } = await import('../src/domain/dictionary');
    const id = (index: number) => `${String(index).padStart(2, '0')}`.padEnd(64, 'x');
    const longest = (letter: string): DeliveryShift[] => Array.from({ length: MAX_STORED_SHIFTS }, (_, index) => ({
      id: id(index), label: letter.repeat(SHORT_TEXT_MAX), start: '10:00', end: '23:00', weekdays: [], off: true,
      lastWeekdays: [0, 1, 2, 3, 4, 5, 6], ...(index < MAX_STORED_SHIFTS - 1 ? { replacedBy: id(index + 1) } : {}),
    }));
    const bytes = (shifts: DeliveryShift[]) => new TextEncoder().encode(deliveryFields({ ...rules(), shifts }, today).shifts!).length;
    const withShifts = (shifts: DeliveryShift[]) => validateRecord('setting', { ...SEED_SETTINGS, ...deliveryFields({ ...rules(), shifts }, today) });
    // ASCII y acentos (2 bytes, como «ñ» o «é»): caben con holgura.
    for (const letter of ['a', 'ñ']) {
      expect(bytes(longest(letter))).toBeLessThanOrEqual(JSON_FIELD_MAX_BYTES);
      expect(withShifts(longest(letter))).toBeNull();
    }
    // Caracteres de 3 bytes («…», «€») en los 120 de cada nombre: pasan de 16 KB y el validador lo rechaza (no se guarda).
    expect(bytes(longest('…'))).toBeGreaterThan(JSON_FIELD_MAX_BYTES);
    expect(withShifts(longest('…'))).toBe('bad_fields:shifts:tamaño');
  });
});

describe('recuperación del reintento de entregas (D-059)', () => {
  const dateOp = { kind: 'date-add', date: '2026-12-27' } as const;
  const shiftEdit = planShiftEdit(rules(), tarde.id, { label: tarde.label, start: tarde.start, end: '19:30' }, 0, newId).ops[0]!;

  async function staleDelivery(ops: DeliveryOp[] = [dateOp], currentRules = rules()) {
    const store = new MemoryRecordStore();
    const current: LocalRecord = {
      entity: 'setting', id: SETTING_ID, revision: 2, seq: 2, deleted: false, lastOpId: 'otra-escritura',
      updatedBy: 'otro-teléfono', fields: { ...SEED_SETTINGS, ...deliveryFields(currentRules, today) },
    };
    const conflict: Conflict = {
      opId: 'escritura-vieja',
      op: {
        opId: 'escritura-vieja', deviceId: 'este-teléfono', entity: 'setting', entityId: SETTING_ID,
        kind: 'update', protocolVersion: PROTOCOL_VERSION, baseRevision: 1,
        fields: { noDeliveryDates: JSON.stringify([dateOp.date]) },
      },
      current,
    };
    await store.applyPullPage([current], {
      [DELIVERY_OPS_META]: JSON.stringify([{ ref: 'vieja', opId: conflict.opId, key: '', ops }]),
    }, [conflict]);
    const offline = async () => ({ status: 503, body: { error: 'bad_request' as const } });
    const engine = new SyncEngine(store, { push: offline, pull: offline }, {
      deviceId: 'este-teléfono', deviceCode: 'A1',
    }, () => 'escritura-nueva');
    return { store, engine };
  }

  it('cuenta la poda fallida hasta el tope y conserva el aviso y las operaciones', async () => {
    const deps = await staleDelivery();
    vi.spyOn(deps.store, 'listPending').mockRejectedValue(new Error('No se pudo leer la cola'));
    for (let pass = 0; pass < DELIVERY_RETRY_STOPS; pass += 1) {
      expect(await hasDeliveryRetries(deps.store)).toBe(true);
      await expect(rebaseDeliveryConflicts(deps, today)).rejects.toThrow('No se pudo leer la cola');
    }
    expect(await hasDeliveryRetries(deps.store)).toBe(false);
    await expect(rebaseDeliveryConflicts(deps, today)).resolves.toEqual({ rebased: 0, questions: 0 });
    expect(await deps.store.listConflicts()).toHaveLength(1);
    expect(JSON.parse((await deps.store.getMeta(DELIVERY_OPS_META))!)).toMatchObject([
      { ops: [dateOp], stops: DELIVERY_RETRY_STOPS },
    ]);
  });

  it('contesta la pregunta que se tocó aunque se revierta una copia idéntica de otra', async () => {
    const currentRules = rules();
    currentRules.shifts[1]!.end = '20:00';
    const deps = await staleDelivery([shiftEdit, dateOp], currentRules);
    const conflict = applyDeliveryOps(currentRules, [shiftEdit]).conflicts[0]!;
    const first = { conflict, restore: null };
    const second = { conflict: { ...conflict, id: manana.id }, restore: null };
    await deps.store.setMeta({ [DELIVERY_QUESTIONS_META]: JSON.stringify([first, second]) });
    const visible = await readDeliveryQuestions(deps.store);
    const update = vi.spyOn(deps.engine, 'update').mockRejectedValue(new DeliveryLockMovedError());

    await expect(rebaseDeliveryConflicts(deps, today)).rejects.toBeInstanceOf(DeliveryLockMovedError);
    expect(update).toHaveBeenCalledTimes(3);
    await answerDeliveryQuestion(deps, visible[1]!.id, 'theirs', today);
    expect(await readDeliveryQuestions(deps.store)).toMatchObject([first]);
  });

  it('reanuda la fecha si el proceso cierra después de preparar la reaplicación', async () => {
    const deps = await staleDelivery();
    const restarted = await staleDelivery();
    const persist = deps.store.setMeta.bind(deps.store);
    vi.spyOn(deps.store, 'setMeta').mockImplementation(async (entries) => {
      await persist(entries);
      if (!(DELIVERY_QUESTIONS_META in entries)) return;
      await restarted.store.setMeta({
        [DELIVERY_OPS_META]: await deps.store.getMeta(DELIVERY_OPS_META),
        [DELIVERY_QUESTIONS_META]: await deps.store.getMeta(DELIVERY_QUESTIONS_META),
      });
      throw new Error('Cierre simulado antes de encolar');
    });

    await expect(rebaseDeliveryConflicts(deps, today)).rejects.toThrow('Cierre simulado antes de encolar');
    expect(await hasDeliveryRetries(restarted.store)).toBe(true);
    expect(await rebaseDeliveryConflicts(restarted, today)).toEqual({ rebased: 1, questions: 0 });
    const setting = await restarted.store.getRecord('setting', SETTING_ID);
    expect(readDeliveryRules(setting!.fields).noDeliveryDates).toContain(dateOp.date);
    expect(await restarted.store.listConflicts()).toEqual([]);
  });

  it('limpia en la siguiente pasada el aviso de una fecha ya reaplicada', async () => {
    const deps = await staleDelivery();
    const update = vi.spyOn(deps.engine, 'update');
    vi.spyOn(deps.store, 'clearConflict').mockRejectedValueOnce(new Error('No se pudo limpiar el aviso'));
    await expect(rebaseDeliveryConflicts(deps, today)).rejects.toThrow('No se pudo limpiar el aviso');
    expect(await hasDeliveryRetries(deps.store)).toBe(true);
    expect(await rebaseDeliveryConflicts(deps, today)).toEqual({ rebased: 0, questions: 0 });
    expect(update).toHaveBeenCalledTimes(1);
    expect(await deps.store.listConflicts()).toEqual([]);
    expect((await deps.store.listPending()).map(({ op }) => op.opId)).toEqual(['escritura-nueva']);
  });
});
