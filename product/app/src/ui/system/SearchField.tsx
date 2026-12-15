// Buscador del sistema base (E6, E10): uno solo, de 48, con lupa y ×. La × aparece solo con texto y lo borra.
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Search, X } from 'lucide-react-native';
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
      <SystemIcon icon={Search} color={c.meta} size={20} />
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

const styles = StyleSheet.create({
  box: { minHeight: heights.touch, borderRadius: radii.field, flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.s12, gap: spacing.s8, alignSelf: 'stretch' },
  input: { flex: 1, minHeight: heights.touch, paddingVertical: 0, outlineStyle: 'none' } as object,
  clear: { width: heights.touch, height: heights.touch, alignItems: 'center', justifyContent: 'center' },
});
