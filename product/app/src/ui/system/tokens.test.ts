// Tokens finales de Fable (VEREDICTO-PROTOTIPOS, sección 5): contraste medido en Día y en Noche, mínimos de tacto y
// lectura (E12) y movimiento con «Reducir movimiento» (E14).
import { describe, expect, it } from 'vitest';
import { dragCloses, pressScale, sheetEnter, sheetExit, toastEnter, veilDuration } from './motion';
import { contrast, heights, MIN_TEXT, motionTokens, palettes, radii, spacing, typeScale } from './tokens';

describe('color', () => {
  for (const scheme of ['dia', 'noche'] as const) {
    const c = palettes[scheme];
    it(`${scheme}: tinta, meta y enlace leen a 4.5:1 sobre fondo y superficie`, () => {
      for (const text of [c.ink, c.meta, c.link]) {
        for (const back of [c.bg, c.surface, c.surfaceRaised]) expect(contrast(text, back), `${text} sobre ${back}`).toBeGreaterThanOrEqual(4.5);
      }
    });
    it(`${scheme}: cada semántico lee a 4.5:1 sobre su fondo tenue`, () => {
      for (const [text, back] of [[c.ocre, c.ocreSoft], [c.salvia, c.salviaSoft], [c.terracota, c.terracotaSoft], [c.pizarra, c.pizarraSoft]] as const) {
        expect(contrast(text, back), `${text} sobre ${back}`).toBeGreaterThanOrEqual(4.5);
      }
    });
    it(`${scheme}: el borde de campo es un gráfico de 3:1 sobre la superficie`, () => {
      expect(contrast(c.fieldBorder, c.surface)).toBeGreaterThanOrEqual(3);
    });
  }

  it('el borde de campo corregido mide 3.6:1 en Día; el anterior #CFC6B8 no llegaba', () => {
    expect(contrast('#8E8474', '#FFFDF9')).toBeCloseTo(3.6, 1);
    expect(contrast('#CFC6B8', '#FFFDF9')).toBeLessThan(3);
  });

  for (const scheme of ['dia', 'noche'] as const) {
    const c = palettes[scheme];
    it(`${scheme} (P-53): la cifra de dinero, la etiqueta apagada y el filete miden lo de Fable`, () => {
      for (const back of [c.bg, c.surface]) expect(contrast(c.figure, back), `cifra sobre ${back}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.offLabel, c.tonal), 'etiqueta apagada sobre tonal').toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.onPrimary, c.primary), 'etiqueta del botón lleno').toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.onDanger, c.danger), 'etiqueta del destructivo lleno').toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.rule, c.bg), 'filete').toBeGreaterThanOrEqual(3);
    });
  }

  it('la pizarra corregida pasa de 4.6:1 a 6:1 sobre su fondo', () => {
    expect(contrast('#3B5B78', '#E6EDF3')).toBeGreaterThan(6 - 0.1);
  });
});

describe('tipografía', () => {
  it('ningún estilo mide menos de 13', () => {
    for (const [name, style] of Object.entries(typeScale())) {
      if ('fontSize' in style) expect(style.fontSize, name).toBeGreaterThanOrEqual(MIN_TEXT);
    }
  });
  it('los importes llevan cifras tabulares', () => {
    const t = typeScale();
    for (const style of [t.hero, t.footerFigure]) expect(style.fontVariant).toEqual(['tabular-nums']);
  });
  it('#416: solo cinco tamaños de letra', () => {
    const sizes = new Set(Object.values(typeScale()).flatMap((style) => ('fontSize' in style ? [style.fontSize] : [])));
    expect([...sizes].sort((a, b) => b - a)).toEqual([30, 22, 17, 15, 13]);
  });
  it('#416: la serif es solo del título grande y del nombre del ramo; lo demás, Public Sans', () => {
    const serif = Object.entries(typeScale()).filter(([, style]) => style.fontFamily === 'LibreCaslonText_400Regular').map(([name]) => name);
    expect(serif).toEqual(['screenTitle', 'cardTitle', 'bouquetName']);
    for (const [name, style] of Object.entries(typeScale())) if (!serif.includes(name)) expect(style.fontFamily, name).toMatch(/^PublicSans_(400Regular|500Medium|600SemiBold)$/);
  });
});

describe('medidas', () => {
  it('todo control mide 48 o más; campo y botón 52', () => {
    expect(heights.touch).toBe(48);
    expect(Math.min(heights.field, heights.button, heights.row, heights.fab)).toBeGreaterThanOrEqual(48);
    expect(heights.listBottom).toBe(88);
  });
  it('#416: una sola redondez, y los espacios de la sección 5', () => {
    const { pill, ...corners } = radii;
    expect(pill).toBe(9999);
    expect(new Set(Object.values(corners))).toEqual(new Set([12]));
    expect(Object.values(spacing)).toEqual([4, 8, 12, 16, 20, 24, 32]);
  });
});

describe('movimiento', () => {
  it('la hoja entra con resorte (20, 220) en el teléfono y con 260 ms en la web', () => {
    expect(sheetEnter(false, false)).toEqual({ kind: 'spring', damping: 20, stiffness: 220, slide: true });
    expect(sheetEnter(false, true)).toMatchObject({ kind: 'timing', duration: 260, curve: [0.2, 0, 0, 1], slide: true });
  });
  it('con «Reducir movimiento» todo es fundido de 120 ms sin desplazamiento', () => {
    expect(sheetEnter(true, false)).toMatchObject({ kind: 'timing', duration: 120, slide: false });
    expect(sheetExit(true)).toMatchObject({ duration: 120, slide: false });
    expect(veilDuration(true)).toBe(120);
    expect(toastEnter(true)).toEqual({ duration: 120, rise: 0 });
    expect(pressScale(true, true)).toBe(1);
  });
  it('sin reducir: salida 150, velo 200, aviso 220 y presión 0.97', () => {
    expect(sheetExit(false)).toMatchObject({ duration: 150, curve: [0.3, 0, 1, 1] });
    expect(veilDuration(false)).toBe(200);
    expect(toastEnter(false).duration).toBe(220);
    expect(pressScale(true, false)).toBe(0.97);
    expect(motionTokens.toastLife).toBe(5000);
  });
  it('arrastrar el asa cierra solo pasado el umbral', () => {
    expect(dragCloses(40, 600)).toBe(false);
    expect(dragCloses(100, 600)).toBe(true);
    expect(dragCloses(70, 180)).toBe(true);
  });
});
