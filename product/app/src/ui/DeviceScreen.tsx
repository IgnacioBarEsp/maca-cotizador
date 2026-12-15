// «Cuenta» and «Guardado y avisos» (#174, B-R2, P-25). One component draws both views so the decision of an account
// switch, the parked work and the notices keep one state; each view shows only its own part.
// · «Cuenta» (P-21): who is inside, signing in, out or up, «Cambiar contraseña», the people of the shop for an
//   administrator, work of other accounts kept here, «Borrar mi cuenta…» apart, and the privacy notice at the end.
// · «Guardado y avisos»: how saving goes on this phone, «Guardar todo ahora» and the changes that need review.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Linking, Platform, StyleSheet, Text, View, type TextInput } from 'react-native';
import { newPasswordProblem } from '../../../shared/src/domain/password-rule';
import { changesPricing } from '../../../shared/src/protocol/types';
import { formatShopDate } from '../catalog/format';
import { paymentReviews } from '../order/payments';
import { rejectedOrderCapture } from '../order/repository';
import { recoveredSection } from '../sync/recovered';
import type { SessionApi } from '../shell/useSession';
import { describeUnsent, summarizeUnsent } from '../shell/accountLink';
import type { QuoteRecord } from '../quote/repository';
import { conflictNotice, conflictNoticeAction, failedGroupNotice, failedGroups, failedNoticeAction } from './deviceNotices';
import { parkedWords, SWITCH_COPY } from './switchCopy';
import { ActionRow, ActionRows, BackBar, Body, Button, ConfirmWindow, Field, Heading, Notice, Screen, Segmented, Tap, Title, useBack, styles as kit } from './kit';
import { ChangePasswordScreen } from './ChangePasswordScreen';
import { useSavingSummary } from './useSavingSummary';
import { privacyUrl } from './passwordForm';
import { ACCESS_HELP, LOCAL_COPY, limitsLine, rightsLine, signUpCause } from './accountCopy';
import { PEOPLE_COPY, PeopleScreen } from './PeopleSection';
import { color, space, type } from './theme';
import { UndoLine, useControlFocus } from './UndoLine';
import { useDeferredNotices } from './useDeferredNotices';



function focusOn(control: View | null) {
  if (!control) return;
  control.focus();
  if (Platform.OS !== 'web') {
    const tag = findNodeHandle(control);
    if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
  }
}

/** Who asked for the switch decision on this screen: the sign-in form, or the owner of some parked work (#262). */
const ACCESS_MODES = ['entrar', 'crear'] as const;
type AccessMode = (typeof ACCESS_MODES)[number];
const ACCESS_NAMES: Record<AccessMode, string> = { entrar: 'Iniciar sesión', crear: 'Crear cuenta' };

type DecisionAsker = { kind: 'form' } | { kind: 'parked'; uid: string };

/** #288 (P-10): a folio such as «D1-0007» never splits at its hyphen at 200 %; the word joiner is invisible and silent. */
const unbrokenFolio = (text: string): string => text.replace(/([A-Z]\d+)-(\d{4})/g, '$1-\u2060$2');

