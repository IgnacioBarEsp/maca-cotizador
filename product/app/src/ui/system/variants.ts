// Variantes de la vitrina, sin dependencias de React Native para poder leerlas desde el enlace y en pruebas.
import type { SerifWeight } from './tokens';

/** Donde la especificación deja margen, la vitrina enseña 2 o 3 variantes; la A es la recomendada. */
export interface Variants {
  /** Peso de la serif en títulos e importes: Libre Caslon Text no tiene 600. */
  serif: SerifWeight;
  /** Aviso con «Deshacer»: A tinta llena, B superficie alta con sombra y sin contorno. */
  toast: 'A' | 'B';
  /** Esqueleto: A brillo que recorre, B pulso de opacidad. */
  skeleton: 'A' | 'B';
}

export const DEFAULT_VARIANTS: Variants = { serif: 'regular', toast: 'A', skeleton: 'A' };
