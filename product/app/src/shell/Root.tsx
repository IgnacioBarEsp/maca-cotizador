// Root of the app: the brand fonts, the gates (another tab, secret key, phone lock) and the navigation (src/nav, #416).
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { BackHandler, Image, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Shell } from '../nav/Navigator';
import { passphraseProblem } from '../storage/web-crypto';
import { useBack } from '../ui/back';
import { fontSources } from '../ui/fontSources';
import { ActionRow, ActionRows, Button, Field, Loading, Notice, Screen, Title, wideColumn } from '../ui/kit';
import { AppLock } from '../ui/sheet';
import { color, space, type } from '../ui/theme';
import { FirstRunWelcome } from './FirstRunWelcome';
import { useSession, type SessionApi } from './useSession';

const READING_WIDTH = 720;
const WORDMARK = require('../../assets/brand/maca-wordmark.png') as number;

export default function Root() {
  // Web: Latin WOFF2; Android and iPhone: the full TTF files (fontSources.native.ts, #233).
  const [fontsReady, fontError] = useFonts(fontSources);
  const api = useSession();
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        {/* Every screen, the lock and the welcome included, leaves cream behind the clock: its icons are dark (P-07). */}
        <StatusBar style="dark" />
        {/* Until the fonts load (or fail), the brand splash shows; a font error falls back to the system fonts. */}
        {fontsReady || fontError ? <Gate api={api} /> : <Loading label="Abriendo MACA…" />}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** #353 and 13-referentes [Global]: on a wide screen, content and tabs keep a reading width of 720 px, centered (P-36). */
function Gate({ api }: { api: SessionApi }) {
  // P-42 ronda 2: from 1024 px the column leaves 208 px on its left for the rail and its gutter (three tracks).
  const wide = wideColumn(useWindowDimensions().width, READING_WIDTH);
  return <View style={[styles.reading, wide && { alignSelf: 'flex-start', marginLeft: wide.left, width: wide.width }]}><GateBody api={api} /></View>;
}

function GateBody({ api }: { api: SessionApi }) {
  // Con el candado puesto, «atrás» sale de MACA: la navegación de abajo no se mueve sin que ella la vea.
  useBack(() => BackHandler.exitApp(), api.phase === 'frase' || api.phase === 'bloqueada');
  if (api.phase === 'cargando') return api.message ? <Welcome title="No se pudo abrir MACA" body={api.message} /> : <Loading label="Abriendo MACA…" />;
  if (api.phase === 'otra-pestaña') {
    return <Welcome title="MACA ya está abierta en otra pestaña" body="Para que no se mezclen los cambios, usa la otra pestaña, o ciérrala y vuelve a cargar esta." />;
  }
  const locked = api.phase === 'frase' || api.phase === 'bloqueada';
  const lockView = api.phase === 'frase' ? (
    <SecretKeyGate api={api} />
  ) : (
    <Welcome title="MACA se bloqueó" body="Pasaron unos minutos sin uso. Desbloquea con tu huella o el PIN del teléfono.">
      <Button label="Desbloquear" icon="lock" onPress={() => void api.requestUnlock()} />
    </Welcome>
  );
  // Once the store is open the screens stay mounted under the lock, hidden and out of the accessibility tree, so an
  // edit in progress survives the inactivity lock (review M2). Windows live outside that view: `AppLock` closes them.
  if (api.session && api.catalog) {
    // #137 (P-32): the first time without an account, or from Ajustes › Ayuda, the welcome comes before the tabs.
    if (!locked && !api.welcomeReady) return <Loading label="Abriendo MACA…" />;
    if (!locked && api.welcomeOpen) return <FirstRunWelcome api={api} />;
    return (
      <>
        <View style={[styles.root, locked && styles.hidden]} aria-hidden={Platform.OS !== 'web' && locked} importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}>
          <AppLock locked={locked}><Shell api={api} /></AppLock>
        </View>
        {locked && lockView}
      </>
    );
  }
  if (locked) return lockView;
  return <Loading label="Cargando tu catálogo…" />;
}

