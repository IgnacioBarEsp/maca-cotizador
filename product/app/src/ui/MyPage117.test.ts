import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  PAGE_STALE_117,
  PageConflictError117,
  PageStaleError117,
  type PageChange117,
  type PageSource117,
} from '../page/myPageTypes117';
import { MyPage117 } from './MyPage117.web';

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
    focus() {}, scrollIntoView() {},
  };
  return node;
}

const fakeDoc: NodeT = {
  nodeType: 9, activeElement: null, addEventListener() {}, removeEventListener() {},
  createElement: (tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createElementNS: (_ns: string, tag: string) => Object.assign(makeNode(1, tag.toUpperCase()), { ownerDocument: fakeDoc }),
  createTextNode: (text = '') => Object.assign(makeNode(3), { ownerDocument: fakeDoc, nodeValue: String(text) }),
  createComment: (text = '') => Object.assign(makeNode(8), { ownerDocument: fakeDoc, nodeValue: String(text) }),
};

const globals = globalThis as Record<string, unknown>;
const previous = { act: globals.IS_REACT_ACT_ENVIRONMENT, document: globals.document, window: globals.window };
let createRoot: (target: unknown) => { render(node: ReactNode): void; unmount(): void };
let root: { render(node: ReactNode): void; unmount(): void } | null = null;
let container: NodeT;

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

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = null;
});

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

function all(tag?: string): NodeT[] {
  const found: NodeT[] = [];
  walk(container, (node) => {
    if (node.nodeType !== 1) return;
    if (tag && node.tagName !== tag) return;
    found.push(node);
  });
  return found;
}

function byTestId(id: string): NodeT {
  const found = all().find((node) => (node.getAttribute('data-testid') ?? node.attributes['data-testid']) === id);
  if (!found) throw new Error(`No está «${id}».`);
  return found;
}

function buttonByText(text: string): NodeT {
  const found = all('BUTTON').find((node) => String(node.textContent).trim() === text);
  if (!found) throw new Error(`No está el botón «${text}».`);
  return found;
}

function text(): string {
  return String(container.textContent);
}

const NOW = '2026-12-18T22:00:00Z';

function baseSource(patch: Partial<PageSource117> = {}): PageSource117 {
  return {
    settingRevision: 1,
    page: { prices: 'off' },
    posts: [],
    bouquets: [
      {
        id: 'r-luna',
        name: 'Ramo Luna',
        description: 'Ramo ficticio',
        photoKey: null,
        page: { visible: true, glb: 'assets/3d-web-v2/luna.glb' },
        sizes: [{ id: 'base', label: 'Normal' }],
        currentSizes: { base: 78000 },
        costUnreviewed: false,
        revision: 1,
      },
      {
        id: 'r-sol',
        name: 'Ramo Sol',
        description: 'Otro ramo ficticio',
        photoKey: null,
        page: { visible: false },
        sizes: [{ id: 'base', label: 'Normal' }],
        currentSizes: { base: 68000 },
        costUnreviewed: false,
        revision: 1,
      },
    ],
    ...patch,
  };
}

const cloneSource = (source: PageSource117): PageSource117 => JSON.parse(JSON.stringify(source)) as PageSource117;

function applyTestSave(source: PageSource117, change: PageChange117): PageSource117 {
  const next = cloneSource(source);
  if (change.kind === 'prices') {
    next.page.prices = change.mode;
    if (change.decision !== undefined) {
      next.page.priceDecision = { generation: change.decision.generation, selected: [...change.decision.selected] };
    }
    for (const [id, price] of Object.entries(change.prices)) {
      const bouquet = next.bouquets.find((b) => b.id === id);
      if (!bouquet) continue;
      if (price === null) delete bouquet.page.price;
      else {
        bouquet.page.price = {
          sizes: { ...price.sizes },
          authorizedAt: price.authorizedAt,
          ...(price.generation === undefined ? {} : { generation: price.generation }),
        };
      }
    }
  } else if (change.kind === 'model') {
    const bouquet = next.bouquets.find((b) => b.id === change.id);
    if (bouquet) {
      if (change.page?.visible !== undefined) bouquet.page.visible = change.page.visible;
      if (change.fields?.name !== undefined) bouquet.name = change.fields.name.trim();
      if (change.fields?.description !== undefined) bouquet.description = (change.fields.description ?? '').trim();
    }
  } else if (change.kind === 'post') {
    if (change.action === 'add' && change.post) {
      next.posts = [{ ...change.post }, ...next.posts];
    } else if (change.action === 'visibility') {
      const post = next.posts.find((entry) => entry.id === change.id);
      if (post) post.visible = Boolean(change.visible);
    } else if (change.action === 'remove') {
      next.posts = next.posts.filter((entry) => entry.id !== change.id);
    }
  }
  return next;
}

