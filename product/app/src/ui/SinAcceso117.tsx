import type { SinAcceso117Props } from './SinAcceso117.web';
import { SIN_ACCESO_TEXTO117, SIN_ACCESO_TITULO117 } from '../order/people117';
import { Door } from '../shell/Door';
import { SystemButton } from './system/Button';

export type { SinAcceso117Props } from './SinAcceso117.web';

export function SinAcceso117({ onSignOut, busy = false, message = '' }: SinAcceso117Props) {
  return (
    <Door
      title={SIN_ACCESO_TITULO117}
      body={message !== '' ? `${SIN_ACCESO_TEXTO117} ${message}` : SIN_ACCESO_TEXTO117}
    >
      <SystemButton
        label="Cerrar sesión"
        busy={busy}
        onPress={() => {
          void onSignOut();
        }}
      />
    </Door>
  );
}
