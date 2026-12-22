import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import { readOrders } from '../order/repository';
import { readOrderMarks118 } from '../order/marks118';
import { MisPedidos118 } from './MisPedidos118.web';
import { Agenda117 } from './Agenda117.web';
import { Bin555 } from './Bin555.web';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { BinEntry555, BinScreenPort555 } from '../catalog/bin555';
import { byTestId, byText, click, propsOf, settle, webScreen } from '../test/webDom';

const screen = webScreen();
const all = (id: string) => screen.container.querySelectorAll(`[data-testid="${id}"]`);
const NOW = '2026-12-21T18:00:00.000Z';
const DELIVERED_AT = '2026-12-21T16:00:00.000Z';
const DELIVERED_EVENT = {
  deliveredAt: DELIVERED_AT, deliveryCapturedAt: '2026-12-21T16:05:00.000Z',
  deliveryCapturedBy: 'u1', receiverName: 'Persona ficticia', receiverRelation: null,
};

function orderFields(patch: Fields = {}): Fields {
  return {
    quoteId: 'quote', folio: 'D1-0001', createdAt: NOW, createdBy: 'u1', origin: 'propio',
    description: 'Ramo ficticio', lines: '[{"type":"ajuste","label":"Lazo","amountCents":100,"applyFactor":false}]',
    itemsCents: 100, shippingCents: 0, totalCents: 100, deliveryDate: '2026-12-21',
    state: 'confirmado', stateHistory: '[]', modality: 'recoleccion', ...patch,
  };
}

function deliveredFields(patch: Fields = {}): Fields {
  return orderFields({ state: 'entregado', ...DELIVERED_EVENT, deliveryHistory: JSON.stringify([DELIVERED_EVENT]), ...patch });
}

function cancelledFields(): Fields {
  return orderFields({
    state: 'cancelado', cancelledAt: NOW, cancelOutcome: 'credito', cancelNote: 'Acuerdo ficticio',
    stateHistory: JSON.stringify([{ from: 'confirmado', to: 'cancelado', at: NOW, by: 'u1' }]),
  });
}

const rec = (entity: LocalRecord['entity'], id: string, fields: Fields, revision = 1): LocalRecord => ({
  entity, id, revision, seq: revision, deleted: false, lastOpId: null, updatedBy: null, fields,
});

async function fixture(records: LocalRecord[], admin = true) {
  const store = new MemoryRecordStore();
  await store.applyPullPage(records, {});
  let n = 0;
  const deps = {
    store, newId: () => `id-${++n}`, now: () => NOW, author: 'u1',
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, () => `id-${++n}`),
  };
  const load = async (): Promise<AgendaItem117[]> => {
    const orders = readOrders(await store.listRecords()).orders;
    return orders.map((order) => ({
      order,
      meta: { buyer: order.folio === 'D1-0002' ? 'Rosa Ficticia' : 'LA-a Ficticia', channel: 'WhatsApp', job: 'Encargo ficticio' } as AgendaItem117['meta'],
      payments: [], paid: 40, balance: order.folio === 'D1-0001' ? 60 : 0,
      turn: '12:00', stage: order.state, photoKey: null, blocked: false,
    }));
  };
  const props = {
    port: { deps, current: () => true },
    ctx: {}, photos: {} as OrdersProps117['photos'], current: () => true,
    mutate: async <T,>(work: (d: typeof deps, live?: () => boolean) => Promise<T>) => await work(deps, () => true),
    home: () => undefined, canWrite: () => true, isAdmin: admin,
  } as unknown as OrdersProps117;
  return { store, deps, props, load };
}

// La agenda usa el día de hoy: sin fijarlo, los pedidos del 21 dejan de verse al día siguiente.
beforeEach(() => { vi.restoreAllMocks(); vi.setSystemTime(NOW); });
afterEach(() => { vi.useRealTimers(); delete process.env.EXPO_PUBLIC_QUOTE_MARKS118_ENABLED; });

