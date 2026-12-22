// Helpers puros y locales de la pared v1.18 (#656).
// #657 (E0) será dueño del motor común de filas, puntero/cancelación/foco/reducido y del menú compartido.
// #656 NO registra oyentes globales de mutación/menú ni un motor paralelo: solo consume este contrato mínimo y
// mantiene aquí la aritmética específica de pared (arrastre de post-it, pan en hueco y borde de semana).
import { WALL_THRESHOLDS_118 } from '../order/wall118';

export type WallPointerLike118 = {
  isPrimary?: boolean;
  button?: number;
  pointerId?: number;
  pointerType?: string;
  clientX: number;
  clientY: number;
};

export type WallKeyLike118 = { key: string; preventDefault?: () => void; stopPropagation?: () => void };

/**
 * Interfaz acordada con #657: cuando E0 publique sus helpers, se inyectan aquí sin duplicar listeners.
 * Cualquier campo ausente cae a la comprobación local mínima de la pared.
 */
export interface WallGestureBridge118 {
  isPrimaryPointer?: (event: WallPointerLike118) => boolean;
  isCancelKey?: (event: WallKeyLike118) => boolean;
  prefersReducedMotion?: () => boolean;
  focus?: (node: { focus?: () => void } | null) => void;
  announce?: (message: string) => void;
  suppressNextClick?: () => void;
}

export function isWallPrimaryPointer118(event: WallPointerLike118, bridge?: WallGestureBridge118): boolean {
  if (bridge?.isPrimaryPointer) return bridge.isPrimaryPointer(event);
  return event.isPrimary !== false && (event.button === undefined || event.button === 0);
}

export function isWallCancelKey118(event: WallKeyLike118, bridge?: WallGestureBridge118): boolean {
  if (bridge?.isCancelKey) return bridge.isCancelKey(event);
  return event.key === 'Escape';
}

export type CardDragStart118 = 'idle' | 'lift' | 'cancel';

/** Arrastre de post-it: 6 px para levantar; con dedo, el gesto vertical cede al scroll de la página. */
export function cardDragStart118(event: {
  dx: number;
  dy: number;
  touch: boolean;
  threshold?: number;
  cancelTouchVertical?: boolean;
}): CardDragStart118 {
  const threshold = event.threshold ?? WALL_THRESHOLDS_118.cardDragStartPx;
  if (Math.hypot(event.dx, event.dy) < threshold) return 'idle';
  if (event.touch && (event.cancelTouchVertical ?? WALL_THRESHOLDS_118.touchVerticalCancel)
    && Math.abs(event.dy) > Math.abs(event.dx)) return 'cancel';
  return 'lift';
}

export type WallPanStart118 = 'idle' | 'pan' | 'cancel';

/** Pan en un hueco: 10 px para agarrar, siempre horizontal (el vertical pertenece al scroll). */
export function wallPanStart118(event: { dx: number; dy: number; threshold?: number }): WallPanStart118 {
  const threshold = event.threshold ?? WALL_THRESHOLDS_118.wallPanStartPx;
  const absX = Math.abs(event.dx);
  const absY = Math.abs(event.dy);
  if (absX < threshold) {
    if (absY > threshold) return 'cancel';
    return 'idle';
  }
  if (absY > absX) return 'cancel';
  return 'pan';
}

export type WallRect118 = { left: number; right: number };
export type WallEdgeDecision118 = { scrollDir: -1 | 0 | 1; edge: -1 | 0 | 1; inHotZone: boolean };

/** Auto-scroll (48 px de zona, paso de 14) y borde semanal (56 px, pausa de 700 ms) al arrastrar una tarjeta. */
export function wallEdgeDecision118(input: {
  x: number;
  rect: WallRect118;
  innerWidth?: number;
  scrollLeft: number;
  clientWidth: number;
  scrollWidth: number;
  anchor: string;
  today: string;
  right?: number;
  hotZone?: number;
  scrollZone?: number;
}): WallEdgeDecision118 {
  const scrollZone = input.scrollZone ?? WALL_THRESHOLDS_118.edgeScrollZonePx;
  const hotZone = input.hotZone ?? WALL_THRESHOLDS_118.edgeHotZonePx;
  const scrollDir: -1 | 0 | 1 =
    input.x > input.rect.right - scrollZone ? 1 : input.x < input.rect.left + scrollZone ? -1 : 0;
  const rightBound = Math.min(input.rect.right, input.innerWidth ?? input.rect.right);
  const leftBound = Math.max(input.rect.left, 0);
  const atEnd = input.scrollLeft + input.clientWidth >= input.scrollWidth - (input.right ?? 2);
  const atStart = input.scrollLeft <= (input.right ?? 2);
  const canBack = input.anchor > input.today;
  const edge: -1 | 0 | 1 =
    input.x > rightBound - hotZone && atEnd
      ? 1
      : input.x < leftBound + hotZone && atStart && canBack
        ? -1
        : 0;
  return { scrollDir, edge, inHotZone: edge !== 0 };
}

export type WallPanMetrics118 = {
  scrollLeft: number;
  over: number;
  translate: number;
  ready: -1 | 0 | 1;
};

/** Resistencia 0.35 al intentar ir antes de hoy, seguimiento 0.6, tope 170 px y cambio sobre 90 px. */
export function wallPanMetrics118(input: {
  startScroll: number;
  dx: number;
  maxScroll: number;
  canBack: boolean;
  resistance?: number;
  follow?: number;
  maxPull?: number;
  switchOver?: number;
}): WallPanMetrics118 {
  const resistance = input.resistance ?? WALL_THRESHOLDS_118.pullResistance;
  const follow = input.follow ?? WALL_THRESHOLDS_118.pullFollow;
  const maxPull = input.maxPull ?? WALL_THRESHOLDS_118.pullMaxPx;
  const switchOver = input.switchOver ?? WALL_THRESHOLDS_118.weekSwitchOverPx;
  let want = input.startScroll - input.dx;
  let over = 0;
  if (want < 0) {
    over = -want;
    want = 0;
  } else if (want > input.maxScroll) {
    over = input.maxScroll - want;
    want = input.maxScroll;
  }
  if (over > 0 && !input.canBack) over *= resistance;
  const translate = Math.sign(over) * Math.min(maxPull, Math.abs(over) * follow);
  const ready: -1 | 0 | 1 =
    over < -switchOver ? 1 : over > switchOver && input.canBack ? -1 : 0;
  return { scrollLeft: want, over, translate, ready };
}

export function edgeScrollStep118(direction: -1 | 0 | 1, step = WALL_THRESHOLDS_118.edgeScrollStepPx): number {
  return direction === 0 ? 0 : direction * step;
}
