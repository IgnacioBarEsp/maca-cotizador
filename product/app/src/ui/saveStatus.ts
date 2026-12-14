// The saving state of the brand bar in plain words (Nielsen heuristic 1, visibility of system status). It never says
// «Todo guardado» while something needs the florist: a password, an update, a rejected change or a conflict (review M3).
type SyncStateName = 'synced' | 'offline' | 'backoff' | 'needs_password' | 'revoked' | 'update_required';

export interface SaveInput {
  linked: boolean;
  state: SyncStateName | null;
  /** With 'revoked': 'account' when only the account left the allowlist (D-054); signing in again with it cannot work. */
  revoked?: 'device' | 'account' | null;
  pending: number;
  notices: number;
}

export interface SaveStatus {
  label: string;
  tone: 'ok' | 'calm' | 'warn';
  /** True when something needs the florist's attention. */
  needsAction: boolean;
}

export function saveStatus({ linked, state, revoked, pending, notices }: SaveInput): SaveStatus {
  // Until the next pass the report stays 'revoked'; when only the account left, its own notice says why (rerevisión 2, m5).
  if (state === 'revoked' && revoked === 'account') return { label: 'Tu cuenta ya no tiene acceso', tone: 'warn', needsAction: true };
  if (state === 'revoked') return { label: 'Entra otra vez con tu cuenta', tone: 'warn', needsAction: true };
  // A rejected change still needs her on a phone without an account (it was linked when the account refused it), so
  // the notices outrank «Guardado solo aquí», as the old notice of Ajustes did (NUBE-174E).
  const noticeStatus: SaveStatus | null = notices > 0
    ? { label: notices === 1 ? '1 aviso por revisar' : `${notices} avisos por revisar`, tone: 'warn', needsAction: true } : null;
  if (!linked) return noticeStatus ?? { label: 'Guardado solo aquí', tone: 'calm', needsAction: false };
  if (state === 'needs_password') return { label: 'Escribe otra vez tu contraseña', tone: 'warn', needsAction: true };
  if (state === 'update_required') return { label: 'Actualiza la app para seguir guardando', tone: 'warn', needsAction: true };
  if (noticeStatus) return noticeStatus;
  if (pending > 0 && (state === 'offline' || state === 'backoff')) return { label: `${pending} por enviar al tener internet`, tone: 'calm', needsAction: false };
  if (pending > 0) return { label: pending === 1 ? 'Guardando 1 cambio…' : `Guardando ${pending} cambios…`, tone: 'calm', needsAction: false };
  return { label: 'Todo guardado', tone: 'ok', needsAction: false };
}

const STATE_NAMES: Record<SyncStateName, string> = {
  synced: 'todo está guardado y al día',
  offline: 'sin internet; se envía solo cuando vuelva',
  backoff: 'no hubo respuesta; se vuelve a intentar solo',
  needs_password: 'escribe otra vez tu contraseña para seguir',
  revoked: 'este teléfono se desconectó de la cuenta',
  update_required: 'hay que actualizar la app',
};

export interface SavingSummaryInput extends SaveInput {
  /** Changes that met another phone's change at the same time (the conflict state of B-R2). */
  conflicts: number;
  /** ISO time of the last sync with the account, for «Todo guardado · hora». */
  lastSyncAt: string | null;
  /** The shop's clock for that time; injected so the words can be tested without a time zone. */
  clock: (at: string) => string;
}

/**
 * What the «Guardado y avisos» row of Ajustes says (#174, B-R2, P-25): the state is read on entering Ajustes and its
 * detail is one tap away. Three everyday states have their own words: «Todo guardado · hora», «Sin conexión · N en
 * espera» and the conflict; the rest keep the words of `saveStatus`, so it still never says «Todo guardado» while
 * something needs the florist (review M3).
 */
export function savingSummary(input: SavingSummaryInput): SaveStatus {
  const base = saveStatus(input);
  const { linked, state, pending, notices, conflicts, lastSyncAt, clock } = input;
  // A password, a disconnected phone or a required update outranks the conflict: the row must still ask for that
  // action (review NUBE-174B, M1; scenario «Password to type again»).
  const blocked = state === 'needs_password' || state === 'revoked' || state === 'update_required';
  if (!blocked && base.tone === 'warn' && notices > 0 && conflicts === notices) {
    return { ...base, label: conflicts === 1 ? '1 cambio con conflicto' : `${conflicts} cambios con conflicto` };
  }
  if (base.tone === 'warn' || !linked) return base;
  if (pending > 0 && state === 'offline') return { ...base, label: `Sin conexión · ${pending} en espera` };
  if (pending > 0 && state === 'backoff') return { ...base, label: `Sin respuesta · ${pending} en espera` };
  if (base.label === 'Todo guardado' && lastSyncAt) {
    const time = clock(lastSyncAt);
    if (time) return { ...base, label: `Todo guardado · ${time}` };
  }
  return base;
}

/** The sync state in «Guardado y avisos». An account that left the allowlist is not a phone that was revoked (m5). */
export function syncStateName({ state, revoked }: { state: SyncStateName; revoked?: 'device' | 'account' | null }): string {
  if (state === 'revoked' && revoked === 'account') return 'tu cuenta ya no tiene acceso a MACA';
  return STATE_NAMES[state] ?? state;
}
