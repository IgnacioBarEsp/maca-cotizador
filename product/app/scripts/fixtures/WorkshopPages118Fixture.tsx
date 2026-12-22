import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import type { Mode541 } from '../../../shared/src/domain/shelf117';
import type { WorkshopNotice117 } from '../../src/order/notices117';
import { readRules117, type Rules117Values } from '../../src/order/rules117';
import { agendaStyle117 } from '../../src/ui/agendaStyle117';
import {
  aparienciaAPrefs117,
  aparienciaDesdePrefs117,
  type Apariencia117,
} from '../../src/order/settings117';
import { PREFERENCES_KEY } from '../../src/platform/preferences-store';
import { Notices117, useNoticesDismissals117 } from '../../src/ui/Notices117.web';
import { Rules117 } from '../../src/ui/Rules117.web';
import { Settings118 } from '../../src/ui/Settings118.web';
import { Bin555 } from '../../src/ui/Bin555.web';
import type { RetentionProjectionResponse118, RetentionActionView118 } from '../../../shared/src/domain/retention-api118';
import type { RetentionUiPort118 } from '../../src/ui/retentionUi118';
import type { BinEntry555 } from '../../src/catalog/bin555';
import { loadPrefs117, savePrefs117 } from '../../src/ui/prefs117';
import { usePrefs117Effect } from '../../src/ui/usePrefs117Effect';
import { saveWorkshopStyle118 } from '../../src/ui/workshopStyle118';

const NOTICES: readonly WorkshopNotice117[] = [
  { id: 'o1', version: 'v1', group: 'pedidos', kind: 'hoy', title: 'Rosa Medina', detail: 'Hoy · 10:00 · Resta $120.00', target: { kind: 'order', orderId: 'o1' }, late: false },
  { id: 'o2', version: 'v2', group: 'pedidos', kind: 'vencido', title: 'Ramo Luna', detail: 'Ya pasó · 20 dic', target: { kind: 'order', orderId: 'o2' }, late: true },
  { id: 'c1', version: 'v1', group: 'cobros', kind: 'pago-por-revisar', title: 'Pago de Sol', detail: 'Revisar movimiento', target: { kind: 'review', orderId: 'o3' }, late: false },
  { id: 'q1', version: 'v1', group: 'cotizaciones', kind: 'borrador-con-cambio', title: 'Borrador', detail: 'Cambió la receta', target: { kind: 'quotes', quoteId: 'q1' }, late: false },
  { id: 'f1', version: 'v1', group: 'fechas', kind: 'fecha', title: 'Día de las Madres', detail: 'Falta una semana', target: { kind: 'dates' }, late: false },
  { id: 'p1', version: 'v1', group: 'personas', kind: 'solicitud', title: 'Ana', detail: 'Pide acceso', target: { kind: 'people', uid: 'u1' }, late: false },
];

function seedFromQuery(night: boolean, still: boolean, style?: string | null) {
  try {
    const previous = localStorage.getItem(PREFERENCES_KEY);
    const raw = previous ? JSON.parse(previous) as Record<string, unknown> : {};
    const next: Record<string, unknown> = {
      ...raw,
      appearance: night ? 'night' : 'day',
      audio: false,
      vibration: false,
      reduceMotion: still,
      large: false,
      pin: false,
      presentationView: 'grouped',
    };
    delete next.agendaStyle;
    delete next.agendaPhoneStyle;
    delete next.tarjeta;
    delete next.agtel;
    delete next.postItChange;
    delete next.cambio;
    if (style) next.agendaStyle = style;
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
  } catch {
    // Sin almacenamiento el fixture sigue con los defaults.
  }
}

function pushAction(name: string) {
  const previous = document.body.dataset.actions ?? '';
  document.body.dataset.actions = previous === '' ? name : `${previous},${name}`;
}

