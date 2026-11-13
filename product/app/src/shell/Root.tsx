// Root of the app: gates (another tab, passphrase, system lock) and a bottom tab bar. Navigation is plain state:
// four tabs and an edit view inside each, so no router is needed for this scope (design decision 4).
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { passphraseProblem } from '../storage/web-crypto';
import { DeviceScreen } from '../ui/DeviceScreen';
import { MaterialsScreen } from '../ui/MaterialsScreen';
import { ModelsScreen } from '../ui/ModelsScreen';
import { SettingsScreen } from '../ui/SettingsScreen';
import { Body, Button, Card, Field, Loading, MIN_TARGET, Notice, Screen, Title, colors } from '../ui/kit';
import { useSession, type SessionApi } from './useSession';

type Tab = 'materiales' | 'modelos' | 'ajustes' | 'dispositivo';
const TABS: { id: Tab; label: string }[] = [
  { id: 'materiales', label: 'Materiales' },
  { id: 'modelos', label: 'Modelos' },
  { id: 'ajustes', label: 'Ajustes' },
  { id: 'dispositivo', label: 'Dispositivo' },
];

export default function Root() {
  const api = useSession();
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style="dark" />
        <Gate api={api} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Gate({ api }: { api: SessionApi }) {
  if (api.phase === 'cargando') return api.message ? <Centered title="No se pudo abrir MACA" body={api.message} /> : <Loading label="Abriendo MACA…" />;
  if (api.phase === 'otra-pestaña') {
    return <Centered title="MACA está abierta en otra pestaña" body="Para no mezclar cambios sin sincronizar, usa la otra pestaña o ciérrala y recarga esta." />;
  }
  const locked = api.phase === 'frase' || api.phase === 'bloqueada';
  const lockView = api.phase === 'frase' ? (
    <PassphraseGate api={api} />
  ) : (
    <Screen>
      <Title>MACA está bloqueada</Title>
      <Body muted>Desbloquea con el PIN o la huella del teléfono.</Body>
      <Button label="Desbloquear" onPress={() => void api.requestUnlock()} />
    </Screen>
  );
  // Once the store is open the screens stay mounted under the lock, hidden and out of the accessibility tree, so an
  // edit in progress survives the inactivity lock (review M2).
  if (api.session && api.catalog) {
    return (
      <>
        <View style={[styles.root, locked && styles.hidden]} aria-hidden={locked} importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}>
          <Shell api={api} />
        </View>
        {locked && lockView}
      </>
    );
  }
  if (locked) return lockView;
  return <Loading label="Cargando el catálogo…" />;
}

function Centered({ title, body }: { title: string; body: string }) {
  return (
    <Screen>
      <Title>{title}</Title>
      <Body>{body}</Body>
    </Screen>
  );
}

function PassphraseGate({ api }: { api: SessionApi }) {
  const [passphrase, setPassphrase] = useState('');
  const [repeat, setRepeat] = useState('');
  const [forgetting, setForgetting] = useState(false);
  const creating = api.passphraseIsNew;
  const locked = api.session !== null;
  const weakness = creating && passphrase !== '' ? passphraseProblem(passphrase) : null;
  const mismatch = creating && repeat !== '' && repeat !== passphrase ? 'Las dos frases no coinciden.' : null;
  const ready = passphrase !== '' && (!creating || (weakness === null && repeat === passphrase));

  const submit = () => {
    if (!ready || api.busy) return;
    void api.submitPassphrase(passphrase).then(() => {
      setPassphrase('');
      setRepeat('');
    });
  };

  return (
    <Screen>
      <Title>{creating ? 'Crea tu frase de acceso' : locked ? 'MACA se bloqueó' : 'Abrir MACA'}</Title>
      <Body muted>
        {creating
          ? 'La frase cifra los datos de este navegador. Usa 10 caracteres o más con letras, por ejemplo tres palabras. No se puede recuperar: si la olvidas, se borra la copia de este navegador y vuelves a vincular.'
          : locked
            ? 'Pasaron cinco minutos sin uso. Escribe tu frase para seguir; la sincronización no se detuvo.'
            : 'Escribe la frase de acceso de este navegador.'}
      </Body>
      {api.message !== '' && <Notice tone={api.message.startsWith('Se borró') ? 'info' : 'error'}>{api.message}</Notice>}
      <Field label="Frase de acceso" value={passphrase} onChangeText={setPassphrase} secureTextEntry autoCapitalize="none" error={weakness} onSubmitEditing={creating ? undefined : submit} />
      {creating && <Field label="Repite la frase" value={repeat} onChangeText={setRepeat} secureTextEntry autoCapitalize="none" error={mismatch} onSubmitEditing={submit} />}
      <Button label={api.busy ? 'Abriendo…' : creating ? 'Crear y abrir' : 'Abrir'} onPress={submit} disabled={!ready || api.busy} />
      {!creating && !forgetting && <Button variant="secondary" label="Olvidé mi frase" onPress={() => setForgetting(true)} />}
      {forgetting && (
        <Card>
          <Body>Se borrarán los datos de este navegador, incluidos los cambios que no se hayan sincronizado. Lo sincronizado vuelve al vincular otra vez.</Body>
          <Button variant="danger" label="Borrar la copia de este navegador" onPress={() => { setForgetting(false); void api.forgetPassphrase(); }} />
          <Button variant="secondary" label="Cancelar" onPress={() => setForgetting(false)} />
        </Card>
      )}
    </Screen>
  );
}

function Shell({ api }: { api: SessionApi }) {
  const [tab, setTab] = useState<Tab>('materiales');
  const offline = api.session?.linkedCode && (api.report?.state === 'offline' || api.report?.state === 'backoff');
  return (
    <View style={styles.root}>
      {api.lockNote !== '' && <Notice tone="warn">{api.lockNote}</Notice>}
      {offline && <Notice tone="warn">Sin conexión: lo que guardes se envía cuando vuelva la señal ({api.pending} pendientes).</Notice>}
      {api.failed.length + api.conflicts.length > 0 && tab !== 'dispositivo' && (
        <Pressable accessibilityRole="button" onPress={() => setTab('dispositivo')} style={styles.banner}>
          <Text style={styles.bannerText}>Hay {api.failed.length + api.conflicts.length} avisos de sincronización. Toca para revisarlos.</Text>
        </Pressable>
      )}
      <View style={styles.body}>
        {tab === 'materiales' && <MaterialsScreen api={api} />}
        {tab === 'modelos' && <ModelsScreen api={api} />}
        {tab === 'ajustes' && <SettingsScreen api={api} />}
        {tab === 'dispositivo' && <DeviceScreen api={api} />}
      </View>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((entry) => {
          const selected = entry.id === tab;
          return (
            <Pressable
              key={entry.id}
              accessibilityRole="tab"
              aria-selected={selected}
              accessibilityLabel={entry.label}
              onPress={() => {
                api.setMessage('');
                setTab(entry.id);
              }}
              style={[styles.tab, selected && styles.tabSelected]}
            >
              <Text style={selected ? styles.tabTextSelected : styles.tabText}>{entry.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  hidden: { display: 'none' },
  body: { flex: 1 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  tab: { flex: 1, minHeight: MIN_TARGET + 8, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  tabSelected: { borderTopWidth: 3, borderTopColor: colors.primary },
  tabText: { fontSize: 14, color: colors.muted },
  tabTextSelected: { fontSize: 14, color: colors.primary, fontWeight: '700' },
  banner: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: 16, backgroundColor: colors.warnBg },
  bannerText: { color: colors.warnText, fontSize: 14 },
});
