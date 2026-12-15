// Lote 2 · sistema base «Libreta de mostrador». Tokens finales de Fable (VEREDICTO-PROTOTIPOS.md, sección 6; reglas en la 3 y lo prohibido en la 2), con su
// estándar E1–E14 (ESTANDAR-EQUIPO.md). Por decisión de Ignacio, esta especificación manda sobre 08 y las costumbres de
// la casa; las diferencias quedan en la galería 11 (P-45). Ninguna pantalla existente usa todavía estos tokens.
import { fontAssets } from '../theme';

export type Scheme = 'dia' | 'noche';

export interface Palette {
  /** Fondo de la pantalla. */
  bg: string;
  surface: string;
  /** Superficie de hojas y avisos flotantes en Noche; en Día es la misma superficie. */
  surfaceRaised: string;
  ink: string;
  primary: string;
  onPrimary: string;
  meta: string;
  link: string;
  line: string;
  fieldBorder: string;
  skeleton: string;
  selected: string;
  selectedBorder: string;
  /** Oro del moño, el único dibujo del sistema (veredicto §3, regla 5); nunca texto. */
  brand: string;
  /** Velo único de hojas y confirmaciones. */
  veil: string;
  /** Destructivo lleno (solo dentro de su confirmación) y su texto. */
  danger: string;
  onDanger: string;
  ocre: string; ocreSoft: string;
  salvia: string; salviaSoft: string;
  terracota: string; terracotaSoft: string;
  pizarra: string; pizarraSoft: string;
  /** P-53: relleno de un botón apagado y de una opción sin elegir (`--color-tonal` de Fable). */
  tonal: string;
  /** P-53: la etiqueta del botón apagado sobre `tonal` (meta da 4.44:1 ahí y no pasa). */
  offLabel: string;
  /** P-53, ronda 9: toda cifra de dinero. El color va en la palabra, nunca en la cifra. En Noche es la tinta. */
  figure: string;
  /** P-53, ronda 9: los dos filetes de la fila que lleva a otro lugar; el mismo gris que la línea del campo (3:1). */
  rule: string;
  /** P-53, ronda 9 (5A): el papel con luz, un degradado vertical muy leve; el contraste se mide contra `paperBottom`. */
  paperTop: string;
  paperBottom: string;
}

export const palettes: Record<Scheme, Palette> = {
  // #416 (5.3): fondo blanco cálido y texto casi negro. El azul MACA (`primary`, `link`) queda solo para lo que se toca;
  // el oro, para la marca y la tarjeta de la clienta; rojo, atrasado o error; verde, pagado o entregado.
  dia: {
    bg: '#FCFAF7', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', ink: '#1F2933', primary: '#31597D', onPrimary: '#FFFFFF',
    meta: '#56616C', link: '#31597D', line: '#E8E4DD', fieldBorder: '#868B90', skeleton: '#EDEAE4',
    selected: '#E6EDF3', selectedBorder: '#31597D', brand: '#C9A227', veil: 'rgba(31, 41, 51, 0.45)',
    danger: '#9B2C2C', onDanger: '#FFFFFF',
    ocre: '#755B00', ocreSoft: '#FBF0D0', salvia: '#2F6B4F', salviaSoft: '#E3EFE6',
    terracota: '#9B2C2C', terracotaSoft: '#F6E3E0', pizarra: '#31597D', pizarraSoft: '#E6EDF3',
    tonal: '#EFEDE9', offLabel: '#56616C', figure: '#1F2933', rule: '#868B90',
    paperTop: '#FCFAF7', paperBottom: '#FCFAF7',
  },
  noche: {
    bg: '#141A21', surface: '#1D2630', surfaceRaised: '#27323E', ink: '#F2ECE1', primary: '#F2ECE1', onPrimary: '#141A21',
    meta: '#A9B4BE', link: '#9DB8D0', line: '#33404D', fieldBorder: '#6F7E8C', skeleton: '#27323E',
    selected: '#22364A', selectedBorder: '#F2ECE1', brand: '#E7C873', veil: 'rgba(0, 0, 0, 0.6)',
    danger: '#F0988E', onDanger: '#141A21',
    ocre: '#E7C873', ocreSoft: '#3A3112', salvia: '#8FCDA9', salviaSoft: '#1C3A2C',
    terracota: '#F0988E', terracotaSoft: '#45211E', pizarra: '#BBD0E2', pizarraSoft: '#22364A',
    tonal: '#27323E', offLabel: '#A9B4BE', figure: '#F2ECE1', rule: '#6F7E8C',
    paperTop: '#161D25', paperBottom: '#12171D',
  },
};

