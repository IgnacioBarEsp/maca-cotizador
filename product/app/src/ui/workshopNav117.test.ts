import { describe, expect, it } from 'vitest';
import { WORKSHOP_TABS117, alertSummary117, dockHit117, dragIntent117, type DockRect117 } from './workshopNav117';

const row: readonly DockRect117[] = [
  { id: 'home', x: 0, y: 0, width: 50, height: 50 },
  { id: 'agenda', x: 50, y: 0, width: 50, height: 50 },
  { id: 'clients', x: 100, y: 0, width: 50, height: 50 },
  { id: 'more', x: 150, y: 0, width: 50, height: 50 },
];
const grid: readonly DockRect117[] = [
  { id: 'home', x: 0, y: 0, width: 80, height: 40 },
  { id: 'agenda', x: 80, y: 0, width: 80, height: 40 },
  { id: 'clients', x: 0, y: 40, width: 80, height: 40 },
  { id: 'more', x: 80, y: 40, width: 80, height: 40 },
];

describe('workshopNav117', () => {
  it('keeps the dock order and labels', () => {
    expect(WORKSHOP_TABS117).toEqual([
      { id: 'home', label: 'Cotizar' },
      { id: 'agenda', label: 'Agenda' },
      { id: 'clients', label: 'Clientes' },
      { id: 'more', label: 'Más' },
    ]);
  });

  it('formats alert summaries and badges', () => {
    expect(alertSummary117(0, 0)).toEqual({ label: 'Avisos · 0', badge: '', dot: false });
    expect(alertSummary117(3, 0)).toEqual({ label: 'Avisos · 3', badge: '', dot: true });
    expect(alertSummary117(3, 1)).toEqual({ label: 'Avisos · 3 · 1 pedido vencido', badge: '1', dot: false });
    expect(alertSummary117(12, 1)).toEqual({ label: 'Avisos · 12 · 1 pedido vencido', badge: '1', dot: false });
    expect(alertSummary117(12, 10)).toEqual({ label: 'Avisos · 12 · 10 pedidos vencidos', badge: '9+', dot: false });
  });

  it('sanitizes counts and bounds late alerts', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1, 2.5, -1]) {
      expect(alertSummary117(bad, 2)).toEqual({ label: 'Avisos · 0', badge: '', dot: false });
    }
    expect(alertSummary117(4, 1.5)).toEqual({ label: 'Avisos · 4', badge: '', dot: true });
    expect(alertSummary117(2, 5)).toEqual({ label: 'Avisos · 2 · 2 pedidos vencidos', badge: '2', dot: false });
  });

  it('classifies drag intent', () => {
    expect(dragIntent117(Number.NaN, 0)).toBe('cancel');
    expect(dragIntent117(0, Number.POSITIVE_INFINITY)).toBe('cancel');
    expect(dragIntent117(3, 11)).toBe('cancel');
    expect(dragIntent117(7.99, 0)).toBe('wait');
    expect(dragIntent117(0, 10)).toBe('wait');
    expect(dragIntent117(8, 0)).toBe('drag');
    expect(dragIntent117(-8, 0)).toBe('drag');
  });

  it('assigns desktop inter-tab gaps to the nearest tab', () => {
    const gapped: readonly DockRect117[] = row.map((rect, index) => ({ ...rect, x: index * 92 }));
    expect(dockHit117(gapped, 70, 25)).toBe('home');
    expect(dockHit117(gapped, 72, 25)).toBe('agenda');
    expect(dockHit117(gapped, 339, 25)).toBeNull();
  });

  it('hits the nearest tab in a single row including tolerance bounds', () => {
    expect(dockHit117(row, -12, -26)).toBe('home');
    expect(dockHit117(row, 50, 25)).toBe('home');
    expect(dockHit117(row, 51, 25)).toBe('agenda');
    expect(dockHit117(row, 175, 25)).toBe('more');
    expect(dockHit117(row, 212, 25)).toBe('more');
    expect(dockHit117(row, 25, 76)).toBe('home');
    expect(dockHit117(row, -13, 25)).toBeNull();
    expect(dockHit117(row, 213, 25)).toBeNull();
    expect(dockHit117(row, 25, -27)).toBeNull();
    expect(dockHit117(row, 25, 77)).toBeNull();
  });

  it('hits nearest tab in a 2x2 grid and honors tie order', () => {
    expect(dockHit117(grid, 80, 60)).toBe('clients');
    expect(dockHit117(grid, 130, 15)).toBe('agenda');
    expect(dockHit117(grid, 60, 90)).toBe('clients');
    expect(dockHit117(grid, 172, 106)).toBe('more');
    expect(dockHit117(grid, 173, 60)).toBeNull();
    expect(dockHit117(grid, 120, 107)).toBeNull();
  });

  it('rejects incomplete, duplicate, and invalid dock geometry', () => {
    expect(dockHit117(row.slice(0, 3), 25, 25)).toBeNull();
    expect(dockHit117(row.map((rect) => ({ ...rect, id: rect.id === 'more' ? 'home' : rect.id })), 25, 25)).toBeNull();
    expect(dockHit117(row.map((rect) => (rect.id === 'home' ? { ...rect, x: Number.NaN } : rect)), 25, 25)).toBeNull();
    expect(dockHit117(row.map((rect) => (rect.id === 'home' ? { ...rect, width: 0 } : rect)), 25, 25)).toBeNull();
    expect(dockHit117(row.map((rect) => (rect.id === 'home' ? { ...rect, height: -1 } : rect)), 25, 25)).toBeNull();
    expect(dockHit117(row.map((rect) => (rect.id === 'home' ? { ...rect, y: Number.POSITIVE_INFINITY } : rect)), 25, 25)).toBeNull();
  });
});
