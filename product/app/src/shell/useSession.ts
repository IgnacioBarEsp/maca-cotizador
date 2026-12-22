// Session of the app: one tab on the web, the encrypted store, the lock, the device link and the sync cadence.
// The flow comes from the spike client (ADR-001 evidence) with the product additions: passphrase on the web,
// inactivity lock on both platforms and the account `uid` kept for authorship (10-data-model §2).
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { erasingNotices, LocalWriteScopeError, META, SyncEngine, type SyncReport } from '../../../shared/src/protocol/engine';
import { floristError } from './floristError';
import { DeliveryRefusedError, hasDeliveryRetries, readDeliveryQuestions, rebaseDeliveryConflicts, type DeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import type { RecordStore } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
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
import { saveSpecialDateBack, withoutSpecialDate, withSpecialDate, type SpecialDate } from '../specialDates/dates';
import { createSpecialDateReminderController, planSpecialDateReminders } from '../specialDates/notifications';
import { entryPolicy117, UPDATE_REQUIRED_117 } from './entryPolicy117';
import { forgetLocalData, openPlatformStore, passphraseExists, readMaxSecurity, usesPassphrase, verifyPassphrase, writeMaxSecurity } from '../platform/store';
import { cleanShareCache } from '../platform/share';
import { clearCredential, readCredential, saveCredential } from '../platform/vault';
import { HttpTransport, UnlinkedTransport } from '../sync/http-transport';
import { passwordField, type PasswordChange } from '../ui/passwordForm';
import { networkStatus } from '../ui/useSavingSummary';
import { FIRST_TIP_META, WELCOME_META, welcomeFromMeta, welcomeIsOpen, type WelcomeState } from './firstRun';
import {
  AccountClient, changePassword, deleteFirebaseAccount, deleteServerAccount, DeviceRevokedError, linkDevice, MaterialMergeError, REQUEST_SENT, REQUEST_WAITS, requestAccess, RESET_SENT, sendPasswordReset as sendResetLink, signInWithPassword, SignUpError, SinAccesoError, signUpWithPassword,
} from '../sync/identity';
import { can, permissionFor, type AccountAction, type AccountEntry, type AccountProfileInput, type MyAccount } from '../../../shared/src/domain/accounts';
import type {
  MaterialMergeConfirmRequest117, MaterialMergeListResponse117, MaterialMergePreviewRequest117,
  MaterialMergePreviewResponse117, MaterialMergeResultResponse117, MaterialMergeUndoRequest117,
} from '../../../shared/src/domain/material-merge-api117';
import type {
  ClientProfileJoinRequest117,
  ClientProfileKeepSeparateRequest117,
  ClientProfileProjectionResponse117,
  ClientProfileResultResponse117,
  ClientProfileSplitRequest117,
  ClientProfileUndoRequest117,
} from '../../../shared/src/domain/client-profiles-api117';
import type {
  RetentionActionRequest118,
  RetentionMutationResponse118,
  RetentionPolicyRequest118,
  RetentionProjectionResponse118,
  RetentionUndoRequest118,
} from '../../../shared/src/domain/retention-api118';
import {
  CLIENT_PROFILES_JOURNAL_KEY117,
  type ClientProfilesJournal117,
  type ClientProfilesPort117,
  type ClientProfilesScope117,
} from '../quote/clientTypes117';
import { acquireSingleTabLock, isIos, isStandalone, registerServiceWorker, requestPersistence } from '../web/web-platform';
import type { EntityName } from '../../../shared/src/protocol/types';
import {
  countUnsent, describeUnsent, discardParkedWork, EMAIL_META, finishSwitch, maskEmail, onlyLost, planLink, readLocalLink, readParked, summarizeUnsent,
  switchAccount, switchWarning, localWarning, carryLocalWork, describeCarry, CARRY_REVOKED, carryRefused, dropCarried, sendCarriedWork, tokenEmail, tokenUid, UID_META,
} from './accountLink';
import { dismissRecovered, hideRecovered, readRecovered, showHiddenRecovered } from '../sync/recovered';
import { acceptedWhileUnsent, acceptedWhileUnsentNotice } from '../quote/unsentWatch';
import { messageAfter, REFRESH_FAILED, runSessionAction } from './session-action';
import { LEGACY_REMINDERS_META, saveSessionPreferences } from './sessionPreferences';
import { localDate } from '../../../shared/src/domain/quote';
import { createLastPullStore, deliveryRetryDue, remindersNeedReplan, syncChangedView, type ReminderPlan } from './syncRefresh';
import { clearDeferredPaymentIntents117 } from '../order/deferredPayment117';

function nativeApiBase(value: string | undefined): string | null {
  if (!value || /[\s\\?#]/.test(value)) return null;
  const secure = /^https:\/\/[^/@]+(?:\/|$)/.test(value);
  const loopback = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/|$)/.test(value);
  if (!secure && !(loopback && __DEV__)) return null;
  try {
    new URL(value);
    return value;
  } catch {
    return null;
  }
}

const policy117 = entryPolicy117(
  process.env.EXPO_PUBLIC_WORKSHOP_ID,
  process.env.EXPO_PUBLIC_ENTRY_WORKSHOP,
  process.env.EXPO_PUBLIC_GUEST_WORKSHOP,
);
const connected117 = policy117 !== null;
// On the web the Worker serves the app, so the API is on the same origin.
const API_BASE = Platform.OS === 'web' ? '' : nativeApiBase(process.env.EXPO_PUBLIC_API_URL);
const ACCOUNT_UNAVAILABLE = 'No pude abrir tu cuenta en esta versión. Pide ayuda para actualizar MACA.';

/** Marcas locales (sin credenciales) de las cuentas vinculadas por taller en este navegador. */
export const LINKED_ACCOUNT_MARK_KEY117 = 'maca-cuenta-vinculada-117';
const WORKSHOP117 = /^[a-z0-9][a-z0-9-]{0,63}$/;

function linkedWorkshop117(): string | null {
  const workshop = process.env.EXPO_PUBLIC_WORKSHOP_ID;
  return typeof workshop === 'string' && WORKSHOP117.test(workshop) ? workshop : null;
}

function cleanLinkedUid117(uid: unknown): string | null {
  const clean = typeof uid === 'string' ? uid.trim() : '';
  return clean !== '' && clean !== 'local' ? clean : null;
}

function readLinkedMarks117(): Record<string, string[]> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(LINKED_ACCOUNT_MARK_KEY117);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const marks: Record<string, string[]> = {};
    for (const [workshop, saved] of Object.entries(parsed as Record<string, unknown>)) {
      if (!WORKSHOP117.test(workshop)) continue;
      // La entrada local previa guardaba un único UID por taller; el formato nuevo admite varios.
      const values = typeof saved === 'string' ? [saved] : Array.isArray(saved) ? saved : [];
      const uids: string[] = [];
      for (const value of values) {
        const uid = cleanLinkedUid117(value);
        if (uid && !uids.includes(uid)) uids.push(uid);
      }
      if (uids.length > 0) marks[workshop] = uids;
    }
    return marks;
  } catch {
    return {};
  }
}

function writeLinkedMarks117(marks: Record<string, string[]>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const clean: Record<string, string[]> = {};
    for (const [workshop, uids] of Object.entries(marks)) {
      if (!WORKSHOP117.test(workshop)) continue;
      const unique = [...new Set(uids.map(cleanLinkedUid117).filter((uid): uid is string => uid !== null))];
      if (unique.length > 0) clean[workshop] = unique;
    }
    if (Object.keys(clean).length === 0) localStorage.removeItem(LINKED_ACCOUNT_MARK_KEY117);
    else localStorage.setItem(LINKED_ACCOUNT_MARK_KEY117, JSON.stringify(clean));
  } catch {
    // Sin almacenamiento local no se puede recordar el vínculo; nunca se guardan credenciales aquí.
  }
}

/** Solo tras un vínculo real (o la metadata de un dispositivo ya vinculado), por UID y taller. */
export function rememberLinkedAccount117(uid: string | null | undefined, workshop = linkedWorkshop117()): void {
  const clean = cleanLinkedUid117(uid);
  if (!clean || !workshop) return;
  const marks = readLinkedMarks117();
  const saved = marks[workshop] ?? [];
  if (saved.includes(clean)) return;
  writeLinkedMarks117({ ...marks, [workshop]: [...saved, clean] });
}

export function linkedAccountAllowed117(uid: string | null | undefined, workshop = linkedWorkshop117()): boolean {
  const clean = cleanLinkedUid117(uid);
  if (!clean || !workshop) return false;
  return readLinkedMarks117()[workshop]?.includes(clean) === true;
}

/** Al borrar la cuenta se limpia su marca local; nunca toca la de otra cuenta. */
export function forgetLinkedAccount117(uid?: string | null, workshop = linkedWorkshop117()): void {
  if (!workshop) return;
  const marks = readLinkedMarks117();
  const clean = typeof uid === 'string' ? uid.trim() : '';
  let changed = false;
  if (clean !== '') {
    for (const [savedWorkshop, savedUids] of Object.entries(marks)) {
      const remaining = savedUids.filter((savedUid) => savedUid !== clean);
      if (remaining.length === savedUids.length) continue;
      changed = true;
      if (remaining.length === 0) delete marks[savedWorkshop];
      else marks[savedWorkshop] = remaining;
    }
  } else if (workshop in marks) {
    delete marks[workshop];
    changed = true;
  }
  if (changed) writeLinkedMarks117(marks);
}

function requireApiBase(): string {
  if (API_BASE === null) throw new Error(ACCOUNT_UNAVAILABLE);
  return API_BASE;
}
const FIREBASE_API_KEY = process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '';
const LOCAL_IDENTITY = { deviceId: 'local', deviceCode: 'L0' };
export const LOCAL_AUTHOR = 'local';
const updateReminders = createReminderController(orderNotificationPlatform);
const updateSpecialDateReminders = createSpecialDateReminderController(specialDateNotificationPlatform);
const NOTICE_FAILED = 'No pude quitar ese aviso. Sigue en «Guardado».';
/** P-21: signing out keeps her unsent work aside on this phone, like a switch of account (P-13). */
export const SIGNED_OUT = 'Cerraste sesión. Lo que guardes ahora se queda solo en este teléfono.';
export const SIGNED_OUT_PARKED = 'Cerraste sesión. Lo que no se envió quedó apartado aquí; se envía cuando vuelvas a entrar.';
export const ACCOUNT_DELETED = 'Borraste tu cuenta. Este teléfono ya no entra con ella.';
/** How often an open app reads its account again, so a new role or permission shows without signing in again. */
const ACCOUNT_POLL_MS = 5 * 60 * 1000;
/** D-054: the account left MACA, not the phone: only its data went. */
export const ACCOUNT_REMOVED = 'Tu cuenta ya no tiene acceso a MACA y se borró lo suyo de este teléfono.';
export const ACCOUNT_REMOVED_ASIDE = ' Lo de otras cuentas sigue aquí, en «Sigue solo en este teléfono».';
/** #557 m4: the account was deleted (from another phone), not removed by an administrator: nothing to give back. */
export const ACCOUNT_DELETED_ELSEWHERE = 'Tu cuenta se borró. Puedes crear una nueva o seguir sin cuenta.';
// #557 n1 (re-revisión v3): sin modo sin cuenta (la web publicada, #592) no se ofrece «seguir sin cuenta».
export const ACCOUNT_DELETED_ELSEWHERE_NO_GUEST = 'Tu cuenta se borró. Puedes crear una nueva.';
const ACCOUNT_SCOPE_CHANGED = 'Tu cuenta o el taller cambió. Vuelve a intentarlo.';

export type SessionActionScope = {
  /** Identidad local de la sesión que inició la acción. */
  dataScope?: string;
  /** Comprueba que la sesión y el taller visibles siguen siendo los que pidieron la acción. */
  current?: () => boolean;
};

