// Root of the app: the brand fonts, the gates (another tab, secret key, phone lock) and the navigation (src/nav, #416).
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { Lock } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View, useWindowDimensions, type TextInput } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Shell, quoteWorkshop117 } from '../nav/Navigator';
import { passphraseProblem } from '../storage/web-crypto';
import { useBack } from '../ui/back';
import { fontSources } from '../ui/fontSources';
import { Loading, wideColumn } from '../ui/kit';
import { AppLock } from '../ui/sheet';
import { SystemButton } from '../ui/system/Button';
import { ConfirmSheet } from '../ui/system/ConfirmSheet';
import { CredentialField } from '../ui/system/CredentialField';
import { Notice } from '../ui/system/Notice';
import { spacing } from '../ui/system/tokens';
import { color } from '../ui/theme';
import { Door } from './Door';
import { FirstRunWelcome } from './FirstRunWelcome';
import { useSession, type SessionApi } from './useSession';
import { entryNotice117, entryPolicy117, guestAccess117, showsEntry117 } from './entryPolicy117';
import { SinAcceso117 } from '../ui/SinAcceso117';
import type { ComponentType } from 'react';

const READING_WIDTH = 720;

const policy117: { allowGuest: boolean } | null = entryPolicy117(process.env.EXPO_PUBLIC_WORKSHOP_ID, process.env.EXPO_PUBLIC_ENTRY_WORKSHOP, process.env.EXPO_PUBLIC_GUEST_WORKSHOP);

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
  if (quoteWorkshop117(api)) return <GateBody api={api} />;
  if (api.sinAcceso) return <GateBody api={api} />;
  if (
    policy117 &&
    api.session &&
    api.catalog &&
    api.welcomeReady &&
    api.phase !== 'cargando' &&
    api.phase !== 'otra-pestaña' &&
    api.phase !== 'frase' &&
    api.phase !== 'bloqueada' &&
    showsEntry117(policy117, api)
  ) return <GateBody api={api} />;
  return <View style={[styles.reading, wide && { alignSelf: 'flex-start', marginLeft: wide.left, width: wide.width }]}><GateBody api={api} /></View>;
}

function GateBody({ api }: { api: SessionApi }) {
  // Con el candado puesto, «atrás» sale de MACA: la navegación de abajo no se mueve sin que ella la vea.
  useBack(() => BackHandler.exitApp(), api.phase === 'frase' || api.phase === 'bloqueada');
  if (api.phase === 'cargando') return api.message ? <Door title="No se pudo abrir MACA" body={api.message} /> : <Loading label="Abriendo MACA…" />;
  if (api.phase === 'otra-pestaña') {
    return <Door title="MACA ya está abierta en otra pestaña" body="Para que no se mezclen los cambios, usa la otra pestaña, o ciérrala y vuelve a cargar esta." />;
  }
  const locked = api.phase === 'frase' || api.phase === 'bloqueada';
  const lockView = api.phase === 'frase' ? (
    <SecretKeyGate api={api} />
  ) : (
    <Door title="MACA se bloqueó" body="Pasaron unos minutos sin uso. Desbloquea con tu huella o el PIN del teléfono.">
      <SystemButton label="Desbloquear" icon={Lock} onPress={() => void api.requestUnlock()} />
    </Door>
  );
  // Once the store is open the screens stay mounted under the lock, hidden and out of the accessibility tree, so an
  // edit in progress survives the inactivity lock (review M2). Windows live outside that view: `AppLock` closes them.
  if (api.session && api.catalog) {
    // #137 (P-32): the first time without an account, or from Ajustes › Ayuda, the welcome comes before the tabs.
    if (!locked && !api.welcomeReady) return <Loading label="Abriendo MACA…" />;
    if (!locked && api.sinAcceso) {
      const canDelete = api.sinAccesoCanDelete;
      return (
        <SinAcceso117
          onSignOut={() => api.signOut()}
          busy={api.busy}
          message={api.message}
          pending={api.accountPending}
          canDelete={canDelete}
          {...(canDelete ? {
            onDeleteAccount: async (password: string) => {
              const ok = await api.deleteMyAccount(password);
              if (!ok) {
                throw new Error(api.accountActionError() || 'No pude borrar tu cuenta. Revisa tu contraseña e inténtalo de nuevo.');
              }
              return true;
            },
          } : {})}
        />
      );
    }
    if (policy117 && showsEntry117(policy117, api)) {
      if (locked) return lockView;
      if (process.env.EXPO_PUBLIC_ENTRY_WORKSHOP) {
        const ConnectedEntry117 = require('./ConnectedEntry117').ConnectedEntry117 as ComponentType<{ api: SessionApi; allowGuest: boolean; notice?: string }>;
        return <ConnectedEntry117 api={api} allowGuest={guestAccess117(policy117)} notice={entryNotice117(policy117, api.session, api.report)} />;
      }
    }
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

function SecretKeyGate({ api }: { api: SessionApi }) {
  const [secret, setSecret] = useState('');
  const [repeat, setRepeat] = useState('');
  const [forgetting, setForgetting] = useState(false);
  const again = useRef<TextInput>(null);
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
    <Door
      folded
      title={creating ? 'Bienvenida a MACA' : locked ? 'MACA se bloqueó' : 'Hola de nuevo'}
      body={creating
        ? 'Tu clave protege tus precios. Si la olvidas, este navegador se borra.'
        : locked
          ? 'Pasaron cinco minutos sin uso. Escribe tu clave para seguir; nada se perdió.'
          : 'Escribe tu clave secreta para abrir MACA.'}
    >
      <CredentialField label="Tu clave secreta" kind={creating ? 'contrasena-nueva' : 'contrasena'} value={secret} onChangeText={setSecret} error={weakness} editable={!api.busy} last={!creating}
        onSubmit={creating ? () => again.current?.focus() : submit} />
      {creating && <CredentialField label="Escríbela otra vez" kind="contrasena-nueva" value={repeat} onChangeText={setRepeat} error={mismatch} editable={!api.busy} inputRef={again} last onSubmit={submit} />}
      {api.message !== '' && <Notice tone={api.message.startsWith('Se borró') ? 'pizarra' : 'terracota'} text={api.message} />}
      <View style={styles.actions}>
        <SystemButton label={creating ? 'Crear clave y entrar' : 'Abrir'} busy={api.busy} busyLabel="Abriendo…" onPress={submit} disabled={!ready} />
        {/* P-30: «Máxima seguridad» is optional, so a new key is never forced on her. */}
        {creating && <SystemButton level="terciario" label="Entrar sin clave" onPress={() => void api.enterWithoutKey()} disabled={api.busy} />}
        {!creating && <SystemButton level="terciario" label="Olvidé mi clave" onPress={() => setForgetting(true)} disabled={api.busy} />}
      </View>
      <ConfirmSheet open={forgetting} question="¿Borrar lo de este navegador?" confirmLabel="Borrar lo de este navegador"
        consequence="Se borrará lo guardado en este navegador, incluidos los cambios que aún no se enviaron, lo apartado de otras cuentas y las copias por volver a capturar. Lo demás vuelve cuando entres con tu cuenta."
        onConfirm={() => { setForgetting(false); void api.forgetPassphrase(); }} onCancel={() => setForgetting(false)} />
    </Door>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  reading: { flex: 1, width: '100%', maxWidth: READING_WIDTH, alignSelf: 'center' },
  hidden: { display: 'none' },
  actions: { gap: spacing.s8 },
});
