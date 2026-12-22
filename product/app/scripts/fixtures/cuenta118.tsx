// Fictitious mounted browser fixture for the v1.18 Personas/Cuenta/Entrada/PIN/Ayuda walkthrough (#654, P-134).
// No real accounts, network, private assets or data: everything lives in memory for the browser session.
import { useEffect, useRef, useState } from 'react';
import type { AccountEntry, AccountAction, MyAccount } from '../../../shared/src/domain/accounts';
import { loadPrefs117, savePrefs117, type Prefs117 } from '../../src/ui/prefs117';
import { usePrefs117Effect } from '../../src/ui/usePrefs117Effect';
import { People117 } from '../../src/ui/People117.web';
import { Account117 } from '../../src/ui/Account117.web';
import { Help117, HelpReplay117, type Help117FocusTarget } from '../../src/ui/Help117.web';
import { Entry117, type EntryAttempt, type EntryResult } from '../../src/ui/Entry117';
import { PinForgot117, PinLock117 } from '../../src/ui/PinLock117.web';

type View = 'origen' | 'personas' | 'cuenta' | 'ayuda' | 'entrada' | 'pin';

const PEOPLE: AccountEntry[] = [
  { uid: 'ana', name: 'Ana Ficticia', email: 'ana@ejemplo.test', emailVerified: true, role: 'admin', status: 'activa', permissions: [], requestedAt: null },
  { uid: 'berta', name: 'Berta Ficticia', email: 'berta@ejemplo.test', emailVerified: true, role: 'colaboradora', status: 'activa', permissions: ['pedidos'], requestedAt: null },
  { uid: 'dora', name: 'Dora Ficticia', email: 'dora@ejemplo.test', emailVerified: false, role: 'colaboradora', status: 'pendiente', permissions: [], requestedAt: '2026-12-20T18:00:00Z' },
];

const ENTRY_COPY = {
  connected: true,
  note: '',
  requestIntro: 'Una administradora del taller revisará tu solicitud.',
  emailLabel: 'Correo',
  keyLabel: 'Contraseña',
  repeatLabel: 'Repite la contraseña',
  keyPlaceholder: 'Al menos 8 caracteres',
  minLength: 1,
  createMinLength: 8,
  recoveryLabel: 'Enviar enlace',
  pendingText: 'Cuando te den acceso, inicia sesión.',
  failure: 'No se pudo completar la solicitud. Vuelve a intentarlo.',
};

