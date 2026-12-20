import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { PublicTrack117 as PublicTrackData117 } from '../../../shared/src/domain/tracking117';
import type { Fields } from '../../../shared/src/protocol/types';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import { NO_CATALOGO_PERMISSION117, type TrackSetting117 } from '../order/track117';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import {
  PUBLIC_TRACK_CSS117,
  PublicTrack117,
  TRACK_ACCESS_KEY117,
  TRACK_API117,
  TRACK_NETWORK117,
  TRACK_NOT_FOUND117,
  TRACK_REFRESH_MS117,
  TRACK_TOO_MANY117,
  TrackCard117,
  type PublicTrackProps117,
  clearTrackAccessFromUrl117,
  readPublicTrack117,
  readTrackHash117,
  trackDate117,
} from './PublicTrack117.web';
import { TrackOrder117 } from './TrackOrder117.web';
import { TrackSettings117, type TrackSettingsProps117 } from './TrackSettings117.web';
import { WorkshopSettings117 } from './WorkshopSettings117.web';
import { trackStyle117 } from './trackStyle117';

type NodeT = Record<string, any>;

function makeNode(nodeType: number, tagName = ''): NodeT {
  const node: NodeT = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: null, parentNode: null, attributes: {}, nodeValue: nodeType === 3 ? '' : null,
    get textContent(): string {
      if (node.nodeType === 3) return String(node.nodeValue ?? '');
      return node.childNodes.map((child: NodeT) => child.textContent).join('');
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
    appendChild(child: NodeT) { child.parentNode = node; node.childNodes.push(child); return child; },
    insertBefore(child: NodeT, before: NodeT | null) {
      child.parentNode = node;
      const at = before ? node.childNodes.indexOf(before) : -1;
      if (at >= 0) node.childNodes.splice(at, 0, child); else node.childNodes.push(child);
      return child;
    },
    removeChild(child: NodeT) {
      const at = node.childNodes.indexOf(child);
      if (at >= 0) node.childNodes.splice(at, 1);
      child.parentNode = null;
      return child;
    },
    addEventListener() {}, removeEventListener() {},
    setAttribute(name: string, value: unknown) { node.attributes[name] = String(value); node[name] = value; },
    getAttribute(name: string) { return node.attributes[name] ?? null; },
    removeAttribute(name: string) { delete node.attributes[name]; delete node[name]; },
    querySelector() { return null; },
    focus() { if (node.ownerDocument) node.ownerDocument.activeElement = node; }, scrollIntoView() {},
  };
  return node;
}

const fakeDoc: NodeT = {
  nodeType: 9, activeElement: null, addEventListener() {}, removeEventListener() {},
  // `<select>` lee `options` al fijar su valor.
  createElement: (tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }, tag === 'select' ? { options: [] } : {}),
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: (text = '') => Object.assign(makeNode(3), { ownerDocument: fakeDoc, nodeValue: String(text) }),
  createComment: (text = '') => Object.assign(makeNode(8), { ownerDocument: fakeDoc, nodeValue: String(text) }),
};

const globals = globalThis as Record<string, unknown>;
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window, sessionStorage: globals.sessionStorage };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;
let container: NodeT;

beforeAll(async () => {
  const clientModule: string = 'react-dom/client';
  ({ createRoot } = await import(clientModule));
});

afterAll(() => {
  globals.IS_REACT_ACT_ENVIRONMENT = previous.act;
  globals.document = previous.document;
  globals.window = previous.window;
  if (previous.sessionStorage === undefined) delete globals.sessionStorage;
  else globals.sessionStorage = previous.sessionStorage;
});

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
  globals.document = previous.document;
  globals.window = previous.window;
  globals.IS_REACT_ACT_ENVIRONMENT = previous.act;
  if (previous.sessionStorage === undefined) delete globals.sessionStorage;
  else globals.sessionStorage = previous.sessionStorage;
});

async function mount(element: ReactNode): Promise<NodeT> {
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  globals.document = fakeDoc;
  globals.window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };
  container = fakeDoc.createElement('div');
  root = createRoot(container);
  await act(async () => root?.render(element));
  await settle();
  return container;
}

const settle = async () => {
  for (let round = 0; round < 20; round += 1) await act(async () => { await Promise.resolve(); });
};

function walk(node: NodeT, visit: (node: NodeT) => void): void {
  visit(node);
  for (const child of node.childNodes) walk(child, visit);
}

function reactProps(node: NodeT): Record<string, any> | null {
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  return key ? node[key] as Record<string, any> : null;
}

function byTestId(id: string): NodeT | null {
  let found: NodeT | null = null;
  walk(container, (node) => {
    if (!found && node.nodeType === 1 && reactProps(node)?.['data-testid'] === id) found = node;
  });
  return found;
}

async function click(id: string): Promise<void> {
  const node = byTestId(id);
  if (!node) throw new Error(`sin ${id}`);
  await act(async () => reactProps(node)?.onClick?.({ preventDefault() {} }));
  await settle();
}

async function toggle(id: string, checked: boolean): Promise<void> {
  const node = byTestId(id);
  if (!node) throw new Error(`sin ${id}`);
  await act(async () => reactProps(node)?.onChange?.({ target: { checked } }));
  await settle();
}

