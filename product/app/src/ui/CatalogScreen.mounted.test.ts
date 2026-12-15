// Catálogo montado de verdad (P-54, lote 5): react-dom/client sobre un DOM falso, manejado como la florista. Los
// componentes del sistema son dobles que guardan sus props por etiqueta, como en OrderWizard.save.test.ts; la lógica de
// la pantalla, la hoja del insumo y el catálogo (precios, impacto) son los de verdad. Datos ficticios.
import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;
const ui = vi.hoisted(() => ({
  rows: new Map<string, Record<string, any>>(),
  cards: new Map<string, Record<string, any>>(),
  buttons: new Map<string, Record<string, any>>(),
  fields: new Map<string, Record<string, any>>(),
  chips: new Map<string, Record<string, any>>(),
  switches: new Map<string, Record<string, any>>(),
  sheets: new Map<string, Record<string, any>>(),
  confirms: new Map<string, Record<string, any>>(),
  texts: [] as string[],
  tabs: null as Record<string, any> | null,
  fab: null as Record<string, any> | null,
  ramo: null as Record<string, any> | null,
  toasts: [] as { text: string; onUndo?: () => void }[],
  reset() {
    ui.rows.clear(); ui.cards.clear(); ui.buttons.clear(); ui.fields.clear(); ui.chips.clear(); ui.switches.clear();
    ui.sheets.clear(); ui.confirms.clear(); ui.texts = []; ui.fab = null;
  },
}));

const textOf = vi.hoisted(() => {
  const read = (children: unknown): string => Array.isArray(children) ? children.map(read).join('') : children == null || children === false ? '' : String(children);
  return read;
});

vi.mock('react-native', async () => {
  const { createElement: h, Fragment, useEffect } = await import('react');
  // El pager se mide al montar (360 × 640): sin ancho no dibuja las listas.
  const box = ({ children, onLayout }: Props) => {
    useEffect(() => { onLayout?.({ nativeEvent: { layout: { width: 360, height: 640 } } }); }, []);
    return h(Fragment, null, children);
  };
  const list = ({ data, renderItem, ListHeaderComponent, ListFooterComponent, ListEmptyComponent }: Props) => {
    const part = (piece: unknown): ReactNode => (typeof piece === 'function' ? h(piece as () => ReactNode) : (piece as ReactNode) ?? null);
    return h(Fragment, null, part(ListHeaderComponent), data.length === 0 ? part(ListEmptyComponent)
      : data.map((item: { id: string }, index: number) => h(Fragment, { key: item.id }, renderItem({ item, index }))), part(ListFooterComponent));
  };
  return {
    Platform: { OS: 'android' },
    useWindowDimensions: () => ({ width: 360, height: 800, fontScale: 1, scale: 1 }),
    StyleSheet: { create: <T,>(styles: T) => styles, absoluteFill: {} },
    View: box, ScrollView: box, FlatList: list,
    Text: ({ children }: Props) => { ui.texts.push(textOf(children)); return null; },
  };
});
vi.mock('lucide-react-native', () => ({ Plus: () => null }));
vi.mock('expo-crypto', () => ({ getRandomBytes: () => new Uint8Array(16) }));
vi.mock('../platform/sounds', () => ({ playSound() {} }));
vi.mock('../platform/photo', () => ({ takePhoto: async () => ({ cancelled: true }) }));
vi.mock('./textScale', () => ({ LARGE_TEXT: 1.5, TITLE_MAX_SCALE: 1.3, useTextScale: () => 1 }));
vi.mock('./quoteScheme', () => ({ EDITOR_SCHEME: 'dia' }));
vi.mock('./useImage', () => ({ useImageSource: () => ({ uri: null, pending: false }), rememberImage() {} }));
vi.mock('./RamoScreen', () => ({ RamoScreen: (props: Props) => { ui.ramo = props; return null; } }));
vi.mock('./ImportScreen', () => ({ ImportScreen: () => null, pickSheetFile: async () => null, releaseOnReturn: () => () => undefined }));
vi.mock('./system/SystemProvider', () => ({
  SystemProvider: ({ children }: Props) => children ?? null,
  useSystem: () => ({ c: new Proxy({}, { get: () => '#000' }), t: new Proxy({}, { get: () => ({}) }), reduced: true, scheme: 'dia' }),
}));
vi.mock('./system/Toast', () => ({
  ToastProvider: ({ children }: Props) => children ?? null,
  useToast: () => ({ show: (request: { text: string; onUndo?: () => void }) => ui.toasts.push(request), dismiss() {} }),
}));
vi.mock('./system/Tabs', () => ({ Tabs: (props: Props) => { ui.tabs = props; return null; } }));
vi.mock('./system/SearchField', () => ({ SystemSearch: () => null, SearchCreateRow: () => null }));
vi.mock('./system/Skeleton', () => ({ SkeletonRows: () => null }));
vi.mock('./system/EmptyState', () => ({ EmptyState: () => null }));
vi.mock('./system/Notice', () => ({ Notice: (props: Props) => { ui.texts.push(props.text); return null; } }));
vi.mock('./system/Surface', () => ({ Surface: ({ children }: Props) => children ?? null }));
vi.mock('./system/Fab', () => ({ Fab: (props: Props) => { ui.fab = props; return null; } }));
vi.mock('./system/PhotoCard', () => ({ PhotoCard: (props: Props) => { ui.cards.set(props.title, props); return null; } }));
vi.mock('./system/ListRow', async () => {
  const { createElement: h, Fragment } = await import('react');
  return { ListRow: (props: Props) => { ui.rows.set(props.title, props); return h(Fragment, null, props.trailing ?? null); } };
});
vi.mock('./system/Button', () => ({ SystemButton: (props: Props) => { ui.buttons.set(props.label, props); return null; } }));
vi.mock('./system/Chips', () => ({ Chip: (props: Props) => { ui.chips.set(props.label, props); return null; } }));
vi.mock('./system/TextField', () => ({ SystemField: (props: Props) => { ui.fields.set(props.label, props); return null; } }));
vi.mock('./system/Switch', () => ({ SystemSwitch: (props: Props) => { ui.switches.set(props.label, props); return null; } }));
vi.mock('./system/BottomSheet', async () => {
  const { createElement: h, Fragment } = await import('react');
  return { SystemSheet: (props: Props) => { ui.sheets.set(props.title, props); return props.open ? h(Fragment, null, props.children, props.footer) : null; } };
});
vi.mock('./system/ConfirmSheet', () => ({ ConfirmSheet: (props: Props) => { ui.confirms.set(props.question, props); return null; } }));
vi.mock('../catalog/repository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../catalog/repository')>()),
  setActive: vi.fn(async () => undefined),
  saveMaterial: vi.fn(async () => ({ id: 'nuevo', duplicates: [], impact: { priceChanges: 0, seasonalPriceChanges: 0, needsReview: 0 } })),
}));