describe('Mis pedidos v1.18 (#648)', () => {
  it('lists delivered rows with stamp, total and rest, archives and unarchives with effective exclusion, and trashes with Deshacer', async () => {
    const { store, props, load } = await fixture([rec('order', 'o1', deliveredFields())]);
    const openOrder = vi.fn();
    await screen.mount(() => createElement(MisPedidos118, { props, load, openOrder, admin: true }));
    await settle(10);
    expect(byTestId(screen.container, 'mis-pedidos-counts')?.textContent).toContain('1 entregados');
    expect(byTestId(screen.container, 'mis-pedidos-row')?.textContent).toContain('Entregado');
    expect(byTestId(screen.container, 'mis-pedidos-row')?.textContent).toContain('Resta');
    expect(screen.container.querySelector('.k16-ramo')).toBeTruthy();
    await click(byTestId(screen.container, 'mis-pedidos-open')!);
    expect(openOrder).toHaveBeenCalledWith('o1');

    await click(byTestId(screen.container, 'mis-pedidos-archive')!);
    await settle(10);
    expect(byTestId(screen.container, 'mis-pedidos-notice')?.textContent).toContain('archivado');
    expect(readOrderMarks118(await store.listRecords(), 'o1').archivedAt).toBe(NOW);
    expect(byTestId(screen.container, 'mis-pedidos-counts')?.textContent).toContain('0 entregados · 1 archivados');
    await click(byTestId(screen.container, 'mis-pedidos-tab-archivados')!);
    expect(byTestId(screen.container, 'mis-pedidos-row')?.textContent).toContain('Archivado');

    await click(byTestId(screen.container, 'mis-pedidos-unarchive')!);
    await settle(10);
    const marks = readOrderMarks118(await store.listRecords(), 'o1');
    expect(marks.archivedAt).toBeNull();
    expect(marks.autoArchiveExcludedFor).toBe(DELIVERED_AT);

    await click(byTestId(screen.container, 'mis-pedidos-tab-entregados')!);
    await click(byTestId(screen.container, 'mis-pedidos-trash')!);
    await settle(10);
    expect(readOrderMarks118(await store.listRecords(), 'o1').binnedAt).toBe(NOW);
    expect(byTestId(screen.container, 'mis-pedidos-notice')?.textContent).toContain('Papelera');
    await click(byTestId(screen.container, 'mis-pedidos-undo')!);
    await settle(10);
    expect(readOrderMarks118(await store.listRecords(), 'o1').binnedAt).toBeNull();
    expect(byTestId(screen.container, 'mis-pedidos-notice')?.textContent).toContain('de vuelta en Mis pedidos');
  });

  it('cumple los mínimos y la alineación P-134 a 360: wrap 20, acciones 48, búsqueda con ramo y sin píldoras', async () => {
    const { props, load } = await fixture([
      rec('order', 'o1', deliveredFields()),
      rec('order', 'o2', deliveredFields({ folio: 'D1-0002' })),
      rec('order', 'o3', deliveredFields({ folio: 'D1-0003' })),
      rec('order', 'o4', deliveredFields({ folio: 'D1-0004' })),
    ]);
    await screen.mount(() => createElement(MisPedidos118, { props, load, openOrder: vi.fn(), admin: true }));
    await settle(10);
    const css = screen.container.querySelector('style')?.textContent ?? '';
    expect(css).toContain('.orders118.misPedidos118>.wrap{width:100%;max-width:1180px;margin-inline:auto;padding:20px 20px 96px;min-width:0}');
    expect(css).toContain('.orders118 .k16-b{display:inline-flex;align-items:center;gap:6px;min-height:48px');
    expect(css).not.toContain('min-height:44px');
    expect(css).not.toContain('border-radius:999px');
    expect(css).toContain('.orders118 .k16-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:2px 0 3px}');
    expect(css).toContain('.orders118 .k16-seg>button[aria-checked="true"] .k16-tab-w::after');
    const search = byTestId(screen.container, 'mis-pedidos-search')!;
    expect(search.getAttribute('placeholder')).toBe('Busca por clienta, ramo o folio');
    expect(search.getAttribute('aria-label')).toBe('Busca por clienta, ramo o folio');
    expect(screen.container.querySelector('.k16-busca')?.querySelector('svg')).toBeTruthy();
    const entregados = byTestId(screen.container, 'mis-pedidos-tab-entregados')!;
    expect(entregados.getAttribute('aria-checked')).toBe('true');
    expect(entregados.getAttribute('aria-pressed')).toBeNull();
    expect(entregados.getAttribute('tabindex')).toBe('0');
    const group = screen.container.querySelector('.k16-seg')!;
    await act(async () => {
      await propsOf(group)!.onKeyDown({ key: 'ArrowRight', currentTarget: group, preventDefault() {}, stopPropagation() {} });
    });
    await settle(4);
    const archivados = byTestId(screen.container, 'mis-pedidos-tab-archivados')!;
    expect(archivados.getAttribute('aria-checked')).toBe('true');
    expect(archivados.getAttribute('aria-pressed')).toBeNull();
    expect(screen.document.activeElement).toBe(archivados);
  });

  it('shows cancelled orders (new and legacy) with admin-only Reactivar and keeps them out of the old Papelera', async () => {
    const { props, load } = await fixture([
      rec('order', 'new', cancelledFields()),
      rec('orderMarks118', 'new', { createdBy: 'u1', createdAt: NOW, orderId: 'new', cancelledAt118: NOW }),
      rec('order', 'legacy', { ...cancelledFields(), folio: 'D1-0002' }),
    ]);
    await screen.mount(() => createElement(MisPedidos118, { props, load, openOrder: vi.fn(), admin: true }));
    await settle(10);
    await click(byTestId(screen.container, 'mis-pedidos-tab-cancelados')!);
    expect(all('mis-pedidos-row')).toHaveLength(2);
    expect(all('mis-pedidos-reopen')).toHaveLength(2);
    expect(byTestId(screen.container, 'mis-pedidos-row')?.textContent).toContain('Cancelado');
    const reopenTrigger = all('mis-pedidos-reopen')[0]!;
    reopenTrigger.focus();
    await click(reopenTrigger);
    const reopenDialog = byTestId(screen.container, 'mis-pedidos-reopen-dialog')!;
    expect(reopenDialog.textContent).toContain('crédito a favor');
    expect(reopenDialog.open).toBe(true);
    const keepCancelled = byText(reopenDialog, 'Conservar cancelado', 'button')!;
    expect(screen.document.activeElement).toBe(keepCancelled);
    await act(async () => {
      await propsOf(reopenDialog)!.onCancel({ preventDefault() {}, stopPropagation() {} });
    });
    await settle(4);
    expect(byTestId(screen.container, 'mis-pedidos-reopen-dialog')).toBeNull();
    expect(screen.document.activeElement).toBe(reopenTrigger);
    await click(reopenTrigger);
    await click(byTestId(screen.container, 'mis-pedidos-reopen-confirm')!);
    await settle(10);
    expect(byTestId(screen.container, 'mis-pedidos-notice')?.textContent).toContain('Reactivación pendiente');
    await screen.unmount();

    const nonAdmin = await fixture([rec('order', 'new', cancelledFields())], false);
    await screen.mount(() => createElement(MisPedidos118, { props: nonAdmin.props, load: nonAdmin.load, openOrder: vi.fn(), admin: false }));
    await settle(10);
    await click(byTestId(screen.container, 'mis-pedidos-tab-cancelados')!);
    expect(all('mis-pedidos-reopen')).toHaveLength(0);
  });
  it('en Agenda la caja archiva un entregado de forma reversible y el cesto de un activo abre Cancelar', async () => {
    const { props, deps, load } = await fixture([
      rec('order', 'o1', deliveredFields()),
      rec('order', 'o2', orderFields({ folio: 'D1-0002' })),
    ]);
    const rows = await load();
    const h = {
      rows, selected: null, busy: false, error: '', notice: '', conflictId: '',
      open: vi.fn(), back: vi.fn(), refresh: vi.fn(), dismissNotice: vi.fn(async () => true),
      run: vi.fn(async () => true), runOn: vi.fn(async () => true), lastError: () => '',
      writeDeferred: vi.fn(async () => true),
    } as never;
    const onCancel = vi.fn();
    await screen.mount(() => createElement(Agenda117, { props, h, onCancelOrder: onCancel }));
    await click(all('ag-archive')[0]!);
    await settle(10);
    expect(byTestId(screen.container, 'ag-action-notice')?.textContent).toContain('archivado');
    expect((await deps.store.getRecord('orderMarks118', 'o1'))?.fields.archivedAt118).toBe(NOW);
    await click(all('ag-cancel')[0]!);
    expect(onCancel).toHaveBeenCalledWith('o2');
  });
});

