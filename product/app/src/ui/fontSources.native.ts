import { LibreCaslonText_400Regular, LibreCaslonText_400Regular_Italic } from '@expo-google-fonts/libre-caslon-text';
import { PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans';
import type { fontAssets } from './theme';

/** Android and iPhone keep the full TTF files of the brand fonts; the web loads the Latin WOFF2 of `fontSources.ts`. */
export const fontSources: Readonly<Record<(typeof fontAssets)[keyof typeof fontAssets], number>> = {
  LibreCaslonText_400Regular,
  LibreCaslonText_400Regular_Italic,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
};
