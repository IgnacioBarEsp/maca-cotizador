import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deferredPaymentScope117,
  readDeferredPaymentIntents117,
  saveDeferredPaymentIntent117,
} from '../order/deferredPayment117';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { Payment } from '../order/payments';
import { fakeScreen } from './mountedDom';
import { PaymentIssue117, type PaymentIssue117Props } from './PaymentIssue117.web';
import { useOrders117 } from './useOrders117';

const agenda = vi.hoisted(() => ({ readAgenda117: vi.fn() }));
vi.mock('../order/agenda117', () => ({ readAgenda117: agenda.readAgenda117 }));

const screen = fakeScreen(() => {});

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
};

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function orderProps(overrides: Partial<OrdersProps117> = {}): OrdersProps117 {
  return {
    port: {
      deps: {
        author: 'author-1',
        now: () => '2026-03-01T10:00:00.000Z',
      },
    } as unknown as OrdersProps117['port'],
    ctx: { data: { workshop: 'taller-1' } } as unknown as OrdersProps117['ctx'],
    photos: {} as OrdersProps117['photos'],
    current: () => true,
    mutate: (async () => null) as unknown as OrdersProps117['mutate'],
    home: () => {},
    initialId: 'ord-1',
    snapshot: 0,
    recorder: 'Ana',
    receivers: [],
    canWrite: () => true,
    ...overrides,
  };
}

function agendaRow(buyer = 'Ana'): AgendaItem117 {
  const payment = {
    id: 'pay-1',
    orderId: 'ord-1',
    amountCents: 40000,
    method: 'efectivo',
    effectiveDate: '2026-03-01T09:00:00.000Z',
    createdBy: 'author-1',
  } as unknown as Payment;
  return {
    order: {
      id: 'ord-1',
      folio: 'P-117',
      state: 'nuevo',
      totalCents: 40000,
      payments: [payment],
    } as unknown as AgendaItem117['order'],
    meta: { buyer } as AgendaItem117['meta'],
    payments: [payment],
    paid: 40000,
    balance: 0,
    turn: '',
    stage: '',
    photoKey: null,
    blocked: false,
  };
}

const testScope = deferredPaymentScope117('author-1', 'taller-1');

// fakeScreen mounts into a minimal fake DOM without queries. Record the attributes and text React writes there so the
// assertions below can still look up `data-testid` nodes and invoke their React handlers.
type FakeNode = Record<string, any> & { childNodes: FakeNode[]; parentNode: FakeNode | null };
type FakeDocument = {
  createElement: (tag: string) => FakeNode;
  createElementNS: (namespace: string, tag: string) => FakeNode;
  createTextNode: (text: string) => FakeNode;
  createComment: (text: string) => FakeNode;
  [key: string]: any;
};
const nodeMeta = new WeakMap<object, { attrs: Map<string, string> }>();
const createdNodes: FakeNode[] = [];
let patchedDoc: FakeDocument | null = null;

function descendants(node: FakeNode): FakeNode[] {
  const found: FakeNode[] = [];
  const walk = (current: FakeNode) => {
    for (const child of current.childNodes ?? []) {
      found.push(child);
      walk(child);
    }
  };
  walk(node);
  return found;
}

function instrumentNode(node: FakeNode): FakeNode {
  if (nodeMeta.has(node)) return node;
  const attrs = new Map<string, string>();
  nodeMeta.set(node, { attrs });
  createdNodes.push(node);
  const originalSetAttribute = node.setAttribute;
  node.setAttribute = (name: string, value: unknown) => {
    attrs.set(String(name), String(value));
    originalSetAttribute?.call(node, name, value);
  };
  node.setAttributeNS = (_namespace: string, name: string, value: unknown) => node.setAttribute(name, value);
  node.getAttribute = (name: string) => attrs.get(String(name)) ?? null;
  node.removeAttribute = (name: string) => { attrs.delete(String(name)); };
  if (node.tagName === 'SELECT' && !Object.prototype.hasOwnProperty.call(node, 'options')) {
    Object.defineProperty(node, 'options', {
      configurable: true,
      get: () => descendants(node).filter((entry) => entry.tagName === 'OPTION'),
    });
  }
  return node;
}

