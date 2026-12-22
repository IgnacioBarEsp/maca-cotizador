import { describe, expect, it } from 'vitest';
import { WORKSHOP_TABS117, dockLayout118 } from './workshopNav117';

describe('dock móvil común v1.18 al 200 % (#651)', () => {
  it('conserva los cuatro destinos y su orden, sin ocultar ninguno', () => {
    expect(WORKSHOP_TABS117.map((tab) => tab.label)).toEqual(['Cotizar', 'Agenda', 'Clientes', 'Más']);
  });

  it.each([
    [360, 1, 4],
    [320, 1, 4],
    [360, 2, 2],
    [390, 2, 2],
    [1280, 2, 4],
    [1024, 2, 4],
  ] as const)('ancho %s y zoom %s: %s columnas sin partir el rótulo', (width, scale, columns) => {
    const layout = dockLayout118(width, scale, 8, true);
    expect(layout.columns).toBe(columns);
    expect(layout.twoRows).toBe(columns === 2);
    expect(layout.iconAbove).toBe(columns === 2);
    expect(layout.labelsNowrap).toBe(true);
    expect(layout.fontSize).toBeGreaterThanOrEqual(12);
  });

  it('a 360 y 390 al 200 % pasa a 2×2 con el icono arriba para que Agenda y Clientes no se partan', () => {
    for (const width of [360, 390]) {
      const layout = dockLayout118(width, 2, 8, true);
      expect(layout.twoRows).toBe(true);
      expect(layout.columns).toBe(2);
      expect(layout.iconAbove).toBe(true);
      // Con dos filas cada pestaña tiene la mitad del ancho; el rótulo más largo cabe completo.
      const available = width / 2;
      const label = 8 * layout.fontSize * 0.52 + 4;
      expect(label).toBeLessThanOrEqual(available);
    }
  });

  it('en escritorio al 200 % mantiene los cuatro destinos y el rótulo completo', () => {
    for (const width of [1024, 1280, 1440]) {
      const layout = dockLayout118(width, 2, 8, true);
      expect(layout.labelsNowrap).toBe(true);
      expect(layout.columns).toBe(4);
      expect(layout.twoRows).toBe(false);
      expect(layout.fontSize).toBeGreaterThan(24);
      const needed = 8 * layout.fontSize * 0.52 + 25 + 6 + 14;
      expect(needed).toBeLessThanOrEqual(width / 4);
    }
  });

  it('nunca reduce a menos de cuatro destinos ni parte palabras por ancho', () => {
    for (const width of [320, 360, 390, 850, 851, 1024, 1280]) {
      for (const scale of [1, 1.4, 2]) {
        const layout = dockLayout118(width, scale, 8, true);
        expect([2, 4]).toContain(layout.columns);
        expect(layout.labelsNowrap).toBe(true);
        expect(layout.fontSize).toBeGreaterThanOrEqual(12);
      }
    }
  });
});
