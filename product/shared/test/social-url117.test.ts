// m8 de #565: una sola regla para los enlaces de publicaciones de «Agregar de redes». La app y el servidor usan normalizeSocialUrl117 e
// isSocialUrl117 (page117.ts); la landing, enlaceRed de landing/pagina-datos.js (MacaPaginaDatos.enlaceSeguro). Esta
// tabla corre contra las dos, así que no pueden separarse. Solo cuentas ficticias.
import { describe, expect, it } from 'vitest';
import source from '../../../landing/pagina-datos.js?raw';
import { checkPagePosts117, isSocialUrl117, normalizeSocialUrl117 } from '../src/domain/page117';

function landing(): (value: unknown) => string | undefined {
  const fakeWindow: { MacaPaginaDatos?: { enlaceSeguro(value: unknown): string | undefined } } = {};
  new Function('window', source)(fakeWindow);
  return fakeWindow.MacaPaginaDatos!.enlaceSeguro;
}

/** Entrada → forma canónica, o null si se rechaza. */
const CASES: [string, string | null][] = [
  // Instagram: /p/<código>/, /reel/<código>/ o /<usuario>/p|reel/<código>/; query y hash se quitan.
  ['https://www.instagram.com/p/Ficticio_1-a/', 'https://www.instagram.com/p/Ficticio_1-a/'],
  ['https://www.instagram.com/reel/Ficticio2', 'https://www.instagram.com/reel/Ficticio2/'],
  ['https://instagram.com/p/Ficticio3/', 'https://www.instagram.com/p/Ficticio3/'],
  ['https://www.instagram.com/taller_ficticio/p/Ficticio4/', 'https://www.instagram.com/p/Ficticio4/'],
  ['https://www.instagram.com/taller.ficticio/reel/Ficticio5/', 'https://www.instagram.com/reel/Ficticio5/'],
  ['https://www.instagram.com/p/Ficticio6/?igsh=Q29kaWdvRmljdGljaW8=&utm_source=ig_web_copy_link', 'https://www.instagram.com/p/Ficticio6/'],
  ['https://www.instagram.com/reel/Ficticio7/#comentarios', 'https://www.instagram.com/reel/Ficticio7/'],
  ['https://www.instagram.com/taller_ficticio/', null],
  ['https://www.instagram.com/taller_ficticio', null],
  ['https://www.instagram.com/stories/taller_ficticio/1/', null],
  ['https://www.instagram.com/reels/Ficticio8/', null],
  ['https://www.instagram.com/tv/Ficticio9/', null],
  ['https://www.instagram.com/p/', null],
  ['https://www.instagram.com/p/Ficticio1/extra/', null],
  ['https://www.instagram.com/p/con.punto/', null],
  ['https://www.instagram.com/p/' + 'a'.repeat(65) + '/', null],
  ['https://www.instagram.com/.taller/p/Ficticio1/', null],
  ['https://www.instagram.com/', null],
  ['https://m.instagram.com/p/Ficticio1/', null],
  ['http://www.instagram.com/p/Ficticio1/', null],
  ['https://www.instagram.com.malo.example/p/Ficticio1/', null],
  ['https://usuario:clave@www.instagram.com/p/Ficticio1/', null],
  ['https://www.instagram.com:8443/p/Ficticio1/', null],
  // Facebook: solo publicaciones; forma canónica en www.facebook.com con solo v, fbid, story_fbid e id.
  ['https://www.facebook.com/taller.ficticio/posts/pfbid0Ficticio1', 'FB/taller.ficticio/posts/pfbid0Ficticio1'],
  ['https://facebook.com/TallerFicticio/posts/123456789/', 'FB/TallerFicticio/posts/123456789'],
  ['https://m.facebook.com/taller.ficticio/videos/123456789/?mibextid=Ficticio', 'FB/taller.ficticio/videos/123456789'],
  ['https://www.facebook.com/reel/123456789/?s=single_unit', 'FB/reel/123456789'],
  ['https://www.facebook.com/share/p/Ficticio1A/', 'FB/share/p/Ficticio1A/'],
  ['https://www.facebook.com/share/r/Ficticio2B', 'FB/share/r/Ficticio2B/'],
  ['https://m.facebook.com/share/v/Ficticio3C/#arriba', 'FB/share/v/Ficticio3C/'],
  ['https://www.facebook.com/watch/?v=123456789&ref=sharing', 'FB/watch/?v=123456789'],
  ['https://www.facebook.com/watch?v=123456789', 'FB/watch/?v=123456789'],
  ['https://www.facebook.com/photo/?fbid=123456789&set=a.1', 'FB/photo/?fbid=123456789'],
  ['https://www.facebook.com/photo.php?fbid=123456789&set=a.1&type=3', 'FB/photo.php?fbid=123456789'],
  ['https://www.facebook.com/permalink.php?id=100000000000001&story_fbid=pfbid0Ficticio&mibextid=x#c', 'FB/permalink.php?story_fbid=pfbid0Ficticio&id=100000000000001'],
  ['https://facebook.com/story.php?story_fbid=123&id=456', 'FB/story.php?story_fbid=123&id=456'],
  ['https://www.facebook.com/permalink.php?story_fbid=pfbid0Ficticio', null],
  ['https://www.facebook.com/story.php?id=456', null],
  ['https://www.facebook.com/watch/', null],
  ['https://www.facebook.com/watch/?v=<script>', null],
  ['https://www.facebook.com/photo.php', null],
  ['https://www.facebook.com/l.php?u=https%3A%2F%2Fmalo.example%2F', null],
  ['https://www.facebook.com/l.php', null],
  ['https://www.facebook.com/profile.php?id=100000000000001', null],
  ['https://www.facebook.com/taller.ficticio', null],
  ['https://www.facebook.com/taller.ficticio/', null],
  ['https://www.facebook.com/taller.ficticio/photos/123', null],
  ['https://www.facebook.com/sharer/sharer.php?u=https://malo.example', null],
  ['https://www.facebook.com/sharer.php?u=https://malo.example', null],
  ['https://www.facebook.com/dialog/feed?link=https://malo.example', null],
  ['https://www.facebook.com/plugins/post.php?href=x', null],
  ['https://www.facebook.com/share/x/Ficticio1/', null],
  ['https://www.facebook.com/l.php/posts/1', null],
  ['https://www.facebook.com/', null],
  ['https://web.facebook.com/taller.ficticio/posts/1', null],
  ['https://usuario@www.facebook.com/taller.ficticio/posts/1', null],
  ['http://www.facebook.com/taller.ficticio/posts/1', null],
  // Otros.
  ['javascript:alert(1)', null],
  ['https://otro.example/p/Ficticio1/', null],
  [' https://www.instagram.com/p/Ficticio1/', null],
  ['https://www.instagram.com/p/Ficticio1/\n', null],
  ['', null],
].map(([input, expected]) => [input, expected?.startsWith('FB/') ? `https://www.facebook.com${expected.slice(2)}` : expected] as [string, string | null]);