function actionScopeCurrent(current: Session, active: Session | null, scope?: SessionActionScope): boolean {
  return active === current
    && (scope?.dataScope === undefined || current.dataScope === scope.dataScope)
    && (scope?.current === undefined || scope.current());
}

/** Entrar from the entry with another account's parked work waiting: no workshop to go back to, nothing is discarded. */
export const OTHER_ACCOUNT_ENTRY = 'Para entrar con otra cuenta, vuelve a iniciar con la cuenta original. Lo pendiente se conserva.';
export function accountDeletedMessage117(policy: { allowGuest: boolean } | null): string {
  return policy !== null && !policy.allowGuest ? ACCOUNT_DELETED_ELSEWHERE_NO_GUEST : ACCOUNT_DELETED_ELSEWHERE;
}
/** D-054: the parked work of the account entering belonged to a device revoked meanwhile; it went, as D-053 says. */
export const ASIDE_REVOKED = 'Este teléfono se había desconectado de tu cuenta, así que se borró lo tuyo que seguía solo aquí. Ya entraste con tu cuenta.';
/** The e-mail saved with the parked work now opens another account (a deleted and created again account, Q1). */
export const SAVED_ACCOUNT_CHANGED = 'Esa cuenta ya no es la que dejó esto aquí.';
/** #174: the saved e-mail now opens another account (deleted and created again); its password is never changed from here. */
export const PASSWORD_OTHER_ACCOUNT = 'El correo guardado en este teléfono ya abre otra cuenta. Cierra sesión y vuelve a entrar. No se cambió nada.';
const LOCK_AFTER_MS = 5 * 60 * 1000;
// 12 s polling while active, a sync on returning to the foreground, and a debounced push after a change.
const POLL_INTERVAL_MS = 12_000;
const CHANGE_DEBOUNCE_MS = 400;

export interface MaterialMergesSession {
  preview(request: MaterialMergePreviewRequest117): Promise<MaterialMergePreviewResponse117>;
  confirm(request: MaterialMergeConfirmRequest117): Promise<MaterialMergeResultResponse117>;
  list(): Promise<MaterialMergeListResponse117>;
  undo(mergeOpId: string, request: MaterialMergeUndoRequest117): Promise<MaterialMergeResultResponse117>;
}

/** #651: guarded workshop-cleaning calls bound to the live linked session. */
export interface RetentionSession118 {
  projection(): Promise<RetentionProjectionResponse118>;
  setPolicy(request: RetentionPolicyRequest118): Promise<RetentionMutationResponse118>;
  action(request: RetentionActionRequest118): Promise<RetentionMutationResponse118>;
  undo(actionId: string, request: RetentionUndoRequest118): Promise<RetentionMutationResponse118>;
}

/** #651: read is open to every active account of the shop; every mutation requires a live administrator. */
export function createRetentionSession118(
  accounts: AccountClient,
  session: Session,
  guards: MaterialMergeSessionGuards,
): RetentionSession118 {
  const assertLinked = () => {
    if (!guards.isCurrent(session) || session.linkedCode === null) throw new LocalWriteScopeError();
  };
  const call = async <T>(work: () => Promise<T>, admin: boolean): Promise<T> => {
    assertLinked();
    if (admin && !guards.isAdmin(session)) {
      throw new Error('Solo una administradora puede cambiar la limpieza del taller.');
    }
    let result: T;
    try {
      result = await work();
    } catch (error) {
      if (!guards.isCurrent(session)) throw new LocalWriteScopeError();
      throw error;
    }
    if (!guards.isCurrent(session)) throw new LocalWriteScopeError();
    if (admin) guards.afterCommit(session);
    return result;
  };
  return {
    projection: () => call(() => accounts.retentionProjection(), false),
    setPolicy: (request) => call(() => accounts.updateRetentionPolicy(request), true),
    action: (request) => call(() => accounts.retentionAction(request), true),
    undo: (actionId, request) => call(() => accounts.undoRetentionAction(actionId, request), true),
  };
}

export interface MaterialMergeSessionGuards {
  isCurrent(current: Session): boolean;
  isAdmin(current: Session): boolean;
  afterCommit(current: Session): void;
}

/** #629: guards of the linked-session client-profile port; every await re-checks session, account, workshop and epoch. */
export interface ClientProfilesSessionGuards117 {
  isCurrent(current: Session): boolean;
  canWriteClients(current: Session): boolean;
  workshop(): string | null;
  uid?(current: Session): string | null;
  afterCommit(current: Session): void;
}

function staleClientProfiles117(): Error {
  return new LocalWriteScopeError();
}

/**
 * #629: binds AccountClient's additive client-profile methods to one linked session. Never lets a late response
 * from another account, data scope, workshop or epoch be published, and only allows calls with actual Clientes
 * rights (an active account of this session; clients need no extra permission beyond that).
 */
export function createClientProfilesSession117(
  accounts: AccountClient,
  session: Session,
  guards: ClientProfilesSessionGuards117,
): ClientProfilesPort117 {
  let scoped: ClientProfilesScope117 | null = null;
  const boundDataScope = session.dataScope;
  const live = (): void => {
    if (session.dataScope !== boundDataScope || !guards.isCurrent(session) || !guards.canWriteClients(session)) {
      throw staleClientProfiles117();
    }
  };
  const currentEpoch = async (): Promise<string | null> => {
    try {
      return await session.store.getMeta(META.epoch);
    } catch {
      return null;
    }
  };
  const expectedWorkshop = (): string | null => {
    const workshop = guards.workshop();
    return typeof workshop === 'string' && workshop !== '' ? workshop : null;
  };
  const liveUid = (): string | null => {
    const guarded = guards.uid?.(session);
    if (typeof guarded === 'string' && guarded !== '') return guarded;
    return session.author !== LOCAL_AUTHOR ? session.author : null;
  };
  const journalContext = async (requireWrite: boolean): Promise<{ uid: string; dataScope: string; workshop: string; epoch: string }> => {
    if (requireWrite) live();
    else if (session.dataScope !== boundDataScope || !guards.isCurrent(session) || session.linkedCode === null) throw staleClientProfiles117();
    const uid = liveUid();
    const workshop = expectedWorkshop();
    const epoch = await currentEpoch();
    if (session.dataScope !== boundDataScope || !guards.isCurrent(session) || session.linkedCode === null) throw staleClientProfiles117();
    if (requireWrite) live();
    if (!uid || !workshop || !epoch) throw staleClientProfiles117();
    if (guards.uid?.(session) !== undefined && guards.uid(session) !== null && guards.uid(session) !== uid) throw staleClientProfiles117();
    return { uid, dataScope: session.dataScope, workshop, epoch };
  };
  const cleanJournal = (raw: unknown, context: { workshop: string; epoch: string }): ClientProfilesJournal117 | null => {
    if (raw === null || typeof raw !== 'object') return null;
    const record = raw as { pending?: unknown; undo?: unknown };
    const pending = Array.isArray(record.pending)
      ? record.pending.filter((entry): entry is ClientProfilesJournal117['pending'][number] => {
          if (!entry || typeof entry !== 'object') return false;
          const item = entry as { key?: unknown; kind?: unknown; opId?: unknown; scope?: unknown };
          const scope = item.scope as { workshop?: unknown; epoch?: unknown } | null | undefined;
          return typeof item.key === 'string' && typeof item.opId === 'string'
            && (item.kind === 'join' || item.kind === 'keep_separate' || item.kind === 'split' || item.kind === 'undo')
            && scope?.workshop === context.workshop && scope?.epoch === context.epoch;
        }).map((entry) => ({ ...entry, scope: { workshop: entry.scope.workshop, epoch: entry.scope.epoch } }))
      : [];
    let undo: ClientProfilesJournal117['undo'] = null;
    if (record.undo && typeof record.undo === 'object') {
      const item = record.undo as NonNullable<ClientProfilesJournal117['undo']>;
      const scope = item.scope;
      if (typeof item.key === 'string' && typeof item.receipt?.opId === 'string'
        && (item.action === 'join' || item.action === 'keep_separate' || item.action === 'split')
        && scope?.workshop === context.workshop && scope?.epoch === context.epoch) {
        undo = { key: item.key, action: item.action, receipt: item.receipt, scope: { workshop: scope.workshop, epoch: scope.epoch }, message: item.message };
      }
    }
    return { pending, undo };
  };
  const checkResponseScope = (
    workshop: string,
    epoch: string,
    beforeEpoch: string | null,
    afterEpoch: string | null,
    expectedBefore: string | null,
    expectedAfter: string | null,
  ): void => {
    live();
    if (beforeEpoch !== afterEpoch) throw staleClientProfiles117();
    if (expectedBefore !== expectedAfter) throw staleClientProfiles117();
    if (expectedBefore !== null && workshop !== expectedBefore) throw staleClientProfiles117();
    if (beforeEpoch !== null && epoch !== beforeEpoch) throw staleClientProfiles117();
    if (typeof workshop !== 'string' || workshop === '' || typeof epoch !== 'string' || epoch === '') {
      throw staleClientProfiles117();
    }
  };
  const project = async (
    requestedEpoch: string | null,
    workshop: string,
    epoch: string,
    beforeEpoch: string | null,
    beforeWorkshop: string | null,
  ): Promise<ClientProfilesScope117> => {
    const afterEpoch = await currentEpoch();
    checkResponseScope(workshop, epoch, beforeEpoch, afterEpoch, beforeWorkshop, expectedWorkshop());
    if (requestedEpoch !== null && requestedEpoch !== epoch) throw staleClientProfiles117();
    scoped = { workshop, epoch };
    return scoped;
  };
  const mutate = async <T extends ClientProfileResultResponse117>(
    requestedEpoch: string,
    work: () => Promise<T>,
    matches: (receipt: ClientProfileResultResponse117['receipt']) => boolean,
  ): Promise<T> => {
    live();
    const beforeEpoch = await currentEpoch();
    const beforeWorkshop = expectedWorkshop();
    live();
    if (beforeEpoch !== null && beforeEpoch !== requestedEpoch) throw staleClientProfiles117();
    if (scoped !== null && (scoped.epoch !== requestedEpoch || (beforeWorkshop !== null && scoped.workshop !== beforeWorkshop))) {
      throw staleClientProfiles117();
    }
    let result: T;
    try {
      result = await work();
    } catch (error) {
      if (session.dataScope !== boundDataScope || !guards.isCurrent(session) || !guards.canWriteClients(session)) {
        throw staleClientProfiles117();
      }
      throw error;
    }
    live();
    const afterEpoch = await currentEpoch();
    live();
    const receipt = result?.receipt;
    if (receipt === null || typeof receipt !== 'object' || typeof receipt.workshop !== 'string' || typeof receipt.epoch !== 'string') {
      throw staleClientProfiles117();
    }
    if (receipt.epoch !== requestedEpoch) throw staleClientProfiles117();
    if (expectedWorkshop() !== beforeWorkshop) throw staleClientProfiles117();
    if (beforeWorkshop !== null && receipt.workshop !== beforeWorkshop) throw staleClientProfiles117();
    if (beforeEpoch !== afterEpoch) throw staleClientProfiles117();
    if (!matches(receipt)) throw new Error('La respuesta no coincide con la operación.');
    scoped = { workshop: receipt.workshop, epoch: receipt.epoch };
    guards.afterCommit(session);
    return result;
  };
  return {
    scope: () => {
      if (scoped === null) return null;
      try {
        live();
      } catch {
        return null;
      }
      const workshop = expectedWorkshop();
      if (workshop !== null && scoped.workshop !== workshop) return null;
      return { workshop: scoped.workshop, epoch: scoped.epoch };
    },
    clientProfileProjection: async () => {
      live();
      const beforeEpoch = await currentEpoch();
      const beforeWorkshop = expectedWorkshop();
      live();
      let result: ClientProfileProjectionResponse117;
      try {
        result = await accounts.clientProfileProjection();
      } catch (error) {
        if (!guards.isCurrent(session) || !guards.canWriteClients(session) || session.dataScope !== boundDataScope) {
          throw staleClientProfiles117();
        }
        throw error;
      }
      live();
      await project(null, result.workshop, result.epoch, beforeEpoch, beforeWorkshop);
      return result;
    },
    readClientProfilesJournal: async () => {
      try {
        const context = await journalContext(false);
        const raw = await session.store.getMeta(CLIENT_PROFILES_JOURNAL_KEY117);
        if (typeof raw !== 'string' || raw === '') return null;
        const afterEpoch = await currentEpoch();
        if (afterEpoch !== context.epoch || expectedWorkshop() !== context.workshop
          || session.dataScope !== boundDataScope || !guards.isCurrent(session) || liveUid() !== context.uid) return null;
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        const envelope = parsed as { v?: unknown; uid?: unknown; dataScope?: unknown; workshop?: unknown; epoch?: unknown };
        if (envelope.v !== 1 || envelope.uid !== context.uid
          || envelope.workshop !== context.workshop || envelope.epoch !== context.epoch) return null;
        return cleanJournal(parsed, context);
      } catch {
        return null;
      }
    },
    writeClientProfilesJournal: async (journal: ClientProfilesJournal117 | null) => {
      const context = await journalContext(true);
      const cleaned = journal ? cleanJournal(journal, context) : null;
      const stable = async (): Promise<void> => {
        const afterEpoch = await currentEpoch();
        if (afterEpoch !== context.epoch || expectedWorkshop() !== context.workshop
          || session.dataScope !== boundDataScope || !guards.isCurrent(session) || liveUid() !== context.uid) {
          throw staleClientProfiles117();
        }
      };
      await stable();
      if (!cleaned || (cleaned.pending.length === 0 && cleaned.undo === null)) {
        await session.store.setMeta({ [CLIENT_PROFILES_JOURNAL_KEY117]: null });
        return;
      }
      await session.store.setMeta({
        [CLIENT_PROFILES_JOURNAL_KEY117]: JSON.stringify({ v: 1, ...context, pending: cleaned.pending, undo: cleaned.undo }),
      });
    },
    join: (request: ClientProfileJoinRequest117) => mutate(
      request.epoch,
      () => accounts.join(request),
      (receipt) => receipt.reversal === null && receipt.action === 'join' && receipt.opId === request.opId,
    ),
    keepSeparate: (request: ClientProfileKeepSeparateRequest117) => mutate(
      request.epoch,
      () => accounts.keepSeparate(request),
      (receipt) => receipt.reversal === null && receipt.action === 'keep_separate' && receipt.opId === request.opId,
    ),
    split: (request: ClientProfileSplitRequest117) => mutate(
      request.epoch,
      () => accounts.split(request),
      (receipt) => receipt.reversal === null && receipt.action === 'split' && receipt.opId === request.opId,
    ),
    undo: (request: ClientProfileUndoRequest117) => mutate(
      request.epoch,
      () => accounts.undo(request),
      (receipt) => receipt.opId === request.opId && receipt.reversal?.opId === request.undoOpId,
    ),
  };
}

