import { act, createElement, useCallback, useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import { readAgenda117 } from '../order/agenda117';
import { readOrderMarks118 } from '../order/marks118';
import { applyOrder117 } from '../order/actions117';
import { planWallDelivery118 } from '../order/wall118';
import { loadRules117 } from './EditDelivery117.web';
import { paymentFields } from '../order/payments';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { Agenda117 } from './Agenda117.web';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { useOrders117 } from './useOrders117';
import { allByTag, byTestId, click, propsOf, settle, webScreen, type WebNode } from '../test/webDom';

const screen = webScreen();
const NOW = '2026-12-21T18:00:00.000Z';
const TODAY = '2026-12-21';

function rec(entity: LocalRecord['entity'], id: string, fields: Fields, revision = 1): LocalRecord {
  return { entity, id, revision, seq: revision, deleted: false, lastOpId: null, updatedBy: null, fields };
}

function platformFields(patch: Fields = {}): Fields {
  return {
    origin: 'plataforma', originRef: 'P-1001', buyer: 'Rosa Ficticia', description: 'Ramo ficticio de muestra',
    folio: 'D1-0001', createdAt: NOW, createdBy: 'u1',
    lines: JSON.stringify([{ type: 'ajuste', label: 'Ramo ficticio de muestra', amountCents: 100000, applyFactor: false }]),
    itemsCents: 100000, shippingCents: 0, totalCents: 100000, modality: 'recoleccion', deliveryDate: TODAY,
    deliveryTime: '12:00', state: 'confirmado', stateHistory: '[]', ...patch,
  };
}

function deliveredFields(patch: Fields = {}): Fields {
  return platformFields({
    state: 'entregado',
    deliveredAt: '2026-12-21T16:00:00.000Z',
    deliveryCapturedAt: '2026-12-21T16:05:00.000Z',
    deliveryCapturedBy: 'u1',
    receiverName: 'Persona Ficticia',
    deliveryHistory: JSON.stringify([{
      deliveredAt: '2026-12-21T16:00:00.000Z', deliveryCapturedAt: '2026-12-21T16:05:00.000Z',
      deliveryCapturedBy: 'u1', receiverName: 'Persona Ficticia', receiverRelation: null,
    }]),
    ...patch,
  });
}

function paymentRecord(id: string, orderId: string, amountCents: number): LocalRecord {
  return rec('payment', id, paymentFields(
    { amountCents, method: 'efectivo', effectiveDate: '2026-12-20' },
    orderId, 'u1', NOW,
  ));
}

class ReceiptMemoryStore118 extends MemoryRecordStore {
  // Simula el acuse del servidor: la op local queda como lastOpId del registro canónico (dispositivo vinculado).
  override async saveLocalMutation(
    record: Parameters<MemoryRecordStore['saveLocalMutation']>[0],
    op: Parameters<MemoryRecordStore['saveLocalMutation']>[1],
    meta: Parameters<MemoryRecordStore['saveLocalMutation']>[2] = {},
    companions: Parameters<MemoryRecordStore['saveLocalMutation']>[3] = [],
  ): Promise<number> {
    const seq = await super.saveLocalMutation(record, op, meta, companions);
    const current = await this.getRecord(record.entity, record.id);
    if (current && !current.deleted) {
      await this.applyPullPage([{ ...current, lastOpId: op.opId }], {});
    }
    return seq;
  }
}

async function setupFixture(records: LocalRecord[]) {
  const store = new ReceiptMemoryStore118();
  await store.applyPullPage([
    rec('setting', SETTING_ID, { ...SEED_SETTINGS }),
    ...records,
  ], {});
  let n = 0;
  const deps = {
    store,
    newId: () => `id-${++n}`,
    now: () => NOW,
    author: 'u1',
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, () => `id-${++n}`),
  };
  const props = {
    port: { deps, current: () => true },
    ctx: { data: { workshop: 'w', sessionKey: 's' } },
    photos: { preview: async () => null } as unknown as OrdersProps117['photos'],
    current: () => true,
    mutate: async <T,>(work: (runDeps: typeof deps, live?: () => boolean) => Promise<T>) => await work(deps, () => true),
    home: () => undefined,
    canWrite: () => true,
    isAdmin: true,
  } as unknown as OrdersProps117;
  return { store, deps, props };
}

