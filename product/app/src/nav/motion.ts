// Movimiento entre pantallas (#416, 5.4). En el teléfono lo hace el sistema (react-native-screens), con su gesto de
// regresar. En la web, la pantalla que entra se desliza un poco desde el lado de donde viene. «Reducir movimiento» lo
// cambia por un fundido corto.
export const SCREEN_MS = 280;
export const TAB_MS = 150;
const CURVE = 'cubic-bezier(0.2, 0, 0, 1)';

export type Entrance = 'adelante' | 'atras';

export function webEntrance(from: Entrance, reduced: boolean): object {
  const start = reduced ? { opacity: 0 } : { opacity: 0, transform: [{ translateX: from === 'adelante' ? 56 : -56 }] };
  const end = reduced ? { opacity: 1 } : { opacity: 1, transform: [{ translateX: 0 }] };
  return {
    animationKeyframes: [{ '0%': start, '100%': end }],
    animationDuration: `${reduced ? 120 : SCREEN_MS}ms`,
    animationTimingFunction: CURVE,
  };
}