async function fill(id: string, value: string): Promise<void> {
  const node = byTestId(id);
  if (!node) throw new Error(`sin ${id}`);
  await act(async () => reactProps(node)?.onChange?.({ target: { value } }));
  await settle();
}

async function submit(): Promise<void> {
  let form: NodeT | null = null;
  walk(container, (node) => {
    if (!form && node.nodeType === 1 && node.tagName === 'FORM') form = node;
  });
  if (!form) throw new Error('sin formulario');
  await act(async () => reactProps(form!)?.onSubmit?.({ preventDefault() {} }));
  await settle();
}

const PHOTO = 'c'.repeat(32);
const CODE = 'BCDFGHJKMN';

function order(folio: string, fields: Record<string, unknown> = {}, state: OrderRecord['state'] = 'confirmado'): OrderRecord {
  return {
    id: `id-${folio}`, quoteId: 'q', clientId: null, modelId: null, origin: 'propio', state, folio, folioReview: false,
    description: 'Ramo ficticio', totalCents: 100000, itemsCents: 100000, shippingCents: 0, modality: 'envio',
    deliveryDate: '2026-12-20', shiftId: null, deliveryTime: null, createdAt: '2026-12-01T10:00:00.000Z', createdBy: 'u',
    pending: false, practice: false, lines: [], stateHistory: [],
    fields: { folio, state, modality: 'envio', deliveryDate: '2026-12-20', description: 'Ramo ficticio', ...fields },
  } as OrderRecord;
}

function settingsProps(overrides: Partial<TrackSettingsProps117> = {}): TrackSettingsProps117 {
  const base: TrackSetting117 = { on: false, recipientDays: 30, revision: 4 };
  return {
    canEditSetting: true,
    canEditOrders: true,
    orders: [
      order('D3-0142'),
      order('D3-0150', { track117: JSON.stringify({ on: true, photoKey: PHOTO }), trackCode117: CODE }),
      order('D3-0100', { deliveredAt: '2026-10-01T10:00:00.000Z' }, 'entregado'),
    ],
    now: () => new Date('2026-12-18T12:00:00.000Z'),
    load: vi.fn(async () => base),
    saveNew: vi.fn(async (_base: TrackSetting117, on: boolean) => ({ ...base, on, revision: 5 })),
    saveOrder: vi.fn(async () => undefined),
    openOrder: vi.fn(),
    openTracker: vi.fn(),
    back: vi.fn(),
    ...overrides,
  };
}

const sample: PublicTrackData117 = {
  brand: "MACA D'tallitos florales",
  folio: 'D3-0150',
  description: 'Ramo ficticio',
  stage: 'En preparación',
  steps: [
    { label: 'Apartado', status: 'hecho' },
    { label: 'En preparación', status: 'ahora' },
    { label: 'En camino', status: 'pendiente' },
    { label: 'Entregado', status: 'pendiente' },
  ],
  modality: 'Envío',
  date: '2026-12-20',
  shift: 'Mañana',
  photo: false,
};

