// Hoja inferior del sistema base (E7): radio 24 arriba, asa de 36 × 4 con zona de 48, título serif 20 y × de 48,
// contenido con desplazamiento y pie fijo con el primario. Velo único (tinta al 45 % en Día, negro al 60 % en Noche) que
// cierra al tocarlo. Entra con resorte (20, 220) en el teléfono y 260 ms en la web; con «Reducir movimiento», fundido de
// 120 ms sin desplazamiento. Se abre con el `Modal` de `sheet.tsx`, así nunca dibuja sobre el candado (#250).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { KeyboardRoom, Modal } from '../sheet';
import { SystemIcon } from './Icon';
import { dragCloses, sheetEnter, sheetExit, veilDuration } from './motion';
import { useSystem } from './SystemProvider';
import { DISABLED_OPACITY, floatShadow, heights, radii, spacing } from './tokens';

/**
 * «Reducir movimiento» ya lo resuelve `motion.ts` (fundido de 120 ms sin desplazamiento). Si además lo aplicara Reanimated,
 * con la preferencia del sistema saltaría al final y el fundido duraría 0 ms (Astra R2, Minor 10).
 */
export const OURS = ReduceMotion.Never;

export interface SheetPanelProps {
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** Pie fijo: el primario de la hoja (y, si hace falta, un terciario). */
  footer?: ReactNode;
  accessibilityLabel?: string;
  /** Se llama mientras el asa se arrastra, con el desplazamiento hacia abajo en px. */
  onDrag?: (dy: number) => void;
  /**
   * false mientras algo no se puede interrumpir (un borrado en curso): ×, velo, atrás y arrastre no cierran, y la ×
   * queda al 38 %. Se lee en cada gesto, no solo al montar.
   */
  dismissible?: boolean;
  /** Alto del espacio donde vive la hoja (sin el teclado). Si el pie no deja lugar al contenido, el pie se desplaza con él. */
  roomHeight?: number;
  /** Alto del pie ya medido (sin el margen inferior), para abrir con el pie en su lugar; también lo usan las pruebas. */
  initialFooterHeight?: number;
  /** En la ventana, Tab no sale de la hoja; dibujada en línea (vitrina) no encierra el foco. */
  trapFocus?: boolean;
}

const FOCUSABLE = 'input:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex="0"]';
type TabEvent = { key?: string; shiftKey?: boolean; currentTarget?: unknown; target?: unknown; preventDefault?: () => void };

/**
 * Con teclado físico, Tab no sale de la hoja (Fable lote 7 R2): desde el último control vuelve al primero, y Shift+Tab
 * desde el primero va al último. Solo en la web, donde hay `document`; Android e iPhone ya encierran el foco en el Modal.
 */
export function keepTabInside(event: TabEvent): void {
  if (event.key !== 'Tab' || typeof document === 'undefined') return;
  const panel = event.currentTarget as HTMLElement | undefined;
  if (!panel?.querySelectorAll) return;
  const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0 && !el.closest('[aria-hidden="true"]'));
  const first = items[0];
  const last = items.at(-1);
  if (!first || !last) return;
  const active = document.activeElement;
  const leaving = event.shiftKey ? active === first || !panel.contains(active) : active === last || !panel.contains(active);
  if (!leaving) return;
  event.preventDefault?.();
  (event.shiftKey ? last : first).focus();
}

/** El pie fijo no puede comerse la hoja: si pasa del 45 % del espacio, va al final del contenido y se desplaza con él. */
export function footerScrolls(footerHeight: number, roomHeight: number | undefined): boolean {
  return Boolean(roomHeight) && footerHeight > (roomHeight ?? 0) * 0.45;
}

/**
 * El alto del pie con que se decide, igual dentro y fuera (Reemplazo Astra R3, G): fuera lleva debajo el margen inferior
 * del teléfono (`insets.bottom`, 34 en un iPhone), dentro no. Medido con ese margen, entraba con 195, salía con 161 y
 * alternaba sin fin.
 */
export function footerDecisionHeight(measured: number, outside: boolean, insetBottom: number): number {
  return Math.max(0, measured - (outside ? insetBottom : 0));
}

/**
 * Con histéresis, además: una vez dentro, solo vuelve a quedar fijo si baja del 40 % del espacio, así un cambio de un
 * píxel en la medida no lo hace saltar.
 */
export function nextFooterInside(inside: boolean, footerHeight: number, roomHeight: number | undefined): boolean {
  if (!roomHeight || footerHeight <= 0) return inside && Boolean(roomHeight);
  return inside ? footerHeight >= roomHeight * 0.4 : footerScrolls(footerHeight, roomHeight);
}

