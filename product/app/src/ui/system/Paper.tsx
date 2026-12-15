// El papel de la página (P-53, ronda 9, 5A «papel y luz»): un degradado vertical muy leve, de `paperTop` a `paperBottom`,
// y el grano fijo encima. Va detrás de todo, no se lee ni se toca, y no se mueve: el contenido se desplaza sobre él.
// En Noche, el mismo papel en sus tonos oscuros. El color de fondo es `paperBottom`, el extremo contra el que se miden
// los contrastes, así la página nunca se ve más clara que lo medido aunque la imagen tarde.
import { useId, type ReactNode } from 'react';
import { Image, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { PAPER_GRAIN } from './paperGrain';
import { useSystem } from './SystemProvider';

/**
 * QA #412, m4: en Android, `resizeMode="repeat"` arma un mapa de bits del tamaño de la vista (unos 10 MB a 1080 × 2400) cada
 * vez que cambia de tamaño, y repite el mosaico en píxeles físicos (un tercio del tamaño diseñado a densidad 3). Mientras no
 * se mida en un teléfono, Android lleva solo el degradado: es la salida que prevé ESPECIFICACION §2.10, y queda en E-085.
 */
export function grainOn(os: string): boolean {
  return os === 'web';
}

export function Paper({ children, style, testID }: { children?: ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const { c } = useSystem();
  const id = `papel-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <View testID={testID} style={[{ backgroundColor: c.paperBottom }, style]}>
      <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.paperTop} />
              <Stop offset="1" stopColor={c.paperBottom} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
        {grainOn(Platform.OS) ? <Image testID="papel-grano" source={PAPER_GRAIN} resizeMode="repeat" style={styles.grain} /> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // Ancho y alto explícitos: react-native-web pone a la imagen el tamaño del archivo (128 × 128) y el grano no se repetía.
  grain: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
