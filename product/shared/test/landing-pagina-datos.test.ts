// Respuesta 4 del orquestador (#565, tarea 3.2): la landing pone todo texto de /datos/pagina.json con textContent,
// nunca con innerHTML. Corre landing/pagina-datos.js con un documento falso que falla si alguien escribe innerHTML.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildPublicPage117 } from '../src/domain/public-page117';
import source from '../../../landing/pagina-datos.js?raw';
import appSource from '../../../landing/app.js?raw';
import marcoSource from '../../../landing/landings.js?raw';
import vistasSource from '../../../landing/landings-vistas.js?raw';
import indexSource from '../../../landing/index.html?raw';
import ramosSource from '../../../landing/ramos.json?raw';

// Los apartados viven en dos archivos desde #663: el marco y, al abrir el primero, su contenido.
const landingsSource = `${marcoSource}\n${vistasSource}`;

class FakeElement {
  readonly children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  className = '';
  textContent = '';
  hidden = false;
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
  getAttribute(name: string): string | null {
    return this.attributes.has(name) ? this.attributes.get(name)! : null;
  }
  removeAttribute(name: string): void {
    this.attributes.delete(name);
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
    resenas: { foto: string; alt: string; id?: string; source?: string; quote?: string; tag?: string; background?: string; destacada?: boolean }[];
    entradas: { id: string; tipo: string; titulo: string; fecha: string; texto?: string; foto?: string; enlace?: string }[];
    publicado: { ramos: boolean; resenas: boolean; blog: boolean; redes: boolean };
  };
  normalizarPublicado(datos: unknown): { ramos: boolean; resenas: boolean; blog: boolean; redes: boolean };
  grupoPublicado(pagina: unknown, grupo: string): boolean;
  cargarPagina(opciones?: { fetch?: (url: string, init?: unknown) => Promise<unknown>; timeoutMs?: number }): Promise<null | {
    ramos: { id: string; nombre: string; slug?: string }[];
    vitrina: string | null;
    nosotras: Record<string, string>;
    resenas: { foto: string; alt: string; id?: string; source?: string; quote?: string; tag?: string; background?: string; destacada?: boolean }[];
    entradas: { id: string; tipo: string; titulo: string; fecha: string }[];
  }>;
  ponerTexto(el: FakeElement, valor: unknown): FakeElement;
  formatoPrecio(cents: number): string;
  rutaImagen(llave: string): string;
  crearRamo(doc: unknown, dato: unknown): FakeElement;
  crearResena(doc: unknown, dato: unknown): FakeElement;
  crearEntrada(doc: unknown, dato: unknown): FakeElement;
  enlaceSeguro(url: unknown): string | undefined;
  respaldoRamo: string;
  combinarRamos(rawRamos: Record<string, unknown>[], pagina: unknown): {
    raw: Record<string, unknown>[];
    modelosExtra: Record<string, { glb: string }>;
    vitrinaId: string | null;
  };
  dividirEntradas(entradas: unknown): { redes: { id: string; tipo: string }[]; blogs: { id: string; tipo: string }[] };
  feedDeRedes(entradas: unknown): { feed: { id: string; tipo: string }[]; blogAparte: { id: string; tipo: string }[] };
  respaldoDeImagen(evento: { target: unknown }): boolean;
}

