// m8 de #565: una sola regla para los enlaces de «Agregar de redes». La app y el servidor usan normalizeSocialUrl117 e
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
  // Instagram: solo instagram.com/<usuario>; query y hash se quitan al normalizar.
  ['https://www.instagram.com/taller_ficticio/', 'https://www.instagram.com/taller_ficticio/'],
  ['https://www.instagram.com/taller.ficticio', 'https://www.instagram.com/taller.ficticio/'],
  ['https://instagram.com/Taller_Ficticio', 'https://www.instagram.com/taller_ficticio/'],
  ['https://www.instagram.com/taller_ficticio/?igsh=Q29kaWdvRmljdGljaW8=', 'https://www.instagram.com/taller_ficticio/'],
  ['https://www.instagram.com/taller_ficticio#fotos', 'https://www.instagram.com/taller_ficticio/'],
  ['https://www.instagram.com/p/Ficticio1/', null],
  ['https://www.instagram.com/reel/Ficticio2/', null],
  ['https://www.instagram.com/stories/taller_ficticio/', null],
  ['https://www.instagram.com/taller_ficticio/tagged/', null],
  ['https://www.instagram.com/explore', null],
  ['https://www.instagram.com/accounts/login/', null],
  ['https://www.instagram.com/', null],
  ['https://www.instagram.com/.taller', null],
  ['https://www.instagram.com/taller.', null],
  ['https://www.instagram.com/una-cuenta-con-guion', null],
  ['https://www.instagram.com/' + 'a'.repeat(31), null],
  ['http://www.instagram.com/taller_ficticio/', null],
  ['https://www.instagram.com.malo.example/taller_ficticio/', null],
  ['https://usuario:clave@www.instagram.com/taller_ficticio/', null],
  ['https://www.instagram.com:8443/taller_ficticio/', null],
  // Facebook: solo facebook.com/<usuario> o facebook.com/profile.php?id=<número>.
  ['https://www.facebook.com/taller.ficticio', 'https://www.facebook.com/taller.ficticio'],
  ['https://facebook.com/TallerFicticio/', 'https://www.facebook.com/TallerFicticio'],
  ['https://www.facebook.com/taller.ficticio?mibextid=Ficticio#arriba', 'https://www.facebook.com/taller.ficticio'],
  ['https://www.facebook.com/profile.php?id=100000000000001', 'https://www.facebook.com/profile.php?id=100000000000001'],
  ['https://www.facebook.com/profile.php?id=100000000000001&mibextid=Ficticio#x', 'https://www.facebook.com/profile.php?id=100000000000001'],
  ['https://www.facebook.com/profile.php?id=abc', null],
  ['https://www.facebook.com/profile.php', null],
  ['https://www.facebook.com/profile.php/?id=1', null],
  ['https://www.facebook.com/l.php?u=https%3A%2F%2Fmalo.example%2F', null],
  ['https://www.facebook.com/l.php', null],
  ['https://www.facebook.com/home.php', null],
  ['https://www.facebook.com/permalink.php?story_fbid=1&id=1', null],
  ['https://www.facebook.com/sharer/sharer.php?u=https://malo.example', null],
  ['https://www.facebook.com/sharer', null],
  ['https://www.facebook.com/dialog', null],
  ['https://www.facebook.com/groups', null],
  ['https://www.facebook.com/taller.ficticio/posts/1', null],
  ['https://www.facebook.com/plugins/post.php?href=x', null],
  ['https://www.facebook.com/abc', null],
  ['https://www.facebook.com/', null],
  ['https://m.facebook.com/taller.ficticio', null],
  ['https://usuario@www.facebook.com/taller.ficticio', null],
  ['http://www.facebook.com/taller.ficticio', null],
  // Otros.
  ['javascript:alert(1)', null],
  ['https://otro.example/taller', null],
  [' https://www.instagram.com/taller_ficticio/', null],
  ['https://www.instagram.com/taller_ficticio/\n', null],
  ['', null],
];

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
    for (const value of [undefined, null, 42, {}, `https://www.instagram.com/${'a'.repeat(300)}`]) {
      expect(normalizeSocialUrl117(value)).toBeNull();
      expect(enlaceSeguro(value)).toBeUndefined();
    }
  });

  it('una entrada de redes con un enlace sin normalizar o de otra ruta no se guarda', () => {
    const red = (url: string) => JSON.stringify([{ id: 'r1', kind: 'red', title: 'Red ficticia', date: '2026-12-17', url, visible: true }]);
    expect(checkPagePosts117(red('https://www.instagram.com/taller_ficticio/'))).toBeNull();
    expect(checkPagePosts117(red('https://www.facebook.com/profile.php?id=100000000000001'))).toBeNull();
    expect(checkPagePosts117(red('https://www.instagram.com/taller_ficticio/?igsh=x'))).toBe('enlace');
    expect(checkPagePosts117(red('https://www.facebook.com/l.php?u=https%3A%2F%2Fmalo.example'))).toBe('enlace');
  });
});
