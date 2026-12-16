// Pestañas dentro de una pantalla («Ramos · Flores e insumos»): dos o tres de 48 de alto a partes iguales. La elegida va en
// seminegrita con una barra de 2 px debajo. Rol `tablist` y `tab`; con teclado, solo la elegida está en el orden de Tab y
// las flechas mueven entre ellas.
import type { KeyboardEvent } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSystem } from './SystemProvider';
import { spacing, type Palette } from './tokens';

export interface TabItem<T extends string> { id: T; label: string; }

export interface TabsProps<T extends string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Nombre del grupo para el lector: «Vistas del catálogo». */
  label: string;
  onKeyDown?: (id: T, event: KeyboardEvent) => void;
  /** Para mover el foco a la pestaña que se eligió con las flechas. */
  tabRef?: (id: T, node: View | null) => void;
  /** Prefijo de los testID de las barras: `${prefix}-${id}`. */
  barTestID?: string;
  /** En columna cuando el texto es grande (Pedidos, #425); por omisión va en fila. */
  stack?: boolean;
}

export interface TabLook { text: string; bar: string | null; strong: boolean; }

export function tabLook(c: Palette, selected: boolean): TabLook {
  return selected ? { text: c.ink, bar: c.ink, strong: true } : { text: c.meta, bar: null, strong: false };
}

export function Tabs<T extends string>({ items, value, onChange, label, onKeyDown, tabRef, barTestID, stack = false }: TabsProps<T>) {
  const { c, t } = useSystem();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} aria-orientation={stack ? 'vertical' : undefined}
      style={[styles.row, { borderBottomColor: c.line, flexDirection: stack ? 'column' : 'row' }]}>
      {items.map((item) => {
        const selected = item.id === value;
        const look = tabLook(c, selected);
        return (
          <Pressable key={item.id} ref={(node) => tabRef?.(item.id, node as View | null)} accessibilityRole="tab" accessibilityLabel={item.label}
            accessibilityState={{ selected }} aria-selected={selected} {...({ tabIndex: selected ? 0 : -1, onKeyDown: (event: KeyboardEvent) => onKeyDown?.(item.id, event) } as object)}
            onPress={() => onChange(item.id)} style={[styles.tab, stack ? styles.tabStacked : styles.tabRow]}>
            <Text style={[selected ? t.rowTitle : t.value, styles.text, { color: look.text }]}>{item.label}</Text>
            <View testID={barTestID ? `${barTestID}-${item.id}` : undefined} aria-hidden
              style={[styles.bar, { backgroundColor: look.bar ?? 'transparent' }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderBottomWidth: 1, alignSelf: 'stretch' },
  tab: { minHeight: 48, alignItems: 'center', justifyContent: 'flex-end', paddingTop: spacing.s8 },
  tabRow: { flex: 1, flexBasis: 0, minWidth: 0 },
  tabStacked: { alignSelf: 'stretch' },
  text: { textAlign: 'center', paddingHorizontal: spacing.s8, paddingBottom: spacing.s8 },
  bar: { height: 2, alignSelf: 'stretch', marginHorizontal: spacing.s24 },
});
