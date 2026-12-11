import { describe, expect, it } from 'vitest';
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
  type DeliveryRules,
  type DeliveryShift,
} from '../src/domain/delivery';
import { validateRecord } from '../src/domain/dictionary';
import { SEED_SETTINGS } from '../src/domain/seed';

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

  it('no deja pasar los topes que la app anterior valida: 10 turnos contando los apagados', () => {
    const many: DeliveryRules = { ...rules(), shifts: Array.from({ length: MAX_SHIFTS }, (_, index) => ({ ...tarde, id: `t${index}` })) };
    expect(() => planShiftAdd(many, 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo')).toThrow('Caben 10 turnos');
    expect(() => planShiftEdit(many, 't0', { label: 'Tarde', start: '16:00', end: '21:00' }, 1, newId)).toThrow('Ya hay 10 turnos');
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
    expect(() => planShiftEdit(many, 't0', { label: 'Tarde', start: '10:00', end: '21:00' }, 1, newId, 0)).toThrow(/^(?!.*Quita uno).*ninguno se puede quitar/);
    expect(() => planShiftAdd(many, 0, { label: 'Domingo', start: '10:00', end: '12:00' }, 'domingo', 0)).toThrow(/^(?!.*Quita uno).*ninguno se puede quitar/);
    // Con una que sí se puede quitar, el aviso lo dice como antes.
    expect(() => planShiftEdit(many, 't0', { label: 'Tarde', start: '10:00', end: '21:00' }, 1, newId, 1)).toThrow('Quita uno que ningún pedido use');
  });
});
