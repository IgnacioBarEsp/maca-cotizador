// #594: con la política 117, una cuenta vinculada que no puede llegar a v1.17 ve la entrada v1.17 con su aviso, nunca la
// app anterior (#416). Aquí se monta la entrada conectada y se lee la decisión de Root.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeScreen } from '../ui/mountedDom';
import { ConnectedEntry117, refreshCurrentVersion117, UPDATE_FAILED_117, UPDATE_WAIT_TIMEOUT_117 } from './ConnectedEntry117';
import { entryNotice117, UPDATE_REQUIRED_117 } from './entryPolicy117';
import type { SessionApi } from './useSession';

type Props = Record<string, any>;
const ui = vi.hoisted(() => ({
  entry: null as Record<string, any> | null,
  submit: vi.fn(async () => ({ kind: 'notice', message: '' })),
}));

vi.mock('react-native', () => ({ Platform: { OS: 'web' }, useColorScheme: () => 'light' }));
vi.mock('../ui/textScale', () => ({ useTextScale: () => 1 }));
vi.mock('./submitEntry117', () => ({ submitEntry117: ui.submit }));
vi.mock('../ui/Entry117', () => ({ Entry117: (props: Props) => { ui.entry = props; return null; } }));

const screen = fakeScreen(() => { ui.entry = null; });
const restricted = { allowGuest: false };
let api: Record<string, any>;

const mount = (notice?: string, allowGuest = false) =>
  screen.mount(() => createElement(ConnectedEntry117, { api: api as unknown as SessionApi, allowGuest, ...(notice === undefined ? {} : { notice }) }));

