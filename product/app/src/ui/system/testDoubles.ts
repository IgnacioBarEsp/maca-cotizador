// Dobles de React Native, Reanimated y Lucide para las pruebas del sistema base. Se dibuja con react-dom/server: cada
// control queda como HTML con su rol, su nombre y su estilo aplanado en `data-style`, así la prueba lee lo que la
// persona y el lector de pantalla reciben. No es código de la app: solo lo importan los `*.test.ts` de esta carpeta.
import { createElement, type ReactNode } from 'react';

type Props = Record<string, unknown> & { children?: ReactNode | ((state: { pressed: boolean }) => ReactNode) };

export const pressedState = { value: false };
export const scaleState = { value: 1 };
export const colorSchemeState = { value: 'light' as 'light' | 'dark' };

function flatten(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flatten));
  return style && typeof style === 'object' ? (style as Record<string, unknown>) : {};
}

function attributes(props: Props, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const state = (props.accessibilityState ?? {}) as Record<string, unknown>;
  const style = flatten(typeof props.style === 'function' ? (props.style as (s: { pressed: boolean }) => unknown)({ pressed: pressedState.value }) : props.style);
  return {
    role: props.accessibilityRole ?? props.role,
    'aria-label': props.accessibilityLabel ?? props['aria-label'],
    'aria-disabled': state.disabled ? 'true' : undefined,
    'aria-busy': state.busy ? 'true' : undefined,
    'aria-selected': state.selected ? 'true' : undefined,
    'aria-checked': state.checked === undefined ? undefined : String(state.checked),
    'aria-live': props.accessibilityLiveRegion,
    'aria-hidden': props['aria-hidden'] ? 'true' : undefined,
    'aria-modal': props['aria-modal'] ? 'true' : undefined,
    'data-testid': props.testID,
    'data-hint': props.accessibilityHint,
    'data-style': Object.keys(style).length ? JSON.stringify(style) : undefined,
    // Visible en el marcado para que una prueba vea un límite de líneas (Astra R2, M).
    'data-number-of-lines': typeof props.numberOfLines === 'number' ? String(props.numberOfLines) : undefined,
    // Que el botón escucha la tecla (Reemplazo Astra R3, X: sin esto, Enter mantenido vuelve a repetir).
    'data-keys': typeof props.onKeyDown === 'function' && typeof props.onKeyUp === 'function' ? 'true' : undefined,
    'data-max-font-scale': typeof props.maxFontSizeMultiplier === 'number' ? String(props.maxFontSizeMultiplier) : undefined,
    // Que el orden de Tab se vea en el marcado (QA R1 del #414, m3).
    tabIndex: typeof props.tabIndex === 'number' ? props.tabIndex : undefined,
    // Que una capa no atrapa los toques (QA #412, m5, P4).
    'data-pointer-events': typeof props.pointerEvents === 'string' ? props.pointerEvents : undefined,
    ...extra,
  };
}

function children(props: Props): ReactNode {
  return typeof props.children === 'function' ? props.children({ pressed: pressedState.value }) : props.children;
}

const block = (tag: string) => (props: Props) => createElement(tag, attributes(props), children(props));

export const reactNativeDouble = {
  Platform: { OS: 'web', select: (choices: Record<string, unknown>) => choices.web ?? choices.default },
  StyleSheet: { create: <T,>(styles: T) => styles, hairlineWidth: 1, flatten, absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } },
  View: block('div'),
  Text: block('span'),
  ScrollView: block('div'),
  Image: (props: Props) => createElement('img', attributes(props, { src: (props.source as { uri?: string } | undefined)?.uri, 'data-resize': props.resizeMode })),
  ActivityIndicator: (props: Props) => createElement('progress', attributes(props, { 'data-color': props.color })),
  Pressable: (props: Props) => createElement('button', attributes(props, { disabled: props.disabled ? true : undefined, type: 'button' }), children(props)),
  TextInput: (props: Props) => createElement('input', attributes(props, {
    value: props.value as string, placeholder: props.placeholder, readOnly: true, inputMode: props.inputMode, 'aria-invalid': props['aria-invalid'],
  })),
  PanResponder: { create: () => ({ panHandlers: {} }) },
  AccessibilityInfo: { announceForAccessibility: () => undefined },
  useColorScheme: () => colorSchemeState.value,
  useWindowDimensions: () => ({ width: 360, height: 800, fontScale: scaleState.value, scale: 1 }),
};

