import { LibreCaslonText_400Regular, LibreCaslonText_400Regular_Italic } from '@expo-google-fonts/libre-caslon-text';
// One weight per import path: the package root requires all eighteen TTF files and Metro would ship them all.
import { LibreFranklin_400Regular } from '@expo-google-fonts/libre-franklin/400Regular';
import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_600SemiBold } from '@expo-google-fonts/libre-franklin/600SemiBold';
import type { fontAssets } from './theme';

/** Android and iPhone keep the full TTF files of the brand fonts; the web loads the Latin WOFF2 of `fontSources.ts`. */
export const fontSources: Readonly<Record<(typeof fontAssets)[keyof typeof fontAssets], number>> = {
  LibreCaslonText_400Regular,
  LibreCaslonText_400Regular_Italic,
  LibreFranklin_400Regular,
  LibreFranklin_500Medium,
  LibreFranklin_600SemiBold,
};
