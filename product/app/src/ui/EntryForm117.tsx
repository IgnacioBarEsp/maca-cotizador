import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Text, View, findNodeHandle } from 'react-native';
import { EntryField117 } from './EntryField117';
import { WelcomeAction117 } from './WelcomeAction117';
import type { EntryAttempt, Entry117Props, EntryMode } from './Entry117';

export type EntryForm117Props = Pick<Entry117Props, 'allowGuest' | 'onGuest' | 'onBack' | 'copy' | 'submit' | 'hint'> & {
  mode: EntryMode;
  go: (next: EntryMode | 'welcome') => void;
  night: boolean;
  scale: number;
  centered: boolean;
  fontsReady: boolean;
};

const BLANK = { name: false, email: false, key: false, repeat: false };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function EntryForm117({
  allowGuest, onGuest, onBack, copy, submit, hint, mode, go, night, scale, centered, fontsReady,
}: EntryForm117Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [key, setKey] = useState('');
  const [repeat, setRepeat] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState('');
  const [invalid, setInvalid] = useState(BLANK);
  const alive = useRef(true);
  const lock = useRef(false);
  const request = useRef(0);
  const heading = useRef<Text>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      request.current += 1;
      lock.current = false;
    };
  }, []);

  useEffect(() => {
    if (!done || Platform.OS === 'web') return;
    if (typeof AccessibilityInfo.announceForAccessibility === 'function') AccessibilityInfo.announceForAccessibility('Solicitud guardada');
    const node = findNodeHandle(heading.current);
    if (node != null && typeof AccessibilityInfo.setAccessibilityFocus === 'function') AccessibilityInfo.setAccessibilityFocus(node);
  }, [done]);

  const clearErrors = () => { setMessage(''); setInvalid(BLANK); };
  const edit = (set: (value: string) => void) => (value: string) => { set(value); clearErrors(); };

  const submitForm = async () => {
    if (lock.current) return;
    const cleanEmail = email.trim();
    const cleanName = name.trim();
    const bad = { ...BLANK };
    let error = '';
    if (mode === 'create' && !cleanName) { bad.name = true; error = 'Escribe tu nombre.'; }
    else if (!EMAIL_RE.test(cleanEmail)) { bad.email = true; error = 'Escribe un correo válido.'; }
    else if (mode !== 'forgot' && key.length < copy.minLength) { bad.key = true; error = `La clave debe tener al menos ${copy.minLength} caracteres.`; }
    else if (mode === 'create' && repeat !== key) { bad.repeat = true; error = 'Las claves no coinciden.'; }
    if (error) { setInvalid(bad); setMessage(error); return; }
    lock.current = true;
    setBusy(true);
    setInvalid(BLANK);
    setMessage('');
    const rid = ++request.current;
    const attempt: EntryAttempt =
      mode === 'create'
        ? { mode, email: cleanEmail, name: cleanName, password: key }
        : mode === 'login'
          ? { mode, email: cleanEmail, password: key }
          : { mode, email: cleanEmail };
    try {
      const result = await submit(attempt);
      if (!alive.current || rid !== request.current) return;
      if (result.kind === 'requested') {
        if (mode === 'create') { setKey(''); setRepeat(''); setRevealed(false); setDone(true); }
        return;
      }
      setMessage(result.message);
      if (mode === 'login' && result.kind === 'error') setInvalid({ ...BLANK, key: true });
    } catch {
      if (alive.current && rid === request.current) setMessage(copy.failure);
    } finally {
      if (alive.current && rid === request.current) { lock.current = false; setBusy(false); }
    }
  };
  const run = () => { void submitForm(); };

  const main = night ? '#f2e6d2' : '#183551';
  const muted = night ? '#c1cfce' : '#516173';
  const danger = night ? '#ffb7ab' : '#972e31';
  const font = fontsReady ? 'Jakarta400' : undefined;
  const text = { fontFamily: font, textAlign: 'left' as const };
  const gap = centered ? 16 : 18;
  const action = { night, scale, centered, fontsReady };

  if (done && mode === 'create') {
    return (
      <View style={{ width: '100%', gap }}>
        <Text ref={heading} accessible accessibilityRole="header" aria-live="polite" style={[text, { color: main, fontSize: 24 * scale, lineHeight: 30 * scale, fontFamily: fontsReady ? 'Caslon400' : undefined, fontWeight: fontsReady ? '400' : '700' }]}>Solicitud guardada</Text>
        <Text style={[text, { color: main, fontSize: 15.36 * scale, lineHeight: 23.04 * scale }]}>{copy.pendingText}</Text>
        <WelcomeAction117 {...action} label="Iniciar sesión" onPress={() => go('login')} primary focusOnMount compact />
        {onBack ? (
          <WelcomeAction117 {...action} label="Volver al taller" onPress={onBack} />
        ) : allowGuest ? (
          <WelcomeAction117 {...action} label="Seguir sin cuenta" onPress={onGuest} />
        ) : null}
      </View>
    );
  }

  return (
    <View testID="entry-form" style={{ width: '100%', gap }}>
      <Text style={[text, { color: muted, fontSize: 14 * scale, lineHeight: 20.3 * scale }]}>{copy.note}</Text>
      {mode === 'create' ? (
        <Text style={[text, { color: main, fontSize: 15.36 * scale, lineHeight: 23.04 * scale, marginBottom: 14 }]}>{copy.requestIntro}</Text>
      ) : null}
      {mode === 'create' ? (
        <EntryField117 id="entry-name" label="Nombre" value={name} onChangeText={edit(setName)} maxLength={36} night={night} scale={scale} fontsReady={fontsReady} invalid={invalid.name} editable={!busy} />
      ) : null}
      {mode === 'login' ? hint : null}
      <EntryField117 id="entry-email" label={copy.emailLabel} value={email} onChangeText={edit(setEmail)} maxLength={90} placeholder="nombre@example.test" email night={night} scale={scale} fontsReady={fontsReady} invalid={invalid.email} editable={!busy} onSubmit={mode === 'forgot' ? run : undefined} />
      {mode !== 'forgot' ? (
        <EntryField117 id="entry-key" label={copy.keyLabel} value={key} onChangeText={edit(setKey)} maxLength={64} placeholder={copy.keyPlaceholder} secret revealed={revealed} night={night} scale={scale} fontsReady={fontsReady} invalid={invalid.key} editable={!busy} onSubmit={mode === 'login' ? run : undefined} />
      ) : null}
      {mode !== 'forgot' ? (
        <WelcomeAction117 {...action} label={revealed ? 'Ocultar' : 'Mostrar'} onPress={() => setRevealed((value) => !value)} />
      ) : null}
      {mode === 'create' ? (
        <EntryField117 id="entry-repeat" label="Repite la clave" value={repeat} onChangeText={edit(setRepeat)} maxLength={64} secret revealed={revealed} night={night} scale={scale} fontsReady={fontsReady} invalid={invalid.repeat} editable={!busy} onSubmit={run} />
      ) : null}
      {mode === 'login' ? (
        <WelcomeAction117 {...action} label="Olvidé mi clave" onPress={() => go('forgot')} />
      ) : null}
      {message ? (
        <Text accessible nativeID="entry-error" testID="entry-error" accessibilityLiveRegion="assertive" role="alert" aria-live="assertive" style={[text, { color: danger, fontSize: 14 * scale, lineHeight: 20 * scale }]}>{message}</Text>
      ) : null}
      <WelcomeAction117 {...action} label={mode === 'login' ? 'Entrar' : mode === 'create' ? 'Crear cuenta y pedir acceso' : copy.recoveryLabel} onPress={run} primary compact busy={busy} />
      <WelcomeAction117 {...action} label="Volver" onPress={() => go('welcome')} back />
    </View>
  );
}