const animated = (tag: string) => (props: Props) => createElement(tag, attributes(props), children(props));

export const reanimatedDouble = {
  default: { View: animated('div'), Text: animated('span') },
  useSharedValue: <T,>(value: T) => ({ value }),
  useAnimatedStyle: (worklet: () => object) => worklet(),
  withTiming: <T,>(value: T) => value,
  withSpring: <T,>(value: T) => value,
  withDelay: <T,>(_: number, value: T) => value,
  withRepeat: <T,>(value: T) => value,
  withSequence: <T,>(...values: T[]) => values[values.length - 1],
  cancelAnimation: () => undefined,
  runOnJS: <F,>(fn: F) => fn,
  interpolate: (_v: number, _i: number[], output: number[]) => output[0],
  ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
  Easing: { bezier: () => (t: number) => t, linear: (t: number) => t, inOut: (f: unknown) => f, out: (f: unknown) => f, in: (f: unknown) => f, ease: (t: number) => t },
};

/** Cada ícono de Lucide queda como `<svg data-icon="Nombre">`, para comprobar cuál se dibuja. */
export function lucideDouble(names: readonly string[]) {
  return Object.fromEntries(names.map((name) => [name, (props: Props) => createElement('svg', {
    'data-icon': name, 'data-size': props.size, 'data-stroke': props.strokeWidth, 'data-color': props.color, 'aria-hidden': 'true',
  })]));
}

export const LUCIDE_NAMES = [
  'Search', 'X', 'Check', 'ChevronRight', 'CloudOff', 'CircleAlert', 'CircleCheck', 'Inbox', 'SearchX', 'CalendarX', 'Plus', 'Trash2', 'Undo2', 'Flower2', 'Minus', 'Calculator', 'Users', 'ArrowUp', 'TriangleAlert',
] as const;

/** Lee el estilo aplanado del primer elemento con ese nombre accesible. */
export function styleOf(markup: string, label: string): Record<string, unknown> {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`aria-label="${escaped}"[^>]*?data-style="([^"]*)"`).exec(markup);
  return match ? JSON.parse(match[1]!.replace(/&quot;/g, '"')) as Record<string, unknown> : {};
}

/** El HTML con las comillas de `data-style` legibles, para buscar `"minHeight":52`. */
export function readable(markup: string): string {
  return markup.replace(/&quot;/g, '"');
}

/** react-native-svg como SVG del navegador, para ver que el moño se dibuja y queda oculto al lector. */
export const svgDouble = {
  default: (props: Props) => createElement('svg', { 'data-svg': 'moño', 'aria-hidden': props['aria-hidden'] ? 'true' : undefined, width: props.width }, children(props)),
  Path: (props: Props) => createElement('path', { d: props.d, stroke: props.stroke, fill: props.fill }),
  Circle: (props: Props) => createElement('circle', { r: props.r, fill: props.fill, stroke: props.stroke, 'stroke-dasharray': props.strokeDasharray }),
  Defs: (props: Props) => createElement('defs', null, children(props)),
  LinearGradient: (props: Props) => createElement('linearGradient', { id: props.id, x1: props.x1, y1: props.y1, x2: props.x2, y2: props.y2 }, children(props)),
  Stop: (props: Props) => createElement('stop', { offset: props.offset, 'stop-color': props.stopColor }),
  Rect: (props: Props) => createElement('rect', { fill: props.fill, width: props.width, height: props.height }),
};