const cleanups: (() => void)[] = [];
const settle = async (): Promise<void> => {
  for (let round = 0; round < 5; round += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};
beforeEach(() => {
  ui.submit.mockClear();
  api = { busy: false, welcomeReplay: true, session: { linkedCode: 'D1', hasCredential: () => true }, report: null, finishWelcome: vi.fn(async () => {}), forgetPassphrase: vi.fn(async () => {}), signOut: vi.fn(async () => true) };
});
afterEach(() => {
  while (cleanups.length > 0) cleanups.pop()!();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const flushMicrotasks = async (): Promise<void> => {
  for (let round = 0; round < 10; round += 1) await Promise.resolve();
};

function okResponse(body: string | null = null): Response {
  return new Response(body, { status: 200, headers: { 'content-type': 'text/html' } });
}

function shellResponse(html: string, url: string): Response {
  const response = okResponse(html);
  Object.defineProperty(response, 'url', { configurable: true, value: url });
  return response;
}

function stubProperty(target: object, key: PropertyKey, value: unknown): void {
  const previous = Object.getOwnPropertyDescriptor(target, key);
  Object.defineProperty(target, key, { configurable: true, enumerable: previous?.enumerable ?? true, writable: true, value });
  cleanups.push(() => {
    if (previous) Object.defineProperty(target, key, previous);
    else Reflect.deleteProperty(target, key);
  });
}

function stubServiceWorker(serviceWorker: unknown): void {
  if (typeof navigator !== 'undefined') {
    try {
      stubProperty(navigator, 'serviceWorker', serviceWorker);
      return;
    } catch {
      // A non-extensible navigator still gets the narrow serviceWorker stub below.
    }
  }
  vi.stubGlobal('navigator', { serviceWorker });
}

// The fake screen only creates its window when mounting; stub just its location once it exists.
function stubReload(): ReturnType<typeof vi.fn> {
  const reload = vi.fn();
  const href = typeof window.location?.href === 'string' ? window.location.href : 'https://maca.example/';
  stubProperty(window, 'location', { href, reload });
  return reload;
}

function fakeWorker(state = 'installing'): Record<string, any> {
  const listeners = new Set<() => void>();
  const worker: Record<string, any> = {
    state,
    listeners,
    addEventListener: vi.fn((type: string, listener: () => void) => {
      if (type === 'statechange') listeners.add(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: () => void) => {
      if (type === 'statechange') listeners.delete(listener);
    }),
  };
  worker.setState = (next: string) => {
    worker.state = next;
    for (const listener of [...listeners]) listener();
  };
  return worker;
}

function stubRunningShell(src: string): void {
  const script = { src, getAttribute: (name: string) => (name === 'src' ? src : null) };
  vi.stubGlobal('document', {
    scripts: [script],
    querySelectorAll: (selector: string) => (selector === 'script[src]' ? [script] : []),
  });
}

function stubInertHtmlParser(): ReturnType<typeof vi.fn> {
  const parse = vi.fn((html: string, _type: string) => {
    const match = /<script[^>]+src=["']([^"']+)["']/i.exec(html);
    const script = match
      ? { src: match[1], getAttribute: (name: string) => (name === 'src' ? match[1] : null) }
      : null;
    return {
      querySelectorAll: (selector: string) => (selector === 'script[src]' && script ? [script] : []),
    };
  });
  class FakeDOMParser117 {
    parseFromString(html: string, type: string) {
      return parse(html, type);
    }
  }
  vi.stubGlobal('DOMParser', FakeDOMParser117);
  return parse;
}

function fakeServiceWorker(registration: Record<string, any>, initialController: Record<string, any>): Record<string, any> {
  const listeners = new Set<() => void>();
  const serviceWorker: Record<string, any> = {
    controller: initialController,
    listeners,
    getRegistration: vi.fn(async () => registration),
    addEventListener: vi.fn((type: string, listener: () => void) => {
      if (type === 'controllerchange') listeners.add(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: () => void) => {
      if (type === 'controllerchange') listeners.delete(listener);
    }),
  };
  serviceWorker.changeController = (next: Record<string, any>) => {
    serviceWorker.controller = next;
    for (const listener of [...listeners]) listener();
  };
  return serviceWorker;
}

describe('ConnectedEntry117 con el aviso del estado (#594)', () => {
  it('needs_password: el aviso toma el lugar de la nota y no hay «Volver al taller»', async () => {
    api.report = { state: 'needs_password' };
    await mount(entryNotice117(restricted, api.session, api.report));
    expect(ui.entry!.copy.accountNote).toBe('Escribe otra vez tu contraseña para seguir. Lo pendiente se conserva.');
    expect(ui.entry!.onBack).toBeUndefined();
    expect(ui.entry!.allowGuest).toBe(false);
    expect(ui.entry!.primaryAction).toBeUndefined();
    expect(typeof ui.entry!.submit).toBe('function');
  });

  it('sin credencial: el mismo aviso de contraseña', async () => {
    api.session = { linkedCode: 'D1', hasCredential: () => false };
    await mount(entryNotice117(restricted, api.session, null));
    expect(ui.entry!.copy.accountNote).toBe('Escribe otra vez tu contraseña para seguir. Lo pendiente se conserva.');
    expect(ui.entry!.onBack).toBeUndefined();
  });

  it('update_required: el aviso de actualizar la app, con CTA visible y sin formulario de login', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    expect(ui.entry!.copy.accountNote).toBe(UPDATE_REQUIRED_117);
    expect(ui.entry!.onBack).toBeUndefined();
    expect(ui.entry!.primaryAction).toMatchObject({ label: 'Actualizar' });
    expect(typeof ui.entry!.primaryAction.onPress).toBe('function');
    // El login oculto no recibe submit: este estado sólo actualiza.
    expect(ui.entry!.submit).toBeUndefined();
    expect(ui.submit).not.toHaveBeenCalled();
  });

  it('update_required: el CTA visible pide la versión vigente con la caché actual y recarga sin borrar datos', async () => {
    api.report = { state: 'update_required' };
    const fetchMock = vi.fn(async () => okResponse());
    const update = vi.fn(async () => {});
    await mount(entryNotice117(restricted, api.session, api.report));
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker({ getRegistration: vi.fn(async () => ({ update })) });
    const action = ui.entry!.primaryAction;
    expect(action.label).toBe('Actualizar');
    const result = await action.onPress();
    expect(fetchMock).toHaveBeenCalledWith(window.location.href, { cache: 'no-store' });
    expect(update).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ kind: 'notice', message: '' });
    expect(ui.submit).not.toHaveBeenCalled();
    expect(api.finishWelcome).not.toHaveBeenCalled();
    expect(api.forgetPassphrase).not.toHaveBeenCalled();
    expect(api.signOut).not.toHaveBeenCalled();
  });

  it('update_required: un doble toque en el CTA no duplica la actualización ni la recarga', async () => {
    api.report = { state: 'update_required' };
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    const fetchMock = vi.fn(async () => {
      await held;
      return okResponse();
    });
    const update = vi.fn(async () => {});
    await mount(entryNotice117(restricted, api.session, api.report));
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker({ getRegistration: vi.fn(async () => ({ update })) });
    const action = ui.entry!.primaryAction;
    const first = action.onPress();
    const second = action.onPress();
    expect(second).toBe(first);
    release();
    await expect(first).resolves.toEqual({ kind: 'notice', message: '' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(ui.submit).not.toHaveBeenCalled();
  });

  it('update_required: si sigue sin obtener la versión, muestra el error en el CTA y permite reintentar', async () => {
    api.report = { state: 'update_required' };
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('sin red'))
      .mockResolvedValueOnce(okResponse());
    await mount(entryNotice117(restricted, api.session, api.report));
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(undefined);
    const action = ui.entry!.primaryAction;
    const first = await action.onPress();
    expect(first).toEqual({ kind: 'error', message: UPDATE_FAILED_117 });
    await settle();
    expect(ui.entry!.primaryAction.error).toBe(UPDATE_FAILED_117);
    expect(ui.entry!.primaryAction.label).toBe('Actualizar');
    expect(reload).not.toHaveBeenCalled();
    expect(ui.submit).not.toHaveBeenCalled();
    expect(api.forgetPassphrase).not.toHaveBeenCalled();

    const retry = ui.entry!.primaryAction;
    const second = await retry.onPress();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(2, window.location.href, { cache: 'no-store' });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(second).toEqual({ kind: 'notice', message: '' });
    await settle();
    expect(ui.entry!.primaryAction.error).toBeUndefined();
    expect(ui.submit).not.toHaveBeenCalled();
    expect(api.finishWelcome).not.toHaveBeenCalled();
    expect(api.forgetPassphrase).not.toHaveBeenCalled();
    expect(api.signOut).not.toHaveBeenCalled();
  });

  it('update_required: espera la activación demorada del worker nuevo antes de verificar y recargar', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const oldWorker = fakeWorker('activated');
    const newWorker = fakeWorker('installing');
    const registration: Record<string, any> = {
      active: oldWorker,
      installing: null,
      waiting: null,
      update: vi.fn(async () => {
        registration.installing = newWorker;
        setTimeout(() => {
          newWorker.setState('activating');
          newWorker.setState('activated');
          registration.active = newWorker;
          registration.installing = null;
        }, 300);
      }),
    };
    const serviceWorker = fakeServiceWorker(registration, oldWorker);
    const fetchMock = vi.fn(async () => okResponse());
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);
    const pending = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(299);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toEqual({ kind: 'notice', message: '' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(window.location.href, { cache: 'no-store' });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(newWorker.listeners.size).toBe(0);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: espera el cambio real de controlador aunque el worker no anuncie statechange', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const oldWorker = fakeWorker('activated');
    const newWorker = fakeWorker('installing');
    const registration: Record<string, any> = {
      active: oldWorker,
      installing: null,
      waiting: null,
      update: vi.fn(async () => {
        registration.installing = newWorker;
        setTimeout(() => {
          newWorker.state = 'activated';
          registration.active = newWorker;
          registration.installing = null;
          serviceWorker.changeController(newWorker);
        }, 200);
      }),
    };
    const serviceWorker = fakeServiceWorker(registration, oldWorker);
    const fetchMock = vi.fn(async () => okResponse());
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);
    const pending = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    expect(reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(199);
    expect(fetchMock).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toEqual({ kind: 'notice', message: '' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(newWorker.listeners.size).toBe(0);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: si el worker entrante ya está activated no espera al timeout', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const oldWorker = fakeWorker('activated');
    const newWorker = fakeWorker('activated');
    const registration: Record<string, any> = {
      active: oldWorker,
      installing: null,
      waiting: newWorker,
      update: vi.fn(async () => {}),
    };
    const serviceWorker = fakeServiceWorker(registration, oldWorker);
    const fetchMock = vi.fn(async () => okResponse());
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);
    const result = await ui.entry!.primaryAction.onPress();
    expect(result).toEqual({ kind: 'notice', message: '' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(newWorker.listeners.size).toBe(0);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: evita la carrera si el controlador cambia entre lecturas', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const oldWorker = fakeWorker('activated');
    const newWorker = fakeWorker('activating');
    const registration: Record<string, any> = {
      active: oldWorker,
      installing: null,
      waiting: null,
      update: vi.fn(async () => {}),
    };
    const serviceWorker = fakeServiceWorker(registration, oldWorker);
    let reads = 0;
    Object.defineProperty(serviceWorker, 'controller', {
      configurable: true,
      get: () => (reads++ === 0 ? oldWorker : newWorker),
    });
    const fetchMock = vi.fn(async () => okResponse());
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);
    const result = await ui.entry!.primaryAction.onPress();
    expect(result).toEqual({ kind: 'notice', message: '' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: si update falla devuelve error, no recarga y el reintento espera al worker', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const oldWorker = fakeWorker('activated');
    const newWorker = fakeWorker('installing');
    const registration: Record<string, any> = {
      active: oldWorker,
      installing: null,
      waiting: null,
      update: vi.fn()
        .mockRejectedValueOnce(new Error('sin red'))
        .mockImplementationOnce(async () => {
          registration.installing = newWorker;
          setTimeout(() => {
            newWorker.setState('activated');
            registration.active = newWorker;
            registration.installing = null;
          }, 100);
        }),
    };
    const serviceWorker = fakeServiceWorker(registration, oldWorker);
    const fetchMock = vi.fn(async () => okResponse());
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);
    const first = await ui.entry!.primaryAction.onPress();
    expect(first).toEqual({ kind: 'error', message: UPDATE_FAILED_117 });
    await flushMicrotasks();
    await vi.runAllTimersAsync();
    expect(ui.entry!.primaryAction.error).toBe(UPDATE_FAILED_117);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    expect(registration.update).toHaveBeenCalledTimes(1);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);

    const second = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    expect(registration.update).toHaveBeenCalledTimes(2);
    expect(fetchMock).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    await expect(second).resolves.toEqual({ kind: 'notice', message: '' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(newWorker.listeners.size).toBe(0);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: si update no responde a tiempo devuelve error sin recargar', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const oldWorker = fakeWorker('activated');
    const registration: Record<string, any> = {
      active: oldWorker,
      installing: null,
      waiting: null,
      update: vi.fn(() => new Promise(() => {})),
    };
    const serviceWorker = fakeServiceWorker(registration, oldWorker);
    const fetchMock = vi.fn(async () => okResponse());
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);
    const pending = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    expect(registration.update).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(UPDATE_WAIT_TIMEOUT_117);
    await expect(pending).resolves.toEqual({ kind: 'error', message: UPDATE_FAILED_117 });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: si el worker no activa a tiempo limpia listeners/timers y el reintento recarga', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const oldWorker = fakeWorker('activated');
    const stuckWorker = fakeWorker('installing');
    const freshWorker = fakeWorker('installing');
    let attempts = 0;
    const registration: Record<string, any> = {
      active: oldWorker,
      installing: null,
      waiting: null,
      update: vi.fn(async () => {
        attempts += 1;
        if (attempts === 1) {
          registration.installing = stuckWorker;
          return;
        }
        registration.installing = freshWorker;
        setTimeout(() => {
          freshWorker.setState('activated');
          registration.active = freshWorker;
          registration.installing = null;
        }, 100);
      }),
    };
    const serviceWorker = fakeServiceWorker(registration, oldWorker);
    const fetchMock = vi.fn(async () => okResponse());
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);
    const first = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    expect(stuckWorker.listeners.size).toBe(1);
    await vi.advanceTimersByTimeAsync(UPDATE_WAIT_TIMEOUT_117);
    await expect(first).resolves.toEqual({ kind: 'error', message: UPDATE_FAILED_117 });
    await flushMicrotasks();
    await vi.runAllTimersAsync();
    expect(ui.entry!.primaryAction.error).toBe(UPDATE_FAILED_117);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    expect(stuckWorker.listeners.size).toBe(0);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);

    const second = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    expect(registration.update).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(100);
    await expect(second).resolves.toEqual({ kind: 'notice', message: '' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(freshWorker.listeners.size).toBe(0);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: con el controlador ya nuevo antes del CTA verifica el documento de red y recarga si cambió el hash', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const newWorker = fakeWorker('activated');
    const registration: Record<string, any> = {
      active: newWorker,
      installing: null,
      waiting: null,
      update: vi.fn(async () => {}),
    };
    const serviceWorker = fakeServiceWorker(registration, newWorker);
    const reload = stubReload();
    const href = window.location.href;
    const fetchMock = vi.fn(async () => shellResponse('<!DOCTYPE html><script src="/_expo/static/js/web/index-nuevo456.js"></script>', href));
    stubRunningShell('/_expo/static/js/web/index-viejo123.js');
    const parseFromString = stubInertHtmlParser();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);
    const pending = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(UPDATE_WAIT_TIMEOUT_117);
    await expect(pending).resolves.toEqual({ kind: 'notice', message: '' });
    expect(fetchMock).toHaveBeenCalledWith(href, { cache: 'no-store' });
    expect(parseFromString).toHaveBeenCalledWith(expect.stringContaining('index-nuevo456.js'), 'text/html');
    expect(reload).toHaveBeenCalledTimes(1);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: un 200 con el mismo shell no recarga con el SW viejo y el reintento recarga cuando cambia el hash', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const oldWorker = fakeWorker('activated');
    const registration: Record<string, any> = {
      active: oldWorker,
      installing: null,
      waiting: null,
      update: vi.fn(async () => {}),
    };
    const serviceWorker = fakeServiceWorker(registration, oldWorker);
    const reload = stubReload();
    const href = window.location.href;
    const sameShell = '<!DOCTYPE html><script src="/_expo/static/js/web/index-viejo123.js"></script>';
    const newShell = '<!DOCTYPE html><script src="/_expo/static/js/web/index-nuevo456.js"></script>';
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(shellResponse(sameShell, href))
      .mockResolvedValueOnce(shellResponse(newShell, href));
    stubRunningShell('/_expo/static/js/web/index-viejo123.js');
    stubInertHtmlParser();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);

    const first = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(UPDATE_WAIT_TIMEOUT_117);
    await expect(first).resolves.toEqual({ kind: 'error', message: UPDATE_FAILED_117 });
    await flushMicrotasks();
    expect(ui.entry!.primaryAction.error).toBe(UPDATE_FAILED_117);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);

    const second = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(UPDATE_WAIT_TIMEOUT_117);
    await expect(second).resolves.toEqual({ kind: 'notice', message: '' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(2, href, { cache: 'no-store' });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: acota getRegistration y fetch con timeout sin dejar timers', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const reload = stubReload();
    const fetchMock = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker({ getRegistration: vi.fn(() => new Promise(() => {})) });
    const first = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(UPDATE_WAIT_TIMEOUT_117);
    await expect(first).resolves.toEqual({ kind: 'error', message: UPDATE_FAILED_117 });
    await flushMicrotasks();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);

    stubServiceWorker(undefined);
    const second = ui.entry!.primaryAction.onPress();
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(UPDATE_WAIT_TIMEOUT_117);
    await expect(second).resolves.toEqual({ kind: 'error', message: UPDATE_FAILED_117 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('update_required: revalida el callback justo antes de recargar y cancela si cambió', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    const reload = stubReload();
    let mounted = true;
    const fetchMock = vi.fn(async () => {
      mounted = false;
      return okResponse();
    });
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(undefined);
    expect(await refreshCurrentVersion117(() => mounted)).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    expect(await refreshCurrentVersion117(() => false)).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
  });

  it('update_required: si se desmonta durante la espera cancela sin verificar ni recargar y limpia todo', async () => {
    api.report = { state: 'update_required' };
    await mount(entryNotice117(restricted, api.session, api.report));
    vi.useFakeTimers();
    const oldWorker = fakeWorker('activated');
    const newWorker = fakeWorker('installing');
    const registration: Record<string, any> = {
      active: oldWorker,
      installing: null,
      waiting: null,
      update: vi.fn(async () => {
        registration.installing = newWorker;
        setTimeout(() => {
          newWorker.setState('activated');
          registration.active = newWorker;
          registration.installing = null;
        }, 100);
      }),
    };
    const serviceWorker = fakeServiceWorker(registration, oldWorker);
    const fetchMock = vi.fn(async () => okResponse());
    const reload = stubReload();
    vi.stubGlobal('fetch', fetchMock);
    stubServiceWorker(serviceWorker);
    let mounted = true;
    const pending = refreshCurrentVersion117(() => mounted);
    await flushMicrotasks();
    expect(newWorker.listeners.size).toBe(1);
    mounted = false;
    await vi.advanceTimersByTimeAsync(100);
    await expect(pending).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    expect(newWorker.listeners.size).toBe(0);
    expect(serviceWorker.listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('revoked: el aviso para volver a entrar, por teléfono y por cuenta', async () => {
    api.report = { state: 'revoked', revoked: 'device' };
    await mount(entryNotice117(restricted, api.session, api.report));
    expect(ui.entry!.copy.accountNote).toBe('Este teléfono se desconectó de la cuenta. Entra otra vez con tu cuenta.');
    api.report = { state: 'revoked', revoked: 'account' };
    await mount(entryNotice117(restricted, api.session, api.report));
    expect(ui.entry!.copy.accountNote).toBe('Tu cuenta ya no tiene acceso a MACA.');
    expect(ui.entry!.onBack).toBeUndefined();
  });

  it('sin aviso la entrada no cambia: su nota de siempre y «Volver al taller» al repetir la bienvenida', async () => {
    await mount();
    expect(ui.entry!.copy.accountNote).toBeUndefined();
    expect(ui.entry!.primaryAction).toBeUndefined();
    expect(typeof ui.entry!.submit).toBe('function');
    expect(typeof ui.entry!.onBack).toBe('function');
    ui.entry!.onBack();
    expect(api.finishWelcome).toHaveBeenCalledTimes(1);
  });
});

describe('Root con la política 117 (#594)', () => {
  const root = readFileSync(join(__dirname, 'Root.tsx'), 'utf8');

  it('decide la entrada con showsEntry117 en el ancho y en el cuerpo, antes de montar la Shell', () => {
    expect(root.match(/showsEntry117\(policy117, api\)/g)).toHaveLength(2);
    expect(root).not.toContain('needsEntry117(');
    const body = root.split('function GateBody')[1] ?? '';
    expect(body.indexOf('showsEntry117(policy117, api)')).toBeGreaterThan(-1);
    expect(body.indexOf('showsEntry117(policy117, api)')).toBeLessThan(body.indexOf('<Shell api={api} />'));
  });

  it('pasa el aviso del estado a la entrada v1.17', () => {
    expect(root).toContain('notice={entryNotice117(policy117, api.session, api.report)}');
  });
});
