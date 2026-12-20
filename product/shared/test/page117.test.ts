import { describe, expect, it } from 'vitest';
import {
  MODEL_PAGE_MAX_BYTES_117,
  NOSOTRAS_SLOTS_117,
  checkModelPage117,
  checkPagePosts117,
  checkSettingPage117,
  glbPathOf117,
  isPageDate117,
  isSocialUrl117,
  nosotrasRowLabel117,
  readModelPage117,
  readPagePosts117,
  readSettingPage117,
  settingPageImageKeys117,
  visibleCount117,
  visibleCountLabel117,
} from '../src/domain/page117';

// Fictitious keys and texts only: no real photo, review or post.
const KEY_A = 'a'.repeat(32);
const KEY_B = 'b'.repeat(32);
const KEY_C = 'c'.repeat(32);
const at = '2026-12-18T22:00:00Z';
const js = (value: unknown) => JSON.stringify(value);

describe('page117 de un ramo (#565, tarea 2.1)', () => {
  it('acepta el mínimo y el completo', () => {
    expect(checkModelPage117(js({ visible: false }))).toBeNull();
    expect(checkModelPage117(js({
      visible: true, slug: 'ramo-ficticio-1', glb: 'assets/3d-web-v2/ramo-ficticio-1.glb',
      price: { sizes: { base: 85000, v1: 120000 }, authorizedAt: at },
    }))).toBeNull();
  });

  it('pide JSON de objeto con visible booleano y sin campos desconocidos', () => {
    expect(checkModelPage117(42)).toBe('json');
    expect(checkModelPage117('{')).toBe('json');
    expect(checkModelPage117(js([]))).toBe('objeto');
    expect(checkModelPage117(js({}))).toBe('visible');
    expect(checkModelPage117(js({ visible: 'sí' }))).toBe('visible');
    expect(checkModelPage117(js({ visible: true, cost: 1 }))).toBe('desconocido');
  });

  it('valida los bordes del slug', () => {
    expect(checkModelPage117(js({ visible: true, slug: 'a' }))).toBeNull();
    expect(checkModelPage117(js({ visible: true, slug: 'a'.repeat(60) }))).toBeNull();
    expect(checkModelPage117(js({ visible: true, slug: 'a'.repeat(61) }))).toBe('slug');
    expect(checkModelPage117(js({ visible: true, slug: '' }))).toBe('slug');
    expect(checkModelPage117(js({ visible: true, slug: 'Ramo' }))).toBe('slug');
    expect(checkModelPage117(js({ visible: true, slug: 'ramo_1' }))).toBe('slug');
    expect(checkModelPage117(js({ visible: true, slug: '../ramo' }))).toBe('slug');
  });

  it('solo enlaza modelos preparados de la carpeta v2', () => {
    expect(checkModelPage117(js({ visible: true, glb: 'assets/3d-web-v2/x.glb' }))).toBeNull();
    expect(checkModelPage117(js({ visible: true, glb: 'assets/3d-web-v2/../secreto.glb' }))).toBe('glb');
    expect(checkModelPage117(js({ visible: true, glb: 'assets/3d-web/x.glb' }))).toBe('glb');
    expect(checkModelPage117(js({ visible: true, glb: 'https://otro.example/x.glb' }))).toBe('glb');
    expect(checkModelPage117(js({ visible: true, glb: 'assets/3d-web-v2/x.gltf' }))).toBe('glb');
    expect(checkModelPage117(js({ visible: true, glb: `assets/3d-web-v2/${'a'.repeat(61)}.glb` }))).toBe('glb');
  });

  it('el precio es una copia en centavos positivos por tamaño, con instante, sin costo', () => {
    const page = (price: unknown) => checkModelPage117(js({ visible: true, price }));
    expect(page({ sizes: {}, authorizedAt: at })).toBe('precio');
    expect(page({ sizes: { base: 0 }, authorizedAt: at })).toBe('precio');
    expect(page({ sizes: { base: 1.5 }, authorizedAt: at })).toBe('precio');
    expect(page({ sizes: { base: -1 }, authorizedAt: at })).toBe('precio');
    expect(page({ sizes: { base: 100 } })).toBe('precio');
    expect(page({ sizes: { base: 100 }, authorizedAt: 'ayer' })).toBe('precio');
    expect(page({ sizes: { base: 100 }, authorizedAt: at, costCents: 50 })).toBe('precio');
    expect(page({ sizes: { base: 100 }, authorizedAt: at, generation: 'gen-1' })).toBeNull();
    expect(page({ sizes: { base: 100 }, authorizedAt: at, generation: 'con espacio' })).toBe('precio');
    expect(page({ sizes: { 'mal id': 100 }, authorizedAt: at })).toBe('precio');
    const eleven = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`s${i}`, 100]));
    const twelve = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`s${i}`, 100]));
    expect(page({ sizes: eleven, authorizedAt: at })).toBeNull();
    expect(page({ sizes: twelve, authorizedAt: at })).toBe('precio');
  });

  it('no pasa de 2 KiB', () => {
    const value = js({ visible: true, slug: 'a', glb: 'assets/3d-web-v2/a.glb' });
    expect(checkModelPage117(value + ' '.repeat(MODEL_PAGE_MAX_BYTES_117 - value.length))).toBeNull();
    expect(checkModelPage117(value + ' '.repeat(MODEL_PAGE_MAX_BYTES_117 - value.length + 1))).toBe('tamaño');
  });

  it('un valor ausente o inválido se lee como «como hoy»', () => {
    expect(readModelPage117(undefined)).toBeNull();
    expect(readModelPage117(js({ visible: 'no' }))).toBeNull();
    expect(readModelPage117(js({ visible: true }))).toEqual({ visible: true });
  });

  it('arma la ruta del modelo desde el slug', () => {
    expect(glbPathOf117('ramo-ficticio')).toBe('assets/3d-web-v2/ramo-ficticio.glb');
    expect(glbPathOf117('Ramo Ficticio')).toBeNull();
    expect(checkModelPage117(js({ visible: true, glb: glbPathOf117('ramo-ficticio') }))).toBeNull();
  });
});

