// Aviso flotante con «Deshacer» (E7): sobre la barra, 5 s, entra en 220 ms (fundido de 120 ms sin subida con
// «Reducir movimiento»). Un aviso nuevo reemplaza al anterior. Tinta llena (Fable eligió la A). Un aviso se escribe para
// dos renglones (`TOAST_MAX_CHARS`) y nunca se trunca; «Deshacer» se queda a la derecha. Al 200 % el texto no se
// corta: ocupa todo el ancho y «Deshacer» va debajo, a la derecha (E13).
// Flota siempre encima de lo que está fijo abajo: el pie de acción y la barra reservan su alto medido (área segura
// incluida) con `useReserveToastSpace`, y el aviso se coloca 8 px por encima. Nunca tapa «Cobrar» (Astra #401, Major 3).
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LARGE_TEXT, useTextScale } from '../textScale';
import { toastEnter } from './motion';
import { useSystem } from './SystemProvider';
import type { Palette } from './tokens';
import { floatShadow, heights, motionTokens, radii, spacing } from './tokens';

export const TOAST_LIFE_MS = motionTokens.toastLife;

export interface ToastLook { background: string; text: string; action: string; }

export function toastLook(c: Palette): ToastLook {
  return { background: c.primary, text: c.onPrimary, action: c.onPrimary };
}

/**
 * Un aviso se escribe para dos renglones y nunca se trunca (Fable R2, ajuste 2). A 360 px el texto tiene unos 200 px
 * junto a «Deshacer», unos 27 caracteres por renglón: 44 deja margen para que el corte de palabras no pida un tercero.
 */
export const TOAST_MAX_CHARS = 44;
export function toastCopyFits(text: string): boolean {
  return text.length <= TOAST_MAX_CHARS;
}

export interface UndoToastProps {
  text: string;
  onUndo?: () => void;
  /** Se llama cuando el aviso termina por sí solo o por «Deshacer». */
  onDone?: () => void;
}

