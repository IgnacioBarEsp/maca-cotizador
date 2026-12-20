// Cuenta (#416, 5.2; #174, P-21): quién está dentro, entrar, salir o pedir una cuenta, las personas del taller para una
// administradora, lo que otra cuenta dejó aquí y, al final, borrar la cuenta. Lo que falta guardar vive en «Guardado».
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { AccessibilityInfo, findNodeHandle, Linking, Platform, StyleSheet, Text, View, type TextInput } from 'react-native';
import { newPasswordProblem } from '../../../shared/src/domain/password-rule';
import { formatShopDate } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { describeUnsent, summarizeUnsent } from '../shell/accountLink';
import { parkedWords, SWITCH_COPY } from './switchCopy';
import { useSavingSummary } from './useSavingSummary';
import { privacyUrl } from './passwordForm';
import { pendingDeleteLine, pendingLogoutLine } from '../order/accountProfile117';
import { ACCESS_HELP, LOCAL_COPY, limitsLine, rightsLine } from './accountCopy';
import { PEOPLE_COPY } from './PeopleSection';
import { SettingsGroup, SettingsPage } from './SettingsPage';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { Segmented } from './system/Chips';
import { ConfirmSheet } from './system/ConfirmSheet';
import { CredentialField } from './system/CredentialField';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { useToast } from './system/Toast';
import { spacing } from './system/tokens';

function focusOn(control: View | null) {
  if (!control) return;
  control.focus();
  if (Platform.OS !== 'web') {
    const tag = findNodeHandle(control);
    if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
  }
}

const ACCESS_MODES = [{ value: 'entrar', label: 'Iniciar sesión' }, { value: 'crear', label: 'Crear cuenta' }] as const;
type AccessMode = (typeof ACCESS_MODES)[number]['value'];

/** Who asked for the switch decision on this screen: the sign-in form, or the owner of some parked work (#262). */
type DecisionAsker = { kind: 'form' } | { kind: 'parked'; uid: string };

