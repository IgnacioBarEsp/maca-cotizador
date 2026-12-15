// Variantes de la vitrina, sin dependencias de React Native para poder leerlas desde el enlace y en pruebas.
import type { SerifWeight } from './tokens';

/** Donde la especificación deja margen, la vitrina enseña 2 o 3 variantes; la A es la recomendada. */
export interface Variants {
  /** Peso de la serif en títulos e importes: Libre Caslon Text no tiene 600. */
  serif: SerifWeight;
  /** Aviso con «Deshacer»: A tinta llena, B superficie alta con línea. */
  toast: 'A' | 'B';
  /** Indicador de guardado: A píldora tonal con punto, B texto con ícono sin fondo. */
  saveIndicator: 'A' | 'B';
  /** Esqueleto: A brillo que recorre, B pulso de opacidad. */
  skeleton: 'A' | 'B';
  /** Tono de las píldoras de estado: A por familia (pizarra, salvia, terracota), B todo pizarra salvo Cancelado. */
  statusTone: 'A' | 'B';
}

export const DEFAULT_VARIANTS: Variants = { serif: 'regular', toast: 'A', saveIndicator: 'A', skeleton: 'A', statusTone: 'A' };