export function UndoToast({ text, onUndo, onDone }: UndoToastProps) {
  const { c, t, reduced, scheme } = useSystem();
  const look = toastLook(c);
  const large = useTextScale() >= LARGE_TEXT;
  const enter = toastEnter(reduced);
  const shown = useSharedValue(0);
  // «Reducir movimiento» ya lo aplica `toastEnter` (fundido sin subida); Reanimated no debe saltarlo a 0 ms (Astra R2, Minor 10).
  useEffect(() => { shown.value = withTiming(1, { duration: enter.duration, reduceMotion: ReduceMotion.Never }); }, [shown, enter.duration]);
  const style = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: enter.rise * (1 - shown.value) }] }));
  return (
    <Animated.View style={[styles.toast, floatShadow(scheme, 'media'), large && styles.toastLarge, style, { backgroundColor: look.background }]}>
      <Text accessibilityLiveRegion="polite" style={[t.body, large ? styles.textLarge : styles.text, { color: look.text }]}>{text}</Text>
      {onUndo ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Deshacer: ${text}`} onPress={() => { onUndo(); onDone?.(); }} style={[styles.action, large && styles.actionLarge]}>
          <Text style={[t.action, styles.underline, { color: look.action }]}>Deshacer</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

export interface ToastRequest { text: string; onUndo?: () => void; }
interface ShownToast extends ToastRequest { id: number; }

/**
 * El temporizador del aviso, sin React: `show` reemplaza al anterior y programa su salida a los 5 s; `undo` llama a
 * `onUndo` una sola vez y lo quita. Se prueba con `vi.useFakeTimers`.
 */
export function toastQueue(onChange: (toast: ShownToast | null) => void, life: number = TOAST_LIFE_MS) {
  let current: ShownToast | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let next = 0;
  const clear = () => { if (timer) clearTimeout(timer); timer = null; };
  const dismiss = (id?: number) => {
    if (!current || (id !== undefined && current.id !== id)) return;
    clear();
    current = null;
    onChange(null);
  };
  return {
    show(request: ToastRequest) {
      clear();
      current = { ...request, id: ++next };
      const id = current.id;
      timer = setTimeout(() => dismiss(id), life);
      onChange(current);
      return id;
    },
    undo(id: number) {
      if (!current || current.id !== id) return;
      const undo = current.onUndo;
      dismiss(id);
      undo?.();
    },
    dismiss,
    stop: clear,
  };
}

const ToastContext = createContext<{ show: (request: ToastRequest) => void; dismiss: () => void } | null>(null);

type Reserve = (key: string, height: number) => void;
const ReserveContext = createContext<Reserve | null>(null);

/** Distancia del aviso al borde inferior: encima de lo reservado (pie o barra), o del área segura si no hay nada. */
export function toastBottom(safeBottom: number, reserved: Record<string, number>): number {
  const tallest = Math.max(0, ...Object.values(reserved));
  return tallest > 0 ? tallest + spacing.s8 : safeBottom + spacing.s16;
}

/**
 * Lo fijo abajo (pie de acción, barra) declara su alto para que el aviso no lo tape. Devuelve el `onLayout` que lo mide;
 * al desmontarse libera su lugar. Fuera de un `ToastProvider` no hace nada.
 */
export function useReserveToastSpace(kind: string) {
  const reserve = useContext(ReserveContext);
  // Cada pie o barra tiene su lugar propio: dos pies montados a la vez no se pisan.
  const key = `${kind}-${useId()}`;
  useEffect(() => () => reserve?.(key, 0), [reserve, key]);
  return useCallback((event: { nativeEvent: { layout: { height: number } } }) => reserve?.(key, Math.ceil(event.nativeEvent.layout.height)), [reserve, key]);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ShownToast | null>(null);
  const [reserved, setReserved] = useState<Record<string, number>>({});
  const reserve = useCallback<Reserve>((key, height) => {
    setReserved((prev) => {
      if ((prev[key] ?? 0) === height) return prev;
      const next = { ...prev };
      if (height > 0) next[key] = height; else delete next[key];
      return next;
    });
  }, []);
  const queue = useRef<ReturnType<typeof toastQueue> | null>(null);
  queue.current ??= toastQueue(setToast);
  useEffect(() => () => queue.current?.stop(), []);
  const show = useCallback((request: ToastRequest) => { queue.current?.show(request); }, []);
  const dismiss = useCallback(() => queue.current?.dismiss(), []);
  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);
  return (
    <ToastContext.Provider value={value}>
      <ReserveContext.Provider value={reserve}>{children}</ReserveContext.Provider>
      {toast ? (
        <View pointerEvents="box-none" style={[styles.host, { bottom: toastBottom(insets.bottom, reserved) }]}>
          <UndoToast key={toast.id} text={toast.text} onUndo={toast.onUndo ? () => queue.current?.undo(toast.id) : undefined} />
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast necesita un ToastProvider');
  return value;
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: spacing.s16, right: spacing.s16 },
  toast: {
    minHeight: heights.touch + spacing.s8, borderRadius: radii.field, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingLeft: spacing.s16, paddingRight: spacing.s4, paddingVertical: spacing.s4, columnGap: spacing.s8,
    // QA #412, m1 (§2.10): la sombra media teñida de tinta en Día y ninguna en Noche; nunca negra (`floatShadow`).
  },
  text: { flex: 1, minWidth: 0, paddingVertical: spacing.s8 },
  toastLarge: { flexDirection: 'column', alignItems: 'stretch', paddingRight: spacing.s16 },
  textLarge: { paddingTop: spacing.s8 },
  actionLarge: { alignSelf: 'flex-end' },
  action: { flexShrink: 0, minHeight: heights.touch, minWidth: heights.touch, paddingHorizontal: spacing.s12, alignItems: 'center', justifyContent: 'center' },
  underline: { textDecorationLine: 'underline' },
});