import { readCatalog, saveMaterial, setActive, type Catalog, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { CatalogScreen } from './CatalogScreen';

const activeSpy = vi.mocked(setActive);
const saveSpy = vi.mocked(saveMaterial);
const { factors, pricing } = readCatalog([]);
const rose: MaterialRecord = {
  id: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo', packagePriceCents: 30000, unitsPerPackage: 3,
  seasonPriceCents: null, applyFactor: true, active: true, notes: null, photoKey: null, createdBy: 'f', createdAt: '2026-12-01T00:00:00Z',
};
const tulip: MaterialRecord = { ...rose, id: 'm-tulipan', name: 'Tulipán ficticio', active: false };
const luna: ModelRecord = {
  id: 'r-luna', name: 'Ramo Luna ficticio', recipe: [{ materialId: 'm-rosa', measure: 'unidad', qty: '3', alternatives: [] }],
  variants: [], active: true, description: null, photoKey: null, createdBy: 'f', createdAt: '2026-12-01T00:00:00Z',
};
const brisa: ModelRecord = { ...luna, id: 'r-brisa', name: 'Ramo Brisa ficticio', active: false };
const catalogOf = (models: ModelRecord[], materials: MaterialRecord[] = [rose, tulip]): Catalog => ({ materials, models, factors, pricing, settingsEditable: true });

// ── DOM falso mínimo: los dobles no dibujan nodos, solo hace falta que react-dom monte.
function makeNode(nodeType: number, tagName = ''): Record<string, any> {
  const node: Record<string, any> = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument: null, parentNode: null,
    appendChild(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    removeChild(child: Record<string, any>) { const at = node.childNodes.indexOf(child); if (at >= 0) node.childNodes.splice(at, 1); child.parentNode = null; return child; },
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, removeAttribute() {},
  };
  return node;
}
const fakeDoc: Record<string, any> = {
  nodeType: 9, addEventListener() {}, removeEventListener() {},
  createElement: (tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: () => Object.assign(makeNode(3), { ownerDocument: fakeDoc }),
  createComment: () => Object.assign(makeNode(8), { ownerDocument: fakeDoc }),
};
const globals = globalThis as Record<string, unknown>;
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window, raf: globals.requestAnimationFrame, caf: globals.cancelAnimationFrame };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;

beforeAll(async () => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.document = fakeDoc;
  globals.window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };
  globals.requestAnimationFrame = (fn: () => void) => setTimeout(fn, 0);
  globals.cancelAnimationFrame = (id: ReturnType<typeof setTimeout>) => clearTimeout(id);
  const clientModule: string = 'react-dom/client';
  ({ createRoot } = await import(clientModule));
});
afterAll(() => {
  Object.assign(globals, { IS_REACT_ACT_ENVIRONMENT: previous.act, document: previous.document, window: previous.window, requestAnimationFrame: previous.raf, cancelAnimationFrame: previous.caf });
});
beforeEach(() => { activeSpy.mockClear(); saveSpy.mockClear(); ui.toasts = []; ui.ramo = null; });
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
});

