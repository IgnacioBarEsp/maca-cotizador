import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { WorkshopNotice117 } from '../order/notices117';
import { Notices117, type Notices117Props } from './Notices117.web';

const notices: WorkshopNotice117[] = [
  { id: 'o1', version: 'v1', group: 'pedidos', kind: 'hoy', title: 'Rosa Medina', detail: 'Hoy · 10:00 · Resta $120.00', target: { kind: 'order', orderId: 'o1' }, late: false },
  { id: 'o2', version: 'v2', group: 'pedidos', kind: 'vencido', title: 'Ramo Luna', detail: 'Ya pasó · 20 dic', target: { kind: 'order', orderId: 'o2' }, late: true },
  { id: 'c1', version: 'v1', group: 'cobros', kind: 'pago-por-revisar', title: 'Pago de Sol', detail: 'Revisar movimiento', target: { kind: 'review', orderId: 'o3' }, late: false },
  { id: 'q1', version: 'v1', group: 'cotizaciones', kind: 'borrador-con-cambio', title: 'Borrador', detail: 'Cambió la receta', target: { kind: 'quotes', quoteId: 'q1' }, late: false },
  { id: 'f1', version: 'v1', group: 'fechas', kind: 'fecha', title: 'Día de las Madres', detail: 'Falta una semana', target: { kind: 'dates' }, late: false },
  { id: 'p1', version: 'v1', group: 'personas', kind: 'solicitud', title: 'Ana', detail: 'Pide acceso', target: { kind: 'people', uid: 'u1' }, late: false },
];

function props(extra: Partial<Notices117Props> = {}): Notices117Props {
  return {
    notices,
    hiddenCount: 0,
    onDismiss: () => true,
    onUndo: () => null,
    onRecover: () => 0,
    onOpen: vi.fn(),
    onAgenda: () => {},
    onBack: () => {},
    variant118: true,
    ...extra,
  };
}

const html = (extra: Partial<Notices117Props> = {}) => renderToStaticMarkup(createElement(Notices117, props(extra)));

describe('Avisos navegables v1.18 (#651, P-134)', () => {
  it('muestra campana, pizarrón con conteos reales y filtros reales por grupo', () => {
    const page = html();
    expect(page).toContain('notices118');
    expect(page).toContain('data-testid="notices-bell"');
    expect(page).toContain('data-testid="notices-board"');
    expect(page).toContain('data-testid="notices-filter-pedidos"');
    expect(page).toContain('data-testid="notices-filter-all"');
    expect(page).toContain('data-notice-group="pedidos"');
    expect(page).toContain('data-notice-group="cobros"');
    expect(page).toContain('data-notice-group="cotizaciones"');
    expect(page).toContain('data-notice-group="fechas"');
    expect(page).toContain('data-notice-group="personas"');
    expect((page.match(/data-testid="notice-open"/g) ?? [])).toHaveLength(6);
    expect(page).toContain('Rosa Medina');
    expect(page).toContain('Resta $120.00');
    expect(page).toContain('Descartar Rosa Medina');
  });

  it('el filtro de un grupo vacío se deshabilita y no inventa conteos', () => {
    const page = html({ notices: notices.filter((notice) => notice.group === 'pedidos') });
    expect(page).toContain('data-testid="notices-filter-pedidos"');
    expect(page).toMatch(/data-testid="notices-filter-cobros"[^>]*disabled=""/);
    expect(page).not.toContain('data-notice-group="cobros"');
  });

  it('conserva deshacer, recuperar avisos y foco de retorno', () => {
    const page = html({ hiddenCount: 2, lastDismissed: notices[0]!, focusNoticeId: 'o1', focusToken: 3 });
    expect(page).toContain('data-testid="notices-undo-bar"');
    expect(page).toContain('data-testid="notices-recover"');
    expect(page).toContain('Recuperar avisos descartados');
    expect(page).toContain('Descartaste «Rosa Medina».');
  });

  it('sin avisos explica el vacío y ofrece Agenda sin romper la pantalla', () => {
    const page = html({ notices: [] });
    expect(page).toContain('data-testid="notices-empty"');
    expect(page).toContain('Estás al día. La agenda sigue disponible.');
    expect(page).toContain('data-testid="notices-agenda"');
  });
});
