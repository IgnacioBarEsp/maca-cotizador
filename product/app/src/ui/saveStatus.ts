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
  if (!linked) return { label: 'Guardado solo aquí', tone: 'calm', needsAction: false };
  if (state === 'needs_password') return { label: 'Escribe otra vez tu contraseña', tone: 'warn', needsAction: true };
  if (state === 'update_required') return { label: 'Actualiza la app para seguir guardando', tone: 'warn', needsAction: true };
  if (notices > 0) return { label: notices === 1 ? '1 aviso por revisar' : `${notices} avisos por revisar`, tone: 'warn', needsAction: true };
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

/** The sync state in «Tu cuenta y este teléfono». An account that left the allowlist is not a phone that was revoked (m5). */
export function syncStateName({ state, revoked }: { state: SyncStateName; revoked?: 'device' | 'account' | null }): string {
  if (state === 'revoked' && revoked === 'account') return 'tu cuenta ya no tiene acceso a MACA';
  return STATE_NAMES[state] ?? state;
}
