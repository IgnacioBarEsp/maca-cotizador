// Web implementation of the spike: no lock yet. In the product the web opens with the passphrase that
// derives the storage key (web-crypto.ts), and the inactivity lock is a screen lock (D-020, D-033).
export type UnlockResult = 'ok' | 'cancelado' | 'sin-bloqueo-del-sistema';

export const lockSupported = false;

export async function unlock(): Promise<UnlockResult> {
  return 'ok';
}
