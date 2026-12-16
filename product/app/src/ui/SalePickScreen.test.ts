// «¿Qué ramo se lleva?» montada de verdad (#425): sin lectura del catálogo conserva la barra y el regreso, y dice qué pasa
// en vez de devolver una pantalla vacía. Los componentes del sistema son dobles que guardan sus props. Datos ficticios.
import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;
const ui = vi.hoisted(() => ({
  texts: [] as string[], top: null as Record<string, any> | null, notice: null as Record<string, any> | null,
  search: null as Record<string, any> | null, back: null as (() => void) | null, cells: [] as string[],
  reset() { this.texts = []; this.top = null; this.notice = null; this.search = null; this.back = null; this.cells = []; },
}));
const textOf = vi.hoisted(() => {
  const read = (children: unknown): string => Array.isArray(children) ? children.map(read).join('')
    : children == null || typeof children === 'boolean' ? '' : String(children);
  return (children: unknown) => read(children).replace(/\u00a0/g, ' ');
});

vi.mock('react-native', async () => ({
  Platform: { OS: 'android' }, StyleSheet: { create: <T,>(styles: T) => styles },
  View: ({ children }: Props) => children ?? null,
  ScrollView: ({ children }: Props) => children ?? null,
  Text: ({ children }: Props) => { ui.texts.push(textOf(children)); return null; },
}));
vi.mock('./back', () => ({ useBack: (onBack: () => void, active: boolean) => { if (active) ui.back = onBack; } }));
vi.mock('./CatalogScreen', () => ({ catalogColumns: () => 2 }));
vi.mock('./textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => 1 }));
vi.mock('./kit', () => ({ BouquetGrid: ({ children }: Props) => children ?? null }));
vi.mock('./PickBouquetScreen', () => ({
  bouquetChoices: () => ({ cards: [{ key: 'ramo-uno', model: { id: 'ramo-uno', name: 'Ramo ficticio' }, title: 'Ramo ficticio', price: '$10.00' }] }),
  BouquetCell: ({ title }: Props) => { ui.cells.push(title); return null; },
}));
vi.mock('../platform/sounds', () => ({ playSound() {} }));
vi.mock('./system/SystemProvider', () => ({ useSystem: () => ({ c: new Proxy({}, { get: () => '#000' }), t: new Proxy({}, { get: () => ({}) }) }) }));
vi.mock('./system/TopBar', () => ({ TopBar: (props: Props) => { ui.top = props; return null; } }));
vi.mock('./system/Notice', () => ({ Notice: (props: Props) => { ui.notice = props; return null; } }));
vi.mock('./system/SearchField', () => ({ SystemSearch: (props: Props) => { ui.search = props; return null; } }));

import type { SessionApi } from '../shell/useSession';
import { fakeScreen } from './mountedDom';
import { SalePickScreen } from './SalePickScreen';

const api = (catalog: SessionApi['catalog']) => ({ phase: 'lista', catalog, lockNote: null, message: '' }) as unknown as SessionApi;
const back = vi.fn();
const screen = fakeScreen(() => ui.reset());
const show = (catalog: SessionApi['catalog']) => screen.mount(() => createElement(SalePickScreen,
  { api: api(catalog), backLabel: 'Pedidos', onBack: back, onPick: vi.fn() }));
beforeEach(() => { back.mockClear(); });

describe('«¿Qué ramo se lleva?» sin catálogo (#425)', () => {
  it('conserva la barra y el regreso, y dice honestamente que la lectura falta', async () => {
    await show(null);
    expect(ui.texts).toContain('¿Qué ramo se lleva?');
    expect(ui.top).toMatchObject({ backLabel: 'Pedidos' });
    expect(ui.notice).toMatchObject({ tone: 'ocre', text: 'Los ramos se ven al volver a leer tu Catálogo.' });
    expect(ui.search).toBeNull();
    expect(ui.cells).toEqual([]);
    await act(async () => ui.top!.onBack());
    expect(back).toHaveBeenCalledOnce();
    await act(async () => ui.back!());
    expect(back).toHaveBeenCalledTimes(2);
  });

  it('con el catálogo leído enseña la búsqueda y los ramos, sin el aviso', async () => {
    await show({ models: [], materials: [], factors: [] } as unknown as SessionApi['catalog']);
    expect(ui.notice).toBeNull();
    expect(ui.search).toMatchObject({ placeholder: 'Buscar ramo' });
    expect(ui.cells).toEqual(['Ramo ficticio']);
  });
});
