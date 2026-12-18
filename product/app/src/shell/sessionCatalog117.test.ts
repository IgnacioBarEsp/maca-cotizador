import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Workshop117 } from '../quote/workshopCatalog117';
import { buildSessionCatalog117 } from './sessionCatalog117';

const host: Workshop117 = {
  workshop: 'uno',
  session: 'sesion',
  key: 'k1',
  dateLabel: 'Hoy',
  save: 'local',
  season: false,
  feed: { today: [], drafts: [], waiting: [], review: [], pending: 0 },
  sales: [],
};

function makeSetting(overrides: Partial<LocalRecord> = {}): LocalRecord {
  return {
    entity: 'setting',
    id: SETTING_ID,
    fields: SEED_SETTINGS,
    deleted: false,
    seq: 1,
    revision: 1,
    lastOpId: null,
    updatedBy: null,
    ...overrides,
  };
}

function requireCatalog(result: ReturnType<typeof buildSessionCatalog117>) {
  expect(result).not.toBeNull();
  return result!;
}

describe('buildSessionCatalog117', () => {
  it('returns an empty fallback catalog for guests without records', () => {
    const result = requireCatalog(buildSessionCatalog117([], host, true));

    expect(Array.isArray(result.data.bouquets)).toBe(true);
    expect(result.data.bouquets).toEqual([]);
    expect(result.data.supplies).toBeInstanceOf(Map);
    expect(result.data.supplies.size).toBe(0);
  });

  it('rejects linked sessions without records', () => {
    expect(buildSessionCatalog117([], host, false)).toBeNull();
  });

  it('rejects tombstoned settings and malformed globals for guests', () => {
    const tombstoned = makeSetting({ deleted: true });
    expect(buildSessionCatalog117([tombstoned], host, true)).toBeNull();

    const malformed = makeSetting({
      fields: { global: null },
    });
    expect(buildSessionCatalog117([malformed], host, true)).toBeNull();
  });

  it('accepts a valid setting for both guest and linked sessions', () => {
    const records = [makeSetting()];

    expect(buildSessionCatalog117(records, host, true)).not.toBeNull();
    expect(buildSessionCatalog117(records, host, false)).not.toBeNull();
  });

  it('returns distinct session keys across workshop scopes', () => {
    const records = [makeSetting()];
    const secondHost: Workshop117 = { ...host, workshop: 'dos', session: 'sesion2' };
    const first = requireCatalog(buildSessionCatalog117(records, host, false));
    const second = requireCatalog(buildSessionCatalog117(records, secondHost, false));

    expect(first.data.sessionKey).toBe('sesion');
    expect(first.data.workshop).toBe('uno');
    expect(second.data.sessionKey).toBe('sesion2');
    expect(second.data.workshop).toBe('dos');
    expect(first.data.sessionKey).not.toBe(second.data.sessionKey);
    expect(first.data.workshop).not.toBe(second.data.workshop);
  });
});
