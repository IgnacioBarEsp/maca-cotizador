import { View } from 'react-native';
import { REFRESH_FAILED } from '../shell/session-action';
import type { SessionApi } from '../shell/useSession';
import { Button, Notice } from './kit';

/**
 * R4 (Fable): the notice of a view not read again is a state, not an event. It stays while the session says
 * `viewStale` and goes only when a read works; leaving the screen or another message never takes it away.
 */
export function StaleViewNotice({ api, label = 'Volver a leer' }: { api: Pick<SessionApi, 'viewStale' | 'reread' | 'busy'>; label?: string }) {
  if (!api.viewStale) return null;
  return (
    <View>
      <Notice tone="warn">{REFRESH_FAILED}</Notice>
      <Button variant="outline" label={label} disabled={api.busy} onPress={() => void api.reread()} />
    </View>
  );
}
