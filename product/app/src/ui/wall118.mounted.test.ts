import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createElement, type ReactNode } from 'react';
import { Agenda117 } from './Agenda117.web';
import { AppLock } from './sheet';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import type { useOrders117 } from './useOrders117';
import { allByTag, byTestId, change, click, propsOf, settle, walk, webScreen, type WebNode } from '../test/webDom';

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
  Modal: ({ children }: { children: ReactNode }) => createElement('section', null, children),
  KeyboardAvoidingView: ({ children }: { children: ReactNode }) => children,
}));

const screen = webScreen();
const TODAY = '2026-12-21';

function row(state: OrderRecord['state'], over: Partial<OrderRecord> = {}, item: Partial<AgendaItem117> = {}): AgendaItem117 {
  const order: OrderRecord = {
    id: `o-${state}`, quoteId: 'q1', clientId: 'c1', modelId: null, origin: 'propio', description: 'Ramo ficticio',
    folio: 'D1-0001', folioReview: false, itemsCents: 100000, shippingCents: 0, totalCents: 100000,
    state, stateHistory: [], modality: 'recoleccion', deliveryDate: TODAY, shiftId: null, deliveryTime: '12:00',
    createdAt: '2026-12-18T18:00:00.000Z', createdBy: 'u1', pending: false, practice: false, lines: [],
    fields: {
      state, stateHistory: '[]', address: 'Calle Ficticia 1', recipientName: 'Ana Ficticia',
      ...(state === 'entregado' ? {
        deliveredAt: '2026-12-21T16:00:00.000Z', deliveryCapturedAt: '2026-12-21T16:05:00.000Z',
        deliveryCapturedBy: 'u1', receiverName: 'Ana Ficticia', receiverRelation: null,
      } : {}),
    },
    ...over,
  };
  return {
    order,
    meta: {
      buyer: 'Rosa Ficticia', channel: 'WhatsApp', job: 'Encargo ficticio', zone: 'Centro', shift: 'Mañana',
      driver: 'Repartidor Ficticio', option: '', receivedBy: '', answeredAt: '', reason: '', surprise: false, extras: [],
    } as unknown as AgendaItem117['meta'],
    payments: [], paid: 0, balance: 100000, turn: '12:00', stage: state, photoKey: null, blocked: false,
    ...item,
  };
}

function makeH(rows: AgendaItem117[], selected: AgendaItem117 | null = null) {
  return {
    rows, selected, busy: false, error: '', notice: '', conflictId: '',
    open: vi.fn(), back: vi.fn(), refresh: vi.fn(), dismissNotice: vi.fn(async () => true),
    run: vi.fn(async () => true), runOn: vi.fn(async () => true), lastError: () => '',
    writeDeferred: vi.fn(async () => true),
  } as unknown as ReturnType<typeof useOrders117> & { open: ReturnType<typeof vi.fn> };
}

function makeProps(): OrdersProps117 {
  return {
    port: {
      deps: {
        author: 'u1', now: () => `${TODAY}T18:00:00.000Z`,
        store: {
          getRecord: async () => ({ deleted: false, fields: {} }),
          listRecords: async () => [],
          listPending: async () => [],
          listFailed: async () => [],
          listConflicts: async () => [],
        },
      },
      current: () => true,
    },
    ctx: {}, photos: { preview: async () => null } as unknown as OrdersProps117['photos'], current: () => true,
    mutate: vi.fn(async () => null), home: vi.fn(), canWrite: () => true, isAdmin: true,
  } as unknown as OrdersProps117;
}

function setWidth(width: number): void {
  const win = window as unknown as { innerWidth?: number };
  win.innerWidth = width;
}

function setRootAttrs(attrs: Record<string, string>): void {
  const doc = screen.document as unknown as { documentElement?: Record<string, unknown> };
  doc.documentElement = {
    getAttribute: (name: string) => attrs[name] ?? null,
    classList: { contains: (name: string) => name === attrs['class'] },
    setAttribute() {},
    removeAttribute() {},
  };
  try { localStorage.clear(); } catch { /* sin localStorage */ }
}

function pressKey(node: WebNode, key: string): void {
  const handler = propsOf(node)?.onKeyDown;
  if (!handler) throw new Error('sin onKeyDown');
  handler({
    key, preventDefault() {}, stopPropagation() {},
  });
}