describe('Papelera única F10 sobre sidecar de pedidos y cotizaciones (#648/#647)', () => {
  const baseEntry = (patch: Partial<BinEntry555>): BinEntry555 => ({
    kind: 'order', id: 'x', name: 'Ficticio', folio: null, recipient: null, since: NOW, retired: false,
    outcome: null, returnsTo: null, advanceAgain: false, refundCents: 0, refundReceipts: [],
    state: null, deliveryDate: null, ...patch,
  });

  it('muestra papelitos por tipo, recupera pedido y cotización desde su sidecar y pide administración', async () => {
    const order = baseEntry({ kind: 'order', id: 'o1', name: 'Ramo ficticio', folio: 'D1-0001', binnedByMark: true, state: 'entregado' });
    const quote = baseEntry({ kind: 'quote', id: 'q1', name: 'Cotización ficticia', since: NOW, quoteStatus: 'enviada', binnedByMark: true });
    const restored: BinEntry555[] = [];
    const port: BinScreenPort555 = {
      load: async () => [order, quote],
      admin: true,
      restore: async (entry) => {
        restored.push(entry);
        return { status: 'pending', opId: `op-${entry.id}` };
      },
      reactivate: async () => ({ status: 'reactivated', returnsTo: 'confirmado' }),
      restoreState: async () => ({ status: 'pending', opId: 'op' }),
    };
    await screen.mount(() => createElement(Bin555, { port, snapshot: 'a', back: () => undefined }));
    await settle(10);
    expect(all('bin-row')).toHaveLength(2);
    expect(byTestId(screen.container, 'bin-filter-quote')).toBeTruthy();
    expect(screen.container.textContent).toContain('Pedido');
    expect(screen.container.textContent).toContain('Cotización');
    const restoreButtons = all('bin-restore');
    expect(restoreButtons).toHaveLength(2);
    await click(restoreButtons[0]!);
    await settle(10);
    expect(restored[0]?.id).toBe('o1');
    expect(restored[0]?.binnedByMark).toBe(true);
    expect(byTestId(screen.container, 'bin-status')?.textContent).toContain('Recuperación pendiente');
    await screen.unmount();

    const noAdmin: BinScreenPort555 = { ...port, admin: false, restore: async () => ({ status: 'restored' }) };
    await screen.mount(() => createElement(Bin555, { port: noAdmin, snapshot: 'b', back: () => undefined }));
    await settle(10);
    expect(all('bin-ask-admin')).toHaveLength(1);
    expect(all('bin-restore')).toHaveLength(0);
  });

  it('conserva un cancelado antiguo con Reactivar y no confunde el cesto con una Papelera paralela', async () => {
    const legacy = baseEntry({
      kind: 'order', id: 'old', name: 'Pedido antiguo', folio: 'D1-0009', outcome: 'credito',
      returnsTo: 'confirmado', state: 'cancelado',
    });
    const port: BinScreenPort555 = {
      load: async () => [legacy],
      admin: true,
      restore: async () => ({ status: 'restored' }),
      reactivate: async () => ({ status: 'pending', opId: 'op-r', returnsTo: 'confirmado' }),
      reactivateState: async () => ({ status: 'pending', opId: 'op-r' }),
    };
    await screen.mount(() => createElement(Bin555, { port, snapshot: 'c', back: () => undefined }));
    await settle(10);
    expect(all('bin-reactivate')).toHaveLength(1);
    expect(byText(screen.container, 'Reactivar', 'button')).toBeTruthy();
  });
});
