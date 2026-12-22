import { act, createElement, type ComponentType } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { byTestId, byText, change, click, propsOf, settle, webScreen } from '../test/webDom';
import { PublicTrack117, readPublicTrack117, readStoredTrackCode117, TRACK_ACCESS_KEY117, TRACK_ACCESS_KEY118 } from './PublicTrack117.web';

const Track = PublicTrack117 as ComponentType<{ hash?: string; fetcher?: typeof fetch }>;
const globals = globalThis as Record<string, unknown>;
const originalSession = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => { values.clear(); },
  };
}

function installBrowser(hash = ''): { location: { pathname: string; search: string; hash: string }; history: { replaceState: (data: unknown, unused: string, url?: string) => void } } {
  const location = { pathname: '/seguimiento', search: '', hash };
  const history = {
    replaceState: (_data: unknown, _unused: string, url?: string) => {
      const next = String(url ?? '');
      const at = next.indexOf('#');
      location.hash = at >= 0 ? next.slice(at) : '';
    },
  };
  const win = globals.window as Record<string, unknown>;
  win.location = location;
  win.history = history;
  return { location, history };
}

async function submitFolio(folio: string): Promise<void> {
  const input = byTestId(screen.container, 'track-folio')!;
  await change(input, folio);
  const form = screen.container.querySelector('form')!;
  const submit = propsOf(form)?.onSubmit as ((event: { preventDefault: () => void }) => void) | undefined;
  if (!submit) throw new Error('track form has no submit');
  await act(async () => { submit({ preventDefault() {} }); });
  await settle(20);
}

const CODE = 'B2C3D4F5G6';

function payload(over: Partial<{
  folio: string; description: string; stage: string; steps: { label: string; status: 'hecho' | 'ahora' | 'pendiente' }[];
  modality: 'Envío' | 'Recogen en tienda'; date: string; shift: string | null; photo: boolean;
}> = {}) {
  return {
    brand: "MACA D'tallitos florales", folio: 'D3-0142', description: 'Ramo ficticio de rosas', stage: 'En preparación',
    steps: [
      { label: 'Aceptada · Falta apartar', status: 'hecho' }, { label: 'Apartado', status: 'hecho' },
      { label: 'En preparación', status: 'ahora' }, { label: 'Listo', status: 'pendiente' },
      { label: 'En camino', status: 'pendiente' }, { label: 'Entregado', status: 'pendiente' },
    ],
    modality: 'Envío', date: '2026-12-20', shift: 'Mañana', photo: false, ...over,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body, blob: async () => new Blob(['foto']), headers: new Headers() } as unknown as Response;
}

const screen = webScreen();
const previousMatchMedia = globals.matchMedia;

afterEach(async () => {
  vi.restoreAllMocks();
  if (previousMatchMedia === undefined) delete globals.matchMedia;
  else globals.matchMedia = previousMatchMedia;
  if (originalSession) Object.defineProperty(globalThis, 'sessionStorage', originalSession);
  else delete (globalThis as { sessionStorage?: Storage }).sessionStorage;
  const win = globals.window as Record<string, unknown> | undefined;
  if (win) {
    delete win.location;
    delete win.history;
  }
});

