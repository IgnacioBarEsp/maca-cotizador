// Relleno tonal de Fable (tokens.css, `--color-tonal`): el fondo de chips, segmentos, botones de ícono presionados y los
// botones − y + del selector. La paleta no tiene un token propio con ese nombre; el de esqueleto es el mismo tono
// (Día #EAE4D8 ≈ #EAE3D6 de Fable, Noche #27323E idéntico), así que se reutiliza sin inventar un color nuevo.
import type { Palette } from './tokens';

export function tonalOf(c: Palette): string {
  return c.skeleton;
}
