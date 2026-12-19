// Respuesta 4 del orquestador (#565, tarea 3.2): la landing pone todo texto de /datos/pagina.json con textContent,
// nunca con innerHTML. Corre landing/pagina-datos.js con un documento falso que falla si alguien escribe innerHTML.
import { afterEach, describe, expect, it, vi } from 'vitest';
import source from '../../../landing/pagina-datos.js?raw';
import appSource from '../../../landing/app.js?raw';
import landingsSource from '../../../landing/landings.js?raw';
import indexSource from '../../../landing/index.html?raw';
import ramosSource from '../../../landing/ramos.json?raw';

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
  enlaceSeguro(url: unknown): string | undefined;
  respaldoRamo: string;
  combinarRamos(rawRamos: Record<string, unknown>[], pagina: unknown): {
    raw: Record<string, unknown>[];
    modelosExtra: Record<string, { glb: string }>;
    vitrinaId: string | null;
  };
  dividirEntradas(entradas: unknown): { redes: { id: string; tipo: string }[]; blogs: { id: string; tipo: string }[] };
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

  it('los enlaces de redes son solo https y de los hosts permitidos, también al pintar', () => {
    const api = load();
    for (const bad of ['http://www.instagram.com/p/Ficticio1/', 'https://instagram.com/p/Ficticio1/', 'https://www.instagram.com.evil.example/p/x/',
      'javascript:alert(1)', 'https://otro.example/x', 'https://www.facebook.com/', 'https://usuario@www.facebook.com/maca', 'https://www.instagram.com/stories/x/']) {
      expect(api.enlaceSeguro(bad), bad).toBeUndefined();
    }
    expect(api.enlaceSeguro('https://www.facebook.com/maca.ficticia')).toBe('https://www.facebook.com/maca.ficticia');
    expect(api.enlaceSeguro('https://www.instagram.com/reel/Ficticio2/')).toBe('https://www.instagram.com/reel/Ficticio2/');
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
    // Sin ramos publicados, el catálogo del paquete se queda tal cual (la misma lista).
    expect(api.combinarRamos(paquete, { ramos: [] }).raw).toBe(paquete);
    expect(api.combinarRamos(paquete, null).raw).toBe(paquete);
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
    // landings.js usa cada lista para su sección y no la lista completa.
    expect(landingsSource).not.toMatch(/paginaPublicada\.entradas\.(?:map|length)/);
    expect(landingsSource).toMatch(/renderRedesView\(container, redesPublicadas\.map\(entradaAPostPublicada\), true\)/);
    expect(landingsSource).toMatch(/aplicarBlogPublicado\(container, entradasPorTipo\(\)\.blogs\)/);
    expect(landingsSource).not.toContain('Aún no hay publicaciones aquí.');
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

describe('landing/app.js · catálogo (B1 de #565)', () => {
  const init = appSource.slice(appSource.indexOf('async function init()'), appSource.indexOf('function refrescarDialogo3D()'));

  it('pinta el catálogo del paquete sin esperar a Mi página y Mi página se aplica encima', () => {
    expect(init).toContain('const rawRamos = await loadCatalog();');
    expect(init).not.toMatch(/Promise\.all\(\[loadRawRamos\(\), paginaPromise\]\)/);
    const pinta = init.indexOf('buildInitialCatalog();');
    const espera = init.indexOf('await paginaPromise');
    expect(pinta).toBeGreaterThan(-1);
    expect(espera).toBeGreaterThan(pinta);
    expect(init).toMatch(/aplicarPaginaAlCatalogo117\(rawRamos, await paginaPromise\)/);
  });

  it('toda lista del catálogo llena catalogById, del que leen los ramos del hero', () => {
    // La única asignación de catalog es ponerCatalogo, que llena catalogById.
    const asignaciones = appSource.match(/(?<!let )\bcatalog = /g) ?? [];
    expect(asignaciones).toHaveLength(1);
    const poner = appSource.slice(appSource.indexOf('function ponerCatalogo('), appSource.indexOf('async function loadCatalog()'));
    expect(poner).toContain('catalog = enriched;');
    expect(poner).toContain('catalogById.set(ramo.id, ramo)');
    expect(appSource).toMatch(/async function loadCatalog\(\) \{\s+const rawRamos = await loadRawRamos\(\);\s+ponerCatalogo\(/);
    expect(appSource).toMatch(/function aplicarPaginaAlCatalogo117[\s\S]*?ponerCatalogo\(lista\);[\s\S]*?buildInitialCatalog\(\);/);
    expect(appSource).toMatch(/const found = catalogById\.get\(id\);\s+if \(found\) openRamoDetail\(found, btn\);/);
  });

  it('los ramos del hero existen en ramos.json', () => {
    const ids = new Set((JSON.parse(ramosSource) as { ramos: { id: string; habilitado?: boolean }[] }).ramos
      .filter((ramo) => ramo.habilitado !== false).map((ramo) => ramo.id));
    const hero = [...indexSource.matchAll(/data-open-ramo="([^"]+)"/g)].map((match) => match[1]!);
    expect(hero.length).toBeGreaterThan(0);
    for (const id of hero) expect(ids.has(id), id).toBe(true);
  });
});
