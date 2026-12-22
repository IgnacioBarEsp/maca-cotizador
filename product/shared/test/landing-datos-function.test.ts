// Tarea 3.2 (#565): la función de Pages functions/datos/[[ruta]].js reenvía solo las dos rutas públicas al Worker de
// PAGINA_API; sin variable la página responde 204 y otra ruta 404, para que la landing use sus JSON fijos, y a otro método, 405.
import { afterEach, describe, expect, it, vi } from 'vitest';
import source from '../../../landing/functions/datos/[[ruta]].js?raw';

interface HandlerContext {
  request: Request;
  env: { PAGINA_API?: string; PAGINA_API_SECRETO?: string };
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

function cabecerasDe(respuesta: Response): [string, string][] {
  const lista: [string, string][] = [];
  respuesta.headers.forEach((valor, nombre) => lista.push([nombre, valor]));
  return lista;
}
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

  it('sin PAGINA_API la página responde 204, sin error en la consola, y una imagen 404; ninguna toca la red (#650)', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const { onRequest } = load();
    for (const env of [{}, { PAGINA_API: 'http://worker.example' }]) {
      const pagina = await onRequest({ request: new Request('https://maca.example/datos/pagina.json'), env });
      expect(pagina.status).toBe(204);
      expect(await pagina.text()).toBe('');
      const imagen = await onRequest({ request: new Request(`https://maca.example/datos/img/${'a'.repeat(32)}`), env });
      expect(imagen.status).toBe(404);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('con ruta inválida o llave mala responde 404 sin tocar la red', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const { onRequestGet, onRequest } = load();
    const ctx = (path: string, env: { PAGINA_API?: string } = { PAGINA_API: 'https://worker.example' }, init?: RequestInit) => ({
      request: new Request(`https://maca.example${path}`, init),
      env,
    });
    for (const context of [
      ctx('/datos/otra.json'),
      ctx('/datos/img/no-es-llave'),
      ctx('/datos/img/../img'),
      ctx('/datos/'),
    ]) {
      const response = await onRequest(context);
      expect(response.status, context.request.url).toBe(404);
      expect(await response.json()).toEqual({ error: 'not_found' });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('a POST, PUT o DELETE responde 405 con Allow y sin tocar la red; HEAD responde sin cuerpo', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ version: 1 }), {
      status: 200, headers: { 'content-type': 'application/json; charset=utf-8' },
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const { onRequest } = load();
    for (const method of ['POST', 'PUT', 'DELETE']) {
      const response = await onRequest({
        request: new Request('https://maca.example/datos/pagina.json', { method, body: '{}' }),
        env: { PAGINA_API: 'https://worker.example' },
      });
      expect(response.status, method).toBe(405);
      expect(response.headers.get('allow')).toBe('GET, HEAD');
    }
    expect(fetchMock).not.toHaveBeenCalled();
    const head = await onRequest({
      request: new Request('https://maca.example/datos/pagina.json', { method: 'HEAD' }),
      env: { PAGINA_API: 'https://worker.example' },
    });
    expect(head.status).toBe(200);
    expect(head.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(await head.text()).toBe('');
  });

  it('HEAD responde el mismo estado y las mismas cabeceras que GET, sin cuerpo y sin leer el del Worker', async () => {
    const cancelados: string[] = [];
    const pedidos: string[] = [];
    globalThis.fetch = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      pedidos.push(init?.method ?? 'GET');
      // Sin leer, el cuerpo sigue abierto (highWaterMark 0): así se ve si HEAD lo cancela.
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          controller.enqueue(new TextEncoder().encode('{"version":1,"bouquets":[]}'));
          controller.close();
        },
        cancel() { cancelados.push(String(url)); },
      }, { highWaterMark: 0 });
      return new Response(body, {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff', 'set-cookie': 'no=1' },
      });
    }) as typeof fetch;
    const { onRequest } = load();
    const env = { PAGINA_API: 'https://worker.example' };
    for (const path of ['/datos/pagina.json', `/datos/img/${KEY}`, '/datos/otra.json']) {
      const get = await onRequest({ request: new Request(`https://maca.example${path}`), env });
      const head = await onRequest({ request: new Request(`https://maca.example${path}`, { method: 'HEAD' }), env });
      expect(head.status, path).toBe(get.status);
      expect(cabecerasDe(head), path).toEqual(cabecerasDe(get));
      expect(head.body, path).toBeNull();
      expect(await head.text(), path).toBe('');
      expect(await get.text(), path).not.toBe('');
    }
    // El Worker solo contesta GET: HEAD le pide GET y cancela su cuerpo sin leerlo.
    expect(pedidos).toEqual(['GET', 'GET', 'GET', 'GET']);
    expect(cancelados).toEqual(['https://worker.example/api/v1/public/page', `https://worker.example/api/v1/public/page/img/${KEY}`]);
  });

  it('con PAGINA_API_SECRETO reenvía la dirección de la visitante firmada; sin él, nada', async () => {
    const seen: Headers[] = [];
    globalThis.fetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      seen.push(new Headers(init?.headers));
      return new Response('{}', { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } });
    }) as typeof fetch;
    const { onRequestGet } = load();
    const secreto = 'x'.repeat(40);
    const request = () => new Request('https://maca.example/datos/pagina.json', {
      headers: { 'cf-connecting-ip': '198.51.100.9', 'x-maca-pagina-secreto': 'de-la-visitante', 'x-maca-ip-cliente': '1.2.3.4' },
    });
    await onRequestGet({ request: request(), env: { PAGINA_API: 'https://worker.example', PAGINA_API_SECRETO: secreto } });
    await onRequestGet({ request: request(), env: { PAGINA_API: 'https://worker.example' } });
    await onRequestGet({ request: request(), env: { PAGINA_API: 'https://worker.example', PAGINA_API_SECRETO: 'corto' } });
    expect(seen[0]?.get('x-maca-pagina-secreto')).toBe(secreto);
    expect(seen[0]?.get('x-maca-ip-cliente')).toBe('198.51.100.9');
    for (const headers of seen.slice(1)) {
      expect(headers.get('x-maca-pagina-secreto')).toBeNull();
      expect(headers.get('x-maca-ip-cliente')).toBeNull();
    }
  });

  it('corta la lectura al Worker con AbortController y responde 502', async () => {
    vi.useFakeTimers();
    try {
      let signal: AbortSignal | undefined;
      globalThis.fetch = vi.fn((_url: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
        signal = init?.signal ?? undefined;
        signal?.addEventListener('abort', () => reject(new Error('abortado')));
      })) as typeof fetch;
      const { onRequestGet } = load();
      const pending = onRequestGet({
        request: new Request('https://maca.example/datos/pagina.json'),
        env: { PAGINA_API: 'https://worker.example' },
      });
      await vi.advanceTimersByTimeAsync(2600);
      const response = await pending;
      expect(signal?.aborted).toBe(true);
      expect(response.status).toBe(502);
    } finally {
      vi.useRealTimers();
    }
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
