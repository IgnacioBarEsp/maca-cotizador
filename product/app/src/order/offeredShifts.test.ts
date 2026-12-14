import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { offeredShifts, readOrders } from './repository';

// Fictitious rules (P-11, #95): «Tarde» was replaced by «Tarde nueva», and 25 December has no delivery.
const shifts = [
  { id: 'tarde-nueva', label: 'Tarde nueva', start: '16:00', end: '20:00', weekdays: [1, 2, 3, 4, 5, 6] },
  { id: 'manana', label: 'Mañana', start: '11:30', end: '14:30', weekdays: [2, 3, 4, 5, 6] },
  { id: 'tarde', label: 'Tarde', start: '16:00', end: '19:00', weekdays: [], off: true, replacedBy: 'tarde-nueva', lastWeekdays: [1, 2, 3, 4, 5, 6] },
];
const setting: LocalRecord = {
  entity: 'setting', id: SETTING_ID, revision: 3, lastOpId: null, updatedBy: null, seq: 3, deleted: false,
  fields: { ...SEED_SETTINGS, shifts: JSON.stringify(shifts), noDeliveryDates: JSON.stringify(['2026-12-25']) },
};

describe('turnos que ofrece el asistente del pedido (P-11, #95)', () => {
  it('lee las fechas sin envío del ajuste', () => {
    expect(readOrders([setting]).noDeliveryDates).toEqual(['2026-12-25']);
    expect(readOrders([]).noDeliveryDates).toEqual([]);
  });

  it('no ofrece el turno apagado y ordena por hora de inicio', () => {
    expect(offeredShifts(readOrders([setting]), '2026-12-15').map(({ id }) => id)).toEqual(['manana', 'tarde-nueva']);
  });

  it('una fecha sin envío no ofrece turnos, igual que un día sin turnos', () => {
    expect(offeredShifts(readOrders([setting]), '2026-12-25')).toEqual([]);
    expect(offeredShifts(readOrders([setting]), '2026-12-13')).toEqual([]);
  });
});