describe('Ajustes del taller › Seguimiento de pedidos (v1.17)', () => {
  it('replica la sección de v1.17 en su orden y con su pantalla registrada', () => {
    const html = renderToStaticMarkup(createElement(TrackSettings117, settingsProps()));
    expect(html).toContain('data-workshop-screen="TrackSettings117"');
    const order117 = [
      '<h2 id="track560-title">Seguimiento de pedidos</h2>',
      'Activar en pedidos nuevos',
      'Quien tenga el enlace y el folio verá el avance y la foto elegida. Activa cada pedido anterior por separado.',
      'Folio de un pedido anterior',
      'aria-live="polite"',
      'Abrir consulta de folio',
    ].map((text) => html.indexOf(text));
    expect(order117.every((at) => at >= 0)).toBe(true);
    expect([...order117].sort((a, b) => a - b)).toEqual(order117);
    expect(html).toContain('role="switch"');
    expect(html).toContain('placeholder="Ej. D3-0142"');
    expect(html).toContain('maxLength="36"');
  });

  it('el campo de folio usa borde y foco aprobados con contraste >= 3 en Día y Noche', () => {
    const css = trackStyle117;
    expect(css).toContain('border:1px solid #788c96');
    expect(css).toContain('outline:3px solid #805411');
    expect(css).toContain('border-color:#90a2aa');
    expect(css).toContain('outline-color:#efc17b');
    const channel = (value: number) => {
      const v = value / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const lum = (hex: string) => {
      const r = channel(parseInt(hex.slice(1, 3), 16));
      const g = channel(parseInt(hex.slice(3, 5), 16));
      const b = channel(parseInt(hex.slice(5, 7), 16));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => {
      const first = lum(a);
      const second = lum(b);
      const hi = Math.max(first, second);
      const lo = Math.min(first, second);
      return (hi + 0.05) / (lo + 0.05);
    };
    expect(contrast('#788c96', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#805411', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#90a2aa', '#1d2c38')).toBeGreaterThanOrEqual(3);
    expect(contrast('#efc17b', '#1d2c38')).toBeGreaterThanOrEqual(3);
  });

  it('el resultado del folio dice lo mismo que v1.17', () => {
    const missing = renderToStaticMarkup(createElement(TrackSettings117, settingsProps({ initialSearch: 'D3-9999' })));
    expect(missing).toContain('Escribe el folio completo tal como aparece en Agenda.');
    const found = renderToStaticMarkup(createElement(TrackSettings117, settingsProps({ initialSearch: 'd3-0142' })));
    expect(found).toContain('<b>D3-0142</b> · Apartado');
    expect(found).toContain('Activar para D3-0142');
    expect(found).toContain('Ver pedido y elegir foto');
    expect(found).not.toContain('Ver seguimiento de');
    const on = renderToStaticMarkup(createElement(TrackSettings117, settingsProps({ initialSearch: 'D3-0150' })));
    expect(on).toContain('Ver seguimiento de D3-0150');
    const ended = renderToStaticMarkup(createElement(TrackSettings117, settingsProps({ initialSearch: 'D3-0100' })));
    expect(ended).toContain('El plazo de seguimiento terminó. Ya no se puede activar.');
    expect(ended).not.toContain('Activar para D3-0100');
  });

  it('enciende «Activar en pedidos nuevos» y explica el permiso que falta', async () => {
    const props = settingsProps();
    await mount(createElement(TrackSettings117, props));
    await toggle('track-new', true);
    expect(props.saveNew).toHaveBeenCalledWith({ on: false, recipientDays: 30, revision: 4 }, true);
    expect(reactProps(byTestId('track-new')!)?.checked).toBe(true);
    await act(async () => root?.unmount());
    root = null;

    const denied = settingsProps({ canEditSetting: false });
    await mount(createElement(TrackSettings117, denied));
    await toggle('track-new', true);
    expect(denied.saveNew).not.toHaveBeenCalled();
    expect(container.textContent).toContain(NO_CATALOGO_PERMISSION117);
  });

  it('apagar un pedido pide confirmar; «Cancelar» lo deja encendido', async () => {
    const props = settingsProps({ initialSearch: 'D3-0150' });
    await mount(createElement(TrackSettings117, props));
    await toggle('track-existing', false);
    expect(container.textContent).toContain('¿Desactivar el seguimiento de D3-0150? El enlace que compartiste dejará de abrir.');
    expect(props.saveOrder).not.toHaveBeenCalled();
    await click('track-off-keep');
    expect(byTestId('track-off-confirm')).toBeNull();
    expect(props.saveOrder).not.toHaveBeenCalled();
    await toggle('track-existing', false);
    await click('track-off-confirm');
    expect(props.saveOrder).toHaveBeenCalledWith(props.orders[1], { on: false, photoKey: PHOTO });
  });

  it('encender un pedido anterior conserva su foto si la tenía y no pone el ramo si ya eligió «Sin foto»; sin permiso no escribe', async () => {
    const props = settingsProps({ initialSearch: 'D3-0142' });
    await mount(createElement(TrackSettings117, props));
    await toggle('track-existing', true);
    expect(props.saveOrder).toHaveBeenCalledWith(props.orders[0], { on: true });
    await click('track-order');
    expect(props.openOrder).toHaveBeenCalledWith('id-D3-0142');
    await click('track-lookup');
    expect(props.openTracker).toHaveBeenCalledWith(null, null);
    await act(async () => root?.unmount());
    root = null;

    const withPhoto = order('D3-0160', { track117: JSON.stringify({ on: false, photoKey: PHOTO }) });
    const keeps = settingsProps({ initialSearch: 'D3-0160', orders: [withPhoto] });
    await mount(createElement(TrackSettings117, keeps));
    await toggle('track-existing', true);
    expect(keeps.saveOrder).toHaveBeenCalledWith(withPhoto, { on: true, photoKey: PHOTO });
    await act(async () => root?.unmount());
    root = null;

    const denied = settingsProps({ initialSearch: 'D3-0142', canEditOrders: false });
    await mount(createElement(TrackSettings117, denied));
    await toggle('track-existing', true);
    expect(denied.saveOrder).not.toHaveBeenCalled();
    expect(container.textContent).toContain(NO_PEDIDOS_PERMISSION117);
  });

  it('se integra como sección en Ajustes del taller entre Compras y Reglas, sin pantalla alternativa', () => {
    const track = settingsProps();
    const html = renderToStaticMarkup(createElement(WorkshopSettings117, {
      admin: false,
      canCatalog: true,
      back: () => undefined,
      appearance: 'dia',
      onAppearance: () => undefined,
      allowGuest: false,
      guestAccess: false,
      onGuestAccess: () => undefined,
      lists: { models: 0, stock: 0, clients: 0 },
      onBatch: () => undefined,
      onRecoverBatch: () => undefined,
      shelfMode: 'Al entregar',
      onShelfMode: () => undefined,
      onStock: () => undefined,
      onRules: () => undefined,
      onPreferences: () => undefined,
      track,
    } as unknown as Parameters<typeof WorkshopSettings117>[0]));
    const compras = html.indexOf('<h2>Compras</h2>');
    const seguimiento = html.indexOf('Seguimiento de pedidos');
    const reglas = html.indexOf('Reglas y precios');
    expect(compras).toBeGreaterThanOrEqual(0);
    expect(seguimiento).toBeGreaterThan(compras);
    expect(reglas).toBeGreaterThan(seguimiento);
    expect(html).toContain('data-embedded="true"');
    expect(html).not.toContain('data-testid="track-back"');
    expect(html.match(/Ajustes del taller/g)?.length).toBe(1);
  });
});

function ordersProps(
  fields: Record<string, unknown>,
  mutate = vi.fn(async () => true),
  options: { modelDeleted?: boolean; quote?: Fields | null } = {},
): { props: OrdersProps117; item: AgendaItem117; mutate: typeof mutate } {
  const record = order('D3-0150', fields);
  const store = {
    getRecord: vi.fn(async (entity: string) => (entity === 'setting'
      ? { entity: 'setting', id: 'workshop', fields: { retentionRecipientDays: 30, shifts: '[]' }, revision: 1, deleted: false }
      : entity === 'model'
        ? { entity: 'model', id: 'm', fields: { photoKey: PHOTO }, revision: 1, deleted: options.modelDeleted === true }
        : entity === 'quote' && options.quote
          ? { entity: 'quote', id: 'q', fields: options.quote, revision: 1, deleted: false }
          : null)),
    listRecords: vi.fn(async () => []),
  };
  const props = {
    port: { deps: { store } },
    photos: { preview: vi.fn(async () => null) },
    mutate,
    canWrite: () => true,
  } as unknown as OrdersProps117;
  const item = { order: { ...record, modelId: 'm', fields: { ...record.fields, modelId: 'm' } } } as unknown as AgendaItem117;
  return { props, item, mutate };
}

describe('el pedido › Seguimiento (v1.17)', () => {
  it('muestra el bloque de v1.17 con la foto del ramo y copia el enlace', async () => {
    const { props, item } = ordersProps({ track117: JSON.stringify({ on: true, photoKey: PHOTO }), trackCode117: CODE });
    await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined, initialOpen: true }));
    const text = container.textContent;
    expect(text).toContain('Seguimiento · Activo');
    expect(text).toContain('Activar para este pedido');
    expect(text).toContain('Foto que verá tu cliente');
    expect(text).toContain('Quien tenga el enlace y el folio verá el avance y la foto que elijas.');
    expect(text).toContain('Ver como cliente');
    expect(text).toContain('Copiar enlace');
    expect(text).not.toContain('Foto adjunta');
    expect(reactProps(byTestId('track-order-block')!)?.open).toBe(true);

    const writeText = vi.fn(async () => undefined);
    const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText } } });
    try {
      await click('track-order-copy');
    } finally {
      if (nav) Object.defineProperty(globalThis, 'navigator', nav);
    }
    expect(writeText).toHaveBeenCalledWith(`/seguimiento#acceso=${CODE}`);
    expect(container.textContent).toContain('Enlace copiado · Comparte también el folio');

    await click('track-order-preview');
    expect(container.textContent).toContain('¿Cómo va tu ramo?');
    expect(container.textContent).not.toContain('En vivo');
    expect(reactProps(byTestId('track-order-dialog')!)?.style?.borderRadius).toBe(24);
    expect(reactProps(byTestId('track-order-close')!)?.style?.borderRadius).toBe(4);
    expect(trackStyle117).toContain('.track560pub input:not([hidden]){\n  border-radius:4px;\n}');
    expect(trackStyle117).toContain('.track560pub .btn:not([hidden]){\n  border-radius:4px;\n}');
  });

  it('al cerrar «Ver como cliente» con Escape devuelve el foco a su botón', async () => {
    fakeDoc.activeElement = null;
    const { props, item } = ordersProps({ track117: JSON.stringify({ on: true }), trackCode117: CODE });
    await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined, initialOpen: true }));
    const trigger = byTestId('track-order-preview')!;
    await click('track-order-preview');
    const dialog = byTestId('track-order-dialog')!;
    fakeDoc.activeElement = dialog;
    await act(async () => reactProps(dialog)?.onCancel?.({ preventDefault() {} }));
    await settle();
    expect(byTestId('track-order-dialog')).toBeNull();
    expect(fakeDoc.activeElement).toBe(trigger);
  });

  it('al cerrar «Ver como cliente» con Listo devuelve el foco a su botón', async () => {
    fakeDoc.activeElement = null;
    const { props, item } = ordersProps({ track117: JSON.stringify({ on: true }), trackCode117: CODE });
    await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined, initialOpen: true }));
    const trigger = byTestId('track-order-preview')!;
    await click('track-order-preview');
    const close = byTestId('track-order-close')!;
    fakeDoc.activeElement = close;
    await click('track-order-close');
    expect(byTestId('track-order-dialog')).toBeNull();
    expect(fakeDoc.activeElement).toBe(trigger);
  });

  it('no devuelve el foco al trigger si cambia el taller o el bloque se desmonta', async () => {
    fakeDoc.activeElement = null;
    const { props, item } = ordersProps({ track117: JSON.stringify({ on: true }), trackCode117: CODE });
    const taller = (workshop: string) => ({ ...props, ctx: { data: { workshop } } } as unknown as OrdersProps117);
    await mount(createElement(TrackOrder117, { props: taller('taller-a'), item, refresh: () => undefined, initialOpen: true }));
    const trigger = byTestId('track-order-preview')!;
    await click('track-order-preview');
    const focusSpy = vi.spyOn(trigger, 'focus');
    await act(async () => {
      root?.render(createElement(TrackOrder117, { props: taller('taller-b'), item, refresh: () => undefined, initialOpen: true }));
    });
    await settle();
    const close = byTestId('track-order-close')!;
    fakeDoc.activeElement = close;
    await click('track-order-close');
    expect(byTestId('track-order-dialog')).toBeNull();
    expect(focusSpy).not.toHaveBeenCalled();
    expect(fakeDoc.activeElement).not.toBe(trigger);

    await click('track-order-preview');
    const triggerAgain = byTestId('track-order-preview')!;
    const focusSpyAgain = vi.spyOn(triggerAgain, 'focus');
    await act(async () => root?.unmount());
    root = null;
    expect(focusSpyAgain).not.toHaveBeenCalled();
  });

  it('sin «Gestionar pedidos y pagos» no ofrece seleccionar foto ni copiar enlace, y no escribe', async () => {
    const { props, item, mutate } = ordersProps({ track117: JSON.stringify({ on: true, photoKey: PHOTO }), trackCode117: CODE });
    props.canWrite = (permission: string | null) => permission !== 'pedidos';
    await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined, initialOpen: true }));
    expect(byTestId('track-order-photo')).toBeNull();
    expect(byTestId('track-order-copy')).toBeNull();
    expect(container.textContent).not.toContain('Copiar enlace');
    expect(container.textContent).toContain('Foto que verá tu cliente');
    await toggle('track-order-switch', false);
    expect(container.textContent).toContain(NO_PEDIDOS_PERMISSION117);
    expect(mutate).not.toHaveBeenCalled();
    await click('track-order-preview');
    expect(container.textContent).not.toContain('En vivo');
  });

  it('apagar pide confirmar y escribe con el permiso de pedidos', async () => {
    const { props, item, mutate } = ordersProps({ track117: JSON.stringify({ on: true }), trackCode117: CODE });
    await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined }));
    await toggle('track-order-switch', false);
    expect(container.textContent).toContain('¿Desactivar el seguimiento de D3-0150?');
    expect(mutate).not.toHaveBeenCalled();
    await click('track-order-keep');
    expect(mutate).not.toHaveBeenCalled();
    await toggle('track-order-switch', false);
    await click('track-order-off');
    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('apagado dice «Desactivado» y no ofrece copiar; sin código avisa que el enlace llega después', async () => {
    const off = ordersProps({});
    await mount(createElement(TrackOrder117, { props: off.props, item: off.item, refresh: () => undefined }));
    expect(container.textContent).toContain('Seguimiento · Desactivado');
    expect(container.textContent).toContain('Puedes probar la vista sin compartir el pedido.');
    expect(byTestId('track-order-copy')).toBeNull();
    await act(async () => root?.unmount());
    root = null;

    const pending = ordersProps({ track117: JSON.stringify({ on: true }) });
    await mount(createElement(TrackOrder117, { props: pending.props, item: pending.item, refresh: () => undefined }));
    expect(byTestId('track-order-copy')).toBeNull();
    expect(container.textContent).toContain('El enlace estará listo cuando el pedido llegue al taller.');
  });

  it('un pedido vencido no muestra el bloque', async () => {
    const { props, item } = ordersProps({ anonymizedAt: '2026-12-01T10:00:00.000Z' });
    await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined }));
    expect(byTestId('track-order-block')).toBeNull();
  });

  it('revisa la foto permitida en cada render: un ramo borrado ya no se publica', async () => {
    const { props, item } = ordersProps(
      { track117: JSON.stringify({ on: true, photoKey: PHOTO }), trackCode117: CODE },
      vi.fn(async () => true),
      { modelDeleted: true },
    );
    await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined, initialOpen: true }));
    expect(container.textContent).toContain('Este ramo no tiene foto.');
    expect(container.textContent).not.toContain('Foto que verá tu cliente');
  });

  it('conserva la foto compartida si sigue permitida aunque no sea la preferida', async () => {
    const { props, item } = ordersProps(
      { track117: JSON.stringify({ on: true, photoKey: 'd'.repeat(32) }), trackCode117: CODE, quoteId: 'q' },
      vi.fn(async () => true),
      { quote: { shareImage: true, sharePhotoKey: 'd'.repeat(32), imageKeys: JSON.stringify([]) } },
    );
    await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined, initialOpen: true }));
    expect(container.textContent).toContain('Foto que verá tu cliente');
    const select = byTestId('track-order-photo');
    expect(reactProps(select!)?.value).toBe('Foto del ramo');
  });

  it('no relee la base local en cada render: solo cuando cambian el pedido o el ramo', async () => {
    const { props, item } = ordersProps({ track117: JSON.stringify({ on: true, photoKey: PHOTO }), trackCode117: CODE });
    const listRecords = props.port.deps.store.listRecords as unknown as ReturnType<typeof vi.fn>;
    await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined, initialOpen: true }));
    expect(listRecords).toHaveBeenCalledTimes(1);
    await act(async () => {
      root?.render(createElement(TrackOrder117, { props, item, refresh: () => undefined, initialOpen: true }));
    });
    await settle();
    expect(listRecords).toHaveBeenCalledTimes(1);
    const changedItem = {
      ...item,
      order: { ...item.order, fields: { ...item.order.fields, modelId: 'otro-ramo' } },
    } as AgendaItem117;
    await act(async () => {
      root?.render(createElement(TrackOrder117, { props, item: changedItem, refresh: () => undefined, initialOpen: true }));
    });
    await settle();
    expect(listRecords).toHaveBeenCalledTimes(2);
  });

  it('al volver a encender conserva «Sin foto» y la foto elegida, sin poner la del ramo', async () => {
    const capture = async (fields: Record<string, unknown>): Promise<string | undefined> => {
      const { props, item } = ordersProps(fields);
      const written: string[] = [];
      props.mutate = vi.fn(async (work: (deps: unknown, live?: () => boolean) => Promise<unknown>) => {
        await work({
          ...props.port.deps,
          engine: {
            update: async (_entity: string, _id: string, patch: { track117?: string }) => {
              if (patch.track117 !== undefined) written.push(patch.track117);
            },
          },
        }, () => true);
        return true;
      }) as unknown as OrdersProps117['mutate'];
      await mount(createElement(TrackOrder117, { props, item, refresh: () => undefined }));
      await toggle('track-order-switch', true);
      await act(async () => root?.unmount());
      root = null;
      return written.at(-1);
    };
    expect(await capture({ track117: '{"on":false}' })).toBe('{"on":true}');
    expect(await capture({ track117: JSON.stringify({ on: false, photoKey: PHOTO }) })).toBe(`{"on":true,"photoKey":"${PHOTO}"}`);
  });
});

