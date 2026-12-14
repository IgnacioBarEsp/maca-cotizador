// «Fechas especiales» dibujada (P-29, #334): una fecha apagada solo dice su nombre, también en voz alta. Datos ficticios.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { SessionApi } from '../shell/useSession';
import type { SpecialDatesState } from '../specialDates/dates';
import { SpecialDates } from './SpecialDates';

vi.mock('react-native', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return { Platform: { OS: 'web' }, StyleSheet: { create: (styles: object) => styles, hairlineWidth: 1 }, Text: block, View: block };
});
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
vi.mock('./textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => 1 }));
vi.mock('./art', () => ({ Icon: ({ name }: { name: string }) => createElement('i', { 'data-icon': name }) }));
vi.mock('./SpecialDateSheet', () => ({ SpecialDateSheet: () => null }));
vi.mock('./UndoLine', () => ({ UndoLine: () => null, useControlFocus: () => ({ control: () => null, focus() {} }) }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    Notice: block, scalableSize: (size: number) => size, ChevronRow: () => null,
    Tap: ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) => createElement('button', { 'aria-label': accessibilityLabel }, children),
    Toggle: ({ label }: { label: string }) => createElement('input', { role: 'switch', 'aria-label': label }),
  };
});

const dates = [
  { id: 'a', name: 'Fecha uno ficticia', month: 12, day: 25 },
  { id: 'b', name: 'Fecha dos ficticia', month: 12, day: 26, off: true },
];

function render(state: SpecialDatesState) {
  const api = { specialDates: state, specialDatesSupported: true, specialDateReminderStatus: 'granted' } as unknown as SessionApi;
  return renderToStaticMarkup(createElement(SpecialDates, { api, active: true }));
}

describe('Fechas especiales dibujadas (P-29)', () => {
  it('una fecha apagada lee solo su nombre y una encendida, nombre y día', () => {
    const markup = render({ enabled: true, dates });
    expect(markup).toContain('aria-label="Fecha uno ficticia, 25 de diciembre"');
    expect(markup).toContain('aria-label="Fecha dos ficticia"');
    expect(markup).not.toContain('aria-label="Fecha dos ficticia, ');
    expect(markup).not.toContain('26 de diciembre</div>');
  });

  it('con el general apagado todas leen solo su nombre y llevan el chevron de fila tocable', () => {
    const markup = render({ enabled: false, dates });
    expect(markup).toContain('aria-label="Fecha uno ficticia"');
    expect(markup).not.toContain('25 de diciembre');
    expect(markup.match(/data-icon="chevron"/g)).toHaveLength(2);
    expect(render({ enabled: true, dates })).not.toContain('data-icon="chevron"');
  });
});