/** Deshabilitado: la misma variante al 38 %, nunca un gris lleno. */
export const DISABLED_OPACITY = 0.38;
/** Presión: 8 % más oscuro, encima del relleno. */
export const PRESSED_OVERLAY = 'rgba(0, 0, 0, 0.08)';

/**
 * P-53, ronda 9 (5B): una sola luz desde arriba y sombras de dos capas teñidas de tinta (`rgba(31, 41, 51, …)`), solo en
 * lo que flota: baja en el botón lleno y el flotante, media en la barra y el pie, alta en la hoja; el botón suma un brillo
 * interior de 1 px. En Noche no hay sombras: lo que flota conserva su superficie y lleva un filete arriba.
 */
export type Depth = 'baja' | 'media' | 'alta' | 'boton' | 'boton-presionado';

export const SHADOWS: Record<Depth, string> = {
  baja: '0 1px 1px rgba(31, 41, 51, 0.10), 0 2px 4px rgba(31, 41, 51, 0.08)',
  media: '0 -4px 12px rgba(31, 41, 51, 0.06)',
  alta: '0 -2px 6px rgba(31, 41, 51, 0.08), 0 -12px 32px rgba(31, 41, 51, 0.12)',
  boton: 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 1px 1px rgba(31, 41, 51, 0.10), 0 2px 4px rgba(31, 41, 51, 0.08)',
  'boton-presionado': 'inset 0 1px 0 rgba(255, 255, 255, 0.14)',
};

/** La sombra de lo que flota, como `boxShadow` (Android y web); vacía en Noche. */
export function floatShadow(scheme: Scheme, depth: Depth): { boxShadow?: string } {
  return scheme === 'noche' ? {} : { boxShadow: SHADOWS[depth] };
}

/** La sombra del botón: solo el lleno (primario o destructivo lleno), no apagado; presionado conserva el brillo. */
export function buttonShadow(scheme: Scheme, level: 'primario' | 'secundario' | 'terciario', disabled: boolean, pressed: boolean): { boxShadow?: string } {
  if (level !== 'primario' || disabled) return {};
  return floatShadow(scheme, pressed ? 'boton-presionado' : 'boton');
}

/** En la web, la sombra del botón se apaga en 120 ms al presionar; con «Reducir movimiento», sin transición. */
export function shadowTransition(reduced: boolean, web: boolean): object {
  return reduced || !web ? {} : { transitionProperty: 'box-shadow', transitionDuration: '120ms', transitionTimingFunction: 'ease-out' };
}

/**
 * Familias que la app carga (Root, `fontSources`): Libre Caslon Text para nombrar y Public Sans (SIL OFL 1.1) para operar.
 * Public Sans sale de Libre Franklin, la sans anterior, y sí trae números del mismo ancho (`tnum`) (#416).
 */
export const families = {
  serif: fontAssets.serif,
  sans: fontAssets.sans,
  sansMedium: fontAssets.sansMedium,
  sansSemibold: fontAssets.sansSemibold,
} as const;

const tabular = { fontVariant: ['tabular-nums' as const] };

/**
 * Cinco tamaños (#416, 5.3): 30, 22, 17, 15 y 13. Serif solo para el nombre del ramo, el título grande y la marca; lo
 * demás, sans. Toda cifra de dinero lleva números del mismo ancho (`tabular`), para que no brinque al cambiar.
 */
export const SIZES = { titulo: 30, cifra: 22, fuerte: 17, texto: 15, nota: 13 } as const;

