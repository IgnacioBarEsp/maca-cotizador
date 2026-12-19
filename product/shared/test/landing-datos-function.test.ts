// Tarea 3.2 (#565): la función de Pages functions/datos/[[ruta]].js reenvía solo las dos rutas públicas al Worker de
// PAGINA_API; sin variable, con otra ruta o con método distinto responde 404 para que la landing use sus JSON fijos.
import { afterEach, describe, expect, it, vi } from 'vitest';
import source from '../../../landing/functions/datos/[[ruta]].js?raw';

interface HandlerContext {
  request: Request;
  env: { PAGINA_API?: string };
}
type Handler = (context: HandlerContext) => Promise<Response>;
interface Functions {
  onRequestGet: Handler;
  onRequestHead: Handler;
  onRequest: Handler;
}

function load(): Functions {
  const code = source.replace(/\bexport\s+async\s+function/g, 'async function')
    + '\nreturn { onRequestGet, onRequestHead, onRequest };';
  return new Function(code)() as Functions;
}

const KEY = 'a'.repeat(32);
const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('landing/functions/datos/[[ruta]].js', () => {
  it('reenvía /datos/pagina.json y /datos/img/<llave> a las rutas públicas del Worker', async () => {
    const urls: string[] = [];
    globalThis.fetch = vi.fn(async (url: string | URL | Request) => {
      urls.push(String(url));
      return new Response(JSON.stringify({ version: 1, bouquets: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' },
      });
    }) as typeof fetch;
    const { onRequestGet } = load();
    const page = await onRequestGet({
      request: new Request('https://maca.example/datos/pagina.json'),
      env: { PAGINA_API: 'https://worker.example/' },
    });
    expect(page.status).toBe(200);
    expect(page.headers.get('cache-control')).toBe('public, max-age=300');
    expect(page.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await page.json()).toEqual({ version: 1, bouquets: [] });

    const image = await onRequestGet({
      request: new Request(`https://maca.example/datos/img/${KEY}`),
      env: { PAGINA_API: 'https://worker.example' },
    });
    expect(image.status).toBe(200);
    expect(urls).toEqual([
      'https://worker.example/api/v1/public/page',
      `https://worker.example/api/v1/public/page/img/${KEY}`,
    ]);
  });

  it('sin PAGINA_API, con ruta inválida, llave mala o método distinto responde 404 sin tocar la red', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const { onRequestGet, onRequest } = load();
    const ctx = (path: string, env: { PAGINA_API?: string } = { PAGINA_API: 'https://worker.example' }, init?: RequestInit) => ({
      request: new Request(`https://maca.example${path}`, init),
      env,
    });
    for (const context of [
      ctx('/datos/pagina.json', {}),
      ctx('/datos/pagina.json', { PAGINA_API: 'http://worker.example' }),
      ctx('/datos/otra.json'),
      ctx('/datos/img/no-es-llave'),
      ctx('/datos/img/../img'),
      ctx('/datos/pagina.json', { PAGINA_API: 'https://worker.example' }, { method: 'POST', body: '{}' }),
    ]) {
      const response = context.request.method === 'POST' ? await onRequest(context) : await onRequestGet(context);
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: 'not_found' });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('si el Worker falla responde 502 y la landing conserva su respaldo', async () => {
    globalThis.fetch = vi.fn(async () => { throw new Error('sin red'); }) as typeof fetch;
    const { onRequestGet } = load();
    const response = await onRequestGet({
      request: new Request('https://maca.example/datos/pagina.json'),
      env: { PAGINA_API: 'https://worker.example' },
    });
    expect(response.status).toBe(502);
  });
});
