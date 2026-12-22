// Club Florece web v1.17 (#566): «Arreglo sorpresa» and the garden panel of the client profile, mounted on a small
// fake DOM like the other web 117 tests. Fictitious data only.
import { act, createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { club117, type ClubOrder117, type GiftPickup117 } from '../club/club117';
import { ClubPanel117, REDEEM_LABEL117 } from './ClubPanel117.web';
import { Reward117 } from './Reward117.web';
import { clubStyle117 } from './clubStyle117';
import { clientV118Style } from './clientV118Style';

type NodeT = Record<string, any>;

function makeNode(nodeType: number, tagName = ''): NodeT {
  const node: NodeT = {
    nodeType, tagName, childNodes: [], style: {}, namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: null, parentNode: null, attributes: {}, nodeValue: nodeType === 3 ? '' : null, open: false,
    get textContent(): string {
      if (node.nodeType === 3) return String(node.nodeValue ?? '');
      return node.childNodes.map((child: NodeT) => child.textContent).join('');
    },
    set textContent(value: string) {
      if (node.nodeType === 3) { node.nodeValue = String(value); return; }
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
    showModal() { node.open = true; }, close() { node.open = false; },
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
  for (let round = 0; round < 10; round += 1) await act(async () => { await Promise.resolve(); });
};

function walk(node: NodeT, visit: (node: NodeT) => void): void {
  visit(node);
  for (const child of node.childNodes) walk(child, visit);
}

function reactProps(node: NodeT): Record<string, any> {
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  if (!key) throw new Error('sin props de React');
  return node[key] as Record<string, any>;
}

function byTestId(id: string): NodeT {
  let found: NodeT | null = null;
  walk(container, (node) => { if (!found && node.nodeType === 1 && reactPropsSafe(node)?.['data-testid'] === id) found = node; });
  if (!found) throw new Error(`sin ${id}`);
  return found;
}

function reactPropsSafe(node: NodeT): Record<string, any> | null {
  const key = Object.keys(node).find((name) => name.startsWith('__reactProps$'));
  return key ? node[key] as Record<string, any> : null;
}

function text(): string {
  return String(container.textContent).replace(/\s+/g, ' ');
}

async function mount(element: ReactNode) {
  container = Object.assign(makeNode(1, 'DIV'), { ownerDocument: fakeDoc });
  root = createRoot(container);
  await act(async () => { root?.render(element); });
  await settle();
}

async function click(id: string) {
  await act(async () => { await reactProps(byTestId(id)).onClick({ preventDefault() {}, stopPropagation() {} }); });
  await settle();
}

const TODAY = '2026-12-17';
const CLIENT = 'cliente-ficticia-1';
function order(id: string, day: number): ClubOrder117 {
  return { id, clientId: CLIENT, state: 'entregado', itemsCents: 60_000, totalCents: 60_000, createdAt: `2026-11-${String(day).padStart(2, '0')}T18:00:00Z`, folio: `D1-${id}` };
}
function clubOf(count: number, stored: Parameters<typeof club117>[0]['stored'] = []) {
  const orders = Array.from({ length: count }, (_, index) => order(`p${index + 1}`, index + 2));
  return club117({
    clientId: CLIENT, stored, setting: {},
    data: { orders, payments: orders.map((o) => ({ orderId: o.id, amountCents: o.totalCents })), today: TODAY, synced: true },
  });
}

describe('Reward117: «Arreglo sorpresa» de v1.17', () => {
  it('sin jardín completo muestra el vacío de v1.17 y «Abrir la ficha» vuelve a la ficha', async () => {
    const back = vi.fn();
    await mount(createElement(Reward117, { name: 'Clienta Ficticia', club: clubOf(5), back, confirm: vi.fn(async () => undefined) }));
    expect(text()).toContain('Ya no hay un jardín completo disponible.');
    expect(reactProps(byTestId('club-reward-screen'))['data-workshop-screen']).toBe('Reward117');
    await click('club-reward-back');
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('con 8 de 8 sigue el orden y los textos de v1.17 y confirma el primer día disponible', async () => {
    const confirm = vi.fn(async (_pickup: GiftPickup117) => undefined);
    await mount(createElement(Reward117, { name: 'Clienta Ficticia', club: clubOf(8), back() {}, confirm }));
    const shown = text();
    const order = [
      'Arreglo sorpresa', 'Canje · 8 sellos', 'Clienta Ficticia',
      'Al confirmar, inicia un jardín nuevo. El regalo queda guardado en el taller y puedes deshacer el canje antes de entregarlo.',
      'Elige la entrega', 'De lunes a sábado, con dos días de anticipación. Primer día disponible para recoger, 19 dic 2026.',
      'Alta demanda · San Valentín · 8 feb 2027 – 14 feb 2027', 'Día del regalo', 'Día disponible', 'Hora de recolección',
      'Dedicatoria (texto de la tarjeta)', 'Arreglo sorpresa', 'Sin costo', 'Por cobrar', '$0', 'Confirmar canje',
    ];
    let at = -1;
    for (const piece of order) {
      const next = shown.indexOf(piece, at + 1);
      expect(next, piece).toBeGreaterThan(at);
      at = next;
    }
    expect(reactProps(byTestId('club-gift-day')).min).toBe('2026-12-19');
    await act(async () => { reactProps(byTestId('club-gift-card')).onChange({ target: { value: 'Para ti, con cariño' } }); });
    await settle();
    await click('club-reward-confirm');
    expect(confirm).toHaveBeenCalledWith({ date: '2026-12-19', time: '12:00', card: 'Para ti, con cariño' });
  });

  it('un domingo avisa y no confirma; un rechazo muestra su motivo en el aviso', async () => {
    const confirm = vi.fn(async () => { throw new Error('No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.'); });
    await mount(createElement(Reward117, { name: 'Clienta Ficticia', club: clubOf(8), back() {}, confirm }));
    await act(async () => { reactProps(byTestId('club-gift-day')).onChange({ target: { value: '2026-12-20' } }); });
    await settle();
    expect(text()).toContain('Elige un día hábil con dos días de anticipación.');
    await click('club-reward-confirm');
    expect(confirm).not.toHaveBeenCalled();
    expect(byTestId('club-gift-error').textContent).toBe('Elige un día disponible con dos días de anticipación.');
    await act(async () => { reactProps(byTestId('club-gift-day')).onChange({ target: { value: '2026-12-21' } }); });
    await settle();
    await click('club-reward-confirm');
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(byTestId('club-gift-error').textContent).toBe('No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.');
  });
});

describe('ClubPanel117: el jardín en la ficha web', () => {
  const base = { state: 'ready' as const, status: '', busy: false, writable: true, reward() {}, undo() {} };

  it('3 de 8: etiqueta dorada, tres flores, cuánto falta y ? accesible sin canje', async () => {
    await mount(createElement(ClubPanel117, { ...base, club: clubOf(3) }));
    expect(text()).toContain('Club Florece');
    expect(text()).toContain('3 de 8');
    expect(text()).toContain('Faltan 5 sellos para el regalo.');
    expect(text()).not.toContain(REDEEM_LABEL117);
    expect(text()).toContain('Ver sus sellos');
    expect(byTestId('club-dots').getAttribute('aria-label')).toBe('3 sellos de 8');
    const rules = byTestId('club-rules-open');
    expect(rules.getAttribute('aria-label')).toBe('Cómo suma un sello en Club Florece');
    expect(rules.textContent).toBe('?');
    const focus = vi.fn();
    rules.focus = focus;
    const dialog = byTestId('club-rules-dialog');
    expect(dialog.open).toBe(false);
    await click('club-rules-open');
    expect(dialog.open).toBe(true);
    const rulesText = String(dialog.textContent).replace(/\s+/g, ' ');
    for (const rule of ['El pedido se entregó y está liquidado.', 'Lleva $500 o más en ramos y detalles.', 'El envío, las cortesías y el regalo no suman.', 'Cuentan las entregas del 1 mar 2026 al 31 dic 2026. Con 8 sellos, su arreglo sorpresa.']) {
      expect(rulesText).toContain(rule);
    }
    await click('club-rules-close');
    expect(dialog.open).toBe(false);
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('8 de 8 ofrece «Canjear arreglo sorpresa» y un regalo activo pide confirmar antes de deshacer', async () => {
    const reward = vi.fn();
    await mount(createElement(ClubPanel117, { ...base, reward, club: clubOf(8) }));
    expect(text()).toContain('¡Jardín completo! Puedes ofrecerle un arreglo sorpresa.');
    await click('club-reward');
    expect(reward).toHaveBeenCalledTimes(1);

    const undo = vi.fn();
    const stored = [{
      id: `cf-${CLIENT}-1`, clientId: CLIENT, cardNumber: 1, attempt: 1, giftOrderId: `cf-${CLIENT}-1-r1`,
      redeemedAt: '2026-12-17T18:00:00Z', redeemedBy: 'florista-ficticia', undoneAt: null,
      pickup117: { date: '2026-12-19', time: '12:00', card: '' },
    }];
    if (root) await act(async () => root?.unmount());
    await mount(createElement(ClubPanel117, { ...base, undo, club: clubOf(8, stored) }));
    expect(text()).toContain('0 de 8');
    expect(text()).toContain('Nuevo jardín · Faltan 8 sellos para el regalo.');
    expect(text()).toContain('Regalo · tarjeta 1Por recoger · 19 dic 2026 · 12:00');
    await click('club-undo');
    expect(undo).not.toHaveBeenCalled();
    await click('club-undo-yes');
    expect(undo).toHaveBeenCalledWith(`cf-${CLIENT}-1`);
  });

  it('sin permiso de pedidos no ofrece «Canjear» ni «Deshacer canje» (m6)', async () => {
    await mount(createElement(ClubPanel117, { ...base, writable: false, club: clubOf(8) }));
    expect(text()).toContain('¡Jardín completo!');
    expect(text()).not.toContain(REDEEM_LABEL117);
    const stored = [{
      id: `cf-${CLIENT}-1`, clientId: CLIENT, cardNumber: 1, attempt: 1, giftOrderId: `cf-${CLIENT}-1-r1`,
      redeemedAt: '2026-12-17T18:00:00Z', redeemedBy: 'florista-ficticia', undoneAt: null,
      pickup117: { date: '2026-12-19', time: '12:00', card: '' },
    }];
    if (root) await act(async () => root?.unmount());
    await mount(createElement(ClubPanel117, { ...base, writable: false, club: clubOf(8, stored) }));
    expect(text()).toContain('Por recoger');
    expect(() => byTestId('club-undo')).toThrow('sin club-undo');
  });

  it('muestra el aviso único cuando un canje anterior no se pudo pasar (M2)', async () => {
    const notice = 'Un canje anterior de esta tarjeta no se pudo pasar. Revisa los sellos.';
    await mount(createElement(ClubPanel117, { ...base, club: { ...clubOf(3), notice } }));
    expect(text()).toContain(notice);
  });

  it('los estilos de Club Florece v1.18 fijan ? de 48 px y el tema por tokens', () => {
    expect(clientV118Style).toContain('.k-clubQ{display:inline-grid;place-items:center;width:48px;height:48px;min-width:48px;min-height:48px');
    expect(clientV118Style).toContain('.k-clubDots i{width:.6rem;height:.6rem');
    expect(clientV118Style).toContain('--k-gold');
    expect(clientV118Style).not.toContain('::before{content:"";position:absolute;inset:-.65rem}');
    expect(clubStyle117).toContain('.blooms{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}');
  });
});