async function mount(catalog: Catalog) {
  const deps = { deps: 'ficticios' };
  const api = {
    phase: 'lista', message: '', session: { linkedCode: 'L0' }, rejectedPhotoKeys: new Set<string>(), catalog,
    change: vi.fn(async (task: (value: unknown) => unknown) => task(deps)),
  } as unknown as SessionApi;
  const container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  const draw = (current: SessionApi) => act(async () => { ui.reset(); root?.render(createElement(CatalogScreen, { api: current, onQuote() {} })); });
  await draw(api);
  return { api, deps, draw, rerender: (next: Catalog) => draw({ ...api, catalog: next } as SessionApi) };
}
const press = (props: Record<string, any> | undefined, what: string) => act(async () => {
  if (!props) throw new Error(`No está «${what}».`);
  await props.onPress();
});

describe('P-54 · Catálogo montado', () => {
  it('Ramos: la tarjeta dice su precio; archivar desde la ficha avisa con «Deshacer», que lo vuelve a ofrecer', async () => {
    const { deps, rerender } = await mount(catalogOf([luna]));
    const card = ui.cards.get('Ramo Luna ficticio');
    expect(card?.figure).toMatch(/^\$\d/);
    expect(ui.fab).toMatchObject({ label: 'Ramo', accessibilityLabel: 'Agregar un ramo' });
    await press(card, 'la tarjeta');
    expect(ui.ramo?.model).toBe(luna);
    // La ficha archiva el ramo y vuelve con su línea; el catálogo ya lo tiene archivado.
    await rerender(catalogOf([{ ...luna, active: false }]));
    await act(async () => { ui.ramo!.onDone('«Ramo Luna ficticio» ya no se ofrece al cotizar.'); });
    expect(ui.toasts).toHaveLength(1);
    expect(ui.toasts[0]!.text).toBe('Ramo Luna ficticio archivado');
    // El aviso reemplaza la línea de la ficha: dibujado otra vez, Catálogo ya no la muestra.
    await rerender(catalogOf([{ ...luna, active: false }]));
    expect(ui.texts).not.toContain('«Ramo Luna ficticio» ya no se ofrece al cotizar.');
    expect(ui.rows.has('Archivados (1)')).toBe(true);
    await act(async () => { ui.toasts[0]!.onUndo!(); });
    expect(activeSpy).toHaveBeenCalledWith(deps, 'model', 'r-luna', true);
  });

  it('caso negativo: volver de la ficha sin archivar no avisa nada', async () => {
    await mount(catalogOf([luna]));
    await press(ui.cards.get('Ramo Luna ficticio'), 'la tarjeta');
    await act(async () => { ui.ramo!.onDone('Se guardó «Ramo Luna ficticio».'); });
    expect(ui.toasts).toEqual([]);
    expect(ui.texts).toContain('Se guardó «Ramo Luna ficticio».');
  });

  it('«Archivados (1)» al final abre su hoja; «Restaurar» lo vuelve a ofrecer y lo dice', async () => {
    const { deps } = await mount(catalogOf([luna, brisa]));
    expect(ui.cards.has('Ramo Brisa ficticio')).toBe(false);
    expect(ui.sheets.get('Archivados')?.open).toBe(false);
    await press(ui.rows.get('Archivados (1)'), 'Archivados (1)');
    expect(ui.sheets.get('Archivados')?.open).toBe(true);
    expect(ui.rows.get('Ramo Brisa ficticio')?.meta).toMatch(/^\$\d/);
    await press(ui.buttons.get('Restaurar'), 'Restaurar');
    expect(activeSpy).toHaveBeenCalledWith(deps, 'model', 'r-brisa', true);
    expect(ui.toasts.map((toast) => toast.text)).toEqual(['Ramo Brisa ficticio restaurado']);
    // Era el único: la hoja se cierra.
    expect(ui.sheets.get('Archivados')?.open).toBe(false);
  });

  it('Insumos: lo no disponible se ve al encender «Mostrar lo que no está disponible», con su palabra y sin opacidad', async () => {
    await mount(catalogOf([luna]));
    await act(async () => { ui.tabs!.onChange('insumos'); });
    expect(ui.rows.get('Rosa ficticia')).toMatchObject({ value: '$100.00', valueMeta: 'c/tallo' });
    expect(ui.rows.has('Tulipán ficticio')).toBe(false);
    await act(async () => { ui.switches.get('Mostrar lo que no está disponible')!.onChange(true); });
    expect(ui.rows.get('Tulipán ficticio')).toMatchObject({ status: 'No disponible' });
    expect(ui.fab).toMatchObject({ label: 'Insumo', accessibilityLabel: 'Agregar flor o insumo' });
  });

  it('la hoja «Nuevo insumo» guarda lo escrito; apagado, dice por qué', async () => {
    const { deps } = await mount(catalogOf([luna]));
    await act(async () => { ui.tabs!.onChange('insumos'); });
    await press(ui.fab!, '+ Insumo');
    expect(ui.sheets.get('Nuevo insumo')?.open).toBe(true);
    expect(ui.buttons.get('Guardar insumo')).toMatchObject({ disabled: true, reason: 'Escribe el nombre del insumo para guardarlo.' });
    await act(async () => { ui.fields.get('Nombre del insumo')!.onChangeText('Girasol ficticio'); });
    await act(async () => { ui.chips.get('Varita')!.onPress(); });
    await act(async () => { ui.fields.get('Piezas por paquete')!.onChangeText('10'); });
    await act(async () => { ui.fields.get('Precio del paquete')!.onChangeText('120'); });
    expect(ui.fields.get('Precio por pieza')?.value).toBe('$12.00 c/varita');
    expect(ui.buttons.get('Guardar insumo')).toMatchObject({ disabled: false, reason: undefined });
    await press(ui.buttons.get('Guardar insumo'), 'Guardar insumo');
    expect(saveSpy).toHaveBeenCalledTimes(1);
    expect(saveSpy.mock.calls[0]![0]).toBe(deps);
    expect(saveSpy.mock.calls[0]![1]).toBeNull();
    expect(saveSpy.mock.calls[0]![2]).toMatchObject({ name: 'Girasol ficticio', recipeUnit: 'varita', unitsPerPackage: 10, packagePriceCents: 12000, seasonPriceCents: null, active: true });
    // Guardado, la hoja se cierra y Catálogo lo dice.
    expect(ui.sheets.get('Nuevo insumo')?.open).toBe(false);
    expect(ui.texts).toContain('Se guardó «Girasol ficticio».');
  });

  it('«Editar insumo» avisa cuántos ramos cambian de precio antes de guardar, y nada si el precio no cambia', async () => {
    await mount(catalogOf([luna]));
    await act(async () => { ui.tabs!.onChange('insumos'); });
    await press(ui.rows.get('Rosa ficticia'), 'Rosa ficticia');
    expect(ui.sheets.get('Editar insumo')?.open).toBe(true);
    expect(ui.texts.some((text) => text.startsWith('Cambiar el precio'))).toBe(false);
    await act(async () => { ui.fields.get('Precio del paquete')!.onChangeText('360'); });
    expect(ui.texts).toContain('Cambiar el precio ajusta 1 ramo del catálogo.');
    expect(ui.buttons.get('Guardar cambios')?.disabled).toBe(false);
    // Cerrar con cambios pregunta antes de perderlos.
    await act(async () => { ui.sheets.get('Editar insumo')!.onClose(); });
    expect(ui.confirms.get('¿Salir sin guardar los cambios?')?.open).toBe(true);
  });
});
