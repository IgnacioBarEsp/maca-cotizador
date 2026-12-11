// Session of the app: one tab on the web, the encrypted store, the lock, the device link and the sync cadence.
// The flow comes from the spike client (ADR-001 evidence) with the product additions: passphrase on the web,
// inactivity lock on both platforms and the account `uid` kept for authorship (10-data-model §2).
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { LocalWriteScopeError, META, SyncEngine, type SyncReport } from '../../../shared/src/protocol/engine';
import { floristError } from './floristError';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { pendingImages, rejectedPhotos, uploadQueued, type ImageTransport } from '../catalog/images';
import { readCatalog, type CatalogDeps } from '../catalog/repository';
import { readOrders, STORE_SALE_META } from '../order/repository';
import { createReminderController, planReminders, type ReminderStatus } from '../order/notifications';
import { readQuotes } from '../quote/repository';
import { lockSupported, unlock } from '../platform/lock';
import { orderNotificationPlatform, specialDateNotificationPlatform } from '../platform/notifications';
import { phonePreferences } from '../platform/preferences';
import type { DevicePreferences } from '../platform/preferences-store';
import { phoneSpecialDates } from '../platform/specialDates';
import { DEFAULT_SPECIAL_DATES, MAX_SPECIAL_DATES, type SpecialDate } from '../specialDates/dates';
import { createSpecialDateReminderController, planSpecialDateReminders } from '../specialDates/notifications';
import { forgetLocalData, openPlatformStore, passphraseExists, usesPassphrase, verifyPassphrase } from '../platform/store';
import { cleanShareCache } from '../platform/share';
import { clearCredential, readCredential, saveCredential } from '../platform/vault';
import { HttpTransport, UnlinkedTransport } from '../sync/http-transport';
import { linkDevice, signInWithPassword } from '../sync/identity';
import { acquireSingleTabLock, isIos, isStandalone, registerServiceWorker, requestPersistence } from '../web/web-platform';
import type { EntityName } from '../../../shared/src/protocol/types';
import {
  countUnsent, describeUnsent, discardParkedWork, EMAIL_META, finishSwitch, maskEmail, planLink, readLocalLink, readParked, summarizeUnsent,
  switchAccount, switchWarning, tokenEmail, tokenUid, UID_META,
} from './accountLink';
import { dismissRecovered, readRecovered } from '../sync/recovered';
import { acceptedWhileUnsent, acceptedWhileUnsentNotice } from '../quote/unsentWatch';
import { runSessionAction } from './session-action';
import { LEGACY_REMINDERS_META, saveSessionPreferences } from './sessionPreferences';

// On the web the Worker serves the app, so the API is on the same origin.
const API_BASE = Platform.OS === 'web' ? '' : (process.env.EXPO_PUBLIC_API_URL ?? '');
const FIREBASE_API_KEY = process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '';
const LOCAL_IDENTITY = { deviceId: 'local', deviceCode: 'L0' };
export const LOCAL_AUTHOR = 'local';
const updateReminders = createReminderController(orderNotificationPlatform);
const updateSpecialDateReminders = createSpecialDateReminderController(specialDateNotificationPlatform);
const LOCK_AFTER_MS = 5 * 60 * 1000;
// 12 s polling while active, a sync on returning to the foreground, and a debounced push after a change.
const POLL_INTERVAL_MS = 12_000;
const CHANGE_DEBOUNCE_MS = 400;

export interface Session {
  /** Identity of these local data. A lock or credential renewal keeps the same scope. */
  dataScope: string;
  store: RecordStore;
  engine: SyncEngine;
  linkedCode: string | null;
  renewCredential?: (renew: () => Promise<string>) => Promise<void>;
  author: string;
  /** Uploads and downloads bouquet photos; null in the unlinked local mode. */
  images: ImageTransport | null;
}

export type Phase = 'cargando' | 'otra-pestaña' | 'frase' | 'bloqueada' | 'lista';

