// Movimiento del sistema base, en funciones puras para poder probarlo sin dibujar. Las hojas usan resorte en el teléfono y
// curva en la web; con «Reducir movimiento» todo es un fundido de 120 ms sin desplazamiento (E14).
import { motionTokens } from './tokens';

export type Enter =
  | { kind: 'spring'; damping: number; stiffness: number; slide: true }
  | { kind: 'timing'; duration: number; curve: readonly [number, number, number, number]; slide: boolean };

/** Cómo entra una hoja. `web` cambia el resorte por la curva de 260 ms que Fable pide para la web. */
export function sheetEnter(reduced: boolean, web: boolean): Enter {
  if (reduced) return { kind: 'timing', duration: motionTokens.reduced, curve: [0, 0, 1, 1], slide: false };
  if (web) return { kind: 'timing', duration: motionTokens.sheetWeb, curve: motionTokens.sheetWebCurve, slide: true };
  return { kind: 'spring', ...motionTokens.sheetSpring, slide: true };
}

export function sheetExit(reduced: boolean): { duration: number; curve: readonly [number, number, number, number]; slide: boolean } {
  return reduced
    ? { duration: motionTokens.reduced, curve: [0, 0, 1, 1], slide: false }
    : { duration: motionTokens.exit, curve: motionTokens.exitCurve, slide: true };
}

export function veilDuration(reduced: boolean): number {
  return reduced ? motionTokens.reduced : motionTokens.veil;
}

/** Escala al presionar: 0.97 en 90 ms; con movimiento reducido no hay escala, solo el oscurecido. */
export function pressScale(pressed: boolean, reduced: boolean): number {
  return pressed && !reduced ? motionTokens.pressScale : 1;
}

export function toastEnter(reduced: boolean): { duration: number; rise: number } {
  return reduced ? { duration: motionTokens.reduced, rise: 0 } : { duration: motionTokens.toastEnter, rise: 12 };
}

/** Arrastre del asa: se cierra si bajó más de un tercio de la hoja o 96 px, lo que sea menor. */
export function dragCloses(dy: number, height: number): boolean {
  return dy > Math.min(96, height / 3);
}
