// MACA design system, direction B «Marca del logo» (D-046): brand colors from the deck and the logo, the editorial
// serif for names and prices, a friendly sans for the interface, and named motion tokens (plan de experiencia §5).
import { Easing } from 'react-native';

export const color = {
  ink: '#2E4A63',
  blue: '#4A6D8C',
  logo: '#7998B5',
  logoGold: '#F3D27A',
  logoGoldSoft: '#F7E3A6',
  gold: '#C9A227',
  goldText: '#755B00',
  goldInk: '#2A2105',
  sage: '#7A8B6F',
  sageText: '#4F5E45',
  cream: '#F5F1EA',
  paper: '#FFFDF9',
  text: '#4A4A4A',
  muted: '#5E6873',
  softBlue: '#EAF2F7',
  softGold: '#FBF2D3',
  softSage: '#EDF2E9',
  line: 'rgba(46, 74, 99, 0.14)',
  lineStrong: 'rgba(74, 109, 140, 0.32)',
  danger: '#9B2C2C',
  softDanger: '#FBEAEA',
  photo: '#EFE5D8',
} as const;

/** Loaded once in Root; until they load, the system serif and sans are used. */
export const fontAssets = {
  serif: 'LibreCaslonText_400Regular',
  serifItalic: 'LibreCaslonText_400Regular_Italic',
  sans: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemibold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
} as const;

export const type = {
  display: { fontFamily: fontAssets.serif, fontSize: 28, lineHeight: 33, color: color.ink },
  title: { fontFamily: fontAssets.serif, fontSize: 22, lineHeight: 28, color: color.ink },
  heading: { fontFamily: fontAssets.serif, fontSize: 18, lineHeight: 24, color: color.ink },
  price: { fontFamily: fontAssets.serif, fontSize: 17, color: color.goldText },
  bigPrice: { fontFamily: fontAssets.serif, fontSize: 32, lineHeight: 38, color: color.ink },
  body: { fontFamily: fontAssets.sans, fontSize: 15, lineHeight: 22, color: color.text },
  small: { fontFamily: fontAssets.sans, fontSize: 13, lineHeight: 19, color: color.muted },
  label: { fontFamily: fontAssets.sansBold, fontSize: 11, letterSpacing: 1.4, color: color.muted, textTransform: 'uppercase' as const },
  eyebrow: { fontFamily: fontAssets.sansBold, fontSize: 11, letterSpacing: 1.8, color: color.goldText, textTransform: 'uppercase' as const },
  button: { fontFamily: fontAssets.sansBold, fontSize: 15.5 },
  strong: { fontFamily: fontAssets.sansSemibold, fontSize: 15, color: color.ink },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 6, md: 12, lg: 14, xl: 18, pill: 999 } as const;
export const TARGET = 48;
export const BUTTON_HEIGHT = 56;

export const shadow = {
  shadowColor: '#4A4A4A',
  shadowOpacity: 0.07,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
} as const;

/**
 * Motion tokens (skill charles-ux-animation, adapted to React Native): press feedback 100–150 ms, sheets 200–300 ms,
 * screens 300–400 ms, exits 20–30 % shorter, and no animation at all when the phone asks for reduced motion.
 */
export const motion = {
  press: 120,
  sheet: 240,
  screen: 320,
  exitFactor: 0.75,
  stagger: 40,
  staggerMax: 6,
  enter: Easing.bezier(0.32, 0.72, 0, 1),
  exit: Easing.bezier(0.55, 0, 1, 0.45),
  move: Easing.bezier(0.77, 0, 0.175, 1),
  pressScale: 0.96,
} as const;
