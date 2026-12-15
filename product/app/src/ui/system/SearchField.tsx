// Buscador del sistema base (E6, E10): uno solo, de 48, con lupa y ×. La × aparece solo con texto y lo borra. Al 200 %
// la lupa y la × no se encogen y el texto de ayuda se corta dentro del campo, nunca fuera de la pantalla.
// Sin resultados no hay estado vacío: hay una fila «+ Crear «zzzz»» pegada al buscador (patrón de 241 y 242), para que
// quede arriba del teclado.
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Plus, Search, X } from 'lucide-react-native';
import { SystemIcon } from './Icon';
import { fieldLook } from './TextField';
import { useSystem } from './SystemProvider';
import { heights, radii, spacing } from './tokens';

export interface SystemSearchProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  accessibilityLabel?: string;
  /** Dibuja el foco sin foco real, para la vitrina. */
  showFocus?: boolean;
}

/** La × solo existe cuando hay algo que borrar. */
export function showsClear(value: string): boolean {
  return value.length > 0;
}

export function SystemSearch({ value, onChangeText, placeholder, accessibilityLabel, showFocus = false }: SystemSearchProps) {
  const { c, t } = useSystem();
  const [focused, setFocused] = useState(false);
  const look = fieldLook(c, { focused: focused || showFocus, error: false, disabled: false });
  const halo = look.halo ? Platform.OS === 'web' ? { boxShadow: `0 0 0 3px ${look.halo}` } : null : null;
  return (
    <View style={[styles.box, { backgroundColor: c.surface, borderColor: look.border, borderWidth: look.borderWidth }, halo]}>
      <View style={styles.icon}><SystemIcon icon={Search} color={c.meta} size={20} /></View>
      <TextInput
        accessibilityRole="search"
        accessibilityLabel={accessibilityLabel ?? placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.meta}
        enterKeyHint="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[t.value, styles.input, { color: c.ink }]}
      />
      {showsClear(value) ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={() => onChangeText('')} style={styles.clear}>
          <SystemIcon icon={X} color={c.ink} size={20} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** El texto entre comillas angulares, como en el resto de MACA: «zzzz». */
export function createLabel(query: string): string {
  return `Crear «${query.trim()}»`;
}

/**
 * Sin resultados: la fila de crear, pegada debajo del buscador. 56 de alto con línea inferior, «+» y el texto en tinta.
 */
export function SearchCreateRow({ query, onPress }: { query: string; onPress: () => void }) {
  const { c, t } = useSystem();
  const label = createLabel(query);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.create, { borderBottomColor: c.line }]}>
      <SystemIcon icon={Plus} color={c.ink} size={20} />
      <Text style={[t.rowTitle, styles.createText, { color: c.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: heights.touch, borderRadius: radii.field, flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.s12, gap: spacing.s8, alignSelf: 'stretch', overflow: 'hidden' },
  icon: { flexShrink: 0 },
  input: { flex: 1, flexBasis: 0, minWidth: 0, minHeight: heights.touch, paddingVertical: 0, outlineStyle: 'none', textOverflow: 'ellipsis' } as object,
  clear: { flexShrink: 0, width: heights.touch, height: heights.touch, alignItems: 'center', justifyContent: 'center' },
  create: { minHeight: heights.row, flexDirection: 'row', alignItems: 'center', gap: spacing.s12, paddingHorizontal: spacing.s4, borderBottomWidth: 1 },
  createText: { flexShrink: 1, minWidth: 0 },
});
