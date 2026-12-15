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
  dia: {
    bg: '#F5F1EA', surface: '#FFFDF9', surfaceRaised: '#FFFDF9', ink: '#2E4A63', primary: '#2E4A63', onPrimary: '#FFFDF9',
    // P-53 (§2.10, Fable): #525C66; #5E6873 daba 4.74:1 en el extremo oscuro del papel y 4.51:1 sobre su grano.
    meta: '#525C66', link: '#4A6D8C', line: '#E3DCD0', fieldBorder: '#8E8474', skeleton: '#EAE4D8',
    selected: '#E6EDF3', selectedBorder: '#2E4A63', brand: '#C9A227', veil: 'rgba(46, 74, 99, 0.45)',
    danger: '#9B2C2C', onDanger: '#FFFDF9',
    ocre: '#755B00', ocreSoft: '#FBF0D0', salvia: '#2F6B4F', salviaSoft: '#E3EFE6',
    terracota: '#9B2C2C', terracotaSoft: '#F6E3E0', pizarra: '#3B5B78', pizarraSoft: '#E6EDF3',
    tonal: '#EAE3D6', offLabel: '#525C66', figure: '#1C2630', rule: '#8E8474',
    paperTop: '#F9F6F0', paperBottom: '#F0EADF',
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
 * P-53, ronda 9 (5B): una sola luz desde arriba y sombras de dos capas teñidas de tinta (`rgba(46, 74, 99, …)`), solo en
 * lo que flota: baja en el botón lleno y el flotante, media en la barra y el pie, alta en la hoja; el botón suma un brillo
 * interior de 1 px. En Noche no hay sombras: lo que flota conserva su superficie y lleva un filete arriba.
 */
export type Depth = 'baja' | 'media' | 'alta' | 'boton' | 'boton-presionado';

export const SHADOWS: Record<Depth, string> = {
  baja: '0 1px 1px rgba(46, 74, 99, 0.10), 0 2px 4px rgba(46, 74, 99, 0.08)',
  media: '0 -4px 12px rgba(46, 74, 99, 0.06)',
  alta: '0 -2px 6px rgba(46, 74, 99, 0.08), 0 -12px 32px rgba(46, 74, 99, 0.12)',
  boton: 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 1px 1px rgba(46, 74, 99, 0.10), 0 2px 4px rgba(46, 74, 99, 0.08)',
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
 * Familias que la app carga (Root, `fontSources`). P-53 (F2, elegida por Ignacio el 15 dic): la sans es Libre Franklin
 * en 400, 500 y 600 (SIL OFL 1.1) y sustituye a Plus Jakarta Sans; el 700 ya no se carga. La serif es Libre Caslon Text
 * 400, para títulos, la etiqueta del botón lleno y la cifra que va sola. Libre Franklin no trae cifras tabulares: una
 * cifra en sans no se alinea en columna ni cambia en vivo («un dato, una letra», ronda 9).
 */
export const families = {
  serif: fontAssets.serif,
  sans: fontAssets.sans,
  sansMedium: fontAssets.sansMedium,
  sansSemibold: fontAssets.sansSemibold,
} as const;

const tabular = { fontVariant: ['tabular-nums' as const] };

/**
 * El importe héroe crece como el título de pantalla de la casa, hasta 1.3× (`cappedSize` y `TITLE_MAX_SCALE` de
 * textScale.ts), para que «$1,040.00» no se parta al 200 % (lo midió la vitrina).
 */
/** Tamaño/interlínea de Fable. Serif para nombrar y cobrar; sans para operar. Ningún texto mide menos de 13. */
export function typeScale() {
  const serif = families.serif;
  return {
    hero: { fontFamily: serif, fontSize: 34, lineHeight: 40, ...tabular },
    screenTitle: { fontFamily: serif, fontSize: 28, lineHeight: 34 },
    cardTitle: { fontFamily: serif, fontSize: 24, lineHeight: 30 },
    footerFigure: { fontFamily: serif, fontSize: 22, lineHeight: 28, ...tabular },
    sheetTitle: { fontFamily: serif, fontSize: 20, lineHeight: 26 },
    rowTitle: { fontFamily: families.sansSemibold, fontSize: 16, lineHeight: 22 },
    /** P-53 (B3): la etiqueta de un botón lleno (principal, destructivo, apagado y ocupado) va en serif 17/22. */
    button: { fontFamily: serif, fontSize: 17, lineHeight: 22 },
    /** P-53 (B3): el botón secundario, con su raya, y la acción de texto suelta: sans 500 de 16. */
    action: { fontFamily: families.sansMedium, fontSize: 16, lineHeight: 22 },
    /** P-53 (E1): la palabra del estado de un pedido, junto a su glifo. */
    state: { fontFamily: families.sansSemibold, fontSize: 13, lineHeight: 18 },
    body: { fontFamily: families.sans, fontSize: 15, lineHeight: 21 },
    meta: { fontFamily: families.sans, fontSize: 13, lineHeight: 18 },
    metaStrong: { fontFamily: families.sansSemibold, fontSize: 13, lineHeight: 18 },
    /** F2: 500 en etiquetas (antes 600). */
    label: { fontFamily: families.sansMedium, fontSize: 13, lineHeight: 16 },
    /** P-53 (ronda 9): la cifra de dinero de una fila, en serif tabular; su palabra («Falta») sigue en sans. */
    rowFigure: { fontFamily: serif, fontSize: 16, lineHeight: 22, ...tabular },
    value: { fontFamily: families.sans, fontSize: 16, lineHeight: 22 },
    /**
     * Una cifra sola, en columna o que cambia en vivo (P-53, «Un dato, una letra»): Caslon tabular. Lleva la familia
     * porque Libre Franklin no trae `tnum` y `tabular-nums` no hace nada en la sans (QA #410, m1). Una cifra dentro de un
     * texto («Te cuesta $302.07») no lo usa: conserva la letra del texto.
     */
    money: { fontFamily: serif, ...tabular },
  } as const;
}

export const MIN_TEXT = 13;

/** Bordes (§6, «Forma»): campo 1 px y secundario 1.5 px; nada más lleva contorno. */
export const borders = { field: 1, secondary: 1.5 } as const;

/**
 * P-53 (B3): hoja 24, tarjeta 16, control 4 (botón, campo, opción y buscador). La cápsula queda solo en la pestaña elegida
 * de la barra inferior (y en el asa de la hoja, que no es control).
 */
export const radii = { control: 4, field: 4, button: 4, thumb: 14, card: 16, sheet: 24, pill: 9999 } as const;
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
  press: 90,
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
