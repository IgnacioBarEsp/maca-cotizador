// Estado del pedido como glifo (P-53, E1, elegido por Ignacio el 15 dic): un círculo de 16 (radio 6, trazo 1.75) que se
// llena por cuartos en el sentido del reloj desde arriba: Apartado vacío, En preparación un cuarto, Listo medio, En camino
// tres cuartos, Entregado lleno; Cancelado con trazo punteado (2.4 / 2.2). Siempre decorativo: la palabra de al lado lleva
// el significado. Son los mismos dibujos de la máscara del prototipo (`tokens.css`, R8.2).
import Svg, { Circle, Path } from 'react-native-svg';
import type { OrderState } from './Pills';

export const STATE_FILL: Record<OrderState, string | null> = {
  Apartado: null,
  'En preparación': 'M8,8 L8,2 A6,6 0 0,1 14,8 Z',
  Listo: 'M8,8 L8,2 A6,6 0 0,1 8,14 Z',
  'En camino': 'M8,8 L8,2 A6,6 0 1,1 2,8 Z',
  Entregado: null,
  Cancelado: null,
};

/** A `× 2` el glifo mide 26 y la separación 8 (ESPECIFICACION §2.9); entre medias crece con el texto. */
export function stateGlyphSize(textScale: number): { size: number; gap: number } {
  const scale = Math.max(1, Math.min(textScale, 2));
  return { size: Math.round(16 + 10 * (scale - 1)), gap: scale >= 1.5 ? 8 : 6 };
}

export function StateGlyph({ state, color, size = 16 }: { state: OrderState; color: string; size?: number }) {
  const hidden = { 'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
  const fill = STATE_FILL[state];
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" testID={`glifo-${state}`} {...hidden}>
      {state === 'Entregado'
        ? <Circle cx={8} cy={8} r={6.5} fill={color} />
        : <Circle cx={8} cy={8} r={6} fill="none" stroke={color} strokeWidth={1.75} strokeDasharray={state === 'Cancelado' ? '2.4 2.2' : undefined} />}
      {fill ? <Path d={fill} fill={color} /> : null}
    </Svg>
  );
}