export function Cuenta118Fixture({ Gate: _Gate }: { Gate: unknown }) {
  void _Gate;
  const params = new URLSearchParams(window.location.search);
  const perfil = params.get('perfil') === 'colaboradora' ? 'colaboradora' : 'admin';
  const allowGuest = params.get('invitada') === '1';
  const offlineProfile = params.get('estado') === 'offline';
  const failPinForgotFirst = params.get('pinForgot') === 'fail';
  const peopleError = params.get('peopleError') ?? '';
  const initial = (params.get('vista') as View | null) ?? 'origen';
  const [view, setView] = useState<View>(['origen', 'personas', 'cuenta', 'ayuda', 'entrada', 'pin'].includes(initial) ? initial : 'origen');
  const [people, setPeople] = useState<AccountEntry[]>(PEOPLE);
  const [account, setAccount] = useState<MyAccount>(perfil === 'colaboradora'
    ? { uid: 'berta', name: 'Berta Ficticia', role: 'colaboradora', permissions: ['pedidos'], bio: 'Florista ficticia del taller.', photo: null }
    : { uid: 'ana', name: 'Ana Ficticia', role: 'admin', permissions: ['catalogo', 'pedidos'], pending: 1, bio: 'Administradora ficticia.', photo: null });
  const [entradaInvitada, setEntradaInvitada] = useState(false);
  const [entryActions, setEntryActions] = useState<string[]>([]);
  const [showForgot, setShowForgot] = useState(false);
  const [lastAction, setLastAction] = useState('');
  const [replay, setReplay] = useState<{ kind: 'tour' | 'price'; step: number } | null>(null);
  const [helpFocus, setHelpFocus] = useState<Help117FocusTarget>('back');
  const originRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const lastView = useRef<View>('origen');
  const pinForgotFailed = useRef(false);
  const conflictHandled = useRef(false);
  const networkFailed = useRef(false);
  const serverPeopleRef = useRef<AccountEntry[]>(PEOPLE);
  // Fuente de verdad del tema: preferencias guardadas + regla del sistema, igual que el shell real.
  const applied = usePrefs117Effect();
  const night = applied.night;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('kit');
    return () => {
      root.classList.remove('kit');
    };
  }, []);

  useEffect(() => {
    (globalThis as typeof globalThis & { cuenta118Fixture?: () => unknown }).cuenta118Fixture = () => ({
      view,
      perfil,
      people,
      account,
      lastAction,
      entradaInvitada,
      entryActions,
      appearance: applied.prefs.appearance,
      night,
      systemDark: window.matchMedia('(prefers-color-scheme: dark)').matches,
    });
  }, [view, perfil, people, account, lastAction, entradaInvitada, entryActions, applied.prefs.appearance, night]);

  const open = (next: View) => {
    if (next === 'ayuda') { setReplay(null); setHelpFocus('back'); }
    lastView.current = next;
    setView(next);
  };
  const back = () => {
    const previous = view;
    lastView.current = previous;
    setView('origen');
    window.requestAnimationFrame(() => originRefs.current[previous]?.focus({ preventScroll: true }));
  };

  const changePerson = async (uid: string, action: AccountAction) => {
    if (peopleError === 'conflict' && !conflictHandled.current) {
      conflictHandled.current = true;
      serverPeopleRef.current = PEOPLE.map((entry) => (
        entry.uid === uid ? { ...entry, status: 'activa' as const, permissions: ['pedidos'] as AccountEntry['permissions'] } : entry
      ));
      throw new Error('Esa solicitud ya no está.');
    }
    if (peopleError === 'network' && !networkFailed.current) {
      networkFailed.current = true;
      throw new Error('Sin conexión. Revisa tu internet y vuelve a intentar.');
    }
    const next = serverPeopleRef.current.flatMap((entry) => {
      if (entry.uid !== uid) return [entry];
      if (action.action === 'rechazar') return [];
      if (action.action === 'quitar') return [{ ...entry, status: 'sin_acceso' as const, permissions: entry.permissions }];
      if (action.action === 'devolver') return [{ ...entry, status: 'activa' as const }];
      return [{ ...entry, status: 'activa' as const, role: action.role, permissions: action.permissions }];
    });
    serverPeopleRef.current = next;
    setPeople(next);
    setLastAction(action.action);
    return true;
  };
  const loadPeople = () => {
    setPeople([...serverPeopleRef.current]);
  };

  if (view === 'personas') {
    return (
      <People117
        admin={perfil === 'admin'}
        account={{ uid: account.uid, name: account.name }}
        people={people}
        back={back}
        onAccount={() => open('cuenta')}
        loadPeople={loadPeople}
        changePerson={changePerson}
      />
    );
  }

  if (view === 'cuenta') {
    return (
      <Account117
        account={allowGuest || offlineProfile ? null : account}
        linked={!allowGuest}
        profileOffline={offlineProfile}
        onRetryProfile={() => undefined}
        pending={perfil === 'colaboradora' ? 2 : 0}
        onSignIn={() => open('entrada')}
        onCreateAccount={() => open('entrada')}
        onSaveProfile={async (profile) => {
          setAccount((current) => ({
            ...current,
            name: profile.name,
            bio: profile.bio,
            photo: profile.photo,
          }));
          setLastAction('profile');
          return true;
        }}
        onChangePassword={async () => {
          setLastAction('password');
          return { ok: true, message: 'Contraseña cambiada.' };
        }}
        onSwitchAccount={() => {
          setLastAction('switch');
          setView('origen');
        }}
        onSignOut={async () => {
          setLastAction('signout');
          return true;
        }}
        onDeleteAccount={async () => {
          setLastAction('delete');
          return true;
        }}
        onBack={back}
        onHelp={() => open('ayuda')}
      />
    );
  }

  if (view === 'ayuda' && replay) {
    return (
      <HelpReplay117
        kind={replay.kind}
        step={replay.step}
        onStep={(step) => setReplay({ ...replay, step })}
        onBack={() => {
          const kind = replay.kind;
          setReplay(null);
          setHelpFocus(kind === 'tour' ? 'tour' : 'price');
          setLastAction(kind + '-back');
        }}
      />
    );
  }

  if (view === 'ayuda') {
    return (
      <Help117
        initialFocus={helpFocus}
        onBack={back}
        onReplayTour={() => { setLastAction('tour'); setReplay({ kind: 'tour', step: 0 }); }}
        onReplayWelcome={() => setLastAction('welcome')}
        onReplayPrice={() => { setLastAction('price'); setReplay({ kind: 'price', step: 0 }); }}
        onStartQuote={() => setLastAction('quote')}
        onPreferences={() => setLastAction('preferences')}
        settings={{ depositPercent: 50, advanceDays: 1, retentionDays: 30 }}
        quote={{ weekDays: 7, seasonDays: 30 }}
        preferences={{ counterFullPayment: true, counterImmediatePickup: true, platformSeparateReceived: false, large: false }}
        guest={allowGuest}
        guestEraseAuthorized={allowGuest}
        onEraseGuestSpace={async () => { setLastAction('erase'); }}
        guestEraseSummary="1 clienta ficticia"
      />
    );
  }

  if (view === 'entrada') {
    const submit = async (attempt: EntryAttempt): Promise<EntryResult> => {
      setEntryActions((current) => [...current, attempt.mode]);
      if (attempt.mode === 'create') return { kind: 'requested' };
      if (attempt.mode === 'forgot') return { kind: 'notice', message: 'Enlace enviado a tu correo.' };
      return { kind: 'error', message: 'Revisa el correo y la contraseña.' };
    };
    return (
      <Entry117
        night={night}
        installed="0.6.3"
        allowGuest={allowGuest}
        textScale={1}
        onGuest={() => { setEntradaInvitada(true); setLastAction('guest'); }}
        onBack={back}
        submit={submit}
        copy={ENTRY_COPY}
      />
    );
  }

  if (view === 'pin') {
    return (
      <>
        <PinLock117
          name={account.name ?? undefined}
          onUnlock={() => { setLastAction('unlocked'); back(); }}
          onForgot={() => setShowForgot(true)}
        />
        {showForgot ? (
          <PinForgot117
            onConfirm={async () => {
              if (failPinForgotFirst && !pinForgotFailed.current) {
                pinForgotFailed.current = true;
                setLastAction('pin-forgot-error');
                return false;
              }
              setShowForgot(false);
              setLastAction('pin-forgot');
              setView('origen');
              return true;
            }}
            onCancel={() => { setShowForgot(false); setLastAction('pin-cancel'); }}
          />
        ) : null}
      </>
    );
  }

  const setAppearance = (appearance: Prefs117['appearance']) => {
    savePrefs117({ ...loadPrefs117(), appearance });
  };

  return (
    <div data-testid="cuenta-origen" style={{ minHeight: '100vh', padding: 20, background: night ? '#16232d' : '#fbf8f1', color: night ? '#f2e6d2' : '#183551', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 400 }}>Origen del taller</h1>
      <p>Cuenta ficticia: {account.name}. {perfil === 'colaboradora' ? '2 cambios pendientes.' : 'Administradora.'}</p>
      <p data-testid="cuenta-origen-theme">Apariencia: {applied.prefs.appearance}{night ? ' · Noche' : ' · Día'}</p>
      <div role="group" aria-label="Apariencia" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {([['day', 'Día'], ['night', 'Noche'], ['device', 'Como mi dispositivo']] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            data-testid={`cuenta-origen-appearance-${value}`}
            aria-pressed={applied.prefs.appearance === value}
            style={{ minHeight: 48, padding: '8px 12px', background: applied.prefs.appearance === value ? (night ? '#f2e6d2' : '#183551') : 'transparent', color: applied.prefs.appearance === value ? (night ? '#16232d' : '#fffef9') : 'inherit', border: '1px solid currentColor', borderRadius: 10 }}
            onClick={() => setAppearance(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gap: 12, maxWidth: 320 }}>
        <button ref={(node) => { originRefs.current.personas = node; }} data-origin="personas" type="button" style={{ minHeight: 48 }} onClick={() => open('personas')}>Abrir Personas del taller</button>
        <button ref={(node) => { originRefs.current.cuenta = node; }} data-origin="cuenta" type="button" style={{ minHeight: 48 }} onClick={() => open('cuenta')}>Abrir Mi cuenta</button>
        <button ref={(node) => { originRefs.current.ayuda = node; }} data-origin="ayuda" type="button" style={{ minHeight: 48 }} onClick={() => open('ayuda')}>Abrir Ayuda y recorrido</button>
        <button ref={(node) => { originRefs.current.entrada = node; }} data-origin="entrada" type="button" style={{ minHeight: 48 }} onClick={() => open('entrada')}>Abrir entrada</button>
        <button ref={(node) => { originRefs.current.pin = node; }} data-origin="pin" type="button" style={{ minHeight: 48 }} onClick={() => open('pin')}>Abrir PIN</button>
      </div>
      {lastAction ? <p role="status" data-testid="cuenta-origen-action">Última acción: {lastAction}</p> : null}
    </div>
  );
}