describe('page117 del ajuste (#565, tarea 2.1)', () => {
  it('empieza con precios apagados', () => {
    expect(readSettingPage117(undefined)).toEqual({ prices: 'off' });
    expect(readSettingPage117(js({ prices: 'quizá' }))).toEqual({ prices: 'off' });
  });

  it('acepta los tres modos y nada más', () => {
    for (const prices of ['off', 'all', 'some']) expect(checkSettingPage117(js({ prices }))).toBeNull();
    expect(checkSettingPage117(js({}))).toBe('precios');
    expect(checkSettingPage117(js({ prices: 'on' }))).toBe('precios');
    expect(checkSettingPage117(js({ prices: 'off', extra: 1 }))).toBe('desconocido');
  });

  it('valida la decisión coherente de precios: generación e ids únicos', () => {
    expect(checkSettingPage117(js({ prices: 'some', priceDecision: { generation: 'g1', selected: ['m1', 'm2'] } }))).toBeNull();
    expect(checkSettingPage117(js({ prices: 'off', priceDecision: { generation: 'g1', selected: [] } }))).toBeNull();
    expect(checkSettingPage117(js({ prices: 'some', priceDecision: { generation: 'g1' } }))).toBe('decision');
    expect(checkSettingPage117(js({ prices: 'some', priceDecision: { generation: 'con espacio', selected: [] } }))).toBe('decision');
    expect(checkSettingPage117(js({ prices: 'some', priceDecision: { generation: 'g1', selected: ['m1', 'm1'] } }))).toBe('decision');
    expect(checkSettingPage117(js({ prices: 'some', priceDecision: { generation: 'g1', selected: ['mal id'] } }))).toBe('decision');
    expect(checkSettingPage117(js({ prices: 'some', priceDecision: { generation: 'g1', selected: [], extra: true } }))).toBe('decision');
  });

  it('acepta marcadores durables opcionales de autoría por sección y rechaza formas inválidas', () => {
    expect(checkSettingPage117(js({ prices: 'off', published: {} }))).toBeNull();
    expect(checkSettingPage117(js({ prices: 'off', published: { bouquets: true, blog: true, redes: false } }))).toBeNull();
    expect(readSettingPage117(js({ prices: 'off', published: { bouquets: true } }))).toEqual({
      prices: 'off', published: { bouquets: true },
    });
    expect(checkSettingPage117(js({ prices: 'off', published: { bouquets: 'sí' } }))).toBe('publicado');
    expect(checkSettingPage117(js({ prices: 'off', published: { blog: null } }))).toBe('publicado');
    expect(checkSettingPage117(js({ prices: 'off', published: [] }))).toBe('publicado');
    expect(checkSettingPage117(js({ prices: 'off', published: { ramos: true } }))).toBe('publicado');
  });

  it('valida protagonista y ranuras de Nosotras', () => {
    expect(checkSettingPage117(js({ prices: 'off', featuredModelId: 'modelo-1' }))).toBeNull();
    expect(checkSettingPage117(js({ prices: 'off', featuredModelId: 'con espacio' }))).toBe('protagonista');
    const all = Object.fromEntries(NOSOTRAS_SLOTS_117.map((slot) => [slot, KEY_A]));
    expect(checkSettingPage117(js({ prices: 'off', nosotras: all }))).toBeNull();
    expect(checkSettingPage117(js({ prices: 'off', nosotras: { 'retrato-3': KEY_A } }))).toBe('ranura');
    expect(checkSettingPage117(js({ prices: 'off', nosotras: { 'las-dos': 'foto.jpg' } }))).toBe('llave');
    expect(checkSettingPage117(js({ prices: 'off', nosotras: [] }))).toBe('nosotras');
  });

  it('valida reseñas: 24 como máximo, alt obligatorio de 120 y ids únicos', () => {
    const review = (id: string, alt = 'Captura ficticia de una reseña') => ({ id, key: KEY_A, alt, visible: true });
    const many = (count: number) => Array.from({ length: count }, (_, i) => review(`r${i}`));
    expect(checkSettingPage117(js({ prices: 'off', reviews: many(24) }))).toBeNull();
    expect(checkSettingPage117(js({ prices: 'off', reviews: many(25) }))).toBe('reseñas');
    expect(checkSettingPage117(js({ prices: 'off', reviews: [review('r1', 'a'.repeat(120))] }))).toBeNull();
    expect(checkSettingPage117(js({ prices: 'off', reviews: [review('r1', 'a'.repeat(121))] }))).toBe('alt');
    expect(checkSettingPage117(js({ prices: 'off', reviews: [review('r1', '   ')] }))).toBe('alt');
    expect(checkSettingPage117(js({ prices: 'off', reviews: [review('r1'), review('r1')] }))).toBe('reseña');
    expect(checkSettingPage117(js({ prices: 'off', reviews: [{ ...review('r1'), key: 'x' }] }))).toBe('llave');
    expect(checkSettingPage117(js({ prices: 'off', reviews: [{ ...review('r1'), name: 'Clienta' }] }))).toBe('reseña');
  });

  it('no pasa de 16 KiB', () => {
    expect(checkSettingPage117(js({ prices: 'off' }) + ' '.repeat(16 * 1024))).toBe('tamaño');
  });
});