function Welcome({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <View style={styles.welcome}>
      <View style={styles.welcomeBrand}>
        <Image source={WORDMARK} style={styles.welcomeMark} resizeMode="contain" accessibilityRole="image" accessibilityLabel="MACA D'tallitos florales" />
      </View>
      <Screen>
        <Title>{title}</Title>
        <Text style={type.body}>{body}</Text>
        {children}
      </Screen>
    </View>
  );
}

function SecretKeyGate({ api }: { api: SessionApi }) {
  const [secret, setSecret] = useState('');
  const [repeat, setRepeat] = useState('');
  const [forgetting, setForgetting] = useState(false);
  const creating = api.passphraseIsNew;
  const locked = api.session !== null;
  const weakness = creating && secret !== '' ? passphraseProblem(secret) : null;
  const mismatch = creating && repeat !== '' && repeat !== secret ? 'Las dos no son iguales.' : null;
  const ready = secret !== '' && (!creating || (weakness === null && repeat === secret));

  const submit = () => {
    if (!ready || api.busy) return;
    void api.submitPassphrase(secret).then(() => {
      setSecret('');
      setRepeat('');
    });
  };

  return (
    <Welcome
      title={creating ? 'Bienvenida a MACA' : locked ? 'MACA se bloqueó' : 'Hola de nuevo'}
      body={creating
        ? 'Tu clave protege tus precios. Si la olvidas, este navegador se borra.'
        : locked
          ? 'Pasaron cinco minutos sin uso. Escribe tu clave para seguir; nada se perdió.'
          : 'Escribe tu clave secreta para abrir MACA.'}
    >
      {api.message !== '' && <Notice tone={api.message.startsWith('Se borró') ? 'info' : 'error'}>{api.message}</Notice>}
      <Field label="Tu clave secreta" value={secret} onChangeText={setSecret} secureTextEntry autoCapitalize="none" error={weakness} onSubmitEditing={creating ? undefined : submit} />
      {creating && <Field label="Escríbela otra vez" value={repeat} onChangeText={setRepeat} secureTextEntry autoCapitalize="none" error={mismatch} onSubmitEditing={submit} />}
      <Button label={api.busy ? 'Abriendo…' : creating ? 'Crear clave y entrar' : 'Abrir'} onPress={submit} disabled={!ready || api.busy} />
      {/* P-30: «Máxima seguridad» is optional, so a new key is never forced on her. */}
      {creating && <Button variant="quiet" label="Entrar sin clave" onPress={() => void api.enterWithoutKey()} disabled={api.busy} />}
      {!creating && !forgetting && <Button variant="quiet" label="Olvidé mi clave" onPress={() => setForgetting(true)} />}
      {/* #204, alternative A: the confirmation sits on the cream, ordered by its text and rows. */}
      {forgetting && (
        <View style={styles.forget}>
          <Text style={type.body}>Se borrará lo guardado en este navegador, incluidos los cambios que aún no se enviaron, lo apartado de otras cuentas y las copias por volver a capturar. Lo demás vuelve cuando entres con tu cuenta.</Text>
          <ActionRows>
            <ActionRow label="Borrar lo de este navegador" tone="danger" onPress={() => { setForgetting(false); void api.forgetPassphrase(); }} />
            <ActionRow label="Cancelar" tone="blue" onPress={() => setForgetting(false)} />
          </ActionRows>
        </View>
      )}
    </Welcome>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  reading: { flex: 1, width: '100%', maxWidth: READING_WIDTH, alignSelf: 'center' },
  hidden: { display: 'none' },
  forget: { gap: space.md },
  welcome: { flex: 1, backgroundColor: color.cream },
  welcomeBrand: { backgroundColor: color.logo, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xxl + 8 },
  welcomeMark: { width: 220, height: 95 },
});
