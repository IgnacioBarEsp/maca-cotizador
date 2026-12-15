import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('./textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value }));
import type { SessionApi } from '../shell/useSession';
import { AjustesScreen } from './AjustesScreen';

vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: object) => styles, hairlineWidth: 1 },
  Platform: { OS: 'web' },
  Image: ({ style }: { style?: { width?: number; height?: number } }) =>
    createElement('img', { 'data-width': style?.width, 'data-height': style?.height }),
  Text: ({ children }: { children?: ReactNode }) => createElement('span', null, children),
  View: ({ children, style }: { children?: ReactNode; style?: unknown }) => createElement('div', { 'data-style': JSON.stringify(style ?? null) }, children),
}));
vi.mock('./art', () => ({ Icon: ({ name }: { name: string }) => createElement('i', { 'data-icon': name }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'fecha' }));
vi.mock('./SpecialDateSheet', () => ({ SpecialDateSheet: () => null }));
vi.mock('./UndoLine', () => ({ UndoLine: () => null, useControlFocus: () => ({ control: () => undefined, focus: () => {} }) }));
vi.mock('./OrderKit', () => ({ BowRule: () => createElement('hr') }));
vi.mock('./DeviceScreen', () => ({ DeviceScreen: () => null }));
vi.mock('./HelpScreen', () => ({ HelpScreen: () => null }));
vi.mock('./PreferencesScreen', () => ({ PreferencesScreen: () => null }));
vi.mock('./QuoteRulesScreen', () => ({ QuoteRulesScreen: () => null }));
vi.mock('./SettingsScreen', () => ({ SettingsScreen: () => null }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    Button: ({ label }: { label: string }) => createElement('button', { 'aria-label': label }, label),
    BackBar: ({ label }: { label: string }) => createElement('button', { 'aria-label': `Regresar a ${label}` }, label),
    Heading: block,
    ActionRows: block,
    ActionRow: ({ label, tone, disabled }: { label: string; tone?: string; disabled?: boolean }) =>
      createElement('button', { disabled, 'data-row': tone ?? 'ink' }, label),
    Notice: ({ tone, children }: { tone?: string; children?: ReactNode }) => createElement('aside', { 'data-tone': tone }, children),
    Row: block,
    ChevronRow: ({ label }: { label: string }) => createElement('button', null, label),
    Field: ({ label }: { label: string }) => createElement('input', { 'aria-label': label }),
    Toggle: ({ label }: { label: string }) => createElement('button', { role: 'switch', 'aria-label': label }, label),
    Screen: block,
    scalableSize: (size: number) => size,
    Title: ({ children }: { children?: ReactNode }) => createElement('h1', null, children),
    Tap: ({ accessibilityLabel, children }: { accessibilityLabel?: string; children?: ReactNode }) =>
      createElement('button', { 'aria-label': accessibilityLabel }, children),
  };
});

const baseApi = {
  specialDates: { enabled: false, dates: [] },
  specialDateReminderStatus: 'off',
  phase: 'lista',
  lockNote: '',
  failed: [],
  conflicts: [], recovered: [],
  remindersAvailable: false,
  reminderStatus: 'ready',
  preferences: { vibration: true, reminders: true, motion: 'sistema' },
  catalog: {
    models: [{ id: 'm1', name: 'Ramo de prueba', active: true, variants: [], recipe: [] }],
    materials: [],
    factors: [],
    pricing: { mode: 'independent' },
  },
  quoteData: {
    clients: [{ id: 'c1', name: 'Sofía Mendoza' }],
    quotes: [],
  },
  setMessage: () => {},
} as unknown as SessionApi;

describe('Ajustes', () => {
  it('conserva las alertas accionables de cuenta en Ajustes al retirar BrandBar, ahora en la fila «Guardado y avisos» (#174)', () => {
    const needsPassword = renderToStaticMarkup(createElement(AjustesScreen, {
      api: {
        ...baseApi, session: { linkedCode: 'ficticio' }, report: { state: 'needs_password' }, pending: 0, failed: [], conflicts: [], recovered: [],
        lastPull: { get: () => null, subscribe: () => () => undefined },
      } as unknown as SessionApi,
      onOpenQuote() {},
    }));
    expect(needsPassword).toContain('Guardado y avisos');
    expect(needsPassword).toContain('Guardado y avisos. 1 por resolver');
    expect(needsPassword).not.toContain('Hay un aviso en «Cuenta».');
  });
});
