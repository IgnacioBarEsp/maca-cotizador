export type WorkshopTab117 = 'home' | 'agenda' | 'clients' | 'more';

export type WorkshopTarget117 = WorkshopTab117 | 'alerts' | 'account';

export const WORKSHOP_TABS117: readonly { id: WorkshopTab117; label: string }[] = [
  { id: 'home', label: 'Cotizar' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'clients', label: 'Clientes' },
  { id: 'more', label: 'Más' },
];

function safeCount117(value: number): number {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

export function alertSummary117(total: number, late: number): { label: string; badge: string; dot: boolean } {
  const safeTotal = safeCount117(total);
  const safeLate = Math.min(safeCount117(late), safeTotal);
  const lateText = safeLate > 0
    ? ` · ${safeLate} ${safeLate === 1 ? 'pedido vencido' : 'pedidos vencidos'}`
    : '';
  return {
    label: `Avisos · ${safeTotal}${lateText}`,
    badge: safeLate > 0 ? (safeLate > 9 ? '9+' : String(safeLate)) : '',
    dot: safeTotal > 0 && safeLate === 0,
  };
}

export type DockRect117 = {
  id: WorkshopTab117;
  x: number;
  y: number;
  width: number;
  height: number;
};

export function dockHit117(rects: readonly DockRect117[], x: number, y: number): WorkshopTab117 | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (rects.length !== 4) return null;

  const seen = new Set<WorkshopTab117>();
  for (const rect of rects) {
    if (seen.has(rect.id)) return null;
    if (
      !Number.isFinite(rect.x) ||
      !Number.isFinite(rect.y) ||
      !Number.isFinite(rect.width) ||
      !Number.isFinite(rect.height) ||
      rect.width <= 0 ||
      rect.height <= 0
    ) {
      return null;
    }
    seen.add(rect.id);
  }
  if (seen.size < 4) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const rect of rects) {
    minX = Math.min(minX, rect.x);
    maxX = Math.max(maxX, rect.x + rect.width);
    minY = Math.min(minY, rect.y);
    maxY = Math.max(maxY, rect.y + rect.height);
  }
  const inside =
    x >= minX - 12 &&
    x <= maxX + 12 &&
    y >= minY - 26 &&
    y <= maxY + 26;
  if (!inside) return null;

  let best: WorkshopTab117 | null = null;
  let bestDistance = Infinity;
  for (const rect of rects) {
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    const dx = x - cx;
    const dy = y - cy;
    const distance = dx * dx + dy * dy;
    if (best === null || distance < bestDistance) {
      bestDistance = distance;
      best = rect.id;
    }
  }
  return best;
}

export function dragIntent117(dx: number, dy: number): 'wait' | 'cancel' | 'drag' {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return 'cancel';
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);
  if (absDy > 10 && absDy > absDx) return 'cancel';
  if (absDx < 8) return 'wait';
  return 'drag';
}
