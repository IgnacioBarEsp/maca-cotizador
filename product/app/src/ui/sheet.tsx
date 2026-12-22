// The only place that opens a window over the app (#250, review M1 and M3). A `Modal` is drawn outside the tree that Root
// hides when MACA locks, so every sheet, menu and confirmation uses this one: while the app is locked it draws nothing.
// `sheet.test.ts` fails if any other file takes `Modal` or `KeyboardAvoidingView` from React Native.
import { createContext, useContext, useEffect, useRef, useState, type Key, type ReactNode, type ReactPortal } from 'react';
import { KeyboardAvoidingView, Modal as NativeModal, Platform, type ModalProps, type StyleProp, type ViewStyle } from 'react-native';
import { useKeyboardInset } from './keyboardInset';
import { AppLocked117, useAppLocked117 } from './appLock117';

/** Root says here whether the lock covers the app. A nested local lock (PIN del taller) compone con el padre. */
export function AppLock({ locked, children }: { locked: boolean; children: ReactNode }) {
  const parent = useContext(AppLocked117);
  return <AppLocked117.Provider value={parent || locked}>{children}</AppLocked117.Provider>;
}

type WebPortal117 = (children: ReactNode, container: Element | DocumentFragment, key?: Key | null) => ReactPortal;

/** `react-dom` only exists on web and is loaded there at runtime; native/SSR render the notice in place. */
function webPortal117(): WebPortal117 | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;
  try {
    const reactDom = require('react-dom') as { createPortal?: WebPortal117 };
    return typeof reactDom.createPortal === 'function' ? reactDom.createPortal : null;
  } catch {
    return null;
  }
}

/**
 * Aviso web que sale de la pila de contextos (p. ej. sobre una hoja confirmada) sin saltarse el bloqueo de MACA:
 * con la app bloqueada no dibuja nada; en web lo monta en `document.body`, y en SSR/native lo deja en su sitio.
 */
export function WebNotice117({ children }: { children: ReactNode }) {
  const locked = useAppLocked117();
  if (locked) return null;
  const target: HTMLElement | null = typeof document !== 'undefined' ? document.body as HTMLElement | null : null;
  if (Platform.OS !== 'web' || target === null) return <>{children}</>;
  const portal = webPortal117();
  return portal === null ? <>{children}</> : portal(children, target);
}

type SheetMemory = { locked: boolean; values: Map<string, unknown> };
const Memory = createContext<SheetMemory | null>(null);

/** React Native's `Modal`, closed while MACA is locked. It opens again, with `useSheetState` as it was, after unlocking. */
export function Modal({ children, ...props }: ModalProps) {
  const locked = useAppLocked117();
  const memory = useRef<SheetMemory>({ locked, values: new Map() }).current;
  memory.locked = locked;
  if (locked) return null;
  return <NativeModal {...props}><Memory.Provider value={memory}>{children}</Memory.Provider></NativeModal>;
}

/**
 * `useState` for what is written inside a window. The lock unmounts the window, so the value waits in memory, never on
 * disk, until it opens again; closing the window for any other reason forgets it.
 */
export function useSheetState<T>(name: string, initial: T | (() => T)): [T, (value: T | ((current: T) => T)) => void] {
  const memory = useContext(Memory);
  const [value, setValue] = useState<T>(() => memory?.values.has(name) ? memory.values.get(name) as T
    : typeof initial === 'function' ? (initial as () => T)() : initial);
  const latest = useRef(value);
  useEffect(() => () => { if (memory && !memory.locked) memory.values.delete(name); }, [memory, name]);
  return [value, (next) => {
    latest.current = typeof next === 'function' ? (next as (current: T) => T)(latest.current) : next;
    memory?.values.set(name, latest.current);
    setValue(latest.current);
  }];
}

/**
 * The room a window has above the keyboard. Android 15 draws edge to edge and no longer shrinks the window, so it needs
 * `padding` as iPhone does (Expo, «Keyboard handling»); where the window still shrinks, the space left to add is zero.
 */
export function KeyboardRoom({ style, children }: { style: StyleProp<ViewStyle>; children: ReactNode }) {
  const inset = useKeyboardInset();
  return <KeyboardAvoidingView behavior="padding" style={[style, inset > 0 && { paddingBottom: inset }]}>{children}</KeyboardAvoidingView>;
}
