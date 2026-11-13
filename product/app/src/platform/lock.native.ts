import * as LocalAuthentication from 'expo-local-authentication';

export type UnlockResult = 'ok' | 'cancelado' | 'sin-bloqueo-del-sistema';

export const lockSupported = true;

/** The system PIN or biometrics only protect the screen; encryption comes from SQLCipher. */
export async function unlock(): Promise<UnlockResult> {
  const level = await LocalAuthentication.getEnrolledLevelAsync();
  if (level === LocalAuthentication.SecurityLevel.NONE) return 'sin-bloqueo-del-sistema';
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Desbloquear MACA',
    cancelLabel: 'Cancelar',
    disableDeviceFallback: false,
  });
  return result.success ? 'ok' : 'cancelado';
}
