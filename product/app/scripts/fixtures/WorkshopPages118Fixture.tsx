import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import type { Mode541 } from '../../../shared/src/domain/shelf117';
import type { WorkshopNotice117 } from '../../src/order/notices117';
import { readRules117, type Rules117Values } from '../../src/order/rules117';
import {
  aparienciaAPrefs117,
  aparienciaDesdePrefs117,
  type Apariencia117,
} from '../../src/order/settings117';
import { PREFERENCES_KEY } from '../../src/platform/preferences-store';
import { Notices117, useNoticesDismissals117 } from '../../src/ui/Notices117.web';
import { Rules117 } from '../../src/ui/Rules117.web';
import { Settings118 } from '../../src/ui/Settings118.web';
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

function seedFromQuery(night: boolean, still: boolean) {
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
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
  } catch {
    // Sin almacenamiento el fixture sigue con los defaults.
  }
}

function pushAction(name: string) {
  const previous = document.body.dataset.actions ?? '';
  document.body.dataset.actions = previous === '' ? name : `${previous},${name}`;
}

export function WorkshopPages118Fixture({ Gate: _Gate }: { Gate: unknown }) {
  void _Gate;
  const params = new URLSearchParams(window.location.search);
  const page = params.get('page') ?? 'settings';
  const night = params.get('night') === '1';
  const still = params.get('still') === '1';
  const admin = params.get('admin') !== '0';
  const readOnly = params.get('readonly') === '1';

  useState(() => {
    seedFromQuery(night, still);
    document.body.dataset.actions = '';
    return true;
  });
  const applied = usePrefs117Effect();

  const [appearance, setAppearance] = useState<Apariencia117>(() =>
    night ? 'Noche' : 'Día',
  );
  const [guestAccess, setGuestAccess] = useState(false);
  const [shelfMode, setShelfMode] = useState<Mode541>('Al entregar');
  const [rulesValues, setRulesValues] = useState<Rules117Values>(() => readRules117({ ...SEED_SETTINGS }, 1));
  const dismissals = useNoticesDismissals117('fixture118', NOTICES);

  useEffect(() => {
    setAppearance(aparienciaDesdePrefs117(applied.prefs.appearance));
  }, [applied.prefs.appearance]);

  if (page === 'rules') {
    return (
      <View style={{ flex: 1 }} testID="fixture-page">
        <Rules117
          valores={rulesValues}
          onSave={(patch, baseRevision, form) => {
            document.body.dataset.rulesSaved = JSON.stringify({ patch, baseRevision, form });
            return { status: 'saved' };
          }}
          onBack={() => pushAction('rules-back')}
          readOnly={readOnly || !admin}
          readOnlyReason="Solo lectura. Necesitas el permiso «Editar catálogo, precios y reglas» para cambiar las reglas y los precios."
          variant118
        />
      </View>
    );
  }

  if (page === 'notices') {
    return (
      <View style={{ flex: 1 }} testID="fixture-page">
        <Notices117
          notices={dismissals.visible}
          hiddenCount={dismissals.hiddenCount}
          lastDismissed={dismissals.lastDismissed}
          onDismiss={dismissals.dismiss}
          onUndo={dismissals.undo}
          onRecover={dismissals.recover}
          onOpen={(notice) => { document.body.dataset.noticeOpened = notice.id; }}
          onAgenda={() => pushAction('notices-agenda')}
          onBack={() => pushAction('notices-back')}
          variant118
        />
      </View>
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
      />
    </View>
  );
}