function response(status: number, body: unknown = null): Response {
  return { status, ok: status >= 200 && status < 300, json: async () => body, blob: async () => new Blob(['x']) } as unknown as Response;
}

describe('¿Cómo va tu ramo? (página pública)', () => {
  it('dibuja los textos de v1.17 y se registra como pantalla', () => {
    const html = renderToStaticMarkup(createElement(PublicTrack117 as (props: PublicTrackProps117) => ReactNode, { hash: '' }));
    expect(html).toContain('data-workshop-screen="PublicTrack117"');
    expect(html).toContain('¿Cómo va tu ramo?');
    expect(html).toContain('Folio de cotización o pedido');
    expect(html).toContain('Escribe el folio que aparece en tu tarjeta.');
    expect(html).toContain('Ver mi pedido');
    expect(html).toContain('Tu ramo · MACA');
  });

  it('la tarjeta muestra marca, folio, follaje sin foto, etapa, pasos, entrega, fecha y turno, sin dinero', () => {
    const html = renderToStaticMarkup(createElement(TrackCard117, { data: sample, photoUrl: null }));
    expect(html).toContain('En vivo');
    expect(html).toContain("MACA D&#x27;tallitos florales");
    expect(html).toContain('Pedido D3-0150');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('data-testid="track-fallback"');
    expect(html).toContain('<small class="now">Ahora</small>');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('class="past"');
    expect(html).toContain('class="upcoming"');
    expect(html).toContain('Envío');
    expect(html).toContain('domingo 20 de diciembre de 2026');
    expect(html).toContain('Mañana');
    expect(html).not.toMatch(/\$|MXN|centavos/);
  });

  it('el CSS aprobado mantiene bordes y foco con contraste >= 3', () => {
    const css = PUBLIC_TRACK_CSS117;
    expect(css).toContain('border:1px solid #788c96');
    expect(css).toContain('outline:3px solid var(--gold)');
    expect(css).toContain('--gold:#805411');
    const channel = (value: number) => {
      const v = value / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const lum = (hex: string) => {
      const r = channel(parseInt(hex.slice(1, 3), 16));
      const g = channel(parseInt(hex.slice(3, 5), 16));
      const b = channel(parseInt(hex.slice(5, 7), 16));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => {
      const first = lum(a);
      const second = lum(b);
      const hi = Math.max(first, second);
      const lo = Math.min(first, second);
      return (hi + 0.05) / (lo + 0.05);
    };
    expect(contrast('#788c96', '#fffdf8')).toBeGreaterThanOrEqual(3);
    expect(contrast('#805411', '#fffdf8')).toBeGreaterThanOrEqual(3);
    expect(contrast('#90a2aa', '#1c2c38')).toBeGreaterThanOrEqual(3);
    expect(contrast('#efc17b', '#16232d')).toBeGreaterThanOrEqual(3);
  });

  it('al primer resultado enfoca el encabezado del folio, anuncia la etapa y muestra En vivo', async () => {
    const fetcher = vi.fn(async () => response(200, sample));
    await mount(createElement(PublicTrack117 as (props: PublicTrackProps117) => ReactNode, { hash: `#acceso=${CODE}&folio=D3-0150`, fetcher: fetcher as unknown as typeof fetch }));
    const heading = byTestId('track-folio-heading');
    expect(heading).not.toBeNull();
    expect(heading?.getAttribute('tabindex')).toBe('-1');
    expect(heading?.textContent).toContain('D3-0150');
    expect(fakeDoc.activeElement).toBe(heading);
    expect(container.textContent).toContain("MACA D'tallitos florales");
    expect(byTestId('track-fallback')).not.toBeNull();
    expect(byTestId('track-announce')?.textContent).toBe('Pedido D3-0150 · En preparación');
    expect(container.textContent).toContain('En vivo');
  });

  it('refresca ligero con la pestaña activa, solo anuncia si cambia y se detiene al salir', async () => {
    vi.useFakeTimers();
    try {
      let payload: PublicTrackData117 = { ...sample };
      const fetcher = vi.fn(async () => response(200, payload));
      await mount(createElement(PublicTrack117 as (props: PublicTrackProps117) => ReactNode, { hash: `#acceso=${CODE}&folio=D3-0150`, fetcher: fetcher as unknown as typeof fetch }));
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(byTestId('track-announce')?.textContent).toBe('Pedido D3-0150 · En preparación');

      await act(async () => { vi.advanceTimersByTime(TRACK_REFRESH_MS117); });
      await settle();
      expect(fetcher).toHaveBeenCalledTimes(2);
      const [, initRefresh] = fetcher.mock.calls[1] as unknown as [string, RequestInit];
      expect(JSON.parse(String(initRefresh.body))).toEqual({ folio: 'D3-0150', code: CODE });
      expect(byTestId('track-announce')?.textContent).toBe('Pedido D3-0150 · En preparación');

      payload = {
        ...sample,
        stage: 'Listo',
        steps: sample.steps.map((step, index) => ({ ...step, status: index < 2 ? 'hecho' : index === 2 ? 'ahora' : 'pendiente' })),
      };
      await act(async () => { vi.advanceTimersByTime(TRACK_REFRESH_MS117); });
      await settle();
      expect(fetcher).toHaveBeenCalledTimes(3);
      expect(byTestId('track-stage')?.textContent).toBe('Listo');
      expect(byTestId('track-announce')?.textContent).toBe('Pedido D3-0150 · Listo');

      fakeDoc.hidden = true;
      await act(async () => { vi.advanceTimersByTime(TRACK_REFRESH_MS117 * 2); });
      await settle();
      expect(fetcher).toHaveBeenCalledTimes(3);
      fakeDoc.hidden = false;
      await act(async () => { vi.advanceTimersByTime(TRACK_REFRESH_MS117); });
      await settle();
      expect(fetcher).toHaveBeenCalledTimes(4);

      await act(async () => root?.unmount());
      root = null;
      await act(async () => { vi.advanceTimersByTime(TRACK_REFRESH_MS117 * 2); });
      await settle();
      expect(fetcher).toHaveBeenCalledTimes(4);
    } finally {
      delete fakeDoc.hidden;
      vi.useRealTimers();
    }
  });

  it('cancela el refresco en vuelo al cambiar de consulta y no pinta datos viejos', async () => {
    vi.useFakeTimers();
    try {
      let calls = 0;
      const pending: { resolve: ((value: Response) => void) | null } = { resolve: null };
      const signals: (AbortSignal | undefined)[] = [];
      const fetcher = vi.fn((_url: string, init?: RequestInit) => {
        calls += 1;
        signals.push(init?.signal ?? undefined);
        if (calls === 1) return Promise.resolve(response(200, sample));
        return new Promise<Response>((resolve) => { pending.resolve = resolve; });
      });
      await mount(createElement(PublicTrack117 as (props: PublicTrackProps117) => ReactNode, { hash: `#acceso=${CODE}&folio=D3-0150`, fetcher: fetcher as unknown as typeof fetch }));
      expect(fetcher).toHaveBeenCalledTimes(1);
      await act(async () => { vi.advanceTimersByTime(TRACK_REFRESH_MS117); });
      expect(fetcher).toHaveBeenCalledTimes(2);
      const refreshSignal = signals[1];
      expect(refreshSignal?.aborted).toBe(false);
      await click('track-again');
      expect(refreshSignal?.aborted).toBe(true);
      await act(async () => { pending.resolve?.(response(200, { ...sample, stage: 'Entregado' })); });
      await settle();
      expect(byTestId('track-folio')).not.toBeNull();
      expect(container.textContent).not.toContain('Entregado');
    } finally {
      vi.useRealTimers();
    }
  });

  it('si el refresco falla por red conserva el último estado permitido; si caduca, retira el resultado y se detiene', async () => {
    vi.useFakeTimers();
    try {
      let calls = 0;
      const fetcher = vi.fn(async () => {
        calls += 1;
        if (calls === 1) return response(200, sample);
        if (calls === 2) throw new TypeError('offline');
        return response(404);
      });
      await mount(createElement(PublicTrack117 as (props: PublicTrackProps117) => ReactNode, { hash: `#acceso=${CODE}&folio=D3-0150`, fetcher: fetcher as unknown as typeof fetch }));
      await act(async () => { vi.advanceTimersByTime(TRACK_REFRESH_MS117); });
      await settle();
      expect(byTestId('track-card')).not.toBeNull();
      expect(container.textContent).toContain('Sin conexión · Último estado recibido');
      expect(byTestId('track-announce')?.textContent).toBe('Pedido D3-0150 · En preparación');

      await act(async () => { vi.advanceTimersByTime(TRACK_REFRESH_MS117); });
      await settle();
      expect(byTestId('track-card')).toBeNull();
      expect(byTestId('track-folio')).not.toBeNull();
      expect(container.textContent).toContain(TRACK_NOT_FOUND117);
      const closedCalls = fetcher.mock.calls.length;
      await act(async () => { vi.advanceTimersByTime(TRACK_REFRESH_MS117 * 2); });
      await settle();
      expect(fetcher).toHaveBeenCalledTimes(closedCalls);
    } finally {
      vi.useRealTimers();
    }
  });

  it('consulta con folio y código en el cuerpo y muestra el pedido', async () => {
    const fetcher = vi.fn(async () => response(200, sample));
    await mount(createElement(PublicTrack117 as (props: PublicTrackProps117) => ReactNode, { hash: `#acceso=${CODE}&folio=D3-0150`, fetcher: fetcher as unknown as typeof fetch }));
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(TRACK_API117);
    expect(JSON.parse(String(init.body))).toEqual({ folio: 'D3-0150', code: CODE });
    expect(init.credentials).toBe('omit');
    expect(container.textContent).toContain('En preparación');
    expect(container.textContent).toContain('Consultar otro folio');
    await click('track-again');
    expect(byTestId('track-folio')).not.toBeNull();
  });

  it('«Consultar otro folio» vacía el código para no gastar un intento del folio nuevo', async () => {
    const fetcher = vi.fn(async () => response(200, sample));
    await mount(createElement(PublicTrack117 as (props: PublicTrackProps117) => ReactNode, { hash: `#acceso=${CODE}&folio=D3-0150`, fetcher: fetcher as unknown as typeof fetch }));
    expect(fetcher).toHaveBeenCalledTimes(1);
    await click('track-again');
    await fill('track-folio', 'D3-0151');
    await submit();
    expect(fetcher).toHaveBeenCalledTimes(2);
    const [, init] = fetcher.mock.calls[1] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ folio: 'D3-0151', code: '' });
  });

  it('404, 429 y la red caída dicen su aviso, sin revelar por qué', async () => {
    for (const [answer, message] of [
      [async () => response(404), TRACK_NOT_FOUND117],
      [async () => response(429), TRACK_TOO_MANY117],
      [async () => { throw new TypeError('offline'); }, TRACK_NETWORK117],
      [async () => response(200, { ...sample, total: 1 , steps: 'x' }), TRACK_NOT_FOUND117],
    ] as const) {
      await mount(createElement(PublicTrack117 as (props: PublicTrackProps117) => ReactNode, { hash: `#acceso=${CODE}&folio=D3-0150`, fetcher: vi.fn(answer) as unknown as typeof fetch }));
      expect(container.textContent).toContain(message);
      await act(async () => root?.unmount());
      root = null;
    }
  });

  it('lee el fragmento, la respuesta y la fecha sin datos de más', () => {
    expect(readTrackHash117(`#acceso=${CODE}&folio=D3-0150`)).toEqual({ code: CODE, folio: 'D3-0150' });
    expect(readTrackHash117('')).toEqual({ code: '', folio: '' });
    expect(readPublicTrack117({ ...sample, recipientName: 'Nadie' })).toEqual(sample);
    expect(readPublicTrack117({ ...sample, modality: 'Otra' })).toBeNull();
    expect(trackDate117('2026-12-20')).toBe('domingo 20 de diciembre de 2026');
    const source = readFileSync(join(__dirname, 'PublicTrack117.web.tsx'), 'utf8');
    expect(source).not.toMatch(/recipientName|recipientPhone|address|totalCents|localStorage/);
  });

  it('pinta la descripción como texto, sin HTML', () => {
    const html = renderToStaticMarkup(createElement(TrackCard117, { data: { ...sample, description: '<img src=x onerror=alert(1)>' }, photoUrl: null }));
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('guarda el código en la pestaña antes de quitarlo de la URL y lo lee al recargar', async () => {
    const values = new Map<string, string>();
    const session = {
      getItem: vi.fn((key: string) => values.get(key) ?? null),
      setItem: vi.fn((key: string, value: string) => { values.set(key, String(value)); }),
      removeItem: vi.fn((key: string) => { values.delete(key); }),
    } as unknown as Storage;
    const replaceState = vi.fn();
    const prevWindow = globals.window;
    const prevStorage = globals.sessionStorage;
    globals.sessionStorage = session;
    globals.window = {
      location: { pathname: '/seguimiento', search: '', hash: `#acceso=${CODE}&folio=D3-0150` },
      history: { replaceState },
    };
    try {
      clearTrackAccessFromUrl117();
      expect(session.setItem).toHaveBeenCalledWith(TRACK_ACCESS_KEY117, CODE);
      expect(replaceState).toHaveBeenCalledWith(null, '', '/seguimiento#folio=D3-0150');
      globals.window = { document: fakeDoc, HTMLIFrameElement: function FakeIframe() {} };
      const fetcher = vi.fn(async () => response(200, sample));
      await mount(createElement(PublicTrack117 as (props: PublicTrackProps117) => ReactNode, {
        hash: '#folio=D3-0150',
        fetcher: fetcher as unknown as typeof fetch,
      }));
      expect(fetcher).toHaveBeenCalledTimes(1);
      const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
      expect(JSON.parse(String(init.body))).toEqual({ folio: 'D3-0150', code: CODE });
      await act(async () => root?.unmount());
      root = null;
    } finally {
      globals.window = prevWindow;
      if (prevStorage === undefined) delete globals.sessionStorage;
      else globals.sessionStorage = prevStorage;
    }
  });

  it('quita #acceso de la URL después de leerlo', () => {
    const replaceState = vi.fn();
    const prevWindow = globals.window;
    globals.window = {
      location: { pathname: '/seguimiento', search: '', hash: `#acceso=${CODE}&folio=D3-0150` },
      history: { replaceState },
    };
    try {
      clearTrackAccessFromUrl117();
      expect(replaceState).toHaveBeenCalledWith(null, '', '/seguimiento#folio=D3-0150');
    } finally {
      globals.window = prevWindow;
    }
  });
});