export function typeScale() {
  const { serif, sans, sansMedium, sansSemibold } = families;
  return {
    screenTitle: { fontFamily: serif, fontSize: SIZES.titulo, lineHeight: 36 },
    hero: { fontFamily: sansSemibold, fontSize: SIZES.titulo, lineHeight: 36, ...tabular },
    /** El nombre del ramo: grande en su ficha y en la tarjeta con foto. */
    cardTitle: { fontFamily: serif, fontSize: SIZES.cifra, lineHeight: 28 },
    bouquetName: { fontFamily: serif, fontSize: SIZES.fuerte, lineHeight: 23 },
    footerFigure: { fontFamily: sansSemibold, fontSize: SIZES.cifra, lineHeight: 28, ...tabular },
    sheetTitle: { fontFamily: sansSemibold, fontSize: SIZES.fuerte, lineHeight: 23 },
    sectionTitle: { fontFamily: sansSemibold, fontSize: SIZES.fuerte, lineHeight: 23 },
    rowTitle: { fontFamily: sansSemibold, fontSize: SIZES.texto, lineHeight: 21 },
    button: { fontFamily: sansSemibold, fontSize: SIZES.fuerte, lineHeight: 22 },
    action: { fontFamily: sansSemibold, fontSize: SIZES.texto, lineHeight: 22 },
    state: { fontFamily: sansSemibold, fontSize: SIZES.nota, lineHeight: 18 },
    body: { fontFamily: sans, fontSize: SIZES.texto, lineHeight: 22 },
    meta: { fontFamily: sans, fontSize: SIZES.nota, lineHeight: 18 },
    metaStrong: { fontFamily: sansSemibold, fontSize: SIZES.nota, lineHeight: 18 },
    label: { fontFamily: sansMedium, fontSize: SIZES.nota, lineHeight: 16 },
    rowFigure: { fontFamily: sansSemibold, fontSize: SIZES.texto, lineHeight: 22, ...tabular },
    value: { fontFamily: sans, fontSize: SIZES.texto, lineHeight: 22 },
    /** Una cifra de dinero dentro de otro estilo: solo pone el peso y los números del mismo ancho. */
    money: { fontFamily: sansSemibold, ...tabular },
  } as const;
}

export const MIN_TEXT = 13;

/** Bordes (§6, «Forma»): campo 1 px y secundario 1.5 px; nada más lleva contorno. */
export const borders = { field: 1, secondary: 1.5 } as const;

/** Una sola redondez (#416, 5.3): 12 en todo. La cápsula queda para la pestaña elegida y el asa de la hoja. */
const CORNER = 12;
export const radii = { control: CORNER, field: CORNER, button: CORNER, thumb: CORNER, card: CORNER, sheet: CORNER, pill: 9999 } as const;
/** Las fotos de ramos, todas verticales y del mismo formato. */
export const PHOTO_RATIO = 4 / 5;
export const spacing = { s4: 4, s8: 8, s12: 12, s16: 16, page: 20, s24: 24, s32: 32 } as const;
export const heights = {
  touch: 48, field: 52, button: 52, row: 56, bar: 64, orderRow: 72, footer: 72, fab: 56,
  /** Relleno inferior de una lista con botón flotante, para que no tape la última fila. */
  listBottom: 88,
  handle: { width: 36, height: 4 },
} as const;

/** Movimiento de Fable. Con «Reducir movimiento», fundido de 120 ms sin desplazamiento. */
export const motionTokens = {
  state: 120,
  press: 100,
  pressScale: 0.97,
  sheetSpring: { damping: 20, stiffness: 220 },
  sheetWeb: 260,
  sheetWebCurve: [0.2, 0, 0, 1] as const,
  exit: 150,
  exitCurve: [0.3, 0, 1, 1] as const,
  veil: 200,
  toastEnter: 220,
  toastLife: 5000,
  figure: 200,
  reduced: 120,
  skeletonDelay: 300,
} as const;

/** Iconos Lucide: 24 px, trazo 1.75. */
export const iconTokens = { size: 24, stroke: 1.75 } as const;

// Contraste WCAG 2.x, para que las pruebas midan cada par de la paleta.
function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