describe('consulta pública de folio v1.18 (#655)', () => {
  it('opens with the fragment code, keeps the code out of URLs/logs and loads the photo only when the server allows it', async () => {
    const calls: { url: string; body: string }[] = [];
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      calls.push({ url: String(input), body: String(init?.body ?? '') });
      if (String(input).endsWith('/photo')) return jsonResponse('foto');
      return jsonResponse(payload({ photo: true }));
    });
    const logs: string[] = [];
    for (const method of ['log', 'warn', 'error', 'info', 'debug'] as const) {
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => { logs.push(args.map(String).join(' ')); });
    }
    await screen.mount(() => createElement(Track, { hash: `#acceso=${CODE}&folio=D3-0142`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(24);

    expect(byTestId(screen.container, 'track-card')).toBeTruthy();
    expect(byTestId(screen.container, 'track-stage')?.textContent).toBe('En preparación');
    expect(byText(screen.container, 'Pedido D3-0142')).toBeTruthy();
    expect(calls).toHaveLength(2);
    expect(calls[0]!.url).toBe('/api/v1/public/track');
    expect(calls[1]!.url).toBe('/api/v1/public/track/photo');
    for (const call of calls) {
      expect(call.url).not.toContain(CODE);
      expect(call.url).not.toContain('acceso');
      expect(JSON.parse(call.body)).toEqual({ folio: 'D3-0142', code: CODE });
    }
    expect(logs.join('\n')).not.toContain(CODE);
  });

  it('shows «Pedido cancelado» and the foliage fallback without requesting the photo for a cancelled order', async () => {
    const fetcher = vi.fn(async () => jsonResponse(payload({
      stage: 'Pedido cancelado', steps: [{ label: 'Pedido cancelado', status: 'ahora' }], photo: false,
    })));
    await screen.mount(() => createElement(Track, { hash: `#acceso=${CODE}&folio=D3-0142`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(20);
    const card = byTestId(screen.container, 'track-card')!;
    expect(card.getAttribute('data-cancelled')).toBe('true');
    expect(byTestId(screen.container, 'track-stage')?.textContent).toBe('Pedido cancelado');
    expect(byTestId(screen.container, 'track-fallback')).toBeTruthy();
    expect(byTestId(screen.container, 'track-fallback')?.querySelector('img')).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('shows the same closed/not-found message for expired or closed links without revealing why', async () => {
    const fetcher = vi.fn(async () => jsonResponse({ error: 'not_found' }, 404));
    await screen.mount(() => createElement(Track, { hash: `#acceso=${CODE}&folio=D3-0142`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(20);
    expect(byTestId(screen.container, 'track-message')?.textContent).toContain('No pudimos consultar este folio. Revisa el número o pide al taller que active este pedido.');
    expect(byTestId(screen.container, 'track-card')).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('explains on a landing entry without access that folio and the workshop link are required and does not call the backend', async () => {
    globals.sessionStorage = memoryStorage();
    installBrowser('');
    const fetcher = vi.fn(async () => jsonResponse(payload({ photo: false })));
    await screen.mount(() => createElement(Track, { hash: '', fetcher: fetcher as unknown as typeof fetch }));
    await settle(12);
    const note = byTestId(screen.container, 'track-access-note');
    expect(note).toBeTruthy();
    expect(note?.textContent).toContain('necesitas el folio y el enlace de acceso que te envió el taller');
    expect(note?.textContent).toContain('Volver a Cómo pedir');
    expect(note?.textContent).toContain('Escribir por WhatsApp');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('does not show the landing access notice when the shared link carries the access code', async () => {
    const fetcher = vi.fn(async () => jsonResponse(payload({ photo: false })));
    await screen.mount(() => createElement(Track, { hash: `#acceso=${CODE}`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(12);
    expect(byTestId(screen.container, 'track-folio')).toBeTruthy();
    expect(byTestId(screen.container, 'track-access-note')).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('follows the Día/Noche theme and exposes the v1.18 public styles', async () => {
    globals.matchMedia = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const fetcher = vi.fn(async () => jsonResponse(payload({ photo: false })));
    await screen.mount(() => createElement(Track, { hash: `#acceso=${CODE}&folio=D3-0142`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(20);
    const root = byTestId(screen.container, 'public-track')!;
    expect(root.className).toContain('track118');
    expect(root.className).toContain('night');
    expect(root.getAttribute('data-theme')).toBe('night');
    expect(root.querySelector('style')?.textContent).toContain('.track560pub[data-theme="night"]');
    expect(root.querySelector('style')?.textContent).toContain('prefers-reduced-motion:reduce');
  });

  it('binds a code to its normalized folio and never reuses it for another folio in the form', async () => {
    globals.sessionStorage = memoryStorage();
    const browser = installBrowser(`#acceso=${CODE}&folio=d3-0142`);
    const calls: { url: string; body: string }[] = [];
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      calls.push({ url: String(input), body: String(init?.body ?? '') });
      if (String(input).endsWith('/photo')) return jsonResponse('foto');
      return jsonResponse(payload({ photo: false }));
    });
    await screen.mount(() => createElement(Track, { hash: `#acceso=${CODE}&folio=d3-0142`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(20);
    expect(JSON.parse(calls[0]!.body)).toEqual({ folio: 'd3-0142', code: CODE });
    expect(browser.location.hash).toBe('#folio=D3-0142');
    expect(browser.location.hash).not.toContain(CODE);
    expect(screen.container.textContent).not.toContain(CODE);
    expect(readStoredTrackCode117('d3-0142')).toBe(CODE);
    expect(readStoredTrackCode117('D3-0200')).toBe('');

    await click(byTestId(screen.container, 'track-again')!);
    await submitFolio('D3-0200');
    expect(calls).toHaveLength(1);
    expect(JSON.parse(calls[0]!.body).code).toBe(CODE);
    expect(byTestId(screen.container, 'track-message')?.textContent).toContain('abre el enlace de acceso que te envió el taller');
    expect(readStoredTrackCode117('D3-0200')).toBe('');
  });

  it('corta localmente sin POST cuando el folio no tiene código ligado y pide abrir el enlace del taller', async () => {
    globals.sessionStorage = memoryStorage();
    const browser = installBrowser('');
    const fetcher = vi.fn(async () => jsonResponse(payload({ photo: false })));
    await screen.mount(() => createElement(Track, { hash: '', fetcher: fetcher as unknown as typeof fetch }));
    await settle(12);
    await submitFolio('D3-0999');
    expect(fetcher).not.toHaveBeenCalled();
    expect(browser.location.hash).toBe('');
    expect(byTestId(screen.container, 'track-message')?.textContent).toBe('Para consultar este folio abre el enlace de acceso que te envió el taller; si no lo tienes, pídelo al taller.');
  });

  it('binds legacy #acceso without folio once to the first submitted folio and recovers only that folio after reload', async () => {
    globals.sessionStorage = memoryStorage();
    const browser = installBrowser(`#acceso=${CODE}`);
    const calls: { url: string; body: string }[] = [];
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      calls.push({ url: String(input), body: String(init?.body ?? '') });
      return jsonResponse(payload({ photo: false }));
    });
    await screen.mount(() => createElement(Track, { hash: `#acceso=${CODE}`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(12);
    expect(byTestId(screen.container, 'track-folio')).toBeTruthy();
    await submitFolio('d3-0142');
    expect(JSON.parse(calls[0]!.body)).toEqual({ folio: 'd3-0142', code: CODE });
    expect(browser.location.hash).toBe('#folio=D3-0142');
    expect(readStoredTrackCode117('D3-0142')).toBe(CODE);

    await click(byTestId(screen.container, 'track-again')!);
    await submitFolio('D3-0200');
    expect(calls).toHaveLength(1);
    expect(byTestId(screen.container, 'track-message')?.textContent).toContain('abre el enlace de acceso que te envió el taller');
    expect(readStoredTrackCode117('D3-0200')).toBe('');

    // Reload/back with the sanitized `#folio` fragment recovers only the code bound to that folio.
    await screen.unmount();
    await screen.mount(() => createElement(Track, { hash: '#folio=D3-0142', fetcher: fetcher as unknown as typeof fetch }));
    await settle(20);
    expect(calls).toHaveLength(2);
    expect(JSON.parse(calls[1]!.body)).toEqual({ folio: 'D3-0142', code: CODE });
  });

  it('keeps the v1.18 map under its own key without overwriting or reading the raw v1.17 session', async () => {
    const storage = memoryStorage();
    globals.sessionStorage = storage;
    const oldCode = 'VIEJO7CODIGO';
    const newCode = 'NUEVO8CODIGO';
    storage.setItem(TRACK_ACCESS_KEY117, oldCode);
    installBrowser(`#acceso=${newCode}&folio=D3-0142`);
    const calls: string[] = [];
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      calls.push(String(init?.body ?? ''));
      return jsonResponse(payload({ photo: false }));
    });
    await screen.mount(() => createElement(Track, { hash: `#acceso=${newCode}&folio=D3-0142`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(20);
    expect(JSON.parse(calls[0]!)).toEqual({ folio: 'D3-0142', code: newCode });
    // v1.17 raw key stays untouched and legacy reader still receives its raw code (not JSON from v1.18).
    expect(storage.getItem(TRACK_ACCESS_KEY117)).toBe(oldCode);
    expect(storage.getItem(TRACK_ACCESS_KEY117)?.startsWith('{')).toBe(false);
    expect(JSON.parse(storage.getItem(TRACK_ACCESS_KEY118)!)).toEqual({ 'D3-0142': newCode });

    // Simulate a rollback opening an original link in v1.17 in the same tab: raw key changes, v1.18 map survives.
    storage.setItem(TRACK_ACCESS_KEY117, 'ROLLBACK7');
    await screen.unmount();
    await screen.mount(() => createElement(Track, { hash: '#folio=D3-0142', fetcher: fetcher as unknown as typeof fetch }));
    await settle(20);
    expect(JSON.parse(calls[1]!)).toEqual({ folio: 'D3-0142', code: newCode });
    expect(calls[1]!).not.toContain('ROLLBACK7');

    // Without its own v1.18 binding for that folio, the raw v1.17 key is never guessed as a code.
    storage.removeItem(TRACK_ACCESS_KEY118);
    await screen.unmount();
    await screen.mount(() => createElement(Track, { hash: '#folio=D3-0142', fetcher: fetcher as unknown as typeof fetch }));
    await settle(12);
    expect(byTestId(screen.container, 'track-folio')?.value).toBe('D3-0142');
    expect(calls).toHaveLength(2);
    expect(storage.getItem(TRACK_ACCESS_KEY117)).toBe('ROLLBACK7');
  });

  it('handles two folios with blocked sessionStorage and never reuses the first code', async () => {
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      get() { throw new Error('storage blocked'); },
    });
    installBrowser(`#acceso=${CODE}&folio=D3-0142`);
    const calls: { url: string; body: string }[] = [];
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      calls.push({ url: String(input), body: String(init?.body ?? '') });
      return jsonResponse(payload({ photo: false }));
    });
    await screen.mount(() => createElement(Track, { hash: `#acceso=${CODE}&folio=D3-0142`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(20);
    expect(JSON.parse(calls[0]!.body).code).toBe(CODE);
    await click(byTestId(screen.container, 'track-again')!);
    await submitFolio('D3-0200');
    expect(calls).toHaveLength(1);
    expect(byTestId(screen.container, 'track-message')?.textContent).toContain('abre el enlace de acceso que te envió el taller');
    // A reload with storage blocked and a sanitized fragment cannot recover the code and does not guess another one.
    await screen.unmount();
    await screen.mount(() => createElement(Track, { hash: '#folio=D3-0142', fetcher: fetcher as unknown as typeof fetch }));
    await settle(12);
    expect(byTestId(screen.container, 'track-folio')).toBeTruthy();
    expect(calls).toHaveLength(1);
  });

  it('updates on hash/history changes with the new folio code and removes access from the visible URL', async () => {
    globals.sessionStorage = memoryStorage();
    const browser = installBrowser(`#acceso=${CODE}`);
    const calls: string[] = [];
    const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
      calls.push(String(init?.body ?? ''));
      return jsonResponse(payload({ folio: 'D3-0200', photo: false }));
    });
    await screen.mount(() => createElement(Track, { hash: `#acceso=${CODE}`, fetcher: fetcher as unknown as typeof fetch }));
    await settle(12);
    browser.location.hash = '#acceso=Z9Y8X7W6V5&folio=D3-0200';
    await act(async () => {
      (globals.window as unknown as { dispatchEvent: (event: Event) => boolean }).dispatchEvent(new Event('hashchange'));
    });
    await settle(20);
    expect(byTestId(screen.container, 'track-card')).toBeTruthy();
    expect(byTestId(screen.container, 'track-stage')?.textContent).toBe('En preparación');
    expect(JSON.parse(calls[0]!)).toEqual({ folio: 'D3-0200', code: 'Z9Y8X7W6V5' });
    expect(JSON.parse(calls[0]!).code).not.toBe(CODE);
    expect(browser.location.hash).toBe('#folio=D3-0200');
    expect(browser.location.hash).not.toContain('Z9Y8X7W6V5');
    // A sanitized history entry for a folio without its own binding clears the old result and never inherits this code.
    browser.location.hash = '#folio=D3-0999';
    await act(async () => {
      (globals.window as unknown as { dispatchEvent: (event: Event) => boolean }).dispatchEvent(new Event('hashchange'));
    });
    await settle(12);
    expect(byTestId(screen.container, 'track-card')).toBeNull();
    expect(byTestId(screen.container, 'track-folio')?.value).toBe('D3-0999');
    expect(calls).toHaveLength(1);
  });

  it('rejects unknown response fields instead of rendering private data', () => {
    const dirty = { ...payload(), totalCents: 1000, address: 'Calle ficticia 1', recipientName: 'Destinataria ficticia', notes: 'Nota ficticia' };
    const clean = readPublicTrack117(dirty)!;
    expect(Object.keys(clean).sort()).toEqual(['brand', 'date', 'description', 'folio', 'modality', 'photo', 'shift', 'stage', 'steps']);
    expect(JSON.stringify(clean)).not.toContain('Calle ficticia');
    expect(readPublicTrack117({ ...dirty, steps: [] })?.steps).toEqual([]);
    expect(readPublicTrack117(null)).toBeNull();
  });
});