const SYNTHETIC_BIN_ENTRIES: BinEntry555[] = [
  {
    kind: 'client', id: 'cli-ficticia', name: 'Clienta Ficticia', folio: null, recipient: null,
    since: '2026-11-01T10:00:00.000Z', retired: false, outcome: null, returnsTo: null,
    advanceAgain: false, refundCents: 0, refundReceipts: [], revision: 3, state: null, deliveryDate: null,
  },
  {
    kind: 'order', id: 'ord-ficticio', name: 'Ramo Ficticio', folio: 'D3-0651', recipient: 'Destinataria Ficticia',
    since: '2026-11-02T10:00:00.000Z', retired: false, outcome: null, returnsTo: null,
    advanceAgain: false, refundCents: 0, refundReceipts: [], revision: 2, state: 'entregado',
    deliveryDate: '2026-11-02', binnedByMark: true,
  },
];

type FixtureRetentionState = 'off' | 'active' | 'requires_confirmation' | 'invalid';

function cleanupStateFromParam(value: string | null): FixtureRetentionState {
  return value === 'active' || value === 'requires_confirmation' || value === 'invalid' ? value : 'off';
}

function retentionFixtureProjection(
  state: FixtureRetentionState,
  actions: RetentionActionView118[],
  admin: boolean,
  paused = false,
  workshopId = 'taller-ficticio',
): RetentionProjectionResponse118 {
  const epoch = 'epoch-ficticia-118';
  return {
    workshopId, epoch, admin, paused,
    policy: {
      state,
      purgeEnabled: state === 'active',
      purgeEligibleFrom: state === 'active' ? '2026-12-21T10:00:00.000Z' : null,
      purgeAfterDays: 30,
      autoArchiveDeliveredDays: 7,
      policyEpoch: state === 'active' ? 'politica-ficticia-118' : '',
      confirmedBy: state === 'active' ? 'u-ficticia' : null,
      confirmedAt: state === 'active' ? '2026-12-21T10:00:00.000Z' : null,
      dataEpoch: epoch,
      revision: state === 'off' ? 0 : 1,
      lastRunAt: state === 'off' ? null : '2026-12-21T10:00:00.000Z',
      lastRunResult: state === 'off' ? null : 'ok',
      lastRunSummary: state === 'off' ? null : 'archivados: 1; purgados: 0',
    },
    actions,
    audit: [],
  };
}