function patchDocument(): void {
  const doc = (globalThis as Record<string, any>).document as FakeDocument | undefined;
  if (!doc || patchedDoc === doc) return;
  patchedDoc = doc;
  const createElement = doc.createElement.bind(doc);
  const createElementNS = doc.createElementNS.bind(doc);
  const createTextNode = doc.createTextNode.bind(doc);
  const createComment = doc.createComment.bind(doc);
  doc.createElement = (tag: string) => instrumentNode(createElement(tag));
  doc.createElementNS = (namespace: string, tag: string) => instrumentNode(createElementNS(namespace, tag));
  doc.createTextNode = (text: string) => {
    const node = instrumentNode(createTextNode(text));
    node.nodeValue = text;
    return node;
  };
  doc.createComment = (text: string) => {
    const node = instrumentNode(createComment(text));
    node.nodeValue = text;
    return node;
  };
}

function textOfNode(node: FakeNode): string {
  if (node.nodeType === 3) return typeof node.nodeValue === 'string' ? node.nodeValue : '';
  if (node.nodeType === 8) return '';
  const children = node.childNodes ?? [];
  if (children.length > 0) return children.map(textOfNode).join('');
  return typeof node.textContent === 'string' ? node.textContent : '';
}

function isAttached(node: FakeNode): boolean {
  let top = node;
  while (top.parentNode) top = top.parentNode;
  return top.nodeType === 1 && !nodeMeta.has(top);
}

function nodeByTestId(testId: string): FakeNode | null {
  for (let index = createdNodes.length - 1; index >= 0; index -= 1) {
    const node = createdNodes[index]!;
    if (nodeMeta.get(node)?.attrs.get('data-testid') === testId && isAttached(node)) return node;
  }
  return null;
}

function textByTestId(testId: string): string | undefined {
  const node = nodeByTestId(testId);
  return node ? textOfNode(node) : undefined;
}

function reactPropsOf(node: FakeNode): Record<string, any> {
  for (const key of Object.keys(node)) {
    if (key.startsWith('__reactProps$')) return node[key] as Record<string, any>;
  }
  for (const key of Object.keys(node)) {
    if (key.startsWith('__reactFiber$')) {
      const fiber = node[key] as { memoizedProps?: Record<string, any> };
      if (fiber?.memoizedProps) return fiber.memoizedProps;
    }
  }
  return {};
}

async function settle(): Promise<void> {
  for (let round = 0; round < 10; round += 1) {
    await act(async () => { await Promise.resolve(); });
  }
}

async function click(testId: string): Promise<void> {
  const node = nodeByTestId(testId);
  expect(node).not.toBeNull();
  const onClick = reactPropsOf(node!).onClick as (() => void) | undefined;
  expect(typeof onClick).toBe('function');
  await act(async () => { onClick!(); });
  await settle();
}

type HarnessProps = {
  orders: OrdersProps117;
  onVoid: (...args: unknown[]) => unknown;
};

/** Mirrors Orders117/PaymentReview117: the sheet only exists while the hook keeps rows and selected ready. */
function Harness({ orders, onVoid }: HarnessProps) {
  const h = useOrders117(orders);
  const item = h.selected && h.rows.length > 0 ? h.selected : null;
  return createElement(
    'div',
    null,
    createElement('span', { 'data-testid': 'row-count' }, String(h.rows.length)),
    createElement('span', { 'data-testid': 'busy-state' }, String(h.busy)),
    createElement('span', { 'data-testid': 'selected-id' }, h.selected?.order.id ?? ''),
    createElement('span', { 'data-testid': 'pending-count' }, String(h.pending.length)),
    item
      ? createElement(PaymentIssue117, {
          order: item.order,
          payment: item.payments[0]!,
          payments: item.payments,
          item,
          buyer: item.meta?.buyer,
          scope: testScope,
          now: new Date('2026-03-01T10:00:00.000Z'),
          seed: { kind: 'void' },
          close: () => {},
          onVoid,
        } as PaymentIssue117Props)
      : createElement('span', { 'data-testid': 'sheet-gone' }, 'sin hoja'),
  );
}

