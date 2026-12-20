// Catálogo y sus fichas montados de verdad (#416, 5.3): react-dom/client sobre un DOM falso, manejados como la florista.
// Los componentes del sistema son dobles que guardan sus props por etiqueta; la lógica de las pantallas, los precios y el
// impacto son los de verdad. Datos ficticios.
import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;
const ui = vi.hoisted(() => {
  const kinds = ['rows', 'cards', 'buttons', 'icons', 'fields', 'chips', 'segments', 'steppers', 'switches', 'sheets', 'confirms', 'notices', 'empties', 'presses'] as const;
  const maps = Object.fromEntries(kinds.map((kind) => [kind, new Map<string, Record<string, any>>()])) as Record<(typeof kinds)[number], Map<string, Record<string, any>>>;
  const state = {
    ...maps, texts: [] as string[], tabs: null as Record<string, any> | null, search: null as Record<string, any> | null, create: null as Record<string, any> | null,
    photo: null as Record<string, any> | null, toasts: [] as { text: string; onUndo?: () => void }[], scrolls: [] as string[],
    reset() { for (const kind of kinds) maps[kind].clear(); state.texts = []; state.create = null; },
  };
  return state;
});
const textOf = vi.hoisted(() => {
  const read = (children: unknown): string => Array.isArray(children) ? children.map(read).join('')
    : children == null || typeof children === 'boolean' ? '' : typeof children === 'object' ? read((children as { props?: { children?: unknown } }).props?.children) : String(children);
  return read;
});

vi.mock('react-native', async () => {
  const { createElement: h, Fragment, useEffect } = await import('react');
  const Box = ({ children, onLayout }: Props) => {
    useEffect(() => { onLayout?.({ nativeEvent: { layout: { width: 360, height: 640 } } }); }, []);
    return h(Fragment, null, children);
  };
  const List = ({ ref, testID, data, renderItem, ListHeaderComponent, ListFooterComponent, ListEmptyComponent }: Props) => {
    useEffect(() => { ref?.({ scrollToOffset: ({ offset }: { offset: number }) => ui.scrolls.push(`${testID} ${offset}`) }); }, []);
    return h(Fragment, null, ListHeaderComponent, data.length === 0 ? ListEmptyComponent
      : data.map((item: { id: string }, index: number) => h(Fragment, { key: item.id }, renderItem({ item, index }))), ListFooterComponent);
  };
  const press = (props: Props) => { if (props.accessibilityLabel) ui.presses.set(props.accessibilityLabel, props); return Box(props); };
  return {
    Platform: { OS: 'android' }, StyleSheet: { create: <T,>(styles: T) => styles, absoluteFill: {} },
    View: Box, ScrollView: Box, FlatList: List, Pressable: press, Image: () => null,
    Text: ({ children }: Props) => { ui.texts.push(textOf(children).replace(/\u00a0/g, ' ')); return null; },
  };
});
vi.mock('lucide-react-native', () => ({ Plus: () => null, X: () => null, EllipsisVertical: () => null, Camera: () => null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'ramo-nuevo', getRandomBytes: () => new Uint8Array(16) }));
vi.mock('../platform/sounds', () => ({ playSound() {} }));
vi.mock('../platform/photo', () => ({ takePhoto: vi.fn(async () => ({ cancelled: true })) }));
vi.mock('./textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => 1 }));
vi.mock('./useImage', () => ({ useImageSource: () => ({ uri: null, pending: false }), rememberImage() {} }));
vi.mock('./PhotoField', async (importOriginal) => {
  const { PhotoField: Real } = await importOriginal<typeof import('./PhotoField')>();
  return { PhotoField: (props: Parameters<typeof Real>[0]) => { ui.photo = props.photo; return createElement(Real, props); } };
});
vi.mock('./ImportScreen', () => ({ ImportScreen: () => null, pickSheetFile: async () => null, releaseOnReturn: () => () => undefined }));
vi.mock('./system/SystemProvider', () => ({ useSystem: () => ({ c: new Proxy({}, { get: () => '#000' }), t: new Proxy({}, { get: () => ({}) }), reduced: true, scheme: 'dia' }) }));
vi.mock('./system/Toast', () => ({
  ToastProvider: ({ children }: Props) => children ?? null, useReserveToastSpace: () => () => undefined,
  useToast: () => ({ show: (request: { text: string; onUndo?: () => void }) => ui.toasts.push(request) }),
}));
vi.mock('./system/Tabs', () => ({ Tabs: (props: Props) => { ui.tabs = props; return null; } }));
vi.mock('./system/TopBar', () => ({ TopBar: ({ trailing }: Props) => trailing ?? null }));
vi.mock('./system/IconButton', () => ({ IconButton: (props: Props) => { ui.icons.set(props.label, props); return null; } }));
vi.mock('./system/SearchField', () => ({ SystemSearch: (props: Props) => { ui.search = props; return null; }, SearchCreateRow: (props: Props) => { ui.create = props; return null; } }));
vi.mock('./system/Skeleton', () => ({ SkeletonRows: () => null }));
vi.mock('./system/EmptyState', () => ({ EmptyState: (props: Props) => { ui.empties.set(props.title, props); return null; } }));
vi.mock('./system/Notice', () => ({ Notice: (props: Props) => { ui.notices.set(props.text, props); return null; } }));
vi.mock('./system/PhotoCard', () => ({ PhotoFrame: () => null, PhotoCard: (props: Props) => { ui.cards.set(props.title, props); return null; } }));
vi.mock('./system/ListRow', async () => {
  const { createElement: h, Fragment } = await import('react');
  return { ListRow: (props: Props) => { ui.rows.set(props.title, props); return h(Fragment, null, props.trailing ?? null); } };
});
vi.mock('./system/Button', () => ({ SystemButton: (props: Props) => { ui.buttons.set(props.label, props); return null; } }));
vi.mock('./system/Chips', () => ({ Chip: (props: Props) => { ui.chips.set(props.label, props); return null; }, Segmented: (props: Props) => { ui.segments.set(props.label, props); return null; } }));
vi.mock('./system/Stepper', () => ({ Stepper: (props: Props) => { ui.steppers.set(props.label, props); return null; } }));
vi.mock('./system/TextField', () => ({ SystemField: (props: Props) => { ui.fields.set(props.label, props); return null; } }));
vi.mock('./system/Switch', () => ({ SystemSwitch: (props: Props) => { ui.switches.set(props.label, props); return null; } }));
vi.mock('./system/BottomSheet', async () => {
  const { createElement: h, Fragment } = await import('react');
  return { SystemSheet: (props: Props) => { if (!props.open) return null; ui.sheets.set(props.title, props); return h(Fragment, null, props.children, props.footer); } };
});
vi.mock('./system/ConfirmSheet', () => ({ ConfirmSheet: (props: Props) => { ui.confirms.set(props.question, props); return null; } }));
vi.mock('../catalog/repository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../catalog/repository')>()),
  setActive: vi.fn(async () => undefined), saveMaterial: vi.fn(), saveModel: vi.fn(), removeModel: vi.fn(async () => undefined), removeMaterial: vi.fn(),
}));

