import type { SaveState } from './system/SaveIndicator';
// The saving state of the brand bar in plain words (Nielsen heuristic 1, visibility of system status). It never says
// «Guardado» while something needs the florist: a password, an update, a rejected change or a conflict (review M3).
type SyncStateName = 'synced' | 'offline' | 'backoff' | 'needs_password' | 'revoked' | 'update_required';

export interface SaveInput {
  linked: boolean;
  state: SyncStateName | null;
  /** With 'revoked': 'account' when only the account left the allowlist (D-054); signing in again with it cannot work. */
  revoked?: 'device' | 'account' | null;
  pending: number;
  notices: number;
  /** #399: copies left on this phone after the account was restored, each one a row of «Guardado». */
  recovered?: number;
  /** #399: the browser says it has no network (`navigator.onLine`); unknown on the phone until a sync fails. */
  online?: boolean;
  /**
   * Review B: of the rows to resolve, those that never reached the account, recovered copies included (defaults to
   * `recovered`). A rejected edit kept the saved version and a conflict saved the first one: those are not counted.
   */
  onlyHere?: number;
}

export interface SaveStatus {
  label: string;
  tone: 'ok' | 'calm' | 'warn';
  /** True when something needs the florist's attention. */
  needsAction: boolean;
}

/**
 * Lote 1 (#399, E3): truthful states. «Guardado» only when a sync report says the account has everything; «Sin
 * conexión · N solo en este teléfono» when there is no network, also with nothing waiting; «N por resolver» counts the
 * same rows that «Guardado» shows: rejected changes, conflicts and the copies to capture again.
 * #402 (review 6): connection, retry and notices are separate facts. A server that answered and asked to retry (413,
 * 429, a cut batch) is not «Sin conexión»; no network stays visible next to the notices; and a linked phone says
 * nothing is saved before its first sync report, which on the phone is also the first word about the network.
 */
/** The detail of «Sin conexión» with nothing waiting (Fable, Major 6 and J): one text for the app and the system. */
export const OFFLINE_EMPTY_DETAIL = 'Todo lo anterior ya está en la cuenta. Lo nuevo se guardará en este teléfono hasta que vuelva la red.';

/**
 * The state of the save indicator, the one decision behind its text (lote 1 and the base system of lote 2). The order:
 * rows to resolve, then no account, then what is only here, then no network, then «Comprobando…», then «Guardado».
 */
export function saveStateOf({ linked, state, pending, notices, recovered = 0, online }: SaveInput): SaveState {
  // A password, an update or a phone that lost its access is one more thing to resolve; its line in «Guardado y
  // avisos» says which (`savingDetail`), so «revoked» stays ahead of «Solo en este teléfono» (rerevisión 2, m5).
  const blocked = state === 'revoked' || (linked && (state === 'needs_password' || state === 'update_required')) ? 1 : 0;
  // A rejected change still needs her on a phone without an account (NUBE-174E).
  const resolve = notices + recovered + blocked;
  // The engine only reports 'offline' after a NetworkError; the browser may know it earlier through navigator.onLine.
  const offline = linked && (online === false || state === 'offline');
  if (resolve > 0) return { kind: 'por-resolver', count: resolve, offline };
  if (!linked) return { kind: 'sin-cuenta' };
  if (pending > 0) return offline ? { kind: 'sin-conexion', local: pending } : { kind: 'por-guardar', local: pending };
  // Fable (Major 6): «Sin conexión» alone, never «Guardado» without network.
  if (offline) return { kind: 'sin-conexion', local: 0 };
  if (state === null || state === 'backoff') return { kind: 'comprobando' };
  return { kind: 'guardado' };
}

/** The closed list of texts (R2 de Fable, punto 9), written once: the app's row and the system's indicator say it. */
export function saveStateText(state: SaveState): string {
  switch (state.kind) {
    case 'guardado': return 'Guardado';
    case 'sin-conexion': return state.local > 0 ? `Sin conexión · ${state.local} solo aquí` : 'Sin conexión';
    case 'por-guardar': return `Por guardar · ${state.local} solo aquí`;
    case 'por-resolver': return `${state.offline ? 'Sin conexión · ' : ''}${state.count} por resolver`;
    case 'comprobando': return 'Comprobando…';
    case 'sin-cuenta': return 'Solo en este teléfono';
  }
}

export function saveStatus(input: SaveInput): SaveStatus {
  const state = saveStateOf(input);
  const tone = state.kind === 'por-resolver' ? 'warn' : state.kind === 'guardado' ? 'ok' : 'calm';
  return { label: saveStateText(state), tone, needsAction: state.kind === 'por-resolver' };
}

