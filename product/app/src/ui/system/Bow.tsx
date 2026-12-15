// El moño de la marca: el único dibujo del sistema (veredicto §3, regla 5). Ningún ícono de stock ampliado como
// ilustración (§2.10). Es decorativo: el lector de pantalla no lo lee. Trazo del ícono `bow` de art.tsx.
import Svg, { Path } from 'react-native-svg';
import { useSystem } from './SystemProvider';

export const BOW_PATHS = ['M12 11C7 5 2 6 3 10c1 3 5 4 9 1 4 3 8 2 9-1 1-4-4-5-9 1Z', 'M12 12c0 3-2 5-5 6m5-6c0 3 2 5 5 6'] as const;

export function Bow({ size = 48 }: { size?: number }) {
  const { c } = useSystem();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {BOW_PATHS.map((d) => <Path key={d} d={d} fill="none" stroke={c.brand} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />)}
    </Svg>
  );
}
