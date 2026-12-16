// #137 (P-32), en el sistema nuevo (#416, 1.2): la bienvenida la primera vez sin cuenta en este teléfono, y otra vez desde
// Ajustes › Ayuda. «Entrar con mi cuenta» abre el correo y la contraseña; «Olvidé mi contraseña» y lo hecho sin cuenta
// se resuelven en su hoja, con las mismas palabras que en Cuenta.
import { useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInput } from 'react-native';
import { LOCAL_COPY } from '../ui/accountCopy';
import { useBack } from '../ui/back';
import { SystemSheet } from '../ui/system/BottomSheet';
import { SystemButton } from '../ui/system/Button';
import { CredentialField } from '../ui/system/CredentialField';
import { Notice } from '../ui/system/Notice';
import { useSystem } from '../ui/system/SystemProvider';
import { spacing } from '../ui/system/tokens';
import { Door } from './Door';
import type { SessionApi } from './useSession';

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
  const [form, setForm] = useState(false);
  if (form) return <EnterForm api={api} onClose={() => setForm(false)} />;
  return (
    <Door title={WELCOME_COPY.title} body={WELCOME_COPY.line}>
      {api.welcomeReplay ? (
        <SystemButton label={WELCOME_COPY.back} onPress={() => void api.finishWelcome()} />
      ) : (
        <View style={styles.actions}>
          <SystemButton label={WELCOME_COPY.enter} onPress={() => setForm(true)} />
          <SystemButton level="terciario" label={WELCOME_COPY.local} onPress={() => void api.finishWelcome()} />
        </View>
      )}
    </Door>
  );
}

function EnterForm({ api, onClose }: { api: SessionApi; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgot, setForgot] = useState(false);
  const [reset, setReset] = useState<{ ok: boolean; message: string } | null>(null);
  const [sending, setSending] = useState(false);
  const passwordField = useRef<TextInput>(null);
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
    if (api.busy) return;
    setPassword('');
    api.setMessage('');
    onClose();
  };
  useBack(close, !forgot && !api.localPrompt);
  const stay = () => { api.clearLocalPrompt(); api.setMessage(''); };

  return (
    <Door title="Entra con tu cuenta" back={{ label: 'Bienvenida', onPress: close }}>
      <View style={styles.fields}>
        <CredentialField label="Correo" kind="correo" value={email} onChangeText={(value) => { setEmail(value); setReset(null); clearError(); }} editable={!api.busy} autoFocus
          onSubmit={() => passwordField.current?.focus()} />
        <CredentialField label="Contraseña" kind="contrasena" value={password} onChangeText={(value) => { setPassword(value); clearError(); }} editable={!api.busy} inputRef={passwordField} last
          onSubmit={() => void enter()} />
      </View>
      {api.message !== '' && !api.localPrompt ? <Notice tone="terracota" text={api.message} /> : null}
      <View style={styles.actions}>
        <SystemButton label="Entrar" busy={api.busy} busyLabel="Entrando…" disabled={!ready} onPress={() => void enter()} />
        <SystemButton level="terciario" label={WELCOME_COPY.forgot} disabled={api.busy} onPress={() => { setForgot(true); clearError(); }} />
      </View>

      {/* P-40 (#374): nothing done without an account is erased until she reads what goes and chooses it. */}
      <SystemSheet open={Boolean(api.localPrompt)} title="¿Qué hago con lo hecho sin cuenta?" dismissible={!api.busy} onClose={stay}
        footer={<>
          {api.localPrompt?.canCarry ? <SystemButton label={LOCAL_COPY.carry} busy={api.busy} busyLabel="Entrando…" onPress={() => void enter(false, true)} /> : null}
          <SystemButton level="secundario" label={LOCAL_COPY.stay} disabled={api.busy} onPress={() => { stay(); void api.finishWelcome(); }} />
          <SystemButton level="terciario" destructive label={LOCAL_COPY.erase} disabled={api.busy} onPress={() => void enter(true)} />
        </>}>
        {api.localPrompt ? <Line>{api.localPrompt.canCarry ? LOCAL_COPY.carryLines(api.localPrompt.carried, api.localPrompt.left) : LOCAL_COPY.note(api.localPrompt.unsent)}</Line> : null}
      </SystemSheet>

      <SystemSheet open={forgot} title={WELCOME_COPY.forgot} dismissible={!sending} onClose={() => setForgot(false)}
        footer={reset?.ok
          ? <SystemButton label="Listo" onPress={() => setForgot(false)} />
          : <SystemButton label={WELCOME_COPY.sendLink} busy={sending} busyLabel="Enviando…" disabled={email.trim() === ''} onPress={() => void sendLink()} />}>
        <View style={styles.fields}>
          {reset?.ok ? null : <>
            <Line>{WELCOME_COPY.forgotLine}</Line>
            <CredentialField label="Correo" kind="correo" value={email} onChangeText={(value) => { setEmail(value); setReset(null); }} editable={!sending} last onSubmit={() => void sendLink()} />
          </>}
          {reset ? <Notice tone={reset.ok ? 'salvia' : 'terracota'} text={reset.message} /> : null}
        </View>
      </SystemSheet>
    </Door>
  );
}

function Line({ children }: { children: string }) {
  const { c, t } = useSystem();
  return <Text style={[t.body, { color: c.ink }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  actions: { gap: spacing.s8 },
  fields: { gap: spacing.s16 },
});
