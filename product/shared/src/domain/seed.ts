// Global settings seeded by the first server migration (10-data-model §4.1). Values come from the published
// policies of MACA (E-007 H6) and from D-012/D-029/D-044; all are editable assumptions reviewed with MACA (D-027).

import type { Fields } from '../protocol/types';

export const SETTING_ID = 'global';
export const SEED_AUTHOR = 'sistema';
export const SEED_CREATED_AT = '2026-11-13T00:00:00Z';

export const SEED_SETTINGS: Fields = {
  createdBy: SEED_AUTHOR,
  createdAt: SEED_CREATED_AT,
  factors: JSON.stringify([
    { id: 'f100', label: '100 %', multiplier: '2.6', isBase: true },
    { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false },
    { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false },
  ]),
  depositPercent: 50,
  leadTimeHours: 48,
  // Two delivery shifts without exact hours in the posts; turn 1 follows "¿Cómo comprar?" and Mondays start at 12:30.
  shifts: JSON.stringify([
    { id: 't1', label: 'Turno 1', start: '11:30', end: '14:30', weekdays: [2, 3, 4, 5, 6] },
    { id: 't1-lunes', label: 'Turno 1 (lunes)', start: '12:30', end: '14:30', weekdays: [1] },
    { id: 't2', label: 'Turno 2', start: '15:00', end: '18:00', weekdays: [1, 2, 3, 4, 5, 6] },
  ]),
  noDeliveryWeekdays: JSON.stringify([0]),
  noDeliveryDates: JSON.stringify([]),
  specialDates: JSON.stringify([]),
  shiftChangeCutoff: '20:00',
  cancelWindowHours: 48,
  settleBeforeShipping: true,
  zones: JSON.stringify([]),
  retentionClientMonths: 24,
  retentionRecipientDays: 30,
  retentionOpenQuoteDays: 90,
};