type HarnessProps = {
  props: OrdersProps117;
  today: string;
  onCancelOrder?: (id: string) => void;
  onDetailMode?: (id: string, mode: 'pay' | 'settle' | 'deliver' | null) => void;
  onOpenOrder?: (id: string) => void;
};

function Harness({ props, today, onCancelOrder, onDetailMode, onOpenOrder }: HarnessProps) {
  const [rows, setRows] = useState<AgendaItem117[]>([]);
  const reload = useCallback(async () => {
    const next = await readAgenda117(props);
    setRows(next);
  }, [props]);
  useEffect(() => { void reload(); }, [reload]);
  const h = {
    rows, selected: null, busy: false, error: '', notice: '', conflictId: '',
    open: onOpenOrder ?? (() => undefined),
    back: () => undefined,
    refresh: () => { void reload(); },
    dismissNotice: async () => true,
    run: async () => true,
    runOn: async () => true,
    lastError: () => '',
    writeDeferred: async () => true,
  } as unknown as ReturnType<typeof useOrders117>;
  return createElement(Agenda117, {
    props, h, today, onCancelOrder, onDetailMode, onOpenOrder,
  });
}

async function flush(ms = 15): Promise<void> {
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)); });
  await settle(30);
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  await settle(20);
}

function cardMenu(id: string): WebNode {
  const card = screen.container.querySelector(`[data-wall-card-id="${id}"]`);
  if (!card) throw new Error(`No hay tarjeta ${id}`);
  return byTestId(card, 'wall-card-menu')!;
}

async function clickCardAction(id: string, testId: string): Promise<void> {
  await click(cardMenu(id));
  const action = byTestId(screen.container, testId);
  if (!action) throw new Error(`No hay acción ${testId}`);
  await click(action);
}

function setWidth(width: number): void {
  (window as unknown as { innerWidth?: number }).innerWidth = width;
}

async function paymentSnapshot(store: MemoryRecordStore): Promise<string> {
  const records = await store.listRecords();
  return JSON.stringify(records.filter((record) => record.entity === 'payment').map((record) => ({
    id: record.id, fields: record.fields, deleted: record.deleted,
  })).sort((a, b) => a.id.localeCompare(b.id)));
}

beforeEach(() => {
  setWidth(1280);
  try { localStorage.clear(); } catch { /* sin almacenamiento */ }
});

