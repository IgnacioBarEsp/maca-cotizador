// Pantalla de fotos de referencia (#92, P-26 A2) dibujada con datos ficticios.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createReferencePhoto } from '../../../shared/src/domain/reference-photos';
import { photosView } from '../quote/referencePhotos';
import { ReferencePhotos, ReferencePhotoViewer } from './ReferencePhotos';

vi.mock('react-native', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles, absoluteFill: {} }, Text: block, View: block,
    Image: ({ accessibilityIgnoresInvertColors: _ignored }: { accessibilityIgnoresInvertColors?: boolean }) => createElement('img'),
    TextInput: ({ accessibilityLabel, value }: { accessibilityLabel: string; value: string }) => createElement('input', { 'aria-label': accessibilityLabel, value, readOnly: true }),
  };
});
vi.mock('./sheet', () => ({ Modal: ({ children }: { children: ReactNode }) => createElement('dialog', null, children) }));
vi.mock('./UndoLine', () => ({ UndoLine: ({ text, spoken }: { text: string; spoken: string }) => createElement('p', null, text, createElement('button', { 'aria-label': `Deshacer: ${spoken}` }, 'Deshacer')) }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    Heading: ({ children }: { children: ReactNode }) => createElement('h2', null, children),
    Title: ({ children }: { children: ReactNode }) => createElement('h1', null, children),
    BackBar: ({ label }: { label: string }) => createElement('button', null, `‹ ${label}`),
    scalableSize: (size: number) => size,
    Tap: ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) => createElement('button', { 'aria-label': accessibilityLabel }, children),
    TextAction: ({ label, accessibilityLabel, disabled }: { label: string; accessibilityLabel?: string; disabled?: boolean }) =>
      createElement('button', { 'aria-label': accessibilityLabel ?? label, disabled }, label),
    block,
  };
});

const k = (digit: string) => digit.repeat(32);
const photos = [createReferencePhoto(k('a'), 'así, pero en rojo'), createReferencePhoto(k('b')), createReferencePhoto(k('c'))];
const uriOf = (key: string) => `/ficticia-${key.slice(0, 1)}.png`;

describe('ReferencePhotos', () => {
  it('cotización vacía: el título, «0 de 3», la privacidad y «+ Agregar foto»', () => {
    const html = renderToStaticMarkup(createElement(ReferencePhotos, { photos: [], mode: 'cotizacion', uriOf, onChange() {}, async onPick() { return { cancelled: true } as const; } }));
    expect(html).toContain('<h2>Fotos de referencia</h2>');
    expect(html).toContain('0 de 3');
    expect(html).toContain('Pasan al pedido · No salen en lo que compartes');
    expect(html).toContain('+ Agregar foto');
  });

  it('llena: cada foto con su nombre, nota con contador y «Quitar foto N»; en lugar de agregar, qué hacer', () => {
    const html = renderToStaticMarkup(createElement(ReferencePhotos, { photos, mode: 'cotizacion', uriOf, onChange() {} }));
    expect(html).toContain('aria-label="Foto 1 de 3. así, pero en rojo"');
    expect(html).toContain('aria-label="Nota (opcional) de la foto 2"');
    expect(html).toContain('17 de 80');
    expect(html).toContain('aria-label="Quitar foto 3"');
    expect(html).toContain('3 de 3 · Quita una para agregar');
    expect(html).not.toContain('+ Agregar foto');
  });

  it('pedido: solo lectura, de qué cotización vienen, sin notas editables ni «Quitar»', () => {
    const html = renderToStaticMarkup(createElement(ReferencePhotos, { photos, mode: 'pedido', uriOf, quoteLabel: 'C-0012' }));
    expect(html).toContain('Vienen de la cotización C\u2060-\u20600012 · No salen en lo que compartes');
    expect(html).toContain('así, pero en rojo');
    expect(html).not.toContain('Quitar');
    expect(html).not.toContain('<input');
  });

  it('pedido sin fotos: no ocupa lugar', () => {
    expect(renderToStaticMarkup(createElement(ReferencePhotos, { photos: [], mode: 'pedido', uriOf }))).toBe('');
  });

  it('visor: título con la posición, «‹ Anterior» apagado en la primera, «Acercar» y «Siguiente ›»', () => {
    const cells = photosView(photos, 'cotizacion').cells;
    const html = renderToStaticMarkup(createElement(ReferencePhotoViewer, { cells, index: 0, uriOf, onMove() {}, onClose() {} }));
    expect(html).toContain('<h1>Foto 1 de 3</h1>');
    expect(html).toContain('‹ Fotos de referencia');
    expect(html).toMatch(/<button aria-label="‹ Anterior" disabled="">/);
    expect(html).toContain('Acercar');
    expect(html).toContain('Siguiente ›');
  });
});
