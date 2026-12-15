import type { fontAssets } from './theme';

/**
 * The five brand fonts on the web: WOFF2 with only the Latin alphabet (#233), about a fifth of the TTF bytes. Android and
 * iPhone load the full TTF files from `fontSources.native.ts`. No preload: in the #233 measurement it delayed the load.
 * Sources and licence in assets/fonts/web/README.md.
 */
export const fontSources: Readonly<Record<(typeof fontAssets)[keyof typeof fontAssets], number>> = {
  LibreCaslonText_400Regular: require('../../assets/fonts/web/LibreCaslonText_400Regular.woff2') as number,
  LibreCaslonText_400Regular_Italic: require('../../assets/fonts/web/LibreCaslonText_400Regular_Italic.woff2') as number,
  PublicSans_400Regular: require('../../assets/fonts/web/PublicSans_400Regular.woff2') as number,
  PublicSans_500Medium: require('../../assets/fonts/web/PublicSans_500Medium.woff2') as number,
  PublicSans_600SemiBold: require('../../assets/fonts/web/PublicSans_600SemiBold.woff2') as number,
};
