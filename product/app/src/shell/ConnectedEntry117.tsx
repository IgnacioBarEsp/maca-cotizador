import { useEffect, useRef, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import type { SessionApi } from './useSession';
import { submitEntry117 } from './submitEntry117';
import { Entry117 } from '../ui/Entry117';
import { UPDATE_REQUIRED_117 } from './entryPolicy117';
import { useTextScale } from '../ui/textScale';
import type { EntryAttempt, EntryCopy, EntryResult } from '../ui/Entry117';
import { welcomePhoto117, welcomeFlower117 } from './welcomeMedia117';

const installed = (require('../../app.json') as { readonly expo: { readonly version: string } }).expo.version;

export const UPDATE_FAILED_117 = 'No pude obtener la versión más reciente de MACA. Reintenta.';
export const UPDATE_WAIT_TIMEOUT_117 = 5000;

const activatedWorkers117 = new WeakSet<object>();

type Worker117 = {
  state?: string;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

type Registration117 = {
  update?: () => Promise<unknown> | unknown;
  installing?: Worker117 | null;
  waiting?: Worker117 | null;
  active?: Worker117 | null;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

type ServiceWorkerContainer117 = {
  controller?: Worker117 | null;
  getRegistration?: () => Promise<Registration117 | undefined>;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

function listen117(target: unknown, type: 'statechange' | 'controllerchange' | 'updatefound', listener: () => void): () => void {
  if (!target || typeof target !== 'object') return () => {};
  const record = target as Record<string, unknown>;
  const add = record.addEventListener;
  const remove = record.removeEventListener;
  if (typeof add === 'function') {
    add.call(target, type, listener);
    return () => {
      if (typeof remove === 'function') remove.call(target, type, listener);
    };
  }
  const key = type === 'statechange' ? 'onstatechange' : type === 'controllerchange' ? 'oncontrollerchange' : 'onupdatefound';
  const previous = record[key];
  try {
    record[key] = listener;
  } catch {
    return () => {};
  }
  return () => {
    if (record[key] !== listener) return;
    try {
      if (previous === undefined) delete record[key];
      else record[key] = previous;
    } catch {
      // A read-only target has nothing to clean up.
    }
  };
}

function withTimeout117<T>(pending: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('timeout'));
    }, ms);
    pending.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** Waits for the incoming worker to activate (or for a real controller change), bounding the wait and cleaning up. */
function waitForIncomingWorker117(
  container: ServiceWorkerContainer117,
  registration: Registration117,
  initialController: Worker117 | null,
  initialActive: Worker117 | null,
  timeoutMs: number,
): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cleanups: (() => void)[] = [];
    const watched = new Set<Worker117>();

    const finish = (ready: boolean): void => {
      if (done) return;
      done = true;
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      for (const cleanup of cleanups.splice(0)) cleanup();
      resolve(ready);
    };

    function watch(worker: Worker117 | null | undefined): void {
      if (!worker || typeof worker !== 'object' || watched.has(worker)) return;
      watched.add(worker);
      const remove = listen117(worker, 'statechange', check);
      if (done) remove();
      else cleanups.push(remove);
    }

    function check(): void {
      if (done) return;
      const controller = container.controller ?? null;
      if (controller !== null && controller !== initialController) {
        finish(true);
        return;
      }
      const active = registration.active ?? null;
      if (active !== null && active !== initialActive && (active.state === 'activated' || active.state === undefined)) {
        finish(true);
        return;
      }
      const incoming = [registration.installing ?? null, registration.waiting ?? null].filter((worker): worker is Worker117 => worker !== null);
      for (const worker of incoming) watch(worker);
      for (const worker of incoming) {
        if (worker.state === 'activated') {
          finish(true);
          return;
        }
      }
      for (const worker of watched) {
        if (worker.state === 'activated') {
          finish(true);
          return;
        }
      }
      if (incoming.length === 0) {
        if ([...watched].some((worker) => worker.state === 'redundant')) finish(false);
      } else if (incoming.every((worker) => worker.state === 'redundant')) {
        finish(false);
      }
    }

    // Attach before reading state: a controller change or activation between reads still resolves immediately.
    const removeController = listen117(container, 'controllerchange', check);
    if (done) {
      removeController();
      return;
    }
    cleanups.push(removeController);
    const removeUpdateFound = typeof registration.addEventListener === 'function' || 'onupdatefound' in registration
      ? listen117(registration, 'updatefound', check)
      : () => {};
    if (done) {
      removeUpdateFound();
      return;
    }
    cleanups.push(removeUpdateFound);
    timer = setTimeout(() => finish(false), timeoutMs);
    try {
      check();
    } catch {
      finish(false);
    }
  });
}

