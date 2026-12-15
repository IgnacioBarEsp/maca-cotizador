// Hoja inferior del sistema base (lote 2, E7): asa, título, ×, velo único, pie fijo y ventana solo por sheet.tsx.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 24, left: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../sheet', () => ({
  Modal: ({ visible, children }: { visible: boolean; children: ReactNode }) => visible ? createElement('section', { role: 'dialog' }, children) : null,
  KeyboardRoom: ({ children }: { children: ReactNode }) => children,
}));

import { footerDecisionHeight, footerScrolls, keepTabInside, nextFooterInside, OURS, SheetPanel, SystemSheet } from './BottomSheet';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';

function draw(node: ReturnType<typeof createElement>, scheme: 'dia' | 'noche' = 'dia', reducedMotion = false) {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion, children: node })));
}

const sheet = (open: boolean) => createElement(SystemSheet, {
  open, title: 'Anotar pago', onClose: () => undefined, footer: createElement('span', null, 'Registrar $480.00 en efectivo'),
}, createElement('span', null, 'Falta $480.00'));

describe('SystemSheet', () => {
  it('abierta: ventana de sheet.tsx con velo, asa, título, × y pie', () => {
    const markup = draw(sheet(true));
    expect(markup).toContain('<section role="dialog">');
    expect(markup).toContain('data-testid="velo"');
    expect(markup).toContain('"backgroundColor":"rgba(46, 74, 99, 0.45)"');
    expect(markup).toContain('data-testid="asa"');
    expect(markup).toContain('role="header"');
    expect(markup).toContain('>Anotar pago</span>');
    expect(markup).toContain('data-icon="X"');
    expect(markup.match(/aria-label="Cerrar"/g)?.length).toBe(2);
    expect(markup).toContain('data-testid="pie-de-hoja"');
    expect(markup).toContain('Falta $480.00');
  });

  it('cerrada desde el principio no dibuja nada', () => {
    expect(draw(sheet(false))).toBe('');
  });

  it('el velo queda fuera del teclado y del lector: Tab no sale a un botón invisible (Fable lote 7 R2)', () => {
    const markup = draw(sheet(true));
    const veil = markup.slice(markup.lastIndexOf('<', markup.indexOf('data-testid="velo"')), markup.indexOf('>', markup.indexOf('data-testid="velo"')));
    expect(veil).toMatch(/aria-hidden="true"/);
    // El doble de Pressable no dibuja `focusable`; que Tab no lo alcance lo mide Edge en `capturar-vitrina.mjs`.
  });

  it('en Noche (P-53, 5B): velo negro al 60 %, la superficie (no sube de tono) con filete arriba y sin sombra', () => {
    const markup = draw(sheet(true), 'noche');
    expect(markup).toContain('"backgroundColor":"rgba(0, 0, 0, 0.6)"');
    expect(markup).toContain('"backgroundColor":"#1D2630","borderTopWidth":1,"borderColor":"#33404D"');
    // Caso negativo: `surfaceRaised` (#27323E) igualaba al relleno tonal.
    expect(markup).not.toContain('"backgroundColor":"#27323E"');
    expect(markup).not.toContain('boxShadow');
  });

  it('en Día (P-53, 5B): la hoja lleva la sombra alta de dos capas teñida de tinta, nunca la negra de antes', () => {
    const markup = draw(sheet(true), 'dia');
    expect(markup).toContain('"boxShadow":"0 -2px 6px rgba(46, 74, 99, 0.08), 0 -12px 32px rgba(46, 74, 99, 0.12)"');
    expect(markup).not.toContain('shadowColor');
  });

  it('con «Reducir movimiento» no se desplaza: solo funde', () => {
    const markup = draw(sheet(true), 'dia', true);
    expect(markup).not.toMatch(/"translateY":[1-9]/);
  });
});

describe('SheetPanel', () => {
  it('radio 24 arriba, asa de 36 × 4 en una zona de 48 y × de 48', () => {
    const markup = draw(createElement(SheetPanel, { title: 'Acciones', onClose: () => undefined }));
    expect(markup).toContain('"borderTopLeftRadius":24,"borderTopRightRadius":24');
    expect(markup).toContain('"width":36,"height":4');
    expect(markup).toContain('"minHeight":48');
    expect(markup).toContain('"width":48,"height":48');
    expect(markup).toContain('aria-modal="true"');
    expect(markup).toContain('aria-label="Acciones"');
  });

  it('el pie suma el área segura a su relleno inferior', () => {
    const markup = draw(createElement(SheetPanel, { title: 'Anotar pago', onClose: () => undefined, footer: 'Registrar' }));
    expect(markup).toContain('"paddingBottom":36');
    expect(markup).toContain('"borderTopWidth":1');
  });

  it('sin pie no deja franja vacía', () => {
    const markup = draw(createElement(SheetPanel, { title: 'Acciones', onClose: () => undefined }));
    expect(markup).not.toContain('pie-de-hoja');
  });
});

