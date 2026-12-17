import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Animated, Easing, PanResponder, Platform } from 'react-native';
import type { LayoutChangeEvent, ViewProps } from 'react-native';
import { WORKSHOP_TABS117, dockHit117, dragIntent117 } from './workshopNav117';
import type { DockRect117, WorkshopTab117, WorkshopTarget117 } from './workshopNav117';

type WebNode117 = {
  getBoundingClientRect?: () => { left: number; top: number };
  setPointerCapture?: (id: number) => void;
  releasePointerCapture?: (id: number) => void;
  measureInWindow?: (cb: (x: number, y: number, width: number, height: number) => void) => void;
};
type WebPointer117 = {
  nativeEvent: {
    pointerId: number; pointerType: string; isPrimary: boolean; button: number;
    pageX: number; pageY: number; clientX: number; clientY: number;
    preventDefault?: () => void;
  };
  currentTarget?: unknown;
  preventDefault?: () => void;
};
type WebHandlers117 = {
  onPointerDown?: (e: WebPointer117) => void;
  onPointerMove?: (e: WebPointer117) => void;
  onPointerUp?: (e: WebPointer117) => void;
  onPointerCancel?: (e: WebPointer117) => void;
  onPointerLeave?: (e: WebPointer117) => void;
  onLostPointerCapture?: (e: WebPointer117) => void;
};
type Gesture117 = {
  source: 'native' | 'web'; pointerId: number | null; canceled: boolean; dragging: boolean; captured: boolean;
  startX: number; startY: number; originX: number; originY: number;
  activeTab: WorkshopTab117; aim: WorkshopTab117 | null;
};

const EASE117 = Easing.bezier(0.24, 0.71, 0.28, 1);
const SUPPRESS117 = 260;