export interface Session {
  /** Identity of these local data. A lock or credential renewal keeps the same scope. */
  dataScope: string;
  store: RecordStore;
  engine: SyncEngine;
  linkedCode: string | null;
  renewCredential?: (renew: () => Promise<string>) => Promise<void>;
  hasCredential?: () => boolean;
  author: string;
  /** Uploads and downloads bouquet photos; null in the unlinked local mode. */
  images: ImageTransport | null;
  /** Who this device is and, for an administrator, the people of the shop (P-21); null in the local mode. */
  accounts: AccountClient | null;
}

/** #609: binds merge calls to one live session and one administrator's account. */
function createMaterialMergesSession(
  accounts: AccountClient,
  session: Session,
  guards: MaterialMergeSessionGuards,
): MaterialMergesSession {
  const assertLive = () => {
    if (!guards.isCurrent(session)) throw new LocalWriteScopeError();
    if (!guards.isAdmin(session)) {
      throw new MaterialMergeError({
        error: 'not_allowed',
        reason: 'not_admin',
        message: 'Solo una administradora puede fusionar fichas de flores e insumos.',
      }, 0);
    }
  };
  const call = async <T>(work: () => Promise<T>): Promise<T> => {
    assertLive();
    let result: T;
    try {
      result = await work();
    } catch (error) {
      // An old account's failure never surfaces in the session that replaced it.
      if (!guards.isCurrent(session)) throw new LocalWriteScopeError();
      throw error;
    }
    if (!guards.isCurrent(session)) throw new LocalWriteScopeError();
    return result;
  };
  const commit = async (work: () => Promise<MaterialMergeResultResponse117>): Promise<MaterialMergeResultResponse117> => {
    const result = await call(work);
    guards.afterCommit(session);
    return result;
  };
  return {
    preview: (request) => call(() => accounts.previewMaterialMerge(request)),
    confirm: (request) => commit(() => accounts.confirmMaterialMerge(request)),
    list: () => call(() => accounts.listMaterialMerges()),
    undo: (mergeOpId, request) => commit(() => accounts.undoMaterialMerge(mergeOpId, request)),
  };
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
  if (!FIREBASE_API_KEY) throw new Error(ACCOUNT_UNAVAILABLE);
  return signInWithPassword(FIREBASE_API_KEY, email.trim(), password);
}

async function signUp(email: string, password: string): Promise<string> {
  if (!FIREBASE_API_KEY) throw new Error('No pude crear tu cuenta en esta versión. Pide ayuda para actualizar MACA.');
  return signUpWithPassword(FIREBASE_API_KEY, email.trim(), password);
}

/** The credential vault of this platform, as the account switch uses it. */
const switchVault = (store: RecordStore) => ({
  clearCredential: () => clearCredential(store),
  saveCredential: (credential: string) => saveCredential(store, credential),
});

async function startSession(
  store: RecordStore,
  dataScope = Crypto.randomUUID(),
): Promise<Session> {
  // An account switch cut by a crash or a closed app carries on from its mark before anything reads the store (#262).
  // If it still cannot finish, the mark stays and the next opening tries again; nothing unsent is erased meanwhile.
  let switchFinished = false;
  try {
    await finishSwitch(store, switchVault(store));
    switchFinished = true;
  } catch (error) {
    if (connected117) throw error;
  }
  if (
    switchFinished &&
    (await store.getMeta('deviceId')) === null &&
    (await store.getMeta('deviceCode')) === null
  ) {
    await store.restoreGuest?.();
  }
  const local = await readLocalLink(store, readCredential);
  const newId = () => Crypto.randomUUID();
  if (local.kind !== 'local') {
    const { deviceId, deviceCode } = local;
    // Without its credential the device keeps its account and its outbox: it asks for the password (#262).
    let deviceCredential: string | null = local.kind === 'linked' ? local.credential : null;
    if (local.kind === 'needs-password') await store.setMeta({ [META.syncState]: 'needs_password' });
    const author = (await store.getMeta(UID_META)) ?? LOCAL_AUTHOR;
    if (author !== LOCAL_AUTHOR) rememberLinkedAccount117(author);
    if (API_BASE === null) {
      const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId, deviceCode }, newId);
      return { dataScope, store, engine, linkedCode: deviceCode, author, images: null, accounts: null };
    }
    const transport = new HttpTransport(API_BASE, () => deviceCredential);
    const engine = new SyncEngine(store, transport, { deviceId, deviceCode }, newId);
    const accounts = new AccountClient(API_BASE, () => deviceCredential);
    const session: Session = {
      dataScope, store, engine, linkedCode: deviceCode, author, images: transport, accounts,
      hasCredential: () => Boolean(deviceCredential),
      renewCredential: (renew) => engine.renewCredential(async () => { deviceCredential = await renew(); }),
    };
    return session;
  }
  return { dataScope, store, engine: new SyncEngine(store, new UnlinkedTransport(), LOCAL_IDENTITY, newId), linkedCode: null, author: LOCAL_AUTHOR, images: null, accounts: null };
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
  // P-11 (#95): what the other phone left on the same shift or zone, for its sheet to ask.
  const deliveryQuestions = await readDeliveryQuestions(store);
  // A phone linked before #262 never saved the account's e-mail: that row asks for it (revisión nube 262b, M1).
  const parked = (await readParked(store)).map(({ uid, email, parkedAt, summary }) => ({
    uid, account: maskEmail(email), needsEmail: email === null, parkedAt, unsent: describeUnsent(summary),
    // Only what a restore took waits: the row says «verlo», not «enviarlo» (rerevisión 2 de 262b, m4).
    onlyLost: onlyLost(summary),
  }));
  const pending = outbox.length + photos;
  return {
    session, catalog: readCatalog(records), quoteData: readQuotes(records), orderData: readOrders(records, outbox, storeSales),
    rejectedPhotoKeys, lastPullAt, ordersEnabled, pending, failed, conflicts, parked, recovered, deliveryQuestions,
    // Conteo conservador para avisos de cuenta: todo lo que aún puede perderse o quedar apartado.
    accountPending: pending + failed.length + conflicts.length,
    erasingFailed: erasingNotices({ records, pending: outbox, failed, conflicts }),
  };
}

const NOTHING_ERASED: ReadonlyMap<string, Fields> = new Map();
const NO_QUESTIONS: DeliveryQuestion[] = [];

