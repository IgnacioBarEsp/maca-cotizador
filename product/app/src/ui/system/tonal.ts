// Relleno tonal de Fable (tokens.css, `--color-tonal`): el fondo de chips, segmentos, botones de ícono presionados, los
// botones − y + del selector y, desde P-53, el botón apagado. Día #EAE3D6, Noche #27323E (`Palette.tonal`).
import type { Palette } from './tokens';

export function tonalOf(c: Palette): string {
  return c.tonal;
}
