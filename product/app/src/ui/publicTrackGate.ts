// La página pública de seguimiento (#560) se abre en `/seguimiento` sin sesión: App.tsx la elige antes de montar Root.
import { TRACK_PATH117 } from '../order/track117';

export function isPublicTrackPath117(location: { pathname?: string } | null | undefined): boolean {
  const path = typeof location?.pathname === 'string' ? location.pathname : '';
  return path === TRACK_PATH117 || path === `${TRACK_PATH117}/`;
}
