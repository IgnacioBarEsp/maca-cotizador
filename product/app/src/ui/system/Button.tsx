// Botón del sistema base (E5, E6), con la forma editorial de P-53 (B3, elegida por Ignacio el 15 dic). Radio 4.
// - primario: lleno tinta, texto marfil, etiqueta en Libre Caslon 17/22; 52 de alto; uno a la vista.
// - secundario: sin relleno ni contorno; texto en tinta, Libre Franklin 500 de 16, con una raya de 1 px en tinta a 3 px
//   bajo el texto y del ancho del texto. Conserva la zona táctil del botón. La raya fina solo significa «secundario».
// - terciario: texto en tinta sin raya, zona de 48, para «Cancelar» y «Volver».
// - destructivo: texto terracota en menús; lleno terracota solo dentro de su confirmación.
// Apagado: relleno tonal con la etiqueta en `offLabel`, opacidad 1 y su causa escrita debajo (sustituye al 38 %); el
// secundario y el terciario apagados quedan en `offLabel`. Ocupado: como el principal, con el círculo que gira y
// «Registrando…»; un segundo toque no hace nada. Presión: escala 0.97 en 90 ms y 8 % más oscuro.
// Profundidad (ronda 9, 5B): el botón lleno de Día lleva brillo interior de 1 px y la sombra baja teñida de tinta; al
// presionar se queda solo con el brillo (en la web, en 120 ms; sin transición con «Reducir movimiento»). Apagado, sin
// sombra; en Noche, nunca.
import { useRef, useState, type Ref } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import { selectionTick } from '../../platform/haptics';
import { cappedSize } from '../textScale';
import { pressScale } from './motion';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import type { Palette } from './tokens';
import { buttonShadow, heights, motionTokens, PRESSED_OVERLAY, radii, shadowTransition, spacing } from './tokens';

export type ButtonLevel = 'primario' | 'secundario' | 'terciario';

/**
 * A × 2 la etiqueta del lleno llega a 32/38, no a 34/44 (ESPECIFICACION §2.7; QA #411, m1): así «Registrar $480.00 en
 * efectivo» no pasa a tres renglones. En la web, `cappedSize` pone el tope en CSS; en Android, `maxFontSizeMultiplier`.
 */
export const BUTTON_LABEL_MAX_SCALE = 32 / 17;
const BUTTON_LINE_MAX_SCALE = 38 / 22;
export const filledLabelSize = () => ({ fontSize: cappedSize(17, BUTTON_LABEL_MAX_SCALE), lineHeight: cappedSize(22, BUTTON_LINE_MAX_SCALE) });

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
  /** Vibra leve al tocar: solo en las acciones clave (apartar, cobrar, entregar, enviar). */
  haptic?: boolean;
  /** Terciario a lo ancho del contenido en lugar de todo el ancho. */
  inline?: boolean;
  style?: StyleProp<ViewStyle>;
  /** El control que toca la persona, para devolverle el foco (lote 4: «‹ Cotizar» del editor). */
  controlRef?: Ref<View>;
}

export interface ButtonLook {
  background: string;
  text: string;
  /** Contorno: ninguno desde P-53 (el contorno ya no se usa en botones). */
  border: string | null;
  /** La raya de 1 px bajo el texto del secundario. */
  rule: string | null;
  height: number;
}

/** Colores y alto por nivel; puro, para probarlo en Día y en Noche. `disabled` no cuenta el ocupado, que se ve lleno. */
export function buttonLook(c: Palette, level: ButtonLevel, destructive: boolean, disabled = false): ButtonLook {
  if (level === 'primario') {
    if (disabled) return { background: c.tonal, text: c.offLabel, border: null, rule: null, height: heights.button };
    return { background: destructive ? c.danger : c.primary, text: destructive ? c.onDanger : c.onPrimary, border: null, rule: null, height: heights.button };
  }
  const text = disabled ? c.offLabel : destructive ? c.terracota : c.link;
  if (level === 'secundario') return { background: 'transparent', text, border: null, rule: text, height: heights.button };
  return { background: 'transparent', text, border: null, rule: null, height: heights.touch };
}

export type PressResult = void | Promise<unknown>;

/** Lo que cumple la promesa de una acción: `null` y `false` dicen que no se hizo (`api.change` falla así). */
export function actionSucceeded(value: unknown): boolean {
  return value !== null && value !== false;
}

