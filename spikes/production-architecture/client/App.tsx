import * as Crypto from 'expo-crypto';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { runContractSuite, type ContractResult } from '../protocol/src/contract';
import { META, SyncEngine, type SyncReport } from '../protocol/src/engine';
import type { LocalRecord, RecordStore } from '../protocol/src/store';
import { lockSupported, unlock } from './src/platform/lock';
import { rescheduleReminders } from './src/platform/reminders';
import { openPlatformStore, openScratchStore, storageLabel } from './src/platform/store';
import { clearCredential, readCredential, saveCredential } from './src/platform/vault';
import { HttpTransport, UnlinkedTransport } from './src/sync/http-transport';
import { linkDevice, signInWithPassword } from './src/sync/identity';
import { acquireSingleTabLock, isIos, isStandalone, registerServiceWorker, requestPersistence, type ServiceWorkerState } from './src/web/web-platform';

// Spike only: fictitious data. On web the Worker serves this app, so the API is on the same origin.
const API_BASE = Platform.OS === 'web' ? '' : (process.env.EXPO_PUBLIC_SPIKE_API_URL ?? '');
const FIREBASE_API_KEY = process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '';
const LOCAL_IDENTITY = { deviceId: 'local', deviceCode: 'L0' };
const LOCK_AFTER_MS = 5 * 60 * 1000;
// Adopted from PlanearIA's SyncContext: 12 s polling while active feels immediate on the other device.
const POLL_INTERVAL_MS = 12_000;
const CHANGE_DEBOUNCE_MS = 400;

interface Session {
  store: RecordStore;
  engine: SyncEngine;
  linkedCode: string | null;
}

async function startSession(store: RecordStore): Promise<Session> {
  const deviceId = await store.getMeta('deviceId');
  const deviceCode = await store.getMeta('deviceCode');
  const credential = await readCredential(store);
  if (deviceId && deviceCode && credential) {
    const transport = new HttpTransport(API_BASE, () => credential);
    return { store, engine: new SyncEngine(store, transport, { deviceId, deviceCode }, () => Crypto.randomUUID()), linkedCode: deviceCode };
  }
  return { store, engine: new SyncEngine(store, new UnlinkedTransport(), LOCAL_IDENTITY, () => Crypto.randomUUID()), linkedCode: null };
}

