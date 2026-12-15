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
}

export const palettes: Record<Scheme, Palette> = {
  dia: {
    bg: '#F5F1EA', surface: '#FFFDF9', surfaceRaised: '#FFFDF9', ink: '#2E4A63', primary: '#2E4A63', onPrimary: '#FFFDF9',
    meta: '#5E6873', link: '#4A6D8C', line: '#E3DCD0', fieldBorder: '#8E8474', skeleton: '#EAE4D8',
    selected: '#E6EDF3', selectedBorder: '#2E4A63', brand: '#C9A227', veil: 'rgba(46, 74, 99, 0.45)',
    danger: '#9B2C2C', onDanger: '#FFFDF9',
    ocre: '#755B00', ocreSoft: '#FBF0D0', salvia: '#2F6B4F', salviaSoft: '#E3EFE6',
    terracota: '#9B2C2C', terracotaSoft: '#F6E3E0', pizarra: '#3B5B78', pizarraSoft: '#E6EDF3',
  },
  noche: {
    bg: '#141A21', surface: '#1D2630', surfaceRaised: '#27323E', ink: '#F2ECE1', primary: '#F2ECE1', onPrimary: '#141A21',
    meta: '#A9B4BE', link: '#9DB8D0', line: '#33404D', fieldBorder: '#6F7E8C', skeleton: '#27323E',
    selected: '#22364A', selectedBorder: '#F2ECE1', brand: '#E7C873', veil: 'rgba(0, 0, 0, 0.6)',
    danger: '#F0988E', onDanger: '#141A21',
    ocre: '#E7C873', ocreSoft: '#3A3112', salvia: '#8FCDA9', salviaSoft: '#1C3A2C',
    terracota: '#F0988E', terracotaSoft: '#45211E', pizarra: '#BBD0E2', pizarraSoft: '#22364A',
  },
};

/** Deshabilitado: la misma variante al 38 %, nunca un gris lleno. */
export const DISABLED_OPACITY = 0.38;
/** Presión: 8 % más oscuro, encima del relleno. */
export const PRESSED_OVERLAY = 'rgba(0, 0, 0, 0.08)';

/**
 * Familias que la app ya carga (Root, `fontSources`): Libre Caslon Text y Plus Jakarta Sans. Crimson Pro, Lato y
 * Recursive eran sustitutos de Stitch. Libre Caslon Text solo existe en 400, 400 itálica y 700: no tiene 600, así que el
 * «serif 600» de Fable se resuelve con 400 (cargada) o 700 (variante B de la vitrina, cargada aparte). Plus Jakarta Sans sí
 * tiene 400, 500, 600 y 700, y las cuatro están cargadas. El respaldo de la serif es `serif`.
 */
export const families = {
  serif: fontAssets.serif,
  serifBold: 'LibreCaslonText_700Bold',
  sans: fontAssets.sans,
  sansSemibold: fontAssets.sansSemibold,
  sansBold: fontAssets.sansBold,
} as const;

export type SerifWeight = 'regular' | 'bold';

const tabular = { fontVariant: ['tabular-nums' as const] };

/**
 * El importe héroe crece como el título de pantalla de la casa, hasta 1.3× (`cappedSize` y `TITLE_MAX_SCALE` de
 * textScale.ts), para que «$1,040.00» no se parta al 200 % (lo midió la vitrina).
 */
/** Tamaño/interlínea de Fable. Serif para nombrar y cobrar; sans para operar. Ningún texto mide menos de 13. */
export function typeScale(serifWeight: SerifWeight = 'regular') {
  const serif = serifWeight === 'bold' ? families.serifBold : families.serif;
  return {
    hero: { fontFamily: serif, fontSize: 34, lineHeight: 40, ...tabular },
    screenTitle: { fontFamily: serif, fontSize: 28, lineHeight: 34 },
    cardTitle: { fontFamily: serif, fontSize: 24, lineHeight: 30 },
    footerFigure: { fontFamily: serif, fontSize: 22, lineHeight: 28, ...tabular },
    sheetTitle: { fontFamily: serif, fontSize: 20, lineHeight: 26 },
    rowTitle: { fontFamily: families.sansSemibold, fontSize: 16, lineHeight: 22 },
    button: { fontFamily: families.sansSemibold, fontSize: 16, lineHeight: 20 },
    body: { fontFamily: families.sans, fontSize: 15, lineHeight: 21 },
    meta: { fontFamily: families.sans, fontSize: 13, lineHeight: 18 },
    metaStrong: { fontFamily: families.sansSemibold, fontSize: 13, lineHeight: 18 },
    label: { fontFamily: families.sansSemibold, fontSize: 13, lineHeight: 16 },
    value: { fontFamily: families.sans, fontSize: 16, lineHeight: 22 },
    money: tabular,
  } as const;
}

export const MIN_TEXT = 13;

/** Bordes (§6, «Forma»): campo 1 px y secundario 1.5 px; nada más lleva contorno. */
export const borders = { field: 1, secondary: 1.5 } as const;

export const radii = { field: 14, button: 14, thumb: 14, card: 16, sheet: 24, pill: 9999 } as const;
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
