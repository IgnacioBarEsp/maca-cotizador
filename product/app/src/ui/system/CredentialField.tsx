// Campo para entrar a una cuenta (#416, F5): correo, nombre o contraseña. El mismo aspecto que `SystemField`, con lo que
// pide el gestor de contraseñas del teléfono, la tecla para seguir y «Ver» en las contraseñas.
import { useState, type Ref } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SystemButton } from './Button';
import { useSystem } from './SystemProvider';
import { fieldLook } from './TextField';
import { heights, radii, spacing } from './tokens';

export interface CredentialFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  kind: 'correo' | 'nombre' | 'contrasena' | 'contrasena-nueva';
  error?: string | null;
  hint?: string;
  editable?: boolean;
  autoFocus?: boolean;
  /** Enter o «Siguiente»: pasa al otro campo o envía. */
  onSubmit?: () => void;
  last?: boolean;
  inputRef?: Ref<TextInput>;
}

const FILL: Record<CredentialFieldProps['kind'], Pick<TextInputProps, 'autoComplete' | 'autoCapitalize' | 'keyboardType'>> = {
  correo: { autoComplete: 'email', autoCapitalize: 'none', keyboardType: 'email-address' },
  nombre: { autoComplete: 'name', autoCapitalize: 'words' },
  contrasena: { autoComplete: 'current-password', autoCapitalize: 'none' },
  'contrasena-nueva': { autoComplete: 'new-password', autoCapitalize: 'none' },
};

export function CredentialField({ label, value, onChangeText, kind, error, hint, editable = true, autoFocus, onSubmit, last = false, inputRef }: CredentialFieldProps) {
  const { c, t } = useSystem();
  const [focused, setFocused] = useState(false);
  const [seen, setSeen] = useState(false);
  const secret = kind === 'contrasena' || kind === 'contrasena-nueva';
  const look = fieldLook(c, { focused, error: Boolean(error), disabled: !editable });
  const halo = look.halo ? Platform.OS === 'web' ? { boxShadow: `0 0 0 3px ${look.halo}` } : { borderColor: look.halo } : { borderColor: 'transparent' };
  return (
    <View style={[styles.wrap, { opacity: look.opacity }]}>
      <Text style={[t.label, { color: c.meta }]}>{label}</Text>
      <View style={[styles.halo, Platform.OS !== 'web' && styles.haloNative, halo]}>
        <View style={[styles.box, { backgroundColor: look.background, borderColor: look.border, borderWidth: look.borderWidth }]}>
          <TextInput ref={inputRef} accessibilityLabel={error ? `${label}. ${error}` : label} aria-invalid={error ? true : undefined} value={value} onChangeText={onChangeText}
            editable={editable} autoFocus={autoFocus} autoCorrect={false} secureTextEntry={secret && !seen} {...FILL[kind]}
            enterKeyHint={last ? 'done' : 'next'} submitBehavior={last ? 'blurAndSubmit' : 'submit'} onSubmitEditing={onSubmit}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={[t.value, styles.input, { color: c.ink }]} />
          {secret ? <SystemButton level="terciario" inline label={seen ? 'Ocultar' : 'Ver'} accessibilityLabel={`${seen ? 'Ocultar' : 'Ver'}: ${label}`} disabled={!editable} onPress={() => setSeen((now) => !now)} style={styles.see} /> : null}
        </View>
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={[t.meta, { color: c.terracota }]}>{error}</Text>
        : hint ? <Text style={[t.meta, { color: c.meta }]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', gap: spacing.s4 },
  halo: { borderRadius: radii.field + 3 },
  haloNative: { borderWidth: 3, margin: -3 },
  box: { minHeight: heights.field, borderRadius: radii.field, flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.s16, paddingRight: spacing.s4 },
  input: { flex: 1, flexBasis: 0, minWidth: 0, minHeight: heights.touch, paddingVertical: 0, outlineStyle: 'none' } as object,
  see: { alignSelf: 'center' },
});