export default function App() {
  const [tabState, setTabState] = useState<'pendiente' | 'activa' | 'bloqueada'>(Platform.OS === 'web' ? 'pendiente' : 'activa');
  const [locked, setLocked] = useState(lockSupported);
  const [lockNote, setLockNote] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [quotes, setQuotes] = useState<LocalRecord[]>([]);
  const [counts, setCounts] = useState({ pending: 0, failed: 0, conflicts: 0 });
  const [report, setReport] = useState<SyncReport | null>(null);
  const [reminder, setReminder] = useState('');
  const [web, setWeb] = useState<{ sw: ServiceWorkerState; persisted: boolean | null; standalone: boolean; ios: boolean } | null>(null);
  const [contract, setContract] = useState<ContractResult[] | null>(null);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const sessionRef = useRef<Session | null>(null);
  const backgroundSince = useRef<number | null>(null);

  const requestUnlock = useCallback(async () => {
    const result = await unlock();
    if (result === 'cancelado') return;
    setLockNote(result === 'sin-bloqueo-del-sistema' ? 'El teléfono no tiene PIN ni biometría: configura uno para proteger MACA.' : '');
    setLocked(false);
  }, []);

  useEffect(() => {
    if (!lockSupported) return;
    void requestUnlock();
    // The screen locks again after five minutes in the background.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') backgroundSince.current = Date.now();
      if (state === 'active' && backgroundSince.current !== null && Date.now() - backgroundSince.current > LOCK_AFTER_MS) {
        setLocked(true);
        void requestUnlock();
      }
    });
    return () => subscription.remove();
  }, [requestUnlock]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    acquireSingleTabLock((acquired) => setTabState(acquired ? 'activa' : 'bloqueada'));
    void (async () => {
      const [sw, persisted] = await Promise.all([registerServiceWorker(), requestPersistence()]);
      setWeb({ sw, persisted, standalone: isStandalone(), ios: isIos() });
    })();
  }, []);

  const refresh = useCallback(async (current: Session) => {
    const records = await current.store.listRecords();
    const live = records.filter((record) => record.entity === 'quote' && !record.deleted);
    setQuotes(live);
    setCounts({
      pending: (await current.store.listPending()).length,
      failed: (await current.store.listFailed()).length,
      conflicts: (await current.store.listConflicts()).length,
    });
    return live.length;
  }, []);

  const adopt = useCallback(
    async (next: Session) => {
      sessionRef.current = next;
      setSession(next);
      setReminder(await rescheduleReminders(await refresh(next)));
    },
    [refresh],
  );

  useEffect(() => {
    if (tabState !== 'activa') return;
    void (async () => {
      const opened = await openPlatformStore();
      // A new database (fresh install or lost key) never reuses an old credential: link again.
      if (opened.freshDatabase) await clearCredential(opened.store);
      if (opened.notice) setMessage(opened.notice);
      await adopt(await startSession(opened.store));
    })();
  }, [tabState, adopt]);

  const run = useCallback(
    async (work: (current: Session) => Promise<void>) => {
      const current = sessionRef.current;
      if (!current) return;
      try {
        setMessage('');
        await work(current);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : String(error));
      } finally {
        await refresh(current);
      }
    },
    [refresh],
  );

  const syncing = useRef(false);
  const sync = useCallback(async () => {
    // Concurrent triggers (timer, foreground, a fresh change) share one run, as in PlanearIA.
    if (syncing.current) return;
    syncing.current = true;
    try {
      await run(async (current) => {
        const result = await current.engine.sync();
        setReport(result);
        if (result.state === 'revoked') {
          await clearCredential(current.store);
          await adopt(await startSession(current.store));
          setMessage('Este dispositivo fue revocado: se borraron sus datos locales.');
          return;
        }
        if (result.state === 'needs_password') setMessage('La sesión caducó: escribe tu contraseña. Tus pendientes se conservan.');
        // Reminders are recomputed only when the sync changed something, not on every poll.
        if (result.pushed + result.pulled + result.gone > 0) {
          setReminder(await rescheduleReminders((await current.store.listRecords()).filter((record) => record.entity === 'quote' && !record.deleted).length));
        }
      });
    } finally {
      syncing.current = false;
    }
  }, [run, adopt]);

  // A local change is uploaded right away (debounced), so the other device sees it on its next poll.
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncSoon = useCallback(() => {
    if (!sessionRef.current?.linkedCode) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => void sync(), CHANGE_DEBOUNCE_MS);
  }, [sync]);

  const change = useCallback(
    async (work: (current: Session) => Promise<unknown>) => {
      await run(async (current) => void (await work(current)));
      syncSoon();
    },
    [run, syncSoon],
  );

  useEffect(() => {
    if (!session?.linkedCode) return;
    // Cadence adopted from PlanearIA: short polling only while the app is in the foreground, plus
    // a sync when it returns to the foreground or the connection comes back. Incremental pulls by
    // cursor keep each poll at a few D1 rows, so this stays far below the free daily limits.
    const visible = () => (Platform.OS === 'web' ? document.visibilityState === 'visible' : AppState.currentState === 'active');
    const timer = setInterval(() => {
      if (visible()) void sync();
    }, POLL_INTERVAL_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void sync();
    });
    const online = () => void sync();
    const onVisibility = () => {
      if (visible()) void sync();
    };
    if (Platform.OS === 'web') {
      window.addEventListener('online', online);
      document.addEventListener('visibilitychange', onVisibility);
    }
    return () => {
      clearInterval(timer);
      subscription.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('online', online);
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }, [session, sync]);

  const linking = useRef(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const link = async () => {
    // A second tap while linking is ignored; on the device tests a double tap created two devices.
    if (linking.current) return;
    linking.current = true;
    setLinkBusy(true);
    try {
      await run(async (current) => {
        if (!FIREBASE_API_KEY) throw new Error('Falta EXPO_PUBLIC_FIREBASE_API_KEY en la compilación del spike.');
        const idToken = await signInWithPassword(FIREBASE_API_KEY, email.trim(), password);
        const deviceId = await current.store.getMeta('deviceId');
        const expired = report?.state === 'needs_password' && deviceId !== null;
        // One random id per installation, saved before the request: a retry after a lost response
        // gets the same device back instead of leaving an orphan one on the server.
        let installId = await current.store.getMeta('installId');
        if (!installId) {
          installId = Crypto.randomUUID();
          await current.store.setMeta({ installId });
        }
        // An expired device keeps its outbox and its code: only the credential rotates.
        const linked = await linkDevice(API_BASE, idToken, { relinkDeviceId: expired ? deviceId : undefined, installId });
        setPassword('');
        if (!expired) {
          // Local-mode data is fictitious and never synchronized: a first link starts from a clean store.
          await current.store.wipe();
        }
        await saveCredential(current.store, linked.credential);
        await current.store.setMeta({
          installId,
          deviceId: linked.deviceId,
          deviceCode: linked.deviceCode,
          syncState: null,
          ...(expired ? {} : { [META.epoch]: linked.epoch, [META.folioServerHigh]: String(linked.folioHighWater) }),
        });
        const next = await startSession(current.store);
        await adopt(next);
        setReport(await next.engine.sync());
      });
    } finally {
      linking.current = false;
      setLinkBusy(false);
    }
  };

  if (tabState === 'bloqueada') {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>MACA está abierta en otra pestaña</Text>
        <Text>Para no mezclar cambios sin sincronizar, usa la otra pestaña o ciérrala y recarga esta.</Text>
      </View>
    );
  }

  if (locked) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>MACA está bloqueada</Text>
        <Pressable style={styles.button} onPress={() => void requestUnlock()}>
          <Text style={styles.buttonText}>Desbloquear</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <StatusBar style="auto" />
      <Text style={styles.title}>MACA · spike del ADR #88</Text>
      <Text style={styles.note}>Datos ficticios. No es la aplicación de producción.</Text>
      <Text style={styles.note}>Almacenamiento: {storageLabel}</Text>
      {lockNote !== '' && <Text style={styles.warning}>{lockNote}</Text>}

      {web && (
        <View style={styles.card}>
          <Text style={styles.heading}>Navegador</Text>
          <Text>Service worker: {web.sw}</Text>
          <Text>Almacenamiento persistente: {web.persisted === null ? 'no disponible' : web.persisted ? 'concedido' : 'no concedido'}</Text>
          <Text>Modo pantalla de inicio: {web.standalone ? 'sí' : 'no'}</Text>
          {web.ios && !web.standalone && (
            <Text style={styles.warning}>
              En iPhone, agrega esta página a la pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí: solo así se conserva lo que guardas sin conexión.
            </Text>
          )}
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.heading}>Dispositivo</Text>
        {session?.linkedCode && report?.state !== 'needs_password' ? (
          <>
            <Text>Vinculado como {session.linkedCode}.</Text>
            <Pressable style={styles.button} onPress={() => void sync()}>
              <Text style={styles.buttonText}>Sincronizar ahora</Text>
            </Pressable>
          </>
        ) : (
          <>
            {!session?.linkedCode && (
              <Text style={styles.warning}>Modo local sin vincular: lo que captures se queda solo en este dispositivo y se borra al vincular.</Text>
            )}
            <TextInput style={styles.input} placeholder="Correo de la cuenta de desarrollo" autoCapitalize="none" value={email} onChangeText={setEmail} />
            <TextInput style={styles.input} placeholder="Contraseña" secureTextEntry value={password} onChangeText={setPassword} />
            <Pressable style={[styles.button, linkBusy && styles.busy]} disabled={linkBusy} onPress={() => void link()}>
              <Text style={styles.buttonText}>{linkBusy ? 'Vinculando…' : session?.linkedCode ? 'Volver a vincular' : 'Vincular'}</Text>
            </Pressable>
          </>
        )}
        <Text>
          Pendientes: {counts.pending} · No se pudieron sincronizar: {counts.failed} · Conflictos: {counts.conflicts}
        </Text>
        {report && <Text>Última sincronización: {report.state} (enviadas {report.pushed}, recibidas {report.pulled})</Text>}
        {reminder !== '' && <Text>Avisos: {reminder}</Text>}
        {message !== '' && <Text style={styles.warning}>{message}</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Cotizaciones ficticias</Text>
        <Pressable
          style={styles.button}
          onPress={() => void change((current) => current.engine.create('quote', Crypto.randomUUID(), { totalCents: 100000, note: 'Cotización ficticia' }))}
        >
          <Text style={styles.buttonText}>Nueva cotización</Text>
        </Pressable>
        {quotes.map((quote) => (
          <View key={quote.id} style={styles.row}>
            <Text style={styles.rowText}>
              {quote.id.slice(0, 8)} · ${(Number(quote.fields.totalCents) / 100).toFixed(2)} · rev. {quote.revision}
            </Text>
            <Pressable
              style={styles.small}
              onPress={() => void change((current) => current.engine.update('quote', quote.id, { totalCents: Number(quote.fields.totalCents) + 10000 }))}
            >
              <Text style={styles.buttonText}>+$100</Text>
            </Pressable>
            <Pressable style={styles.small} onPress={() => void change((current) => current.engine.remove('quote', quote.id))}>
              <Text style={styles.buttonText}>Borrar</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Diagnóstico</Text>
        <Pressable
          style={styles.button}
          onPress={() =>
            void (async () => {
              const disposers: Array<() => Promise<void>> = [];
              const results = await runContractSuite(async () => {
                const scratch = await openScratchStore();
                disposers.push(scratch.dispose);
                return scratch.store;
              });
              for (const dispose of disposers) await dispose().catch(() => undefined);
              setContract(results);
            })()
          }
        >
          <Text style={styles.buttonText}>Correr la suite de contrato del almacenamiento</Text>
        </Pressable>
        {contract && (
          <Text>
            Suite de contrato: {contract.filter((result) => result.ok).length}/{contract.length} pasan
            {contract.filter((result) => !result.ok).map((result) => `\n✗ ${result.name}: ${result.error}`).join('')}
          </Text>
        )}
        {Platform.OS !== 'web' && (
          <Pressable style={styles.button} onPress={() => void rescheduleReminders(Math.max(quotes.length, 1), 15).then(setReminder)}>
            <Text style={styles.buttonText}>Programar un aviso de prueba en 15 s</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Explicit light surface: without it, Android's dark theme left dark text on a dark background.
  screen: { flex: 1, backgroundColor: '#ffffff' },
  container: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center', backgroundColor: '#ffffff' },
  centered: { flex: 1, padding: 24, justifyContent: 'center', gap: 12, backgroundColor: '#ffffff' },
  title: { fontSize: 20, fontWeight: '700' },
  note: { color: '#6b4c5a' },
  card: { borderWidth: 1, borderColor: '#d9c7cf', borderRadius: 8, padding: 12, gap: 8 },
  heading: { fontSize: 16, fontWeight: '600' },
  warning: { color: '#8a4b00' },
  input: { borderWidth: 1, borderColor: '#b9a3ad', borderRadius: 6, padding: 8 },
  button: { backgroundColor: '#7a3b5e', borderRadius: 6, padding: 10, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontWeight: '600' },
  busy: { opacity: 0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowText: { flex: 1 },
  small: { backgroundColor: '#7a3b5e', borderRadius: 6, paddingVertical: 6, paddingHorizontal: 10 },
});