export function useSession() {
  const [phase, setPhase] = useState<Phase>('cargando');
  const [passphraseIsNew, setPassphraseIsNew] = useState(false);
  // «Máxima seguridad» (P-30): off by default; on, the key or the phone lock at start and after five minutes.
  const [maxSecurity, setMaxSecurityState] = useState(false);
  const maxSecurityRef = useRef(false);
  const rememberMaxSecurity = useCallback((on: boolean) => {
    maxSecurityRef.current = on;
    setMaxSecurityState(on);
  }, []);
  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof readSessionSnapshot>> | null>(null);
  const session = snapshot?.session ?? null;
  const [reminderStatus, setReminderStatus] = useState<ReminderStatus>('off');
  const [specialDateReminderStatus, setSpecialDateReminderStatus] = useState<ReminderStatus>('off');
  const preferences = useSyncExternalStore(phonePreferences.subscribe, phonePreferences.getSnapshot, phonePreferences.getSnapshot);
  const specialDates = useSyncExternalStore(phoneSpecialDates.subscribe, phoneSpecialDates.getSnapshot, phoneSpecialDates.getSnapshot);
  const [reportState, setReportState] = useState<{ session: Session; report: SyncReport } | null>(null);
  // Only a report produced by the session on screen can hold or explain it; an old report must not shadow a new account.
  const report = reportState?.session === session ? reportState.report : null;
  // The report the screens show, read by the poll to tell a quiet pass from one that changed something (#233).
  const shownReport = useRef<SyncReport | null>(null);
  const [lastPull] = useState(createLastPullStore);
  // M6: the bar reads the browser's network while it draws (`savingInput`); this redraws it when the network changes.
  useSyncExternalStore(networkStatus.subscribe, networkStatus.getSnapshot, networkStatus.getSnapshot);
  const [web, setWeb] = useState<WebInfo | null>(null);
  const [message, setMessage] = useState('');
  // Astra R2 (A): a write whose view could not be read again leaves the screens out of date. This is a state of the
  // session, not of a notice: leaving the screen or clearing the notice never hides it; only a read that works does.
  const [viewStale, setViewStale] = useState(false);
  const [lockNote, setLockNote] = useState('');
  const [busy, setBusy] = useState(false);
  /** A good outcome of «Cuenta» (request sent, signed out), shown apart from the error message. */
  const [accountNote, setAccountNote] = useState('');
  /** This device's account (P-21): role, permissions and, for an administrator, how many requests wait. */
  const [account, setAccount] = useState<MyAccount | null>(null);
  const [accountScope, setAccountScope] = useState<string | null>(null);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [profileState, setProfileState] = useState<{ scope: string; status: 'loading' | 'ready' | 'offline' | 'unavailable' } | null>(null);
  const accountEpoch = useRef(0);
  const accountActionFailure = useRef('');
  const [people, setPeople] = useState<AccountEntry[] | null>(null);
  /** La cuenta quedó en «Sin acceso»: la pantalla explicativa reemplaza la app hasta «Cerrar sesión» o borrarla. */
  const [sinAcceso, setSinAcceso] = useState(false);
  /** Cuenta que estaba vinculada cuando perdió el acceso: prueba de identidad para borrarla con su contraseña. */
  const [sinAccesoAccount, setSinAccesoAccount] = useState<{ email: string; uid: string } | null>(null);
  /** Identidad Firebase del intento de entrada en curso, para reconocer su propio SinAccesoError. */
  const sinAccesoAttempt = useRef<{ email: string; uid: string } | null>(null);
  // #137 (P-32): el welcome se guarda aquí para poder volver a mostrarlo tras borrar la cuenta.
  const [welcome, setWelcome] = useState<WelcomeState | null>(null);
  const [welcomeReplay, setWelcomeReplay] = useState(false);
  /** #562: al repetir la bienvenida desde Ayuda, al terminar se vuelve a Ayuda y no a las pestañas. */
  const [welcomeReturn, setWelcomeReturn] = useState<'help' | null>(null);
  /**
   * Unsent work of the previous account when another account signs in (#262, P-13): the florist chooses what to do. Only
   * how much waits and a masked e-mail: the account signing in has not proved it is the previous one (#262, Codex).
   */
  const [switchPrompt, setSwitchPrompt] = useState<{ account: string | null; needsEmail: boolean; unsent: string } | null>(null);
  /** What a sign-in would erase on a phone without an account, until she chooses (P-40, #374). */
  const [localPrompt, setLocalPrompt] = useState<{ unsent: string; carried: string; left: string; canCarry: boolean } | null>(null);
  const sessionRef = useRef<Session | null>(null);
  // #609: the account response and the session that proved it travel together; an old response never authorizes a new session.
  const accountRef = useRef<MyAccount | null>(null);
  const accountOwnerRef = useRef<Session | null>(null);
  const syncRef = useRef<(() => Promise<void>) | null>(null);
  const mergeGuards = useRef<MaterialMergeSessionGuards | null>(null);
  if (mergeGuards.current === null) {
    mergeGuards.current = {
      isCurrent: (current) => sessionRef.current === current,
      isAdmin: (current) => {
        const me = accountRef.current;
        return current.linkedCode !== null && current.accounts !== null &&
          accountOwnerRef.current === current && me !== null && me.uid === current.author && me.role === 'admin';
      },
      afterCommit: (current) => {
        if (sessionRef.current === current) void syncRef.current?.();
      },
    };
  }
  const materialMerges = useMemo(
    () => session?.accounts ? createMaterialMergesSession(session.accounts, session, mergeGuards.current!) : null,
    [session],
  );
  const retention = useMemo(
    () => session?.accounts && session.linkedCode !== null
      ? createRetentionSession118(session.accounts, session, mergeGuards.current!)
      : null,
    [session],
  );
  const clientProfiles = useMemo(
    () => session?.accounts && session.linkedCode !== null
      ? createClientProfilesSession117(session.accounts, session, {
          isCurrent: (current) => sessionRef.current === current,
          canWriteClients: (current) => {
            const me = accountRef.current;
            return current.linkedCode !== null && current.accounts !== null &&
              accountOwnerRef.current === current && me !== null && me.uid === current.author &&
              can(me, permissionFor('client'));
          },
          workshop: () => linkedWorkshop117(),
          uid: (current) => {
            const me = accountRef.current;
            return current.linkedCode !== null && current.accounts !== null &&
              accountOwnerRef.current === current && me !== null && me.uid === current.author ? me.uid : null;
          },
          afterCommit: (current) => {
            if (sessionRef.current === current) void syncRef.current?.();
          },
        })
      : null,
    [session],
  );
  const reminderVersion = useRef(0);
  // Shop day and time of the last order reminder plan: a quiet poll plans again when the day changes or the clock
  // goes back (#233).
  const reminderPlan = useRef<ReminderPlan | null>(null);
  // Each read of the session data gets a ticket; only the newest one is published, so a slow older read can't hide
  // a newer order. `refreshPending` stays set until a read is published, so a failed read is retried (#233).
  const refreshTicket = useRef(0);
  const refreshPending = useRef(false);
  const refreshFailedShown = useRef(false);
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

  const planRemindersOnce = useCallback(async (current: Session) => {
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
        // A failed plan leaves the plan unset, so the next poll tries again.
        reminderPlan.current = status === 'error' ? null : { day: localDate(now), at: now.getTime() };
        setReminderStatus(status);
      }
    } catch {
      if (sessionRef.current === current && reminderVersion.current === version) {
        reminderPlan.current = null;
        setReminderStatus('error');
      }
    }
  }, []);

  // One plan runs at a time and at most one waits behind it, for the newest session: a burst of saves and polls
  // plans twice, not once per call. The waiting plan reads the orders when it starts, so it sees every change (#233).
  const reminderRun = useRef<Promise<void> | null>(null);
  const reminderWaiting = useRef<Session | null>(null);
  const refreshReminders = useCallback((current: Session): Promise<void> => {
    if (!orderNotificationPlatform.supported) return Promise.resolve();
    if (reminderRun.current) {
      reminderWaiting.current = current;
      return reminderRun.current;
    }
    const loop = async () => {
      try {
        for (let next: Session | null = current; next; next = reminderWaiting.current) {
          reminderWaiting.current = null;
          await planRemindersOnce(next);
        }
      } finally {
        // Cleared in the same step that finds nothing waiting, so no call can slip in between and be lost.
        reminderRun.current = null;
      }
    };
    reminderRun.current = loop();
    return reminderRun.current;
  }, [planRemindersOnce]);

  const refresh = useCallback(async (current: Session) => {
    if (sessionRef.current !== current) return;
    try {
      current.engine.assertWritable();
    } catch {
      return;
    }
    const ticket = ++refreshTicket.current;
    refreshPending.current = true;
    const outdated = () => {
      if (sessionRef.current !== current || refreshTicket.current !== ticket) return true;
      try {
        current.engine.assertWritable();
        return false;
      } catch {
        return true;
      }
    };
    if (outdated()) return;
    let loaded: Awaited<ReturnType<typeof readSessionSnapshot>>;
    try {
      loaded = await readSessionSnapshot(current);
    } catch (error) {
      // An out-of-date read that fails says nothing about what the screen shows: the newer read decides.
      if (outdated()) return;
      throw error;
    }
    // A newer read is on its way, or the session changed: this one is already out of date.
    if (outdated()) return;
    setSnapshot(loaded);
    lastPull.set(loaded.lastPullAt);
    refreshPending.current = false;
    setViewStale(false);
  }, [lastPull]);

  const adopt = useCallback(
    async (next: Session, previous = sessionRef.current): Promise<boolean> => {
      await Promise.all([
        phonePreferences.load(async () => Boolean(next.linkedCode && (await next.store.getMeta(LEGACY_REMINDERS_META)) === 'yes')),
        phoneSpecialDates.load(),
      ]);
      const loaded = await readSessionSnapshot(next);
      // #594: the durable hold belongs to this exact device/session; read it before publishing so the entry blocks the
      // workshop on reload (even offline) until a complete compatible sync or another account takes over.
      const held = await next.engine.heldUpdateRequiredReport117();
      if (sessionRef.current !== previous) return false;
      sessionRef.current = next;
      setWelcomeReturn(null);
      // The first sync of a new identity always redraws, and no older read may replace this one.
      shownReport.current = null;
      refreshTicket.current += 1;
      refreshPending.current = false;
      setViewStale(false);
      accountRef.current = null;
      accountOwnerRef.current = null;
      setAccount(null);
      setPeople(null);
      // Publish the new identity and its data together, including when the store object stays the same.
      // Publish the report and the new identity's data together: no render mounts the workshop before the hold.
      setReportState(held ? { session: next, report: held } : null);
      setSnapshot(loaded);
      lastPull.set(loaded.lastPullAt);
      void refreshReminders(next);
      void refreshSpecialDateReminders();
      return true;
    },
    [refreshReminders, refreshSpecialDateReminders, lastPull],
  );

  const invalidateSession = useCallback((current: Session) => {
    if (sessionRef.current === current) {
      sessionRef.current = null;
      ++refreshTicket.current;
      refreshPending.current = false;
      setReportState(null);
      setSnapshot(null);
      setPhase('cargando');
      setMessage('No pude abrir la cuenta. Vuelve a abrir MACA.');
    }
  }, []);

  const replaceSession = useCallback(
    async (current: Session, dataScope?: ReturnType<typeof Crypto.randomUUID>): Promise<boolean> => {
      try {
        return await adopt(await startSession(current.store, dataScope), current);
      } catch {
        invalidateSession(current);
        throw new Error('No pude abrir la cuenta. Vuelve a abrir MACA.');
      }
    },
    [adopt, invalidateSession],
  );

  const open = useCallback(
    async (passphrase?: string) => {
      void cleanShareCache().catch(() => {});
      const opened = await openPlatformStore(passphrase);
      // A new database (fresh install, lost key or new passphrase) never reuses an old credential: link again.
      // Without a linked device nothing of an account belongs here: this also ends a disconnection that was interrupted
      // after the local data went and before the credential and the shared images did (#222).
      if (opened.freshDatabase || !(await opened.store.getMeta('deviceId'))) {
        await clearCredential(opened.store);
        await cleanShareCache(true).catch(() => {});
      }
      if (opened.notice) setMessage(opened.notice);
      await adopt(await startSession(opened.store));
      return opened.freshDatabase;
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
        // A browser that already has a key keeps «Máxima seguridad» on; a new one opens straight away.
        if (await passphraseExists()) {
          rememberMaxSecurity(true);
          setPassphraseIsNew(false);
          if (!cancelled) setPhase('frase');
          return;
        }
        await open();
        if (!cancelled) setPhase('lista');
        return;
      }
      const fresh = await open();
      if (cancelled) return;
      const on = await readMaxSecurity(fresh);
      rememberMaxSecurity(on);
      if (cancelled) return;
      if (lockSupported && on) {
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
  }, [open, requestUnlock, rememberMaxSecurity]);

  const submitPassphrase = useCallback(
    async (passphrase: string) => {
      setBusy(true);
      setMessage('');
      try {
        if (sessionRef.current) {
          // Review M1 of #337: with no passphrase left (turned off in another window) nothing is created from the lock
          // screen; the state is read again and MACA opens as the option now says.
          if (!(await verifyPassphrase(passphrase)) && !(await passphraseExists())) {
            rememberMaxSecurity(false);
            setMessage('Se quitó la clave en otra ventana: MACA abre sin clave.');
          }
        } else await open(passphrase);
        lastActivity.current = Date.now();
        setPassphraseIsNew(false);
        if (!sessionRef.current || (await passphraseExists())) rememberMaxSecurity(true);
        setPhase('lista');
      } catch (error) {
        setMessage(floristError(error, 'No pude abrir con esa clave. Revísala y vuelve a intentar.'));
      } finally {
        setBusy(false);
      }
    },
    [open, rememberMaxSecurity],
  );

  /**
   * Turns «Máxima seguridad» on or off without touching the data: on the web the same data key is wrapped by the new
   * passphrase or handed back to this browser; on the phone the system lock is asked first. Throws a florist's message.
   */
  const setMaxSecurity = useCallback(async (on: boolean, passphrase = '') => {
    if (on === maxSecurityRef.current) return;
    if (!usesPassphrase) {
      const result = await unlock();
      if (result === 'cancelado') throw new Error('No se cambió: no se confirmó el bloqueo del teléfono.');
      if (on && result === 'sin-bloqueo-del-sistema') throw new Error('El teléfono no tiene PIN ni huella. Configura uno y vuelve a intentarlo.');
    }
    await writeMaxSecurity(on, passphrase);
    lastActivity.current = Date.now();
    rememberMaxSecurity(on);
  }, [rememberMaxSecurity]);

  /** P-30: after «Olvidé mi clave», the welcome also lets her in without a key («Máxima seguridad» off). */
  const enterWithoutKey = useCallback(async () => {
    setBusy(true);
    setMessage('');
    try {
      await open();
      lastActivity.current = Date.now();
      setPassphraseIsNew(false);
      rememberMaxSecurity(false);
      setPhase('lista');
    } catch (error) {
      setMessage(floristError(error, 'No pude abrir MACA. Vuelve a intentarlo.'));
    } finally {
      setBusy(false);
    }
  }, [open, rememberMaxSecurity]);

  const forgetPassphrase = useCallback(async () => {
    const open = sessionRef.current;
    sessionRef.current = null;
    setSnapshot(null);
    try {
      await open?.engine.retire();
      await updateReminders(false, []);
      await cleanShareCache(true).catch(() => {});
      await forgetLocalData(open?.store);
      rememberMaxSecurity(false);
      setPassphraseIsNew(true);
      setMessage('Se borró lo de este navegador. Crea una clave nueva o entra sin clave, y vuelve a entrar con tu cuenta.');
    } catch {
      setMessage('No pude borrar lo guardado aquí. Cierra las otras ventanas de MACA y recarga la página.');
    }
    setPhase('frase');
  }, [rememberMaxSecurity]);

  // Lock after five minutes away from the app on both platforms; on the web also after five minutes without a click or
  // a key, because a browser tab can stay open on a shared computer. The phone has its own screen timeout, so it does
  // not count touches (review M2). The lock covers the screens without unmounting them: unsaved edits survive.
  useEffect(() => {
    if (phase !== 'lista' || !maxSecurity) return;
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
  }, [phase, requestUnlock, maxSecurity]);

  const run = useCallback(
    async (
      work: (current: Session) => Promise<void>,
      { background = false, dataScope, failure, redraw, onEntryFailure }: { background?: boolean; dataScope?: string; failure?: string; redraw?: () => boolean; onEntryFailure?: (message: string) => void } = {},
    ): Promise<boolean> => {
      const current = sessionRef.current;
      if (dataScope !== undefined && dataScope !== current?.dataScope) throw new LocalWriteScopeError();
      if (!current) return false;
      // A background sync keeps the last message, so an error of the florist's own save stays visible.
      if (!background) setMessage('');
      // `redraw` lets a quiet poll skip reading every record again and redrawing the screens (#233).
      let completed = false;
      const result = await runSessionAction(async () => {
        await work(current);
        completed = true;
      }, async () => {
        if (!redraw || redraw()) await refresh(current);
      });
      // Before queueing a newer scope rejects the write; once it completed the write is already saved and a later
      // account switch must not turn that success into a false failure.
      if (!completed && dataScope !== undefined && dataScope !== sessionRef.current?.dataScope) throw new LocalWriteScopeError();
      if (!result.ok) {
        if (result.error instanceof SinAccesoError) {
          const attempt = sinAccesoAttempt.current;
          sinAccesoAttempt.current = null;
          setSinAccesoAccount(attempt && linkedAccountAllowed117(attempt.uid) ? attempt : null);
          setSinAcceso(true);
        }
        if (result.error instanceof LocalWriteScopeError) {
          if (dataScope !== undefined) throw result.error;
          return false;
        }
        if (result.error instanceof DeliveryRefusedError) throw result.error;
      }
      if (!result.ok || !result.refreshed) {
        if (result.ok) {
          refreshFailedShown.current = true;
          setViewStale(true);
        }
        if (result.ok || !onEntryFailure) setMessage((message) => messageAfter(result, message, failure));
        if (!result.ok) onEntryFailure?.(result.error instanceof Error && (result.error.message === REQUEST_WAITS || result.error.message === OTHER_ACCOUNT_ENTRY) ? result.error.message : messageAfter(result, '', failure));
      } else if (refreshFailedShown.current && !refreshPending.current) {
        // A later read that worked takes back the notice of the one that failed. Only then, so a quiet poll
        // still doesn't redraw.
        refreshFailedShown.current = false;
        setMessage((message) => (message === REFRESH_FAILED ? '' : message));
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
    // A pass that fails or stops early redraws as before; only a complete pass with nothing new keeps the screens.
    let quiet = false;
    try {
      await run(async (current) => {
        const handleRevoked = async (report: SyncReport, revokedEmail: string | null, revokedUid: string | null) => {
          shownReport.current = report;
          setSnapshot(null);
          try {
            // The engine already wiped the local data; the credential goes too.
            await cleanShareCache(true).catch(() => {});
            if (sessionRef.current !== current) return;
            await clearCredential(current.store);
            // D-054: when only the account left, other accounts' work stays aside; nothing of this account may stay there.
            const accountOnly = report.revoked === 'account';
            if (accountOnly && current.author !== LOCAL_AUTHOR) await discardParkedWork(current.store, current.author);
            const othersAside = accountOnly && (await readParked(current.store)).length > 0;
            if (!(await replaceSession(current))) return;
            // The notice belongs to the session now replacing the revoked one, so the entry can still explain it.
            const replacement = sessionRef.current;
            if (replacement) setReportState({ session: replacement, report });
            await updateReminders(false, []);
            // #557 m4: a deleted account is not «Sin acceso»: nobody can give it back, so no screen asks for that.
            const deleted = accountOnly && report.revokedReason === 'deleted';
            const aside = othersAside ? ACCOUNT_REMOVED_ASIDE : '';
            setMessage(deleted
              ? `${accountDeletedMessage117(policy117)}${aside}`
              : accountOnly
                ? `${ACCOUNT_REMOVED}${aside}`
                : 'Este teléfono se desconectó de tu cuenta y se borró lo guardado en él.');
            if (accountOnly && !deleted) {
              if (revokedUid) rememberLinkedAccount117(revokedUid);
              setSinAccesoAccount(revokedEmail && revokedUid ? { email: revokedEmail, uid: revokedUid } : null);
              setSinAcceso(true);
            } else {
              if (deleted && revokedUid) forgetLinkedAccount117(revokedUid);
              setSinAccesoAccount(null);
            }
          } catch {
            invalidateSession(current);
            throw new Error('No pude abrir la cuenta. Vuelve a abrir MACA.');
          }
        };

        // La revocación puede borrar el almacén durante el sync: se guarda la identidad antes para poder borrar la cuenta.
        const priorEmail = await current.store.getMeta(EMAIL_META);
        const priorUid = (await current.store.getMeta(UID_META)) ?? (current.author !== LOCAL_AUTHOR ? current.author : null);
        const ordersBefore = await current.engine.ordersEnabled();
        let result = await current.engine.sync();
        if (sessionRef.current !== current) return;
        if (result.state === 'revoked') {
          await handleRevoked(result, priorEmail, priorUid);
          return;
        }
        // P-11 (#95): a delivery write the other phone overtook is applied again on the list that won and sent once
        // more, without asking. Only the same datum changed to another value, or a removed row, becomes a question.
        // A pass that stopped early (the list moved under the lock, the engine retired) is tried again on the next sync,
        // even one that brings no new conflict (fourth re-review of #95, Q1).
        const retry = await deliveryRetryDue(result.conflicts, () => hasDeliveryRetries(current.store));
        const retriedDelivery = retry.fromEarlierPass;
        if (retry.due) {
          const rebase = await rebaseDeliveryConflicts(current, localDate(new Date())).catch(() => ({ rebased: 0, questions: 0 }));
          if (sessionRef.current !== current) return;
          if (rebase.rebased > 0) result = await current.engine.sync();
          if (sessionRef.current !== current) return;
          if (result.state === 'revoked') {
            await handleRevoked(result, priorEmail, priorUid);
            return;
          }
        }
        // Photos travel apart from the records: after the records sync, the queued photos are uploaded.
        const photos = current.images && result.state === 'synced' ? await uploadQueued(current.store, current.images, (work) => current.engine.withImageQueue(work)) : null;
        const ordersAfter = await current.engine.ordersEnabled();
        if (result.state === 'needs_password') setMessage('Escribe otra vez tu contraseña en «Cuenta». Lo pendiente se conserva.');
        if (result.state === 'update_required') setMessage(UPDATE_REQUIRED_117);
        // A read that failed or was overtaken still owes the screens their data, so that pass is never quiet.
        if (!refreshPending.current && !syncChangedView({ report: result, shown: shownReport.current, ordersBefore, ordersAfter, photos, retriedDelivery })) {
          // Nothing new (#233): no reading every record and no redraw. Only the time moves, and the reminders are
          // planned again once the shop day changes or the clock goes back, because they cover today and tomorrow.
          const lastPullAt = await current.store.getMeta(META.lastPullAt);
          if (sessionRef.current !== current) return;
          lastPull.set(lastPullAt);
          if (result.state === 'synced' && remindersNeedReplan(reminderPlan.current, new Date())) void refreshReminders(current);
          quiet = true;
          return;
        }
        if (result.state === 'synced') void refreshReminders(current);
        if (result.state === 'synced') {
          // #262 (n2): an acceptance only arrives with a pass that brought something, so a quiet pass skips this read.
          const accepted = await acceptedWhileUnsent(current.store);
          if (accepted.length > 0 && sessionRef.current === current) setMessage(acceptedWhileUnsentNotice(accepted));
        }
        shownReport.current = result;
        setReportState({ session: current, report: result });
      }, { background: true, redraw: () => !quiet });
    } finally {
      syncing.current = false;
      syncRun.current = null;
      finished();
    }
  }, [run, invalidateSession, replaceSession, refreshReminders, lastPull]);
  syncRef.current = sync;

  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncSoon = useCallback(() => {
    if (!sessionRef.current?.linkedCode) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      syncTimer.current = null;
      void sync();
    }, CHANGE_DEBOUNCE_MS);
  }, [sync]);
  // A push scheduled after a save must not outlive the hook.
  useEffect(() => () => {
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = null;
  }, []);

  /** Runs a catalog write with the session dependencies, then refreshes and schedules a push. */
  const change = useCallback(
    async <T>(work: (deps: CatalogDeps) => Promise<T>, dataScope?: string): Promise<T | null> => {
      let result: T | null = null;
      const ok = await run(async (current) => {
        current.engine.assertWritable();
        result = await work({ store: current.store, engine: current.engine, author: current.author, now: () => new Date().toISOString(), newId: () => Crypto.randomUUID() });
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
      // #399: losing the network is read at once (the sync fails as offline), not at the next poll.
      window.addEventListener('offline', online);
      document.addEventListener('visibilitychange', onVisibility);
    }
    return () => {
      clearInterval(timer);
      subscription.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('online', online);
        window.removeEventListener('offline', online);
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }, [session, phase, sync, refreshReminders]);

  const link = useCallback(
    async (
      email: string, password: string,
      { keepUnsent = false, expectUid, emailSaved = false, discardLocal = false, carryLocal = false, onEntryFailure }: { keepUnsent?: boolean; expectUid?: string; emailSaved?: boolean; discardLocal?: boolean; carryLocal?: boolean; onEntryFailure?: (message: string) => void } = {},
    ): Promise<boolean> => {
      // A second tap while linking is ignored; on the spike device tests a double tap created two devices.
      if (linking.current) return false;
      linking.current = true;
      sinAccesoAttempt.current = null;
      setBusy(true);
      try {
        return await run(async (current) => {
          current.engine.assertWritable();
          const apiBase = requireApiBase();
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
          // Parked work goes back only to its own account: an e-mail typed for it may be another one (revisión nube 262b, M1).
          // With the e-mail saved she typed only the password: that e-mail now opens another account (rerevisión 262b, Q1).
          if (expectUid !== undefined && signedInUid !== expectUid) {
            throw new Error(`${emailSaved ? SAVED_ACCOUNT_CHANGED : 'Ese correo es de otra cuenta.'} No se cambió nada.`);
          }
          const accountEmail = tokenEmail(idToken) ?? email.trim();
          sinAccesoAttempt.current = signedInUid && accountEmail ? { email: accountEmail, uid: signedInUid } : null;
          const parkGuest = connected117 && !deviceId;
          if (parkGuest && typeof current.store.restoreGuest !== 'function') throw new Error(ACCOUNT_UNAVAILABLE);
          const planNow = async () => planLink({
            deviceId,
            syncState: await current.store.getMeta(META.syncState),
            canRenew: Boolean(current.renewCredential),
            storedUid: await current.store.getMeta(UID_META),
            signedInUid,
            unsent: await countUnsent(current.store),
            keepUnsent,
            parkedUids: (await readParked(current.store)).map((entry) => entry.uid),
            parkGuest,
            discardLocal: parkGuest ? false : discardLocal,
            carryLocal: parkGuest ? false : carryLocal,
          });
          // Renew on the same engine so neither a sync with the old credential nor a new queue can race it. The same
          // account keeps its data, so nothing has to stop first.
          const first = await planNow();
          if (first.kind === 'confirm-local') {
            // Nothing is linked, retired or erased: the account screen asks with the count in her words (P-40, #374).
            const carry = await describeCarry(current.store);
            setLocalPrompt(carry);
            throw new Error(localWarning(carry.unsent));
          }
          setLocalPrompt(null);
          if (first.kind === 'renew' && current.renewCredential) {
            setSwitchPrompt(null);
            await current.renewCredential(async () => {
              const linked = await linkDevice(apiBase, idToken, { relinkDeviceId: first.deviceId, installId });
              if (sessionRef.current !== current) throw new LocalWriteScopeError();
              current.engine.assertWritable();
              await saveCredential(current.store, linked.credential);
              await current.store.setMeta({ [EMAIL_META]: accountEmail });
              return linked.credential;
            });
            rememberLinkedAccount117(signedInUid);
            sinAccesoAttempt.current = null;
            syncSoon();
            return;
          }
          // Another account: writes, the sync and the photo upload stop before anything decides what is unsent, so no
          // change, conflict or photo arrives after the count and is left out of the copy (#262, Codex).
          await current.engine.retire();
          await syncRun.current;
          let dataScope = current.dataScope;
          let revokedAside: string | undefined;
          let carriedNote = '';
          let linkedUid: string | null = null;
          try {
            if (sessionRef.current !== current) throw new LocalWriteScopeError();
            // A copy «Llevarlo a mi cuenta» left aside before a cut never travels unless she chooses it again (revisión #384, m1).
            if (!deviceId && !carryLocal) await dropCarried(current.store);
            const plan = await planNow();
            if (plan.kind === 'confirm-switch') {
              if (onEntryFailure) {
                setSwitchPrompt(null);
                // In the entry there is no workshop to go back to; the original account keeps its unsent work and its e-mail hidden.
                throw new Error(OTHER_ACCOUNT_ENTRY);
              }
              // Nothing is linked or erased: the florist goes back to the previous account or keeps its work aside.
              const previous = await current.store.getMeta(EMAIL_META);
              setSwitchPrompt({ account: maskEmail(previous), needsEmail: previous === null, unsent: describeUnsent(await summarizeUnsent(current.store)) });
              throw new Error(switchWarning(plan.unsent));
            }
            setSwitchPrompt(null);
            if (plan.kind === 'confirm-local') {
              // Work saved between the two counts: the window opens again with the new count; the catch below starts
              // a fresh engine, so nothing stays retired (revisión de código P-40).
              const carry = await describeCarry(current.store);
              setLocalPrompt(carry);
              throw new Error(localWarning(carry.unsent));
            }
            if (plan.kind === 'renew') throw new Error('No pude volver a abrir tu cuenta. Vuelve a intentarlo.');
            // This account's own work kept aside earlier goes back to its device, so the server accepts it as that device's.
            let waiting = plan.restore ? (await readParked(current.store)).find((entry) => entry.uid === signedInUid) : undefined;
            let linked: Awaited<ReturnType<typeof linkDevice>>;
            try {
              linked = await linkDevice(apiBase, idToken, waiting ? { relinkDeviceId: waiting.deviceId, installId } : { installId });
            } catch (error) {
              if (!waiting || !(error instanceof DeviceRevokedError) || sessionRef.current !== current) throw error;
              // D-054: her parked work belongs to a device revoked meanwhile; it can never be sent, and a revoked device
              // erases what it kept (D-053). She enters as a new device instead of staying stuck here, and it goes in the
              // last write of the switch: if this second link or the switch fails, nothing was erased and the next try
              // lands here again (rerevisión 2 de 262b, m2).
              linked = await linkDevice(apiBase, idToken, { installId });
              if (sessionRef.current !== current) throw new LocalWriteScopeError();
              revokedAside = waiting.uid;
              waiting = undefined;
            }
            if (sessionRef.current !== current) throw new LocalWriteScopeError();
            if (waiting && linked.deviceId !== waiting.deviceId) throw new Error('No pude volver a abrir el teléfono de esa cuenta. Lo que no se envió sigue aquí.');
            linkedUid = linked.uid;
            // Local-mode data are fictitious and never synchronized: a first link starts from a clean store. Another
            // account's unsent work is never erased here: it is kept aside first, and the switch survives a cut (#262).
            // P-43: «Llevarlo a mi cuenta» copies her work without an account aside as this new device before the wipe;
            // the switch puts it back in the outbox from its mark, so a cut never loses it nor sends it twice.
            const carried = plan.kind === 'first-link' && plan.carry === true && revokedAside === undefined
              ? await carryLocalWork(current.store, {
                  uid: linked.uid, email: accountEmail, deviceId: linked.deviceId, deviceCode: linked.deviceCode,
                  folioServerHigh: linked.folioHighWater, now: new Date().toISOString(),
                })
              : null;
            if (plan.kind === 'first-link' && plan.carry === true && revokedAside !== undefined) throw new Error(CARRY_REVOKED);
            if (carried) {
              // The account takes every carried change before the phone is wiped: a refusal (author, role, a reference that
              // did not travel) erases nothing (revisión #384, Blocker; Gemini B-1). Taken twice is answered as a duplicate.
              // Goes through the engine so materialized reversals follow their atomic order payload and protected CAS
              // revisions use the exact Worker revision, keeping the canonical ACK in the parked copy.
              const carriedOps = carried.ops;
              const transport = new HttpTransport(apiBase, () => linked.credential);
              const refused = await sendCarriedWork(
                current.store, carried, linked.epoch,
                { deviceId: linked.deviceId, deviceCode: linked.deviceCode }, transport, () => Crypto.randomUUID(),
              );
              if (refused.length > 0) {
                await dropCarried(current.store);
                throw new Error(carryRefused(refused.length));
              }
              const renumbered = carriedOps.filter((op) => op.entity === 'order' && op.kind === 'create' && carried.carried?.opIds.includes(op.opId));
              if (renumbered.length > 0) carriedNote = renumbered.length === 1 ? `Tu pedido tiene folio nuevo: ${String(renumbered[0]!.fields.folio)}.` : `Tus ${renumbered.length} pedidos tienen folio nuevo, desde ${String(renumbered[0]!.fields.folio)}.`;
            }
            dataScope = Crypto.randomUUID();
            await switchAccount(current.store, {
              park: plan.park,
              parkGuest,
              enteringUid: carried ? linked.uid : signedInUid,
              restore: Boolean(waiting) || carried !== null,
              dropParkedUid: revokedAside,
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
            if (sessionRef.current === current) await replaceSession(current, dataScope);
            throw error;
          }
          if (!(await replaceSession(current, dataScope))) throw new LocalWriteScopeError();
          if (linkedUid) rememberLinkedAccount117(linkedUid);
          sinAccesoAttempt.current = null;
          setSinAcceso(false);
          setSinAccesoAccount(null);
          syncSoon();
          if (revokedAside !== undefined) setMessage(ASIDE_REVOKED);
          // Gemini M-4: a folio she may have shared changed; she reads the new one once.
          else if (carriedNote) setMessage(carriedNote);
        }, { onEntryFailure });
      } finally {
        linking.current = false;
        sinAccesoAttempt.current = null;
        setBusy(false);
      }
    },
    [run, replaceSession, syncSoon],
  );

  /** Goes back to the account whose work waits on this phone, with its password (P-13): its e-mail stays hidden. */
  const returnToPrevious = useCallback(async (password: string, typedEmail = '') => {
    const current = sessionRef.current;
    const email = current ? await current.store.getMeta(EMAIL_META) : null;
    return link(email ?? typedEmail, password);
  }, [link]);

  /**
   * Signs in as the account of some parked work, which restores it to its outbox (P-13). A phone linked before #262 saved
   * no e-mail, so the florist types it, and only that account's token goes on (revisión nube 262b, M1).
   */
  const signInParked = useCallback(async (uid: string, password: string, options: { keepUnsent?: boolean; email?: string } = {}) => {
    const current = sessionRef.current;
    if (!current) return false;
    const saved = (await readParked(current.store)).find((entry) => entry.uid === uid)?.email ?? null;
    const email = saved ?? options.email?.trim();
    if (!email) {
      setMessage('Escribe el correo de esa cuenta.');
      return false;
    }
    // Another account's unsent work opens the switch decision here too; «Dejar pendiente y entrar» answers it (#262).
    return link(email, password, { keepUnsent: options.keepUnsent, expectUid: uid, emailSaved: saved !== null });
  }, [link]);

  /**
   * Erases one account's parked work, only after that account's password proves it is the owner (#262, Codex). The
   * florist confirmed it first in the house window.
   */
  const discardParked = useCallback(async (uid: string, password: string, typedEmail = '') => {
    if (linking.current) return false;
    return run(async (current) => {
      // Without a saved e-mail (a phone linked before #262) the florist types it; the token still proves the owner (M1).
      const saved = (await readParked(current.store)).find((entry) => entry.uid === uid)?.email ?? null;
      const email = saved ?? typedEmail.trim();
      if (!email) throw new Error('Escribe el correo de esa cuenta. No se borró nada.');
      const idToken = await signIn(email, password);
      if (tokenUid(idToken) !== uid) {
        throw new Error(`${saved ? SAVED_ACCOUNT_CHANGED : 'Ese correo es de otra cuenta.'} No se borró nada.`);
      }
      await discardParkedWork(current.store, uid);
    });
  }, [run]);

  // A notice taken away is written when its screen closes (P-07): `dataScope` is the account it was read in, and
  // `erases` is what its label said, so nothing is deleted from another account or without having been named.
  // Both are written when she is already in another screen, so they leave its message alone.
  const discardFailed = useCallback((opId: string | readonly string[], { dataScope, erases }: { dataScope?: string; erases?: boolean } = {}) =>
    run((current) => current.engine.discardFailed(opId, erases), { dataScope, background: true, failure: NOTICE_FAILED }), [run]);
  const dismissConflict = useCallback((opId: string, dataScope?: string) => run((current) => current.store.clearConflict(opId), { dataScope, background: true, failure: NOTICE_FAILED }), [run]);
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

  // Each change is a small update of the saved dates and then of this phone's reminders.
  const updateSpecialDates = useCallback(async (update: Parameters<typeof phoneSpecialDates.save>[0]) => {
    await phoneSpecialDates.save(update);
    await refreshSpecialDateReminders();
  }, [refreshSpecialDateReminders]);
  const saveSpecialDate = useCallback((date: SpecialDate) =>
    updateSpecialDates((current) => withSpecialDate(current, date)), [updateSpecialDates]);
  const removeSpecialDate = useCallback((id: string) =>
    updateSpecialDates((current) => withoutSpecialDate(current, id)), [updateSpecialDates]);
  const bringBackSpecialDate = useCallback((date: SpecialDate) =>
    saveSpecialDateBack(updateSpecialDates, date), [updateSpecialDates]);

  const refreshAccount = useCallback(async () => {
    const current = sessionRef.current;
    if (!current?.accounts) return;
    const epoch = accountEpoch.current;
    const scope = current.dataScope;
    setProfileState((previous) =>
      previous && previous.scope === scope && previous.status === 'ready' ? previous : { scope, status: 'loading' },
    );
    try {
      const [me, email] = await Promise.all([current.accounts.me(), current.store.getMeta(EMAIL_META)]);
      if (sessionRef.current === current && accountEpoch.current === epoch) {
        accountRef.current = me;
        accountOwnerRef.current = current;
        setAccount(me);
        setAccountScope(scope);
        setAccountEmail(email);
        setProfileState({ scope, status: 'ready' });
      }
    } catch (error) {
      // Without internet the last known account stays; the server checks every change anyway.
      if (sessionRef.current === current && accountEpoch.current === epoch) {
        const offline = (error instanceof Error && /no hay conexi[oó]n|failed to fetch|network|offline|sin red/i.test(error.message)) || networkStatus.getSnapshot() === false;
        setProfileState((previous) =>
          previous && previous.scope === scope && previous.status === 'ready'
            ? previous
            : { scope, status: offline ? 'offline' : 'unavailable' },
        );
      }
    }
  }, []);

  useEffect(() => {
    accountEpoch.current += 1;
    accountRef.current = null;
    accountOwnerRef.current = null;
    setAccount(null);
    setAccountScope(null);
    setAccountEmail(null);
    setProfileState(null);
    setPeople(null);
    if (!session?.accounts || phase !== 'lista') return;
    void refreshAccount();
    const timer = setInterval(() => void refreshAccount(), ACCOUNT_POLL_MS);
    return () => clearInterval(timer);
  }, [session, phase, refreshAccount]);

  /**
   * Saves her own profile through AccountClient. A stale session, changed workshop or a newer save
   * never publishes its late response; server errors (including an occupied name) reach the sheet intact.
   */
  const updateMyProfile = useCallback(async (profile: AccountProfileInput, scope?: SessionActionScope): Promise<MyAccount> => {
    const current = sessionRef.current;
    if (!current?.accounts) throw new Error('Entra con tu cuenta para guardar tu perfil.');
    if (!actionScopeCurrent(current, sessionRef.current, scope)) throw new LocalWriteScopeError();
    const write = accountEpoch.current + 1;
    accountEpoch.current = write;
    const updated = await current.accounts.updateProfile(profile);
    if (!actionScopeCurrent(current, sessionRef.current, scope) || accountEpoch.current !== write) {
      throw new LocalWriteScopeError();
    }
    // Invalidate any refresh started while the save was in flight, then publish the server's MyAccount.
    accountEpoch.current += 1;
    accountRef.current = updated;
    accountOwnerRef.current = current;
    setAccount(updated);
    setAccountScope(current.dataScope);
    setProfileState({ scope: current.dataScope, status: 'ready' });
    return updated;
  }, []);

  const loadPeople = useCallback(async () => {
    const current = sessionRef.current;
    if (!current?.accounts) return;
    try {
      const list = await current.accounts.people();
      if (sessionRef.current === current) setPeople(list);
    } catch (error) {
      if (sessionRef.current === current) setMessage(error instanceof Error ? error.message : 'No pude leer las personas de la cuenta.');
    }
  }, []);

  /** An administrator approves, refuses, changes or removes someone (P-21). */
  const changePerson = useCallback(async (uid: string, action: AccountAction): Promise<boolean> => {
    const current = sessionRef.current;
    if (!current?.accounts) return false;
    setBusy(true);
    setMessage('');
    try {
      await current.accounts.change(uid, action);
      // A response of an account that already left never refreshes the session that replaced it.
      if (sessionRef.current !== current) return false;
      await Promise.all([loadPeople(), refreshAccount()]);
      return true;
    } catch (error) {
      if (sessionRef.current !== current) return false;
      setMessage(error instanceof Error ? error.message : 'No pude guardar ese cambio de la cuenta.');
      return false;
    } finally {
      setBusy(false);
    }
  }, [loadPeople, refreshAccount]);

  /**
   * «Crear cuenta» (P-21): the account is created and asks to join; it enters only after an administrator approves it.
   * An e-mail that already belongs to the shop just signs in.
   */
  const register = useCallback(async (name: string, email: string, password: string, { onEntryFailure, onPending }: { onEntryFailure?: (message: string) => void; onPending?: () => void } = {}): Promise<boolean> => {
    if (linking.current) return false;
    setBusy(true);
    setMessage('');
    setAccountNote('');
    let status: 'pendiente' | 'activa';
    try {
      const apiBase = requireApiBase();
      let idToken: string;
      try {
        idToken = await signUp(email, password);
      } catch (error) {
        // The sign-in exists (a request that did not land, a refusal, or one forgotten after 30 days): with the same
        // password she asks again instead of looping between «Crear cuenta» and «Iniciar sesión» (revisión, M2).
        if (!(error instanceof SignUpError && error.code === 'EMAIL_EXISTS')) throw error;
        idToken = await signIn(email, password);
      }
      const signedInEmail = tokenEmail(idToken) ?? email.trim();
      const signedInUid = tokenUid(idToken);
      sinAccesoAttempt.current = signedInUid && signedInEmail ? { email: signedInEmail, uid: signedInUid } : null;
      status = await requestAccess(apiBase, idToken, name);
    } catch (error) {
      if (error instanceof SinAccesoError) {
        const attempt = sinAccesoAttempt.current;
        sinAccesoAttempt.current = null;
        setSinAccesoAccount(attempt && linkedAccountAllowed117(attempt.uid) ? attempt : null);
        setSinAcceso(true);
      }
      if (!onEntryFailure) setMessage(floristError(error, 'No pude crear tu cuenta.'));
      onEntryFailure?.(floristError(error, 'No pude crear tu cuenta.'));
      return false;
    } finally {
      sinAccesoAttempt.current = null;
      setBusy(false);
    }
    if (status === 'activa') return link(email, password, { onEntryFailure });
    if (!onPending) setAccountNote(REQUEST_SENT);
    onPending?.();
    return true;
  }, [link]);

  /**
   * Leaves the account on this phone without erasing her unsent work: it goes aside like in a switch (P-13) and comes
   * back when she signs in again. The device stays valid on the server, so that work can still be sent as it.
   */
  const leaveAccount = useCallback(async (
    mode: 'sign-out' | 'deleted',
    before?: (current: Session) => Promise<void>,
    scope?: SessionActionScope,
  ): Promise<boolean> => {
    if (linking.current) return false;
    linking.current = true;
    setBusy(true);
    setAccountNote('');
    accountActionFailure.current = '';
    let failure = '';
    let parked = false;
    try {
      const ok = await run(async (current) => {
        if (!actionScopeCurrent(current, sessionRef.current, scope)) throw new LocalWriteScopeError();
        if (!current.linkedCode) return;
        await before?.(current);
        // A deletion that already reached the Worker must finish its local cleanup; a sign-out can still stop before retiring.
        if (mode === 'sign-out' && !actionScopeCurrent(current, sessionRef.current, scope)) throw new LocalWriteScopeError();
        await current.engine.retire();
        await syncRun.current;
        try {
          if (sessionRef.current !== current) throw new LocalWriteScopeError();
          parked = mode === 'sign-out' && (await countUnsent(current.store)) > 0;
          const installId = await current.store.getMeta('installId');
          // A deleted account keeps nothing aside: it can never send it. «Entering» as herself leaves nothing parked.
          const owner = await current.store.getMeta(UID_META);
          await switchAccount(current.store, {
            park: mode === 'sign-out', enteringUid: mode === 'deleted' ? owner : null, restore: false, forget: mode === 'deleted',
            deviceMeta: installId ? { installId } : {},
          }, { ...switchVault(current.store), newId: () => Crypto.randomUUID(), now: () => new Date().toISOString() });
        } catch (error) {
          if (sessionRef.current === current) await replaceSession(current, current.dataScope);
          throw error;
        }
        if (!(await replaceSession(current, Crypto.randomUUID()))) throw new LocalWriteScopeError();
      }, {
        ...(scope?.dataScope !== undefined ? { dataScope: scope.dataScope } : {}),
        onEntryFailure: (message) => {
          failure = message;
          setMessage(message);
        },
      });
      if (!ok) {
        accountActionFailure.current = failure;
        return false;
      }
      clearDeferredPaymentIntents117();
      setAccountNote(mode === 'deleted' ? ACCOUNT_DELETED : parked ? SIGNED_OUT_PARKED : SIGNED_OUT);
      return true;
    } finally {
      linking.current = false;
      setBusy(false);
    }
  }, [run, replaceSession]);

  const signOut = useCallback(async (scope?: SessionActionScope) => {
    const wasSinAcceso = sinAcceso;
    const ok = await leaveAccount('sign-out', undefined, scope);
    if (ok) {
      setSinAcceso(false);
      setSinAccesoAccount(null);
      if (wasSinAcceso) { setWelcomeReturn(null); setWelcomeReplay(true); }
      setMessage('');
    }
    return ok;
  }, [leaveAccount, sinAcceso]);

  /**
   * «Borrar mi cuenta» (P-21): her password again, then the Worker forgets her and disconnects her phones, this phone
   * erases her data, and Firebase forgets her sign-in. The last administrator cannot: the Worker says so first.
   * Si venía de «Sin acceso», la cuenta ya no está vinculada en el teléfono: se usa la identidad que la sesión guardó
   * antes de la revocación y la misma contraseña demuestra autoridad; al terminar se sale al inicio, nunca al taller.
   */
  const deleteMyAccount = useCallback(async (password: string, scope?: SessionActionScope) => {
    if (sinAcceso) {
      if (!sinAccesoAccount) {
        const message = 'Esta cuenta no tenía sesión iniciada en este teléfono. No se borró nada.';
        accountActionFailure.current = message;
        setMessage(message);
        return false;
      }
      const current = sessionRef.current;
      if (!current || !actionScopeCurrent(current, sessionRef.current, scope)) throw new LocalWriteScopeError();
      if (linking.current) return false;
      linking.current = true;
      setBusy(true);
      setAccountNote('');
      accountActionFailure.current = '';
      try {
        const apiBase = requireApiBase();
        const token = await signIn(sinAccesoAccount.email, password);
        if (tokenUid(token) !== sinAccesoAccount.uid) throw new Error(`${SAVED_ACCOUNT_CHANGED} No se borró nada.`);
        if (!actionScopeCurrent(current, sessionRef.current, scope)) throw new LocalWriteScopeError();
        await deleteServerAccount(apiBase, token);
        forgetLinkedAccount117(sinAccesoAccount.uid);
        let firebaseFailure = '';
        await deleteFirebaseAccount(FIREBASE_API_KEY, token).catch((error: unknown) => {
          firebaseFailure = error instanceof Error ? error.message : '';
        });
        clearDeferredPaymentIntents117();
        setSinAccesoAccount(null);
        setSinAcceso(false);
        setWelcomeReturn(null);
        setWelcomeReplay(true);
        setAccountNote(ACCOUNT_DELETED);
        setMessage(firebaseFailure);
        return true;
      } catch (error) {
        if (error instanceof LocalWriteScopeError) throw error;
        const message = error instanceof Error && error.message.trim() !== ''
          ? error.message
          : 'No pude borrar tu cuenta. Revisa tu contraseña e inténtalo de nuevo.';
        accountActionFailure.current = message;
        setMessage(message);
        return false;
      } finally {
        linking.current = false;
        setBusy(false);
      }
    }
    let idToken: string | null = null;
    let deletedUid: string | null = null;
    const ok = await leaveAccount('deleted', async (current) => {
      const apiBase = requireApiBase();
      const email = await current.store.getMeta(EMAIL_META);
      if (!email) throw new Error('No sé el correo de esta cuenta. Cierra sesión y vuelve a entrar antes de borrarla. No se borró nada.');
      const uid = await current.store.getMeta(UID_META);
      const token = await signIn(email, password);
      if (!uid || tokenUid(token) !== uid) throw new Error(`${SAVED_ACCOUNT_CHANGED} No se borró nada.`);
      if (!actionScopeCurrent(current, sessionRef.current, scope)) throw new LocalWriteScopeError();
      await deleteServerAccount(apiBase, token);
      deletedUid = uid;
      idToken = token;
    }, scope);
    if (deletedUid) forgetLinkedAccount117(deletedUid);
    // In the designed order: the Worker, this phone, then Firebase. MACA already forgot her, so a failed Firebase delete
    // leaves only a sign-in that opens nothing, and says so.
    if (ok && idToken) {
      await deleteFirebaseAccount(FIREBASE_API_KEY, idToken).catch((error: unknown) => {
        setMessage(error instanceof Error ? error.message : '');
      });
    }
    if (ok) {
      clearDeferredPaymentIntents117();
      setSinAcceso(false);
      setSinAccesoAccount(null);
      setWelcomeReturn(null);
      setWelcomeReplay(true);
    }
    return ok;
  }, [leaveAccount, sinAcceso, sinAccesoAccount]);

  /**
   * «Cambiar contraseña» (#174, B-R2): her current password proves who she is, then Firebase takes the new one. The proof
   * must open the account inside this phone, or nothing changes. This phone keeps its own device credential, which a
   * password change does not touch, so its saving and its unsent changes go on as they were. The new ID token is only
   * checked: the session keeps no Firebase token at rest (D-054 keeps the device credential as the phone's key).
   */
  const changeMyPassword = useCallback(async (
    currentPassword: string,
    newPassword: string,
    scope?: SessionActionScope,
  ): Promise<PasswordChange> => {
    const current = sessionRef.current;
    if (!current?.linkedCode) return { ok: false, message: 'Entra con tu cuenta para cambiar tu contraseña.' };
    if (!actionScopeCurrent(current, sessionRef.current, scope)) return { ok: false, message: ACCOUNT_SCOPE_CHANGED };
    if (!FIREBASE_API_KEY) return { ok: false, message: ACCOUNT_UNAVAILABLE };
    const [email, uid] = await Promise.all([current.store.getMeta(EMAIL_META), current.store.getMeta(UID_META)]);
    if (!actionScopeCurrent(current, sessionRef.current, scope)) return { ok: false, message: ACCOUNT_SCOPE_CHANGED };
    if (!email || !uid) return { ok: false, message: 'No sé el correo de esta cuenta. Cierra sesión y vuelve a entrar antes de cambiar tu contraseña. No se cambió nada.' };
    try {
      const token = await changePassword(FIREBASE_API_KEY, email, currentPassword, newPassword, (proof) => {
        if (tokenUid(proof) !== uid) throw new Error(PASSWORD_OTHER_ACCOUNT);
        if (!actionScopeCurrent(current, sessionRef.current, scope)) throw new Error(ACCOUNT_SCOPE_CHANGED);
      });
      if (!actionScopeCurrent(current, sessionRef.current, scope)) return { ok: false, message: ACCOUNT_SCOPE_CHANGED };
      if (tokenUid(token) !== uid) return { ok: false, message: 'Tu contraseña cambió, pero no pude confirmar la cuenta. Cierra sesión y vuelve a entrar con la nueva.' };
      return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No pude cambiar tu contraseña. Tu contraseña anterior sigue igual.';
      return { ok: false, message, field: passwordField(message) };
    }
  }, []);

  // #137 (P-32): the welcome the first time on this phone without an account, and the one tip on Cotizar after it.
  // Kept in this phone's meta; the tip survives the store change of a sign-in in memory.
  useEffect(() => {
    if (!session) {
      setWelcome(null);
      return;
    }
    let live = true;
    void Promise.all([session.store.getMeta(WELCOME_META), session.store.getMeta(FIRST_TIP_META)])
      .then(([seen, tip]) => {
        if (live) setWelcome((now) => welcomeFromMeta(seen, tip, session.linkedCode, now));
      })
      .catch(() => { if (live) setWelcome((now) => now ?? { seen: true, tip: false }); });
    return () => { live = false; };
  }, [session]);
  const finishWelcome = useCallback(async () => {
    setWelcomeReplay(false);
    setWelcome({ seen: true, tip: true });
    await sessionRef.current?.store.setMeta({ [WELCOME_META]: 'si', [FIRST_TIP_META]: 'si' }).catch(() => undefined);
  }, []);
  const dismissFirstTip = useCallback(() => {
    setWelcome((now) => (now ? { ...now, tip: false } : now));
    void sessionRef.current?.store.setMeta({ [FIRST_TIP_META]: 'no' }).catch(() => undefined);
  }, []);
  /** #562: `returnTo: 'help'` conserva el regreso a Ayuda al terminar la bienvenida repetida. */
  const replayWelcome = useCallback((returnTo?: 'help') => {
    setWelcomeReturn(returnTo === 'help' ? 'help' : null);
    setWelcomeReplay(true);
  }, []);
  const clearWelcomeReturn = useCallback(() => setWelcomeReturn(null), []);
  const sendPasswordReset = useCallback(async (email: string): Promise<{ ok: boolean; message: string }> => {
    try {
      await sendResetLink(FIREBASE_API_KEY, email.trim());
      return { ok: true, message: RESET_SENT };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : 'No se pudo enviar el enlace.' };
    }
  }, []);

  const visibleAccount = session && accountScope === session.dataScope ? account : null;
  const visibleAccountEmail = session && accountScope === session.dataScope ? accountEmail : null;
  const profileStatus = !session?.accounts || phase !== 'lista'
    ? null
    : profileState && profileState.scope === session.dataScope ? profileState.status : 'loading';
  const profilePending = Boolean(session?.linkedCode && !visibleAccount);
  return {
    phase,
    passphraseIsNew,
    /** #137 (P-32): loaded once the store opens, so the welcome never flashes the tabs first. */
    welcomeReady: welcome !== null,
    welcomeOpen: welcomeIsOpen(welcome, session?.linkedCode, welcomeReplay),
    welcomeReplay,
    welcomeReturn,
    firstTip: welcome?.tip ?? false,
    finishWelcome,
    dismissFirstTip,
    replayWelcome,
    clearWelcomeReturn,
    sendPasswordReset,
    /** P-30: «Máxima seguridad», off by default. */
    maxSecurity,
    setMaxSecurity,
    session,
    /** #609: guarded material-merge calls for the current linked account; null in local/guest mode. */
    materialMerges,
    /** #629: guarded client-profile calls for the current linked account; null in local/guest mode. */
    clientProfiles,
    /** #651: guarded workshop-cleaning calls for the current linked account; null in local/guest mode. */
    retention,
    catalog: snapshot?.catalog ?? null,
    quoteData: snapshot?.quoteData ?? null,
    orderData: snapshot?.orderData ?? null,
    /** P-11: questions between two phones about a shift or a zone; each sheet answers its own. */
    deliveryQuestions: snapshot?.deliveryQuestions ?? NO_QUESTIONS,
    ordersEnabled: snapshot?.ordersEnabled ?? false,
    /** Time of the last sync with the account; a quiet poll moves it without redrawing the screens (#233). */
    lastPull,
    /** Astra R2 (A): a saved write whose view was not read again; money on screen may be old until a read works. */
    viewStale,
    /** Reads the view again (the way out of `viewStale` on a phone without an account, which has no sync to do it). */
    reread: async (): Promise<boolean> => {
      const current = sessionRef.current;
      if (!current) return false;
      try {
        await refresh(current);
        setMessage((value) => (value === REFRESH_FAILED ? '' : value));
        return true;
      } catch {
        setMessage(REFRESH_FAILED);
        return false;
      }
    },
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
    bringBackSpecialDate,
    pending: snapshot?.pending ?? 0,
    /** outbox + fotos + fallidos + conflictos: conteo conservador para los avisos de cuenta. */
    accountPending: snapshot?.accountPending ?? 0,
    rejectedPhotoKeys: snapshot?.rejectedPhotoKeys ?? new Set<string>(),
    failed: snapshot?.failed ?? [],
    conflicts: snapshot?.conflicts ?? [],
    /** The rejected changes whose record goes when all its notices do, because it never reached the account, with its fields. */
    erasingFailed: snapshot?.erasingFailed ?? NOTHING_ERASED,
    report,
    web,
    message,
    lockNote,
    busy,
    accountNote,
    clearAccountNote: () => setAccountNote(''),
    account: visibleAccount,
    accountEmail: visibleAccountEmail,
    /** Lectura real del perfil: carga, sin conexión o reintento desde la pantalla de cuenta. */
    profileLoading: profilePending && profileStatus === 'loading',
    profileOffline: profilePending && profileStatus === 'offline',
    /** Error real de la última acción de la cuenta, para la pantalla que la pidió. */
    accountActionError: () => accountActionFailure.current,
    people,
    sinAcceso,
    /** Solo una cuenta que ya estaba vinculada al perder el acceso puede borrarse desde esa pantalla. */
    sinAccesoCanDelete: sinAcceso && sinAccesoAccount !== null,
    refreshAccount,
    updateMyProfile,
    loadPeople,
    changePerson,
    register,
    signOut,
    deleteMyAccount,
    changeMyPassword,
    switchPrompt,
    clearSwitchPrompt: () => setSwitchPrompt(null),
    localPrompt,
    clearLocalPrompt: () => setLocalPrompt(null),
    returnToPrevious,
    signInParked,
    parked: snapshot?.parked ?? [],
    recovered: snapshot?.recovered ?? [],
    // Written when «Tu cuenta» closes, like the other notices there (P-07): it leaves the next screen's message alone.
    // `dataScope` is the account of the tap: since D-056 each account has its own list, so it never lands in another's.
    dismissRecovered: (entity: EntityName, id: string, dataScope?: string) =>
      run((current) => current.engine.withRecoveredList(() => dismissRecovered(current.store, entity, id)), { dataScope, background: true, failure: NOTICE_FAILED }),
    // P-19 B: «Ya lo capturé» hides the row and keeps the copy; written when «Tu cuenta» closes, like «Borrar …».
    hideRecovered: (entity: EntityName, id: string, dataScope?: string) =>
      run((current) => current.engine.withRecoveredList(() => hideRecovered(current.store, entity, id)), { dataScope, background: true, failure: NOTICE_FAILED }),
    showHiddenRecovered: (dataScope?: string) =>
      run((current) => current.engine.withRecoveredList(() => showHiddenRecovered(current.store)), { dataScope, failure: NOTICE_FAILED }),
    discardParked,
    setMessage,
    submitPassphrase,
    enterWithoutKey,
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

export type { PasswordChange };
