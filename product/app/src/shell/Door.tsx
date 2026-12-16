// Las puertas de la app (#416, 1.2): bienvenida, entrar, la clave y el candado. El azul y el dorado de la marca llenan lo
// alto, como al abrir, y lo que se hace queda abajo, junto al pulgar. Donde se escribe, la marca se pliega y deja lugar al
// teclado. En una ventana ancha es una columna de 460 centrada, no un teléfono estirado (P-32).
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { KeyboardRoom } from '../ui/sheet';
import { SystemProvider, useSystem } from '../ui/system/SystemProvider';
import { TopBar } from '../ui/system/TopBar';
import { spacing } from '../ui/system/tokens';
import { color } from '../ui/theme';

const WORDMARK = require('../../assets/brand/maca-wordmark.png') as number;
const WIDE = 720;

export interface DoorProps {
  title: string;
  body?: string;
  /** Con campos: la marca se pliega. Con `back`, la barra de regreso toma su lugar. */
  folded?: boolean;
  back?: { label: string; onPress: () => void };
  children?: ReactNode;
}

/** Con su propio proveedor: estas pantallas salen antes que la navegación, o por encima de ella. */
export function Door(props: DoorProps) {
  return <SystemProvider scheme="dia"><DoorBody {...props} /></SystemProvider>;
}

function DoorBody({ title, body, folded = false, back, children }: DoorProps) {
  const { c, t } = useSystem();
  const wide = useWindowDimensions().width >= WIDE;
  return (
    <KeyboardRoom style={[styles.flex, { backgroundColor: c.bg }]}>
      <View style={[styles.flex, wide && styles.wide]}>
        {back ? <TopBar backLabel={back.label} onBack={back.onPress} /> : null}
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          {back ? null : (
            <View style={[styles.brand, folded ? styles.brandFolded : styles.brandFull]}>
              <Image source={WORDMARK} style={folded ? styles.markFolded : styles.mark} resizeMode="contain" accessibilityRole="image" accessibilityLabel="MACA D'tallitos florales" />
            </View>
          )}
          <View style={[styles.content, back && styles.underBar]}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>{title}</Text>
              {body ? <Text style={[t.body, { color: c.meta }]}>{body}</Text> : null}
            </View>
            {children}
          </View>
        </ScrollView>
      </View>
    </KeyboardRoom>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wide: { width: 460, alignSelf: 'center' },
  page: { flexGrow: 1 },
  brand: { backgroundColor: color.logo, alignItems: 'center', justifyContent: 'center' },
  brandFull: { flexGrow: 1, minHeight: 200 },
  brandFolded: { paddingVertical: spacing.s16 },
  mark: { width: 264, height: 114 },
  markFolded: { width: 130, height: 56 },
  content: { paddingHorizontal: spacing.page, paddingTop: spacing.s24, paddingBottom: spacing.s24, gap: spacing.s16 },
  underBar: { paddingTop: spacing.s8 },
  heading: { gap: spacing.s8 },
});