import { modelInputOf, readCatalog, removeMaterial, saveMaterial, saveModel, setActive, type Catalog, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { readImage } from '../catalog/images';
import { takePhoto } from '../platform/photo';
import type { SessionApi } from '../shell/useSession';
import { CatalogScreen, type CatalogResult } from './CatalogScreen';
import { InsumoScreen, insumoBlocked } from './InsumoScreen';
import { MaterialForm117 } from './MaterialForm117.web';
import type { MaterialPresentationBinAccess117, MaterialPresentationBinPort117, MaterialPresentationBinRead117, MaterialPresentationBinReadResult117 } from '../catalog/materialTypes117';
import { binPresentation } from '../../../shared/src/domain/presentation-bin117';
import { RamoScreen } from './RamoScreen';
import { PHOTO_REJECTED } from './usePhotoDraft';

const spies = { active: vi.mocked(setActive), material: vi.mocked(saveMaterial), model: vi.mocked(saveModel), removeMaterial: vi.mocked(removeMaterial) };
const { factors, pricing } = readCatalog([]);
const rose: MaterialRecord = {
  id: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo', packagePriceCents: 30000, unitsPerPackage: 3,
  seasonPriceCents: null, applyFactor: true, active: true, notes: null, photoKey: null, createdBy: 'f', createdAt: '2026-12-01T00:00:00Z',
};
const tulip: MaterialRecord = { ...rose, id: 'm-tulipan', name: 'Tulipán ficticio', active: false };
const lily: MaterialRecord = { ...rose, id: 'm-lirio', name: 'Lirio ficticio', unitsPerPackage: 1, packagePriceCents: 5000 };
const luna: ModelRecord = {
  id: 'r-luna', name: 'Ramo Luna ficticio', recipe: [{ materialId: 'm-rosa', measure: 'unidad', qty: '3', alternatives: [] }],
  variants: [], active: true, description: null, photoKey: null, createdBy: 'f', createdAt: '2026-12-01T00:00:00Z',
};
const brisa: ModelRecord = { ...luna, id: 'r-brisa', name: 'Ramo Brisa ficticio', active: false };
const catalogOf = (models: ModelRecord[], materials: MaterialRecord[] = [rose, tulip, lily]): Catalog => ({ materials, models, factors, pricing, settingsEditable: true });
const deps = { deps: 'ficticios' };
const apiOf = (catalog: Catalog, extra: object = {}) => ({
  phase: 'lista', message: '', session: { linkedCode: 'L0' }, rejectedPhotoKeys: new Set<string>(), catalog,
  change: vi.fn(async (task: (value: unknown) => unknown) => task(deps)), ...extra,
}) as unknown as SessionApi;

// ── DOM falso mínimo: los dobles no dibujan nodos, solo hace falta que react-dom monte.
function makeNode(nodeType: number, tagName = ''): Record<string, any> {
  const node: Record<string, any> = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: null, parentNode: null, attributes: {}, nodeValue: nodeType === 3 ? '' : null, open: false,
    get textContent(): string {
      if (node.nodeType === 3) return String(node.nodeValue ?? '');
      return node.childNodes.map((child: Record<string, any>) => child.textContent).join('');
    },
    set textContent(value: string) {
      if (node.nodeType === 3) {
        node.nodeValue = String(value);
        return;
      }
      for (const child of node.childNodes) child.parentNode = null;
      node.childNodes = [];
      if (value !== '' && value != null) {
        const text = makeNode(3);
        text.nodeValue = String(value);
        text.ownerDocument = node.ownerDocument;
        text.parentNode = node;
        node.childNodes.push(text);
      }
    },
    appendChild(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: Record<string, any>, before: Record<string, any> | null) {
      child.parentNode = node;
      const at = before ? node.childNodes.indexOf(before) : -1;
      if (at >= 0) node.childNodes.splice(at, 0, child); else node.childNodes.push(child);
      return child;
    },
    removeChild(child: Record<string, any>) {
      const at = node.childNodes.indexOf(child);
      if (at >= 0) node.childNodes.splice(at, 1);
      child.parentNode = null;
      return child;
    },
    addEventListener() {}, removeEventListener() {},
    setAttribute(name: string, value: unknown) { node.attributes[name] = String(value); node[name] = value; },
    getAttribute(name: string) { return node.attributes[name] ?? null; },
    removeAttribute(name: string) { delete node.attributes[name]; delete node[name]; },
    querySelector() { return null; }, querySelectorAll() { return []; },
    contains(child: Record<string, any> | null) {
      for (let current: Record<string, any> | null = child; current; current = current.parentNode) {
        if (current === node) return true;
      }
      return false;
    },
    focus() {
      node.focusCalls = (node.focusCalls ?? 0) + 1;
      if (node.ownerDocument) node.ownerDocument.activeElement = node;
    },
    blur() { if (node.ownerDocument?.activeElement === node) node.ownerDocument.activeElement = null; },
    showModal() { node.open = true; },
    close() { node.open = false; },
    scrollIntoView() {},
  };
  return node;
}
const fakeDoc: Record<string, any> = {
  nodeType: 9, activeElement: null, visibilityState: 'visible', addEventListener() {}, removeEventListener() {},
  createElement: (tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: (text = '') => Object.assign(makeNode(3), { ownerDocument: fakeDoc, nodeValue: String(text) }),
  createComment: (text = '') => Object.assign(makeNode(8), { ownerDocument: fakeDoc, nodeValue: String(text) }),
};
const globals = globalThis as Record<string, unknown>;
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window, raf: globals.requestAnimationFrame, caf: globals.cancelAnimationFrame };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;

