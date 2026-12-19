// Respuesta 4 del orquestador (#565, tarea 3.2): la landing pone todo texto de /datos/pagina.json con textContent,
// nunca con innerHTML. Corre landing/pagina-datos.js con un documento falso que falla si alguien escribe innerHTML.
import { describe, expect, it } from 'vitest';
import source from '../../../landing/pagina-datos.js?raw';
import appSource from '../../../landing/app.js?raw';
import landingsSource from '../../../landing/landings.js?raw';

class FakeElement {
  readonly children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  className = '';
  textContent = '';
  constructor(readonly tagName: string) {}
  set innerHTML(_value: string) {
    throw new Error('innerHTML prohibido para datos de Mi página');
  }
  set outerHTML(_value: string) {
    throw new Error('outerHTML prohibido para datos de Mi página');
  }
  insertAdjacentHTML(): never {
    throw new Error('insertAdjacentHTML prohibido para datos de Mi página');
  }
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, String(value));
  }
  appendChild(child: FakeElement): FakeElement {
    this.children.push(child);
    return child;
  }
}

const doc = { createElement: (tag: string) => new FakeElement(tag) };

interface Api {
  normalizarPagina(datos: unknown): null | {
    ramos: { id: string; nombre: string; slug?: string; descripcion?: string; tecnica?: string; foto?: string; glb?: string; precios?: { desde: number; tamanos: { etiqueta: string; centavos: number }[] } }[];
    vitrina: string | null;
    nosotras: Record<string, string>;
    resenas: { foto: string; alt: string }[];
    entradas: { id: string; tipo: string; titulo: string; fecha: string; texto?: string; foto?: string; enlace?: string }[];
  };
  cargarPagina(opciones?: { fetch?: (url: string, init?: unknown) => Promise<unknown>; timeoutMs?: number }): Promise<null | {
    ramos: { id: string; nombre: string; slug?: string }[];
    vitrina: string | null;
    nosotras: Record<string, string>;
    resenas: { foto: string; alt: string }[];
    entradas: { id: string; tipo: string; titulo: string; fecha: string }[];
  }>;
  ponerTexto(el: FakeElement, valor: unknown): FakeElement;
  formatoPrecio(cents: number): string;
  rutaImagen(llave: string): string;
  crearRamo(doc: unknown, dato: unknown): FakeElement;
  crearResena(doc: unknown, dato: unknown): FakeElement;
  crearEntrada(doc: unknown, dato: unknown): FakeElement;
}

function load(): Api {
  const fakeWindow: { MacaPaginaDatos?: Api } = {};
  new Function('window', source)(fakeWindow);
  return fakeWindow.MacaPaginaDatos!;
}

