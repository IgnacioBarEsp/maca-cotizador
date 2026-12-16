// Barra inferior de navegación (tokens.css §19): 64 de alto más el área segura, superficie con línea superior, cinco
// raíces. Cada raíz lleva su ícono Lucide de 24 (trazo 1.75) y su etiqueta de 13. La activa pone el ícono en una cápsula
// pizarra tenue y la etiqueta en tinta seminegrita; las demás, etiqueta meta. El punto de aviso es opcional: ocre para
// algo que falta, terracota para un problema (color solo para excepciones). Sin contorno en nada. Flota (P-53, 5B): en
// Día, la sombra media teñida de tinta hacia arriba; en Noche, solo su superficie y el filete superior.
// Las raíces son Cotizar, Pedidos, Clientas, Catálogo y Ajustes (Fable R2, ajuste 3). La etiqueta no crece con el texto del
// sistema (`NAV_LABEL_MAX_SCALE` = 1), como la barra de pestañas de iOS: en Edge, a 1.2× «Catálogo» tocaba a su vecina y a
// 1.1× quedaban 3.4 px; a 1× quedan 8.8 px. El ícono de 24 y la etiqueta de 13 ya se leen, y el lector dice el nombre. Reserva su alto para que el aviso flote encima.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LucideIcon } from 'lucide-react-native';
import { cappedSize } from '../textScale';
import { SystemIcon } from './Icon';
import { useSystem } from './SystemProvider';
import { useReserveToastSpace } from './Toast';
import { floatShadow, heights, iconTokens, radii, spacing, type Palette } from './tokens';

export type NavDot = 'ocre' | 'terracota';

/** Tope de la etiqueta de la barra: se queda en 13 px a cualquier tamaño de texto (Fable R2, ajuste 3). */
export const NAV_LABEL_MAX_SCALE = 1;

export interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  dot?: NavDot;
}

export interface NavBarProps {
  items: readonly NavItem[];
  active: string;
  onSelect: (key: string) => void;
}

export interface NavItemLook { capsule: string; icon: string; label: string; weight: 'regular' | 'semibold'; }

/** Colores de una raíz según si está activa; puro, para probarlo en Día y en Noche. */
export function navItemLook(c: Palette, active: boolean): NavItemLook {
  return active
    ? { capsule: c.pizarraSoft, icon: c.ink, label: c.ink, weight: 'semibold' }
    : { capsule: 'transparent', icon: c.meta, label: c.meta, weight: 'regular' };
}

export function dotColor(c: Palette, dot: NavDot): string {
  return dot === 'terracota' ? c.terracota : c.ocre;
}

/** Lo que oye el lector: «Pedidos, con aviso» o «Pedidos, con un problema». */
export function navSpoken(item: NavItem): string {
  if (!item.dot) return item.label;
  return item.dot === 'terracota' ? `${item.label}, con un problema` : `${item.label}, con aviso`;
}

export function NavBar({ items, active, onSelect }: NavBarProps) {
  const { c, t, scheme } = useSystem();
  const insets = useSafeAreaInsets();
  // El aviso con «Deshacer» flota encima de la barra, nunca sobre ella.
  const reserveToast = useReserveToastSpace('barra');
  return (
    <View
      accessibilityRole="tablist"
      onLayout={reserveToast}
      style={[styles.bar, floatShadow(scheme, 'media'), { backgroundColor: c.surface, borderTopColor: c.line, minHeight: heights.bar + insets.bottom, paddingBottom: spacing.s4 + insets.bottom }]}
    >
      {items.map((item) => {
        const selected = item.key === active;
        const look = navItemLook(c, selected);
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={navSpoken(item)}
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => { if (!selected) onSelect(item.key); }}
            style={styles.item}
          >
            <View style={[styles.capsule, { backgroundColor: look.capsule }]}>
              <SystemIcon icon={item.icon} color={look.icon} size={iconTokens.size} />
              {item.dot ? <View testID={`aviso-${item.dot}`} style={[styles.dot, { backgroundColor: dotColor(c, item.dot) }]} /> : null}
            </View>
            <Text
              maxFontSizeMultiplier={NAV_LABEL_MAX_SCALE}
              style={[selected ? t.label : t.meta, styles.label, { color: look.label, fontSize: cappedSize(13, NAV_LABEL_MAX_SCALE), lineHeight: undefined }]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'stretch', borderTopWidth: 1, paddingTop: spacing.s4, paddingHorizontal: 2 },
  // Cada raíz ocupa su quinto y nunca menos de 48 de toque.
  item: { flex: 1, flexBasis: 0, minWidth: 0, minHeight: heights.touch + 8, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center', gap: 2 },
  capsule: { width: 56, height: 32, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 2, right: 12, width: 8, height: 8, borderRadius: radii.pill },
  label: { textAlign: 'center', flexShrink: 1 },
});