/** La hoja sin ventana: se dibuja en línea en la vitrina y dentro de `SystemSheet`. */
export function SheetPanel({ title, onClose, children, footer, accessibilityLabel, onDrag, dismissible = true, roomHeight, trapFocus = false, initialFooterHeight = 0 }: SheetPanelProps) {
  const { c, t, scheme } = useSystem();
  const insets = useSafeAreaInsets();
  const [footerInside, setFooterInside] = useState(() => footerScrolls(initialFooterHeight, roomHeight));
  const footerHeight = useRef(initialFooterHeight);
  const measureFooter = (measured: number, outside: boolean) => {
    footerHeight.current = footerDecisionHeight(measured, outside, insets.bottom);
    setFooterInside((inside) => nextFooterInside(inside, footerHeight.current, roomHeight));
  };
  // El espacio cambia (se abre el teclado, gira el teléfono): se decide otra vez con el último alto medido.
  useEffect(() => { setFooterInside((inside) => nextFooterInside(inside, footerHeight.current, roomHeight)); }, [roomHeight]);
  const height = useRef(600);
  // El gesto se crea una vez: lee los valores de hoy por ref, para no quedarse con el primer `onClose` ni el primer bloqueo.
  const latest = useRef({ onClose, onDrag, dismissible });
  latest.current = { onClose, onDrag, dismissible };
  const drag = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => latest.current.dismissible && gesture.dy > 4,
    onPanResponderMove: (_, gesture) => latest.current.onDrag?.(Math.max(0, gesture.dy)),
    onPanResponderRelease: (_, gesture) => {
      latest.current.onDrag?.(0);
      if (latest.current.dismissible && dragCloses(gesture.dy, height.current)) latest.current.onClose();
    },
    onPanResponderTerminate: () => latest.current.onDrag?.(0),
  })).current;
  return (
    <View
      accessibilityViewIsModal
      aria-modal
      accessibilityLabel={accessibilityLabel ?? title}
      {...(trapFocus ? ({ onKeyDown: keepTabInside } as object) : {})}
      onLayout={(event) => { height.current = event.nativeEvent.layout.height; }}
      style={[styles.panel, { backgroundColor: c.surface }, scheme === 'noche' ? { borderTopWidth: 1, borderColor: c.line } : floatShadow(scheme, 'alta')]}
    >
      <View testID="asa" style={styles.handleZone} {...drag.panHandlers}>
        <View style={[styles.handle, { backgroundColor: c.fieldBorder }]} />
      </View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[t.sheetTitle, styles.title, { color: c.ink }]}>{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" accessibilityState={{ disabled: !dismissible }} disabled={!dismissible}
          onPress={onClose} style={[styles.close, !dismissible && styles.off]} hitSlop={0}>
          <SystemIcon icon={X} color={c.ink} />
        </Pressable>
      </View>
      <ScrollView testID="contenido-de-hoja" style={styles.content} contentContainerStyle={styles.contentInner}>
        {children}
        {footer && footerInside ? <View testID="pie-de-hoja" onLayout={(event) => measureFooter(event.nativeEvent.layout.height, false)} style={[styles.footerInside, { borderTopColor: c.line }]}>{footer}</View> : null}
      </ScrollView>
      {footer && !footerInside ? (
        <View testID="pie-de-hoja" onLayout={(event) => measureFooter(event.nativeEvent.layout.height, true)}
          style={[styles.footer, { borderTopColor: c.line, paddingBottom: spacing.s12 + insets.bottom }]}>{footer}</View>
      ) : null}
    </View>
  );
}

export interface SystemSheetProps extends Omit<SheetPanelProps, 'onDrag'> {
  open: boolean;
  /**
   * Cuando la hoja ya se fue (terminó su salida y se desmontó la ventana). En la web la ventana devuelve el foco a quien
   * la abrió al desmontarse, y eso pisaría el foco que pide la pantalla: aquí se pide de nuevo (lote 4, R-07 del editor).
   */
  onClosed?: () => void;
}

