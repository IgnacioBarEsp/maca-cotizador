// The saving state of the brand bar in plain words (Nielsen heuristic 1, visibility of system status). It never says
// «Todo guardado» while something needs the florist: a password, an update, a rejected change or a conflict (review M3).
export interface SaveInput {
  linked: boolean;
  state: 'synced' | 'offline' | 'backoff' | 'needs_password' | 'revoked' | 'update_required' | null;
  pending: number;
  notices: number;
}

export interface SaveStatus {
  label: string;
  tone: 'ok' | 'calm' | 'warn';
  /** True when tapping the state should open «Este teléfono y tu cuenta». */
  needsAction: boolean;
}

export function saveStatus({ linked, state, pending, notices }: SaveInput): SaveStatus {
  if (!linked) return { label: 'Guardado solo aquí', tone: 'calm', needsAction: false };
  if (state === 'needs_password') return { label: 'Escribe otra vez tu contraseña', tone: 'warn', needsAction: true };
  if (state === 'revoked') return { label: 'Entra otra vez con tu cuenta', tone: 'warn', needsAction: true };
  if (state === 'update_required') return { label: 'Actualiza la app para seguir guardando', tone: 'warn', needsAction: true };
  if (notices > 0) return { label: notices === 1 ? '1 aviso por revisar' : `${notices} avisos por revisar`, tone: 'warn', needsAction: true };
  if (pending > 0 && (state === 'offline' || state === 'backoff')) return { label: `${pending} por enviar al tener internet`, tone: 'calm', needsAction: false };
  if (pending > 0) return { label: pending === 1 ? 'Guardando 1 cambio…' : `Guardando ${pending} cambios…`, tone: 'calm', needsAction: false };
  return { label: 'Todo guardado', tone: 'ok', needsAction: false };
}