/**
 * El bloqueo del segundo toque (E5), sin React: dos toques antes del repintado llaman una sola vez a `onPress`. Si
 * `onPress` devuelve una promesa, queda bloqueado hasta que se cumpla o falle; al fallar se desbloquea para reintentar.
 * Una promesa que se cumple con `null` o `false` también es un fallo: así falla `api.change` en la app (Reemplazo
 * Astra R3, F).
 * El error es de quien llamó, que lo muestra (E9): el botón solo se libera y no deja una promesa rechazada sin atender.
 * Devuelve la promesa del toque aceptado, o `null` si lo ignoró.
 */
export function createSingleFlight(onChange: (pending: boolean) => void, { holdOnSuccess = false } = {}) {
  let running = false;
  return {
    get running() { return running; },
    /** Devuelve si la acción salió bien (`true`), falló (`false`), o `null` si el toque se ignoró. */
    press(onPress: () => PressResult, busy: boolean): Promise<boolean> | null {
      if (running || busy) return null;
      const result = onPress();
      if (!result || typeof (result as Promise<unknown>).then !== 'function') return Promise.resolve(true);
      running = true;
      onChange(true);
      const release = () => { running = false; onChange(false); };
      // Con `holdOnSuccess` (la confirmación que se va), lo que salió bien no se repite: sigue bloqueado hasta `reset()`.
      return (result as Promise<unknown>).then((value) => {
        const ok = actionSucceeded(value);
        if (!ok || !holdOnSuccess) release();
        return ok;
      }, () => { release(); return false; });
    },
    /** Vuelve a aceptar toques: la confirmación se abrió otra vez. */
    reset() { if (running) { running = false; onChange(false); } },
  };
}

/**
 * Enter o espacio mantenidos (web y escritorio): el teclado repite `keydown` mientras la tecla sigue abajo. Solo la
 * primera pulsación desde que se soltó la tecla puede llamar a la acción, también si es síncrona; las repeticiones se
 * ignoran hasta soltarla (Astra R2, H). Los toques con el dedo o el ratón no pasan por aquí.
 */
export function createKeyGate(holdMs = 600) {
  let held = false;
  let armed = false;
  let last = -Infinity;
  return {
    down(repeat: boolean, now = Date.now()) {
      // Un keydown sin repeat es siempre una pulsación nueva, aunque se haya perdido el keyup (el botón ocupado soltó el
      // foco y la tecla se soltó en otro lado).
      if (!repeat) armed = true;
      held = true;
      last = now;
    },
    up() { held = false; },
    /**
     * ¿La activación que llega viene de la tecla? En Edge, cada `keydown` (también los repetidos) produce un `click` sin
     * tecla; mientras la tecla esté abajo, ese click es del teclado. Si se pierde el `keyup` (el foco se fue), deja de
     * contar a los `holdMs` del último `keydown`, así el ratón nunca queda bloqueado.
     */
    fromKeyboard(now = Date.now()) { return held && now - last < holdMs; },
    /** ¿Esta activación por teclado cuenta? Consume la pulsación. */
    allow(): boolean {
      if (!armed) return false;
      armed = false;
      return true;
    },
  };
}

// react-native-web llama a onPress con el `keyup` del documento (sin `nativeEvent`); onKeyDown recibe el evento de React.
type KeyEventish = object | undefined;
type KeyFields = { key?: string; repeat?: boolean; nativeEvent?: { key?: string; repeat?: boolean } };
const keyOf = (event: KeyEventish) => (event as KeyFields | undefined)?.key ?? (event as KeyFields | undefined)?.nativeEvent?.key;
const repeatOf = (event: KeyEventish) => Boolean((event as KeyFields | undefined)?.repeat ?? (event as KeyFields | undefined)?.nativeEvent?.repeat);
const isActivationKey = (key?: string) => key === 'Enter' || key === ' ' || key === 'Spacebar';

/**
 * Lo que hace el botón con cada evento, sin React, para probarlo con la secuencia real de Edge (Reemplazo Astra R3, X): el
 * bloqueo del segundo toque y el filtro de la tecla mantenida juntos.
 */
export function createButtonPress(onChange: (pending: boolean) => void, holdMs?: number) {
  const flight = createSingleFlight(onChange);
  const keys = createKeyGate(holdMs);
  return {
    press(onPress: () => PressResult, busy: boolean, event?: KeyEventish, now = Date.now()) {
      const fromKeyboard = isActivationKey(keyOf(event)) || keys.fromKeyboard(now);
      if (fromKeyboard && !keys.allow()) return null;
      return flight.press(onPress, busy);
    },
    onKeyDown(event: KeyEventish, now = Date.now()) { if (isActivationKey(keyOf(event))) keys.down(repeatOf(event), now); },
    onKeyUp(event: KeyEventish) { if (isActivationKey(keyOf(event))) keys.up(); },
  };
}

