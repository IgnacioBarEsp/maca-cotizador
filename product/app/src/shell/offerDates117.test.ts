import { describe, expect, it } from 'vitest';
import { defaultDates547, encodeDates547 } from '../../../shared/src/domain/dates117';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import type { Conflict } from '../../../shared/src/protocol/store';
import { PROTOCOL_VERSION, type EntityName, type Fields, type Operation, type RemoteRecord } from '../../../shared/src/protocol/types';
import { datesConflict547, offerDates547 } from './offerDates117';

const datesWith = (id: string, name: string, pct: string) => encodeDates547({
  ...defaultDates547(),
  promos: [{ id, name, from: '2026-12-01', to: '2026-12-31', pct }],
});

function operation(fields: Fields, entity: EntityName = 'setting', entityId = SETTING_ID): Operation {
  return {
    opId: `${entity}-${entityId}-${Object.keys(fields).join('-') || 'vacio'}`,
    deviceId: 'dev-ficticio',
    entity,
    entityId,
    kind: 'update',
    fields,
    baseRevision: 1,
    protocolVersion: PROTOCOL_VERSION,
  };
}

function current(fields: Fields, revision = 2): RemoteRecord {
  return {
    entity: 'setting',
    id: SETTING_ID,
    revision,
    lastOpId: null,
    updatedBy: null,
    seq: revision,
    deleted: false,
    fields,
  };
}

function conflict(op: Operation, server: RemoteRecord): Conflict {
  return { opId: op.opId, op, current: server };
}

describe('promociones ofrecidas con conflictos', () => {
  const local = datesWith('local', 'Local', '10');
  const server = datesWith('servidor', 'Servidor', '20');

  it('un conflicto de otro registro o de otro campo no oculta las promociones locales', () => {
    const quoteConflict = conflict(
      operation({}, 'quote', 'cotizacion-1'),
      { ...current({}), entity: 'quote', id: 'cotizacion-1' },
    );
    expect(datesConflict547([quoteConflict])).toBeNull();
    expect(offerDates547(local, [quoteConflict])?.promos.map(({ id }) => id)).toEqual(['local']);

    const priceConflict = conflict(operation({ factors: '[]' }), current({ factors: '[]' }));
    expect(datesConflict547([priceConflict])).toBeNull();
    expect(offerDates547(local, [priceConflict])?.promos.map(({ id }) => id)).toEqual(['local']);
  });

  it('un conflicto de dates117 ofrece las promociones de la última revisión del servidor', () => {
    const older = conflict(operation({ dates117: local }), current({ dates117: datesWith('viejo', 'Viejo', '5') }, 3));
    const latest = conflict(operation({ dates117: local }), current({ dates117: server }, 5));
    expect(datesConflict547([older, latest])).toBe(latest);
    expect(offerDates547(local, [older, latest])?.promos.map(({ id }) => id)).toEqual(['servidor']);
  });
});
