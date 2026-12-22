import { describe, expect, it } from 'vitest';
import {
  clicSuprimidoGestos118,
  esMovimientoReducido118,
  esPunteroPrimario118,
  esTeclaCancelacion118,
  gestosBloqueados118,
  suprimirClicGestos118,
} from './gestosWeb118';
import { crearPuentePared118 } from './gestosAdaptadores118';
import {
  cardDragStart118,
  edgeScrollStep118,
  isWallCancelKey118,
  isWallPrimaryPointer118,
  wallEdgeDecision118,
  wallPanMetrics118,
  wallPanStart118,
} from './wallInteraction118';

describe('gestos locales de pared v1.18 (#656) y contrato con #657', () => {
  it('solo acepta puntero primario y Escape como cancelación (o el bridge que entregue #657)', () => {
    expect(isWallPrimaryPointer118({ isPrimary: true, button: 0, clientX: 0, clientY: 0 })).toBe(true);
    expect(isWallPrimaryPointer118({ isPrimary: false, button: 0, clientX: 0, clientY: 0 })).toBe(false);
    expect(isWallPrimaryPointer118({ isPrimary: true, button: 2, clientX: 0, clientY: 0 })).toBe(false);
    expect(isWallPrimaryPointer118({ isPrimary: true, button: 2, clientX: 0, clientY: 0 }, { isPrimaryPointer: () => true })).toBe(true);
    expect(isWallCancelKey118({ key: 'Escape' })).toBe(true);
    expect(isWallCancelKey118({ key: 'Enter' })).toBe(false);
    expect(isWallCancelKey118({ key: 'x' }, { isCancelKey: (event) => event.key === 'x' })).toBe(true);
  });

  it('el puente de pared consume helpers E0 y bloquea PIN/AppLock sin impedir Escape', () => {
    const doc = {
      querySelector: () => null,
      documentElement: { classList: { contains: () => false }, getAttribute: () => null },
    } as unknown as Document;
    const win = {
      matchMedia: (query: string) => ({ matches: query.includes('prefers-reduced-motion') }),
    } as unknown as Window;
    let blocked = true;
    const bridge = crearPuentePared118({ doc, win, bloqueado: () => blocked });
    expect(bridge.isPrimaryPointer?.({ isPrimary: true, button: 0, clientX: 0, clientY: 0 })).toBe(false);
    expect(bridge.isCancelKey?.({ key: 'Escape' })).toBe(true);
    expect(bridge.prefersReducedMotion?.()).toBe(true);
    expect(gestosBloqueados118(doc)).toBe(false);
    blocked = false;
    expect(bridge.isPrimaryPointer?.({ isPrimary: true, button: 0, clientX: 0, clientY: 0 })).toBe(true);
    expect(bridge.isPrimaryPointer?.({ isPrimary: false, button: 0, clientX: 0, clientY: 0 })).toBe(false);
    expect(bridge.isPrimaryPointer?.({ isPrimary: true, button: 2, clientX: 0, clientY: 0 })).toBe(false);
    expect(bridge.isCancelKey?.({ key: 'Enter' })).toBe(false);
    bridge.suppressNextClick?.();
    expect(clicSuprimidoGestos118(doc)).toBe(true);
    expect(clicSuprimidoGestos118(doc, Date.now() + 1000)).toBe(false);

    const lockedDoc = {
      querySelector: (selector: string) => (selector.includes('data-app-lock') ? {} : null),
      documentElement: doc.documentElement,
    } as unknown as Document;
    const lockedBridge = crearPuentePared118({ doc: lockedDoc, win });
    expect(lockedBridge.isPrimaryPointer?.({ isPrimary: true, button: 0, clientX: 0, clientY: 0 })).toBe(false);
    expect(lockedBridge.prefersReducedMotion?.()).toBe(true);

    const stillDoc = {
      querySelector: () => null,
      documentElement: { classList: { contains: (name: string) => name === 'still' }, getAttribute: () => null },
    } as unknown as Document;
    expect(esMovimientoReducido118(stillDoc, { matchMedia: () => ({ matches: false }) } as unknown as Window)).toBe(true);
    expect(esPunteroPrimario118({ isPrimary: true, button: 0 })).toBe(true);
    expect(esPunteroPrimario118({ isPrimary: true, button: 1 })).toBe(false);
    expect(esTeclaCancelacion118({ key: 'Escape' })).toBe(true);
    expect(esTeclaCancelacion118({ key: 'Enter' })).toBe(false);
    suprimirClicGestos118(doc, 1000);
    expect(clicSuprimidoGestos118(doc, 1449)).toBe(true);
    expect(clicSuprimidoGestos118(doc, 1450)).toBe(false);
  });

  it('levanta la tarjeta a los 6 px y con dedo un gesto vertical cancela para dejar hacer scroll', () => {
    expect(cardDragStart118({ dx: 5, dy: 0, touch: true })).toBe('idle');
    expect(cardDragStart118({ dx: 6, dy: 0, touch: true })).toBe('lift');
    expect(cardDragStart118({ dx: 2, dy: 9, touch: true })).toBe('cancel');
    expect(cardDragStart118({ dx: 2, dy: 9, touch: false })).toBe('lift');
    expect(cardDragStart118({ dx: 4, dy: 8, touch: false })).toBe('lift');
  });

  it('agarra el tablero en un hueco a los 10 px y solo en horizontal', () => {
    expect(wallPanStart118({ dx: 9, dy: 0 })).toBe('idle');
    expect(wallPanStart118({ dx: 4, dy: 11 })).toBe('cancel');
    expect(wallPanStart118({ dx: 10, dy: 2 })).toBe('pan');
    expect(wallPanStart118({ dx: 12, dy: 13 })).toBe('cancel');
  });

  it('acerca al borde: 48 px de auto-scroll con paso de 14 y 56 px de zona de cambio tras 700 ms', () => {
    const base = {
      rect: { left: 0, right: 1000 },
      innerWidth: 1280,
      scrollLeft: 200,
      clientWidth: 600,
      scrollWidth: 1600,
      anchor: '2026-12-21',
      today: '2026-12-21',
    };
    expect(wallEdgeDecision118({ ...base, x: 500 })).toEqual({ scrollDir: 0, edge: 0, inHotZone: false });
    expect(wallEdgeDecision118({ ...base, x: 970 }).scrollDir).toBe(1);
    expect(wallEdgeDecision118({ ...base, x: 20 }).scrollDir).toBe(-1);
    expect(edgeScrollStep118(1)).toBe(14);
    expect(edgeScrollStep118(-1)).toBe(-14);
    // En el tope derecho y dentro de los 56 px, hay borde de semana siguiente.
    const atEnd = wallEdgeDecision118({ ...base, scrollLeft: 1000, x: 970 });
    expect(atEnd.edge).toBe(1);
    expect(atEnd.inHotZone).toBe(true);
    // En el tope izquierdo solo hay semana anterior si el ancla ya superó hoy.
    expect(wallEdgeDecision118({ ...base, scrollLeft: 0, x: 20 }).edge).toBe(0);
    const later = wallEdgeDecision118({ ...base, scrollLeft: 0, x: 20, anchor: '2026-12-28' });
    expect(later.edge).toBe(-1);
    expect(wallEdgeDecision118({ ...base, scrollLeft: 100, x: 20 }).edge).toBe(0);
    expect(wallEdgeDecision118({ ...base, scrollLeft: 0, x: 60 }).inHotZone).toBe(false);
  });

  it('pan del tablero: resistencia 0.35 sin semana anterior, 0.6 de seguimiento, tope 170 y cambio sobre 90', () => {
    const noBack = wallPanMetrics118({ startScroll: 0, dx: 100, maxScroll: 200, canBack: false });
    expect(noBack.over).toBe(35);
    expect(noBack.translate).toBeCloseTo(21, 5);
    expect(noBack.ready).toBe(0);
    const back = wallPanMetrics118({ startScroll: 0, dx: 200, maxScroll: 200, canBack: true });
    expect(back.over).toBe(200);
    expect(back.translate).toBe(120);
    expect(back.ready).toBe(-1);
    const nextReady = wallPanMetrics118({ startScroll: 200, dx: -120, maxScroll: 200, canBack: false });
    expect(nextReady.over).toBe(-120);
    expect(nextReady.translate).toBe(-72);
    expect(nextReady.ready).toBe(1);
    const noSwitch = wallPanMetrics118({ startScroll: 200, dx: -90, maxScroll: 200, canBack: false });
    expect(noSwitch.ready).toBe(0);
    const capped = wallPanMetrics118({ startScroll: 0, dx: 900, maxScroll: 0, canBack: true });
    expect(capped.translate).toBe(170);
    expect(capped.ready).toBe(-1);
    const scrolls = wallPanMetrics118({ startScroll: 100, dx: -40, maxScroll: 200, canBack: false });
    expect(scrolls.scrollLeft).toBe(140);
    expect(scrolls.over).toBe(0);
    expect(scrolls.translate).toBe(0);
  });
});