export function SystemSheet({ open, title, onClose, onClosed, children, footer, accessibilityLabel, dismissible = true }: SystemSheetProps) {
  const [roomHeight, setRoomHeight] = useState<number | undefined>(undefined);
  const close = () => { if (dismissible) onClose(); };
  const { c, reduced } = useSystem();
  const web = Platform.OS === 'web';
  // La ventana sigue montada mientras corre la salida.
  const [shown, setShown] = useState(open);
  const progress = useSharedValue(0);
  const dragY = useSharedValue(0);
  useEffect(() => {
    if (open) {
      setShown(true);
      const enter = sheetEnter(reduced, web);
      progress.value = enter.kind === 'spring'
        ? withSpring(1, { damping: enter.damping, stiffness: enter.stiffness, reduceMotion: OURS })
        : withTiming(1, { duration: enter.duration, easing: Easing.bezier(...enter.curve), reduceMotion: OURS });
      return undefined;
    }
    const exit = sheetExit(reduced);
    progress.value = withTiming(0, { duration: exit.duration, easing: Easing.bezier(...exit.curve), reduceMotion: OURS });
    const timer = setTimeout(() => setShown(false), exit.duration);
    return () => clearTimeout(timer);
  }, [open, reduced, web, progress]);
  const slide = !reduced;
  // Valores ya calculados en JS: el worklet no puede llamar a `veilDuration` en el hilo de la UI (worklets.test.ts).
  const veilTarget = open ? 1 : 0;
  const veilMs = veilDuration(reduced);
  const veilStyle = useAnimatedStyle(() => ({ opacity: withTiming(veilTarget, { duration: veilMs, reduceMotion: OURS }) }));
  const panelStyle = useAnimatedStyle(() => (slide
    ? { opacity: 1, transform: [{ translateY: (1 - progress.value) * 640 + dragY.value }] }
    : { opacity: progress.value, transform: [{ translateY: dragY.value }] }));
  const closedRef = useRef(onClosed);
  closedRef.current = onClosed;
  const wasShown = useRef(false);
  useEffect(() => {
    if (shown || open) { wasShown.current = true; return undefined; }
    if (!wasShown.current) return undefined;
    wasShown.current = false;
    // Después de que la ventana devolvió el foco al desmontarse.
    const timer = setTimeout(() => closedRef.current?.(), 0);
    return () => clearTimeout(timer);
  }, [shown, open]);
  if (!shown && !open) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={close} statusBarTranslucent {...(web ? { accessibilityLabel: accessibilityLabel ?? title } : {})}>
      <KeyboardRoom style={styles.room}>
        <Animated.View style={[StyleSheet.absoluteFill, veilStyle]}>
          {/* El velo es para el dedo y el ratón: con teclado y lector se cierra con la × o con Escape, que ya están en la hoja.
              Fuera del orden de Tab, así el foco no sale a un botón invisible (Fable lote 7 R2). */}
          <Pressable testID="velo" focusable={false} tabIndex={-1} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden
            accessibilityRole="button" accessibilityLabel="Cerrar" accessibilityState={{ disabled: !dismissible }} onPress={close} style={[StyleSheet.absoluteFill, { backgroundColor: c.veil }]} />
        </Animated.View>
        {/* El espacio que deja el teclado: aquí se mide cuánto alto tiene la hoja. */}
        <View pointerEvents="box-none" style={styles.space} onLayout={(event) => setRoomHeight(event.nativeEvent.layout.height)}>
          <Animated.View style={[styles.sheetSlot, panelStyle]}>
            <SheetPanel title={title} onClose={close} dismissible={dismissible} roomHeight={roomHeight} trapFocus footer={footer} accessibilityLabel={accessibilityLabel}
              onDrag={(dy) => { dragY.value = dy; }}>
              {children}
            </SheetPanel>
          </Animated.View>
        </View>
      </KeyboardRoom>
    </Modal>
  );
}

const styles = StyleSheet.create({
  room: { flex: 1, justifyContent: 'flex-end' },
  space: { flex: 1, justifyContent: 'flex-end' },
  // Con teclado y texto al 200 % el alto disponible es poco: la hoja no pasa del 92 %, el contenido se desplaza y el pie
  // queda entero (Astra R2, G).
  sheetSlot: { maxHeight: '92%', flexShrink: 1 },
  // P-53 (5B): la hoja es lo más alto; en Día, sombra alta de dos capas teñida de tinta; en Noche, sin sombra, con la
  // superficie (no sube de tono: `surfaceRaised` igualaba al relleno tonal) y un filete arriba.
  panel: { maxHeight: '100%', flexShrink: 1, borderTopLeftRadius: radii.sheet, borderTopRightRadius: radii.sheet, overflow: 'hidden' },
  handleZone: { minHeight: heights.touch, alignItems: 'center', justifyContent: 'center' },
  handle: { width: heights.handle.width, height: heights.handle.height, borderRadius: radii.pill },
  // El asa conserva sus 48 para arrastrar y el título sube hasta ella, sin hueco.
  titleRow: { flexDirection: 'row', alignItems: 'center', marginTop: -spacing.s16, paddingLeft: spacing.page, paddingRight: spacing.s8, gap: spacing.s8 },
  title: { flex: 1 },
  close: { width: heights.touch, height: heights.touch, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: DISABLED_OPACITY },
  content: { flexGrow: 0, flexShrink: 1 },
  contentInner: { paddingHorizontal: spacing.page, paddingTop: spacing.s8, paddingBottom: spacing.s16, gap: spacing.s12 },
  footer: { borderTopWidth: 1, paddingHorizontal: spacing.page, paddingTop: spacing.s12, gap: spacing.s8 },
  footerInside: { borderTopWidth: 1, marginHorizontal: -spacing.page, paddingHorizontal: spacing.page, paddingTop: spacing.s12, paddingBottom: spacing.s12, gap: spacing.s8 },
});