export interface WebInfo {
  persisted: boolean | null;
  standalone: boolean;
  ios: boolean;
  serviceWorker: string;
}

/** Signs in to the account and returns its token. */
async function signIn(email: string, password: string): Promise<string> {
  if (!FIREBASE_API_KEY) throw new Error('No pude abrir tu cuenta en esta versión. Pide ayuda para actualizar MACA.');
  return signInWithPassword(FIREBASE_API_KEY, email.trim(), password);
}

/** The credential vault of this platform, as the account switch uses it. */
const switchVault = (store: RecordStore) => ({
  clearCredential: () => clearCredential(store),
  saveCredential: (credential: string) => saveCredential(store, credential),
});

async function startSession(store: RecordStore, dataScope = Crypto.randomUUID()): Promise<Session> {
  // An account switch cut by a crash or a closed app carries on from its mark before anything reads the store (#262).
  // If it still cannot finish, the mark stays and the next opening tries again; nothing unsent is erased meanwhile.
  await finishSwitch(store, switchVault(store)).catch(() => undefined);
  const local = await readLocalLink(store, readCredential);
  const newId = () => Crypto.randomUUID();
  if (local.kind !== 'local') {
    const { deviceId, deviceCode } = local;
    // Without its credential the device keeps its account and its outbox: it asks for the password (#262).
    let deviceCredential: string | null = local.kind === 'linked' ? local.credential : null;
    if (local.kind === 'needs-password') await store.setMeta({ [META.syncState]: 'needs_password' });
    const transport = new HttpTransport(API_BASE, () => deviceCredential);
    const author = (await store.getMeta(UID_META)) ?? LOCAL_AUTHOR;
    const engine = new SyncEngine(store, transport, { deviceId, deviceCode }, newId);
    return {
      dataScope, store, engine, linkedCode: deviceCode, author, images: transport,
      renewCredential: (renew) => engine.renewCredential(async () => { deviceCredential = await renew(); }),
    };
  }
  return { dataScope, store, engine: new SyncEngine(store, new UnlinkedTransport(), LOCAL_IDENTITY, newId), linkedCode: null, author: LOCAL_AUTHOR, images: null };
}

async function readSessionSnapshot(session: Session) {
  const { store, engine } = session;
  const [records, rejectedPhotoKeys, lastPullAt, ordersEnabled, outbox, photos, failed, conflicts, storeSales] = await Promise.all([
    store.listRecords(), rejectedPhotos(store), store.getMeta(META.lastPullAt), engine.ordersEnabled(),
    store.listPending(), pendingImages(store), store.listFailed(), store.listConflicts(), store.getMeta(STORE_SALE_META),
  ]);
  // Work of other accounts kept aside on this phone (P-13). Whoever holds the phone has not proved it is that account,
  // so the screen gets only how much waits and a masked e-mail: no folios, names nor full address (#262, Codex).
  const recovered = await readRecovered(store);
  const parked = (await readParked(store)).map(({ uid, email, parkedAt, summary }) => ({
    uid, account: maskEmail(email), canSignIn: email !== null, parkedAt, unsent: describeUnsent(summary),
  }));
  return {
    session, catalog: readCatalog(records), quoteData: readQuotes(records), orderData: readOrders(records, outbox, storeSales),
    rejectedPhotoKeys, lastPullAt, ordersEnabled, pending: outbox.length + photos, failed, conflicts, parked, recovered,
  };
}