let liveProps: OrdersProps117 = orderProps();
let liveOnVoid: (...args: unknown[]) => unknown = () => {};

async function mount(props: OrdersProps117, onVoid: (...args: unknown[]) => unknown): Promise<void> {
  liveProps = props;
  liveOnVoid = onVoid;
  await screen.mount(() => createElement(Harness, { orders: liveProps, onVoid: liveOnVoid }));
}

async function rerender(props: OrdersProps117, onVoid: (...args: unknown[]) => unknown): Promise<void> {
  liveProps = props;
  liveOnVoid = onVoid;
  await screen.redraw();
}

const globals = globalThis as Record<string, unknown>;
const previousStorage = globals.localStorage;

// CI has no jsdom: the same in-memory storage used by useOrders117.test.ts covers deferred undo intents.
function memoryStorage() {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => { values.clear(); },
  };
}

const savedIntent = () => ({
  paymentId: 'pay-1',
  orderId: 'ord-1',
  folio: 'P-117',
  kind: 'void' as const,
  reason: 'duplicado',
  at: new Date().toISOString(),
});

beforeEach(() => {
  agenda.readAgenda117.mockReset();
  patchDocument();
  createdNodes.length = 0;
  globals.localStorage = memoryStorage();
});

afterEach(async () => {
  await screen.unmount();
  globals.localStorage = previousStorage;
  vi.clearAllMocks();
});

