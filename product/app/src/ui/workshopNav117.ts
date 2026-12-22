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

export type DockLayout118 = {
  columns: 4 | 2;
  twoRows: boolean;
  fontSize: number;
  iconAbove: boolean;
  labelsNowrap: true;
};

/**
 * Reflujo v1.18 del dock (#651): conserva siempre los cuatro destinos, icono, foco y rótulo completo.
 * Con zoom 200 % o ancho insuficiente pasa a 2×2 con el icono arriba y el texto sin partir por letra;
 * nunca oculta destinos ni corta palabras. `scale` es la escala efectiva de texto del shell.
 */
export function dockLayout118(
  width: number,
  scale: number,
  longestLabelLength: number,
  platformWeb = true,
): DockLayout118 {
  const safeScale = Number.isFinite(scale) ? Math.min(2.8, Math.max(1, scale)) : 1;
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 360;
  const mobile = safeWidth < 851;
  const charWidth = platformWeb ? 0.52 : 0.62;
  const mobileBase = safeWidth <= 345 ? 12 : 12.64;
  const desktopBase = safeWidth <= 1050 ? 14.24 : 15.04;
  const base = mobile ? mobileBase : desktopBase;
  const fontSize = base * safeScale;
  const estimatedLabel = Math.max(1, longestLabelLength) * fontSize * charWidth;
  const icon = 25;
  const gap = safeScale >= 1.5 ? 4 : 6;
  const horizontalPad = mobile ? 4 : 14;
  // En teléfono el icono va encima del rótulo también en una fila; solo el texto compite por el ancho.
  // En escritorio la fila de cuatro lleva icono y rótulo lado a lado; si no cabe, pasa a 2×2 con icono arriba.
  const neededPerTab = mobile
    ? estimatedLabel + horizontalPad
    : estimatedLabel + icon + gap + horizontalPad;
  const perTab = safeWidth / 4;
  const twoRows = estimatedLabel > 0 && perTab < neededPerTab;
  return {
    columns: twoRows ? 2 : 4,
    twoRows,
    fontSize,
    iconAbove: twoRows,
    labelsNowrap: true,
  };
}

export function dragIntent117(dx: number, dy: number): 'wait' | 'cancel' | 'drag' {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return 'cancel';
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);
  if (absDy > 10 && absDy > absDx) return 'cancel';
  if (absDx < 8) return 'wait';
  return 'drag';
}