export function DeviceScreen({ api, active = true, backLabel, onBack, notice, onNoticeSeen, onOpenPeople, onOpenPassword, onOpenSaved, initialMode = 'entrar', initialSwitching = false }: {
  api: SessionApi; active?: boolean; backLabel: string; onBack: () => void;
  /** Lo que dejó dicho una pantalla de Cuenta al terminar. */
  notice?: string; onNoticeSeen?: () => void;
  onOpenPeople: () => void; onOpenPassword: () => void; onOpenSaved: () => void;
  /** Entrada directa al mismo flujo de useSession: iniciar sesión, crear cuenta o cambiar de cuenta. */
  initialMode?: AccessMode; initialSwitching?: boolean;
}) {
  const { c, t } = useSystem();
  const saving = useSavingSummary(api);
  const toast = useToast();
  useEffect(() => { if (notice) { toast.show({ text: notice }); onNoticeSeen?.(); } }, [notice]);
  const peopleRow = useRef<View>(null);
  const passwordRow = useRef<View>(null);
  const returnFocus = useRef<RefObject<View | null> | null>(null);
  useEffect(() => {
    const previous = returnFocus.current;
    if (!active || !previous) return;
    const frame = requestAnimationFrame(() => {
      returnFocus.current = null;
      focusOn(previous.current);
    });
    return () => cancelAnimationFrame(frame);
  }, [active]);
  const privacy = privacyUrl();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // P-13: «Volver a la cuenta anterior» opens its password here; its e-mail stays hidden (#262, Codex).
  const [returning, setReturning] = useState(false);
  const [previousEmail, setPreviousEmail] = useState('');
  const [previousPassword, setPreviousPassword] = useState('');
  // P-13: the parked work whose owner is signing in, to send it or to erase it with that account's password.
  const [owner, setOwner] = useState<string | null>(null);
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [confirmParked, setConfirmParked] = useState<string | null>(null);
  // P-21: «Iniciar sesión» or «Crear cuenta» without an account; «Cambiar de cuenta» opens the same sign-in form.
  const [mode, setMode] = useState<AccessMode>(initialMode);
  const [switching, setSwitching] = useState(initialSwitching);
  const [name, setName] = useState('');
  const [repeat, setRepeat] = useState('');
  // NUBE-232B (#232, M1): the rule of a new password shows under its field when she sends, never as fixed help.
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const signUpPassword = useRef<TextInput>(null);
  const signInPassword = useRef<TextInput>(null);
  const [leavingOpen, setLeavingOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const decision = useRef<View>(null);
  // P-40 ronda 2 (Gemini M-2): what waits on a phone without an account, in her words («2 cotizaciones y 1 clienta»).
  const [localWork, setLocalWork] = useState('');
  const localStore = !api.session?.linkedCode ? api.session?.store : undefined;
  useEffect(() => {
    let live = true;
    if (!localStore || api.pending === 0) setLocalWork('');
    else void summarizeUnsent(localStore).then((summary) => { if (live) setLocalWork(describeUnsent(summary)); }).catch(() => undefined);
    return () => { live = false; };
  }, [localStore, api.pending]);
  // P-40: the window belongs to the tap that opened it; a screen opened later starts without it, as a stray decision does.
  const clearLocalPrompt = api.clearLocalPrompt;
  useEffect(() => { clearLocalPrompt(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const linked = api.session?.linkedCode ?? null;
  const author = api.session?.author;
  const account = linked && api.account && api.account.uid === author ? api.account : null;
  const accountPending = typeof api.accountPending === 'number'
    ? api.accountPending
    : api.pending + api.failed.length + api.conflicts.length;
  // #262 (Orquestador): the decision lives in the session, but what finishes it lives here: the e-mail and password of
  // the form, or a parked account's password. A decision this screen did not ask for, because she left «Tu cuenta» and
  // came back, or a sign-in ended after the screen closed, has none of them here, so «Dejar pendiente y entrar» could not
  // work. The screen closes it, as «Usar otra cuenta» does, and shows the form: nothing is erased or linked.
  const [asker, setAsker] = useState<DecisionAsker | null>(null);
  const stray = api.switchPrompt !== null && asker === null;
  const prompt = stray ? null : api.switchPrompt;
  // A phone linked before #262 saved no e-mail for its parked work: its owner types it too (revisión nube 262b, M1).
  const ownerReady = (entry: { needsEmail: boolean }) => ownerPassword !== '' && (!entry.needsEmail || ownerEmail.trim() !== '');
  const askingEntry = asker?.kind === 'parked' ? api.parked.find((entry) => entry.uid === asker.uid) : undefined;
  const keepReady = asker?.kind === 'parked' ? askingEntry !== undefined && ownerReady(askingEntry) : email.trim() !== '' && password !== '';
  // Asked from parked work, the account inside stays the same: there is nothing to go back to and no form to open (m4).
  const fromParked = asker?.kind === 'parked';
  const waiting = prompt ? (fromParked ? SWITCH_COPY.waitingHere(prompt.unsent, prompt.account) : SWITCH_COPY.waiting(prompt.unsent, prompt.account)) : '';
  // When the decision appears the sign-in form folds and the focus moves to the decision (#262, Codex).
  const needsLink = (!linked || api.report?.state === 'needs_password') && !prompt;
  const showSignIn = (needsLink || switching) && !prompt && (linked !== null || mode === 'entrar');
  const showSignUp = !linked && !prompt && mode === 'crear';
  const formAction = showSignIn || showSignUp || Boolean(prompt);
  const signUpReady = name.trim() !== '' && email.trim() !== '' && password !== '' && password === repeat;
  // Orquestador M2 (#292): «Iniciar sesión» and «Crear cuenta» are one task each (rule 1). While a form is open the
  // screen shows only it: no «Este teléfono», no «Personas», no «Borrar mi cuenta», and what it answers sits under its
  // button, so nothing above the switch appears or goes and the title stays where it is.
  const formOpen = showSignIn || showSignUp;
  const [formHeight, setFormHeight] = useState(0);
  useLayoutEffect(() => {
    if (!formOpen) setFormHeight(0);
  }, [formOpen]);
  // The switch question is drawn below with what waits; the same words on top would say it twice.
  const showMessage = api.message !== '' && !(prompt && api.message.startsWith(SWITCH_COPY.heading)) && api.localPrompt === null;
  // Lote 1, punto 5: the error under the form answers the last attempt, so typing again takes it away.
  const clearError = () => { if (showMessage) api.setMessage(''); };
  const previousReady = previousPassword !== '' && (!prompt?.needsEmail || previousEmail.trim() !== '');
  const today = new Date();

  useLayoutEffect(() => {
    if (!stray) return;
    api.clearSwitchPrompt();
    if (api.message.startsWith(SWITCH_COPY.heading)) api.setMessage('');
  }, [stray]);

  useLayoutEffect(() => {
    if (prompt) focusOn(decision.current);
    else setReturning(false);
  }, [prompt]);

  const link = async (keepUnsent = false, discardLocal = false, carryLocal = false) => {
    setAsker({ kind: 'form' });
    api.clearAccountNote();
    const ok = await api.link(email, password, { keepUnsent, discardLocal, carryLocal });
    if (ok) {
      setPassword('');
      setSwitching(false);
    }
  };
  const register = async () => {
    // Checked before anything is sent: 8 or more and not a common one (ASVS 6.2.1, 6.2.4). Only a new password.
    const problem = newPasswordProblem(password);
    setPasswordError(problem);
    if (problem) {
      signUpPassword.current?.focus();
      return;
    }
    const ok = await api.register(name, email, password);
    if (ok) {
      setPassword('');
      setRepeat('');
      // The «Listo…» note stays under the button that sent the request (Orquestador M2); «Iniciar sesión» is one tap.
    }
  };
  const deleteAccount = async () => {
    if (deletePassword === '' || api.busy) return;
    const ok = await api.deleteMyAccount(deletePassword);
    setDeletePassword('');
    if (ok) setDeleting(false);
  };
  const goBack = async () => {
    const ok = await api.returnToPrevious(previousPassword, previousEmail);
    if (ok) {
      setPreviousPassword('');
      setPassword('');
    }
  };
  const enterParked = async (uid: string, keepUnsent = false) => {
    setAsker({ kind: 'parked', uid });
    const ok = await api.signInParked(uid, ownerPassword, { keepUnsent, email: ownerEmail });
    if (ok) {
      setOwnerEmail('');
      setOwnerPassword('');
      setOwner(null);
    }
  };
  const eraseParked = async (uid: string) => {
    const ok = await api.discardParked(uid, ownerPassword, ownerEmail);
    if (ok) {
      setOwnerEmail('');
      setOwnerPassword('');
      setOwner(null);
    }
  };

  const isAdmin = linked && account?.role === 'admin';
  const { loadPeople } = api;
  useEffect(() => { if (isAdmin && active) void loadPeople(); }, [isAdmin, active, loadPeople]);
  const waitingPeople = (api.people ?? []).filter((entry) => entry.status === 'pendiente').length;
  const body = [t.body, { color: c.ink }];
  const meta = [t.meta, { color: c.meta }];
  const closeDelete = () => { setDeleting(false); setDeletePassword(''); };
  const messages = (
    <>
      {showMessage && !deleting ? <Notice tone="terracota" text={api.message} /> : null}
      {api.accountNote !== '' ? <Notice text={api.accountNote} /> : null}
    </>
  );

  return (
    <SettingsPage title="Cuenta" backLabel={backLabel} onBack={onBack}>
      {!formOpen ? messages : null}
      {linked ? (
        <View style={styles.who}>
          <Text style={[t.cardTitle, { color: c.ink }]}>{account?.name ?? 'Tu cuenta'}</Text>
          {account ? <Text style={body}>{rightsLine(account)}</Text> : null}
          {account && limitsLine(account) !== '' ? <Text style={meta}>{limitsLine(account)}</Text> : null}
        </View>
      ) : !prompt ? (
        <Segmented label="¿Ya tienes cuenta?" options={ACCESS_MODES} value={mode} onChange={(next) => { setMode(next); setPasswordError(null); api.setMessage(''); }} />
      ) : null}

      {/* The form keeps the tallest height it has had, so going back to «Iniciar sesión» does not move the title. */}
      {formOpen ? (
        <View style={[styles.form, { minHeight: formHeight }]}
          onLayout={(event) => { const tall = Math.ceil(event.nativeEvent.layout.height); setFormHeight((known) => Math.max(known, tall)); }}>
          {!linked ? <Text style={meta}>{mode === 'crear' ? ACCESS_HELP.crear : ACCESS_HELP.entrar(localWork)}</Text> : null}
          {showSignIn ? (
            <>
              <CredentialField label="Correo de tu cuenta" kind="correo" value={email} onChangeText={(value) => { setEmail(value); clearError(); }} onSubmit={() => signInPassword.current?.focus()} />
              <CredentialField label="Contraseña" kind="contrasena" value={password} inputRef={signInPassword} last onChangeText={(value) => { setPassword(value); clearError(); }}
                onSubmit={() => { if (email.trim() !== '' && password !== '' && !api.busy) void link(); }} />
              <SystemButton label="Entrar con mi cuenta" busy={api.busy} busyLabel="Entrando…" disabled={email.trim() === '' || password === ''} onPress={() => void link()} />
              {messages}
              {switching && !needsLink ? <SystemButton level="terciario" label="Cancelar" disabled={api.busy} onPress={() => { setSwitching(false); setPassword(''); api.setMessage(''); }} /> : null}
            </>
          ) : null}
          {showSignUp ? (
            <>
              <CredentialField label="Tu nombre" kind="nombre" value={name} onChangeText={setName} />
              <CredentialField label="Correo" kind="correo" value={email} onChangeText={(value) => { setEmail(value); clearError(); }} />
              <CredentialField label="Contraseña" kind="contrasena-nueva" value={password} inputRef={signUpPassword} error={passwordError}
                onChangeText={(value) => { setPassword(value); setPasswordError(null); clearError(); }} />
              <CredentialField label="Repite la contraseña" kind="contrasena-nueva" value={repeat} onChangeText={setRepeat} last
                error={repeat !== '' && repeat !== password ? 'No es igual a la contraseña.' : null} onSubmit={() => { if (signUpReady && !api.busy) void register(); }} />
              <SystemButton label="Crear cuenta y pedir acceso" busy={api.busy} busyLabel="Enviando…" disabled={!signUpReady} onPress={() => void register()} />
              {messages}
            </>
          ) : null}
        </View>
      ) : null}

      {/* #262, P-13: another account never erases the previous account's work. The account signing in has not proved it is
          the previous one, so the decision shows only how much waits. */}
      {prompt ? (
        <View style={styles.form}>
          <View ref={decision} style={styles.who} tabIndex={-1} accessible accessibilityRole="header" accessibilityLabel={`${SWITCH_COPY.heading}. ${waiting}`}>
            <Text style={[t.cardTitle, { color: c.ink }]}>{SWITCH_COPY.heading}</Text>
            <Text style={body}>{waiting}</Text>
          </View>
          {fromParked ? (
            <SystemButton level="secundario" label={SWITCH_COPY.stay} disabled={api.busy} onPress={() => { api.clearSwitchPrompt(); api.setMessage(''); }} />
          ) : returning ? (
            <>
              {prompt.needsEmail ? <CredentialField label="Correo de la cuenta anterior" kind="correo" value={previousEmail} onChangeText={setPreviousEmail} /> : null}
              <CredentialField label={SWITCH_COPY.backPassword} kind="contrasena" autoFocus last value={previousPassword} onChangeText={setPreviousPassword}
                onSubmit={() => { if (previousReady && !api.busy) void goBack(); }} />
              <SystemButton label={SWITCH_COPY.backEnter} busy={api.busy} busyLabel="Entrando…" disabled={!previousReady} onPress={() => void goBack()} />
            </>
          ) : (
            <SystemButton level="secundario" label={SWITCH_COPY.back} disabled={api.busy} onPress={() => setReturning(true)} />
          )}
          <View>
            <SystemButton level="secundario" label={SWITCH_COPY.keep} disabled={api.busy || !keepReady}
              onPress={() => void (asker?.kind === 'parked' ? enterParked(asker.uid, true) : link(true))} />
            <Text style={[meta, styles.note]}>{fromParked ? SWITCH_COPY.keepNoteHere : SWITCH_COPY.keepNote}</Text>
          </View>
          {!fromParked ? <SystemButton level="terciario" label={SWITCH_COPY.other} disabled={api.busy} onPress={() => { api.clearSwitchPrompt(); api.setMessage(''); }} /> : null}
        </View>
      ) : null}

      {linked && !formOpen && !prompt ? (
        <View>
          {isAdmin ? <ListRow title={PEOPLE_COPY.heading} meta={waitingPeople > 0 ? PEOPLE_COPY.waiting(waitingPeople) : undefined}
            value={api.people ? String(api.people.filter((entry) => entry.status === 'activa').length) : undefined} disabled={api.busy} controlRef={peopleRow}
            onPress={() => { returnFocus.current = peopleRow; onOpenPeople(); }} /> : null}
          <ListRow title="Guardado" meta={saving.label} onPress={onOpenSaved} />
          <ListRow title="Cambiar contraseña" disabled={api.busy} controlRef={passwordRow} onPress={() => {
            api.setMessage('');
            api.clearAccountNote();
            returnFocus.current = passwordRow;
            onOpenPassword();
          }} />
          <ListRow title="Cambiar de cuenta" chevron={false} disabled={api.busy} onPress={() => { setSwitching(true); setEmail(''); setPassword(''); api.clearAccountNote(); }} />
          <ListRow title="Cerrar sesión" chevron={false} disabled={api.busy} onPress={() => setLeavingOpen(true)} />
        </View>
      ) : null}

      {/* P-13: work of other accounts kept on this phone. Only that account can send it or erase it: both ask for its password. */}
      {api.parked.length > 0 ? (
        <SettingsGroup title={SWITCH_COPY.parkedHeading}>
          {api.parked.map((entry) => {
            // A row with only what a restore took has nothing to send: its words say «verlo» (rerevisión 2 de 262b, m4).
            const words = parkedWords(entry.onlyLost);
            return (
              <View key={entry.uid} style={styles.form}>
                <Text style={body}>{words.line(entry.unsent, entry.account, formatShopDate(entry.parkedAt, today))}</Text>
                {owner === entry.uid ? (
                  <>
                    {entry.needsEmail ? <CredentialField label={SWITCH_COPY.parkedEmail} kind="correo" value={ownerEmail} onChangeText={setOwnerEmail} autoFocus /> : null}
                    <CredentialField label={SWITCH_COPY.parkedPassword} kind="contrasena" value={ownerPassword} onChangeText={setOwnerPassword} autoFocus={!entry.needsEmail} last
                      onSubmit={() => { if (ownerReady(entry) && !api.busy) void enterParked(entry.uid); }} />
                    {/* Lleno solo si no hay otro lleno a la vista (el de entrar, crear cuenta o volver). */}
                    <SystemButton level={formAction ? 'secundario' : 'primario'} label={words.enter} busy={api.busy} busyLabel="Entrando…" disabled={!ownerReady(entry)} onPress={() => void enterParked(entry.uid)} />
                    <SystemButton level="terciario" destructive label={words.erase} disabled={api.busy || !ownerReady(entry)} onPress={() => setConfirmParked(entry.uid)} />
                  </>
                ) : (
                  <SystemButton level="terciario" inline style={styles.textAction} label={SWITCH_COPY.parkedOpen} disabled={api.busy} onPress={() => { setOwner(entry.uid); setOwnerEmail(''); setOwnerPassword(''); }} />
                )}
                <ConfirmSheet open={confirmParked === entry.uid} question={words.eraseQuestion(entry.unsent).split('? ')[0] + '?'} consequence={words.eraseQuestion(entry.unsent).split('? ')[1] ?? ''}
                  confirmLabel={SWITCH_COPY.eraseChoice} onConfirm={() => { setConfirmParked(null); void eraseParked(entry.uid); }} onCancel={() => setConfirmParked(null)} />
              </View>
            );
          })}
        </SettingsGroup>
      ) : null}

      {linked && !prompt && !formOpen ? (
        <View style={styles.apart}>
          <SystemButton level="terciario" destructive inline style={styles.textAction} label="Borrar mi cuenta" disabled={api.busy} onPress={() => { api.setMessage(''); setDeletePassword(''); setDeleting(true); }} />
        </View>
      ) : null}

      {privacy ? (
        <SystemButton level="terciario" inline style={styles.textAction} label="Aviso de privacidad ↗" accessibilityLabel="Aviso de privacidad (se abre en el navegador)"
          onPress={() => { void Linking.openURL(privacy).catch(() => api.setMessage('No pude abrir el aviso de privacidad. Revisa tu internet.')); }} />
      ) : null}

      {/* P-40 (#374): nothing done without an account is erased until she reads what goes and chooses it; the first button
          keeps her work, and erasing is the last one. */}
      <SystemSheet open={api.localPrompt !== null} title="¿Qué hago con lo hecho sin cuenta?" dismissible={!api.busy} onClose={() => { api.setMessage(''); api.clearLocalPrompt(); }}
        footer={<>
          {api.localPrompt?.canCarry ? <SystemButton label={LOCAL_COPY.carry} busy={api.busy} busyLabel="Entrando…" onPress={() => void link(false, false, true)} /> : null}
          <SystemButton level="secundario" label={LOCAL_COPY.stay} disabled={api.busy} onPress={() => { api.setMessage(''); api.clearLocalPrompt(); }} />
          <SystemButton level="terciario" destructive label={LOCAL_COPY.erase} disabled={api.busy} onPress={() => void link(false, true)} />
        </>}>
        {api.localPrompt ? <Text style={body}>{api.localPrompt.canCarry ? LOCAL_COPY.carryLines(api.localPrompt.carried, api.localPrompt.left) : LOCAL_COPY.note(api.localPrompt.unsent)}</Text> : null}
      </SystemSheet>

      <ConfirmSheet open={leavingOpen} question="¿Cerrar sesión?" confirmLabel="Cerrar sesión"
        consequence={pendingLogoutLine(accountPending)}
        onConfirm={() => { setLeavingOpen(false); void api.signOut(); }} onCancel={() => setLeavingOpen(false)} />

      {/* P-21: behind her password, with what goes written above the button. */}
      <SystemSheet open={deleting} title="¿Borrar tu cuenta?" dismissible={!api.busy} onClose={closeDelete}
        footer={<>
          <SystemButton destructive label="Borrar mi cuenta" busy={api.busy} busyLabel="Borrando…" disabled={deletePassword === ''} onPress={() => void deleteAccount()} />
          <SystemButton level="terciario" label="Conservar mi cuenta" disabled={api.busy} onPress={closeDelete} />
        </>}>
        <View style={styles.form}>
          <Text style={body}>Tu correo y contraseña dejan de servir en MACA y este teléfono borra lo tuyo. Lo que guardaste en la cuenta del taller se queda.</Text>
          <Text style={body}>{pendingDeleteLine(accountPending)}</Text>
          <CredentialField label="Tu contraseña" kind="contrasena" value={deletePassword} onChangeText={(value) => { setDeletePassword(value); clearError(); }} editable={!api.busy} last />
          {showMessage ? <Notice tone="terracota" text={api.message} /> : null}
        </View>
      </SystemSheet>
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  textAction: { marginLeft: -spacing.s12 },
  who: { gap: spacing.s4 },
  form: { gap: spacing.s16 },
  note: { paddingTop: spacing.s4 },
  apart: { paddingTop: spacing.s24 },
});