describe('pagePosts117 (#565, tarea 2.1)', () => {
  const blog = (id: string, patch: Record<string, unknown> = {}) =>
    ({ id, kind: 'blog', title: 'Entrada ficticia', date: '2026-12-18', visible: true, ...patch });
  const red = (id: string, url: string) => ({ id, kind: 'red', title: 'Publicación ficticia', date: '2026-12-18', url, visible: true });

  it('acepta blog y redes válidas', () => {
    expect(checkPagePosts117(js([]))).toBeNull();
    expect(checkPagePosts117(js([
      blog('b1', { text: 'Texto ficticio\ncon salto', photoKey: KEY_B }),
      red('r1', 'https://www.instagram.com/p/AbC_123-x/'),
      red('r2', 'https://www.instagram.com/reel/XyZ/'),
      red('r3', 'https://www.facebook.com/taller.ficticio/posts/1'),
    ]))).toBeNull();
  });

  it('20 entradas como máximo, título de 80 y texto de 400', () => {
    expect(checkPagePosts117(js(Array.from({ length: 20 }, (_, i) => blog(`b${i}`))))).toBeNull();
    expect(checkPagePosts117(js(Array.from({ length: 21 }, (_, i) => blog(`b${i}`))))).toBe('lista');
    expect(checkPagePosts117(js([blog('b1', { title: 'a'.repeat(80) })]))).toBeNull();
    expect(checkPagePosts117(js([blog('b1', { title: 'a'.repeat(81) })]))).toBe('titulo');
    expect(checkPagePosts117(js([blog('b1', { text: 'a'.repeat(400) })]))).toBeNull();
    expect(checkPagePosts117(js([blog('b1', { text: 'a'.repeat(401) })]))).toBe('texto');
  });

  it('rechaza fecha imposible, tipo desconocido, llave mala e id repetido', () => {
    expect(checkPagePosts117(js([blog('b1', { date: '2026-02-30' })]))).toBe('fecha');
    expect(checkPagePosts117(js([blog('b1', { kind: 'tiktok' })]))).toBe('tipo');
    expect(checkPagePosts117(js([blog('b1', { photoKey: 'foto' })]))).toBe('llave');
    expect(checkPagePosts117(js([blog('b1'), blog('b1')]))).toBe('entrada');
    expect(checkPagePosts117(js([blog('b1', { title: 'Con\u0007control' })]))).toBe('titulo');
  });

  it('un blog no lleva enlace y una red pide una publicación de instagram.com o facebook.com por https (m8)', () => {
    expect(checkPagePosts117(js([blog('b1', { url: 'https://www.instagram.com/p/x/' })]))).toBe('enlace');
    expect(checkPagePosts117(js([{ ...red('r1', ''), url: undefined }]))).toBe('enlace');
    for (const url of [
      'http://www.instagram.com/p/x/',
      'https://instagram.com.malo.example/p/x/',
      'https://www.instagram.com/stories/x/',
      'https://www.instagram.com/',
      'https://usuario:clave@www.facebook.com/x',
      'https://www.facebook.com:8443/x',
      'https://www.facebook.com/',
      'https://www.instagram.com/taller_ficticio/',
      'https://www.facebook.com/taller.ficticio',
      'https://www.facebook.com/profile.php?id=100000000000001',
      'https://www.facebook.com/l.php?u=https%3A%2F%2Fmalo.example',
      'https://www.youtube.com/watch?v=x',
      'javascript:alert(1)',
    ]) {
      expect(isSocialUrl117(url), url).toBe(false);
      expect(checkPagePosts117(js([red('r1', url)])), url).toBe('enlace');
    }
  });

  it('se lee vacío si está ausente o es inválido', () => {
    expect(readPagePosts117(undefined)).toEqual([]);
    expect(readPagePosts117(js([blog('b1', { date: 'mañana' })]))).toEqual([]);
  });
});