function load(): Api {
  const fakeWindow: { MacaPaginaDatos?: Api } = {};
  new Function('window', source)(fakeWindow);
  return fakeWindow.MacaPaginaDatos!;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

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
    { id: 'p2', kind: 'red', title: 'Red ficticia', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/?igsh=Ficticio' },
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
    expect(() => new Function(marcoSource)).not.toThrow();
    expect(() => new Function(vistasSource)).not.toThrow();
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

  it('normaliza opcionales de reseña y ordena la destacada primero sin confiar en valores inválidos', () => {
    const api = load();
    const page = api.normalizarPagina({
      ...response,
      reviews: [
        { key: KEY('e'), alt: 'Uno', id: 'r1', source: 'whatsapp', quote: ' Cita ficticia ', tag: 'Pedido ficticio', background: '#f5e6d8' },
        { key: KEY('f'), alt: 'Dos', id: 'r2', source: 'instagram' },
        { key: KEY('9'), alt: 'Tres', id: 'bad id', source: 'tiktok', quote: 'x'.repeat(261), tag: 'y'.repeat(41), background: 'rojo' },
        { key: KEY('8'), alt: 'Cuatro' },
      ],
      featuredReviewId: 'r2',
    })!;
    expect(page.resenas.map((resena) => resena.alt)).toEqual(['Dos', 'Uno', 'Tres', 'Cuatro']);
    expect(page.resenas[0]).toEqual({ foto: KEY('f'), alt: 'Dos', id: 'r2', source: 'instagram', destacada: true });
    expect(page.resenas[1]).toEqual({
      foto: KEY('e'), alt: 'Uno', id: 'r1', source: 'whatsapp', quote: 'Cita ficticia', tag: 'Pedido ficticio', background: '#f5e6d8',
    });
    expect(page.resenas[2]).toEqual({ foto: KEY('9'), alt: 'Tres' });
    const fig = api.crearResena(doc, page.resenas[1]);
    expect(fig.children.map((child) => [child.tagName, child.className, child.textContent])).toEqual([
      ['img', '', ''],
      ['small', 'pagina-resena-red', 'WhatsApp'],
      ['blockquote', 'pagina-resena-cita', 'Cita ficticia'],
      ['span', 'pagina-resena-motivo', 'Pedido ficticio'],
    ]);

    const noMatch = api.normalizarPagina({
      ...response,
      reviews: [{ key: KEY('e'), alt: 'Uno', id: 'r1' }],
      featuredReviewId: 'r9',
    })!;
    expect(noMatch.resenas).toEqual([{ foto: KEY('e'), alt: 'Uno', id: 'r1' }]);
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

  it('sin opciones pide /datos/pagina.json una sola vez para app.js y landings.js', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => response }));
    vi.stubGlobal('fetch', fetchMock);
    const api = load();
    const [a, b] = await Promise.all([api.cargarPagina(), api.cargarPagina()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    await api.cargarPagina({ fetch: fetchMock });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('el tope corre aunque el navegador no tenga AbortController', async () => {
    vi.stubGlobal('AbortController', undefined);
    const api = load();
    const never = await api.cargarPagina({ timeoutMs: 10, fetch: () => new Promise(() => {}) });
    expect(never).toBeNull();
  });

  it('los enlaces de redes son solo publicaciones por https de los hosts permitidos, también al pintar (m8; tabla en social-url117)', () => {
    const api = load();
    for (const bad of ['http://www.instagram.com/p/Ficticio1/', 'https://www.instagram.com/taller_ficticio/', 'https://www.instagram.com.evil.example/p/x/',
      'javascript:alert(1)', 'https://otro.example/x', 'https://www.facebook.com/', 'https://usuario@www.facebook.com/maca/posts/1',
      'https://www.instagram.com/stories/x/', 'https://www.facebook.com/l.php?u=https%3A%2F%2Fmalo.example', 'https://www.facebook.com/maca.ficticia']) {
      expect(api.enlaceSeguro(bad), bad).toBeUndefined();
    }
    expect(api.enlaceSeguro('https://www.facebook.com/maca.ficticia/posts/1')).toBe('https://www.facebook.com/maca.ficticia/posts/1');
    expect(api.enlaceSeguro('https://instagram.com/reel/Ficticio2?igsh=x#y')).toBe('https://www.instagram.com/reel/Ficticio2/');
    const sinEnlace = api.crearEntrada(doc, { id: 'p9', tipo: 'red', titulo: 'Red ficticia', fecha: '2026-12-17', enlace: 'javascript:alert(1)' });
    expect(sinEnlace.children.some((child) => child.tagName === 'a')).toBe(false);
  });

  it('combina los ramos del paquete con los publicados; una tarjeta sin foto usa el respaldo', () => {
    const api = load();
    const paquete = [
      { id: 'lyla', nombre: 'Lyla', fotoNormalizada: 'assets/ramos-norm/lyla.webp', tecnica: 'Ramo redondo', tieneJumbo: true },
      { id: 'frida', nombre: 'Frida', fotoNormalizada: 'assets/ramos-norm/frida.webp', tecnica: 'Ramo redondo' },
    ];
    const pagina = {
      ramos: [
        { id: 'm1', nombre: 'Frida publicada', slug: 'frida', foto: KEY('1'), glb: 'assets/3d-web-v2/frida.glb' },
        { id: 'm2', nombre: 'Ramo nuevo sin foto' },
        { id: 'm3', nombre: 'Ramo nuevo con foto', foto: KEY('2') },
      ],
      vitrina: 'm1',
    };
    const { raw, modelosExtra, vitrinaId } = api.combinarRamos(paquete, pagina);
    expect(raw.map((r) => r.id)).toEqual(['frida', 'm2', 'm3']);
    expect(raw[0]).toMatchObject({ nombre: 'Frida publicada', fotoNormalizada: `/datos/img/${KEY('1')}`, fotoRespaldo: 'assets/ramos-norm/frida.webp', publicado: true });
    expect(raw[1]).toMatchObject({ fotoNormalizada: api.respaldoRamo, fotoRespaldo: api.respaldoRamo });
    expect(raw[2]).toMatchObject({ fotoNormalizada: `/datos/img/${KEY('2')}`, fotoRespaldo: api.respaldoRamo });
    expect(api.respaldoRamo).toBe('assets/maca-wordmark-440.webp');
    expect(modelosExtra).toEqual({ frida: { glb: 'assets/3d-web-v2/frida.glb' } });
    expect(vitrinaId).toBe('frida');
    // Sin señal, una respuesta vacía antigua deja el catálogo del paquete tal cual (la misma lista).
    expect(api.combinarRamos(paquete, { ramos: [] }).raw).toBe(paquete);
    expect(api.combinarRamos(paquete, null).raw).toBe(paquete);
  });

  it('un 200 publicado con el último ramo visible oculto no revive el paquete ni la ficha de su slug', () => {
    const api = load();
    const paquete = [{ id: 'frida', nombre: 'Frida', fotoNormalizada: 'assets/ramos-norm/frida.webp' }];
    const respuesta = {
      ...response,
      capabilities: ['bouquets-explicit-v118'],
      bouquets: [],
      published: { bouquets: true, reviews: true, blog: true, redes: true },
    };
    const page = api.normalizarPagina(respuesta)!;
    expect(page.ramos).toEqual([]);
    expect(page.publicado).toEqual({ ramos: true, resenas: true, blog: true, redes: true });
    expect(api.grupoPublicado(page, 'ramos')).toBe(true);
    expect(api.grupoPublicado(page, 'resenas')).toBe(true);
    expect(api.grupoPublicado(page, 'blog')).toBe(true);
    expect(api.grupoPublicado(page, 'redes')).toBe(true);
    expect(api.combinarRamos(paquete, page)).toEqual({ raw: [], modelosExtra: {}, vitrinaId: null });
    // El 404 o la caída (null) siguen dejando el paquete inicial intacto.
    expect(api.combinarRamos(paquete, null).raw).toBe(paquete);
  });

  it('respuesta pública real: un legado vacío sin señal deja el paquete nuevo; el vacío explícito v1.18 queda en cero', () => {
    const api = load();
    const paquete = (JSON.parse(ramosSource) as { ramos: { id: string; nombre: string }[] }).ramos;
    expect(paquete.length).toBeGreaterThan(0);
    const model = {
      id: 'modelo-ficticio',
      fields: {
        name: 'Ramo ficticio', active: true, recipe: '[]',
        page117: JSON.stringify({ visible: false }),
      },
    };
    const legacy = buildPublicPage117({
      models: [model],
      setting: { page117: JSON.stringify({ prices: 'off' }) },
      materials: new Map(),
      blockedKeys: new Set(),
      now: '2026-12-18T22:00:00Z',
    });
    expect(legacy.bouquets).toEqual([]);
    expect(legacy.published.bouquets).toBe(false);
    const legacyPage = api.normalizarPagina(legacy)!;
    expect(api.grupoPublicado(legacyPage, 'ramos')).toBe(false);
    expect(api.combinarRamos(paquete, legacyPage).raw).toBe(paquete);

    const legacyMarked = buildPublicPage117({
      models: [model],
      setting: { page117: JSON.stringify({ prices: 'off', published: { bouquets: true } }) },
      materials: new Map(),
      blockedKeys: new Set(),
      now: '2026-12-18T22:00:00Z',
    });
    expect(legacyMarked.published.bouquets).toBe(false);
    const legacyMarkedPage = api.normalizarPagina(legacyMarked)!;
    expect(api.grupoPublicado(legacyMarkedPage, 'ramos')).toBe(false);
    expect(api.combinarRamos(paquete, legacyMarkedPage).raw).toBe(paquete);

    const explicit = buildPublicPage117({
      models: [model],
      setting: { page117: JSON.stringify({ prices: 'off', published: { bouquets: true } }) },
      materials: new Map(),
      blockedKeys: new Set(),
      pageMeta: { version: 1, reviews: '[]', publishedBouquets: true },
      now: '2026-12-18T22:00:00Z',
    });
    expect(explicit.bouquets).toEqual([]);
    expect(explicit.published.bouquets).toBe(true);
    const explicitPage = api.normalizarPagina(explicit)!;
    expect(api.grupoPublicado(explicitPage, 'ramos')).toBe(true);
    expect(api.combinarRamos(paquete, explicitPage)).toEqual({ raw: [], modelosExtra: {}, vitrinaId: null });
  });

  it('la señal publicada solo acepta el contrato vigente published como objeto por grupo', () => {
    const api = load();
    const published = api.normalizarPublicado({
      capabilities: ['bouquets-explicit-v118'],
      published: { bouquets: true, reviews: false, blog: true, redes: false },
    });
    expect(published).toEqual({ ramos: true, resenas: false, blog: true, redes: false });
    expect(Object.keys(published)).toEqual(['ramos', 'resenas', 'blog', 'redes']);
    const todosFalsos = { ramos: false, resenas: false, blog: false, redes: false };
    // Respuestas viejas sin campo: las entradas no vacías se muestran y las vacías caen al paquete.
    expect(api.normalizarPublicado({ bouquets: [], reviews: [], posts: [] })).toEqual(todosFalsos);
    expect(api.normalizarPublicado(api.normalizarPagina({ version: 1, bouquets: [] }))).toEqual(todosFalsos);
    // Alias y formas inventadas por fase A no son contrato y se ignoran.
    for (const alias of [
      { publicado: { bouquets: true, reviews: true, blog: true, redes: true } },
      { grupos: { bouquets: true, reviews: true, blog: true, redes: true } },
      { groups: { bouquets: true, reviews: true, blog: true, redes: true } },
      { secciones: { bouquets: true, reviews: true, blog: true, redes: true } },
      { sections: { bouquets: true, reviews: true, blog: true, redes: true } },
      { senal: { bouquets: true, reviews: true, blog: true, redes: true } },
      { 'señal': { bouquets: true, reviews: true, blog: true, redes: true } },
      { configured: { bouquets: true, reviews: true, blog: true, redes: true } },
      { configurado: { bouquets: true, reviews: true, blog: true, redes: true } },
      { published: true },
      { published: ['bouquets', 'reviews', 'blog', 'redes'] },
      { published: { ramos: true, resenas: true, posts: true, social: true } },
    ]) {
      expect(api.normalizarPublicado(alias), JSON.stringify(alias)).toEqual(todosFalsos);
    }
    const legacyEmpty = api.normalizarPagina({ version: 1, bouquets: [], published: { bouquets: true } })!;
    expect(legacyEmpty.publicado).toEqual({ ramos: false, resenas: false, blog: false, redes: false });
    const page = api.normalizarPagina({ version: 1, capabilities: ['bouquets-explicit-v118'], bouquets: [], published: { bouquets: true } })!;
    expect(page.publicado).toEqual({ ramos: true, resenas: false, blog: false, redes: false });
    expect('published' in page).toBe(false);
    expect(api.grupoPublicado({ publicado: { ramos: true } }, 'ramos')).toBe(true);
    expect(api.grupoPublicado({ published: { bouquets: true } }, 'bouquets')).toBe(false);
    expect(api.grupoPublicado({ capabilities: ['bouquets-explicit-v118'], published: { bouquets: true }, bouquets: [] }, 'bouquets')).toBe(true);
    expect(api.grupoPublicado({ publicado: { ramos: true } }, 'bouquets')).toBe(true);
    expect(api.grupoPublicado({ published: { ramos: true } }, 'ramos')).toBe(false);
    expect(api.grupoPublicado({ published: true }, 'ramos')).toBe(false);
    expect(api.grupoPublicado({ published: ['bouquets'] }, 'ramos')).toBe(false);
  });

  it('landings.js usa la señal para vaciar reseñas, blog y redes sin caer al paquete, y conserva la estructura v1.17', () => {
    expect(landingsSource).toContain('grupoPublicadoPagina("resenas")');
    expect(landingsSource).toContain('grupoPublicadoPagina("blog")');
    expect(landingsSource).toContain('grupoPublicadoPagina("redes")');
    expect(landingsSource).toMatch(/renderRedesView\(container, feed\.map\(entradaAPostPublicada\), true\)/);
    expect(landingsSource).toMatch(/container\.innerHTML = resenasNavHtml\(\);\s+renderResenasPublicadas\(container, base\.paginaPublicada\.resenas\);/);
    expect(landingsSource).toMatch(/if \(grupoPublicadoPagina\("blog"\)\) \{\s+blog\.hidden = true;/);
    expect(landingsSource).toContain('Pronto compartiremos más del taller.');
  });

  it('separa las entradas por tipo: una sola de un tipo no vacía ni duplica la otra sección (M3)', () => {
    const api = load();
    const red = { id: 'r1', tipo: 'red' };
    const blog = { id: 'b1', tipo: 'blog' };
    expect(api.dividirEntradas([red])).toEqual({ redes: [red], blogs: [] });
    expect(api.dividirEntradas([blog])).toEqual({ redes: [], blogs: [blog] });
    const ambas = api.dividirEntradas([blog, red]);
    expect(ambas).toEqual({ redes: [red], blogs: [blog] });
    expect(ambas.redes.filter((e) => ambas.blogs.includes(e))).toEqual([]);
    expect(api.dividirEntradas(undefined)).toEqual({ redes: [], blogs: [] });
    // landings.js arma Redes con feedDeRedes y no con la lista completa.
    expect(landingsSource).not.toMatch(/paginaPublicada\.entradas\.(?:map|length)/);
    expect(landingsSource).toMatch(/renderRedesView\(container, feed\.map\(entradaAPostPublicada\), true\)/);
    expect(landingsSource).toMatch(/aplicarBlogPublicado\(container, feedDeRedesPagina\(\)\.blogAparte\)/);
    expect(landingsSource).not.toContain('Aún no hay publicaciones aquí.');
  });

  it('Redes como v1.17: con entradas de redes, blog y redes van juntos en el feed y el blog no sale aparte', () => {
    const api = load();
    const red = { id: 'r1', tipo: 'red' };
    const blog = { id: 'b1', tipo: 'blog' };
    expect(api.feedDeRedes([blog, red])).toEqual({ feed: [red, blog], blogAparte: [] });
    expect(api.feedDeRedes([red])).toEqual({ feed: [red], blogAparte: [] });
    // Sin entradas de redes, Redes sigue con publicaciones.json y el blog va en su sección (M3).
    expect(api.feedDeRedes([blog])).toEqual({ feed: [], blogAparte: [blog] });
    expect(api.feedDeRedes(undefined)).toEqual({ feed: [], blogAparte: [] });
    // La tarjeta dice «Instagram · 10 dic 2026» y «Ver en Instagram», como v1.17 y el paquete.
    const tarjeta = landingsSource.slice(landingsSource.indexOf('function crearTarjetaPublicada('), landingsSource.indexOf('function feedSkeletonHtml('));
    expect(tarjeta).toContain('textoPagina(kicker, `${redLabel} · ${formatPostDate(post.fecha)}`)');
    expect(tarjeta).toContain('textoPagina(enlace, `Ver en ${redLabel}`)');
    expect(tarjeta).not.toContain('Abrir en');
    // Filtros Todo, Blog del taller y Redes; la nota de cookies solo con tarjetas que cargan Meta.
    expect(landingsSource).toContain('const FILTROS_PAGINA = [["todas", "Todo"], ["blog", "Blog del taller"], ["redes", "Redes"]];');
    expect(landingsSource).toMatch(/if \(filter === "blog"\) return posts\.filter\(post => post\.red === "blog"\);/);
    expect(landingsSource).toMatch(/redes-privacidad"\$\{publicadas \? " hidden" : ""\}/);
    expect(landingsSource).toContain('Pronto compartiremos más del taller.');
    // #blog elige el filtro del blog, y si Mi página llega tarde la nota solo sigue cuando ya se pidió embed.js.
    expect(landingsSource).toMatch(/if \(section === "blog"\) mostrarBlogEnFeed\(container\)/);
    expect(landingsSource).toContain('nota.hidden = !instagramPedido() && !document.querySelector(\'script[data-maca-ig-embed="1"]\');');
    expect(landingsSource).toContain('instagramPedido: () => Boolean(igEmbedScriptPromise)');
  });

  it('una imagen de /datos/img que no carga vuelve a la foto del paquete o se oculta', () => {
    const api = load();
    const img = new FakeElement('IMG');
    img.setAttribute('src', `/datos/img/${KEY('a')}`);
    img.setAttribute('srcset', 'x 1x');
    img.setAttribute('data-respaldo117', 'assets/fotos/maca-ig/web/taller-b-1-680.webp');
    expect(api.respaldoDeImagen({ target: img })).toBe(true);
    expect(img.getAttribute('src')).toBe('assets/fotos/maca-ig/web/taller-b-1-680.webp');
    expect(img.getAttribute('srcset')).toBeNull();
    // Una sola vez: si la del paquete también falla, no hay ciclo.
    expect(api.respaldoDeImagen({ target: img })).toBe(false);
    const sinLocal = new FakeElement('IMG');
    sinLocal.setAttribute('src', `/datos/img/${KEY('b')}`);
    sinLocal.setAttribute('data-respaldo117', '');
    expect(api.respaldoDeImagen({ target: sinLocal })).toBe(true);
    expect(sinLocal.getAttribute('hidden')).toBe('');
    const ajena = new FakeElement('IMG');
    ajena.setAttribute('src', 'assets/ramos-norm/lyla.webp');
    ajena.setAttribute('data-respaldo117', 'otra.webp');
    expect(api.respaldoDeImagen({ target: ajena })).toBe(false);
    // Reseñas y entradas publicadas llevan el respaldo vacío (se ocultan si no cargan).
    const page = api.normalizarPagina(response)!;
    expect(api.crearResena(doc, page.resenas[0]).children[0]?.getAttribute('data-respaldo117')).toBe('');
    // app.js y landings.js marcan sus imágenes de Mi página.
    expect(appSource).toMatch(/marcarRespaldo117\(img, ramo\)/);
    expect(appSource).toMatch(/marcarRespaldo117\(dialogImg, ramo\)/);
    expect(landingsSource).toContain('data-respaldo117');
  });
});

describe('landing/app.js · catálogo (B1 y N1 de #565)', () => {
  const init = appSource.slice(appSource.indexOf('async function init()'), appSource.indexOf('function refrescarDialogo3D()'));

  /** Corre el init real de app.js con sus dependencias falsas y anota el orden de las llamadas. */
  function runInit(pagina: Promise<unknown>) {
    const calls: string[] = [];
    const raw = [{ id: 'lyla' }, { id: 'frida' }];
    const stubs: Record<string, unknown> = {
      initEntryIntro: () => {}, initSoundControl: () => {}, initWhatsAppFabDedup: () => {},
      setupStorySections: () => {}, setupScrollMotion: () => {}, setupRevealObserver: () => {},
      document: { querySelectorAll: () => [] },
      loadModelos3dMap: async () => { calls.push('modelos'); return {}; },
      cargarPaginaPublicada117: () => pagina,
      loadCatalog: async () => { calls.push('catalogById'); return raw; },
      aplicarPaginaAlCatalogo117: (lista: unknown, datos: unknown) => {
        expect(lista).toBe(raw);
        calls.push(datos ? 'aplicar Mi página' : 'sin Mi página');
        return {};
      },
      updateFilterCounts: () => calls.push('conteos'),
      buildInitialCatalog: () => calls.push('pintar'),
      modelos3dMap: {}, catalog: [],
      sumarModelosPagina117: () => {}, aplicarModelos: () => {}, refrescarDialogo3D: () => {},
      initShowcase3D: () => calls.push('vitrina'),
    };
    const names = Object.keys(stubs);
    const factory = new Function(...names, `${init}\nreturn init;`) as (...args: unknown[]) => () => Promise<void>;
    const done = factory(...names.map((name) => stubs[name]))();
    return { calls, done };
  }

  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('con Mi página: catalogById se llena sin esperarla, el esqueleto se queda y el catálogo se pinta una vez', async () => {
    let llegar!: (valor: unknown) => void;
    const { calls, done } = runInit(new Promise((resolve) => { llegar = resolve; }));
    await flush();
    // B1: los ramos del hero ya abren su ficha; N1: la cuadrícula sigue con su esqueleto mientras espera.
    expect(calls).toContain('catalogById');
    expect(calls).not.toContain('pintar');
    llegar(load().normalizarPagina(response));
    await done;
    expect(calls.filter((call) => call === 'pintar')).toHaveLength(1);
    expect(calls.indexOf('aplicar Mi página')).toBeLessThan(calls.indexOf('pintar'));
    expect(calls).not.toContain('sin Mi página');
  });

  it('sin Mi página a tiempo o con la ruta caída: el paquete se pinta una vez', async () => {
    const api = load();
    for (const pagina of [
      api.cargarPagina({ timeoutMs: 10, fetch: () => new Promise(() => {}) }),
      api.cargarPagina({ fetch: async () => { throw new Error('ruta caída'); } }),
      api.cargarPagina({ fetch: async () => ({ ok: false, json: async () => response }) }),
    ]) {
      const { calls, done } = runInit(pagina);
      await done;
      expect(calls.filter((call) => call === 'pintar')).toHaveLength(1);
      expect(calls.indexOf('sin Mi página')).toBeLessThan(calls.indexOf('pintar'));
      expect(calls).not.toContain('aplicar Mi página');
    }
  });

  it('nada más pinta el catálogo: aplicar Mi página no pinta y un filtro durante el esqueleto espera', () => {
    expect(appSource.match(/buildInitialCatalog\(\);/g) ?? []).toHaveLength(1);
    const aplicar = appSource.slice(appSource.indexOf('function aplicarPaginaAlCatalogo117('), appSource.indexOf('function sumarModelosPagina117('));
    expect(aplicar).toContain('ponerCatalogo(lista);');
    expect(aplicar).not.toMatch(/buildInitialCatalog|applyFilterDOM|updateFilterCounts/);
    const filtro = appSource.slice(appSource.indexOf('function applyFilterWithFLIP('), appSource.indexOf('const nextItems = getFilteredCatalog();'));
    expect(filtro).toContain('if (gridEl.getAttribute("aria-busy") === "true") return;');
    expect(appSource).toMatch(/const visibles = new Set\(getFilteredCatalog\(\)\.map/);
  });

  it('el esqueleto que espera es el de index.html (L-03 B; styles.css ya le quita el pulso con movimiento reducido)', () => {
    expect(indexSource).toMatch(/<div id="bouquet-grid" class="bouquet-grid" aria-busy="true">\s*<div class="bouquet-skeleton" aria-hidden="true">/);
    expect(appSource).toMatch(/gridEl\.replaceChildren\(fragment\);\s+gridEl\.setAttribute\("aria-busy", "false"\);/);
  });

  it('toda lista del catálogo llena catalogById, del que leen los ramos del hero', () => {
    // La única asignación de catalog es ponerCatalogo, que llena catalogById.
    const asignaciones = appSource.match(/(?<!let )\bcatalog = /g) ?? [];
    expect(asignaciones).toHaveLength(1);
    const poner = appSource.slice(appSource.indexOf('function ponerCatalogo('), appSource.indexOf('async function loadCatalog()'));
    expect(poner).toContain('catalog = enriched;');
    expect(poner).toContain('catalogById.set(ramo.id, ramo)');
    expect(appSource).toMatch(/async function loadCatalog\(\) \{\s+const rawRamos = await loadRawRamos\(\);\s+ponerCatalogo\(/);
    expect(appSource).toMatch(/const found = catalogById\.get\(id\);\s+if \(found\) openRamoDetail\(found, btn\);/);
  });

  it('los ramos del hero existen en ramos.json', () => {
    const ids = new Set((JSON.parse(ramosSource) as { ramos: { id: string; habilitado?: boolean }[] }).ramos
      .filter((ramo) => ramo.habilitado !== false).map((ramo) => ramo.id));
    const hero = [...indexSource.matchAll(/data-open-ramo="([^"]+)"/g)].map((match) => match[1]!);
    expect(hero.length).toBeGreaterThan(0);
    for (const id of hero) expect(ids.has(id), id).toBe(true);
  });

  it('si un ramo del hero está oculto en Mi página, su botón lleva al catálogo', () => {
    const bloque = appSource.slice(
      appSource.indexOf('/* ---------------- Clic en los 3 ramos recortados del hero'),
      appSource.indexOf('/* ---------------- Parallax 2 capas'),
    );
    const abiertos: string[] = [];
    const desplazamientos: unknown[] = [];
    const botones = [
      { id: 'frida', click: null as null | (() => void) },
      { id: 'oculto', click: null as null | (() => void) },
    ];
    const documento = {
      querySelectorAll: (selector: string) => (selector === '[data-open-ramo]'
        ? botones.map((boton) => ({
          getAttribute: (nombre: string) => (nombre === 'data-open-ramo' ? boton.id : null),
          addEventListener: (evento: string, fn: () => void) => { if (evento === 'click') boton.click = fn; },
        }))
        : []),
      getElementById: (id: string) => (id === 'catalogo'
        ? { scrollIntoView: (opciones: unknown) => desplazamientos.push(opciones) }
        : null),
    };
    new Function('document', 'catalogById', 'openRamoDetail', 'prefersReducedMotion', bloque)(
      documento,
      new Map([['frida', { id: 'frida' }]]),
      (ramo: { id: string }) => abiertos.push(ramo.id),
      () => false,
    );
    botones[0]!.click!();
    botones[1]!.click!();
    expect(abiertos).toEqual(['frida']);
    expect(desplazamientos).toEqual([{ behavior: 'smooth', block: 'start' }]);
  });

  it('con respuesta autoritativa de ramos oculta del hero fijo los no publicados sin reintroducir el catálogo', () => {
    const api = load();
    const heroFuente = appSource.slice(
      appSource.indexOf('function aplicarHeroPublicado117('),
      appSource.indexOf('// Mi página sobre la lista del paquete'),
    );
    expect(appSource).toContain('aplicarHeroPublicado117(pagina, ajuste.raw);');
    const paquete = [
      { id: 'evy', nombre: 'Evy', fotoNormalizada: 'assets/ramos-norm/evy.webp' },
      { id: 'frida', nombre: 'Frida', fotoNormalizada: 'assets/ramos-norm/frida.webp' },
      { id: 'scarlett', nombre: 'Scarlett', fotoNormalizada: 'assets/ramos-norm/scarlett.webp' },
      { id: 'lyla', nombre: 'Lyla', fotoNormalizada: 'assets/ramos-norm/lyla.webp' },
    ];
    function montarHero() {
      return ['evy', 'frida', 'scarlett'].map((id) => {
        const boton = new FakeElement('BUTTON');
        boton.setAttribute('data-open-ramo', id);
        boton.setAttribute('aria-label', `Ver detalle del ramo ${id}`);
        const img = new FakeElement('IMG');
        img.setAttribute('src', `assets/ramos-norm/${id}.webp`);
        img.setAttribute('srcset', `assets/ramos-norm/360/${id}.webp 360w`);
        img.setAttribute('sizes', '200px');
        img.setAttribute('alt', `Ramo ${id}`);
        boton.appendChild(img);
        return boton;
      });
    }
    function correrHero(pagina: unknown, ramosFinales: unknown) {
      const botones = montarHero();
      const documento = {
        querySelectorAll: (selector: string) => (selector === '[data-open-ramo]' ? botones : []),
      };
      const aplicar = new Function('document', 'paginaDatos117', `${heroFuente}\nreturn aplicarHeroPublicado117;`)(
        documento,
        () => api,
      ) as (page: unknown, raw: unknown) => void;
      aplicar(pagina, ramosFinales);
      return botones.map((boton) => ({
        id: boton.getAttribute('data-open-ramo'),
        hidden: boton.hidden === true,
        hiddenAttr: boton.getAttribute('hidden'),
        aria: boton.getAttribute('aria-label'),
        img: boton.children[0]!,
      }));
    }

    // Autoritativa: solo Frida sigue publicada; Evy y Scarlett desaparecen del hero y del catálogo.
    const conFrida = api.normalizarPagina({
      version: 1,
      published: { bouquets: true, reviews: false, blog: false, redes: false },
      bouquets: [{ id: 'modelo-frida', slug: 'frida', name: 'Frida publicada' }],
    })!;
    const ajusteFrida = api.combinarRamos(paquete, conFrida);
    expect(ajusteFrida.raw.map((ramo) => ramo.id)).toEqual(['frida']);
    const heroFrida = correrHero(conFrida, ajusteFrida.raw);
    expect(heroFrida.map((boton) => boton.hidden)).toEqual([true, false, true]);
    expect(heroFrida.map((boton) => boton.hiddenAttr)).toEqual(['', null, '']);
    expect(heroFrida.map((boton) => boton.aria)).toEqual([null, 'Ver detalle del ramo frida', null]);
    expect(heroFrida[0]!.img.getAttribute('alt')).toBeNull();
    expect(heroFrida[0]!.img.getAttribute('src')).toBeNull();
    expect(heroFrida[0]!.img.getAttribute('srcset')).toBeNull();
    expect(heroFrida[1]!.img.getAttribute('src')).toBe('assets/ramos-norm/frida.webp');

    // Ramos guardado y vacío: hero oculto y catálogo vacío, sin revivir el paquete.
    const vacia = api.normalizarPagina({
      version: 1,
      capabilities: ['bouquets-explicit-v118'],
      published: { bouquets: true, reviews: false, blog: false, redes: false },
      bouquets: [],
    })!;
    const ajusteVacio = api.combinarRamos(paquete, vacia);
    expect(ajusteVacio).toEqual({ raw: [], modelosExtra: {}, vitrinaId: null });
    expect(correrHero(vacia, ajusteVacio.raw).map((boton) => boton.hidden)).toEqual([true, true, true]);

    // Sin backend, sin señal o con respuesta vieja vacía: el hero estático actual queda intacto.
    for (const [pagina, ramos] of [
      [null, paquete],
      [api.normalizarPagina({ version: 1, published: { bouquets: false, reviews: false, blog: false, redes: false }, bouquets: [] }), paquete],
      [api.normalizarPagina({ version: 1, bouquets: [] }), paquete],
    ] as [unknown, unknown][]) {
      if (pagina) expect(api.combinarRamos(paquete, pagina).raw).toBe(paquete);
      const hero = correrHero(pagina, ramos);
      expect(hero.map((boton) => boton.hidden)).toEqual([false, false, false]);
      expect(hero.map((boton) => boton.aria)).toEqual([
        'Ver detalle del ramo evy',
        'Ver detalle del ramo frida',
        'Ver detalle del ramo scarlett',
      ]);
      expect(hero.map((boton) => boton.img.getAttribute('src'))).toEqual([
        'assets/ramos-norm/evy.webp',
        'assets/ramos-norm/frida.webp',
        'assets/ramos-norm/scarlett.webp',
      ]);
    }

    // Respuesta antigua sin published pero con entradas no vacías: muestra Frida y oculta los demás del hero.
    const vieja = api.normalizarPagina({
      version: 1,
      bouquets: [{ id: 'modelo-frida', slug: 'frida', name: 'Frida antigua' }],
    })!;
    const ajusteVieja = api.combinarRamos(paquete, vieja);
    expect(ajusteVieja.raw.map((ramo) => ramo.id)).toEqual(['frida']);
    expect(correrHero(vieja, ajusteVieja.raw).map((boton) => boton.hidden)).toEqual([true, false, true]);
  });
});

// m5 de #565: con reseñas publicadas, landings.js cambia solo las tarjetas y conserva la navegación del apartado.
describe('landing/landings.js · reseñas publicadas (m5 de #565)', () => {
  class Nodo {
    readonly children: Nodo[] = [];
    readonly attributes = new Map<string, string>();
    parentNode: Nodo | null = null;
    className = '';
    id = '';
    textContent = '';
    constructor(readonly tagName: string) {}
    setAttribute(name: string, value: string): void { this.attributes.set(name, String(value)); }
    getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
    removeAttribute(name: string): void { this.attributes.delete(name); }
    private adopt(child: Nodo): Nodo {
      child.parentNode?.children.splice(child.parentNode.children.indexOf(child), 1);
      child.parentNode = this;
      return child;
    }
    appendChild(child: Nodo): Nodo { this.children.push(this.adopt(child)); return child; }
    append(...nodes: Nodo[]): void { for (const node of nodes) this.appendChild(node); }
    insertBefore(child: Nodo, ref: Nodo): Nodo {
      this.adopt(child);
      this.children.splice(this.children.indexOf(ref), 0, child);
      return child;
    }
    replaceChildren(...nodes: Nodo[]): void {
      for (const child of this.children) child.parentNode = null;
      this.children.length = 0;
      this.append(...nodes);
    }
    remove(): void { this.parentNode?.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; }
    private matches(selector: string): boolean {
      if (selector.startsWith('.')) return this.className.split(/\s+/).includes(selector.slice(1));
      const attr = /^\[([\w-]+)\]$/.exec(selector);
      return attr ? this.attributes.has(attr[1]!) : false;
    }
    querySelectorAll(selector: string): Nodo[] {
      return this.children.flatMap((child) => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]);
    }
    querySelector(selector: string): Nodo | null { return this.querySelectorAll(selector)[0] ?? null; }
  }

  const fakeDoc = { createElement: (tag: string) => new Nodo(tag) };
  const fuente = landingsSource.slice(landingsSource.indexOf('function tarjetaResenaPublicada('), landingsSource.indexOf('function renderResenasView('));
  const api = load();
  const render = new Function('document', 'textoPagina', 'apiPaginaDatos', 'rutaImagenPagina', `${fuente}\nreturn renderResenasPublicadas;`)(
    fakeDoc,
    (el: Nodo, valor: unknown) => { el.textContent = String(valor ?? ''); return el; },
    () => api,
    (llave: string) => `/datos/img/${llave}`,
  ) as (container: Nodo, resenas: { foto: string; alt: string }[]) => void;

  function vistaDelPaquete() {
    const container = new Nodo('div');
    const cabecera = new Nodo('section');
    cabecera.setAttribute('data-resenas-paquete', '');
    const mazo = new Nodo('section');
    mazo.setAttribute('data-resenas-paquete', '');
    const controlesMazo = new Nodo('div');
    controlesMazo.className = 'deck-nav';
    mazo.appendChild(controlesMazo);
    const nav = new Nodo('section');
    nav.className = 'chapter-next';
    const aRedes = new Nodo('button');
    aRedes.setAttribute('data-switch-view', 'redes');
    nav.appendChild(aRedes);
    container.append(cabecera, mazo, nav);
    return { container, nav, aRedes };
  }

  it('cambia las capturas del paquete por las publicadas y conserva la navegación del apartado', () => {
    const { container, nav, aRedes } = vistaDelPaquete();
    render(container, [{ foto: KEY('a'), alt: 'Reseña ficticia uno' }, { foto: KEY('b'), alt: 'Reseña ficticia dos' }]);
    expect(container.querySelectorAll('[data-resenas-paquete]')).toHaveLength(0);
    expect(container.children).toHaveLength(2);
    expect(container.children[1]).toBe(nav);
    expect(nav.children[0]).toBe(aRedes);
    const grid = container.querySelector('.pagina-resenas-grid')!;
    expect(grid.children.map((figura) => figura.children[0]?.getAttribute('alt'))).toEqual(['Reseña ficticia uno', 'Reseña ficticia dos']);
    const seccion = container.children[0];

    // Otra respuesta: solo cambian las tarjetas; sección, cuadrícula y navegación son las mismas.
    render(container, [{ foto: KEY('c'), alt: 'Reseña ficticia tres' }]);
    expect(container.children).toHaveLength(2);
    expect(container.children[0]).toBe(seccion);
    expect(container.children[1]).toBe(nav);
    expect(container.querySelector('.pagina-resenas-grid')).toBe(grid);
    expect(grid.children).toHaveLength(1);
    expect(grid.children[0]?.children[0]?.getAttribute('alt')).toBe('Reseña ficticia tres');
  });

  it('la vista armada ya con reseñas publicadas también lleva la navegación', () => {
    const vista = landingsSource.slice(landingsSource.indexOf('function renderResenasView('), landingsSource.indexOf('const line1 = ['));
    expect(vista).toMatch(/container\.innerHTML = resenasNavHtml\(\);\s+renderResenasPublicadas\(container, base\.paginaPublicada\.resenas\);/);
    expect(fuente).not.toMatch(/container\.replaceChildren\(\)|container\.innerHTML/);
    expect(landingsSource).toMatch(/<\/section>\s+\$\{resenasNavHtml\(\)\}\s+`;\s+\}/);
    expect(landingsSource.match(/data-resenas-paquete>/g) ?? []).toHaveLength(2);
  });
});

// Blog estático (#565, Major): con Redes publicadas y sin Blog guardado ni entradas del Blog, blog.json se conserva;
// solo hay que ocultarlo cuando el Blog es autoritativo (guardado, aunque vacío) o llegan entradas del Blog.
describe('landing/landings.js · Blog estático en Redes (DOM real)', () => {
  class BlogNodo {
    readonly children: BlogNodo[] = [];
    readonly attributes = new Map<string, string>();
    parentNode: BlogNodo | null = null;
    className = '';
    id = '';
    hidden = false;
    dataset: Record<string, string> = {};
    readonly tagName: string;
    private ownText = '';
    constructor(tag: string) { this.tagName = tag.toUpperCase(); }
    get textContent(): string { return this.ownText + this.children.map((child) => child.textContent).join(''); }
    set textContent(value: string) { this.ownText = String(value ?? ''); }
    setAttribute(name: string, value: string): void {
      this.attributes.set(name, String(value));
      if (name === 'hidden') this.hidden = true;
    }
    getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
    removeAttribute(name: string): void {
      this.attributes.delete(name);
      if (name === 'hidden') this.hidden = false;
    }
    private adopt(child: BlogNodo): BlogNodo {
      child.parentNode?.children.splice(child.parentNode.children.indexOf(child), 1);
      child.parentNode = this;
      return child;
    }
    appendChild(child: BlogNodo): BlogNodo { this.children.push(this.adopt(child)); return child; }
    append(...nodes: BlogNodo[]): void { for (const node of nodes) this.appendChild(node); }
    replaceChildren(...nodes: BlogNodo[]): void {
      for (const child of this.children) child.parentNode = null;
      this.children.length = 0;
      this.ownText = '';
      this.append(...nodes);
    }
    remove(): void {
      if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
      this.parentNode = null;
    }
    private matches(selector: string): boolean {
      if (selector.startsWith('#')) return this.id === selector.slice(1);
      if (selector.startsWith('.')) return this.className.split(/\s+/).includes(selector.slice(1));
      const attr = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(selector);
      if (attr) {
        if (attr[2] === undefined) return this.attributes.has(attr[1]!) || Object.hasOwn(this.dataset, attr[1]!);
        return this.attributes.get(attr[1]!) === attr[2] || this.dataset[attr[1]!] === attr[2];
      }
      return this.tagName === selector.toUpperCase();
    }
    querySelectorAll(selector: string): BlogNodo[] {
      return this.children.flatMap((child) => [
        ...(child.matches(selector) ? [child] : []),
        ...child.querySelectorAll(selector),
      ]);
    }
    querySelector(selector: string): BlogNodo | null { return this.querySelectorAll(selector)[0] ?? null; }
    closest(selector: string): BlogNodo | null {
      let current: BlogNodo | null = this;
      while (current) {
        if (current.matches(selector)) return current;
        current = current.parentNode;
      }
      return null;
    }
    scrollIntoView(): void {}
  }

  const RED_POST = {
    id: 'red-1', kind: 'red', title: 'Publicación ficticia', date: '2026-12-17',
    url: 'https://www.instagram.com/p/Ficticio1/',
  };
  const BLOG_POST = {
    id: 'blog-1', kind: 'blog', title: 'Entrada ficticia', date: '2026-12-18', text: 'Texto ficticio del blog.',
  };

  function crearHarness() {
    const api = load();
    const location = { hash: '#blog' };
    const mounted: BlogNodo[] = [];
    const builtViews = new Set<string>();
    let currentPage: unknown = null;
    let currentRedes: BlogNodo | null = null;
    const doc = {
      createElement: (tag: string) => new BlogNodo(tag),
      querySelector: (_selector: string) => null,
      querySelectorAll: (_selector: string) => [] as BlogNodo[],
      getElementById: (id: string) => (id === 'view-redes' ? currentRedes : null),
    };
    const win = { MacaBlog: { montar: (node: BlogNodo) => { mounted.push(node); } } };
    const observer = class { observe(): void {} disconnect(): void {} };
    const helperFuente = landingsSource.slice(
      landingsSource.indexOf('  // El blog del paquete (blog.json)'),
      landingsSource.indexOf('  // Enlace de una entrada de redes'),
    );
    const blogFuente = landingsSource.slice(
      landingsSource.indexOf('  // Solo con al menos una entrada del blog'),
      landingsSource.indexOf('  function makeCurtainSvg'),
    );
    const codigo = `
      let paginaPublicada = null;
      let igEmbedScriptPromise = null;
      const paginaLista = Promise.resolve(null);
      const REDES_PAGE_SIZE = 6;
      const feedBrowsers = new WeakMap();
      ${helperFuente}
      ${blogFuente}
      return {
        conectarBlogEnRedes,
        aplicarPaginaPublicada,
        setPagina: (pagina) => { paginaPublicada = pagina; },
      };
    `;
    const nombres = [
      'document', 'window', 'location', 'IntersectionObserver', 'requestAnimationFrame',
      'apiPaginaDatos', 'textoPagina', 'rutaImagenPagina', 'entradasPorTipo', 'feedDeRedesPagina',
      'grupoPublicadoPagina', 'ranuraPublicada', 'REDES_MACA', 'flecha', 'waUrl', 'appApi',
      'MacaBlog', 'builtViews', 'renderResenasPublicadas', 'sortRedesPosts', 'entradaAPostPublicada',
      'ajustarFiltrosRedes', 'paintRedesPosts',
    ];
    const valores = [
      doc, win, location, observer, (fn: () => void) => fn(),
      () => api,
      (el: BlogNodo, valor: unknown) => api.ponerTexto(el as never, valor),
      (key: string) => api.rutaImagen(key),
      () => api.dividirEntradas(currentPage && Array.isArray((currentPage as { entradas?: unknown[] }).entradas)
        ? (currentPage as { entradas: unknown[] }).entradas : []),
      () => api.feedDeRedes(currentPage && Array.isArray((currentPage as { entradas?: unknown[] }).entradas)
        ? (currentPage as { entradas: unknown[] }).entradas : []),
      (grupo: string) => api.grupoPublicado(currentPage, grupo),
      () => '',
      [],
      () => '',
      () => '',
      () => ({ prefersReducedMotion: () => true }),
      win.MacaBlog,
      builtViews,
      () => {},
      (posts: unknown[]) => [...posts],
      (entrada: { id: string }) => ({ id: entrada.id, red: 'instagram', categoria: 'fotos', fecha: '2026-12-17', titulo: 'x', texto: '', enlace: '' }),
      () => {},
      () => {},
    ];
    const run = (new Function(...nombres, codigo) as (...args: unknown[]) => {
      conectarBlogEnRedes(container: BlogNodo): void;
      aplicarPaginaPublicada(): void;
      setPagina(page: unknown): void;
    })(...valores);
    const pagina = (published: object, posts: unknown[]) => api.normalizarPagina({
      version: 1,
      bouquets: [],
      published: { bouquets: false, reviews: false, blog: false, redes: false, ...published },
      posts,
    })!;
    return {
      api, builtViews, mounted, location, run,
      pagina,
      setPagina(page: unknown): void { currentPage = page; run.setPagina(page); },
      setRedes(container: BlogNodo): void { currentRedes = container; },
    };
  }

  function montarRedes(): { container: BlogNodo; blog: BlogNodo } {
    const container = new BlogNodo('div');
    const blog = new BlogNodo('section');
    blog.id = 'blog-integrado';
    blog.hidden = true;
    blog.textContent = 'Blog estático del paquete';
    container.appendChild(blog);
    return { container, blog };
  }

  const flush = async (): Promise<void> => {
    for (let round = 0; round < 4; round += 1) await Promise.resolve();
  };

  it('al arrancar con Redes publicadas y blog no guardado conserva y monta el Blog estático', async () => {
    const h = crearHarness();
    const { container, blog } = montarRedes();
    h.setRedes(container);
    h.setPagina(h.pagina({ redes: true }, [RED_POST]));
    h.run.conectarBlogEnRedes(container);
    await flush();
    expect(blog.hidden).toBe(false);
    expect(h.mounted).toEqual([blog]);
    expect(blog.textContent).toContain('Blog estático del paquete');
  });

  it('si Mi página llega tarde con Redes y sin Blog publicado, conserva el Blog estático ya montado', async () => {
    const h = crearHarness();
    const { container, blog } = montarRedes();
    h.setRedes(container);
    h.builtViews.add('redes');
    h.run.conectarBlogEnRedes(container);
    await flush();
    expect(h.mounted).toEqual([blog]);

    h.setPagina(h.pagina({ redes: true }, [RED_POST]));
    h.run.aplicarPaginaPublicada();
    expect(blog.hidden).toBe(false);
    expect(h.mounted).toEqual([blog]);
    expect(blog.textContent).toContain('Blog estático del paquete');
  });

  it('un Blog autoritativo vacío oculta el Blog estático aunque haya Redes, al arrancar y en respuesta tardía', async () => {
    const arranque = crearHarness();
    const { container, blog } = montarRedes();
    arranque.setRedes(container);
    arranque.setPagina(arranque.pagina({ redes: true, blog: true }, [RED_POST]));
    arranque.run.conectarBlogEnRedes(container);
    await flush();
    expect(blog.hidden).toBe(true);
    expect(arranque.mounted).toEqual([]);

    const tardia = crearHarness();
    const { container: container2, blog: blog2 } = montarRedes();
    tardia.setRedes(container2);
    tardia.builtViews.add('redes');
    tardia.run.conectarBlogEnRedes(container2);
    await flush();
    expect(tardia.mounted).toEqual([blog2]);
    tardia.setPagina(tardia.pagina({ redes: true, blog: true }, [RED_POST]));
    tardia.run.aplicarPaginaPublicada();
    expect(blog2.hidden).toBe(true);
  });

  it('las entradas del Blog sustituyen al Blog estático; si hay Redes, van en el feed y el estático se oculta', async () => {
    const soloBlog = crearHarness();
    const { container, blog } = montarRedes();
    soloBlog.setRedes(container);
    soloBlog.setPagina(soloBlog.pagina({ blog: true }, [BLOG_POST]));
    soloBlog.run.conectarBlogEnRedes(container);
    await flush();
    expect(blog.hidden).toBe(false);
    expect(soloBlog.mounted).toEqual([]);
    expect(blog.textContent).toContain('Blog de MACA');
    expect(blog.textContent).toContain('Entrada ficticia');
    expect(blog.textContent).not.toContain('Blog estático del paquete');

    const conRedes = crearHarness();
    const { container: container2, blog: blog2 } = montarRedes();
    conRedes.setRedes(container2);
    conRedes.setPagina(conRedes.pagina({ redes: true }, [RED_POST, BLOG_POST]));
    conRedes.run.conectarBlogEnRedes(container2);
    await flush();
    expect(blog2.hidden).toBe(true);
    expect(conRedes.mounted).toEqual([]);
    expect(blog2.textContent).toContain('Blog estático del paquete');
  });
});
