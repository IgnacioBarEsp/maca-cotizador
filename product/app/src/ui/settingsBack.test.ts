import { isValidElement, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionApi } from '../shell/useSession';
import { AjustesScreen } from './AjustesScreen';
import { TabRootBack } from './back';
import { PreferencesScreen } from './PreferencesScreen';
import { BouquetPicker } from './QuoteLists';

const harness = vi.hoisted(() => ({
  listeners: [] as Array<() => boolean>,
  cleanups: [] as Array<() => void>,
  state: vi.fn(),
  soundsSupported: false,
  usesPassphrase: true,
}));

vi.mock('react', async (original) => ({
  ...await original<typeof import('react')>(),
  useContext: () => true,
  useEffect: (effect: () => (() => void) | undefined) => {
    const cleanup = effect();
    if (cleanup) harness.cleanups.push(cleanup);
  },
  useRef: <T,>(value: T) => ({ current: value }),
  useState: <T,>(value: T) => [value, harness.state],
}));
vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: object) => styles }, View: 'div', Text: 'span',
  BackHandler: {
    addEventListener(name: string, listener: () => boolean) {
      if (name !== 'hardwareBackPress') throw new Error(name);
      harness.listeners.push(listener);
      return { remove: () => { harness.listeners = harness.listeners.filter((entry) => entry !== listener); } };
    },
  },
}));
vi.mock('./kit', async () => ({
  useBack: (await import('./back')).useBack,
  BackBar: 'back-bar', Screen: 'main', Body: 'span', Empty: 'empty-view',
  Title: 'h1', SearchBox: 'input', Notice: 'span', Tap: 'button', Toggle: 'qa-switch', scalableSize: (size: number) => size,
}));
vi.mock('./art', () => ({ Icon: 'i' }));
vi.mock('./CatalogScreen', () => ({}));
vi.mock('./textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => 1 }));
vi.mock('./OrderKit', () => ({ BowRule: 'bow-rule' }));
vi.mock('./DeviceScreen', () => ({}));
vi.mock('./useSavingSummary', () => ({ useSavingSummary: () => ({ label: 'Todo guardado', tone: 'ok', needsAction: false }) }));
vi.mock('./HelpScreen', () => ({}));
vi.mock('./SettingsScreen', () => ({}));
vi.mock('./SpecialDates', () => ({ SpecialDates: 'special-dates' }));
vi.mock('./MaxSecuritySheet', () => ({ MaxSecuritySheet: 'max-security-sheet' }));
vi.mock('../platform/store', () => ({ get usesPassphrase() { return harness.usesPassphrase; } }));
vi.mock('./QuoteRulesScreen', () => ({}));
vi.mock('../shell/useSession', () => ({ LOCAL_AUTHOR: 'local' }));
vi.mock('./useImage', () => ({}));
vi.mock('../platform/sounds', () => ({ get soundsSupported() { return harness.soundsSupported; }, playSound: vi.fn() }));

const api = {
  phase: 'lista', remindersAvailable: false, remindersSupported: false, preferences: { vibration: false, sounds: true, reminders: true, motion: 'reducido' },
  catalog: { models: [], materials: [], factors: [] }, failed: [], conflicts: [],
  setMessage: vi.fn(),
} as unknown as SessionApi;

function androidBack() {
  return [...harness.listeners].reverse().some((listener) => listener());
}

function elements(node: unknown): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...elements(node.props.children)];
}

beforeEach(() => {
  harness.listeners = [];
  harness.cleanups = [];
  harness.state.mockReset();
  harness.soundsSupported = false;
  harness.usesPassphrase = true;
});

describe('listeners de Atrás en Android', () => {
  it('cierra Preferencias primero y después vuelve de Ajustes a Cotizar', () => {
    const onSelect = vi.fn();
    TabRootBack({ tab: 'ajustes', active: true, onSelect });
    const route = AjustesScreen({ api, status: { label: 'Guardado solo aquí', tone: 'calm', needsAction: false },
      initialOpen: 'preferencias', onOpenQuote() {} });
    expect(route.type).toBe(PreferencesScreen);
    PreferencesScreen(route.props);
    expect(androidBack()).toBe(true);
    expect(harness.state).toHaveBeenCalledWith(null);
    expect(onSelect).not.toHaveBeenCalled();
    harness.cleanups.pop()?.();
    expect(androidBack()).toBe(true);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('cotizar');
  });

  it('cierra Desde un ramo con su listener y deja Cotizar como raíz', () => {
    const onBack = vi.fn();
    TabRootBack({ tab: 'cotizar', active: false, onSelect: vi.fn() });
    const view = BouquetPicker({ api, onBack, onPick: vi.fn() });
    expect(elements(view).find((element) => element.props.label === 'Cotizar')).toBeDefined();
    expect(androidBack()).toBe(true);
    expect(onBack).toHaveBeenCalledOnce();
    harness.cleanups.pop()?.();
    expect(androidBack()).toBe(false);
  });

  it('pone «Sonidos» después de «Vibración» y lo guarda en el teléfono', async () => {
    harness.soundsSupported = true;
    const savePhonePreferences = vi.fn(async () => {});
    const view = PreferencesScreen({ api: { ...api, savePhonePreferences }, onDone() {} });
    const labels = elements(view).filter((element) => element.type === 'qa-switch').map((element) => element.props.label);
    expect(labels).toEqual(['Vibración', 'Sonidos', 'Avisos de pedidos', 'Reducir movimiento', 'Máxima seguridad']);
    const toggle = elements(view).find((element) => element.props.label === 'Sonidos');
    expect(toggle?.props).toMatchObject({ disabled: false, value: true, hint: 'Ramos, envíos, pagos y entregas' });
    (toggle?.props.onChange as (value: boolean) => void)(false);
    await Promise.resolve();
    expect(savePhonePreferences).toHaveBeenCalledExactlyOnceWith({ sounds: false });
  });

  it('en la web deja «Sonidos» apagado e inhabilitado, como los avisos', () => {
    const view = PreferencesScreen({ api, onDone() {} });
    const toggle = elements(view).find((element) => element.props.label === 'Sonidos');
    expect(toggle?.props).toMatchObject({ disabled: true, value: false, hint: 'Solo en la app del teléfono' });
  });

  it.each([
    { platform: 'web', usesPassphrase: true, activeHint: 'Clave al abrir y tras 5 minutos sin uso' },
    { platform: 'teléfono', usesPassphrase: false, activeHint: 'Huella o PIN al abrir y tras 5 minutos fuera' },
  ])('explica qué protege «Máxima seguridad» en $platform', ({ usesPassphrase, activeHint }) => {
    harness.usesPassphrase = usesPassphrase;
    const securityToggle = (maxSecurity: boolean) => elements(PreferencesScreen({ api: { ...api, maxSecurity }, onDone() {} }))
      .find((element) => element.props.label === 'Máxima seguridad');
    expect(securityToggle(false)?.props).toMatchObject({
      value: false, hint: 'Quien abra MACA aquí ve todo lo que guardas',
    });
    expect(securityToggle(true)?.props).toMatchObject({ value: true, hint: activeHint });
  });

  it.each([[false, 'Solo en la app del teléfono'], [true, 'Entra con tu cuenta para recibirlos']])(
    'inhabilita Avisos con soporte %s y sin cuenta', (remindersSupported, hint) => {
      const view = PreferencesScreen({ api: { ...api, remindersSupported }, onDone() {} });
      const toggle = elements(view).find((element) => element.props.label === 'Avisos de pedidos');
      expect(toggle?.props).toMatchObject({ disabled: true, value: false, hint });
    },
  );
});
