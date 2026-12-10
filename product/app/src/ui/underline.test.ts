import { describe, expect, it } from 'vitest';
import { underlineLines } from './underline';

describe('subrayado nativo de lo editable (#208, M1 de la revisión)', () => {
  it('pone la línea 3 px bajo la línea base de cada renglón', () => {
    // Una línea de 29 px con letra de 18 + 5: 3 px de interlineado arriba y abajo, línea base en 3 + 18 = 21.
    expect(underlineLines([{ x: 0, y: 0, width: 120, height: 29, ascender: 18, descender: 5 }])).toEqual([{ x: 0, top: 24, width: 120 }]);
  });

  it('sigue al texto en cada renglón, con su ancho y el descendente con signo de cualquier plataforma', () => {
    expect(underlineLines([
      { x: 0, y: 0, width: 200, height: 29, ascender: 18, descender: -5 },
      { x: 0, y: 29, width: 64, height: 29, ascender: 18, descender: -5 },
    ])).toEqual([{ x: 0, top: 24, width: 200 }, { x: 0, top: 53, width: 64 }]);
  });
});