describe('#605: refresco por snapshot sin desmontar la hoja de pago', () => {
  it('mantiene filas y aviso de 8 s montados durante un refresh del mismo scope y aplica las filas nuevas', async () => {
    const initial = deferred<AgendaItem117[]>();
    agenda.readAgenda117.mockReturnValueOnce(initial.promise);
    const onVoid = vi.fn();
    await mount(orderProps(), onVoid);

    await act(async () => {
      initial.resolve([agendaRow('Ana')]);
      await initial.promise;
    });
    await settle();
    expect(textByTestId('row-count')).toBe('1');
    expect(textByTestId('selected-id')).toBe('ord-1');

    expect(nodeByTestId('issue-confirm-void')).not.toBeNull();
    await click('issue-confirm-void');
    expect(nodeByTestId('issue-voided')).not.toBeNull();
    expect(nodeByTestId('issue-undo')).not.toBeNull();

    const refresh = deferred<AgendaItem117[]>();
    agenda.readAgenda117.mockReturnValueOnce(refresh.promise);
    await rerender(orderProps({ snapshot: 1 }), onVoid);
    await settle();

    // Mientras la agenda se relee, las últimas filas y la hoja con «Deshacer» siguen montadas.
    expect(textByTestId('row-count')).toBe('1');
    expect(textByTestId('selected-id')).toBe('ord-1');
    expect(textByTestId('busy-state')).toBe('false');
    expect(nodeByTestId('issue-sheet')).not.toBeNull();
    expect(nodeByTestId('issue-voided')).not.toBeNull();
    expect(nodeByTestId('issue-undo')).not.toBeNull();
    expect(onVoid).not.toHaveBeenCalled();

    await act(async () => {
      refresh.resolve([agendaRow('Ana actualizada')]);
      await refresh.promise;
    });
    await settle();
    expect(textByTestId('row-count')).toBe('1');
    expect(textByTestId('selected-id')).toBe('ord-1');
    expect(textByTestId('issue-sheet')).toContain('Ana actualizada');
    expect(nodeByTestId('issue-voided')).not.toBeNull();
    expect(onVoid).not.toHaveBeenCalled();

    // «Deshacer» sigue cancelando sin escribir; nada se hizo flush al refrescar.
    expect(nodeByTestId('issue-undo')).not.toBeNull();
    await click('issue-undo');
    expect(nodeByTestId('issue-voided')).toBeNull();
    expect(onVoid).not.toHaveBeenCalled();
  });

  it('un refresh fallido conserva la hoja y no ejecuta la intención de anular guardada', async () => {
    saveDeferredPaymentIntent117(testScope, savedIntent());
    agenda.readAgenda117
      .mockResolvedValueOnce([agendaRow('Ana')])
      .mockRejectedValueOnce(new Error('sin red'));
    const onVoid = vi.fn();
    await mount(orderProps(), onVoid);
    await settle();
    expect(textByTestId('row-count')).toBe('1');
    expect(textByTestId('selected-id')).toBe('ord-1');
    expect(nodeByTestId('issue-confirm-void')).not.toBeNull();
    expect(textByTestId('pending-count')).toBe('1');
    expect(readDeferredPaymentIntents117(testScope)).toHaveLength(1);

    await rerender(orderProps({ snapshot: 1 }), onVoid);
    await settle();

    expect(textByTestId('row-count')).toBe('1');
    expect(textByTestId('selected-id')).toBe('ord-1');
    expect(textByTestId('busy-state')).toBe('false');
    expect(nodeByTestId('issue-sheet')).not.toBeNull();
    expect(textByTestId('pending-count')).toBe('1');
    expect(onVoid).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(testScope)).toHaveLength(1);

    await screen.unmount();
    expect(onVoid).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(testScope)).toHaveLength(1);
  });

  it('al remontar conserva la intención de anular guardada sin ejecutarla sola', async () => {
    saveDeferredPaymentIntent117(testScope, savedIntent());
    agenda.readAgenda117.mockResolvedValue([agendaRow('Ana')]);
    const onVoid = vi.fn();
    await mount(orderProps(), onVoid);
    await settle();
    expect(textByTestId('row-count')).toBe('1');
    expect(textByTestId('selected-id')).toBe('ord-1');
    expect(textByTestId('pending-count')).toBe('1');
    expect(onVoid).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(testScope)).toHaveLength(1);

    await screen.unmount();
    expect(onVoid).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(testScope)).toHaveLength(1);

    await mount(orderProps(), onVoid);
    await settle();
    expect(textByTestId('row-count')).toBe('1');
    expect(textByTestId('selected-id')).toBe('ord-1');
    expect(textByTestId('pending-count')).toBe('1');
    expect(onVoid).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(testScope)).toHaveLength(1);
  });

  it.each([
    ['permiso', { canWrite: () => false, reviewInbox: true }],
    ['sesión', { current: () => false }],
  ] as Array<[string, Partial<OrdersProps117>]>)('scope negativo (%s): limpia de inmediato e ignora una respuesta stale', async (_name, change) => {
    const initial = deferred<AgendaItem117[]>();
    agenda.readAgenda117.mockReturnValueOnce(initial.promise);
    const onVoid = vi.fn();
    await mount(orderProps(), onVoid);
    await act(async () => {
      initial.resolve([agendaRow('Ana')]);
      await initial.promise;
    });
    await settle();
    expect(textByTestId('row-count')).toBe('1');

    const stale = deferred<AgendaItem117[]>();
    agenda.readAgenda117.mockReturnValueOnce(stale.promise);
    await rerender(orderProps({ snapshot: 1 }), onVoid);
    await settle();

    await rerender(orderProps({ snapshot: 1, ...change }), onVoid);
    await settle();
    expect(textByTestId('row-count')).toBe('0');
    expect(textByTestId('selected-id')).toBe('');
    expect(textByTestId('busy-state')).toBe('false');
    expect(nodeByTestId('issue-sheet')).toBeNull();

    await act(async () => {
      stale.resolve([agendaRow('Stale')]);
      await stale.promise;
    });
    await settle();
    expect(textByTestId('row-count')).toBe('0');
    expect(textByTestId('selected-id')).toBe('');
    expect(nodeByTestId('issue-sheet')).toBeNull();
  });
});
