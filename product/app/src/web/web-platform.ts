// Browser-only helpers for the offline web path (D-021). Every function is safe to call on web only.

/** 'activo', 'no-soportado' or 'error: <name>' with the browser's reason, to diagnose blocked storage or private windows. */
export type ServiceWorkerState = string;

export async function registerServiceWorker(): Promise<ServiceWorkerState> {
  if (!('serviceWorker' in navigator)) return 'no-soportado';
  try {
    await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    return 'activo';
  } catch (error) {
    return `error: ${error instanceof Error ? error.name : 'desconocido'}`;
  }
}

/** Asks the browser not to evict this origin's storage; the answer is shown to the user. */
export async function requestPersistence(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

/**
 * Only one tab may hold the local database. The lock is kept until the tab closes; a second tab
 * learns immediately that it cannot work. On reload, briefly retry because the prior document
 * may still hold the lock; otherwise refuse immediately.
 */
export function acquireSingleTabLock(onResult: (acquired: boolean) => void): void {
  if (!navigator.locks?.request) {
    onResult(true);
    return;
  }
  const isReload =
    typeof performance !== 'undefined' &&
    (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'reload';

  const request = (retriesLeft: number): void => {
    void navigator.locks.request('maca-pestana-activa', { ifAvailable: true }, (lock) => {
      if (lock) {
        onResult(true);
        // Holding the promise open keeps the lock for the lifetime of the tab.
        return new Promise<void>(() => undefined);
      }
      if (isReload && retriesLeft > 0) {
        setTimeout(() => request(retriesLeft - 1), 100);
        return undefined;
      }
      onResult(false);
      return undefined;
    }).catch(() => onResult(false));
  };

  request(isReload ? 5 : 0);
}

export function isStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches;
}

export function isIos(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
