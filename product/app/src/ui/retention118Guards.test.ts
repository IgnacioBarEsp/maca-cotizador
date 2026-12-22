import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Settings118, type Settings118Props } from './Settings118.web';
import { Bin555 } from './Bin555.web';
import { DEFAULT_PREFS117 } from './prefs117';
import { DEFAULT_WORKSHOP_STYLE_118 } from './workshopStyle118';
import {
  retentionPendingActions118,
  retentionPendingKeys118,
  retentionSelectionRef118,
  type RetentionUiPort118,
} from './retentionUi118';
import type { RetentionProjectionResponse118 } from '../../../shared/src/domain/retention-api118';
import type { BinEntry555 } from '../catalog/bin555';

const now = '2026-12-21T10:00:00.000Z';

function projection(partial: Partial<RetentionProjectionResponse118> = {}): RetentionProjectionResponse118 {
  return {
    workshopId: 'taller-ficticio',
    epoch: 'epoch-ficticia',
    admin: true,
    policy: {
      state: 'off', purgeEnabled: false, purgeEligibleFrom: null, purgeAfterDays: 30,
      autoArchiveDeliveredDays: 7, policyEpoch: '', confirmedBy: null, confirmedAt: null,
      dataEpoch: 'epoch-ficticia', revision: 0, lastRunAt: null, lastRunResult: null, lastRunSummary: null,
    },
    actions: [], audit: [],
    ...partial,
  };
}

const port: RetentionUiPort118 = {
  load: async () => projection(),
  setPolicy: async () => ({ ...projection(), status: 'applied' }),
  act: async () => ({ ...projection(), status: 'applied' }),
  undo: async () => ({ ...projection(), status: 'applied' }),
};

function settingsProps(extra: Partial<Settings118Props> = {}): Settings118Props {
  return {
    admin: true, canCatalog: true, back: () => {}, appearance: 'Día', onAppearance: () => {},
    allowGuest: true, guestAccess: false, onGuestAccess: () => {},
    shelfMode: 'Al entregar', onShelfMode: () => undefined, onStock: () => {}, onRules: () => {},
    prefs118: { ...DEFAULT_PREFS117, audio: false, vibration: false },
    stylePrefs118: { ...DEFAULT_WORKSHOP_STYLE_118 },
    onPrefs118: () => {}, onStylePrefs118: () => {},
    ...extra,
  };
}

const binPort = {
  load: async () => [] as BinEntry555[],
  admin: true,
  restore: async () => ({ status: 'restored' as const }),
  reactivate: async () => ({ status: 'reactivated' as const, returnsTo: 'confirmado' as const }),
};

describe('retención #651: superficies reales y guardas de UI', () => {
  it('en modo local Ajustes explica la causa y no ofrece activación destructiva', () => {
    const page = renderToStaticMarkup(createElement(Settings118, settingsProps()));
    expect(page).toContain('data-testid="cleanup118-readonly"');
    expect(page).toContain('no se borra nada');
    expect(page).not.toContain('data-testid="cleanup-enable"');
    expect(page).not.toContain('data-testid="cleanup-disable"');
    expect(page).not.toContain('data-testid="cleanup-enable-confirm"');
  });

  it('con sesión autenticada no preselecciona la purga ni muestra confirmación antes de leer', () => {
    const page = renderToStaticMarkup(createElement(Settings118, settingsProps({ retention: port })));
    expect(page).toContain('data-testid="cleanup-loading"');
    expect(page).not.toContain('data-testid="cleanup-enable-confirm"');
    expect(page).not.toContain('data-testid="cleanup-disable-confirm"');
  });

  it('colaboradora no ve Limpieza ni acciones manuales de la Papelera', () => {
    const settings = renderToStaticMarkup(createElement(Settings118, settingsProps({ admin: false, retention: port })));
    expect(settings).not.toContain('Limpieza del taller');
    expect(settings).not.toContain('cleanup-enable');
    const bin = renderToStaticMarkup(createElement(Bin555, {
      port: { ...binPort, admin: false }, snapshot: '[]', back: () => {}, manual: port,
    }));
    expect(bin).toContain('data-testid="bin-ask-admin"');
    expect(bin).not.toContain('bin-manual-delete-selected');
    expect(bin).not.toContain('bin-manual-empty');
    expect(bin).not.toContain('bin-manual-undo');
  });

  it('oculta solo los elementos de acciones pendientes y exige revisión efectiva para seleccionar', () => {
    const pending = projection({
      actions: [{
        actionId: 'a1', actionKind: 'delete', status: 'pending', revision: 1,
        items: [{ kind: 'client', id: 'c1', revision: 4 }], undoUntil: '2026-12-21T10:05:00.000Z',
        appliedAt: null, result: null, createdBy: 'u1', createdAt: now,
      }],
    });
    expect([...retentionPendingKeys118(pending)]).toEqual(['client:c1']);
    expect(retentionPendingActions118(pending)).toHaveLength(1);
    expect(retentionPendingKeys118(projection({
      actions: [{ ...pending.actions[0]!, status: 'applied' }],
    })).size).toBe(0);
    expect(retentionSelectionRef118({ kind: 'client', id: 'c1', revision: 4 })).toEqual({ kind: 'client', id: 'c1', revision: 4 });
    expect(retentionSelectionRef118({ kind: 'client', id: 'c1' })).toBeNull();
    expect(retentionSelectionRef118({ kind: 'quote', id: 'q1', revision: 0 })).toBeNull();
  });
});
