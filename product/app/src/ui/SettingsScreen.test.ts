import { act, createElement, useLayoutEffect, type ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { initializePrices, resolveFactors, type WorkshopPricing } from '../../../shared/src/domain/workshop-pricing';
import { saveFactors, type CatalogDeps } from '../catalog/repository';
import { DEFAULT_PREFERENCES } from '../platform/preferences-store';
import type { SessionApi } from '../shell/useSession';
import type { PriceEditor } from './PriceEditor';
import { SettingsScreen } from './SettingsScreen';

type Action = { onPress: () => void; disabled?: boolean };
type PriceRow = Pick<Parameters<typeof PriceEditor>[0], 'name' | 'onName' | 'onRemove' | 'selected'>;
const actions = new Map<string, Action>();
const rows = new Set<PriceRow>();

function ActionControl({ label, accessibilityLabel, onPress, disabled }: Action & {
  label?: string;
  accessibilityLabel?: string;
}) {
  const name = accessibilityLabel ?? label!;
  useLayoutEffect(() => {
    actions.set(name, { onPress, disabled });
    return () => { actions.delete(name); };
  }, [name, onPress, disabled]);
  return null;
}

vi.mock('react-native', () => {
  const block = ({ children }: { children?: ReactNode }) => children;
  return {
    Keyboard: { dismiss: vi.fn() }, Platform: { OS: 'web' },
    StyleSheet: { create: (styles: object) => styles },
    Pressable: block, Text: () => null, View: block,
  };
});
vi.mock('expo-crypto', () => ({ randomUUID: () => 'precio-ficticio' }));
vi.mock('../catalog/repository', () => ({ saveFactors: vi.fn().mockResolvedValue(undefined) }));
vi.mock('./art', () => ({ Icon: () => null }));
vi.mock('./deviceNotices', () => ({ failedChangeNotice: vi.fn() }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => children;
  return {
    ActionRows: block, Screen: block,
    ActionRow: ActionControl, Button: ActionControl, Tap: ActionControl, TextAction: ActionControl,
    BackBar: () => null, Body: () => null, ChevronRow: () => null, Loading: () => null,
    Notice: () => null, Title: () => null, useBack: () => {}, useReducedMotion: () => true,
  };
});
vi.mock('./PriceCalculator', () => ({ PriceCalculator: () => null }));
vi.mock('./PriceRuler', () => ({ PriceRuler: () => null }));
vi.mock('./textScale', () => ({ useTextScale: () => 1 }));
vi.mock('./PriceEditor', () => ({
  PriceEditor({ children, ...row }: PriceRow & { children?: ReactNode }) {
    useLayoutEffect(() => {
      rows.add(row);
      return () => { rows.delete(row); };
    }, [row]);
    return children;
  },
}));

const undo = 'Deshacer: recuperar los cambios de precios';
const discard = 'Descartar cambios';
const save = 'Guardar precios';
const original = 'Precio de temporada';
const edited = 'Precio de edición especial';
const prices = initializePrices(JSON.parse(String(SEED_SETTINGS.factors)));
const pricing: WorkshopPricing = {
  mode: 'independent',
  prices: prices.map((price) => price.id === 'f80' ? { ...price, label: original } : price),
};

let unmount: (() => Promise<void>) | undefined;

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T16:00:00Z') });
});

afterEach(async () => {
  try {
    await unmount?.();
  } finally {
    unmount = undefined;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

async function mountPrices() {
  const ignoreEvent = () => {};
  // The test controls render no host nodes, so React only needs an event target for its root.
  const document = { nodeType: 9, addEventListener: ignoreEvent, removeEventListener: ignoreEvent };
  const container = { nodeType: 1, tagName: 'DIV', ownerDocument: document, addEventListener: ignoreEvent, removeEventListener: ignoreEvent };
  vi.stubGlobal('document', document);
  vi.stubGlobal('window', { document, HTMLIFrameElement: class {} });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const clientModule: string = 'react-dom/client';
  const { createRoot } = (await import(clientModule)) as {
    createRoot(target: typeof container): { render(node: ReactNode): void; unmount(): void };
  };
  const deps = {} as CatalogDeps;
  const api: Pick<SessionApi, 'catalog' | 'phase' | 'conflicts' | 'failed' | 'pricingTutorialSeen' |
    'message' | 'pending' | 'preferences' | 'setMessage' | 'change'> = {
    catalog: { pricing, factors: resolveFactors(pricing)!, materials: [], models: [], settingsEditable: true },
    phase: 'lista', conflicts: [], failed: [], pricingTutorialSeen: true, message: '', pending: 0,
    preferences: DEFAULT_PREFERENCES, setMessage: vi.fn(),
    change: <T>(write: (deps: CatalogDeps) => Promise<T>) => write(deps),
  };
  const root = createRoot(container);
  unmount = async () => { await act(async () => root.unmount()); };
  await act(async () => root.render(createElement(SettingsScreen, { api: api as SessionApi, onDone() {} })));
}

async function press(label: string) {
  const action = actions.get(label);
  if (!action || action.disabled) throw new Error(`Acción no disponible: ${label}`);
  await act(async () => { action.onPress(); });
}

async function rename(row: PriceRow | undefined, name: string) {
  if (!row) throw new Error('Fila de precio no disponible');
  await act(async () => row.onName(name));
}

const names = () => [...rows].map(({ name }) => name);

it('conserva los cambios restaurados tras un doble toque en «Deshacer»', async () => {
  await mountPrices();
  await rename([...rows].find(({ name }) => name === original), edited);
  await press(discard);
  expect(names()).toContain(original);

  // El segundo toque de «Descartar cambios» cae en el «Deshacer» que acaba de aparecer.
  await press(undo);
  expect(names()).toContain(original);
  expect(names()).not.toContain(edited);

  vi.setSystemTime(Date.now() + 1_000);
  await press(undo);
  expect(names()).toContain(edited);

  // El segundo toque de «Deshacer» cae en «Descartar cambios», en el mismo lugar.
  await press(discard);
  expect(names()).toContain(edited);
  expect(actions.has(undo)).toBe(false);
});

it('guarda el precio recién editado al tocar «Guardar precios» de inmediato', async () => {
  await mountPrices();
  await press('Agregar precio');
  await rename([...rows].find(({ selected }) => selected), edited);
  await press(save);

  expect(saveFactors).toHaveBeenCalledTimes(1);
  expect(vi.mocked(saveFactors).mock.calls[0]?.[1]?.prices).toContainEqual(
    expect.objectContaining({ id: 'precio-ficticio', label: edited }),
  );
  expect(actions.has(save)).toBe(false);
});

it('recupera la fila quitada al tocar «Descartar cambios» cuando el reloj avanza (V9)', async () => {
  await mountPrices();
  const row = [...rows].find(({ name }) => name === original);
  if (!row?.onRemove) throw new Error('La fila no se puede quitar');
  await act(async () => row.onRemove!());
  expect(names()).not.toContain(original);

  // Un toque dentro de los 600 ms de asentarse se ignora; con el reloj detenido nunca salía de ahí.
  await press(discard);
  expect(names()).not.toContain(original);

  vi.setSystemTime(Date.now() + 1_000);
  await press(discard);
  expect(names()).toContain(original);
});