function expoIndexKey117(src: string): string | null {
  let path = src.split(/[?#]/, 1)[0] ?? src;
  try {
    const base = typeof window !== 'undefined' && typeof window.location?.href === 'string'
      ? window.location.href
      : 'https://local.invalid/';
    path = new URL(src, base).pathname;
  } catch {
    // A relative src already stripped of query/hash is enough for the filename check.
  }
  const match = /(?:^|\/)index[-.]([^/]+)\.js$/i.exec(path);
  return match?.[1] ?? null;
}

function scriptSources117(root: unknown): string[] {
  if (!root || typeof root !== 'object') return [];
  const record = root as Record<string, unknown>;
  let nodes: unknown[] = [];
  const query = record.querySelectorAll;
  if (typeof query === 'function') {
    for (const selector of ['script[src]', 'script']) {
      try {
        const found = query.call(root, selector);
        if (found && typeof (found as ArrayLike<unknown>).length === 'number' && (found as ArrayLike<unknown>).length > 0) {
          nodes = Array.from(found as ArrayLike<unknown>);
          break;
        }
      } catch {
        // Try the broader selector or the scripts collection below.
      }
    }
  }
  if (nodes.length === 0 && record.scripts && typeof (record.scripts as ArrayLike<unknown>).length === 'number') {
    nodes = Array.from(record.scripts as ArrayLike<unknown>);
  }
  const sources: string[] = [];
  for (const node of nodes) {
    if (!node || typeof node !== 'object') continue;
    const element = node as Record<string, unknown>;
    let src: unknown;
    if (typeof element.getAttribute === 'function') {
      try {
        src = (element.getAttribute as (name: string) => unknown).call(node, 'src');
      } catch {
        // Fall back to the reflected src property.
      }
    }
    if ((typeof src !== 'string' || src === '') && typeof element.src === 'string') src = element.src;
    if (typeof src === 'string' && src !== '') sources.push(src);
  }
  return sources;
}

function expoIndexHashes117(root: unknown): string[] {
  const hashes = new Set<string>();
  for (const src of scriptSources117(root)) {
    const key = expoIndexKey117(src);
    if (key !== null) hashes.add(key);
  }
  return [...hashes].sort();
}

function currentDocument117(): unknown {
  try {
    const candidate = (globalThis as { document?: unknown }).document;
    if (candidate) return candidate;
  } catch {
    // Fall through to the window document.
  }
  if (typeof window !== 'undefined') {
    const candidate = (window as unknown as { document?: unknown }).document;
    if (candidate) return candidate;
  }
  return null;
}

function parseInertHtml117(html: string): unknown {
  let Parser: unknown;
  try {
    Parser = (globalThis as { DOMParser?: unknown }).DOMParser;
  } catch {
    // Fall through to the window parser.
  }
  if (typeof Parser !== 'function' && typeof window !== 'undefined') {
    Parser = (window as unknown as { DOMParser?: unknown }).DOMParser;
  }
  if (typeof Parser !== 'function') return null;
  try {
    const parser = new (Parser as new () => { parseFromString: (source: string, type: string) => unknown })();
    return parser.parseFromString(html, 'text/html');
  } catch {
    return null;
  }
}

function sameDocumentHost117(responseUrl: unknown, href: string): boolean {
  if (typeof responseUrl !== 'string' || responseUrl === '') return true;
  try {
    const base = new URL(href);
    const received = new URL(responseUrl, href);
    return received.protocol === base.protocol && received.host === base.host && received.pathname === base.pathname;
  } catch {
    return false;
  }
}

function hashesDiffer117(current: string[], received: string[]): boolean {
  if (current.length === 0 || received.length === 0) return false;
  if (current.length !== received.length) return true;
  return current.some((hash, index) => hash !== received[index]);
}

/** After a missing worker change, trusts only a different network shell, never a 200 with the same hash. */
async function networkShellChanged117(href: string, reloadAllowed: () => boolean): Promise<boolean> {
  const runningDocument = currentDocument117();
  if (!reloadAllowed() || !runningDocument) return false;
  let html: string | null = null;
  try {
    html = await withTimeout117(
      (async () => {
        const response = await fetch(href, { cache: 'no-store' });
        if (!response.ok) return null;
        if (!sameDocumentHost117(response.url, href)) return null;
        const text = await response.text();
        return text;
      })(),
      UPDATE_WAIT_TIMEOUT_117,
    );
  } catch {
    return false;
  }
  if (html === null || !reloadAllowed()) return false;
  const currentHashes = expoIndexHashes117(runningDocument);
  if (currentHashes.length === 0) return false;
  const receivedHashes = expoIndexHashes117(parseInertHtml117(html));
  if (!hashesDiffer117(currentHashes, receivedHashes)) return false;
  if (!reloadAllowed()) return false;
  window.location.reload();
  return true;
}

/** Web update for `update_required`: wait for the new worker, verify the shell and reload, leaving local data untouched. */
export async function refreshCurrentVersion117(canReload?: () => boolean): Promise<boolean> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const reloadAllowed = (): boolean => {
    try {
      return canReload ? canReload() : true;
    } catch {
      return false;
    }
  };
  if (!reloadAllowed()) return false;
  try {
    const serviceWorker = (typeof navigator === 'undefined' ? null : navigator.serviceWorker) as unknown as ServiceWorkerContainer117 | null | undefined;
    if (serviceWorker && typeof serviceWorker.getRegistration === 'function') {
      let registration: Registration117 | undefined;
      try {
        registration = await withTimeout117(
          Promise.resolve().then(() => serviceWorker.getRegistration!()),
          UPDATE_WAIT_TIMEOUT_117,
        );
      } catch {
        return false;
      }
      if (!reloadAllowed()) return false;
      if (registration) {
        const activeBefore = registration.active ?? null;
        const controllerBefore = serviceWorker.controller ?? null;
        const hasLifecycle =
          'controller' in serviceWorker ||
          'oncontrollerchange' in serviceWorker ||
          'installing' in registration ||
          'waiting' in registration ||
          'active' in registration ||
          typeof registration.addEventListener === 'function' ||
          'onupdatefound' in registration;
        const update = registration.update;
        if (typeof update === 'function') {
          try {
            await withTimeout117(Promise.resolve().then(() => update.call(registration)), UPDATE_WAIT_TIMEOUT_117);
          } catch {
            return false;
          }
        } else if (!hasLifecycle) {
          return false;
        }
        if (!reloadAllowed()) return false;
        if (hasLifecycle) {
          const readyBefore = [serviceWorker.controller, registration.active].some(
            (worker) => Boolean(worker && typeof worker === 'object' && activatedWorkers117.has(worker)),
          );
          if (!readyBefore) {
            const ready = await waitForIncomingWorker117(
              serviceWorker,
              registration,
              controllerBefore,
              activeBefore,
              UPDATE_WAIT_TIMEOUT_117,
            );
            if (!ready) {
              const pendingIncoming = registration.installing ?? registration.waiting;
              if (pendingIncoming) return false;
              const href = window.location?.href;
              if (typeof href !== 'string' || typeof fetch !== 'function') return false;
              return await networkShellChanged117(href, reloadAllowed);
            }
            for (const worker of [serviceWorker.controller, registration.active, registration.installing, registration.waiting]) {
              if (worker && typeof worker === 'object') activatedWorkers117.add(worker);
            }
          }
          if (!reloadAllowed()) return false;
        }
      }
    }
    const href = window.location?.href;
    if (typeof href !== 'string') return false;
    if (typeof fetch !== 'function') return false;
    const response = await withTimeout117(
      Promise.resolve().then(() => fetch(href, { cache: 'no-store' })),
      UPDATE_WAIT_TIMEOUT_117,
    );
    if (response && response.ok === false) return false;
    if (!reloadAllowed()) return false;
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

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
  const updateLock = useRef<Promise<EntryResult> | null>(null);
  const alive = useRef(true);
  const updateState = useRef({ notice, session: api.session, linkedCode: api.session?.linkedCode ?? null });
  updateState.current.notice = notice;
  updateState.current.session = api.session;
  updateState.current.linkedCode = api.session?.linkedCode ?? null;
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const onGuest = (): void => {
    if (!guestAllowed || api.busy) return;
    void api.finishWelcome();
  };

  const onBack = (): void => {
    if (!showBack || api.busy) return;
    void api.finishWelcome();
  };

  const updateRequired = notice === UPDATE_REQUIRED_117;
  const submit = (attempt: EntryAttempt): Promise<EntryResult> => {
    const inFlight = submitLock.current;
    if (inFlight !== null) return inFlight;

    const pending = submitEntry117(api, attempt);
    const locked = pending.finally(() => {
      submitLock.current = null;
    });
    submitLock.current = locked;
    return locked;
  };

  const update = (): Promise<EntryResult> => {
    const inFlight = updateLock.current;
    if (inFlight !== null) return inFlight;

    const noticeAtStart = notice;
    const sessionAtStart = api.session;
    const linkedAtStart = api.session?.linkedCode ?? null;
    const stillSameUpdate = (): boolean =>
      alive.current &&
      noticeAtStart === UPDATE_REQUIRED_117 &&
      updateState.current.notice === UPDATE_REQUIRED_117 &&
      updateState.current.notice === noticeAtStart &&
      updateState.current.session === sessionAtStart &&
      api.session === sessionAtStart &&
      updateState.current.linkedCode === linkedAtStart &&
      (api.session?.linkedCode ?? null) === linkedAtStart;

    if (alive.current) {
      setUpdateError('');
      setUpdating(true);
    }
    const pending = refreshCurrentVersion117(stillSameUpdate)
      .then((updated): EntryResult => updated
        ? { kind: 'notice', message: '' }
        : { kind: 'error', message: UPDATE_FAILED_117 })
      .then((result) => {
        if (result.kind === 'error' && stillSameUpdate()) setUpdateError(result.message);
        return result;
      })
      .finally(() => {
        updateLock.current = null;
        if (alive.current) setUpdating(false);
      });
    updateLock.current = pending;
    return pending;
  };

  const primaryAction = updateRequired ? {
    label: 'Actualizar',
    busy: updating,
    busyLabel: 'Actualizando…',
    ...(updateError ? { error: updateError } : {}),
    focusOnMount: true,
    onPress: update,
  } : undefined;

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
      {...(primaryAction ? { primaryAction } : { submit })}
      copy={notice ? { ...copy, accountNote: notice } : copy}
    />
  );
}