describe('poco alto: teclado abierto y texto al 200 % (Astra R2, G y Minor 10)', () => {
  it('el pie se queda fijo mientras deja lugar; si pasa del 45 % del espacio, se desplaza con el contenido', () => {
    expect(footerScrolls(96, 800)).toBe(false);
    // Lo que midió Astra: 360 × 400 y un primario de 136 de alto más su margen.
    expect(footerScrolls(190, 400)).toBe(true);
    expect(footerScrolls(180, 400)).toBe(false);
    // Sin medir todavía, no mueve nada.
    expect(footerScrolls(190, undefined)).toBe(false);
  });

  it('el contenido se encoge y se desplaza dentro de la hoja; la hoja no pasa de su espacio', () => {
    const markup = draw(createElement(SheetPanel, { title: 'Anotar pago', onClose: () => undefined, footer: createElement('b', null, 'pie') }));
    expect(markup).toMatch(/"maxHeight":"100%","flexShrink":1/);
    expect(markup).toMatch(/"flexGrow":0,"flexShrink":1/);
  });

  it('con el margen inferior de un iPhone (34) el pie no alterna: decide con el alto sin margen (Reemplazo Astra R3, G)', () => {
    // El caso de la sonda: dentro mide 161; fuera, 161 + 34 = 195; espacio de 400 (el límite es 180).
    const inset = 34;
    const measure = (inside: boolean) => (inside ? 161 : 161 + inset);
    let inside = false;
    const seen: boolean[] = [];
    for (let pass = 0; pass < 6; pass += 1) {
      inside = nextFooterInside(inside, footerDecisionHeight(measure(inside), !inside, inset), 400);
      seen.push(inside);
    }
    expect(seen).toEqual([false, false, false, false, false, false]);
    // Lo mismo si empieza dentro: se queda donde está, sin ir y venir.
    inside = true;
    const fromInside: boolean[] = [];
    for (let pass = 0; pass < 6; pass += 1) {
      inside = nextFooterInside(inside, footerDecisionHeight(measure(inside), !inside, inset), 400);
      fromInside.push(inside);
    }
    expect(new Set(fromInside).size).toBe(1);
    // El caso negativo, la medida de antes con el margen dentro de la decisión, sí alternaba.
    let old = false;
    const before: boolean[] = [];
    for (let pass = 0; pass < 4; pass += 1) { old = footerScrolls(measure(old), 400); before.push(old); }
    expect(before).toEqual([true, false, true, false]);
  });

  it('histéresis: dentro, solo vuelve a fijarse bajo el 40 %; un pie que de verdad no cabe va dentro (G1)', () => {
    expect(nextFooterInside(false, 190, 400)).toBe(true);
    expect(nextFooterInside(true, 170, 400)).toBe(true);
    expect(nextFooterInside(true, 150, 400)).toBe(false);
    expect(nextFooterInside(false, 170, 400)).toBe(false);
    expect(footerDecisionHeight(195, true, 34)).toBe(161);
    expect(footerDecisionHeight(161, false, 34)).toBe(161);
  });

  it('un pie medido de 190 en 400 se dibuja dentro del contenido desplazable; uno de 96, fijo debajo (G1)', () => {
    const panel = (initialFooterHeight: number) => draw(createElement(SheetPanel, { title: 'Anotar pago', onClose: () => undefined, roomHeight: 400, initialFooterHeight, footer: createElement('b', null, 'pie') }));
    const inside = panel(190);
    const scroll = inside.indexOf('data-testid="contenido-de-hoja"');
    expect(scroll).toBeGreaterThan(-1);
    expect(inside.indexOf('data-testid="pie-de-hoja"')).toBeGreaterThan(scroll);
    expect(inside).toMatch(/data-testid="pie-de-hoja"[^>]*"marginHorizontal":-/);
    expect(panel(96)).not.toMatch(/data-testid="pie-de-hoja"[^>]*"marginHorizontal":-/);
  });

  it('la ventana de la hoja tampoco pasa de su espacio: hueco al 92 % que se encoge (G2)', () => {
    const markup = draw(createElement(SystemSheet, { open: true, title: 'Anotar pago', onClose: () => undefined, footer: createElement('b', null, 'pie') }));
    expect(markup).toMatch(/"maxHeight":"92%","flexShrink":1/);
    expect(markup).toMatch(/"maxHeight":"100%","flexShrink":1/);
    expect(markup).toMatch(/"flexGrow":0,"flexShrink":1/);
  });

  it('«Reducir movimiento» lo aplica el sistema base, no Reanimated: sus animaciones nunca saltan a 0 ms', () => {
    expect(OURS).toBe('never');
  });
});

describe('Tab no sale de la hoja (Fable lote 7 R2)', () => {
  function fakePanel() {
    const focused: string[] = [];
    const item = (name: string) => ({ name, getClientRects: () => [1], closest: () => null, focus: () => { focused.push(name); (globalThis as { document?: { activeElement: unknown } }).document!.activeElement = item; } });
    const items = [item('Cerrar'), item('Importe'), item('Registrar')];
    const panel = { querySelectorAll: () => items, contains: (el: unknown) => items.includes(el as never) };
    return { panel, items, focused };
  }

  it('Tab en el último vuelve al primero y Shift+Tab en el primero va al último; en medio no se mete', () => {
    const { panel, items, focused } = fakePanel();
    const doc = { activeElement: items[2] as unknown };
    (globalThis as { document?: unknown }).document = doc;
    try {
      let prevented = 0;
      keepTabInside({ key: 'Tab', currentTarget: panel, preventDefault: () => { prevented += 1; } });
      expect(focused).toEqual(['Cerrar']);
      doc.activeElement = items[0];
      keepTabInside({ key: 'Tab', shiftKey: true, currentTarget: panel, preventDefault: () => { prevented += 1; } });
      expect(focused).toEqual(['Cerrar', 'Registrar']);
      doc.activeElement = items[1];
      keepTabInside({ key: 'Tab', currentTarget: panel, preventDefault: () => { prevented += 1; } });
      keepTabInside({ key: 'Enter', currentTarget: panel });
      expect(focused).toEqual(['Cerrar', 'Registrar']);
      expect(prevented).toBe(2);
    } finally {
      delete (globalThis as { document?: unknown }).document;
    }
  });
});
