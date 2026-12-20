// #597 · Salir del borrador cuando no se pudo guardar. Perder lo escrito no se deshace, así que se confirma (08: lo
// irreversible se confirma): «Seguir editando» es la acción principal y la que toma el foco; Escape y el fondo también
// se quedan. Es la ventana de la casa de 08 («Confirmar salir sin guardar»): centrada en todo ancho, como «Descartar
// cambios» de BouquetEdit117, hasta 440 de ancho y radio 16.
import { useEffect, useRef, useState } from 'react';
import type * as React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Modal } from './sheet';

type Props = {
  night: boolean;
  textScale: number;
  /** El borrador nunca se guardó: salir lo pierde entero. */
  fresh: boolean;
  /** Alguna opción no tiene flores ni insumos: es la causa probable y se dice. */
  incomplete: boolean;
  onStay: () => void;
  onLeave: () => void;
};
type Focusable = { focus?: () => void; isConnected?: boolean };
type KeyLike = { key?: string; preventDefault?: () => void };
type DocLike = {
  activeElement?: unknown;
  addEventListener?: (type: 'keydown', listener: (event: KeyLike) => void) => void;
  removeEventListener?: (type: 'keydown', listener: (event: KeyLike) => void) => void;
};

const SERIF = 'Caslon400';
const SANS = 'Jakarta400';
const DialogView = View as unknown as React.ComponentType<Omit<React.ComponentProps<typeof View>, 'role' | 'aria-modal'> & { role?: 'dialog'; 'aria-modal'?: boolean }>;
const webFocusRing: TextStyle | null = Platform.OS === 'web' ? ({ outlineWidth: 2, outlineStyle: 'solid', outlineColor: '#b7873f', outlineOffset: 2 } as unknown as TextStyle) : null;
const webBlur: ViewStyle | null = Platform.OS === 'web' ? ({ backdropFilter: 'blur(2px)', WebkitBackdropFilter: 'blur(2px)' } as unknown as ViewStyle) : null;
const sz = (n: number, scale: number): number => (Platform.OS === 'web' ? n * scale : n);
const isFocusable = (value: unknown): value is Focusable => typeof value === 'object' && value !== null && typeof (value as Focusable).focus === 'function';
const getDoc = (): DocLike | undefined => (Platform.OS === 'web' ? (globalThis as unknown as { document?: DocLike }).document : undefined);
const isFocusVisible = (event: unknown): boolean => {
  const target = (event as { target?: { matches?: (selector: string) => boolean } } | null)?.target;
  return target && typeof target.matches === 'function' ? target.matches(':focus-visible') : true;
};

export function LeaveSheet117({ night, textScale, fresh, incomplete, onStay, onLeave }: Props) {
  const web = Platform.OS === 'web';
  const stayEl = useRef<Focusable | null>(null);
  const previousEl = useRef<Focusable | null>(null);
  const onStayRef = useRef(onStay);
  onStayRef.current = onStay;
  const [stayFocused, setStayFocused] = useState(false);
  const [leaveFocused, setLeaveFocused] = useState(false);

  useEffect(() => {
    const doc = getDoc();
    const active = doc?.activeElement;
    if (isFocusable(active)) previousEl.current = active;
    const onKey = (event: KeyLike): void => {
      if (event.key === 'Escape' || event.key === 'Esc') {
        event.preventDefault?.();
        onStayRef.current();
      }
    };
    doc?.addEventListener?.('keydown', onKey);
    const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => { stayEl.current?.focus?.(); }) : 0;
    return () => {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      doc?.removeEventListener?.('keydown', onKey);
      const previous = previousEl.current;
      if (previous && previous.isConnected !== false) previous.focus?.();
    };
  }, []);

  const ink = night ? '#f2e6d2' : '#183551';
  const bodyBg = night ? '#1c2c38' : '#fffbf6';
  const danger = night ? '#ffb4a8' : '#932d29';
  const title = 'No se pudo guardar';
  const cause = incomplete ? 'Revisa que cada opción tenga flores y precio. ' : '';
  const copy = cause + (fresh
    ? 'Si sales ahora, se pierde esta cotización.'
    : 'Si sales ahora, se pierden los cambios desde la última vez que se guardó.');

  return (
    <Modal visible transparent onRequestClose={onStay}>
      <View style={styles.overlay}>
        <Pressable accessible={false} focusable={false} onPress={onStay} style={[styles.backdrop, webBlur]} />
        <DialogView
          testID="leave-sheet"
          accessibilityViewIsModal
          importantForAccessibility="yes"
          accessibilityLabel={title}
          role={web ? 'dialog' : undefined}
          aria-modal={web ? true : undefined}
          style={[styles.sheet, { backgroundColor: bodyBg }]}
        >
          <Text accessibilityRole="header" allowFontScaling={!web} style={[styles.title, { color: ink, fontSize: sz(26, textScale), lineHeight: sz(32, textScale) }]}>
            {title}
          </Text>
          <Text allowFontScaling={!web} style={[styles.copy, { color: ink, fontSize: sz(15.36, textScale), lineHeight: sz(23.04, textScale) }]}>
            {copy}
          </Text>
          <Pressable
            ref={(node) => { stayEl.current = isFocusable(node) ? node : null; }}
            testID="leave-stay"
            onPress={onStay}
            accessibilityRole="button"
            accessibilityLabel="Seguir editando"
            onFocus={(event) => setStayFocused(isFocusVisible(event))}
            onBlur={() => setStayFocused(false)}
            style={({ pressed }) => [styles.primary, { backgroundColor: night ? '#f2e6d2' : '#173654' }, pressed && styles.pressed, stayFocused && webFocusRing]}
          >
            <Text allowFontScaling={!web} style={[styles.primaryText, { color: night ? '#173654' : '#ffffff', fontSize: sz(17.12, textScale), lineHeight: sz(22.2, textScale) }]}>
              Seguir editando
            </Text>
          </Pressable>
          <Pressable
            testID="leave-discard"
            onPress={onLeave}
            accessibilityRole="button"
            accessibilityLabel="Salir sin guardar"
            onFocus={(event) => setLeaveFocused(isFocusVisible(event))}
            onBlur={() => setLeaveFocused(false)}
            style={({ pressed }) => [styles.secondary, { borderColor: danger }, pressed && styles.pressed, leaveFocused && webFocusRing]}
          >
            <Text allowFontScaling={!web} style={[styles.secondaryText, { color: danger, fontSize: sz(15.36, textScale), lineHeight: sz(21.6, textScale) }]}>
              Salir sin guardar
            </Text>
          </Pressable>
        </DialogView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#0e233e75' },
  sheet: { width: '100%', maxWidth: 440, maxHeight: '90%', borderRadius: 16, overflow: 'hidden', elevation: 12, padding: 20, gap: 16 },
  title: { fontFamily: SERIF, fontWeight: '400' },
  copy: { fontFamily: SANS, fontWeight: '400' },
  primary: { width: '100%', minHeight: 56, borderRadius: 5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  primaryText: { fontFamily: SERIF, fontWeight: '400', textAlign: 'center' },
  secondary: { width: '100%', minHeight: 48, borderRadius: 5, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  secondaryText: { fontFamily: 'Jakarta600', textAlign: 'center' },
  pressed: { opacity: 0.86 },
});
