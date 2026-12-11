// P-14 · esqueleto de carga de la app. Los datos viven en el teléfono y casi todo abre al instante; lo único que de
// verdad hace esperar es la foto de un ramo o de un insumo que baja del servidor o se lee del almacén del teléfono.
// Por eso el esqueleto sale solo en el lugar de esa foto y solo si la espera pasa de SKELETON_DELAY_MS: antes de eso
// el marco queda en su color, sin el dibujo de respaldo, para que no destelle (indicación de Orquestador, 11 dic).
// No se usa para guardar ni para sincronizar: esos estados tienen su texto («Guardando…») y su aviso.

/** Espera mínima antes de mostrar un esqueleto. Por debajo, un destello molesta más que un marco quieto. */
export const SKELETON_DELAY_MS = 300;

/** El bloque entra quieto y solo pulsa si la espera total pasa de este tiempo (decisión de diseño, revisión de #269). */
export const SKELETON_PULSE_AFTER_MS = 1000;

/** Pulso suave de opacidad, sin brillo que se desplace. */
export const SKELETON_PULSE = { from: 1, to: 0.55, duration: 900 } as const;

/** Qué se ve en el marco de una foto. */
export type PhotoView = 'foto' | 'marco' | 'esqueleto' | 'dibujo';

/**
 * - `foto`: ya está la imagen.
 * - `marco`: se está leyendo y todavía no pasa la espera mínima: el marco vacío, sin dibujo.
 * - `esqueleto`: se está leyendo y ya pasó la espera mínima.
 * - `dibujo`: no hay foto (o no se pudo leer): el dibujo de respaldo de siempre.
 */
export function photoView({ uri, pending, waited }: { uri?: string | null; pending?: boolean; waited: boolean }): PhotoView {
  if (uri) return 'foto';
  if (pending) return waited ? 'esqueleto' : 'marco';
  return 'dibujo';
}

/**
 * El pulso del esqueleto, o null cuando debe quedar quieto: si la persona pidió menos movimiento, o si la espera todavía
 * no pasa de SKELETON_PULSE_AFTER_MS (`long` en false).
 */
export function skeletonPulse(reduced: boolean, long = true): { from: number; to: number; duration: number } | null {
  return reduced || !long ? null : { ...SKELETON_PULSE };
}
