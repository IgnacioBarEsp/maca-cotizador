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

  it('P-53: en Día meta sobre tonal no llega (4.44:1), por eso el apagado usa #525C66 (5.34:1)', () => {
    expect(contrast('#5E6873', '#EAE3D6')).toBeLessThan(4.5);
    expect(contrast(palettes.dia.offLabel, palettes.dia.tonal)).toBeCloseTo(5.34, 1);
    expect(contrast(palettes.dia.figure, palettes.dia.bg)).toBeCloseTo(13.6, 0);
  });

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
  it('P-53 (F2): la sans es Libre Franklin 400, 500 y 600; el 700 no se carga', () => {
    const fonts = Object.values(typeScale()).map((style) => ('fontFamily' in style ? style.fontFamily : null)).filter(Boolean);
    for (const font of fonts) expect(font).toMatch(/^(LibreCaslonText_400Regular|LibreFranklin_(400Regular|500Medium|600SemiBold))$/);
  });
  it('P-53 (B3): la etiqueta del botón lleno va en serif 17/22; la acción de texto en sans 500 de 16; el estado en 600 de 13', () => {
    const t = typeScale();
    expect(t.button).toMatchObject({ fontFamily: 'LibreCaslonText_400Regular', fontSize: 17, lineHeight: 22 });
    expect(t.action).toMatchObject({ fontFamily: 'LibreFranklin_500Medium', fontSize: 16 });
    expect(t.state).toMatchObject({ fontFamily: 'LibreFranklin_600SemiBold', fontSize: 13 });
  });
  it('P-53 (ronda 9): las cifras tabulares solo van en la serif', () => {
    for (const [name, style] of Object.entries(typeScale())) {
      if ('fontVariant' in style && 'fontFamily' in style) expect(style.fontFamily, name).toBe('LibreCaslonText_400Regular');
    }
  });
  it('la serif va en 400, la que Fable eligió (Libre Caslon Text no tiene 600)', () => {
    const t = typeScale();
    for (const style of [t.hero, t.screenTitle, t.cardTitle, t.footerFigure, t.sheetTitle]) expect(style.fontFamily).toBe('LibreCaslonText_400Regular');
  });
});

describe('medidas', () => {
  it('todo control mide 48 o más; campo y botón 52', () => {
    expect(heights.touch).toBe(48);
    expect(Math.min(heights.field, heights.button, heights.row, heights.fab)).toBeGreaterThanOrEqual(48);
    expect(heights.listBottom).toBe(88);
  });
  it('radios de P-53 (hoja 24, tarjeta 16, control 4) y espacios de la sección 5', () => {
    expect(radii).toMatchObject({ control: 4, field: 4, button: 4, card: 16, sheet: 24, pill: 9999 });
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