describe('fechas, llaves y conteos', () => {
  it('fechas reales', () => {
    expect(isPageDate117('2028-02-29')).toBe(true);
    expect(isPageDate117('2026-02-29')).toBe(false);
    expect(isPageDate117('2026-13-01')).toBe(false);
  });

  it('las llaves de imagen del ajuste cuentan reseñas ocultas y fotos de entradas', () => {
    const keys = settingPageImageKeys117(
      { prices: 'off', nosotras: { 'las-dos': KEY_A }, reviews: [{ id: 'r1', key: KEY_B, alt: 'x', visible: false }] },
      [{ id: 'b1', kind: 'blog', title: 't', date: '2026-12-18', photoKey: KEY_C, visible: false }],
    );
    expect(keys.sort()).toEqual([KEY_A, KEY_B, KEY_C]);
  });

  it('«N de M visibles» con singular en 1', () => {
    expect(visibleCountLabel117(1, 3)).toBe('1 de 3 visible');
    expect(visibleCountLabel117(0, 3)).toBe('0 de 3 visibles');
    expect(visibleCountLabel117(2, 3)).toBe('2 de 3 visibles');
    expect(visibleCount117([{ visible: true }, { visible: false }, { visible: true }])).toEqual({ shown: 2, total: 3 });
    expect(nosotrasRowLabel117()).toBe('Retratos y taller · 7 de 7 visibles');
  });
});
