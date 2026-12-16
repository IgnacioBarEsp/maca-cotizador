import { useState } from 'react';
import { REFRESH_FAILED } from '../shell/session-action';
import type { SessionApi } from '../shell/useSession';
import { Notice } from './system/Notice';

export type RereadStatus = 'idle' | 'reading' | 'failed';

/** R5 (AA): reading again shows it is busy, and a read that fails again says so instead of looking like nothing. */
export function rereadLook(status: RereadStatus, label: string, busy: boolean): { label: string; disabled: boolean; line: string | null } {
  return {
    label: status === 'reading' ? 'Leyendo…' : label,
    disabled: busy || status === 'reading',
    line: status === 'failed' ? 'No se pudo volver a leer. Prueba otra vez.' : null,
  };
}

/** The message a screen with the fixed notice shows: the notice already says REFRESH_FAILED, so it is never repeated. */
export function screenMessage(message: string): string {
  return message === REFRESH_FAILED ? '' : message;
}

/**
 * R4 (Fable): the notice of a view not read again is a state, not an event. It stays while the session says
 * `viewStale` and goes only when a read works; leaving the screen or another message never takes it away. Al lado del
 * texto el botón dice «Volver a leer» para que quepa; el lector oye de qué: «Volver a leer el pedido».
 */
export function StaleViewNotice({ api, label = 'Volver a leer' }: { api: Pick<SessionApi, 'viewStale' | 'reread' | 'busy'>; label?: string }) {
  const [status, setStatus] = useState<RereadStatus>('idle');
  if (!api.viewStale) return null;
  const look = rereadLook(status, label, api.busy);
  const reread = () => {
    setStatus('reading');
    void api.reread().then((ok) => setStatus(ok ? 'idle' : 'failed'), () => setStatus('failed'));
  };
  return <Notice tone="ocre" text={look.line ? `${REFRESH_FAILED} ${look.line}` : REFRESH_FAILED}
    action={{ label: status === 'reading' ? look.label : 'Volver a leer', accessibilityLabel: look.label, disabled: look.disabled, onPress: reread }} />;
}