export function WorkshopPages118Fixture({ Gate: _Gate }: { Gate: unknown }) {
  void _Gate;
  const params = new URLSearchParams(window.location.search);
  const page = params.get('page') ?? 'settings';
  const night = params.get('night') === '1';
  const still = params.get('still') === '1';
  const admin = params.get('admin') !== '0';
  const readOnly = params.get('readonly') === '1';
  const initialScope = params.get('scope') ?? 'taller-ficticio:sesion-a';
  const cleanupParam = params.get('cleanup') ?? 'off';
  const scopeBCleanup = params.get('scopeB') ?? cleanupParam;
  const rulesScenario = params.get('rules') ?? 'normal';
  const noticesScenario = params.get('notices') ?? 'normal';
  const styleParam = params.get('style');

  useState(() => {
    seedFromQuery(night, still, styleParam);
    document.body.dataset.actions = '';
    return true;
  });
  const applied = usePrefs117Effect();

  const [appearance, setAppearance] = useState<Apariencia117>(() =>
    night ? 'Noche' : 'Día',
  );
  const [guestAccess, setGuestAccess] = useState(false);
  const [shelfMode, setShelfMode] = useState<Mode541>('Al entregar');
  const [scope, setScope] = useState(initialScope);
  const [rulesValues, setRulesValues] = useState<Rules117Values>(() => readRules117({ ...SEED_SETTINGS }, 1));
  const [retentionStates, setRetentionStates] = useState<Record<string, FixtureRetentionState>>(() => ({
    [initialScope]: cleanupStateFromParam(cleanupParam),
    'taller-b:sesion-b': cleanupStateFromParam(scopeBCleanup),
  }));
  const [retentionActions, setRetentionActions] = useState<RetentionActionView118[]>([]);
  const dismissals = useNoticesDismissals117(`fixture118:${scope}`, NOTICES);
  const cleanupLoads = useRef(0);
  const resolveCleanupRef = useRef<(() => void) | null>(null);
  const workshopFor = (key: string) => key.split(':')[0] || 'taller-ficticio';
  const pausedFor = (key: string) => (key === initialScope ? cleanupParam === 'paused' : scopeBCleanup === 'paused');
  const retentionPort = useMemo<RetentionUiPort118>(() => {
    const workshopId = workshopFor(scope);
    const paused = pausedFor(scope);
    const state = retentionStates[scope] ?? 'off';
    const project = (nextState = state, nextActions = retentionActions) =>
      retentionFixtureProjection(nextState, nextActions, admin, paused, workshopId);
    return {
      load: async () => {
        if (scope === initialScope && cleanupParam === 'loading' && cleanupLoads.current === 0) {
          cleanupLoads.current += 1;
          await new Promise<void>((resolve) => { resolveCleanupRef.current = resolve; });
        } else if (scope === initialScope && cleanupParam === 'error' && cleanupLoads.current === 0) {
          cleanupLoads.current += 1;
          throw new Error('Sin conexión. Revisa tu internet y vuelve a intentar.');
        }
        return project();
      },
      setPolicy: async (action) => {
        const next = action === 'enable' ? 'active' as const : 'off' as const;
        setRetentionStates((previous) => ({ ...previous, [scope]: next }));
        return { ...project(next), status: 'applied' as const };
      },
      act: async (input) => {
        const items = input.actionKind === 'delete'
          ? (input.items ?? [])
          : SYNTHETIC_BIN_ENTRIES.flatMap((entry) => (
            typeof entry.revision === 'number' && entry.kind !== undefined
              ? [{ kind: entry.kind, id: entry.id, revision: entry.revision }]
              : []
          ));
        const action: RetentionActionView118 = {
          actionId: input.opId,
          actionKind: input.actionKind,
          status: 'pending',
          items,
          undoUntil: new Date(Date.now() + 5 * 60_000).toISOString(),
          appliedAt: null,
          result: null,
          createdBy: 'u-ficticia',
          createdAt: new Date().toISOString(),
          revision: 1,
        };
        const nextActions = [...retentionActions, action];
        setRetentionActions(nextActions);
        return { ...project(state, nextActions), status: 'applied' as const, action };
      },
      undo: async (actionId) => {
        const nextActions = retentionActions.map((action) => (
          action.actionId === actionId ? { ...action, status: 'undone' as const, revision: action.revision + 1 } : action
        ));
        setRetentionActions(nextActions);
        return { ...project(state, nextActions), status: 'applied' as const };
      },
    };
  }, [admin, cleanupParam, initialScope, retentionActions, retentionStates, scope, scopeBCleanup]);

  useEffect(() => {
    const target = window as unknown as {
      __macaFixture118?: {
        switchScope: (next: string) => void;
        externalRules: (patch: Record<string, unknown>, revision?: number) => void;
        resolveCleanup: () => void;
      };
    };
    target.__macaFixture118 = {
      switchScope: (next) => setScope(next),
      externalRules: (patch, revision) => setRulesValues((previous) =>
        readRules117({ ...previous.base.fields, ...patch }, revision ?? previous.baseRevision + 1),
      ),
      resolveCleanup: () => {
        const resolve = resolveCleanupRef.current;
        resolveCleanupRef.current = null;
        resolve?.();
      },
    };
    return () => { delete target.__macaFixture118; };
  }, []);

  useEffect(() => {
    setAppearance(aparienciaDesdePrefs117(applied.prefs.appearance));
  }, [applied.prefs.appearance]);

  if (page === 'bin') {
    return (
      <View style={{ flex: 1 }} testID="fixture-page">
        <Bin555
          port={{
            load: async () => SYNTHETIC_BIN_ENTRIES,
            admin,
            restore: async () => ({ status: 'restored' }),
            reactivate: async () => ({ status: 'reactivated', returnsTo: 'confirmado' }),
          }}
          snapshot="fixture-118"
          back={() => pushAction('bin-back')}
          manual={admin ? retentionPort : null}
        />
      </View>
    );
  }

  if (page === 'rules') {
    return (
      <View style={{ flex: 1 }} testID="fixture-page">
        <Rules117
          key={`rules-${scope}`}
          valores={rulesValues}
          onSave={async (patch, baseRevision, form) => {
            if (rulesScenario === 'error') throw new Error('No se pudieron guardar las reglas. Revisa tu conexión.');
            if (rulesScenario === 'conflict') return { status: 'conflict' };
            document.body.dataset.rulesSaved = JSON.stringify({ patch, baseRevision, form });
            setRulesValues((previous) => readRules117({ ...previous.base.fields, ...patch }, baseRevision + 1));
            return { status: 'saved' };
          }}
          onBack={() => pushAction('rules-back')}
          readOnly={readOnly || !admin}
          readOnlyReason="Solo lectura. Necesitas el permiso «Editar catálogo, precios y reglas» para cambiar las reglas y los precios."
          saving={rulesScenario === 'saving'}
          variant118
        />
      </View>
    );
  }

  if (page === 'notices') {
    return (
      <View style={{ flex: 1 }} testID="fixture-page">
        <Notices117
          key={`notices-${scope}`}
          notices={noticesScenario === 'empty' ? [] : noticesScenario === 'errors' ? NOTICES : dismissals.visible}
          hiddenCount={noticesScenario === 'errors' ? 1 : noticesScenario === 'empty' ? 0 : dismissals.hiddenCount}
          lastDismissed={noticesScenario === 'errors' ? NOTICES[0] : noticesScenario === 'empty' ? null : dismissals.lastDismissed}
          onDismiss={noticesScenario === 'errors' ? () => false : dismissals.dismiss}
          onUndo={noticesScenario === 'errors' ? () => null : dismissals.undo}
          onRecover={noticesScenario === 'errors' ? () => null : dismissals.recover}
          onOpen={(notice) => { document.body.dataset.noticeOpened = notice.id; }}
          onAgenda={() => pushAction('notices-agenda')}
          onBack={() => pushAction('notices-back')}
          variant118
        />
      </View>
    );
  }

  if (page === 'styles') {
    return (
      <div className="answer117 book117 orders117" data-testid="style-probe">
        <style>{agendaStyle117}</style>
        <div className="wrap">
          <div className="agBoard">
            <div className="agByDate">
              <button type="button" className="agDate" data-testid="style-date">Hoy</button>
            </div>
            <div className="agContent">
              <div className="agOrder" data-testid="style-order">
                <div className="agWho"><strong>Rosa Ficticia</strong></div>
                <div className="agWhen">10:00</div>
                <div className="agAddr">Recoge en tienda</div>
                <div className="agFolio">D1-0001</div>
                <div className="agPay">Resta <b>$120.00</b></div>
                <div className="agState">Apartado</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <View style={{ flex: 1 }} testID="fixture-page">
      <Settings118
        admin={admin}
        canCatalog={admin}
        back={() => pushAction('settings-back')}
        appearance={appearance}
        onAppearance={(value) => {
          setAppearance(value);
          savePrefs117({ ...loadPrefs117(), appearance: aparienciaAPrefs117(value) });
        }}
        allowGuest
        guestAccess={guestAccess}
        onGuestAccess={setGuestAccess}
        shelfMode={shelfMode}
        onShelfMode={async (mode) => { setShelfMode(mode); await new Promise((resolve) => setTimeout(resolve, 60)); return { ok: true }; }}
        onStock={() => pushAction('settings-stock')}
        onRules={() => pushAction('settings-rules')}
        onLockNow={() => pushAction('settings-lock')}
        prefs118={applied.prefs}
        onPrefs118={(patch) => savePrefs117({ ...loadPrefs117(), ...patch })}
        stylePrefs118={applied.style}
        onStylePrefs118={(patch) => { saveWorkshopStyle118(patch); }}
        retention={admin && !readOnly ? retentionPort : null}
      />
    </View>
  );
}
