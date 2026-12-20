import { afterEach, describe, expect, it, vi } from 'vitest';
import { FLOWS } from '../flows/registry';
import { moreRows117 } from './moreMenu117';
import {
  focusReviewHeading117,
  focusReviewRow117,
  restoreReviewFocus117,
  reviewRowSelectors117,
} from './PaymentReview117.web';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('#605: entrada global de Pagos por revisar', () => {
  it('F-23 declara la entrada desde Más, la bandeja global, el retorno por origen y el estado sin permiso', () => {
    const flow = FLOWS.flows.find((entry) => entry.id === 'F-23');
    expect(flow).toBeDefined();
    expect(flow!.tab).toBe('pedidos');
    expect(flow!.trigger).toContain('Más › «Pagos por revisar»');
    expect(flow!.steps.some((step) => step.screen === 'PaymentReview117' && step.action.includes('bandeja global'))).toBe(true);
    expect(flow!.steps.some((step) => step.result.includes('Todos los pagos están revisados.'))).toBe(true);
    expect(flow!.steps.some((step) => step.action.includes('Sin permiso de pedidos'))).toBe(true);
    expect(flow!.exit).toContain('regresa a Más');
    expect(flow!.exit).toContain('al pedido');
  });

  it('la fila de Más sigue disponible sin permisos para explicar el estado al abrir, y conserva su destino review', () => {
    const rows = moreRows117({
      admin: false,
      canEditCatalog: false,
      hasBin: false,
      pending: 0,
      accountName: null,
    });
    const review = rows.find((row) => row.id === 'review');
    expect(review).toBeDefined();
    expect(review!.target).toBe('review');
    expect(review!.title).toBe('Pagos por revisar');
  });

  it('#605: al volver del detalle enfoca la fila vigente por ID pago/pedido con locator seguro', () => {
    expect(reviewRowSelectors117('ord"1', 'pay\\1')).toEqual([
      '[data-testid="review-row"][data-review-order="ord\\"1"][data-review-payment="pay\\\\1"]',
    ]);
    const row = { focus: vi.fn(), isConnected: true };
    const heading = { focus: vi.fn(), isConnected: true };
    const selector = reviewRowSelectors117('orden-1', 'pago-1')[0]!;
    const querySelector = vi.fn((value: string) => {
      if (value === selector) return row;
      if (value === '[data-testid="review-title"]') return heading;
      return null;
    });
    vi.stubGlobal('document', { querySelector });
    expect(restoreReviewFocus117('orden-1', 'pago-1')).toBe(true);
    expect(querySelector).toHaveBeenCalledWith(selector);
    expect(row.focus).toHaveBeenCalledTimes(1);
    expect(heading.focus).not.toHaveBeenCalled();
  });

  it('#605: si la fila ya no está o quedó desmontada enfoca el encabezado sin tocar el nodo viejo', () => {
    const detached = { focus: vi.fn(), isConnected: false };
    const heading = { focus: vi.fn(), isConnected: true };
    const querySelector = vi.fn((value: string) => {
      if (value.startsWith('[data-testid="review-row"]')) return detached;
      if (value === '[data-testid="review-title"]') return heading;
      return null;
    });
    vi.stubGlobal('document', { querySelector });
    expect(focusReviewRow117('orden-1', 'pago-1')).toBe(false);
    expect(detached.focus).not.toHaveBeenCalled();
    expect(focusReviewHeading117()).toBe(true);
    expect(heading.focus).toHaveBeenCalledTimes(1);
    expect(restoreReviewFocus117('orden-1', 'pago-1')).toBe(true);
    expect(heading.focus).toHaveBeenCalledTimes(2);
    expect(detached.focus).not.toHaveBeenCalled();
  });
});