const KEY = (c: string) => c.repeat(32);
const ATTACK = '<img src=x onerror="alert(1)">';
const response = {
  version: 1,
  bouquets: [
    {
      id: 'modelo-1', slug: 'ramo-ficticio', name: `Ramo ${ATTACK}`, description: `Descripción ${ATTACK}`, technique: 'Técnica ficticia',
      photoKey: KEY('1'), glb: 'assets/3d-web-v2/ramo-ficticio.glb',
      prices: { fromCents: 85000, sizes: [{ label: 'Chico', cents: 85000 }, { label: 'Grande', cents: 123450 }] },
    },
    { id: 'modelo-2', name: 'Ramo sin modelo', glb: 'https://otro.example/x.glb', photoKey: 'javascript:alert(1)' },
    { id: 'mal id', name: 'Fuera' },
  ],
  showcase: 'modelo-1',
  nosotras: { 'las-dos': KEY('a'), 'otra-ranura': KEY('b'), 'taller-1': '../x' },
  reviews: [{ key: KEY('c'), alt: `Reseña ${ATTACK}` }, { key: 'x', alt: 'mala' }],
  posts: [
    { id: 'p1', kind: 'blog', title: `Entrada ${ATTACK}`, text: 'Texto ficticio', date: '2026-12-18', photoKey: KEY('d') },
    { id: 'p2', kind: 'red', title: 'Red ficticia', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/' },
    { id: 'p3', kind: 'red', title: 'Red mala', date: '2026-12-17', url: 'javascript:alert(1)' },
  ],
};

describe('landing/pagina-datos.js', () => {
  it('pone texto con textContent: el HTML de la respuesta se ve como texto', () => {
    const api = load();
    const page = api.normalizarPagina(response)!;
    const ramo = api.crearRamo(doc, page.ramos[0]);
    expect(ramo.children.map((child) => child.textContent)).toEqual(['', `Ramo ${ATTACK}`, `Descripción ${ATTACK}`, 'Técnica ficticia', 'Desde $850']);
    const resena = api.crearResena(doc, page.resenas[0]);
    expect(resena.children[0]?.attributes.get('alt')).toBe(`Reseña ${ATTACK}`);
    const entrada = api.crearEntrada(doc, page.entradas[0]);
    expect(entrada.children.find((child) => child.tagName === 'h3')?.textContent).toBe(`Entrada ${ATTACK}`);
    expect(api.ponerTexto(new FakeElement('p'), null).textContent).toBe('');
  });

  it('el código no escribe HTML con datos', () => {
    expect(source).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  });

  it('app.js y landings.js compilan y leen /datos/pagina.json con respaldo', () => {
    expect(() => new Function(appSource)).not.toThrow();
    expect(() => new Function(landingsSource)).not.toThrow();
    expect(appSource).toContain('cargarPagina');
    expect(landingsSource).toContain('cargarPagina');
  });

  it('revisa de nuevo la respuesta y descarta lo que no cumple', () => {
    const page = load().normalizarPagina(response)!;
    expect(page.ramos.map((r) => r.id)).toEqual(['modelo-1', 'modelo-2']);
    expect(page.ramos[1]).toEqual({ id: 'modelo-2', nombre: 'Ramo sin modelo' });
    expect(page.vitrina).toBe('modelo-1');
    expect(page.nosotras).toEqual({ 'las-dos': KEY('a') });
    expect(page.resenas).toEqual([{ foto: KEY('c'), alt: `Reseña ${ATTACK}` }]);
    expect(page.entradas.map((e) => e.id)).toEqual(['p1', 'p2']);
    expect(page.entradas[1]?.enlace).toBe('https://www.instagram.com/p/Ficticio1/');
    expect(page.ramos[0]?.precios).toEqual({ desde: 85000, tamanos: [{ etiqueta: 'Chico', centavos: 85000 }, { etiqueta: 'Grande', centavos: 123450 }] });
  });

  it('una vitrina sin modelo publicado no se usa', () => {
    const page = load().normalizarPagina({ ...response, showcase: 'modelo-2' })!;
    expect(page.vitrina).toBeNull();
  });

  it('una respuesta de otra versión o rota deja la landing con su paquete', () => {
    const api = load();
    for (const bad of [null, [], 'texto', { version: 2, bouquets: [] }, { version: 1 }]) {
      expect(api.normalizarPagina(bad)).toBeNull();
    }
  });

  it('enlaces de entrada seguros y precios en pesos', () => {
    const api = load();
    const page = api.normalizarPagina(response)!;
    const link = api.crearEntrada(doc, page.entradas[1]).children.find((child) => child.tagName === 'a');
    expect(link?.attributes.get('href')).toBe('https://www.instagram.com/p/Ficticio1/');
    expect(link?.attributes.get('rel')).toBe('noopener noreferrer');
    expect(api.formatoPrecio(123450)).toBe('$1,234.50');
    expect(api.rutaImagen(KEY('a'))).toBe(`/datos/img/${KEY('a')}`);
  });

  it('carga /datos/pagina.json con tope y devuelve null si la ruta falla o no responde (respaldo fijo)', async () => {
    const api = load();
    const calls: { url: string; init: unknown }[] = [];
    const ok = await api.cargarPagina({
      fetch: async (url, init) => {
        calls.push({ url, init });
        return { ok: true, json: async () => response };
      },
    });
    expect(calls[0]?.url).toBe('/datos/pagina.json');
    expect(ok?.ramos.map((r) => r.id)).toEqual(['modelo-1', 'modelo-2']);
    for (const fetchFn of [
      async () => ({ ok: false, json: async () => response }),
      async () => { throw new Error('ruta caída'); },
      async () => ({ ok: true, json: async () => ({ version: 9 }) }),
    ]) {
      expect(await api.cargarPagina({ fetch: fetchFn })).toBeNull();
    }
    const never = await api.cargarPagina({
      timeoutMs: 10,
      fetch: (_url, init) => new Promise((_resolve, reject) => {
        (init as { signal?: AbortSignal }).signal?.addEventListener('abort', () => reject(new Error('abortado')));
      }),
    });
    expect(never).toBeNull();
  });
});
