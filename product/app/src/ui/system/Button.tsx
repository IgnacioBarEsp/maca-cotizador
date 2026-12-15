// Botón del sistema base (E5, E6): tres niveles más destructivo, 52 de alto, ancho completo, texto 16 en 600.
// - primario: lleno tinta, texto marfil; uno por pantalla u hoja.
// - secundario: contorno de 1.5 px en tinta (no el gris de 1 px del campo, para que no parezca un campo vacío), mismo
//   tamaño; máximo uno junto al primario.
// - terciario: texto seminegrita con zona de 48, para «Cancelar» y «Volver».
// - destructivo: texto terracota (terciario) en menús; lleno terracota solo dentro de su confirmación.
// Deshabilitado: la misma variante al 38 %, con la causa escrita debajo. Ocupado: «Registrando…» con indicador, y un
// segundo toque no hace nada. Presión: escala 0.97 en 90 ms y 8 % más oscuro.
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import { pressScale } from './motion';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import type { Palette } from './tokens';
import { borders, DISABLED_OPACITY, heights, motionTokens, PRESSED_OVERLAY, radii, spacing } from './tokens';

export type ButtonLevel = 'primario' | 'secundario' | 'terciario';

export interface ButtonProps {
  label: string;
  onPress: () => void | Promise<unknown>;
  level?: ButtonLevel;
  destructive?: boolean;
  disabled?: boolean;
  /** Por qué está apagado, escrito debajo: «Falta la fecha de entrega». */
  reason?: string;
  /** Mientras guarda: «Registrando…». El botón queda bloqueado. */
  busyLabel?: string;
  busy?: boolean;
  icon?: LucideIcon;
  accessibilityLabel?: string;
  /** Terciario a lo ancho del contenido en lugar de todo el ancho. */
  inline?: boolean;
  style?: StyleProp<ViewStyle>;
}

export interface ButtonLook { background: string; text: string; border: string | null; height: number; }

/** Colores y alto por nivel; puro, para probarlo en Día y en Noche. */
export function buttonLook(c: Palette, level: ButtonLevel, destructive: boolean): ButtonLook {
  if (level === 'primario') return { background: destructive ? c.danger : c.primary, text: destructive ? c.onDanger : c.onPrimary, border: null, height: heights.button };
  if (level === 'secundario') return { background: 'transparent', text: destructive ? c.terracota : c.ink, border: destructive ? c.terracota : c.ink, height: heights.button };
  return { background: 'transparent', text: destructive ? c.terracota : c.ink, border: null, height: heights.touch };
}

export type PressResult = void | Promise<unknown>;

/**
 * El bloqueo del segundo toque (E5), sin React: dos toques antes del repintado llaman una sola vez a `onPress`. Si
 * `onPress` devuelve una promesa, queda bloqueado hasta que se cumpla o falle; al fallar se desbloquea para reintentar.
 * El error es de quien llamó, que lo muestra (E9): el botón solo se libera y no deja una promesa rechazada sin atender.
 * Devuelve la promesa del toque aceptado, o `null` si lo ignoró.
 */
export function createSingleFlight(onChange: (pending: boolean) => void) {
  let running = false;
  return {
    get running() { return running; },
    press(onPress: () => PressResult, busy: boolean): Promise<void> | null {
      if (running || busy) return null;
      const result = onPress();
      if (!result || typeof (result as Promise<unknown>).then !== 'function') return Promise.resolve();
      running = true;
      onChange(true);
      const release = () => { running = false; onChange(false); };
      return (result as Promise<unknown>).then(release, release);
    },
  };
}

export function useSingleFlight(onPress: ButtonProps['onPress'], busy: boolean) {
  const [pending, setPending] = useState(false);
  const flight = useRef<ReturnType<typeof createSingleFlight> | null>(null);
  flight.current ??= createSingleFlight(setPending);
  const press = () => { void flight.current?.press(onPress, busy); };
  return { press, pending };
}

export function SystemButton({ label, onPress, level = 'primario', destructive = false, disabled = false, reason, busyLabel = 'Registrando…', busy = false, icon, accessibilityLabel, inline, style }: ButtonProps) {
  const { c, t, reduced } = useSystem();
  const { press, pending } = useSingleFlight(onPress, busy);
  const working = busy || pending;
  const [pressed, setPressed] = useState(false);
  const look = buttonLook(c, level, destructive);
  // Los números se calculan aquí, en JS: el worklet solo recibe valores, nunca una función común (en Android no existiría
  // en el hilo de la UI; lo prueba worklets.test.ts).
  const scaleTarget = pressScale(pressed, reduced);
  const pressMs = motionTokens.press;
  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(scaleTarget, { duration: pressMs, easing: Easing.out(Easing.ease) }) }],
  }));
  const shown = working ? busyLabel : label;
  const off = disabled || working;
  return (
    <View style={[inline ? styles.inline : styles.block, style]}>
      <Animated.View style={[scaleStyle, { opacity: disabled ? DISABLED_OPACITY : 1 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={working ? busyLabel : accessibilityLabel ?? label}
          accessibilityState={{ disabled: off, busy: working }}
          accessibilityHint={disabled && reason ? reason : undefined}
          disabled={off}
          onPress={press}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          style={[styles.base, {
            minHeight: look.height, backgroundColor: look.background,
            borderColor: look.border ?? 'transparent', borderWidth: look.border ? borders.secondary : 0,
            paddingHorizontal: level === 'terciario' ? spacing.s12 : spacing.page,
          }]}
        >
          {pressed && !off ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]} /> : null}
          {working ? <ActivityIndicator size="small" color={look.text} /> : icon ? <SystemIcon icon={icon} color={look.text} size={20} /> : null}
          <Text style={[t.button, styles.label, { color: look.text }]}>{shown}</Text>
        </Pressable>
      </Animated.View>
      {disabled && reason ? <Text style={[t.meta, styles.reason, { color: c.meta }]}>{reason}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { alignSelf: 'stretch' },
  inline: { alignSelf: 'flex-start' },
  base: { borderRadius: radii.button, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.s8, paddingVertical: spacing.s8, overflow: 'hidden' },
  overlay: { backgroundColor: PRESSED_OVERLAY },
  // Sin límite de líneas: al 200 % el importe del botón se envuelve, nunca se corta (E5, E13).
  label: { textAlign: 'center', flexShrink: 1 },
  reason: { marginTop: spacing.s4, textAlign: 'center' },
});
