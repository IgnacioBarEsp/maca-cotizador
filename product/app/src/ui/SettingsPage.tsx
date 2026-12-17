// La hoja de papel de cada pantalla de Ajustes (#416, 5.2): «‹», título y, si hace falta, un pie fijo con su botón.
import type { ReactNode, Ref } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewProps } from 'react-native';
import { useSystem } from './system/SystemProvider';
import { useReserveToastSpace } from './system/Toast';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';

export interface SettingsPageProps {
  title: string;
  backLabel: string;
  onBack: () => void;
  children: ReactNode;
  footer?: ReactNode;
  scrollRef?: Ref<ScrollView>;
  scroll?: Pick<ScrollViewProps, 'onScroll' | 'onLayout' | 'scrollEventThrottle'>;
  compactTitle?: boolean;
}

export function SettingsPage({ title, backLabel, onBack, children, footer, scrollRef, scroll, compactTitle }: SettingsPageProps) {
  const { c, t } = useSystem();
  const reserve = useReserveToastSpace('pie');
  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" {...scroll}>
        <Text accessibilityRole="header" style={[compactTitle ? t.cardTitle : t.screenTitle, { color: c.ink }]}>{title}</Text>
        {children}
      </ScrollView>
      {footer ? <View onLayout={reserve} style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

/** Un grupo con su nombre: la misma letra que las secciones de Clientas y Catálogo. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  const { c, t } = useSystem();
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={[t.label, { color: c.meta }]}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s16 },
  group: { gap: spacing.s4, paddingTop: spacing.s8 },
  footer: { paddingHorizontal: spacing.page, paddingVertical: spacing.s12, gap: spacing.s8 },
});