describe('Acciones reales de la pared F7 con escritores #648 (#656)', () => {
  it('mueve entrega con editDelivery + ACK, Deshacer con nueva entrada e historial, sin tocar pagos', async () => {
    const { store, props } = await setupFixture([
      rec('order', 'o1', platformFields({ folio: 'D1-0001' })),
      paymentRecord('p1', 'o1', 40000),
    ]);
    const onOpen = vi.fn();
    await screen.mount(() => createElement(Harness, { props, today: TODAY, onOpenOrder: onOpen }));
    await flush();
    const before = await store.getRecord('order', 'o1');
    const paymentsBefore = await paymentSnapshot(store);
    expect(byTestId(screen.container, 'wall-board')).toBeTruthy();

    await clickCardAction('o1', 'wall-action-change');
    await flush(5);
    const sheet = byTestId(screen.container, 'wall-change-sheet');
    expect(sheet).toBeTruthy();
    const day = (Array.from(sheet!.querySelectorAll('[data-testid="wall-sheet-day"]')) as WebNode[])
      .find((node) => node.getAttribute('data-day') === '2026-12-23');
    expect(day).toBeTruthy();
    const tooSoon = (Array.from(sheet!.querySelectorAll('[data-testid="wall-sheet-day"]')) as WebNode[])
      .find((node) => node.getAttribute('data-day') === '2026-12-22') as WebNode | undefined;
    expect(propsOf(tooSoon!)?.disabled).toBe(true);
    expect(sheet?.textContent).toContain('anticipación');
    await click(day!);
    await flush();

    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('movida al');
    const moved = await store.getRecord('order', 'o1');
    expect(moved?.fields.deliveryDate).toBe('2026-12-23');
    expect(moved?.fields.totalCents).toBe(before?.fields.totalCents);
    expect(moved?.fields.itemsCents).toBe(before?.fields.itemsCents);
    expect(moved?.fields.state).toBe('confirmado');
    const traceAfterMove = JSON.parse(String(moved?.fields.ruleOverrides ?? '[]')) as unknown[];
    const traceBefore = JSON.parse(String(before?.fields.ruleOverrides ?? '[]')) as unknown[];
    expect(traceAfterMove.length).toBeGreaterThan(traceBefore.length);
    expect(traceAfterMove).toEqual(expect.arrayContaining(traceBefore));
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);
    expect(byTestId(screen.container, 'wall-undo')).toBeTruthy();
    expect((await store.getRecord('order', 'o1'))?.deleted).toBe(false);

    await click(byTestId(screen.container, 'wall-undo')!);
    await flush();
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('restaurada al');
    const undone = await store.getRecord('order', 'o1');
    expect(undone?.fields.deliveryDate).toBe(TODAY);
    const traceAfterUndo = JSON.parse(String(undone?.fields.ruleOverrides ?? '[]')) as unknown[];
    expect(traceAfterUndo.length).toBeGreaterThan(traceAfterMove.length);
    expect(traceAfterUndo).toEqual(expect.arrayContaining(traceAfterMove));
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('no sobrescribe otra sesión al deshacer: compara acuse, revisión y fecha efectiva exactos', async () => {
    const { store, props } = await setupFixture([
      rec('order', 'o1', platformFields({ folio: 'D1-0001' })),
      paymentRecord('p1', 'o1', 40000),
    ]);
    await screen.mount(() => createElement(Harness, { props, today: TODAY }));
    await flush();
    const paymentsBefore = await paymentSnapshot(store);

    // Sesión A mueve la entrega al 23 y recibe el acuse con revisión canónica.
    await clickCardAction('o1', 'wall-action-change');
    await flush(5);
    const sheet = byTestId(screen.container, 'wall-change-sheet')!;
    const day = (Array.from(sheet.querySelectorAll('[data-testid="wall-sheet-day"]')) as WebNode[])
      .find((node) => node.getAttribute('data-day') === '2026-12-23');
    await click(day!);
    await flush();
    const moved = await store.getRecord('order', 'o1');
    expect(moved?.fields.deliveryDate).toBe('2026-12-23');
    expect(byTestId(screen.container, 'wall-undo')).toBeTruthy();
    const traceAfterMove = String(moved?.fields.ruleOverrides ?? '[]');

    // Sesión B cambia la entrega al 25 con su propio escritor editDelivery sobre el mismo taller.
    let n2 = 0;
    const depsB = {
      store,
      newId: () => `b-${++n2}`,
      now: () => NOW,
      author: 'u2',
      engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'remoto', deviceCode: 'L0' }, () => `b-${++n2}`),
    };
    const propsB = {
      ...props,
      port: { deps: depsB, current: () => true },
      current: () => true,
      mutate: async <T,>(work: (runDeps: typeof depsB, live?: () => boolean) => Promise<T>) => await work(depsB, () => true),
    } as unknown as OrdersProps117;
    const rowB = (await readAgenda117(propsB)).find((entry) => entry.order.id === 'o1')!;
    const rulesB = await loadRules117(propsB, rowB);
    const planB = planWallDelivery118(rowB, '2026-12-25', TODAY, rulesB, NOW);
    expect(planB.ok).toBe(true);
    if (!planB.ok) return;
    await applyOrder117(propsB, rowB, planB.action);
    const fromB = await store.getRecord('order', 'o1');
    expect(fromB?.fields.deliveryDate).toBe('2026-12-25');
    expect(fromB?.lastOpId).toBeTruthy();
    expect(fromB?.lastOpId).not.toBe(moved?.lastOpId);
    const traceFromB = String(fromB?.fields.ruleOverrides ?? '[]');
    await click(byTestId(screen.container, 'wall-undo')!);
    await flush();
    const afterRejected = await store.getRecord('order', 'o1');
    expect(afterRejected?.fields.deliveryDate).toBe('2026-12-25');
    expect(String(afterRejected?.fields.ruleOverrides ?? '[]')).toBe(traceFromB);
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('No se deshizo');
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);
  });

  it('rechaza Deshacer si el recibo crudo perdió el mismo acuse aunque fecha y revisión coincidan', async () => {
    const { store, props } = await setupFixture([
      rec('order', 'o1', platformFields({ folio: 'D1-0001' })),
      paymentRecord('p1', 'o1', 40000),
    ]);
    await screen.mount(() => createElement(Harness, { props, today: TODAY }));
    await flush();
    const paymentsBefore = await paymentSnapshot(store);
    await clickCardAction('o1', 'wall-action-change');
    await flush(5);
    const sheet = byTestId(screen.container, 'wall-change-sheet')!;
    const day = (Array.from(sheet.querySelectorAll('[data-testid="wall-sheet-day"]')) as WebNode[])
      .find((node) => node.getAttribute('data-day') === '2026-12-23');
    await click(day!);
    await flush();
    const moved = await store.getRecord('order', 'o1');
    const traceAfterMove = String(moved?.fields.ruleOverrides ?? '[]');
    await store.applyPullPage([{
      ...moved!, lastOpId: 'recibo-de-otra-sesion', updatedBy: 'u2',
    }], {});
    await click(byTestId(screen.container, 'wall-undo')!);
    await flush();
    const after = await store.getRecord('order', 'o1');
    expect(after?.fields.deliveryDate).toBe('2026-12-23');
    expect(String(after?.fields.ruleOverrides ?? '[]')).toBe(traceAfterMove);
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('No se deshizo');
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);
  });

  it('invalida Deshacer también si otra sesión cambió la revisión aunque conserve la misma fecha', async () => {
    const { store, props } = await setupFixture([
      rec('order', 'o1', platformFields({ folio: 'D1-0001' })),
      paymentRecord('p1', 'o1', 40000),
    ]);
    await screen.mount(() => createElement(Harness, { props, today: TODAY }));
    await flush();
    const paymentsBefore = await paymentSnapshot(store);
    await clickCardAction('o1', 'wall-action-change');
    await flush(5);
    const sheet = byTestId(screen.container, 'wall-change-sheet')!;
    const day = (Array.from(sheet.querySelectorAll('[data-testid="wall-sheet-day"]')) as WebNode[])
      .find((node) => node.getAttribute('data-day') === '2026-12-23');
    await click(day!);
    await flush();
    const moved = await store.getRecord('order', 'o1');
    const traceAfterMove = String(moved?.fields.ruleOverrides ?? '[]');
    await store.applyPullPage([{
      entity: 'order', id: 'o1', revision: (moved?.revision ?? 1) + 1, lastOpId: null, updatedBy: 'u2',
      seq: (moved?.seq ?? 1) + 4, deleted: false, fields: { ...moved!.fields },
    }], {});
    await click(byTestId(screen.container, 'wall-undo')!);
    await flush();
    const after = await store.getRecord('order', 'o1');
    expect(after?.fields.deliveryDate).toBe('2026-12-23');
    expect(String(after?.fields.ruleOverrides ?? '[]')).toBe(traceAfterMove);
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('No se deshizo');
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);
  });

  it('mover desde Atrasados y deshacer a la fecha original pasa por el escritor común con corrección acotada', async () => {
    const { store, props } = await setupFixture([
      rec('order', 'tarde', platformFields({ folio: 'D1-0005', originRef: 'P-1005', deliveryDate: '2026-12-20' })),
      paymentRecord('p5', 'tarde', 40000),
    ]);
    await screen.mount(() => createElement(Harness, { props, today: TODAY }));
    await flush();
    const paymentsBefore = await paymentSnapshot(store);
    expect(screen.container.textContent).toContain('Atrasados');
    expect(screen.container.querySelector('[data-wall-card-id="tarde"]')).toBeTruthy();

    await clickCardAction('tarde', 'wall-action-change');
    await flush(5);
    const sheet = byTestId(screen.container, 'wall-change-sheet')!;
    const day = (Array.from(sheet.querySelectorAll('[data-testid="wall-sheet-day"]')) as WebNode[])
      .find((node) => node.getAttribute('data-day') === '2026-12-23');
    await click(day!);
    await flush();
    const moved = await store.getRecord('order', 'tarde');
    expect(moved?.fields.deliveryDate).toBe('2026-12-23');
    const traceAfterMove = JSON.parse(String(moved?.fields.ruleOverrides ?? '[]')) as unknown[];

    await click(byTestId(screen.container, 'wall-undo')!);
    await flush();
    const undone = await store.getRecord('order', 'tarde');
    expect(undone?.fields.deliveryDate).toBe('2026-12-20');
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('restaurada al');
    const traceAfterUndo = JSON.parse(String(undone?.fields.ruleOverrides ?? '[]')) as unknown[];
    expect(traceAfterUndo.length).toBeGreaterThan(traceAfterMove.length);
    expect(traceAfterUndo).toEqual(expect.arrayContaining(traceAfterMove));
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);
  });

  it('archiva un entregado con la marca reversible y Deshacer lo devuelve sin tocar pagos', async () => {
    const { store, props } = await setupFixture([
      rec('order', 'o2', deliveredFields({ folio: 'D1-0002' })),
      paymentRecord('p2', 'o2', 100000),
    ]);
    await screen.mount(() => createElement(Harness, { props, today: TODAY }));
    await flush();
    const paymentsBefore = await paymentSnapshot(store);
    expect(screen.container.querySelector('[data-wall-card-id="o2"]')).toBeTruthy();

    await clickCardAction('o2', 'wall-action-archive');
    await flush();
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('archivado');
    expect(readOrderMarks118(await store.listRecords(), 'o2').archivedAt).toBe(NOW);
    expect(screen.container.querySelector('[data-wall-card-id="o2"]')).toBeNull();
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);

    await click(byTestId(screen.container, 'wall-undo')!);
    await flush();
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('de vuelta en la Agenda');
    expect(readOrderMarks118(await store.listRecords(), 'o2').archivedAt).toBeNull();
    expect((await store.getRecord('orderMarks118', 'o2'))?.deleted).toBe(false);
    expect((await store.getRecord('order', 'o2'))?.deleted).toBe(false);
    expect(screen.container.querySelector('[data-wall-card-id="o2"]')).toBeTruthy();
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);
  });

  it('Cancelar solo abre el flujo existente de #648 y no escribe ni manda a Papelera', async () => {
    const { store, props } = await setupFixture([
      rec('order', 'o1', platformFields()),
      paymentRecord('p1', 'o1', 40000),
    ]);
    const onCancel = vi.fn();
    await screen.mount(() => createElement(Harness, { props, today: TODAY, onCancelOrder: onCancel }));
    await flush();
    const paymentsBefore = await paymentSnapshot(store);
    const before = await store.getRecord('order', 'o1');

    await clickCardAction('o1', 'wall-action-cancel');
    expect(onCancel).toHaveBeenCalledWith('o1');
    const after = await store.getRecord('order', 'o1');
    expect(after?.fields.state).toBe('confirmado');
    expect(after?.revision).toBe(before?.revision);
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);
    expect(readOrderMarks118(await store.listRecords(), 'o1').binnedAt).toBeNull();
  });

  it('Avanzar usa applyOrder117 cuando no hay saldo y abre cobro existente cuando hay saldo', async () => {
    const { store, props } = await setupFixture([
      rec('order', 'pagado', platformFields({ folio: 'D1-0003', originRef: 'P-1003' })),
      paymentRecord('p3', 'pagado', 100000),
      rec('order', 'debe', platformFields({ folio: 'D1-0004', originRef: 'P-1004', deliveryDate: '2026-12-22' })),
      paymentRecord('p4', 'debe', 40000),
    ]);
    const onDetailMode = vi.fn();
    await screen.mount(() => createElement(Harness, { props, today: TODAY, onDetailMode }));
    await flush();
    const paymentsBefore = await paymentSnapshot(store);

    await clickCardAction('pagado', 'wall-action-advance');
    await flush();
    const advanced = await store.getRecord('order', 'pagado');
    expect(advanced?.fields.state).toBe('en_produccion');
    expect(byTestId(screen.container, 'wall-notice')?.textContent).toContain('Armando');
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);

    await clickCardAction('debe', 'wall-action-advance');
    expect(onDetailMode).toHaveBeenCalledWith('debe', 'pay');
    const still = await store.getRecord('order', 'debe');
    expect(still?.fields.state).toBe('confirmado');
    expect(await paymentSnapshot(store)).toBe(paymentsBefore);
  });
});