beforeAll(async () => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.document = fakeDoc;
  globals.window = {
    document: fakeDoc, HTMLIFrameElement: function FakeIframe() {},
    addEventListener() {}, removeEventListener() {},
  };
  globals.requestAnimationFrame = (fn: () => void) => setTimeout(fn, 0);
  globals.cancelAnimationFrame = (id: ReturnType<typeof setTimeout>) => clearTimeout(id);
  const clientModule: string = 'react-dom/client';
  ({ createRoot } = await import(clientModule));
});
afterAll(() => {
  Object.assign(globals, { IS_REACT_ACT_ENVIRONMENT: previous.act, document: previous.document, window: previous.window, requestAnimationFrame: previous.raf, cancelAnimationFrame: previous.caf });
});
beforeEach(() => { Object.values(spies).forEach((spy) => spy.mockClear()); ui.toasts = []; ui.scrolls = []; });
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
});

/** Dibuja de nuevo desde cero, para que los mapas digan solo lo que está a la vista. */
let redraw: () => Promise<void> = async () => undefined;
async function mount(element: () => ReactNode) {
  root = createRoot(Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc }));
  redraw = () => act(async () => { ui.reset(); root?.render(element()); });
  await redraw();
}
async function tap(props: Record<string, any> | undefined, what: string) {
  if (!props) throw new Error(`No está «${what}».`);
  await act(async () => { await props.onPress(); });
  await redraw();
}
const button = (label: string) => tap(ui.buttons.get(label), label);
const row = (label: string) => tap(ui.rows.get(label), label);
async function write(label: string, text: string) {
  const field = ui.fields.get(label);
  if (!field) throw new Error(`No está el campo «${label}».`);
  await act(async () => { field.onChangeText(text); });
  await redraw();
}

type FormNode117 = Record<string, any>;

function walkForm117(node: FormNode117, visit: (node: FormNode117) => void): void {
  visit(node);
  for (const child of node.childNodes ?? []) walkForm117(child, visit);
}

function formNodesByTestId117(container: FormNode117, id: string): FormNode117[] {
  const found: FormNode117[] = [];
  walkForm117(container, (node) => {
    if (node.nodeType === 1 && node.attributes?.['data-testid'] === id) found.push(node);
  });
  return found;
}

function formReactProps117(node: FormNode117): Record<string, any> | null {
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  return key ? node[key] as Record<string, any> : null;
}

function formDisabled117(node: FormNode117 | undefined): boolean {
  if (!node) return false;
  return Boolean(node.disabled) || node.getAttribute?.('disabled') != null;
}

function withSelectOptions117(node: FormNode117): FormNode117 {
  if (node.tagName !== 'SELECT') return node;
  Object.defineProperty(node, 'options', {
    configurable: true,
    get() {
      const options = node.childNodes.filter((child: FormNode117) => child.nodeType === 1 && child.tagName === 'OPTION');
      for (const option of options) {
        if (!('selected' in option)) option.selected = false;
      }
      return options;
    },
  });
  return node;
}

function formDocument117(): Record<string, any> {
  const doc: Record<string, any> = {
    ...fakeDoc,
    createElement(tag: string) {
      return withSelectOptions117(Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: doc }));
    },
    createElementNS(_ns: string, tag: string) {
      return withSelectOptions117(Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: doc }));
    },
    createTextNode(text = '') { return Object.assign(makeNode(3), { ownerDocument: doc, nodeValue: String(text) }); },
    createComment(text = '') { return Object.assign(makeNode(8), { ownerDocument: doc, nodeValue: String(text) }); },
  };
  return doc;
}

