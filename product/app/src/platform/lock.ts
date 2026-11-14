// Web implementation: the system lock is not available in a browser. The web opens with the passphrase that
// derives the storage key (store.ts), and the inactivity lock asks for it again while the key stays in memory
// so sync goes on (D-020, D-033, review N6).
export type UnlockResult = 'ok' | 'cancelado' | 'sin-bloqueo-del-sistema';

export const lockSupported = false;

export async function unlock(): Promise<UnlockResult> {
  return 'ok';
}