export function useWorkshopDrag117(
  current: WorkshopTab117,
  reducedMotion: boolean,
  onOpen: (t: WorkshopTarget117) => void,
) {
  const [aim, setAim] = useState<WorkshopTab117 | null>(null);
  const [offset] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const [b] = useState(() => ({
    current, reduced: reducedMotion, onOpen, parent: null as WebNode117 | null,
    origin: { x: 0, y: 0, ready: false }, rects: {} as Partial<Record<WorkshopTab117, DockRect117>>,
    list: [] as DockRect117[], gesture: null as Gesture117 | null, aim: null as WorkshopTab117 | null,
    suppressUntil: 0, pending: null as WorkshopTab117 | null, timer: null as ReturnType<typeof setTimeout> | null,
    token: 0, value: { x: 0, y: 0 }, prev: current,
  }));
  b.current = current; b.reduced = reducedMotion; b.onOpen = onOpen;

  const ctrl = useMemo(() => {
    const applyAim = (next: WorkshopTab117 | null) => {
      if (b.aim === next) return;
      b.aim = next; setAim(next);
    };
    const setOffset = (x: number, y: number) => { b.value = { x, y }; offset.setValue({ x, y }); };
    const stopMotion = () => { b.token += 1; offset.stopAnimation(); return b.token; };
    const clearPending = () => {
      if (b.timer !== null) { clearTimeout(b.timer); b.timer = null; }
      b.pending = null;
    };
    const releaseCapture = (g: Gesture117 | null) => {
      if (!g || g.source !== 'web' || !g.captured || g.pointerId === null) return;
      try { b.parent?.releasePointerCapture?.(g.pointerId); } catch { /* already released */ }
      g.captured = false;
    };
    const returnToCurrent = () => {
      clearPending(); applyAim(null);
      const token = stopMotion();
      if (b.reduced || (Math.abs(b.value.x) < 0.5 && Math.abs(b.value.y) < 0.5)) { setOffset(0, 0); return; }
      Animated.timing(offset, { toValue: { x: 0, y: 0 }, duration: 330, easing: EASE117, useNativeDriver: false })
        .start(({ finished }) => { if (finished && token === b.token) setOffset(0, 0); });
    };
    const cancelActive = () => {
      const g = b.gesture;
      if (!g) return;
      releaseCapture(g); b.gesture = null; applyAim(null);
      if (g.dragging) { b.suppressUntil = Date.now() + SUPPRESS117; returnToCurrent(); }
    };
    const measureParent = () => {
      const node = b.parent;
      if (!node) return;
      if (Platform.OS === 'web') {
        const rect = node.getBoundingClientRect?.();
        if (rect) b.origin = { x: rect.left, y: rect.top, ready: true };
      } else node.measureInWindow?.((x, y) => { b.origin = { x, y, ready: true }; });
    };
    const setParent = (node: WebNode117 | null) => { b.parent = node; if (node) measureParent(); };
    const invalidate = () => {
      clearPending();
      const g = b.gesture;
      if (g) {
        releaseCapture(g); b.gesture = null;
        if (g.dragging) b.suppressUntil = Date.now() + SUPPRESS117;
      }
      applyAim(null); stopMotion(); setOffset(0, 0);
    };
    const layout = (id: WorkshopTab117, e: LayoutChangeEvent) => {
      const l = e.nativeEvent.layout;
      const old = b.rects[id];
      if (old && old.x === l.x && old.y === l.y && old.width === l.width && old.height === l.height) return;
      b.rects[id] = { id, x: l.x, y: l.y, width: l.width, height: l.height };
      const list: DockRect117[] = [];
      for (const tab of WORKSHOP_TABS117) {
        const r = b.rects[tab.id];
        if (r) list.push(r);
      }
      b.list = list;
      if (old && b.gesture) invalidate();
    };
    const updateDragAt = (localX: number, localY: number) => {
      const g = b.gesture;
      if (!g || !g.dragging) return;
      const active = b.rects[g.activeTab];
      if (!active) return;
      const hit = dockHit117(b.list, localX, localY);
      g.aim = hit; applyAim(hit);
      if (b.reduced || !hit) {
        if (b.value.x !== 0 || b.value.y !== 0) setOffset(0, 0);
        return;
      }
      const cx0 = active.x + active.width / 2;
      const cy0 = active.y + active.height / 2;
      let left = active.x;
      let right = active.x + active.width;
      for (const r of b.list) {
        left = Math.min(left, r.x);
        right = Math.max(right, r.x + r.width);
      }
      const px = Math.min(Math.max(localX, left + 30), right - 30);
      const row = hit ? b.rects[hit] : undefined;
      const py = row ? row.y + row.height / 2 : cy0;
      const x = px - cx0;
      const y = py - cy0;
      if (Math.abs(b.value.x - x) > 0.1 || Math.abs(b.value.y - y) > 0.1) setOffset(x, y);
    };
    const startDrag = () => {
      const g = b.gesture;
      if (!g || g.canceled || g.dragging) return false;
      const active = b.current;
      if (!b.rects[active]) { g.canceled = true; return false; }
      clearPending(); stopMotion();
      g.activeTab = active; g.aim = null; g.dragging = true;
      applyAim(null);
      if (b.reduced) setOffset(0, 0);
      return true;
    };
    const finishRelease = (localX: number | null, localY: number | null) => {
      const g = b.gesture;
      if (!g) return;
      releaseCapture(g); b.gesture = null; applyAim(null);
      if (!g.dragging) return;
      b.suppressUntil = Date.now() + SUPPRESS117;
      let target = g.aim;
      if (localX !== null && localY !== null) target = dockHit117(b.list, localX, localY);
      if (!target || target === b.current) { returnToCurrent(); return; }
      clearPending(); b.pending = target;
      try { b.onOpen(target); } catch (err) {
        b.pending = null; returnToCurrent(); throw err;
      }
      b.timer = setTimeout(() => {
        b.timer = null;
        if (b.pending === target && b.current !== target) { b.pending = null; returnToCurrent(); }
      }, 0);
    };
    const press = (id: WorkshopTab117, keyboard = false) => {
      if (!keyboard && Date.now() < b.suppressUntil) return;
      const g = b.gesture;
      if (g && (g.dragging || g.canceled)) return;
      clearPending(); b.onOpen(id);
    };
    const onCurrentChanged = (next: WorkshopTab117) => {
      const prev = b.prev; b.prev = next;
      if (prev === next) return;
      const g = b.gesture;
      if (g) {
        releaseCapture(g); b.gesture = null;
        if (g.dragging) b.suppressUntil = Date.now() + SUPPRESS117;
      }
      clearPending(); applyAim(null);
      const prevRect = b.rects[prev];
      const nextRect = b.rects[next];
      const before = b.value;
      const token = stopMotion();
      if (!prevRect || !nextRect || b.reduced) { setOffset(0, 0); return; }
      const dx = prevRect.x + prevRect.width / 2 + before.x - (nextRect.x + nextRect.width / 2);
      const dy = prevRect.y + prevRect.height / 2 + before.y - (nextRect.y + nextRect.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist < 0.5) { setOffset(0, 0); return; }
      setOffset(dx, dy);
      Animated.sequence([
        Animated.timing(offset, { toValue: { x: -Math.sign(dx) * Math.min(5, Math.abs(dx) * 0.055), y: 0 }, duration: 251, easing: EASE117, useNativeDriver: false }),
        Animated.timing(offset, { toValue: { x: 0, y: 0 }, duration: 79, easing: EASE117, useNativeDriver: false }),
      ]).start(({ finished }) => { if (finished && token === b.token) setOffset(0, 0); });
    };

    const pan = PanResponder.create({
      onStartShouldSetPanResponderCapture: (evt) => {
        if (Platform.OS === 'web') return false;
        const touches = evt.nativeEvent.touches;
        if (touches.length !== 1) {
          const g = b.gesture;
          if (g) { if (g.dragging) cancelActive(); else g.canceled = true; }
          return false;
        }
        const t = touches[0];
        if (!t) return false;
        b.suppressUntil = 0; measureParent();
        b.gesture = {
          source: 'native', pointerId: null, canceled: false, dragging: false, captured: false,
          startX: t.pageX, startY: t.pageY, originX: 0, originY: 0, activeTab: b.current, aim: null,
        };
        return false;
      },
      onMoveShouldSetPanResponderCapture: (evt) => {
        if (Platform.OS === 'web') return false;
        const g = b.gesture;
        if (!g || g.canceled || g.dragging) return false;
        const touches = evt.nativeEvent.touches;
        if (touches.length !== 1) { g.canceled = true; return false; }
        const t = touches[0];
        if (!t) return false;
        const intent = dragIntent117(t.pageX - g.startX, t.pageY - g.startY);
        if (intent === 'cancel') { g.canceled = true; b.suppressUntil = Date.now() + SUPPRESS117; return false; }
        return intent === 'drag';
      },
      onPanResponderGrant: (evt) => {
        const g = b.gesture;
        if (!g || g.canceled) return;
        const touches = evt.nativeEvent.touches;
        if (touches.length !== 1) { cancelActive(); return; }
        if (!startDrag()) return;
        const t = touches[0];
        const o = b.origin;
        if (t && o.ready) updateDragAt(t.pageX - o.x, t.pageY - o.y);
        else measureParent();
      },
      onPanResponderMove: (evt, gs) => {
        const g = b.gesture;
        if (!g || !g.dragging) return;
        if (gs.numberActiveTouches !== 1 || evt.nativeEvent.touches.length !== 1) { cancelActive(); return; }
        const t = evt.nativeEvent.touches[0];
        if (!t) return;
        const o = b.origin;
        if (!o.ready) { measureParent(); return; }
        updateDragAt(t.pageX - o.x, t.pageY - o.y);
      },
      onPanResponderRelease: (evt, gs) => {
        const g = b.gesture;
        if (!g?.dragging) { b.gesture = null; applyAim(null); return; }
        const t = evt.nativeEvent.changedTouches[0];
        const x = t?.pageX ?? gs.moveX;
        const y = t?.pageY ?? gs.moveY;
        const o = b.origin;
        if (o.ready) finishRelease(x - o.x, y - o.y); else finishRelease(null, null);
      },
      onPanResponderTerminate: () => {
        const g = b.gesture;
        if (g?.dragging) cancelActive();
        else { b.gesture = null; applyAim(null); }
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderReject: () => { b.gesture = null; applyAim(null); },
      onShouldBlockNativeResponder: () => true,
    });

    const webLocal = (e: WebPointer117, g: Gesture117) => {
      const node = (e.currentTarget as WebNode117 | null | undefined) ?? b.parent;
      const rect = node?.getBoundingClientRect?.();
      if (rect) {
        g.originX = rect.left; g.originY = rect.top;
        return { x: e.nativeEvent.clientX - rect.left, y: e.nativeEvent.clientY - rect.top };
      }
      return { x: e.nativeEvent.clientX - g.originX, y: e.nativeEvent.clientY - g.originY };
    };
    const web: WebHandlers117 = Platform.OS === 'web' ? {
      onPointerDown: (e) => {
        const n = e.nativeEvent;
        if (n.button !== 0) return;
        if (!n.isPrimary) {
          if (b.gesture) {
            cancelActive();
            b.suppressUntil = Date.now() + 260;
          }
          return;
        }
        const old = b.gesture;
        if (old) {
          if (old.dragging) cancelActive();
          else { b.gesture = null; applyAim(null); }
          return;
        }
        const node = (e.currentTarget as WebNode117 | null | undefined) ?? b.parent;
        const rect = node?.getBoundingClientRect?.();
        if (!rect) return;
        b.suppressUntil = 0;
        b.gesture = {
          source: 'web', pointerId: n.pointerId, canceled: false, dragging: false, captured: false,
          startX: n.pageX, startY: n.pageY, originX: rect.left, originY: rect.top, activeTab: b.current, aim: null,
        };
      },
      onPointerMove: (e) => {
        const n = e.nativeEvent;
        const g = b.gesture;
        if (!g || g.source !== 'web' || g.pointerId !== n.pointerId || g.canceled) return;
        const local = webLocal(e, g);
        if (!g.dragging) {
          const intent = dragIntent117(n.pageX - g.startX, n.pageY - g.startY);
          if (intent === 'cancel') { g.canceled = true; b.suppressUntil = Date.now() + SUPPRESS117; return; }
          if (intent !== 'drag' || !startDrag()) return;
          const node = (e.currentTarget as WebNode117 | null | undefined) ?? b.parent;
          try { node?.setPointerCapture?.(n.pointerId); g.captured = true; } catch { g.captured = false; }
        }
        e.preventDefault?.(); n.preventDefault?.();
        updateDragAt(local.x, local.y);
      },
      onPointerUp: (e) => {
        const g = b.gesture;
        if (!g || g.source !== 'web' || g.pointerId !== e.nativeEvent.pointerId) return;
        if (g.dragging) {
          e.preventDefault?.(); e.nativeEvent.preventDefault?.();
          const local = webLocal(e, g);
          updateDragAt(local.x, local.y);
          finishRelease(local.x, local.y);
        } else {
          if (g.canceled) b.suppressUntil = Date.now() + SUPPRESS117;
          b.gesture = null; applyAim(null);
        }
      },
      onPointerCancel: (e) => {
        const g = b.gesture;
        if (!g || g.source !== 'web' || g.pointerId !== e.nativeEvent.pointerId) return;
        if (g.dragging) cancelActive();
        else {
          if (g.canceled) b.suppressUntil = Date.now() + SUPPRESS117;
          b.gesture = null; applyAim(null);
        }
      },
      onPointerLeave: (e) => {
        const g = b.gesture;
        if (g && g.source === 'web' && g.pointerId === e.nativeEvent.pointerId && !g.dragging && !g.captured) {
          if (g.canceled) b.suppressUntil = Date.now() + SUPPRESS117;
          b.gesture = null; applyAim(null);
        }
      },
      onLostPointerCapture: (e) => {
        const g = b.gesture;
        if (!g || g.source !== 'web' || g.pointerId !== e.nativeEvent.pointerId || !g.captured) return;
        if (g.dragging) cancelActive();
        else { g.captured = false; b.gesture = null; applyAim(null); }
      },
    } : {};

    // Parent ref rides in handlers so native measureInWindow origin stays fresh.
    const handlers = (Platform.OS === 'web'
      ? { ...web, ref: setParent, onLayout: measureParent }
      : {
          ...pan.panHandlers, ref: setParent, onLayout: measureParent,
          onTouchEnd: () => {
            const g = b.gesture;
            if (g && !g.dragging) {
              if (g.canceled) b.suppressUntil = Date.now() + SUPPRESS117;
              b.gesture = null; applyAim(null);
            }
          },
          onTouchCancel: () => {
            const g = b.gesture;
            if (g?.dragging) cancelActive();
            else if (g) {
              if (g.canceled) b.suppressUntil = Date.now() + SUPPRESS117;
              b.gesture = null; applyAim(null);
            }
          },
        }) as unknown as ViewProps;

    const cleanup = () => {
      clearPending(); b.token += 1; offset.stopAnimation();
      const g = b.gesture;
      if (g) { releaseCapture(g); b.gesture = null; }
      b.aim = null;
    };
    return { handlers, layout, press, onCurrentChanged, cleanup };
  }, [b, offset, setAim]);

  useLayoutEffect(() => { ctrl.onCurrentChanged(current); }, [ctrl, current]);
  useEffect(() => {
    const id = offset.addListener((v) => { b.value = { x: v.x, y: v.y }; });
    return () => { offset.removeListener(id); ctrl.cleanup(); };
  }, [b, ctrl, offset]);

  return { handlers: ctrl.handlers, layout: ctrl.layout, press: ctrl.press, aim, offset };
}
