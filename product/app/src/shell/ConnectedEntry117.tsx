import { useRef } from 'react';
import { Platform, useColorScheme } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import type { SessionApi } from './useSession';
import { submitEntry117 } from './submitEntry117';
import { Entry117 } from '../ui/Entry117';
import { useTextScale } from '../ui/textScale';
import type { EntryAttempt, EntryCopy, EntryResult } from '../ui/Entry117';
import { welcomePhoto117, welcomeFlower117 } from './welcomeMedia117';

const installed = (require('../../app.json') as { readonly expo: { readonly version: string } }).expo.version;

const copy: EntryCopy = {
  connected: true,
  note: '',
  requestIntro: 'Una administradora del taller revisará tu solicitud.',
  emailLabel: 'Correo',
  keyLabel: 'Contraseña',
  repeatLabel: 'Repite la contraseña',
  keyPlaceholder: 'Al menos 8 caracteres',
  minLength: 1,
  createMinLength: 8,
  recoveryLabel: 'Enviar enlace',
  pendingText: 'Cuando te den acceso, inicia sesión.',
  failure: 'No se pudo completar la solicitud. Vuelve a intentarlo.',
};

export function ConnectedEntry117({
  api,
  allowGuest,
  photo = welcomePhoto117,
  flower = welcomeFlower117,
  notice,
}: {
  api: SessionApi;
  allowGuest: boolean;
  /** #594: why the linked account is here (password, disconnection, update); it takes the place of the welcome note. */
  notice?: string;
  photo?: ImageSourcePropType;
  flower?: ImageSourcePropType;
}) {
  const night = useColorScheme() === 'dark';
  const linked = Boolean(api.session?.linkedCode);
  const scale = useTextScale();
  const guestAllowed = allowGuest && !api.session?.linkedCode;
  // An account held by its state has no workshop to go back to: «Volver al taller» would open this entry again (#594).
  const showBack = api.welcomeReplay && (linked || guestAllowed) && !notice;
  const submitLock = useRef<Promise<EntryResult> | null>(null);

  const onGuest = (): void => {
    if (!guestAllowed || api.busy) return;
    void api.finishWelcome();
  };

  const onBack = (): void => {
    if (!showBack || api.busy) return;
    void api.finishWelcome();
  };

  const submit = (attempt: EntryAttempt): Promise<EntryResult> => {
    const inFlight = submitLock.current;
    if (inFlight !== null) return inFlight;

    const locked = submitEntry117(api, attempt).finally(() => {
      submitLock.current = null;
    });
    submitLock.current = locked;
    return locked;
  };

  return (
    <Entry117
      night={night}
      textScale={Platform.OS === 'web' ? scale : 1}
      installed={installed}
      photo={photo}
      flower={flower}
      allowGuest={guestAllowed}
      onGuest={onGuest}
      {...(showBack ? { onBack } : {})}
      submit={submit}
      copy={notice ? { ...copy, accountNote: notice } : copy}
    />
  );
}