type MountOptions = {
  source?: PageSource117;
  load?: () => Promise<PageSource117>;
  save?: (base: PageSource117, change: PageChange117) => Promise<PageSource117>;
  canEdit?: boolean;
  editId?: string | null;
  preview?: () => void;
};

async function mountPage(options: MountOptions = {}) {
  const initial = options.source ?? baseSource();
  const load = options.load ?? vi.fn(async () => cloneSource(initial));
  const save = options.save ?? vi.fn(async (base: PageSource117, change: PageChange117) => applyTestSave(base, change));
  const preview = options.preview ?? vi.fn();
  const back = vi.fn();
  container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await act(async () => {
    root?.render(createElement(MyPage117, {
      today: '2026-12-18',
      now: () => NOW,
      canEdit: options.canEdit ?? true,
      load,
      save,
      back,
      preview,
      editId: options.editId ?? null,
      newId: () => 'nuevo-ficticio',
    }));
  });
  await settle();
  return { load, save, preview, back };
}

async function click(node: NodeT): Promise<void> {
  const handler = reactProps(node)?.onClick;
  if (typeof handler !== 'function') throw new Error(`«${String(node.textContent)}» no responde.`);
  await act(async () => { await handler({ preventDefault() {}, stopPropagation() {}, currentTarget: node, target: node }); });
  await settle();
}

async function changeInput(node: NodeT, value: string): Promise<void> {
  const handler = reactProps(node)?.onChange;
  if (typeof handler !== 'function') throw new Error('El campo no responde.');
  await act(async () => { handler({ target: { value, checked: false }, currentTarget: { value, checked: false } }); });
  await settle();
}

async function changeCheckbox(node: NodeT, checked: boolean): Promise<void> {
  const handler = reactProps(node)?.onChange;
  if (typeof handler !== 'function') throw new Error('El control no responde.');
  await act(async () => { handler({ target: { value: '', checked }, currentTarget: { value: '', checked } }); });
  await settle();
}

