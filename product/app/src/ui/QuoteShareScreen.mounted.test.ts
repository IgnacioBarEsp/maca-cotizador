// Tarjeta de cotización (P-51, QA R2 del #406, m1 y m6): la pantalla montada de verdad (react-dom/client sobre un DOM
// falso) y manejada como la florista: el pie «Enviar», «⋮», la hoja de cancelar y el «Deshacer» de la banda y del
// aviso flotante. Lo escrito va a un almacén real en memoria. Los componentes del sistema son dobles que guardan sus
// props por etiqueta; el aviso flotante es un doble de `useToast` que recuerda lo que muestra. Datos ficticios.
import { act, createElement, useEffect, useRef, useState, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Props = Record<string, any>;
const ui = vi.hoisted(() => {
  const state = {
    notices: [] as Record<string, any>[],
    options: [] as Record<string, any>[],
    sheets: new Map<string, Record<string, any>>(),
    title: null as string | null,
    topBar: null as Record<string, any> | null,
    footer: null as Record<string, any> | null,
    confirm: null as Record<string, any> | null,
    /** El aviso flotante vivo: `show` lo reemplaza y `dismiss` lo quita, como el ToastProvider. */
    toast: null as { text: string; onUndo?: () => void } | null,
    // useBack corre en el cuerpo de la tarjeta, antes que sus hijos: cada render empieza con el registro limpio.
    reset() {
      state.notices = []; state.options = []; state.sheets.clear(); state.topBar = null; state.title = null; state.footer = null; state.confirm = null;
    },
  };
  return state;
});
/** Lo que devuelve la hoja de compartir del teléfono en la próxima vez. */
const shareCtl = vi.hoisted(() => ({ result: 'shared' as string }));

const pass = vi.hoisted(() => ({ children }: { children?: ReactNode }) => children ?? null);

vi.mock('react-native', () => ({
  StyleSheet: { create: <T,>(styles: T) => styles },
  View: pass,
  ScrollView: pass,
  Text: (props: Props) => { if (props.accessibilityRole === 'header') ui.title = props.children; return null; },
  Image: () => null,
  AppState: { addEventListener: () => ({ remove() {} }) },
}));
vi.mock('lucide-react-native', () => ({ Share2: () => null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id-ficticio' }));
vi.mock('../platform/haptics', () => ({ successHaptic() {} }));
vi.mock('../platform/sounds', () => ({ playSound() {} }));
vi.mock('../platform/share', () => ({
  // Android: la hoja no avisa nada; el estado se escribe al volver.
  onShareSheetOpen: () => () => {},
  prepareQuoteImage: async () => ({ share: async () => shareCtl.result, release() {} }),
  shareQuoteText: async () => shareCtl.result,
}));
vi.mock('./useImage', () => ({ useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('./kit', () => ({ useBack: () => { ui.reset(); } }));
vi.mock('./quoteScheme', () => ({ EDITOR_SCHEME: 'dia' }));
vi.mock('./system/tokens', () => ({ spacing: new Proxy({}, { get: () => 8 }) }));
// P-53 (5A): el papel es solo fondo; aquí basta con su contenido.
vi.mock('./system/Paper', async () => { const { createElement, Fragment } = await import('react'); return { Paper: ({ children }: { children?: unknown }) => createElement(Fragment, null, children as never) }; });
vi.mock('./system/SystemProvider', () => ({
  SystemProvider: ({ children }: { children?: ReactNode }) => children ?? null,
  useSystem: () => ({ scheme: 'dia', c: new Proxy({}, { get: () => '#000' }), t: new Proxy({}, { get: () => ({}) }) }),
}));
vi.mock('./system/Toast', () => ({
  TOAST_LIFE_MS: 5000,
  toastCopyFits: (text: string) => text.length <= 44,
  ToastProvider: ({ children }: { children?: ReactNode }) => children ?? null,
  useToast: () => ({
    show: (request: { text: string; onUndo?: () => void }) => { ui.toast = request; },
    dismiss: () => { ui.toast = null; },
  }),
}));
vi.mock('./quoteCardParts', async () => {
  const { useEffect: effect } = await import('react');
  return {
    CardTopBar: (props: Props) => { ui.topBar = props; return null; },
    CardOptions: (props: Props) => { ui.options = props.options; return null; },
    // El documento medido: la imagen se prepara cuando tiene tamaño.
    QuoteDocument: (props: Props) => {
      effect(() => {
        props.documentRef.current = { documento: 'ficticio' };
        props.onLayout({ nativeEvent: { layout: { width: 360, height: 640 } } });
      }, []);
      return null;
    },
  };
});
vi.mock('./system/ActionFooter', () => ({ ActionFooter: (props: Props) => { ui.footer = props; return null; } }));
vi.mock('./system/Button', () => ({ SystemButton: () => null }));
vi.mock('./system/TextField', () => ({ SystemField: () => null }));
vi.mock('./system/BottomSheet', async () => {
  const { createElement: h, Fragment } = await import('react');
  return { SystemSheet: (props: Props) => { ui.sheets.set(props.title, props); return h(Fragment, null, props.children, props.footer); } };
});
vi.mock('./system/ConfirmSheet', () => ({ ConfirmSheet: (props: Props) => { ui.confirm = props; return null; } }));
vi.mock('./system/Notice', () => ({ Notice: (props: Props) => { ui.notices.push(props); return null; } }));

import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, type CatalogDeps } from '../catalog/repository';
import { editDraft, loadQuotes, openScratchQuote, saveClient, saveDraft, type QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { UnlinkedTransport } from '../sync/http-transport';
import { QuoteShareScreen } from './QuoteShareScreen';

const LONG = 'Guardamos la imagen. El texto quedó copiado; pégalo en el chat';

// ── DOM falso mínimo, como OrderWizard.save.test.ts: los dobles no dibujan nodos, solo hace falta que react-dom monte.
function makeNode(nodeType: number, tagName = ''): Record<string, any> {
  const node: Record<string, any> = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument: null, parentNode: null,
    appendChild(child: Record<string, any>) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: Record<string, any>, before: Record<string, any> | null) {
      child.parentNode = node;
      const at = before ? node.childNodes.indexOf(before) : -1;
      if (at >= 0) node.childNodes.splice(at, 0, child); else node.childNodes.push(child);
      return child;
    },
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
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;

beforeAll(async () => {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.document = fakeDoc;
  globals.window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };
  const clientModule: string = 'react-dom/client';
  ({ createRoot } = await import(clientModule));
});
afterAll(() => {
  globals.IS_REACT_ACT_ENVIRONMENT = previous.act;
  globals.document = previous.document;
  globals.window = previous.window;
});
beforeEach(() => {
  ui.toast = null;
  shareCtl.result = 'shared';
  // Las filas de «⋮» cierran la hoja y actúan en el cuadro siguiente.
  vi.stubGlobal('requestAnimationFrame', (task: () => void) => { task(); return 0; });
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// ── Una cotización lista para enviar, guardada de verdad, y la tarjeta montada sobre lo que el almacén tiene.
const base = { seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true, unitsPerPackage: 1 };

async function mount() {
  const store = new MemoryRecordStore();
  let nextId = 0;
  const newId = () => `id-${++nextId}`;
  const deps: CatalogDeps = {
    store,
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author: 'uid-ficticio', now: () => new Date().toISOString(), newId,
  };
  const rose = await saveMaterial(deps, null, { ...base, name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 1000 });
  const catalog = await loadCatalog(deps.store);
  const client = await saveClient(deps, null, { name: 'Lía Ficticia', channel: 'whatsapp', phone: '', notes: '' });
  if (client.status !== 'saved') throw new Error('sin clienta');
  const quote = await saveDraft(deps, editDraft(openScratchQuote(catalog.materials, catalog.factors, [{ materialId: rose.id, qty: '12' }]), { clientId: client.id }));
  const first = await loadQuotes(store);
  const writes: string[] = [];

  // Lo que hace la sesión: escribe en el almacén y vuelve a leer lo que la pantalla recibe.
  function Session() {
    const [book, setBook] = useState(first);
    const live = useRef(true);
    useEffect(() => () => { live.current = false; }, []);
    const api = {
      phase: 'lista', message: '', setMessage() {}, ordersEnabled: true, catalog, conflicts: [], failed: [], session: null,
      quoteData: book, orderData: { orders: [] },
      change: async (task: (deps: CatalogDeps) => Promise<QuoteRecord | null>) => {
        const result = await task(deps);
        const after = await loadQuotes(store);
        writes.push(after.quotes.find((item) => item.id === quote.id)!.status);
        if (live.current) setBook(after);
        return result;
      },
    } as unknown as SessionApi;
    return createElement(QuoteShareScreen, {
      api, quote, description: 'Doce rosas ficticias', photoKey: null, backLabel: 'Cotizaciones',
      onBack() {}, onAdjust() {}, onClient() {}, onUpdated() {}, onVersion() {}, onConvert() {}, onOrder() {},
    });
  }

  const container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await act(async () => { root?.render(createElement(Session)); });
  await settle();
  const stored = async () => (await loadQuotes(store)).quotes.find((item) => item.id === quote.id)!.status;
  return { writes, stored };
}

/** Deja correr lo que quedó pendiente (escrituras en el almacén, la imagen preparada) dentro de `act`. */
async function settle() {
  for (let round = 0; round < 30; round += 1) await act(async () => { await Promise.resolve(); });
}

const title = () => ui.title;
const band = () => ui.notices.find((notice) => notice.testID === 'aviso-aviso') ?? null;
/** Todo «Deshacer» que la florista podría tocar ahora: en la banda o en el aviso flotante. */
const undos = () => [
  ...ui.notices.filter((notice) => notice.action?.label === 'Deshacer').map((notice) => `banda: ${notice.text}`),
  ...(ui.toast?.onUndo ? [`flotante: ${ui.toast.text}`] : []),
];

async function share() {
  expect(ui.footer!.action.label).toBe('Enviar');
  expect(ui.footer!.action.disabled).toBe(false);
  await act(async () => { ui.footer!.action.onPress(); });
  await settle();
}
async function menu(label: string) {
  await act(async () => { ui.topBar!.onMenu(); });
  expect(ui.sheets.get('Acciones de la cotización')!.open).toBe(true);
  const option = ui.options.find((item) => item.label === label);
  if (!option) throw new Error(`No está «${label}» en «⋮». Hay: ${ui.options.map((item) => item.label).join(' | ')}`);
  await act(async () => { option.onPress(); });
  await settle();
}
async function cancelQuote() {
  await menu('Cancelar cotización');
  expect(ui.confirm!.open).toBe(true);
  expect(ui.confirm!.confirmLabel).toBe('Sí, cancelar cotización');
  let done: unknown;
  await act(async () => { done = await ui.confirm!.onConfirm(); });
  await settle();
  expect(done).toBeTruthy();
}

describe('P-51 · «Deshacer» de la tarjeta montada (QA R2 del #406, m1 y m6)', () => {
  it('sin hoja de compartir, el aviso largo va a la banda con «Deshacer»; tocarlo la deja «Lista para enviar»', async () => {
    const { writes, stored } = await mount();
    expect(title()).toBe('Revisa y envía');
    shareCtl.result = 'downloaded-and-copied';
    await share();
    expect(title()).toBe('Esperando respuesta de Lía');
    expect(await stored()).toBe('enviada');
    expect(ui.toast).toBeNull();
    const shown = band();
    expect(shown).toMatchObject({ text: LONG, tone: 'pizarra' });
    expect(shown!.action).toMatchObject({ label: 'Deshacer', accessibilityLabel: `Deshacer: ${LONG}` });

    await act(async () => { shown!.action.onPress(); });
    await settle();
    expect(writes).toEqual(['enviada', 'borrador']);
    expect(await stored()).toBe('borrador');
    expect(title()).toBe('Revisa y envía');
    expect(band()).toBeNull();
  });

  it('a los 5 s la banda conserva el texto pero ya no trae «Deshacer», como el aviso flotante', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await mount();
    shareCtl.result = 'downloaded-and-copied';
    await share();
    expect(band()!.action?.label).toBe('Deshacer');
    await act(async () => { vi.advanceTimersByTime(4900); });
    expect(band()!.action?.label).toBe('Deshacer');
    await act(async () => { vi.advanceTimersByTime(200); });
    expect(band()).toMatchObject({ text: LONG, action: undefined });
    expect(undos()).toEqual([]);
    expect(title()).toBe('Esperando respuesta de Lía');
  });

  it('m6 · compartir con aviso flotante y luego cancelar: ya no queda ningún «Deshacer»', async () => {
    const { stored } = await mount();
    await share();
    expect(title()).toBe('Esperando respuesta de Lía');
    expect(undos()).toEqual(['flotante: Queda esperando respuesta de Lía.']);
    await cancelQuote();
    expect(await stored()).toBe('cancelada');
    expect(title()).toBe('Cancelada');
    expect(undos()).toEqual([]);
  });

  it('m6 · compartir con el aviso en la banda y luego cancelar: la banda pierde «Deshacer»', async () => {
    const { stored } = await mount();
    shareCtl.result = 'downloaded-and-copied';
    await share();
    expect(undos()).toEqual([`banda: ${LONG}`]);
    await cancelQuote();
    expect(await stored()).toBe('cancelada');
    expect(title()).toBe('Cancelada');
    expect(undos()).toEqual([]);
  });

  it('«Ya la mandé» desde «⋮» no ofrece «Deshacer»; compartir sí, y su «Deshacer» la regresa', async () => {
    const first = await mount();
    await menu('Ya la mandé');
    expect(await first.stored()).toBe('enviada');
    expect(title()).toBe('Esperando respuesta de Lía');
    expect(ui.toast).toEqual({ text: 'Le mandaste la cotización a Lía.', onUndo: undefined });
    expect(undos()).toEqual([]);
    await act(async () => root?.unmount());
    root = null;
    ui.toast = null as typeof ui.toast;

    const second = await mount();
    await share();
    expect(ui.toast?.text).toBe('Queda esperando respuesta de Lía.');
    expect(ui.toast?.onUndo).toBeTypeOf('function');
    await act(async () => { ui.toast!.onUndo!(); });
    await settle();
    expect(await second.stored()).toBe('borrador');
    expect(title()).toBe('Revisa y envía');
  });
});