export function useSingleFlight(onPress: ButtonProps['onPress'], busy: boolean) {
  const [pending, setPending] = useState(false);
  const button = useRef<ReturnType<typeof createButtonPress> | null>(null);
  button.current ??= createButtonPress(setPending);
  const press = (event?: KeyEventish) => { void button.current?.press(onPress, busy, event); };
  const onKeyDown = (event: KeyEventish) => button.current?.onKeyDown(event);
  const onKeyUp = (event: KeyEventish) => button.current?.onKeyUp(event);
  return { press, pending, onKeyDown, onKeyUp };
}

export function SystemButton({ label, onPress, level = 'primario', destructive = false, disabled = false, reason, busyLabel = 'Registrando…', busy = false, haptic = false, icon, accessibilityLabel, inline, style, controlRef }: ButtonProps) {
  const { c, t, reduced, scheme } = useSystem();
  const { press, pending, onKeyDown, onKeyUp } = useSingleFlight(onPress, busy);
  const working = busy || pending;
  const [pressed, setPressed] = useState(false);
  const look = buttonLook(c, level, destructive, disabled && !working);
  // Los números se calculan aquí, en JS: el worklet solo recibe valores, nunca una función común (en Android no existiría
  // en el hilo de la UI; lo prueba worklets.test.ts).
  const scaleTarget = pressScale(pressed, reduced);
  const never = ReduceMotion.Never;
  const pressMs = motionTokens.press;
  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(scaleTarget, { duration: pressMs, easing: Easing.out(Easing.ease), reduceMotion: never }) }],
  }));
  const shown = working ? busyLabel : label;
  const off = disabled || working;
  return (
    <View style={[inline ? styles.inline : styles.block, style]}>
      <Animated.View style={[scaleStyle, styles.shadowBox, buttonShadow(scheme, level, disabled, pressed && !off), shadowTransition(reduced, Platform.OS === 'web')]}>
        <Pressable
          ref={controlRef}
          accessibilityRole="button"
          accessibilityLabel={working ? busyLabel : accessibilityLabel ?? label}
          accessibilityState={{ disabled: off, busy: working }}
          accessibilityHint={disabled && reason ? reason : undefined}
          disabled={off}
          onPress={press}
          // Solo en la web: react-native-web pasa estos eventos del teclado al elemento.
          {...({ onKeyDown, onKeyUp } as object)}
          onPressIn={() => { setPressed(true); if (haptic) selectionTick(); }}
          onPressOut={() => setPressed(false)}
          style={[styles.base, {
            minHeight: look.height, backgroundColor: look.background,
            paddingHorizontal: level === 'primario' ? spacing.page : spacing.s12,
          }]}
        >
          {pressed && !off ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]} /> : null}
          {working ? <ActivityIndicator size="small" color={look.text} /> : icon ? <SystemIcon icon={icon} color={look.text} size={20} /> : null}
          {look.rule
            ? (
              <View style={[styles.ruled, { borderBottomColor: look.rule }]}>
                <Text style={[t.action, styles.label, { color: look.text }]}>{shown}</Text>
              </View>
            )
            : level === 'primario'
              ? <Text maxFontSizeMultiplier={BUTTON_LABEL_MAX_SCALE} style={[t.button, filledLabelSize(), styles.label, { color: look.text }]}>{shown}</Text>
              : <Text style={[t.action, styles.label, { color: look.text }]}>{shown}</Text>}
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
  // La sombra va en la caja que escala, con el mismo radio, para que `overflow: hidden` del botón no la corte.
  shadowBox: { borderRadius: radii.button },
  overlay: { backgroundColor: PRESSED_OVERLAY },
  // Sin límite de líneas: al 200 % el importe del botón se envuelve, nunca se corta (E5, E13).
  label: { textAlign: 'center', flexShrink: 1 },
  // La raya del secundario: 1 px a 3 px bajo el texto, del ancho del texto (P-53, B3).
  ruled: { flexShrink: 1, borderBottomWidth: 1, paddingBottom: 3 },
  reason: { marginTop: spacing.s4, textAlign: 'center' },
});