beforeEach(() => {
  setWidth(1280);
  setRootAttrs({});
});
afterEach(() => {
  const doc = screen.document as unknown as { documentElement?: unknown };
  delete doc.documentElement;
});

describe('Agenda de pared F7 montada (#656)', () => {
  it('pinta la pared semanal con Atrasados solo en hoy, leyenda y estados sin cancelados', async () => {
    const rows = [
      row('confirmado', { id: 'late', deliveryDate: '2026-12-20', folio: 'D1-0002' }, { turn: '09:00' }),
      row('en_produccion', { id: 'hoy', state: 'en_produccion', deliveryDate: TODAY, folio: 'D1-0003' }, { balance: 40000 }),
      row('cancelado', { id: 'cancel', state: 'cancelado', deliveryDate: TODAY, folio: 'D1-0009' }),
      row('entregado', { id: 'done', state: 'entregado', deliveryDate: TODAY, folio: 'D1-0004' }, { balance: 0 }),
    ];
    const h = makeH(rows);
    await screen.mount(() => createElement(Agenda117, { props: makeProps(), h, today: TODAY }));
    expect(byTestId(screen.container, 'wall-board')).toBeTruthy();
    expect(screen.container.querySelectorAll('[data-wall-day]')).toHaveLength(7);
    expect(screen.container.textContent).toContain('Atrasados');
    expect(screen.container.textContent).toContain('debió entregarse');
    expect(screen.container.textContent).toContain('Por cobrar');
    expect(screen.container.textContent).toContain('Hoy');
    expect(screen.container.textContent).toContain('Rosa Ficticia');
    expect(screen.container.querySelectorAll('[data-testid="wall-card"]')).toHaveLength(3);
    expect(screen.container.textContent).not.toContain('D1-0009');
    for (const word of ['Apartado', 'Armando', 'Listo', 'En camino', 'Entregado', 'Cancelado']) {
      expect(screen.container.textContent).toContain(word);
    }
    expect(byTestId(screen.container, 'wall-prev')?.getAttribute('aria-label')).toBe('Semana anterior');
    expect(byTestId(screen.container, 'wall-next')?.getAttribute('aria-label')).toBe('Semana siguiente');
    expect(byTestId(screen.container, 'wall-help')?.getAttribute('aria-label')).toBe('Cómo se usa el tablero (?)');
  });

  it('cambia a lista ancha entre 851 y 1179 y vuelve a la pared desde 1180', async () => {
    const rows = [row('confirmado', { id: 'a' })];
    setWidth(1179);
    const h = makeH(rows);
    await screen.mount(() => createElement(Agenda117, { props: makeProps(), h, today: TODAY }));
    expect(byTestId(screen.container, 'wall-board')).toBeNull();
    expect(screen.container.querySelector('[data-testid="agenda-page"]')?.className).toContain('ag118');
    await screen.unmount();
    setWidth(1180);
    await screen.mount(() => createElement(Agenda117, { props: makeProps(), h, today: TODAY }));
    expect(byTestId(screen.container, 'wall-board')).toBeTruthy();
  });

  it('muestra Nada esta semana sin esconder el tablero y conserva la semana al limpiar búsqueda', async () => {
    const h = makeH([row('confirmado', { id: 'a' })]);
    await screen.mount(() => createElement(Agenda117, { props: makeProps(), h, today: TODAY }));
    await click(byTestId(screen.container, 'wall-next')!);
    expect(byTestId(screen.container, 'wall-board')?.textContent).toContain('Nada esta semana');
    expect(byTestId(screen.container, 'wall-board')).toBeTruthy();
    expect(byTestId(screen.container, 'agenda-page')?.getAttribute('data-anchor')).toBe('2026-12-28');
    expect(byTestId(screen.container, 'wall-today')).toBeTruthy();
    await click(byTestId(screen.container, 'wall-prev')!);
    expect(byTestId(screen.container, 'wall-board')).toBeTruthy();
    // Buscar abre la lista ancha; al limpiar vuelve la pared con el ancla conservada.
    await click(byTestId(screen.container, 'wall-next')!);
    await click(byTestId(screen.container, 'wall-search-toggle')!);
    await change(byTestId(screen.container, 'wall-search-input')!, 'rosa');
    expect(byTestId(screen.container, 'wall-board')).toBeNull();
    expect(screen.container.querySelector('.ag118')?.className).not.toContain('agPared118');
    const clear = allByTag(screen.container, 'button').find((button) => button.getAttribute('aria-label') === 'Borrar búsqueda');
    expect(clear).toBeTruthy();
    await click(clear!);
    expect(byTestId(screen.container, 'wall-board')).toBeTruthy();
    expect(byTestId(screen.container, 'agenda-page')?.getAttribute('data-anchor')).toBe('2026-12-28');
  });

  it('ayuda flotante, menú de tarjeta y hoja de cambio de entrega abren y devuelven foco con Escape', async () => {
    const rows = [row('confirmado', { id: 'a' })];
    const h = makeH(rows);
    await screen.mount(() => createElement(Agenda117, { props: makeProps(), h, today: TODAY, onCancelOrder: vi.fn(), onEditDelivery: vi.fn() }));
    const root = byTestId(screen.container, 'agenda-page')!;
    await click(byTestId(screen.container, 'wall-help')!);
    expect(screen.container.textContent).toContain('Arrastra un pedido a otro día');
    await act(async () => { pressKey(root, 'Escape'); });
    await settle(6);
    expect(screen.container.textContent).not.toContain('Arrastra un pedido a otro día');
    expect(screen.focusLog.at(-1)?.getAttribute('data-testid')).toBe('wall-help');

    await click(byTestId(screen.container, 'wall-card-menu')!);
    const menu = screen.container.querySelector('[role="menu"]');
    expect(menu).toBeTruthy();
    expect(menu?.textContent).toContain('Abrir');
    expect(menu?.textContent).toContain('Cambiar entrega');
    expect(menu?.textContent).toContain('Cancelar');
    await act(async () => { pressKey(root, 'Escape'); });
    await settle(6);
    expect(screen.container.querySelector('[role="menu"]')).toBeNull();
    expect(screen.focusLog.at(-1)?.getAttribute('data-testid')).toBe('wall-card-menu');

    await click(byTestId(screen.container, 'wall-card-menu')!);
    const changeBtn = screen.container.querySelectorAll('button').find((button: WebNode) => button.textContent?.trim() === 'Cambiar entrega');
    expect(changeBtn).toBeTruthy();
    await click(changeBtn!);
    await settle(6);
    const sheet = byTestId(screen.container, 'wall-change-sheet');
    expect(sheet).toBeTruthy();
    expect(sheet?.textContent).toContain('Cambiar entrega de Rosa Ficticia');
    expect(sheet?.textContent).toContain('Editar entrega…');
    expect(sheet?.querySelectorAll('[data-testid="wall-sheet-day"]').length).toBe(14);
    await click(byTestId(screen.container, 'wall-sheet-close')!);
    await settle(3);
    expect(byTestId(screen.container, 'wall-change-sheet')).toBeNull();
    expect(screen.focusLog.at(-1)?.getAttribute('data-testid')).toBe('wall-card-menu');
  });

  it('usa los atributos de #651 sin segundo almacén: Pizarra con gis y Otro encima con pila', async () => {
    setRootAttrs({ 'data-agenda-style': 'pizarra', 'data-postit-change': 'encima' });
    const rows = [row('en_produccion', { id: 'a', state: 'en_produccion' })];
    const h = makeH(rows);
    await screen.mount(() => createElement(Agenda117, { props: makeProps(), h, today: TODAY }));
    const root = byTestId(screen.container, 'agenda-page')!;
    expect(root.getAttribute('data-wall-style')).toBe('pizarra');
    expect(root.getAttribute('data-wall-mechanism')).toBe('gis');
    expect(screen.container.querySelector('.pw118-card')?.getAttribute('data-change-mechanism')).toBe('gis');
    await screen.unmount();
    setRootAttrs({ 'data-agenda-style': 'corcho', 'data-postit-change': 'encima' });
    await screen.mount(() => createElement(Agenda117, { props: makeProps(), h, today: TODAY }));
    expect(byTestId(screen.container, 'agenda-page')?.getAttribute('data-wall-mechanism')).toBe('encima');
    const card = screen.container.querySelector('.pw118-card')!;
    expect(card.className).toContain('pila');
    expect(card.querySelector('.pw118-pila')).toBeTruthy();
  });

  it('el menú visible de la tarjeta abre Cancelar por el flujo existente y nunca por gesto', async () => {
    const onCancel = vi.fn();
    const h = makeH([row('confirmado', { id: 'a' })]);
    await screen.mount(() => createElement(Agenda117, {
      props: makeProps(), h, today: TODAY, onCancelOrder: onCancel, onOpenOrder: h.open,
    }));
    await click(byTestId(screen.container, 'wall-card-menu')!);
    const cancel = screen.container.querySelector('[data-testid="wall-action-cancel"]');
    expect(cancel).toBeTruthy();
    await click(cancel!);
    expect(onCancel).toHaveBeenCalledWith('a');
    expect(h.open).not.toHaveBeenCalled();
  });

  it('ninguna acción escribe mientras el PIN está bloqueado y el gesto cancela al perder el puntero', async () => {
    const h = makeH([row('confirmado', { id: 'a' })]);
    const onCancel = vi.fn();
    const onOpen = vi.fn();
    let locked = true;
    await screen.mount(() => createElement(AppLock, {
      locked,
      children: createElement(Agenda117, {
        props: makeProps(), h, today: TODAY, onCancelOrder: onCancel, onOpenOrder: onOpen,
      }),
    }));
    await click(byTestId(screen.container, 'wall-card-menu')!);
    const cancel = screen.container.querySelector('[data-testid="wall-action-cancel"]');
    expect(cancel).toBeTruthy();
    await click(cancel!);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('bloqueado');
    await click(byTestId(screen.container, 'wall-card-menu')!);
    const change = screen.container.querySelector('[data-testid="wall-action-change"]');
    await click(change!);
    expect(byTestId(screen.container, 'wall-change-sheet')).toBeNull();
    // Desbloquear permite de nuevo las acciones, pero el gesto a medias se cancela al perder el puntero.
    locked = false;
    await screen.redraw();
    await settle(4);
    const root = byTestId(screen.container, 'agenda-page')!;
    const card = screen.container.querySelector('[data-testid="wall-card"]')!;
    const openButton = byTestId(card, 'wall-card-open')!;
    const pointer = { pointerId: 7, isPrimary: true, button: 0, buttons: 1, pointerType: 'mouse', clientX: 100, clientY: 100, cancelable: true, preventDefault() {}, stopPropagation() {} };
    await act(async () => {
      propsOf(card)!.onPointerDown({ ...pointer, currentTarget: card, target: openButton });
      propsOf(root)!.onPointerMove({ ...pointer, clientX: 140, clientY: 102 });
    });
    await settle(3);
    expect(screen.container.querySelector('.pw118-ghost')).toBeTruthy();
    await act(async () => { propsOf(root)!.onLostPointerCapture({ pointerId: 7 }); });
    await settle(3);
    expect(screen.container.querySelector('.pw118-ghost')).toBeNull();
    expect(byTestId(screen.container, 'wall-live')?.textContent).toContain('Movimiento cancelado');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('sin permiso de pedidos el arrastre y el menú de pared no escriben ni abren el flujo', async () => {
    const h = makeH([row('confirmado', { id: 'a' })]);
    const props = makeProps();
    (props as { canWrite?: (section: string) => boolean }).canWrite = () => false;
    const onCancel = vi.fn();
    const onOpen = vi.fn();
    await screen.mount(() => createElement(Agenda117, {
      props, h, today: TODAY, onCancelOrder: onCancel, onOpenOrder: onOpen,
    }));
    const root = byTestId(screen.container, 'agenda-page')!;
    const card = screen.container.querySelector('[data-testid="wall-card"]')!;
    const openButton = byTestId(card, 'wall-card-open')!;
    const pointer = { pointerId: 5, isPrimary: true, button: 0, pointerType: 'mouse', clientX: 100, clientY: 100, cancelable: true, preventDefault() {}, stopPropagation() {} };
    await act(async () => {
      propsOf(card)!.onPointerDown({ ...pointer, currentTarget: card, target: openButton });
      propsOf(root)!.onPointerMove({ ...pointer, clientX: 140, clientY: 102 });
    });
    await settle(3);
    expect(screen.container.querySelector('.pw118-ghost')).toBeNull();
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('permiso');
    await click(byTestId(screen.container, 'wall-card-menu')!);
    const cancel = screen.container.querySelector('[data-testid="wall-action-cancel"]');
    expect(cancel).toBeTruthy();
    await click(cancel!);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('el gesto de tarjeta cancelado con Escape no escribe ni abre y el fantasma es aria-hidden', async () => {
    const h = makeH([row('confirmado', { id: 'a' })]);
    const onOpen = vi.fn();
    await screen.mount(() => createElement(Agenda117, { props: makeProps(), h, today: TODAY, onOpenOrder: onOpen }));
    const root = byTestId(screen.container, 'agenda-page')!;
    const card = screen.container.querySelector('[data-testid="wall-card"]')!;
    const openButton = byTestId(card, 'wall-card-open')!;
    const pointer = { pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse', clientX: 100, clientY: 100, cancelable: true, preventDefault() {}, stopPropagation() {} };
    await act(async () => {
      propsOf(card)!.onPointerDown({ ...pointer, currentTarget: card, target: openButton });
      propsOf(root)!.onPointerMove({ ...pointer, clientX: 130, clientY: 104 });
    });
    await settle(3);
    const ghost = screen.container.querySelector('.pw118-ghost');
    expect(ghost).toBeTruthy();
    expect(ghost?.getAttribute('aria-hidden')).toBe('true');
    expect(byTestId(screen.container, 'wall-undo')).toBeNull();
    await act(async () => { pressKey(root, 'Escape'); });
    await settle(3);
    expect(screen.container.querySelector('.pw118-ghost')).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
    expect(byTestId(screen.container, 'wall-live')?.textContent).toContain('Movimiento cancelado');
  });

  it('AppLock suspende la hoja, cierra ayuda y menú, y la reabre al desbloquear', async () => {
    let locked = false;
    const h = makeH([row('confirmado', { id: 'a' })]);
    await screen.mount(() => createElement(AppLock, {
      locked,
      children: createElement(Agenda117, {
        props: makeProps(), h, today: TODAY, onCancelOrder: vi.fn(), onEditDelivery: vi.fn(),
      }),
    }));
    await click(byTestId(screen.container, 'wall-help')!);
    expect(screen.container.querySelector('#pared-nota')).toBeTruthy();
    await click(byTestId(screen.container, 'ag-menu')!);
    expect(byTestId(screen.container, 'wall-menu')).toBeTruthy();
    expect(screen.container.querySelector('#pared-nota')).toBeTruthy();
    locked = true;
    await screen.redraw();
    await settle(4);
    expect(screen.container.querySelector('#pared-nota')).toBeNull();
    expect(byTestId(screen.container, 'wall-menu')).toBeNull();
    locked = false;
    await screen.redraw();
    await settle(4);

    await click(byTestId(screen.container, 'wall-card-menu')!);
    const changeBtn = screen.container.querySelectorAll('button').find((button: WebNode) => button.textContent?.trim() === 'Cambiar entrega');
    await click(changeBtn!);
    await settle(6);
    expect(byTestId(screen.container, 'wall-change-sheet')?.open).toBe(true);
    locked = true;
    await screen.redraw();
    await settle(6);
    expect(byTestId(screen.container, 'wall-change-sheet')?.open).toBe(false);
    locked = false;
    await screen.redraw();
    await settle(6);
    expect(byTestId(screen.container, 'wall-change-sheet')?.open).toBe(true);
    await click(byTestId(screen.container, 'wall-sheet-close')!);
    await settle(4);
    expect(byTestId(screen.container, 'wall-change-sheet')).toBeNull();
    expect(screen.focusLog.at(-1)?.getAttribute('data-testid')).toBe('wall-card-menu');
  });

  it('el menú de la Agenda ofrece la lista y Pared semanal vuelve a la pared', async () => {
    const h = makeH([row('confirmado', { id: 'a' })]);
    await screen.mount(() => createElement(Agenda117, { props: makeProps(), h, today: TODAY }));
    await click(byTestId(screen.container, 'ag-menu')!);
    const seeList = byTestId(screen.container, 'wall-see-list');
    expect(seeList).toBeTruthy();
    await click(seeList!);
    expect(byTestId(screen.container, 'wall-board')).toBeNull();
    const showWall = byTestId(screen.container, 'ag-show-wall');
    expect(showWall).toBeTruthy();
    await click(showWall!);
    expect(byTestId(screen.container, 'wall-board')).toBeTruthy();
  });
});
