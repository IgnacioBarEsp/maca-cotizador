// «Fechas especiales» dibujada (P-29 ronda 2): con el general apagado no queda nada que parezca activo; encendido, cada fecha
// dice su día, apagada o no, y la lista plegada muestra las próximas que avisan. Datos ficticios.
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
    Notice: block, scalableSize: (size: number) => size, ChevronRow: ({ label }: { label: string }) => createElement('a', null, label),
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

const more = [
  ...dates,
  { id: 'c', name: 'Fecha tres ficticia', month: 12, day: 27, off: true },
  { id: 'd', name: 'Fecha cuatro ficticia', month: 12, day: 28 },
  { id: 'e', name: 'Fecha cinco ficticia', month: 12, day: 29 },
  { id: 'f', name: 'Fecha seis ficticia', month: 12, day: 30 },
];

describe('Fechas especiales dibujadas (P-29 ronda 2)', () => {
  it('una fecha apagada dice su día igual que una encendida', () => {
    const markup = render({ enabled: true, dates });
    expect(markup).toContain('aria-label="Fecha uno ficticia, 25 de diciembre"');
    expect(markup).toContain('aria-label="Fecha dos ficticia, 26 de diciembre"');
    expect(markup).toContain('26 de diciembre</div>');
    expect(markup).toContain('aria-label="Avisar de Fecha dos ficticia, 26 de diciembre"');
  });

  it('con el general apagado se ocultan las fechas y «Agregar fecha»', () => {
    const markup = render({ enabled: false, dates });
    expect(markup).toContain('aria-label="Fechas especiales"');
    expect(markup).not.toContain('Fecha uno ficticia');
    expect(markup).not.toContain('Agregar fecha');
    expect(markup).not.toContain('Ver tus');
  });

  it('plegada muestra las tres próximas que avisan y «Ver tus N fechas»', () => {
    const markup = render({ enabled: true, dates: more });
    for (const name of ['uno', 'cuatro', 'cinco']) expect(markup).toContain(`aria-label="Fecha ${name} ficticia, `);
    for (const name of ['dos', 'tres', 'seis']) expect(markup).not.toContain(`aria-label="Fecha ${name} ficticia, `);
    expect(markup).toContain('Ver tus 6 fechas');
  });
});