export function DeviceScreen({ api, view = 'cuenta', active = true, onDone, onOpenQuote, onOpenPrices, onOpenAccount }: {
  api: SessionApi; view?: 'cuenta' | 'guardado'; active?: boolean; onDone: () => void; onOpenQuote: (quote: QuoteRecord) => void;
  onOpenPrices: () => void; onOpenAccount?: () => void;
}) {
  const accountView = view === 'cuenta';
  const savingView = view === 'guardado';
  const saving = useSavingSummary(api);
  const privacy = privacyUrl();
  // #174: «Cambiar contraseña» opens in full over «Cuenta»; Back closes it first.
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const peopleRow = useRef<View | null>(null);
  const passwordRow = useRef<View>(null);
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
  const [mode, setMode] = useState<AccessMode>('entrar');
  const [switching, setSwitching] = useState(false);
  const [name, setName] = useState('');
  const [repeat, setRepeat] = useState('');
  // NUBE-232B (#232, M1): the rule of a new password shows under its field when she sends, never as fixed help.
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const signUpPassword = useRef<TextInput>(null);
  const [confirmLeave, setConfirmLeave] = useState<'salir' | 'borrar' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const signOutRow = useRef<View>(null);
  const deleteRow = useRef<View>(null);
  const parkedRows = useRef(new Map<string, View>()).current;
  const decision = useRef<View>(null);
  const enterButton = useRef<View>(null);
  const signUpButton = useRef<View>(null);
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
  useBack(onDone, api.phase === 'lista' && !passwordOpen && !peopleOpen);
  const linked = api.session?.linkedCode ?? null;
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
  const lost = recoveredSection(api.recovered, { signIn: needsLink, deciding: prompt !== null });
  // The switch question is drawn below with what waits; the same words on top would say it twice.
  const showMessage = api.message !== '' && !(prompt && api.message.startsWith(SWITCH_COPY.heading)) && api.localPrompt === null;
  // Lote 1, punto 5: the error under the form answers the last attempt, so typing again takes it away.
  const clearError = () => { if (showMessage) api.setMessage(''); };
  const quoteFor = (id: string) => api.quoteData?.quotes.find((item) => item.id === id);
  const paymentsToReview = new Set(paymentReviews(api.failed, api.conflicts).map(({ opId }) => opId));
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

  const dataScope = api.session?.dataScope;
  const inOrders = (entry: (typeof api.failed)[number]) => !!rejectedOrderCapture(entry) || paymentsToReview.has(entry.op.opId);
  const failed = failedGroups(api.failed).map(({ key, entries }) => {
    // It deletes the record only when it answers every notice of it.
    const { entity, entityId, opId } = entries[0]!.op;
    const whole = api.failed.filter(({ op }) => op.entity === entity && op.entityId === entityId).length === entries.length;
    const erased = whole ? api.erasingFailed.get(opId) : undefined;
    const opIds = entries.map(({ op }) => op.opId);
    return { key, entries, erased, opIds, about: [erased ? 'borra' : 'quita', ...opIds].join() };
  });
  // #262 (M3): its rows go away like any other notice here, with «Deshacer» until she leaves the screen (P-07).
  const shown = new Map([...failed.map(({ key, about }): [string, string] => [key, about]), ...(lost?.rows ?? []).map(({ key }): [string, string] => [key, key])]);
  const { notices, take, undo } = useDeferredNotices({ active, locked: api.phase !== 'lista', shown });
  const { control, focus } = useControlFocus();
  const takeAway = (key: string, notice: NonNullable<Parameters<typeof take>[1]>) => { take(key, notice); focus(key); };
  const undoLine = (key: string) => {
    const notice = notices.get(key);
    return notice && <UndoLine key={key} text={notice.text} spoken={notice.spoken} controlRef={control(key)} onUndo={() => { undo(key); focus(key); }} />;
  };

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

  const isAdmin = accountView && linked && api.account?.role === 'admin';
  const { loadPeople } = api;
  useEffect(() => { if (isAdmin && active) void loadPeople(); }, [isAdmin, active, loadPeople]);
  if (isAdmin && peopleOpen) {
    return <PeopleScreen api={api} active={active} onDone={() => { setPeopleOpen(false); requestAnimationFrame(() => focusOn(peopleRow.current)); }} />;
  }

  if (accountView && passwordOpen && linked) {
    return <ChangePasswordScreen onChange={api.changeMyPassword} onDone={() => { setPasswordOpen(false); requestAnimationFrame(() => focusOn(passwordRow.current)); }} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      {/* Orquestador m3 (#292): the way back has the screen's own cream under it, so nothing shows through at 200 %. */}
      <View style={styles.header}>
        <BackBar label="Ajustes" onPress={onDone} />
      </View>
      {/* Ronda 3: the scrolling part is clipped under the opaque header, so no text can show over «‹ Ajustes». */}
      <View style={styles.body}>
      <Screen>
        <Title>{accountView ? 'Cuenta' : 'Guardado y avisos'}</Title>
        {!(accountView && formOpen) && showMessage && <Notice tone="error">{api.message}</Notice>}
        {accountView && !formOpen && api.accountNote !== '' && <Notice>{api.accountNote}</Notice>}
        {accountView && (
        <View style={styles.account}>
          {linked ? (
            <>
              <Heading>{api.account?.name ?? 'Tu cuenta'}</Heading>
              {api.account && <Body>{rightsLine(api.account)}</Body>}
              {api.account && limitsLine(api.account) !== '' && <Body>{limitsLine(api.account)}</Body>}
              <Body muted>Lo que guardes aquí también lo ve el resto del equipo.</Body>
            </>
          ) : (
            // Orquestador ronda 3 (#292): no «Sin cuenta» heading; the switch already says it, and at 360 × 800 its
            // height kept «Crear cuenta y pedir acceso» under the bottom bar.
            <>
              {!prompt && <Segmented options={ACCESS_MODES} names={ACCESS_NAMES} value={mode} onChange={(next) => { setMode(next); setPasswordError(null); api.setMessage(''); }} />}
            </>
          )}
          {/* Orquestador ronda 3: the form keeps the tallest height it has had, so going from «Crear cuenta» back to
              «Iniciar sesión» does not shorten the page under a scrolled screen and the title does not jump. */}
          {formOpen && (
          <View style={[styles.account, { minHeight: formHeight }]}
            onLayout={(event) => { const tall = Math.ceil(event.nativeEvent.layout.height); setFormHeight((known) => Math.max(known, tall)); }}>
          {/* Rule 8: one help line, the one for the open task. */}
          {!linked && !prompt && <Body muted>{mode === 'crear' ? ACCESS_HELP.crear : ACCESS_HELP.entrar(localWork)}</Body>}
          {showSignIn && (
            <>
              <Field label="Correo de tu cuenta" value={email} onChangeText={(value) => { setEmail(value); clearError(); }} autoCapitalize="none" keyboardType="email-address" />
              <Field label="Contraseña" value={password} onChangeText={(value) => { setPassword(value); clearError(); }} secureTextEntry onSubmitEditing={() => void link()} />
              <View ref={enterButton} collapsable={false}>
              <Button variant="filled" label={api.busy ? 'Entrando…' : 'Entrar con mi cuenta'} onPress={() => void link()} disabled={api.busy || email.trim() === '' || password === ''}
                reason={!api.busy && (email.trim() === '' || password === '') ? 'Escribe tu correo y tu contraseña.' : undefined} />
              </View>
              {showMessage && <Notice tone="error">{api.message}</Notice>}
              {api.accountNote !== '' && <Notice>{api.accountNote}</Notice>}
              {switching && !needsLink && (
                <ActionRows>
                  <ActionRow label="Cancelar" disabled={api.busy} onPress={() => { setSwitching(false); setPassword(''); api.setMessage(''); }} />
                </ActionRows>
              )}
            </>
          )}
          {showSignUp && (
            <>
              <Field label="Tu nombre" value={name} onChangeText={setName} autoCapitalize="words" />
              <Field label="Correo" value={email} onChangeText={(value) => { setEmail(value); clearError(); }} autoCapitalize="none" keyboardType="email-address" />
              <Field label="Contraseña" value={password} onChangeText={(value) => { setPassword(value); setPasswordError(null); clearError(); }} secureTextEntry
                autoComplete="new-password" error={passwordError ?? undefined} inputRef={signUpPassword} />
              <Field label="Repite la contraseña" value={repeat} onChangeText={setRepeat} secureTextEntry
                error={repeat !== '' && repeat !== password ? 'No es igual a la contraseña.' : undefined} onSubmitEditing={() => { if (signUpReady) void register(); }} />
              <View ref={signUpButton} collapsable={false}>
              <Button variant="filled" wrapLabel label={api.busy ? 'Enviando…' : 'Crear cuenta y pedir acceso'} onPress={() => void register()} disabled={api.busy || !signUpReady}
                reason={api.busy || signUpReady ? undefined : signUpCause(name, email, password, repeat)} />
              </View>
              {showMessage && <Notice tone="error">{api.message}</Notice>}
              {api.accountNote !== '' && <Notice>{api.accountNote}</Notice>}
            </>
          )}
          </View>
          )}
          {/* P-40 (#374, ronda 2): nothing done without an account is erased until she reads what goes and chooses it. It
              opens below the button that asked, so the choice nearest the thumb keeps her work (Gemini M-3), from «Entrar»
              or from «Crear cuenta» when the account is already active (revisión de código). */}
          {api.localPrompt !== null && (
            <ConfirmWindow open anchor={() => enterButton.current ?? signUpButton.current} side="below" nearFirst disabled={api.busy}
              label={api.localPrompt.canCarry ? LOCAL_COPY.carryLabel(api.localPrompt.unsent) : LOCAL_COPY.label(api.localPrompt.unsent)}
              note={api.localPrompt.canCarry ? LOCAL_COPY.carryNote(api.localPrompt.carried, api.localPrompt.left) : LOCAL_COPY.note(api.localPrompt.unsent)}
              raised={<Button variant="filled" label={mode === 'crear' ? 'Crear cuenta y pedir acceso' : 'Entrar con mi cuenta'} onPress={() => undefined} disabled />}
              choices={[
                // P-43 ronda 2 (Gemini M-3, P-40 M-3): the choice nearest the thumb changes nothing; the two that cannot be
                // undone come after it, taking it first and erasing last.
                { label: LOCAL_COPY.stay, onPress: () => { api.setMessage(''); } },
                ...(api.localPrompt.canCarry ? [{ label: LOCAL_COPY.carry, onPress: () => void link(false, false, true) }] : []),
                { label: LOCAL_COPY.erase, danger: true, onPress: () => void link(false, true) },
              ]}
              onClose={() => api.clearLocalPrompt()} />
          )}
          {linked && !needsLink && !switching && !prompt && (
            // B-R2: «Cambiar contraseña» leads to its own view; the session actions sit apart from it (risky actions apart).
            <View style={styles.session}>
              <ActionRows>
                <ActionRow ref={passwordRow} go label="Cambiar contraseña" disabled={api.busy} onPress={() => { api.setMessage(''); api.clearAccountNote(); setPasswordOpen(true); }} />
              </ActionRows>
              <ActionRows>
                <ActionRow tone="blue" label="Cambiar de cuenta" disabled={api.busy} onPress={() => { setSwitching(true); setEmail(''); setPassword(''); api.clearAccountNote(); }} />
                <ActionRow ref={signOutRow} label="Cerrar sesión" disabled={api.busy} onPress={() => setConfirmLeave('salir')} />
              </ActionRows>
            </View>
          )}
          <ConfirmWindow open={confirmLeave === 'salir'} anchor={() => signOutRow.current} side="above" disabled={api.busy}
            label={api.pending > 0
              ? `¿Cerrar sesión? ${api.pending === 1 ? 'Un cambio sin enviar queda' : `${api.pending} cambios sin enviar quedan`} apartados en este teléfono hasta que vuelvas a entrar.`
              : '¿Cerrar sesión en este teléfono? Lo de la cuenta sigue guardado.'}
            raised={<View style={kit.actionRow}><Text style={kit.actionRowText}>Cerrar sesión</Text></View>}
            choices={[
              { label: 'Seguir dentro', onPress: () => undefined },
              { label: 'Cerrar sesión', onPress: () => void api.signOut() },
            ]}
            onClose={() => setConfirmLeave(null)} />
          {/* #262, P-13 (alternative C with Codex's changes): another account never erases the previous account's work. The
              account signing in has not proved it is the previous one, so the decision shows only how much waits. */}
          {prompt && (
            <View style={styles.decision}>
              {/* The focus lands on the question and what waits; the rows below stay reachable one by one. */}
              <View ref={decision} style={styles.decision} tabIndex={-1} accessible accessibilityRole="header"
                accessibilityLabel={`${SWITCH_COPY.heading}. ${waiting}`}>
                <Heading>{SWITCH_COPY.heading}</Heading>
                <Body>{waiting}</Body>
              </View>
              <ActionRows>
                {/* No chevron: these rows open their field here, they do not lead to another screen (rule 6, m5). */}
                {fromParked ? (
                  <ActionRow tone="blue" label={SWITCH_COPY.stay} disabled={api.busy} onPress={() => { api.clearSwitchPrompt(); api.setMessage(''); }} />
                ) : (
                  <ActionRow tone="blue" label={SWITCH_COPY.back} disabled={api.busy} onPress={() => setReturning(true)} />
                )}
                <ActionRow tone="blue" label={SWITCH_COPY.keep} disabled={api.busy || !keepReady}
                  onPress={() => void (asker?.kind === 'parked' ? enterParked(asker.uid, true) : link(true))} />
              </ActionRows>
              <Body muted>{fromParked ? SWITCH_COPY.keepNoteHere : SWITCH_COPY.keepNote}</Body>
              {returning && (
                <>
                  {prompt.needsEmail && <Field label="Correo de la cuenta anterior" value={previousEmail} onChangeText={setPreviousEmail} autoCapitalize="none" keyboardType="email-address" />}
                  <Field label={SWITCH_COPY.backPassword} value={previousPassword} onChangeText={setPreviousPassword} secureTextEntry autoFocus
                    onSubmitEditing={() => void goBack()} />
                  <Button variant="filled" wrapLabel label={api.busy ? 'Entrando…' : SWITCH_COPY.backEnter} onPress={() => void goBack()}
                    disabled={api.busy || previousPassword === '' || (prompt.needsEmail && previousEmail.trim() === '')} />
                </>
              )}
              {!fromParked && (
                <ActionRows>
                  <ActionRow label={SWITCH_COPY.other} disabled={api.busy} onPress={() => { api.clearSwitchPrompt(); api.setMessage(''); }} />
                </ActionRows>
              )}
            </View>
          )}
        </View>
        )}

        {isAdmin && !prompt && !formOpen && (
          <View style={styles.account}>
            <ActionRows>
              <ActionRow ref={peopleRow} go label={PEOPLE_COPY.row(api.people ? api.people.filter((entry) => entry.status === 'activa').length : null)}
                disabled={api.busy} onPress={() => setPeopleOpen(true)} />
            </ActionRows>
            {(api.people ?? []).some((entry) => entry.status === 'pendiente') && (
              <Body muted>{PEOPLE_COPY.waiting((api.people ?? []).filter((entry) => entry.status === 'pendiente').length)}</Body>
            )}
          </View>
        )}

        {/* #174 (B-R2): the state first, in the words of its row in Ajustes, then what it means and «Guardar todo ahora». */}
        {savingView && (
        <View style={styles.section}>
          <Text style={[type.strong, saving.tone === 'warn' && styles.warn]} accessibilityLiveRegion="polite">{saving.label}</Text>
          {/* #402 (review 5): the line comes from the same counts as the state above, never from its words. */}
          <Body muted>{saving.detail}</Body>
          {linked && !needsLink && !prompt && (
            <ActionRows>
              <ActionRow icon="cloud" label="Guardar todo ahora" onPress={() => void api.sync()} />
            </ActionRows>
          )}
          {/* Without an account, or with its password to type again, the way to keep saving is in «Cuenta». */}
          {needsLink && onOpenAccount && (
            <ActionRows>
              <ActionRow go label={linked ? 'Escribir mi contraseña en Cuenta' : 'Entrar con mi cuenta en Cuenta'} onPress={onOpenAccount} />
            </ActionRows>
          )}
        </View>
        )}

        {/* P-13: work of other accounts kept on this phone. Only that account can send it or erase it: both ask for its
            password, and erasing asks again in the house window with «Conservar» first (#262, Codex). */}
        {accountView && api.parked.length > 0 && (
          <View style={styles.section}>
            <Heading>{SWITCH_COPY.parkedHeading}</Heading>
            {api.parked.map((entry) => {
              // A row with only what a restore took has nothing to send: its words say «verlo» (rerevisión 2 de 262b, m4).
              const words = parkedWords(entry.onlyLost);
              return (
              <View key={entry.uid} style={styles.entry}>
                <Body>{words.line(entry.unsent, entry.account, formatShopDate(entry.parkedAt, today))}</Body>
                {owner === entry.uid ? (
                  <>
                    {entry.needsEmail && <Field label={SWITCH_COPY.parkedEmail} value={ownerEmail} onChangeText={setOwnerEmail} autoCapitalize="none"
                      keyboardType="email-address" autoFocus />}
                    <Field label={SWITCH_COPY.parkedPassword} value={ownerPassword} onChangeText={setOwnerPassword} secureTextEntry autoFocus={!entry.needsEmail}
                      onSubmitEditing={() => { if (ownerReady(entry)) void enterParked(entry.uid); }} />
                    {/* P-53, 3.6: lleno solo si no hay otro lleno a la vista (el de entrar, crear cuenta o volver). */}
                    <Button variant={formAction ? 'ruled' : 'filled'} wrapLabel label={api.busy ? 'Entrando…' : words.enter} onPress={() => void enterParked(entry.uid)}
                      disabled={api.busy || !ownerReady(entry)} />
                    <ActionRows>
                      <ActionRow tone="danger" label={words.erase} disabled={api.busy || !ownerReady(entry)}
                        ref={(row) => { if (row) parkedRows.set(entry.uid, row); }} onPress={() => setConfirmParked(entry.uid)} />
                    </ActionRows>
                    <ConfirmWindow open={confirmParked === entry.uid} anchor={() => parkedRows.get(entry.uid)} side="above" disabled={api.busy}
                      label={words.eraseQuestion(entry.unsent)}
                      raised={<View style={kit.actionRow}><Text style={[kit.actionRowText, kit.actionRowDanger]}>{words.erase}</Text></View>}
                      choices={[
                        { label: SWITCH_COPY.keepChoice, onPress: () => undefined },
                        { label: SWITCH_COPY.eraseChoice, danger: true, onPress: () => void eraseParked(entry.uid) },
                      ]}
                      onClose={() => setConfirmParked(null)} />
                  </>
                ) : (
                  <ActionRows>
                    <ActionRow tone="blue" label={SWITCH_COPY.parkedOpen} disabled={api.busy}
                      onPress={() => { setOwner(entry.uid); setOwnerEmail(''); setOwnerPassword(''); }} />
                  </ActionRows>
                )}
              </View>
              );
            })}
          </View>
        )}

        {/* #262 (M3): what a restore of the account took away, kept here to capture again. P-18: with what she needs for
            it, and «Borrar …» because this copy is the only one left. */}
        {savingView && lost && (
          <View style={styles.section}>
            <Heading>{lost.heading}</Heading>
            <Body muted>{lost.intro}</Body>
            {lost.rows.map((row) => undoLine(row.key) ?? (
              <View key={row.key} style={styles.entry}>
                <Body>{row.label}</Body>
                {row.detail.map((line, index) => <Body key={`${index}:${line}`} muted>{line}</Body>)}
                <Text style={type.small}>{row.datum}</Text>
                {/* m3: no action until the account is read after the restore; the datum says how to read it. */}
                {row.action !== null && (
                  <ActionRows>
                    {/* P-19 B: «Ya lo capturé» first, because it keeps the copy; «Borrar …» stays in danger ink below it. */}
                    {row.hide && (
                      <ActionRow ref={control(row.key)} label={row.hide.label}
                        onPress={() => { const hide = row.hide!; takeAway(row.key, { text: hide.text, spoken: hide.spoken, about: row.key, write: () => api.hideRecovered(row.entity, row.id, dataScope) }); }} />
                    )}
                    {/* Focus comes back to the row's first step after «Deshacer», never straight to «Borrar». */}
                    <ActionRow ref={row.hide ? undefined : control(row.key)} label={unbrokenFolio(row.action)} accessibilityLabel={row.action} tone={row.tone}
                      onPress={() => takeAway(row.key, { text: unbrokenFolio(row.text), spoken: row.spoken, about: row.key, write: () => api.dismissRecovered(row.entity, row.id, dataScope) })} />
                  </ActionRows>
                )}
              </View>
            ))}
            {/* P-19 B: what she marked «Ya lo capturé» is never out of reach; one step brings it back to the list. */}
            {lost.hidden && (
              <View style={styles.entry}>
                <Text style={type.small}>{lost.hidden.text}</Text>
                <ActionRows>
                  <ActionRow label={lost.hidden.action} onPress={() => { void api.showHiddenRecovered(dataScope); }} />
                </ActionRows>
              </View>
            )}
          </View>
        )}

        {/* #204, alternative A: the sections sit on the cream like «Tu cuenta»; their title and rows order them. */}
        {savingView && api.failed.length > 0 && (
          <View style={styles.section}>
            <Heading>Cambios que no se pudieron guardar</Heading>
            {failed.map(({ key, entries, erased, opIds, about }) => {
              const entry = entries[0]!;
              const action = failedNoticeAction(entries, erased);
              const notice = failedGroupNotice(entries);
              return undoLine(key) ?? (
              <View key={key} style={styles.entry}>
                <Body>{notice}</Body>
                {rejectedOrderCapture(entry) ? <Body muted>Revisa esta captura en Pedidos.</Body>
                  : paymentsToReview.has(entry.op.opId) ? (notice.includes('en Pedidos.') ? null : <Body muted>Revisa este pago en Pedidos.</Body>)
                  : action.datum !== '' ? <Text style={type.small}>{action.datum}</Text> : null}
                <ActionRows>
                  {entries.some(({ op }) => changesPricing(op.entity, op.fields)) && <ActionRow label="Revisar en Precios y descuentos" onPress={onOpenPrices} />}
                  {!inOrders(entry) && <ActionRow ref={control(key)} label={action.label} tone={erased ? 'danger' : 'ink'}
                    onPress={() => takeAway(key, { ...action, about, write: () => api.discardFailed(opIds, { dataScope, erases: !!erased }) })} />}
                </ActionRows>
              </View>
              );
            })}
          </View>
        )}

        {savingView && api.conflicts.length > 0 && (
          <View style={styles.section}>
            <Heading>Cambios al mismo tiempo</Heading>
            {api.conflicts.map((entry) => {
              const quote = entry.op.entity === 'quote' ? quoteFor(entry.current.id) : undefined;
              return undoLine(entry.opId) ?? (
                <View key={entry.opId} style={styles.entry}>
                  <Body>{conflictNotice(entry)}</Body>
                  {paymentsToReview.has(entry.opId) && <Body muted>Revisa este pago en Pedidos.</Body>}
                  <ActionRows>
                    {quote && <ActionRow label="Abrir cotización" onPress={() => onOpenQuote(quote)} />}
                    {changesPricing(entry.op.entity, entry.op.fields) && <ActionRow label="Revisar en Precios y descuentos" onPress={onOpenPrices} />}
                    {!paymentsToReview.has(entry.opId) && <ActionRow ref={control(entry.opId)} label="Entendido"
                      onPress={() => takeAway(entry.opId, { ...conflictNoticeAction(entry), about: '', write: () => api.dismissConflict(entry.opId, dataScope) })} />}
                  </ActionRows>
                </View>
              );
            })}
          </View>
        )}

        {savingView && api.web?.ios && !api.web.standalone && (
          <Notice tone="warn">En iPhone, agrega esta página a tu pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí: así se conserva lo que guardas sin internet.</Notice>
        )}

        {/* P-21: at the bottom and in red, behind her password and a question that says what goes. */}
        {accountView && linked && !prompt && !formOpen && (
          <View style={[styles.section, styles.apart]}>
            <Heading>Borrar mi cuenta</Heading>
            <Body muted>Tu correo y contraseña dejan de servir en MACA y este teléfono borra lo tuyo. Lo que guardaste en la cuenta del taller se queda.</Body>
            {deleting ? (
              <>
                <Field label="Tu contraseña" value={deletePassword} onChangeText={setDeletePassword} secureTextEntry autoFocus />
                <ActionRows>
                  <ActionRow ref={deleteRow} tone="danger" label="Borrar mi cuenta" disabled={api.busy || deletePassword === ''} onPress={() => setConfirmLeave('borrar')} />
                  <ActionRow label="Cancelar" disabled={api.busy} onPress={() => { setDeleting(false); setDeletePassword(''); }} />
                </ActionRows>
                <ConfirmWindow open={confirmLeave === 'borrar'} anchor={() => deleteRow.current} side="above" disabled={api.busy}
                  label={api.pending > 0
                    ? `¿Borrar tu cuenta? ${api.pending === 1 ? 'Un cambio sin enviar se pierde' : `${api.pending} cambios sin enviar se pierden`}. No se puede deshacer.`
                    : '¿Borrar tu cuenta? No se puede deshacer.'}
                  raised={<View style={kit.actionRow}><Text style={[kit.actionRowText, kit.actionRowDanger]}>Borrar mi cuenta</Text></View>}
                  choices={[
                    { label: 'Conservar', onPress: () => undefined },
                    { label: 'Borrar', danger: true, onPress: () => void deleteAccount() },
                  ]}
                  onClose={() => setConfirmLeave(null)} />
              </>
            ) : (
              <ActionRows>
                <ActionRow tone="danger" label="Borrar mi cuenta…" disabled={api.busy} onPress={() => setDeleting(true)} />
              </ActionRows>
            )}
          </View>
        )}

        {/* #174 (B-R2): the privacy notice at the end of «Cuenta», with and without an account; ↗ says it opens outside. */}
        {accountView && privacy && (
          <View style={styles.apart}>
            <Tap accessibilityRole="link" accessibilityLabel="Aviso de privacidad (se abre en el navegador)" style={styles.privacy}
              onPress={() => { void Linking.openURL(privacy).catch(() => api.setMessage('No pude abrir el aviso de privacidad. Revisa tu internet.')); }}>
              <Text style={[type.strong, styles.link]}>Aviso de privacidad</Text>
              <Text style={[type.strong, styles.link]} aria-hidden importantForAccessibility="no">↗</Text>
            </Tap>
          </View>
        )}

      </Screen>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  account: { gap: space.md },
  section: { gap: space.md },
  entry: { gap: space.sm },
  decision: { gap: space.md },
  header: { backgroundColor: color.cream, zIndex: 2 },
  body: { flex: 1, overflow: 'hidden', zIndex: 0 },
  // B-R2: the password row stands apart from «Cambiar de cuenta» and «Cerrar sesión»; deleting and the notice further.
  session: { gap: space.md },
  apart: { marginTop: space.lg },
  privacy: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'flex-start' },
  link: { color: color.blue },
  warn: { color: color.danger },
});

