// El fondo de la página (#416): liso y blanco cálido, igual en todas las pantallas. Antes llevaba degradado y grano.
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useSystem } from './SystemProvider';

export function Paper({ children, style, testID }: { children?: ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const { c } = useSystem();
  return <View testID={testID} style={[{ backgroundColor: c.bg }, style]}>{children}</View>;
}