const STATE_NAMES: Record<SyncStateName, string> = {
  synced: 'todo está guardado en tu cuenta y al día',
  offline: 'sin internet; se envía solo cuando vuelva',
  backoff: 'la cuenta respondió pero no lo recibió todo; se vuelve a intentar solo',
  needs_password: 'escribe otra vez tu contraseña para seguir',
  revoked: 'este teléfono se desconectó de la cuenta',
  update_required: 'hay que actualizar la app',
};

export interface SavingSummaryInput extends SaveInput {
  /** Changes that met another phone's change at the same time (the conflict state of B-R2). */
  conflicts: number;
  /** ISO time of the last sync with the account, for «Al día · hora». */
  lastSyncAt: string | null;
  /** The shop's clock for that time; injected so the words can be tested without a time zone. */
  clock: (at: string) => string;
}

/**
 * What the «Guardado» row of Ajustes says (#174, B-R2, P-25): the same states as the bar (#399, lote 1), and
 * «Guardado» becomes «Al día» with the time of the last read of the account.
 */
export function savingSummary(input: SavingSummaryInput): SaveStatus {
  const base = saveStatus(input);
  if (base.label === 'Guardado' && input.lastSyncAt) {
    const time = input.clock(input.lastSyncAt);
    if (time) return { ...base, label: `Al día · ${time}` };
  }
  return base;
}

/**
 * The line under the state in «Guardado» (#402, review 5). It reads the same counts as `saveStatus`, never its
 * words, so a 'synced' pass that left rejections or recovered copies behind (the engine ends 'synced' with failed ops)
 * cannot say that everything is in the account, and an expired password cannot say that nothing waits.
 */
export function savingDetail({ linked, state, revoked, pending, notices, recovered = 0, online, onlyHere = recovered }: SaveInput): string {
  const resolve = notices + recovered;
  const parts: string[] = [];
  // R2 de Fable, punto 9: the headline counts a blocked account as one thing to resolve; this line says what to do.
  const action = state === 'revoked' ? (revoked === 'account' ? 'Tu cuenta ya no tiene acceso a MACA.' : 'Entra otra vez con tu cuenta en «Cuenta».')
    : linked && state === 'needs_password' ? 'Escribe otra vez tu contraseña en «Cuenta».'
      : linked && state === 'update_required' ? 'Actualiza la app para seguir guardando.' : null;
  if (action) parts.push(action);
  if (pending > 0) parts.push(`${pending} ${pending === 1 ? 'cambio' : 'cambios'} por enviar.`);
  if (resolve > 0) parts.push('Revisa abajo lo que falta resolver.');
  if (parts.length === 0 && linked && online === false || parts.length === 0 && linked && state === 'offline') {
    // Fable (Major 6): the line of «Sin conexión» with nothing waiting.
    return OFFLINE_EMPTY_DETAIL;
  }
  if (parts.length === 0) parts.push('No hay nada pendiente.');
  if (action) return parts.join(' ');
  // Without an account an old report of it says nothing true, except that the session was closed.
  const shown = state === 'revoked' || (linked && state !== null) ? (online === false && state !== 'revoked' ? 'offline' : state) : null;
  // Review B: after a pass that answered, each case is told apart; each row below already says what happened to it.
  if (shown === 'synced' && resolve > 0) parts.push(syncedWithRows(resolve, Math.min(onlyHere, resolve)));
  else if (shown === 'synced' && pending > 0) parts.push('Tu cuenta respondió; lo nuevo se envía solo.');
  else if (shown) parts.push(`${sentence(syncStateName({ state: shown, revoked }))}.`);
  return parts.join(' ');
}

const sentence = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

function syncedWithRows(resolve: number, onlyHere: number): string {
  if (onlyHere === 0) return 'Tu cuenta respondió; abajo dice qué pasó con cada cambio.';
  if (onlyHere === resolve) return 'Tu cuenta respondió, pero lo de abajo sigue solo en este teléfono.';
  return `Tu cuenta respondió; ${onlyHere} de los avisos de abajo ${onlyHere === 1 ? 'sigue' : 'siguen'} solo en este teléfono.`;
}

/** The sync state in «Guardado». An account that left the allowlist is not a phone that was revoked (m5). */
export function syncStateName({ state, revoked }: { state: SyncStateName; revoked?: 'device' | 'account' | null }): string {
  if (state === 'revoked' && revoked === 'account') return 'tu cuenta ya no tiene acceso a MACA';
  return STATE_NAMES[state] ?? state;
}
