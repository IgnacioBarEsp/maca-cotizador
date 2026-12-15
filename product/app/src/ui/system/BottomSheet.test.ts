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

import { SheetPanel, SystemSheet } from './BottomSheet';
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

  it('en Noche: velo negro al 60 % y superficie alta', () => {
    const markup = draw(sheet(true), 'noche');
    expect(markup).toContain('"backgroundColor":"rgba(0, 0, 0, 0.6)"');
    expect(markup).toContain('"backgroundColor":"#27323E"');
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
