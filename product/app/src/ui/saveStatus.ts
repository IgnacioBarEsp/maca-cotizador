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
  /** #399: copies left on this phone after the account was restored, each one a row of «Guardado y avisos». */
  recovered?: number;
  /** #399: the browser says it has no network (`navigator.onLine`); unknown on the phone until a sync fails. */
  online?: boolean;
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
 * same rows that «Guardado y avisos» shows: rejected changes, conflicts and the copies to capture again.
 * #402 (review 6): connection, retry and notices are separate facts. A server that answered and asked to retry (413,
 * 429, a cut batch) is not «Sin conexión»; no network stays visible next to the notices; and a linked phone says
 * nothing is saved before its first sync report, which on the phone is also the first word about the network.
 */
export function saveStatus({ linked, state, revoked, pending, notices, recovered = 0, online }: SaveInput): SaveStatus {
  // Until the next pass the report stays 'revoked'; when only the account left, its own notice says why (rerevisión 2, m5).
  if (state === 'revoked' && revoked === 'account') return { label: 'Tu cuenta ya no tiene acceso', tone: 'warn', needsAction: true };
  if (state === 'revoked') return { label: 'Entra otra vez con tu cuenta', tone: 'warn', needsAction: true };
  // A rejected change still needs her on a phone without an account (it was linked when the account refused it), so
  // the rows to resolve outrank «Solo en este teléfono», as the old notice of Ajustes did (NUBE-174E).
  const resolve = notices + recovered;
  if (!linked) return resolve > 0 ? { label: `${resolve} por resolver`, tone: 'warn', needsAction: true } : { label: 'Solo en este teléfono', tone: 'calm', needsAction: false };
  if (state === 'needs_password') return { label: 'Escribe otra vez tu contraseña', tone: 'warn', needsAction: true };
  if (state === 'update_required') return { label: 'Actualiza la app para seguir guardando', tone: 'warn', needsAction: true };
  // The engine only reports 'offline' after a NetworkError; the browser may know it earlier through navigator.onLine.
  const offline = online === false || state === 'offline';
  if (resolve > 0) return { label: offline ? `Sin conexión · ${resolve} por resolver` : `${resolve} por resolver`, tone: 'warn', needsAction: true };
  if (offline) return { label: pending > 0 ? `Sin conexión · ${pending} solo en este teléfono` : 'Sin conexión', tone: 'calm', needsAction: false };
  // 'backoff' always follows an answer of the server (an error status or a cut batch), never a missing network.
  if (state === 'backoff') return { label: pending > 0 ? `Reintentando · ${pending} por enviar` : 'Reintentando…', tone: 'calm', needsAction: false };
  if (pending > 0) return { label: pending === 1 ? 'Guardando 1 cambio…' : `Guardando ${pending} cambios…`, tone: 'calm', needsAction: false };
  if (state === null) return { label: 'Comprobando…', tone: 'calm', needsAction: false };
  return { label: 'Guardado', tone: 'ok', needsAction: false };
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
  /** ISO time of the last sync with the account, for «Guardado · hora». */
  lastSyncAt: string | null;
  /** The shop's clock for that time; injected so the words can be tested without a time zone. */
  clock: (at: string) => string;
}

/**
 * What the «Guardado y avisos» row of Ajustes says (#174, B-R2, P-25): the same states as the bar (#399, lote 1), and
 * «Guardado» carries the time of the last read of the account.
 */
export function savingSummary(input: SavingSummaryInput): SaveStatus {
  const base = saveStatus(input);
  if (base.label === 'Guardado' && input.lastSyncAt) {
    const time = input.clock(input.lastSyncAt);
    if (time) return { ...base, label: `Guardado · ${time}` };
  }
  return base;
}

/**
 * The line under the state in «Guardado y avisos» (#402, review 5). It reads the same counts as `saveStatus`, never its
 * words, so a 'synced' pass that left rejections or recovered copies behind (the engine ends 'synced' with failed ops)
 * cannot say that everything is in the account, and an expired password cannot say that nothing waits.
 */
export function savingDetail({ linked, state, revoked, pending, notices, recovered = 0, online }: SaveInput): string {
  const resolve = notices + recovered;
  const parts: string[] = [];
  if (pending > 0) parts.push(`${pending} ${pending === 1 ? 'cambio' : 'cambios'} por enviar.`);
  if (resolve > 0) parts.push('Revisa abajo lo que falta resolver.');
  if (parts.length === 0) parts.push('No hay nada pendiente.');
  // Without an account an old report of it says nothing true, except that the session was closed.
  const shown = state === 'revoked' || (linked && state !== null) ? (online === false && state !== 'revoked' ? 'offline' : state) : null;
  if (shown === 'synced' && (pending > 0 || resolve > 0)) parts.push('Estado: tu cuenta respondió, pero lo de abajo sigue solo en este teléfono.');
  else if (shown) parts.push(`Estado: ${syncStateName({ state: shown, revoked })}.`);
  return parts.join(' ');
}

/** The sync state in «Guardado y avisos». An account that left the allowlist is not a phone that was revoked (m5). */
export function syncStateName({ state, revoked }: { state: SyncStateName; revoked?: 'device' | 'account' | null }): string {
  if (state === 'revoked' && revoked === 'account') return 'tu cuenta ya no tiene acceso a MACA';
  return STATE_NAMES[state] ?? state;
}