export function useSession() {
  const [phase, setPhase] = useState<Phase>('cargando');
  const [passphraseIsNew, setPassphraseIsNew] = useState(false);
  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof readSessionSnapshot>> | null>(null);
  const session = snapshot?.session ?? null;
  const [reminderStatus, setReminderStatus] = useState<ReminderStatus>('off');
  const [specialDateReminderStatus, setSpecialDateReminderStatus] = useState<ReminderStatus>('off');
  const preferences = useSyncExternalStore(phonePreferences.subscribe, phonePreferences.getSnapshot, phonePreferences.getSnapshot);
  const specialDates = useSyncExternalStore(phoneSpecialDates.subscribe, phoneSpecialDates.getSnapshot, phoneSpecialDates.getSnapshot);
  const [report, setReport] = useState<SyncReport | null>(null);
  const [web, setWeb] = useState<WebInfo | null>(null);
  const [message, setMessage] = useState('');
  const [lockNote, setLockNote] = useState('');
  const [busy, setBusy] = useState(false);
  /**
   * Unsent work of the previous account when another account signs in (#262, P-13): the florist chooses what to do. Only
   * how much waits and a masked e-mail: the account signing in has not proved it is the previous one (#262, Codex).
   */
  const [switchPrompt, setSwitchPrompt] = useState<{ account: string | null; needsEmail: boolean; unsent: string } | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const reminderVersion = useRef(0);
  const specialDateReminderVersion = useRef(0);
  const requestReminderPermission = useRef(false);
  const requestSpecialDatePermission = useRef(false);
  const lastActivity = useRef(Date.now());

  const refreshSpecialDateReminders = useCallback(async () => {
    if (!specialDateNotificationPlatform.supported) return;
    const version = ++specialDateReminderVersion.current;
    try {
      const loaded = await phoneSpecialDates.load();
      if (specialDateReminderVersion.current !== version) return;
      // Until the saved schedule is known, leave the phone's pending notices alone.
      if (!loaded) {
        setSpecialDateReminderStatus('error');
        return;
      }
      const state = phoneSpecialDates.getSnapshot();
      const request = state.enabled && requestSpecialDatePermission.current;
      if (request) requestSpecialDatePermission.current = false;
      const now = new Date();
      const plan = state.enabled ? planSpecialDateReminders(state.dates, now) : [];
      const keepDelivered = state.enabled ? planSpecialDateReminders(state.dates, now, true) : [];
      const status = await updateSpecialDateReminders(state.enabled, plan, request, keepDelivered);
      if (specialDateReminderVersion.current === version) setSpecialDateReminderStatus(status);
    } catch {
      if (specialDateReminderVersion.current === version) setSpecialDateReminderStatus('error');
    }
  }, []);

  const refreshReminders = useCallback(async (current: Session) => {
    if (!orderNotificationPlatform.supported) return;
    const version = ++reminderVersion.current;
    try {
      const enabled = phonePreferences.getSnapshot().reminders && Boolean(current.linkedCode);
      const book = enabled && current.linkedCode ? readOrders(await current.store.listRecords()) : null;
      if (sessionRef.current !== current || reminderVersion.current !== version) return;
      const request = enabled && requestReminderPermission.current;
      if (request) requestReminderPermission.current = false;
      const now = new Date();
      const future = book ? planReminders(book.orders, book.shifts, now) : [];
      const presented = book ? planReminders(book.orders, book.shifts, now, true) : [];
      const status = await updateReminders(enabled, future, request, presented);
      if (sessionRef.current === current && reminderVersion.current === version) {
        setReminderStatus(status);
      }
    } catch {
      if (sessionRef.current === current && reminderVersion.current === version) setReminderStatus('error');
    }
  }, []);

  const refresh = useCallback(async (current: Session) => {
    const loaded = await readSessionSnapshot(current);
    if (sessionRef.current === current) setSnapshot(loaded);
  }, []);

  const adopt = useCallback(
    async (next: Session, previous = sessionRef.current): Promise<boolean> => {
      await Promise.all([
        phonePreferences.load(async () => Boolean(next.linkedCode && (await next.store.getMeta(LEGACY_REMINDERS_META)) === 'yes')),
        phoneSpecialDates.load(),
      ]);
      const loaded = await readSessionSnapshot(next);
      if (sessionRef.current !== previous) return false;
      sessionRef.current = next;
      // Publish the new identity and its data together, including when the store object stays the same.
      setSnapshot(loaded);
      void refreshReminders(next);
      void refreshSpecialDateReminders();
      return true;
    },
    [refreshReminders, refreshSpecialDateReminders],
  );

  const open = useCallback(
    async (passphrase?: string) => {
      void cleanShareCache().catch(() => {});
      const opened = await openPlatformStore(passphrase);
      // A new database (fresh install, lost key or new passphrase) never reuses an old credential: link again.
      if (opened.freshDatabase) await clearCredential(opened.store);
      if (opened.notice) setMessage(opened.notice);
      await adopt(await startSession(opened.store));
    },
    [adopt],
  );

  // System lock on the phone: at start and after five minutes in the background.
  const requestUnlock = useCallback(async () => {
    const result = await unlock();
    if (result === 'cancelado') return;
    setLockNote(result === 'sin-bloqueo-del-sistema' ? 'El teléfono no tiene PIN ni biometría: configura uno para proteger MACA.' : '');
    lastActivity.current = Date.now();
    setPhase('lista');
  }, []);

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      if (usesPassphrase) {
        await Promise.all([phonePreferences.load(), phoneSpecialDates.load()]);
        setPassphraseIsNew(!(await passphraseExists()));
        if (!cancelled) setPhase('frase');
        return;
      }
      await open();
      if (cancelled) return;
      if (lockSupported) {
        setPhase('bloqueada');
        await requestUnlock();
      } else {
        setPhase('lista');
      }
    };
    if (Platform.OS === 'web') {
      acquireSingleTabLock((acquired) => {
        if (!acquired) setPhase('otra-pestaña');
        else void start().catch((error: unknown) => setMessage(floristError(error, 'No pude abrir MACA. Vuelve a intentarlo.')));
      });
      void (async () => {
        const [serviceWorker, persisted] = await Promise.all([registerServiceWorker(), requestPersistence()]);
        if (!cancelled) setWeb({ serviceWorker, persisted, standalone: isStandalone(), ios: isIos() });
      })();
    } else {
      void start().catch((error: unknown) => setMessage(floristError(error, 'No pude abrir MACA. Vuelve a intentarlo.')));
    }
    return () => {
      cancelled = true;
    };
  }, [open, requestUnlock]);

  const submitPassphrase = useCallback(
    async (passphrase: string) => {
      setBusy(true);
      setMessage('');
      try {
        if (sessionRef.current) await verifyPassphrase(passphrase);
        else await open(passphrase);
        lastActivity.current = Date.now();
        setPassphraseIsNew(false);
        setPhase('lista');
      } catch (error) {
        setMessage(floristError(error, 'No pude abrir con esa clave. Revísala y vuelve a intentar.'));
      } finally {
        setBusy(false);
      }
    },
    [open],
  );

  const forgetPassphrase = useCallback(async () => {
    const open = sessionRef.current;
    sessionRef.current = null;
    setSnapshot(null);
    try {
      await open?.engine.retire();
      await updateReminders(false, []);
      await cleanShareCache(true).catch(() => {});
      await forgetLocalData(open?.store);
      setPassphraseIsNew(true);
      setMessage('Se borró lo de este navegador. Crea una clave nueva y vuelve a entrar con tu cuenta.');
    } catch {
      setMessage('No pude borrar lo guardado aquí. Cierra las otras ventanas de MACA y recarga la página.');
    }
    setPhase('frase');
  }, []);

  // Lock after five minutes away from the app on both platforms; on the web also after five minutes without a click or
  // a key, because a browser tab can stay open on a shared computer. The phone has its own screen timeout, so it does
  // not count touches (review M2). The lock covers the screens without unmounting them: unsaved edits survive.
  useEffect(() => {
    if (phase !== 'lista') return;
    const lock = () => setPhase(usesPassphrase ? 'frase' : 'bloqueada');
    const touch = () => {
      lastActivity.current = Date.now();
    };
    touch();
    const idleTimer = Platform.OS === 'web'
      ? setInterval(() => {
          if (Date.now() - lastActivity.current > LOCK_AFTER_MS) lock();
        }, 15_000)
      : null;
    let backgroundSince: number | null = null;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') backgroundSince = Date.now();
      else if (backgroundSince !== null && Date.now() - backgroundSince > LOCK_AFTER_MS) {
        lock();
        if (!usesPassphrase) void requestUnlock();
      } else touch();
    });
    if (Platform.OS === 'web') {
      window.addEventListener('pointerdown', touch);
      window.addEventListener('keydown', touch);
    }
    return () => {
      if (idleTimer) clearInterval(idleTimer);
      subscription.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('pointerdown', touch);
        window.removeEventListener('keydown', touch);
      }
    };
  }, [phase, requestUnlock]);

  const run = useCallback(
    async (work: (current: Session) => Promise<void>, { background = false, dataScope }: { background?: boolean; dataScope?: string } = {}): Promise<boolean> => {
      const current = sessionRef.current;
      if (dataScope !== undefined && dataScope !== current?.dataScope) throw new LocalWriteScopeError();
      if (!current) return false;
      // A background sync keeps the last message, so an error of the florist's own save stays visible.
      if (!background) setMessage('');
      const result = await runSessionAction(() => work(current), () => refresh(current));
      if (dataScope !== undefined && dataScope !== sessionRef.current?.dataScope) throw new LocalWriteScopeError();
      if (!result.ok) {
        if (result.error instanceof LocalWriteScopeError) {
          if (dataScope !== undefined) throw result.error;
          return false;
        }
        setMessage(floristError(result.error));
      } else if (!result.refreshed) {
        setMessage((message) => message || 'No pude actualizar lo que ves. Vuelve a entrar a la pantalla.');
      }
      return result.ok;
    },
    [refresh],
  );

  const syncing = useRef(false);
  /** The sync under way, photos included: an account switch waits for it before it decides what is unsent (#262). */
  const syncRun = useRef<Promise<void> | null>(null);
  const linking = useRef(false);
  const sync = useCallback(async () => {
    // Concurrent triggers (timer, foreground, a fresh change) share one run; none starts while an account signs in.
    if (syncing.current || linking.current) return;
    syncing.current = true;
    let finished = () => {};
    syncRun.current = new Promise<void>((resolve) => { finished = resolve; });
    try {
      await run(async (current) => {
        const result = await current.engine.sync();
        if (sessionRef.current !== current) return;
        if (result.state === 'synced') void refreshReminders(current);
        if (result.state === 'synced') {
          const accepted = await acceptedWhileUnsent(current.store);
          if (accepted.length > 0 && sessionRef.current === current) setMessage(acceptedWhileUnsentNotice(accepted));
        }
        // Photos travel apart from the records: after the records sync, the queued photos are uploaded.
        if (current.images && result.state === 'synced') await uploadQueued(current.store, current.images);
        setReport(result);
        if (result.state === 'revoked') {
          // The engine already wiped the local data; the credential goes too.
          await cleanShareCache(true).catch(() => {});
          if (sessionRef.current !== current) return;
          await clearCredential(current.store);
          if (!(await adopt(await startSession(current.store), current))) return;
          await updateReminders(false, []);
          setMessage('Este teléfono se desconectó de tu cuenta y se borró lo guardado en él.');
          return;
        }
        if (result.state === 'needs_password') setMessage('Escribe otra vez tu contraseña en «Tu cuenta y este teléfono». Lo pendiente se conserva.');
        if (result.state === 'update_required') setMessage('Hay una versión nueva de MACA: actualiza la app para seguir guardando en tu cuenta.');
      }, { background: true });
    } finally {
      syncing.current = false;
      syncRun.current = null;
      finished();
    }
  }, [run, adopt, refreshReminders]);

  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncSoon = useCallback(() => {
    if (!sessionRef.current?.linkedCode) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => void sync(), CHANGE_DEBOUNCE_MS);
  }, [sync]);

  /** Runs a catalog write with the session dependencies, then refreshes and schedules a push. */
  const change = useCallback(
    async <T>(work: (deps: CatalogDeps) => Promise<T>, dataScope?: string): Promise<T | null> => {
      let result: T | null = null;
      const ok = await run(async (current) => {
        current.engine.assertWritable();
        result = await work({ store: current.store, engine: current.engine, author: current.author, now: () => new Date().toISOString(), newId: () => Crypto.randomUUID() });
        if (dataScope !== undefined) current.engine.assertWritable();
      }, { dataScope });
      if (ok) {
        syncSoon();
        if (sessionRef.current) void refreshReminders(sessionRef.current);
      }
      return ok ? result : null;
    },
    [run, syncSoon, refreshReminders],
  );

  useEffect(() => {
    if (!session || !specialDateNotificationPlatform.supported) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshSpecialDateReminders();
    });
    return () => subscription.remove();
  }, [session, refreshSpecialDateReminders]);

  useEffect(() => {
    if (!session?.linkedCode || phase === 'otra-pestaña' || phase === 'cargando') return;
    const visible = () => (Platform.OS === 'web' ? document.visibilityState === 'visible' : AppState.currentState === 'active');
    void sync();
    const timer = setInterval(() => {
      if (visible()) void sync();
    }, POLL_INTERVAL_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void cleanShareCache().catch(() => {});
        void refreshReminders(session);
        void sync();
      }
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
  }, [session, phase, sync, refreshReminders]);

  const link = useCallback(
    async (email: string, password: string, { keepUnsent = false }: { keepUnsent?: boolean } = {}): Promise<boolean> => {
      // A second tap while linking is ignored; on the spike device tests a double tap created two devices.
      if (linking.current) return false;
      linking.current = true;
      setBusy(true);
      try {
        return await run(async (current) => {
          current.engine.assertWritable();
          const idToken = await signIn(email, password);
          const deviceId = await current.store.getMeta('deviceId');
          // One random id per installation, saved before the request: a retry after a lost response
          // gets the same device back instead of leaving an orphan one on the server.
          let installId = await current.store.getMeta('installId');
          if (!installId) {
            installId = Crypto.randomUUID();
            await current.store.setMeta({ installId });
          }
          const signedInUid = tokenUid(idToken);
          const accountEmail = tokenEmail(idToken) ?? email.trim();
          const planNow = async () => planLink({
            deviceId,
            syncState: await current.store.getMeta(META.syncState),
            canRenew: Boolean(current.renewCredential),
            storedUid: await current.store.getMeta(UID_META),
            signedInUid,
            unsent: await countUnsent(current.store),
            keepUnsent,
            parkedUids: (await readParked(current.store)).map((entry) => entry.uid),
          });
          // Renew on the same engine so neither a sync with the old credential nor a new queue can race it. The same
          // account keeps its data, so nothing has to stop first.
          const first = await planNow();
          if (first.kind === 'renew' && current.renewCredential) {
            setSwitchPrompt(null);
            await current.renewCredential(async () => {
              const linked = await linkDevice(API_BASE, idToken, { relinkDeviceId: first.deviceId, installId });
              if (sessionRef.current !== current) throw new LocalWriteScopeError();
              current.engine.assertWritable();
              await saveCredential(current.store, linked.credential);
              await current.store.setMeta({ [EMAIL_META]: accountEmail });
              return linked.credential;
            });
            syncSoon();
            return;
          }
          // Another account: writes, the sync and the photo upload stop before anything decides what is unsent, so no
          // change, conflict or photo arrives after the count and is left out of the copy (#262, Codex).
          await current.engine.retire();
          await syncRun.current;
          let dataScope = current.dataScope;
          try {
            if (sessionRef.current !== current) throw new LocalWriteScopeError();
            const plan = await planNow();
            if (plan.kind === 'confirm-switch') {
              // Nothing is linked or erased: the florist goes back to the previous account or keeps its work aside.
              const previous = await current.store.getMeta(EMAIL_META);
              setSwitchPrompt({ account: maskEmail(previous), needsEmail: previous === null, unsent: describeUnsent(await summarizeUnsent(current.store)) });
              throw new Error(switchWarning(plan.unsent));
            }
            setSwitchPrompt(null);
            if (plan.kind === 'renew') throw new Error('No pude volver a abrir tu cuenta. Vuelve a intentarlo.');
            // This account's own work kept aside earlier goes back to its device, so the server accepts it as that device's.
            const waiting = plan.restore ? (await readParked(current.store)).find((entry) => entry.uid === signedInUid) : undefined;
            const linked = await linkDevice(API_BASE, idToken, waiting ? { relinkDeviceId: waiting.deviceId, installId } : { installId });
            if (sessionRef.current !== current) throw new LocalWriteScopeError();
            if (waiting && linked.deviceId !== waiting.deviceId) throw new Error('No pude volver a abrir el teléfono de esa cuenta. Lo que no se envió sigue aquí.');
            // Local-mode data are fictitious and never synchronized: a first link starts from a clean store. Another
            // account's unsent work is never erased here: it is kept aside first, and the switch survives a cut (#262).
            dataScope = Crypto.randomUUID();
            await switchAccount(current.store, {
              park: plan.park,
              enteringUid: signedInUid,
              restore: Boolean(waiting),
              credential: linked.credential,
              deviceMeta: {
                installId,
                deviceId: linked.deviceId,
                deviceCode: linked.deviceCode,
                [UID_META]: linked.uid,
                [META.epoch]: linked.epoch,
                [META.folioServerHigh]: String(linked.folioHighWater),
                [EMAIL_META]: accountEmail,
              },
            }, { ...switchVault(current.store), newId: () => Crypto.randomUUID(), now: () => new Date().toISOString() });
          } catch (error) {
            if (sessionRef.current === current) await adopt(await startSession(current.store, dataScope), current);
            throw error;
          }
          const next = await startSession(current.store, dataScope);
          if (!(await adopt(next, current))) throw new LocalWriteScopeError();
          syncSoon();
        });
      } finally {
        linking.current = false;
        setBusy(false);
      }
    },
    [run, adopt, syncSoon],
  );

  /** Goes back to the account whose work waits on this phone, with its password (P-13): its e-mail stays hidden. */
  const returnToPrevious = useCallback(async (password: string, typedEmail = '') => {
    const current = sessionRef.current;
    const email = current ? await current.store.getMeta(EMAIL_META) : null;
    return link(email ?? typedEmail, password);
  }, [link]);

  /** Signs in as the account of some parked work, which restores it to its outbox (P-13). */
  const signInParked = useCallback(async (uid: string, password: string) => {
    const current = sessionRef.current;
    const email = current ? (await readParked(current.store)).find((entry) => entry.uid === uid)?.email : null;
    if (!email) return false;
    return link(email, password);
  }, [link]);

  /**
   * Erases one account's parked work, only after that account's password proves it is the owner (#262, Codex). The
   * florist confirmed it first in the house window.
   */
  const discardParked = useCallback(async (uid: string, password: string) => {
    if (linking.current) return false;
    return run(async (current) => {
      const email = (await readParked(current.store)).find((entry) => entry.uid === uid)?.email;
      if (!email) throw new Error('No pude comprobar de quién es esto. No se borró nada.');
      const idToken = await signIn(email, password);
      if (tokenUid(idToken) !== uid) throw new Error('Esa contraseña es de otra cuenta. No se borró nada.');
      await discardParkedWork(current.store, uid);
    });
  }, [run]);

  const discardFailed = useCallback((opId: string) => run((current) => current.engine.discardFailed(opId)), [run]);
  const dismissConflict = useCallback((opId: string) => run((current) => current.store.clearConflict(opId)), [run]);
  const savePhonePreferences = useCallback((patch: Partial<DevicePreferences>) => saveSessionPreferences(
    patch, phonePreferences, sessionRef.current, orderNotificationPlatform.supported, async (current, enabled) => {
      if (sessionRef.current !== current) return;
      requestReminderPermission.current = enabled;
      await refreshReminders(current);
    },
  ), [refreshReminders]);

  const toggleSpecialDates = useCallback(async (enabled: boolean) => {
    await phoneSpecialDates.save((current) => ({ ...current, enabled }));
    if (specialDateNotificationPlatform.supported) {
      requestSpecialDatePermission.current = enabled;
      await refreshSpecialDateReminders();
    }
  }, [refreshSpecialDateReminders]);

  const saveSpecialDate = useCallback(async (input: { id?: string; name: string; month: number; day: number }) => {
    await phoneSpecialDates.save((current) => {
      const existing = input.id ? current.dates.find((item) => item.id === input.id) : undefined;
      if (existing) {
        return {
          ...current,
          dates: current.dates.map((item) => item.id === input.id
            ? { ...item, name: input.name, month: input.month, day: input.day }
            : item),
        };
      }
      const nextDate: SpecialDate = {
        id: input.id ?? Crypto.randomUUID(),
        name: input.name,
        month: input.month,
        day: input.day,
        custom: true,
      };
      return { ...current, dates: [...current.dates, nextDate].slice(0, MAX_SPECIAL_DATES) };
    });
    await refreshSpecialDateReminders();
  }, [refreshSpecialDateReminders]);

  const removeSpecialDate = useCallback(async (id: string) => {
    await phoneSpecialDates.save((current) => ({
      ...current,
      dates: current.dates.filter((item) => item.id !== id),
    }));
    await refreshSpecialDateReminders();
  }, [refreshSpecialDateReminders]);

  const restoreSpecialDates = useCallback(async () => {
    await phoneSpecialDates.save((current) => {
      const custom = current.dates.filter((item) => item.custom && !DEFAULT_SPECIAL_DATES.some((base) => base.id === item.id));
      return { ...current, dates: [...DEFAULT_SPECIAL_DATES, ...custom].slice(0, MAX_SPECIAL_DATES) };
    });
    await refreshSpecialDateReminders();
  }, [refreshSpecialDateReminders]);

  return {
    phase,
    passphraseIsNew,
    session,
    catalog: snapshot?.catalog ?? null,
    quoteData: snapshot?.quoteData ?? null,
    orderData: snapshot?.orderData ?? null,
    ordersEnabled: snapshot?.ordersEnabled ?? false,
    lastPullAt: snapshot?.lastPullAt ?? null,
    reminderStatus,
    preferences,
    remindersSupported: orderNotificationPlatform.supported,
    remindersAvailable: orderNotificationPlatform.supported && Boolean(session?.linkedCode),
    savePhonePreferences,
    specialDates,
    specialDateReminderStatus,
    specialDatesSupported: specialDateNotificationPlatform.supported,
    toggleSpecialDates,
    saveSpecialDate,
    removeSpecialDate,
    restoreSpecialDates,
    pending: snapshot?.pending ?? 0,
    rejectedPhotoKeys: snapshot?.rejectedPhotoKeys ?? new Set<string>(),
    failed: snapshot?.failed ?? [],
    conflicts: snapshot?.conflicts ?? [],
    report,
    web,
    message,
    lockNote,
    busy,
    switchPrompt,
    clearSwitchPrompt: () => setSwitchPrompt(null),
    returnToPrevious,
    signInParked,
    parked: snapshot?.parked ?? [],
    recovered: snapshot?.recovered ?? [],
    dismissRecovered: (entity: EntityName, id: string) => run((current) => dismissRecovered(current.store, entity, id)),
    discardParked,
    setMessage,
    submitPassphrase,
    forgetPassphrase,
    requestUnlock,
    sync,
    link,
    change,
    discardFailed,
    dismissConflict,
  };
}

export type SessionApi = ReturnType<typeof useSession>;