async function settleForm117(): Promise<void> {
  for (let round = 0; round < 20; round += 1) await act(async () => { await Promise.resolve(); });
}

describe('Catálogo montado', () => {
  const open = { ramo: vi.fn(), insumo: vi.fn(), seen: vi.fn() };
  beforeEach(() => Object.values(open).forEach((spy) => spy.mockClear()));
  const show = (api: SessionApi, result: CatalogResult | null = null) =>
    mount(() => createElement(CatalogScreen, { api, onOpenRamo: open.ramo, onOpenInsumo: open.insumo, onOpenAccount() {}, result, onResultSeen: open.seen }));

  it('Ramos: la tarjeta dice nombre y precio y abre su ficha; lo archivado espera al final', async () => {
    await show(apiOf(catalogOf([luna, brisa])));
    expect(ui.cards.get('Ramo Luna ficticio')?.price).toBe('$780.00');
    expect(ui.cards.has('Ramo Brisa ficticio')).toBe(false);
    await tap(ui.cards.get('Ramo Luna ficticio'), 'la tarjeta');
    expect(open.ramo).toHaveBeenCalledWith('r-luna', undefined);
    await row('Archivados');
    expect(ui.sheets.has('Ramos archivados')).toBe(true);
    await button('Ofrecer');
    expect(spies.active).toHaveBeenCalledWith(deps, 'model', 'r-brisa', true);
    // Era el único: la hoja se cierra.
    expect(ui.sheets.has('Ramos archivados')).toBe(false);
  });

  it('Flores e insumos: precio por pieza, y buscar encuentra lo que ya no se ofrece o deja crearlo con su nombre', async () => {
    await show(apiOf(catalogOf([luna])));
    await act(async () => { ui.tabs!.onChange('insumos'); });
    await redraw();
    expect(ui.rows.get('Rosa ficticia')?.value).toBe('$100.00');
    expect(ui.rows.has('Tulipán ficticio')).toBe(false);
    await act(async () => { ui.search!.onChangeText('tulip'); });
    await redraw();
    expect(ui.rows.get('Tulipán ficticio')?.meta[0]).toMatch(/^No disponible/);
    await act(async () => { ui.search!.onChangeText('Girasol'); });
    await redraw();
    await tap(ui.create!, 'Crear');
    expect(open.insumo).toHaveBeenCalledWith(null, 'Girasol');
  });

  it('escribir en el buscador devuelve las dos listas al principio', async () => {
    await show(apiOf(catalogOf([luna])));
    await act(async () => { ui.tabs!.onChange('insumos'); });
    await redraw();
    ui.scrolls = [];
    await act(async () => { ui.search!.onChangeText('luna'); });
    expect([...ui.scrolls].sort()).toEqual(['catalog-panel-insumos 0', 'catalog-panel-ramos 0']);
  });

  it('al volver de una ficha: lo corto pasa como aviso con «Deshacer»; lo largo se queda arriba', async () => {
    const undo = vi.fn();
    await show(apiOf(catalogOf([luna])), { text: 'Ramo Luna ya no se ofrece', undo, tab: 'ramos' });
    expect(ui.toasts).toEqual([{ text: 'Ramo Luna ya no se ofrece', onUndo: undo }]);
    expect(open.seen).toHaveBeenCalled();
    await act(async () => root?.unmount());
    ui.toasts = [];
    const long = 'Todavía lo llevan 2 ramos. Revisa sus recetas antes de cotizar.';
    await show(apiOf(catalogOf([luna])), { text: long, tab: 'ramos' });
    expect(ui.toasts).toEqual([]);
    expect(ui.notices.has(long)).toBe(true);
  });

  it('sin cuenta y sin ramos dice dónde está el catálogo; con cuenta, cómo empezar', async () => {
    await show(apiOf(catalogOf([]), { session: { linkedCode: null } }));
    expect(ui.empties.get('Tu catálogo del taller está en tu cuenta')?.action.label).toBe('Entrar con mi cuenta');
    // Con la pantalla vacía hay un solo botón lleno: el de en medio.
    expect(ui.buttons.has('Agregar ramo')).toBe(false);
    await act(async () => root?.unmount());
    await show(apiOf(catalogOf([])));
    expect(ui.empties.has('Aún no hay ramos')).toBe(true);
  });
});

