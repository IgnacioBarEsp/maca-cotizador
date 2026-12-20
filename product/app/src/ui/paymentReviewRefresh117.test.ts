// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { Payment } from '../order/payments';
import { PaymentIssue117, type PaymentIssue117Props } from './PaymentIssue117.web';
import { useOrders117 } from './useOrders117';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const agenda = vi.hoisted(() => ({ readAgenda117: vi.fn() }));
vi.mock('../order/agenda117', () => ({ readAgenda117: agenda.readAgenda117 }));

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
    item
      ? createElement(PaymentIssue117, {
          order: item.order,
          payment: item.payments[0]!,
          payments: item.payments,
          item,
          buyer: item.meta?.buyer,
          scope: 'scope-test',
          now: new Date('2026-03-01T10:00:00.000Z'),
          seed: { kind: 'void' },
          close: () => {},
          onVoid,
        } as PaymentIssue117Props)
      : createElement('span', { 'data-testid': 'sheet-gone' }, 'sin hoja'),
  );
}

async function mount(props: OrdersProps117, onVoid: (...args: unknown[]) => unknown) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  let root!: Root;
  await act(async () => {
    root = createRoot(container);
    root.render(createElement(Harness, { orders: props, onVoid }));
  });
  return { container, root };
}

async function unmount(container: HTMLElement, root: Root): Promise<void> {
  await act(async () => {
    root.unmount();
  });
  container.remove();
}

afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

describe('#605: refresco por snapshot sin desmontar la hoja de pago', () => {
  it('mantiene filas y aviso de 8 s montados durante un refresh del mismo scope y aplica las filas nuevas', async () => {
    const initial = deferred<AgendaItem117[]>();
    agenda.readAgenda117.mockReturnValueOnce(initial.promise);
    const onVoid = vi.fn();
    const { container, root } = await mount(orderProps(), onVoid);

    await act(async () => {
      initial.resolve([agendaRow('Ana')]);
      await initial.promise;
    });
    expect(container.querySelector('[data-testid="row-count"]')?.textContent).toBe('1');
    expect(container.querySelector('[data-testid="selected-id"]')?.textContent).toBe('ord-1');

    const confirm = container.querySelector<HTMLButtonElement>('[data-testid="issue-confirm-void"]');
    expect(confirm).not.toBeNull();
    await act(async () => {
      confirm!.click();
    });
    expect(container.querySelector('[data-testid="issue-voided"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="issue-undo"]')).not.toBeNull();

    const refresh = deferred<AgendaItem117[]>();
    agenda.readAgenda117.mockReturnValueOnce(refresh.promise);
    await act(async () => {
      root.render(createElement(Harness, { orders: orderProps({ snapshot: 1 }), onVoid }));
    });

    // Mientras la agenda se relee, las últimas filas y la hoja con «Deshacer» siguen montadas.
    expect(container.querySelector('[data-testid="row-count"]')?.textContent).toBe('1');
    expect(container.querySelector('[data-testid="selected-id"]')?.textContent).toBe('ord-1');
    expect(container.querySelector('[data-testid="busy-state"]')?.textContent).toBe('false');
    expect(container.querySelector('[data-testid="issue-sheet"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="issue-voided"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="issue-undo"]')).not.toBeNull();
    expect(onVoid).not.toHaveBeenCalled();

    await act(async () => {
      refresh.resolve([agendaRow('Ana actualizada')]);
      await refresh.promise;
    });
    expect(container.querySelector('[data-testid="row-count"]')?.textContent).toBe('1');
    expect(container.querySelector('[data-testid="selected-id"]')?.textContent).toBe('ord-1');
    expect(container.querySelector('[data-testid="issue-sheet"]')?.textContent).toContain('Ana actualizada');
    expect(container.querySelector('[data-testid="issue-voided"]')).not.toBeNull();
    expect(onVoid).not.toHaveBeenCalled();

    // «Deshacer» sigue cancelando sin escribir; nada se hizo flush al refrescar.
    const undo = container.querySelector<HTMLButtonElement>('[data-testid="issue-undo"]');
    expect(undo).not.toBeNull();
    await act(async () => {
      undo!.click();
    });
    expect(container.querySelector('[data-testid="issue-voided"]')).toBeNull();
    expect(onVoid).not.toHaveBeenCalled();

    await unmount(container, root);
  });

  it.each([
    ['permiso', { canWrite: () => false }],
    ['sesión', { current: () => false }],
  ] as Array<[string, Partial<OrdersProps117>]>)('scope negativo (%s): limpia de inmediato e ignora una respuesta stale', async (_name, change) => {
    const initial = deferred<AgendaItem117[]>();
    agenda.readAgenda117.mockReturnValueOnce(initial.promise);
    const onVoid = vi.fn();
    const { container, root } = await mount(orderProps(), onVoid);
    await act(async () => {
      initial.resolve([agendaRow('Ana')]);
      await initial.promise;
    });
    expect(container.querySelector('[data-testid="row-count"]')?.textContent).toBe('1');

    const stale = deferred<AgendaItem117[]>();
    agenda.readAgenda117.mockReturnValueOnce(stale.promise);
    await act(async () => {
      root.render(createElement(Harness, { orders: orderProps({ snapshot: 1 }), onVoid }));
    });

    await act(async () => {
      root.render(createElement(Harness, { orders: orderProps({ snapshot: 1, ...change }), onVoid }));
    });
    expect(container.querySelector('[data-testid="row-count"]')?.textContent).toBe('0');
    expect(container.querySelector('[data-testid="selected-id"]')?.textContent).toBe('');
    expect(container.querySelector('[data-testid="busy-state"]')?.textContent).toBe('false');
    expect(container.querySelector('[data-testid="issue-sheet"]')).toBeNull();

    await act(async () => {
      stale.resolve([agendaRow('Stale')]);
      await stale.promise;
    });
    expect(container.querySelector('[data-testid="row-count"]')?.textContent).toBe('0');
    expect(container.querySelector('[data-testid="selected-id"]')?.textContent).toBe('');
    expect(container.querySelector('[data-testid="issue-sheet"]')).toBeNull();

    await unmount(container, root);
  });
});