describe('enlaces de «Agregar de redes» (m8 de #565)', () => {
  const enlaceSeguro = landing();

  it.each(CASES)('%s', (input, expected) => {
    expect(normalizeSocialUrl117(input)).toBe(expected);
    expect(enlaceSeguro(input) ?? null).toBe(expected);
  });

  it('solo la forma canónica es válida para guardar, y normalizar dos veces no cambia nada', () => {
    for (const [input, expected] of CASES) {
      expect(isSocialUrl117(input), input).toBe(expected !== null && expected === input);
      if (expected === null) continue;
      expect(normalizeSocialUrl117(expected)).toBe(expected);
      expect(enlaceSeguro(expected)).toBe(expected);
      expect(isSocialUrl117(expected)).toBe(true);
    }
    for (const value of [undefined, null, 42, {}, `https://www.instagram.com/p/Ficticio1/?x=${'a'.repeat(450)}`]) {
      expect(normalizeSocialUrl117(value)).toBeNull();
      expect(enlaceSeguro(value)).toBeUndefined();
    }
    // El taller en línea guarda enlaces de hasta 450 (#690): la landing acepta los mismos y los deja en su forma canónica.
    const largo = `https://www.instagram.com/p/Ficticio1/?x=${'a'.repeat(300)}`;
    expect(normalizeSocialUrl117(largo)).toBeNull();
    expect(enlaceSeguro(largo)).toBe('https://www.instagram.com/p/Ficticio1/');
  });

  it('una entrada de redes con un enlace sin normalizar o de otra ruta no se guarda', () => {
    const red = (url: string) => JSON.stringify([{ id: 'r1', kind: 'red', title: 'Red ficticia', date: '2026-12-17', url, visible: true }]);
    expect(checkPagePosts117(red('https://www.instagram.com/p/Ficticio1/'))).toBeNull();
    expect(checkPagePosts117(red('https://www.facebook.com/permalink.php?story_fbid=pfbid0Ficticio&id=100000000000001'))).toBeNull();
    expect(checkPagePosts117(red('https://www.instagram.com/p/Ficticio1/?igsh=x'))).toBe('enlace');
    expect(checkPagePosts117(red('https://www.instagram.com/taller_ficticio/'))).toBe('enlace');
    expect(checkPagePosts117(red('https://www.facebook.com/profile.php?id=100000000000001'))).toBe('enlace');
    expect(checkPagePosts117(red('https://www.facebook.com/l.php?u=https%3A%2F%2Fmalo.example'))).toBe('enlace');
  });
});
