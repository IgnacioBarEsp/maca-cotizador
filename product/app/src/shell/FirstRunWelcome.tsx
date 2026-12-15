// #137 (P-32, ronda 2): the welcome the first time on this phone without an account, and again from Ajustes › Ayuda.
// The brand and one line, all on the left edge; «Entrar con mi cuenta» (filled, the only action of a utility screen) opens the e-mail and the
// password in their place, with «Mostrar» and «Olvidé mi contraseña». The band folds while she types, so the keyboard
// never covers «Entrar». On a wide window it is a centered 460 px column instead of a stretched phone (Gemini, AG-32).
import { LOCAL_COPY } from '../ui/accountCopy';
import { useState } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GoldDrawing } from '../ui/OrderKit';
import { Button, Field, Notice, Screen, Title } from '../ui/kit';
import { color, space, type } from '../ui/theme';
import type { SessionApi } from './useSession';

const WORDMARK = require('../../assets/brand/maca-wordmark.png') as number;
const WIDE = 720;

export const WELCOME_COPY = {
  title: 'Bienvenida a MACA',
  line: 'Tus ramos, tus precios y tus pedidos, en un solo lugar.',
  enter: 'Entrar con mi cuenta',
  local: 'Usar sin cuenta, solo en este teléfono',
  back: 'Volver a la app',
  forgot: 'Olvidé mi contraseña',
  forgotLine: 'Te mandamos un enlace a tu correo para crear una contraseña nueva.',
  sendLink: 'Enviarme el enlace',
} as const;

export function FirstRunWelcome({ api }: { api: SessionApi }) {
  const replay = api.welcomeReplay;
  const [form, setForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgot, setForgot] = useState(false);
  const [reset, setReset] = useState<{ ok: boolean; message: string } | null>(null);
  const [sending, setSending] = useState(false);
  const wide = useWindowDimensions().width >= WIDE;
  const ready = email.trim() !== '' && password !== '';

  const enter = async (discardLocal = false, carryLocal = false) => {
    if (api.busy || !ready) return;
    api.setMessage('');
    const ok = await api.link(email, password, { discardLocal, carryLocal });
    if (ok) {
      setPassword('');
      await api.finishWelcome();
    }
  };
  const sendLink = async () => {
    if (sending || email.trim() === '') return;
    setSending(true);
    setReset(null);
    setReset(await api.sendPasswordReset(email));
    setSending(false);
  };
  // Lote 1, punto 5: an error belongs to the attempt it answers, so typing again or opening «Olvidé mi contraseña» takes it
  // away. While the choice about the work on this phone is open, its explanation stays beside its buttons.
  const clearError = () => {
    if (api.message !== '' && !api.localPrompt) api.setMessage('');
  };
  const close = () => {
    setForm(false);
    setForgot(false);
    setReset(null);
    setPassword('');
    api.setMessage('');
  };

  return (
    <View style={styles.root}>
      <View style={[styles.column, wide && styles.wideColumn]}>
        <View style={[styles.band, form && styles.bandFolded]}>
          <Image source={WORDMARK} style={form ? styles.markFolded : styles.mark} resizeMode="contain" accessibilityRole="image" accessibilityLabel="MACA D'tallitos florales" />
        </View>
        <Screen>
          <Title>{WELCOME_COPY.title}</Title>
          {!form && (
            <>
              {/* The house's signature at the door (P-32, [Local]): it draws itself, or appears whole with reduced motion. */}
              <View style={styles.bow}><GoldDrawing kind="bow" size={44} draw /></View>
              <Text style={type.body}>{WELCOME_COPY.line}</Text>
            </>
          )}
          {replay ? (
            <Button label={WELCOME_COPY.back} onPress={() => void api.finishWelcome()} />
          ) : !form ? (
            <>
              <Button label={WELCOME_COPY.enter} onPress={() => setForm(true)} />
              <Button variant="quiet" label={WELCOME_COPY.local} onPress={() => void api.finishWelcome()} />
            </>
          ) : (
            <>
              <Field line label="Correo de tu cuenta" value={email} onChangeText={(value) => { setEmail(value); setReset(null); clearError(); }} autoCapitalize="none" keyboardType="email-address" autoComplete="email" autoFocus />
              <Field line label="Contraseña" value={password} onChangeText={(value) => { setPassword(value); clearError(); }} secureTextEntry reveal autoComplete="current-password" onSubmitEditing={() => void enter()} />
              <Button label={api.busy ? 'Entrando…' : 'Entrar'} busy={api.busy} onPress={() => void enter()} disabled={!ready} />
              {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
              {/* P-40 (#374): the session never erases work done without an account unless she chooses it here too. */}
              {/* Revisión #384: the welcome offers the same three ways, the one that changes nothing first. */}
              {api.localPrompt && <Button variant="quiet" label={LOCAL_COPY.stay} onPress={() => { api.clearLocalPrompt(); api.setMessage(''); void api.finishWelcome(); }} disabled={api.busy} />}
              {api.localPrompt?.canCarry && <Button variant="quiet" label={LOCAL_COPY.carry} onPress={() => void enter(false, true)} disabled={api.busy} />}
              {api.localPrompt && <Button variant="quiet" label={LOCAL_COPY.erase} onPress={() => void enter(true)} disabled={api.busy} />}
              {!forgot ? (
                <Button variant="quiet" label={WELCOME_COPY.forgot} onPress={() => { setForgot(true); clearError(); }} />
              ) : (
                <>
                  <Text style={type.body}>{WELCOME_COPY.forgotLine}</Text>
                  <Button variant="quiet" label={sending ? 'Enviando…' : WELCOME_COPY.sendLink} onPress={() => void sendLink()} disabled={sending || email.trim() === ''} />
                  {reset && <Notice tone={reset.ok ? 'info' : 'error'}>{reset.message}</Notice>}
                </>
              )}
              <Button variant="quiet" label="Cancelar" onPress={close} />
            </>
          )}
        </Screen>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  column: { flex: 1, alignSelf: 'stretch' },
  wideColumn: { width: 460, alignSelf: 'center' },
  band: { backgroundColor: color.logo, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xxl + 8 },
  bandFolded: { paddingVertical: space.md },
  mark: { width: 220, height: 95 },
  markFolded: { width: 110, height: 48 },
  // One axis, the left edge of the text (Gemini, AG-32 Minor): the bow sits under the title's first letter.
  bow: { alignItems: 'flex-start', marginBottom: space.sm },
});