describe('MyPage117: Mi página del taller montada', () => {
  it('abre el inicio con «Vista previa», precios, las cinco filas y la vista previa local en iframe sandbox', async () => {
    const { preview } = await mountPage();
    const shown = text();
    expect(shown).toContain('Mi página');
    expect(shown).toContain('Los cambios se ven en tu página en unos minutos.');
    expect(shown).toContain('Precios «Desde»');
    expect(shown).toContain('Precios ocultos. Conservamos tu selección por ramo.');
    expect(shown).toContain('Ramos y precios');
    expect(shown).toContain('Vitrina 3D');
    expect(shown).toContain('Abre con Ramo Luna');
    expect(shown).toContain('Fotos de Nosotras');
    expect(shown).toContain('Retratos y taller · 7 de 7 visibles');
    expect(shown).toContain('Reseñas');
    expect(shown).toContain('Blog y redes');
    expect(shown).toContain('¿Qué puedo cambiar?');
    expect(shown).not.toContain('Probar publicación');
    expect(shown).not.toContain('Restablecer página');
    expect(shown).not.toContain('Restablecer apartado');

    await click(byTestId('mypage-preview'));
    expect(preview).toHaveBeenCalledTimes(1);

    await click(byTestId('mypage-open-ramos'));
    await click(byTestId('mypage-ramo-edit-r-luna'));
    const frame = all('IFRAME')[0];
    expect(frame).toBeTruthy();
    expect(reactProps(frame!)?.sandbox).toBe('allow-same-origin');
    expect(reactProps(frame!)?.title).toBe('Vista previa local de MACA');
    expect(String(reactProps(frame!)?.srcDoc)).toContain('Ramo Luna');
  });

  it('edita un campo del ramo y guarda sin enviar visible si no se accionó la visibilidad', async () => {
    const source = baseSource();
    const save = vi.fn(async (base: PageSource117, change: PageChange117) => applyTestSave(base, change));
    await mountPage({ source, save });

    await click(byTestId('mypage-open-ramos'));
    await click(byTestId('mypage-ramo-edit-r-luna'));
    await changeInput(byTestId('mypage-ramo-name'), 'Ramo Luna público');
    await changeInput(byTestId('mypage-ramo-description'), 'Doce rosas ficticias');
    await click(byTestId('mypage-save'));

    expect(save).toHaveBeenCalledTimes(1);
    const change = save.mock.calls[0]![1];
    expect(change).toMatchObject({
      kind: 'model',
      id: 'r-luna',
      fields: { name: 'Ramo Luna público', description: 'Doce rosas ficticias' },
    });
    expect(change.kind === 'model' ? Object.hasOwn(change, 'page') : true).toBe(false);
    expect(text()).toContain('Ramo Luna público');
    expect(text()).toContain('Visible en la vista previa');
  });

  it('envía la decisión explícita de visibilidad aunque el control vuelva al estado actual', async () => {
    const source = baseSource();
    const save = vi.fn(async (base: PageSource117, change: PageChange117) => applyTestSave(base, change));
    await mountPage({ source, save });

    await click(byTestId('mypage-open-ramos'));
    await click(byTestId('mypage-ramo-edit-r-sol'));
    expect(reactProps(byTestId('mypage-ramo-visible'))?.checked).toBe(false);
    await changeCheckbox(byTestId('mypage-ramo-visible'), true);
    await changeCheckbox(byTestId('mypage-ramo-visible'), false);
    await changeInput(byTestId('mypage-ramo-name'), 'Ramo Sol público');
    await click(byTestId('mypage-save'));

    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]![1]).toMatchObject({
      kind: 'model',
      id: 'r-sol',
      page: { visible: false },
      fields: { name: 'Ramo Sol público' },
    });
    expect(text()).toContain('Oculto · Puedes volver a mostrarlo');
  });

  it('oculta y vuelve a mostrar un ramo desde su fila', async () => {
    const source = baseSource();
    const save = vi.fn(async (base: PageSource117, change: PageChange117) => applyTestSave(base, change));
    await mountPage({ source, save });

    await click(byTestId('mypage-open-ramos'));
    await click(byTestId('mypage-ramo-toggle-r-luna'));
    expect(save.mock.calls[0]![1]).toMatchObject({ kind: 'model', id: 'r-luna', page: { visible: false } });
    expect(text()).toContain('Oculto · Puedes volver a mostrarlo');
    expect(byTestId('mypage-ramo-r-luna').textContent).toContain('Oculto');

    await click(byTestId('mypage-ramo-toggle-r-luna'));
    expect(save.mock.calls[1]![1]).toMatchObject({ kind: 'model', id: 'r-luna', page: { visible: true } });
    expect(text()).toContain('Visible en la vista previa');
    expect(byTestId('mypage-ramo-r-luna').textContent).toContain('Visible');
  });

  it('muestra el mensaje de precios, autoriza solo los visibles y conserva la copia al ocultar los precios', async () => {
    const source = baseSource();
    const save = vi.fn(async (base: PageSource117, change: PageChange117) => applyTestSave(base, change));
    await mountPage({ source, save });

    expect(byTestId('mypage-price-status').textContent).toBe('Precios ocultos. Conservamos tu selección por ramo.');
    expect(byTestId('mypage-price-primary').textContent).toBe('Mostrar precios');
    expect(all('BUTTON').some((node) => String(node.textContent).trim() === 'Ocultar precios')).toBe(false);

    await click(byTestId('mypage-price-primary'));
    expect(save.mock.calls[0]![1]).toMatchObject({
      kind: 'prices',
      mode: 'all',
      decision: { selected: ['r-luna'] },
      prices: { 'r-luna': { sizes: { base: 78000 }, authorizedAt: NOW } },
    });
    expect(byTestId('mypage-price-status').textContent).toBe('El ramo visible muestra su precio.');
    expect(buttonByText('Ocultar precios')).toBeTruthy();

    await click(buttonByText('Ocultar precios'));
    expect(save.mock.calls[1]![1]).toMatchObject({
      kind: 'prices',
      mode: 'off',
      decision: { selected: ['r-luna'] },
      prices: {},
    });
    expect(byTestId('mypage-price-status').textContent).toBe('Precios ocultos. Conservamos tu selección por ramo.');
    await click(byTestId('mypage-open-ramos'));
    expect(byTestId('mypage-ramo-r-luna').textContent).toContain('Desde $780.00');
  });

  it('abre «Elegir por ramo» con la selección guardada aunque los precios estén ocultos', async () => {
    const source = baseSource({
      page: { prices: 'off', priceDecision: { generation: 'g-guardada', selected: ['r-sol'] } },
    });
    source.bouquets[1]!.page.visible = true;
    const save = vi.fn(async (base: PageSource117, change: PageChange117) => applyTestSave(base, change));
    await mountPage({ source, save });

    await click(byTestId('mypage-price-choose'));
    const boxes = all('INPUT').filter((node) => reactProps(node)?.type === 'checkbox');
    expect(boxes.map((node) => Boolean(reactProps(node)?.checked))).toEqual([false, true]);

    await click(buttonByText('Aplicar selección'));
    expect(save.mock.calls[0]![1]).toMatchObject({
      kind: 'prices',
      mode: 'some',
      decision: { selected: ['r-sol'] },
    });
    expect(save.mock.calls[0]![1].kind === 'prices' && save.mock.calls[0]![1].decision?.selected).toEqual(['r-sol']);
  });

  it('deja todos los precios en pausa cuando un ramo visible tiene un costo sin revisar', async () => {
    const source = baseSource();
    source.bouquets[0]!.costUnreviewed = true;
    const save = vi.fn(async (base: PageSource117, change: PageChange117) => applyTestSave(base, change));
    await mountPage({ source, save });

    await click(byTestId('mypage-price-primary'));
    expect(byTestId('mypage-price-status').textContent).toBe('Todos los precios están en pausa. Revisa los costos de Ramo Luna.');
    expect(byTestId('mypage-price-primary').textContent).toBe('Revisar autorización');
  });

  it('ante revisión obsoleta muestra la pregunta con ambos valores y «Usar la mía» guarda sobre la revisión nueva', async () => {
    const source = baseSource();
    const latest = baseSource({ settingRevision: 2, page: { prices: 'some' } });
    const load = vi.fn()
      .mockResolvedValueOnce(cloneSource(source))
      .mockResolvedValue(cloneSource(latest));
    const save = vi.fn()
      .mockRejectedValueOnce(new PageConflictError117({
        field: 'setting:prices',
        label: 'Precios «Desde»',
        theirs: 'some',
        mine: 'all',
      }))
      .mockImplementationOnce(async (base: PageSource117, change: PageChange117) => applyTestSave(base, change));
    await mountPage({ source, load, save });

    await click(byTestId('mypage-price-primary'));
    const conflict = byTestId('mypage-conflict');
    expect(conflict.textContent).toContain('En el otro teléfono cambió Precios «Desde».');
    expect(conflict.textContent).toContain('Aquí: all · Allá: some');

    await click(buttonByText('Usar la mía'));
    expect(load).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1]![0]).toMatchObject({ settingRevision: 2 });
    expect(all().some((node) => (node.getAttribute('data-testid') ?? node.attributes['data-testid']) === 'mypage-conflict')).toBe(false);
    expect(byTestId('mypage-price-status').textContent).toBe('El ramo visible muestra su precio.');
  });

  it('muestra el aviso de recargar cuando la revisión cambió y el guardado no pudo reaplicarse', async () => {
    const source = baseSource();
    const save = vi.fn(async () => { throw new PageStaleError117(); });
    await mountPage({ source, save });

    await click(byTestId('mypage-price-primary'));
    expect(byTestId('mypage-error').textContent).toContain(PAGE_STALE_117);
    expect(buttonByText('Recargar')).toBeTruthy();
  });

  it('sin permiso de catálogo queda en solo lectura: controles y guardado apagados', async () => {
    const save = vi.fn();
    await mountPage({ canEdit: false, save });
    expect(text()).toContain('Mi página');
    expect(reactProps(byTestId('mypage-price-primary'))?.disabled).toBe(true);
    expect(reactProps(byTestId('mypage-price-choose'))?.disabled).toBe(true);
    expect(reactProps(byTestId('mypage-preview'))?.disabled).not.toBe(true);

    await click(byTestId('mypage-open-ramos'));
    expect(reactProps(byTestId('mypage-ramo-toggle-r-luna'))?.disabled).toBe(true);
    await click(byTestId('mypage-ramo-edit-r-luna'));
    expect(reactProps(byTestId('mypage-ramo-name'))?.disabled).toBe(true);
    expect(reactProps(byTestId('mypage-save'))?.disabled).toBe(true);
    expect(save).not.toHaveBeenCalled();
  });

  it('una sesión revocada al guardar no guarda y conserva lo escrito en pantalla', async () => {
    const save = vi.fn(async () => { throw new Error('No autorizado'); });
    await mountPage({ save });

    await click(byTestId('mypage-open-ramos'));
    await click(byTestId('mypage-ramo-edit-r-luna'));
    await changeInput(byTestId('mypage-ramo-name'), 'Ramo Luna sin guardar');
    await click(byTestId('mypage-save'));

    expect(save).toHaveBeenCalledTimes(1);
    expect(byTestId('mypage-error').textContent).toContain('No autorizado');
    expect(reactProps(byTestId('mypage-ramo-name'))?.value).toBe('Ramo Luna sin guardar');
    expect(reactProps(byTestId('mypage-save'))?.disabled).toBe(false);
  });

  it('un enlace que no es de una publicación muestra el error junto a «Guardar cambios», con foco y sin «Recargar»', async () => {
    const save = vi.fn(async (base: PageSource117, change: PageChange117) => applyTestSave(base, change));
    await mountPage({ save });

    await click(byTestId('mypage-open-redes'));
    await click(byTestId('mypage-add-red'));
    await changeInput(byTestId('mypage-post-url'), 'https://www.facebook.com/l.php?u=https%3A%2F%2Fejemplo.test%2F');
    await changeInput(byTestId('mypage-post-title'), 'Publicación ficticia');
    await changeInput(byTestId('mypage-post-text'), 'Texto ficticio.');
    const message = byTestId('mypage-draft-error');
    const focus = vi.fn();
    message.focus = focus;
    await click(byTestId('mypage-save'));

    expect(save).not.toHaveBeenCalled();
    expect(message.textContent).toBe('Pega el enlace de la publicación de Instagram o Facebook que empieza con https://.');
    expect(message.getAttribute('role')).toBe('alert');
    expect(focus).toHaveBeenCalledTimes(1);
    expect(() => byTestId('mypage-error')).toThrow();
    expect(() => buttonByText('Recargar')).toThrow();
    const stack = message.parentNode as NodeT;
    expect(stack.childNodes[stack.childNodes.indexOf(message) + 1]?.childNodes[0]).toBe(byTestId('mypage-save'));

    await click(byTestId('mypage-save'));
    expect(focus).toHaveBeenCalledTimes(2);
  });

  it('si la ruta falla al cargar muestra el aviso y Reintentar vuelve a abrir Mi página', async () => {
    const initial = baseSource();
    const load = vi.fn()
      .mockRejectedValueOnce(new Error('ruta caída'))
      .mockResolvedValue(cloneSource(initial));
    await mountPage({ source: initial, load });
    expect(byTestId('mypage-page').textContent).toContain('No se pudo abrir Mi página.');
    await click(buttonByText('Reintentar'));
    expect(text()).toContain('Precios «Desde»');
    expect(load).toHaveBeenCalledTimes(2);
  });
});
