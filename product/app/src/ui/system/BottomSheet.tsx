// Hoja inferior del sistema base (E7): radio 24 arriba, asa de 36 × 4 con zona de 48, título serif 20 y × de 48,
// contenido con desplazamiento y pie fijo con el primario. Velo único (tinta al 45 % en Día, negro al 60 % en Noche) que
// cierra al tocarlo. Entra con resorte (20, 220) en el teléfono y 260 ms en la web; con «Reducir movimiento», fundido de
// 120 ms sin desplazamiento. Se abre con el `Modal` de `sheet.tsx`, así nunca dibuja sobre el candado (#250).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { KeyboardRoom, Modal } from '../sheet';
import { SystemIcon } from './Icon';
import { dragCloses, sheetEnter, sheetExit, veilDuration } from './motion';
import { useSystem } from './SystemProvider';
import { heights, radii, spacing } from './tokens';

export interface SheetPanelProps {
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** Pie fijo: el primario de la hoja (y, si hace falta, un terciario). */
  footer?: ReactNode;
  accessibilityLabel?: string;
  /** Se llama mientras el asa se arrastra, con el desplazamiento hacia abajo en px. */
  onDrag?: (dy: number) => void;
}

/** La hoja sin ventana: se dibuja en línea en la vitrina y dentro de `SystemSheet`. */
export function SheetPanel({ title, onClose, children, footer, accessibilityLabel, onDrag }: SheetPanelProps) {
  const { c, t } = useSystem();
  const insets = useSafeAreaInsets();
  const height = useRef(600);
  const drag = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => gesture.dy > 4,
    onPanResponderMove: (_, gesture) => onDrag?.(Math.max(0, gesture.dy)),
    onPanResponderRelease: (_, gesture) => {
      onDrag?.(0);
      if (dragCloses(gesture.dy, height.current)) onClose();
    },
    onPanResponderTerminate: () => onDrag?.(0),
  })).current;
  return (
    <View
      accessibilityViewIsModal
      aria-modal
      accessibilityLabel={accessibilityLabel ?? title}
      onLayout={(event) => { height.current = event.nativeEvent.layout.height; }}
      style={[styles.panel, { backgroundColor: c.surfaceRaised }]}
    >
      <View testID="asa" style={styles.handleZone} {...drag.panHandlers}>
        <View style={[styles.handle, { backgroundColor: c.fieldBorder }]} />
      </View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[t.sheetTitle, styles.title, { color: c.ink }]}>{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} style={styles.close} hitSlop={0}>
          <SystemIcon icon={X} color={c.ink} />
        </Pressable>
      </View>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>{children}</ScrollView>
      {footer ? (
        <View testID="pie-de-hoja" style={[styles.footer, { borderTopColor: c.line, paddingBottom: spacing.s12 + insets.bottom }]}>{footer}</View>
      ) : null}
    </View>
  );
}

export interface SystemSheetProps extends Omit<SheetPanelProps, 'onDrag'> {
  open: boolean;
}

export function SystemSheet({ open, title, onClose, children, footer, accessibilityLabel }: SystemSheetProps) {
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
        ? withSpring(1, { damping: enter.damping, stiffness: enter.stiffness })
        : withTiming(1, { duration: enter.duration, easing: Easing.bezier(...enter.curve) });
      return undefined;
    }
    const exit = sheetExit(reduced);
    progress.value = withTiming(0, { duration: exit.duration, easing: Easing.bezier(...exit.curve) });
    const timer = setTimeout(() => setShown(false), exit.duration);
    return () => clearTimeout(timer);
  }, [open, reduced, web, progress]);
  const slide = !reduced;
  const veilStyle = useAnimatedStyle(() => ({ opacity: withTiming(open ? 1 : 0, { duration: veilDuration(reduced) }) }));
  const panelStyle = useAnimatedStyle(() => (slide
    ? { opacity: 1, transform: [{ translateY: (1 - progress.value) * 640 + dragY.value }] }
    : { opacity: progress.value, transform: [{ translateY: dragY.value }] }));
  if (!shown && !open) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardRoom style={styles.room}>
        <Animated.View style={[StyleSheet.absoluteFill, veilStyle]}>
          <Pressable testID="velo" accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: c.veil }]} />
        </Animated.View>
        <Animated.View style={[styles.sheetSlot, panelStyle]}>
          <SheetPanel title={title} onClose={onClose} footer={footer} accessibilityLabel={accessibilityLabel}
            onDrag={(dy) => { dragY.value = dy; }}>
            {children}
          </SheetPanel>
        </Animated.View>
      </KeyboardRoom>
    </Modal>
  );
}

const styles = StyleSheet.create({
  room: { flex: 1, justifyContent: 'flex-end' },
  sheetSlot: { maxHeight: '92%' },
  panel: { borderTopLeftRadius: radii.sheet, borderTopRightRadius: radii.sheet, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: -2 }, elevation: 8 },
  handleZone: { minHeight: heights.touch, alignItems: 'center', justifyContent: 'center' },
  handle: { width: heights.handle.width, height: heights.handle.height, borderRadius: radii.pill },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.page, paddingRight: spacing.s8, gap: spacing.s8 },
  title: { flex: 1 },
  close: { width: heights.touch, height: heights.touch, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 0 },
  contentInner: { paddingHorizontal: spacing.page, paddingTop: spacing.s8, paddingBottom: spacing.s16, gap: spacing.s12 },
  footer: { borderTopWidth: 1, paddingHorizontal: spacing.page, paddingTop: spacing.s12, gap: spacing.s8 },
});
