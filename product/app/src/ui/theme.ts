// MACA design system, direction B «Marca del logo» (D-046): brand colors from the deck and the logo, the editorial
// serif for names and prices, a friendly sans for the interface, and named motion tokens (plan de experiencia §5).
export const color = {
  ink: '#1F2933',
  blue: '#31597D',
  logo: '#7998B5',
  logoGold: '#F3D27A',
  logoGoldSoft: '#F7E3A6',
  gold: '#C9A227',
  goldText: '#755B00',
  goldInk: '#2A2105',
  sage: '#7A8B6F',
  sageText: '#4F5E45',
  cream: '#FCFAF7',
  paper: '#FFFFFF',
  text: '#1F2933',
  muted: '#56616C',
  softBlue: '#EAF2F7',
  softGold: '#FBF2D3',
  softSage: '#EDF2E9',
  line: '#E8E4DD',
  lineStrong: '#BEC7CC',
  // #174 (B-R2, NUBE-174D): the line under a field on flat cream, 3.14:1 (a white box with lineStrong was 1.53:1).
  fieldLine: '#7D8A96',
  clientEditable: '#7D8A96',
  priceEditable: '#7D8A96',
  priceEditableSelected: '#5A6F81',
  priceSelected: '#F1E5C3',
  pricePlaceholder: '#76838F',
  switchOff: '#6F7C89',
  danger: '#9B2C2C',
  dangerLine: '#D7A9A7',
  softDanger: '#FBEAEA',
  photo: '#EFEDE9',
  // P-14: el bloque del esqueleto sobre el marco de la foto; sólido, un tono más hondo que photo.
  skeleton: '#E2DFD9',
} as const;

/**
 * Loaded once in Root; until they load, the system serif and sans are used. P-53 (F2, chosen by Ignacio on 15 Dec): the
 * sans is Public Sans 400, 500 and 600 (SIL OFL 1.1): it grew from Libre Franklin and adds figures of one width (#416).
 */
export const fontAssets = {
  serif: 'LibreCaslonText_400Regular',
  serifItalic: 'LibreCaslonText_400Regular_Italic',
  sans: 'PublicSans_400Regular',
  sansMedium: 'PublicSans_500Medium',
  sansSemibold: 'PublicSans_600SemiBold',
  // P-53 (F2): the 700 weight is no longer loaded; what asked for bold gets the semibold, the heaviest weight of the app.
  sansBold: 'PublicSans_600SemiBold',
} as const;

export const type = {
  display: { fontFamily: fontAssets.serif, fontSize: 30, lineHeight: 36, color: color.ink },
  title: { fontFamily: fontAssets.serif, fontSize: 22, lineHeight: 28, color: color.ink },
  heading: { fontFamily: fontAssets.sansSemibold, fontSize: 17, lineHeight: 23, color: color.ink },
  price: { fontFamily: fontAssets.sansSemibold, fontSize: 17, color: color.ink, fontVariant: ['tabular-nums'] as 'tabular-nums'[] },
  bigPrice: { fontFamily: fontAssets.sansSemibold, fontSize: 30, lineHeight: 36, color: color.ink, fontVariant: ['tabular-nums'] as 'tabular-nums'[] },
  body: { fontFamily: fontAssets.sans, fontSize: 15, lineHeight: 22, color: color.text },
  small: { fontFamily: fontAssets.sans, fontSize: 13, lineHeight: 18, color: color.muted },
  eyebrow: { fontFamily: fontAssets.sansBold, fontSize: 11, letterSpacing: 1.8, color: color.goldText, textTransform: 'uppercase' as const },
  button: { fontFamily: fontAssets.sansBold, fontSize: 17 },
  strong: { fontFamily: fontAssets.sansSemibold, fontSize: 15, color: color.ink },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 12, md: 12, lg: 12, xl: 12, pill: 999 } as const;
export const TARGET = 48;
// Apply this to the editable input itself. A surrounding border does not count toward its touch target.
export const textInputTarget = { minHeight: TARGET } as const;
export const BUTTON_HEIGHT = 56;

export const shadow = {
  shadowColor: '#4A4A4A',
  shadowOpacity: 0.07,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
} as const;

/** Motion tokens for press feedback and occasional notices (D-047). */
export const motion = {
  press: 120,
  release: 100,
  pressScale: 0.97,
  pressCurve: [0.23, 1, 0.32, 1],
  noticeEnter: 200,
  noticeExit: 150,
  noticeReducedEnter: 150,
  noticeRise: 8,
  enter: [0.32, 0.72, 0, 1],
  exit: [0.23, 1, 0.32, 1],
} as const;