describe('ficha del ramo montada', () => {
  const on = { dirty: vi.fn(), stay: vi.fn(), leave: vi.fn(), created: vi.fn(), gone: vi.fn(), quote: vi.fn() };
  let leaving = false;
  beforeEach(() => {
    leaving = false;
    Object.values(on).forEach((spy) => spy.mockClear());
    spies.model.mockImplementation(async (_deps, id, input) => ({ id: id ?? 'ramo-nuevo', duplicates: [], model: { ...luna, ...input, id: id ?? 'ramo-nuevo' } }) as never);
  });
  const show = (model: ModelRecord | null, api = apiOf(catalogOf(model ? [model] : []))) => mount(() => createElement(RamoScreen, {
    api, model, backLabel: 'Catálogo', onBack() {}, onDirtyChange: on.dirty, leaving, onStay: on.stay, onLeave: on.leave, onCreated: on.created, onGone: on.gone, onQuote: on.quote,
  }));

  it('sin cambios cotiza; cambiar una cantidad en su hoja pasa el botón a «Guardar» y la ficha se queda abierta', async () => {
    await show(luna);
    expect(ui.texts).toContain('$780.00');
    expect(ui.rows.get('Rosa ficticia')?.value).toBe('3 tallos');
    await button('Cotizar este ramo');
    expect(on.quote).toHaveBeenCalledWith(luna);
    await row('Rosa ficticia');
    await act(async () => { ui.steppers.get('Cantidad en tallos')!.onChange(6); });
    await redraw();
    await button('Listo');
    expect(ui.rows.get('Rosa ficticia')?.value).toBe('6 tallos');
    expect(ui.buttons.has('Cotizar este ramo')).toBe(false);
    expect(on.dirty).toHaveBeenLastCalledWith(true);
    await button('Guardar');
    expect(spies.model.mock.calls[0]![1]).toBe('r-luna');
    expect(spies.model.mock.calls[0]![2].recipe[0]).toMatchObject({ materialId: 'm-rosa', qty: '6' });
    expect(ui.toasts.map(({ text }) => text)).toEqual(['Ramo guardado']);
    expect(on.gone).not.toHaveBeenCalled();
  });

  it('un ramo nuevo sin nada escrito no cuenta como cambiado; guardar a medias abre la hoja de lo que falta', async () => {
    await show(null);
    expect(on.dirty).toHaveBeenLastCalledWith(false);
    expect(ui.buttons.get('Guardar')?.disabled).toBe(true);
    await button('Escribir el nombre');
    await write('Nombre del ramo', 'Ramo Sol ficticio');
    await button('Listo');
    await button('Guardar');
    expect(spies.model).not.toHaveBeenCalled();
    expect(ui.sheets.has('Agregar a la receta')).toBe(true);
    await row('Lirio ficticio');
    expect(ui.sheets.has('Lirio ficticio')).toBe(true);
    await button('Listo');
    await button('Guardar');
    expect(spies.model.mock.calls[0]![2]).toMatchObject({ name: 'Ramo Sol ficticio', recipe: [{ materialId: 'm-lirio', qty: '1' }] });
    expect(on.created).toHaveBeenCalledWith('ramo-nuevo');
  });

  it('los tamaños dicen su precio al elegirlos y uno sin nombre no se guarda', async () => {
    await show(luna);
    await button('Agregar tamaño');
    expect(ui.rows.get('Grande')?.value).toBe('$1,170.00');
    await row('Otro');
    await button('Listo');
    await button('Guardar');
    expect(spies.model).not.toHaveBeenCalled();
    expect(ui.fields.get('Nombre')?.error).toBe('Escribe el nombre del tamaño.');
    await write('Nombre', 'Doble');
    await write('Veces la receta', '2');
    expect(ui.fields.get('Precio')?.value).toBe('$1,560.00');
  });

  it('salir con cambios: «Guardar» guarda y sale; si no se pudo guardar, la ficha se queda', async () => {
    await show(luna);
    await button('Cambiar nombre y descripción');
    await write('Nombre del ramo', 'Ramo Luna nuevo');
    await button('Listo');
    leaving = true;
    await redraw();
    expect(ui.sheets.has('¿Guardar los cambios?')).toBe(true);
    spies.model.mockRejectedValueOnce(new Error('Sin espacio'));
    await button('Guardar');
    expect(on.leave).not.toHaveBeenCalled();
    expect(on.stay).toHaveBeenCalled();
    await button('Guardar');
    expect(on.leave).toHaveBeenCalledTimes(1);
  });

  it('⋮ deja de ofrecerlo y vuelve con «Deshacer», sin borrar nada', async () => {
    await show(luna);
    await tap(ui.icons.get('Opciones del ramo'), '⋮');
    await row('Dejar de ofrecerlo');
    expect(spies.active).toHaveBeenCalledWith(deps, 'model', 'r-luna', false);
    const [text, undo] = on.gone.mock.calls[0]!;
    expect(text).toBe('Ramo Luna ficticio ya no se ofrece');
    await act(async () => { undo(); });
    expect(spies.active).toHaveBeenLastCalledWith(deps, 'model', 'r-luna', true);
  });

  it('un renglón cuya flor ya no existe se puede quitar aunque no haya otra que elegir', async () => {
    const orphan: ModelRecord = { ...luna, recipe: [...luna.recipe, { materialId: 'm-borrado', measure: 'unidad', qty: '2', alternatives: [] }] };
    await show(orphan, apiOf(catalogOf([orphan], [rose])));
    await row('Ya no está en tu catálogo');
    expect(ui.sheets.has('Cambiar por otra')).toBe(true);
    await button('Quitar del ramo');
    expect(ui.rows.has('Ya no está en tu catálogo')).toBe(false);
    await button('Guardar');
    expect(spies.model.mock.calls[0]![2].recipe.map(({ materialId }) => materialId)).toEqual(['m-rosa']);
  });

  it('mientras «Ofrecer» se escribe, otro toque no lo repite', async () => {
    let finish: (value: boolean) => void = () => undefined;
    const change = vi.fn(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    await show(brisa, apiOf(catalogOf([brisa]), { change }));
    const offer = [...ui.notices.values()].find((notice) => notice.action?.label === 'Ofrecer')!.action;
    await act(async () => { offer.onPress(); offer.onPress(); });
    await redraw();
    expect(change).toHaveBeenCalledTimes(1);
    expect([...ui.notices.values()].find((notice) => notice.action?.label === 'Ofrecer')!.action.disabled).toBe(true);
    await act(async () => { finish(true); });
    await redraw();
    expect([...ui.notices.values()].find((notice) => notice.action?.label === 'Ofrecer')?.action.disabled ?? false).toBe(false);
  });

  it('la foto se toma, se guarda con la ficha y se puede quitar', async () => {
    const store = new MemoryRecordStore();
    const image = { type: 'image/png', base64: 'aW1hZ2U=' };
    vi.mocked(takePhoto).mockResolvedValueOnce({ image } as never);
    await show(luna, apiOf(catalogOf([luna]), { session: { linkedCode: 'L0', store } }));
    await tap(ui.presses.get('Agregar una foto'), 'la foto');
    expect(['Tomar foto', 'Elegir de tus fotos', 'Quitar la foto'].map((label) => ui.rows.has(label))).toEqual([true, true, false]);
    await row('Tomar foto');
    expect(takePhoto).toHaveBeenLastCalledWith('camera');
    expect(ui.sheets.has('Foto')).toBe(false);
    const key = ui.photo!.key as string;
    // Hasta guardar la ficha, la foto no se escribe en el teléfono.
    expect(await readImage(store, key)).toBeNull();
    await button('Guardar');
    expect(spies.model.mock.calls[0]![2].photoKey).toBe(key);
    expect(await readImage(store, key)).toEqual(image);
    // Otro día: el ramo ya trae su foto.
    await act(async () => root?.unmount());
    const withPhoto = { ...luna, photoKey: key };
    await show(withPhoto, apiOf(catalogOf([withPhoto]), { session: { linkedCode: 'L0', store } }));
    await tap(ui.presses.get('Cambiar la foto'), 'la foto');
    await row('Elegir de tus fotos');
    expect(takePhoto).toHaveBeenLastCalledWith('library');
    await row('Quitar la foto');
    expect(ui.sheets.has('Foto')).toBe(false);
    await button('Guardar');
    expect(spies.model.mock.calls[1]![2].photoKey).toBeNull();
  });

  it('un ramo guardado con todo en orden se abre sin cambios', async () => {
    const full: ModelRecord = { ...luna, description: 'Doce rosas', variants: [{ id: 'v', label: 'Grande', multiplier: '1.5000' }] };
    expect(modelInputOf(full).variants[0]?.multiplier).toBe('1.5000');
    await show(full);
    expect(on.dirty).toHaveBeenLastCalledWith(false);
    expect(ui.rows.get('Grande')).toMatchObject({ value: '$1,170.00', meta: '1.5 veces la receta' });
  });
});

describe('ficha de una flor o un insumo montada', () => {
  const on = { dirty: vi.fn(), stay: vi.fn(), leave: vi.fn(), done: vi.fn() };
  let leaving = false;
  beforeEach(() => {
    leaving = false;
    Object.values(on).forEach((spy) => spy.mockClear());
    spies.material.mockResolvedValue({ id: 'm-rosa', duplicates: [], impact: { priceChanges: 5, seasonalPriceChanges: 0, needsReview: 0 } } as never);
  });
  const show = (material: MaterialRecord | null, initialName = '') => {
    const api = apiOf(catalogOf([luna]));
    return mount(() => createElement(InsumoScreen, { api, material, initialName, backLabel: 'Catálogo', onBack() {}, onDirtyChange: on.dirty, leaving, onStay: on.stay, onLeave: on.leave, onDone: on.done }));
  };

  it('cambiar el precio avisa antes cuántos ramos cambian, y guardar vuelve con el aviso', async () => {
    await show(rose);
    expect(ui.buttons.get('Guardar')?.disabled).toBe(true);
    expect(ui.texts).toContain('Cada tallo te cuesta $100.00');
    await write('Precio del paquete', '360');
    expect(ui.texts).toContain('Al guardar cambia el precio de 1 ramo.');
    await button('Guardar');
    expect(spies.material.mock.calls[0]![2]).toMatchObject({ name: 'Rosa ficticia', packagePriceCents: 36000, unitsPerPackage: 3 });
    expect(on.done).toHaveBeenCalledWith('Cambió el precio de 5 ramos.');
  });

  it('salir con cambios ofrece «Guardar», que guarda y vuelve; si falta un dato, dice cuál', async () => {
    await show(rose);
    await write('Precio del paquete', '');
    leaving = true;
    await redraw();
    expect(ui.buttons.get('Guardar')).toMatchObject({ disabled: true, reason: 'Escribe cuánto cuesta el paquete.' });
    await button('Descartar');
    expect(on.leave).toHaveBeenCalledTimes(1);
    await write('Precio del paquete', '310');
    await button('Guardar');
    expect(on.done).toHaveBeenCalledTimes(1);
  });

  it('si la cuenta rechazó su foto, la ficha abre con el aviso a la vista', async () => {
    const material = { ...rose, photoKey: 'a'.repeat(32) };
    const api = apiOf(catalogOf([luna]), { rejectedPhotoKeys: new Set([material.photoKey]) });
    await mount(() => createElement(InsumoScreen, { api, material, backLabel: 'Catálogo', onBack() {}, onDirtyChange: on.dirty, leaving, onStay: on.stay, onLeave: on.leave, onDone: on.done }));
    expect(ui.notices.has(PHOTO_REJECTED)).toBe(true);
    await act(async () => root?.unmount());
    await show(rose);
    expect(ui.presses.has('Agregar una foto')).toBe(false);
  });

  it('si la foto montada pasa a rechazada, abre «Más detalles» una vez y se puede cerrar', async () => {
    const material = { ...rose, photoKey: 'a'.repeat(32) };
    const rejected = new Set<string>();
    const api = apiOf(catalogOf([luna]), { rejectedPhotoKeys: rejected });
    await mount(() => createElement(InsumoScreen, { api, material, backLabel: 'Catálogo', onBack() {}, onDirtyChange: on.dirty, leaving, onStay: on.stay, onLeave: on.leave, onDone: on.done }));
    expect(ui.rows.has('Más detalles')).toBe(true);
    expect(ui.notices.has(PHOTO_REJECTED)).toBe(false);
    rejected.add(material.photoKey);
    await redraw();
    expect(ui.rows.has('Menos detalles')).toBe(true);
    expect(ui.notices.has(PHOTO_REJECTED)).toBe(true);
    await row('Menos detalles');
    expect(ui.rows.has('Más detalles')).toBe(true);
    expect(ui.notices.has(PHOTO_REJECTED)).toBe(false);
  });

  it('uno nuevo que llega con su nombre ya es algo que guardar; uno vacío, no', async () => {
    await show(null);
    expect(on.dirty).toHaveBeenLastCalledWith(false);
    await act(async () => root?.unmount());
    await show(null, 'Girasol');
    expect(on.dirty).toHaveBeenLastCalledWith(true);
    expect(ui.fields.get('Nombre')?.value).toBe('Girasol');
  });

  it('borrar uno que lleva un ramo no borra: dice cuáles y ofrece dejar de ofrecerlo', async () => {
    spies.removeMaterial.mockResolvedValue({ status: 'in_use', models: ['Ramo Luna ficticio'] } as never);
    await show(rose);
    await act(async () => { await ui.confirms.get('¿Borrar «Rosa ficticia»?')!.onConfirm(); });
    await redraw();
    expect(ui.notices.get('No se puede borrar porque lo llevan estos ramos: Ramo Luna ficticio.')?.action.label).toBe('Dejar de ofrecer');
    expect(on.done).not.toHaveBeenCalled();
  });

  it('dice qué falta, en el orden de la ficha', () => {
    const ok = { name: 'Rosa', price: '300', units: '3', season: '' };
    expect(insumoBlocked(ok)).toBeNull();
    expect(insumoBlocked({ ...ok, name: ' ', price: '' })).toBe('Escribe el nombre para guardarlo.');
    expect(insumoBlocked({ ...ok, units: '0' })).toBe('Escribe cuántas piezas trae el paquete.');
    expect(insumoBlocked({ ...ok, season: 'mucho' })).toBe('Corrige el precio en temporada o déjalo vacío.');
  });
});

describe('Retirar una presentación en la ficha montada (#609)', () => {
  const presentation = {
    id: 'p-caja', label: 'Caja', unit: 'caja', unitsPerPackage: 5, packagePriceCents: 15000, active: true,
  };
  const material = {
    ...rose, id: 'm-rosa', name: 'Rosa ficticia', revision: 7, presentations: [presentation],
  } as unknown as MaterialRecord;
  const originalFingerprint = JSON.stringify([presentation]);
  const binnedFingerprint = JSON.stringify(
    binPresentation([presentation] as never, presentation.id, '2026-12-20T10:00:00.000Z'),
  );
  let formContainer: FormNode117;

  const props117 = (presentationBin: MaterialPresentationBinAccess117) => ({
    items: [material],
    save: vi.fn(async () => undefined),
    back() {},
    purchase() {},
    today: '2026-12-20',
    sheet: null,
    presentationBin,
    original: material,
    close() {},
    done() {},
  });

  async function mountForm117(presentationBin: MaterialPresentationBinAccess117) {
    formContainer = Object.assign(makeNode(1, 'DIV'), { ownerDocument: formDocument117() });
    root = createRoot(formContainer);
    await act(async () => { root?.render(createElement(MaterialForm117, props117(presentationBin))); });
    await settleForm117();
  }

  async function updateForm117(presentationBin: MaterialPresentationBinAccess117) {
    await act(async () => { root?.render(createElement(MaterialForm117, props117(presentationBin))); });
    await settleForm117();
  }

  async function pressForm117(testId: string) {
    const node = formNodesByTestId117(formContainer!, testId)[0];
    if (!node) throw new Error(`No está «${testId}».`);
    await act(async () => { formReactProps117(node)?.onClick?.({ preventDefault() {}, currentTarget: node }); });
    await settleForm117();
  }

  it('no anuncia retirada al encolar: queda pendiente, consume el ACK confirmado y no repite write al actualizar', async () => {
    let queued = false;
    let confirmed = false;
    const change = vi.fn<MaterialPresentationBinPort117['change']>(async () => {
      queued = true;
      return { opId: 'op-1', state: 'binned', fingerprint: binnedFingerprint };
    });
    const read = vi.fn(async (query: MaterialPresentationBinRead117): Promise<MaterialPresentationBinReadResult117> => {
      if (query.opId) {
        return confirmed
          ? { status: 'confirmed', opId: query.opId, canonical: { materialId: 'm-rosa', revision: 8, fingerprint: binnedFingerprint } }
          : { status: 'pending', opId: query.opId, action: 'retire', fingerprint: binnedFingerprint };
      }
      if (queued && !confirmed) {
        return { status: 'pending', opId: 'op-1', action: 'retire', fingerprint: binnedFingerprint };
      }
      return { status: 'none', canonical: { materialId: 'm-rosa', revision: 7, fingerprint: originalFingerprint } };
    });
    const access = () => ({
      can: true, scope: 'w1\u0002u1', local: false, snapshot: queued ? '2' : '1', port: { change, read },
    });
    await mountForm117(access());
    await pressForm117('presentation-retire-0');
    expect(change).toHaveBeenCalledWith({
      materialId: 'm-rosa', presentationId: 'p-caja', action: 'retire',
      expectedRevision: 7, expectedFingerprint: originalFingerprint,
    });
    const pending = formNodesByTestId117(formContainer!, 'presentation-bin-pending')[0];
    expect(pending?.textContent).toContain('Retiro pendiente: «Caja». Te avisaremos cuando quede guardado.');
    expect(formContainer!.textContent).not.toContain('Presentación «Caja» retirada.');
    expect(formDisabled117(formNodesByTestId117(formContainer!, 'presentation-bin-undo')[0])).toBe(true);
    expect(formNodesByTestId117(formContainer!, 'presentation-retired-0')).toHaveLength(0);
    expect(formNodesByTestId117(formContainer!, 'presentation-bin-pending-0')[0]?.textContent).toBe('Retirando…');

    confirmed = true;
    await updateForm117(access());
    expect(formNodesByTestId117(formContainer!, 'presentation-bin-pending')).toHaveLength(0);
    expect(formNodesByTestId117(formContainer!, 'presentation-bin-notice')[0]?.textContent).toContain('Presentación «Caja» retirada.');
    expect(formNodesByTestId117(formContainer!, 'presentation-retired-0')[0]?.textContent).toBe('Retirada');
    expect(formDisabled117(formNodesByTestId117(formContainer!, 'presentation-bin-undo')[0])).toBe(false);
    expect(change).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledWith(expect.objectContaining({
      materialId: 'm-rosa', presentationId: 'p-caja', action: 'retire', opId: 'op-1', fingerprint: binnedFingerprint,
    }));
  });

  it('al rechazar el ACK restaura el visual canónico y el siguiente intento usa la revisión y fingerprint vigentes', async () => {
    const extra = { ...presentation, id: 'p-extra', label: 'Extra' };
    const canonicalFingerprint = JSON.stringify([presentation, extra]);
    let calls = 0;
    const change = vi.fn<MaterialPresentationBinPort117['change']>(async () => {
      calls += 1;
      return { opId: `op-${calls}`, state: 'binned', fingerprint: binnedFingerprint };
    });
    const read = vi.fn(async (query: MaterialPresentationBinRead117): Promise<MaterialPresentationBinReadResult117> => {
      if (query.opId === 'op-1') {
        return {
          status: 'rejected', opId: 'op-1', reason: 'conflict',
          canonical: { materialId: 'm-rosa', revision: 8, fingerprint: canonicalFingerprint },
        };
      }
      if (query.opId) {
        return { status: 'pending', opId: query.opId, action: 'retire', fingerprint: binnedFingerprint };
      }
      return { status: 'none', canonical: { materialId: 'm-rosa', revision: 7, fingerprint: originalFingerprint } };
    });
    const access = {
      can: true, scope: 'w1\u0002u1', local: false, snapshot: '1', port: { change, read },
    };
    await mountForm117(access);
    await pressForm117('presentation-retire-0');
    const conflict = formNodesByTestId117(formContainer!, 'presentation-bin-conflict')[0];
    expect(conflict?.textContent).toContain('La presentación «Caja» no se retiró.');
    expect(conflict?.textContent).toContain('Otra persona cambió la ficha.');
    expect(conflict?.textContent).toContain('Revisa la ficha antes de volver a intentarlo.');
    expect(formNodesByTestId117(formContainer!, 'presentation-bin-pending')).toHaveLength(0);
    expect(formNodesByTestId117(formContainer!, 'presentation-retire-0')).toHaveLength(1);
    expect(formNodesByTestId117(formContainer!, 'presentation-retired-0')).toHaveLength(0);

    await pressForm117('presentation-retire-0');
    expect(change).toHaveBeenCalledTimes(2);
    expect(change).toHaveBeenLastCalledWith({
      materialId: 'm-rosa', presentationId: 'p-caja', action: 'retire',
      expectedRevision: 8, expectedFingerprint: canonicalFingerprint,
    });
  });

  it('sin cuenta local confirma al momento sin esperar lector', async () => {
    const change = vi.fn<MaterialPresentationBinPort117['change']>(async () => ({ opId: 'op-local', state: 'binned', fingerprint: binnedFingerprint }));
    await mountForm117({ can: true, scope: 'local', local: true, port: { change } });
    await pressForm117('presentation-retire-0');
    expect(formNodesByTestId117(formContainer!, 'presentation-bin-notice')[0]?.textContent).toContain('Presentación «Caja» retirada.');
    expect(formNodesByTestId117(formContainer!, 'presentation-retired-0')[0]?.textContent).toBe('Retirada');
    expect(formNodesByTestId117(formContainer!, 'presentation-bin-pending')).toHaveLength(0);
  });
});
