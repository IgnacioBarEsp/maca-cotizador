import { isValidElement, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionApi } from '../shell/useSession';
import { SalePickScreen } from './SalePickScreen';

const harness = vi.hoisted(() => ({
  listeners: [] as Array<() => boolean>,
  cleanups: [] as Array<() => void>,
  state: vi.fn(),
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
  StyleSheet: { create: (styles: object) => styles }, View: 'div', Text: 'span', ScrollView: 'div',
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
vi.mock('./PickBouquetScreen', () => ({ BouquetCell: 'bouquet-cell', bouquetChoices: () => ({ cards: [], closest: false }) }));
vi.mock('./system/SystemProvider', () => ({ useSystem: () => ({ c: {}, t: {} }) }));
vi.mock('./system/TopBar', () => ({ TopBar: 'top-bar' }));
vi.mock('./system/Notice', () => ({ Notice: 'aside' }));
vi.mock('./system/SearchField', () => ({ SystemSearch: 'input' }));
vi.mock('../shell/useSession', () => ({ LOCAL_AUTHOR: 'local' }));
vi.mock('./useImage', () => ({}));
vi.mock('../platform/sounds', () => ({ playSound: vi.fn() }));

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
});

describe('listeners de Atrás en Android', () => {
  it('cierra «¿Qué ramo se lleva?» con su listener y lo demás es de la navegación', () => {
    const onBack = vi.fn();
    const view = SalePickScreen({ api, backLabel: 'Pedidos', onBack, onPick: vi.fn() });
    expect(elements(view).find((element) => element.props.backLabel === 'Pedidos')).toBeDefined();
    expect(androidBack()).toBe(true);
    expect(onBack).toHaveBeenCalledOnce();
    harness.cleanups.pop()?.();
    expect(androidBack()).toBe(false);
  });
});
