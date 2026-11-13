// Small UI kit of the app: one light theme, touch targets of at least 44 px and accessible names on every control.
import { useEffect, useRef, type ReactNode } from 'react';
import { ActivityIndicator, BackHandler, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';

export const colors = {
  background: '#fbf8f9',
  surface: '#ffffff',
  border: '#dccbd3',
  text: '#2b1d24',
  muted: '#6b5560',
  primary: '#7a3b5e',
  primaryText: '#ffffff',
  danger: '#9b2c2c',
  warnBg: '#fff4e5',
  warnText: '#7a4100',
  errorBg: '#fdecec',
  infoBg: '#f1e9ee',
};

export const MIN_TARGET = 44;

/**
 * Android Back closes the current edit view instead of sending the app to the background, as a router would.
 * react-native-web ships a no-op BackHandler, so the hook is harmless on the web.
 */
export function useBack(onBack: () => void, enabled = true): void {
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    // Disabled under the lock screen: the edit view stays mounted there and Back must not discard it (review N1).
    if (!enabled) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => subscription.remove();
  }, [enabled]);
}

/**
 * On the web keyboard Enter already presses any control; Space must also toggle switches and select radios (WAI-ARIA).
 * react-native-web forwards onKeyDown on Pressable, which the native typings do not declare.
 */
function spaceKey(action: () => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      if (event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        action();
      }
    },
  };
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <Text style={styles.title} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text style={styles.heading} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <Text style={muted ? styles.muted : styles.body}>{children}</Text>;
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'error'; children: ReactNode }) {
  const style = tone === 'error' ? styles.error : tone === 'warn' ? styles.warn : styles.info;
  return (
    <View style={[styles.notice, style]} accessibilityLiveRegion="polite" accessibilityRole={tone === 'error' ? 'alert' : undefined}>
      <Text style={tone === 'warn' ? styles.warnText : styles.body}>{children}</Text>
    </View>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <View style={styles.centered} accessibilityLabel={label}>
      <ActivityIndicator color={colors.primary} />
      <Body muted>{label}</Body>
    </View>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.heading}>{title}</Text>
      {children}
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  /** Spoken name when the visible label is not enough, e.g. "Quitar la línea 2". */
  accessibilityLabel?: string;
  compact?: boolean;
}

export function Button({ label, onPress, variant = 'primary', disabled, accessibilityLabel, compact }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      aria-disabled={!!disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.compact,
        variant === 'primary' ? styles.primary : variant === 'danger' ? styles.dangerButton : styles.secondary,
        (pressed || disabled) && styles.dim,
      ]}
    >
      <Text style={variant === 'secondary' ? styles.secondaryText : styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | null;
  hint?: string;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  multiline?: boolean;
  onSubmitEditing?: () => void;
}

export function Field({ label, value, onChangeText, error, hint, placeholder, keyboardType, secureTextEntry, autoCapitalize, multiline, onSubmitEditing }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        // The error goes in the spoken name, so TalkBack and web screen readers read it with the field (review m8).
        accessibilityLabel={error ? `${label}. ${error}` : label}
        accessibilityHint={hint}
        style={[styles.input, multiline && styles.multiline, error ? styles.inputError : null]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        multiline={multiline}
        onSubmitEditing={onSubmitEditing}
      />
      {hint && !error ? <Text style={styles.hint}>{hint}</Text> : null}
      {/* The live region exists before the error appears, so screen readers announce the change (review N4). */}
      <View accessibilityLiveRegion="polite" aria-live="polite">
        {error ? <Text style={styles.fieldError}>{error}</Text> : null}
      </View>
    </View>
  );
}

interface ChipsProps<T extends string> {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  names?: Partial<Record<T, string>>;
}

export function Chips<T extends string>({ label, options, value, onChange, names }: ChipsProps<T>) {
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.wrap}>
        {options.map((option) => {
          const selected = option === value;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityLabel={names?.[option] ?? option}
              onPress={() => onChange(option)}
              {...spaceKey(() => onChange(option))}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={selected ? styles.primaryText : styles.body}>{names?.[option] ?? option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (value: boolean) => void; hint?: string }) {
  return (
    <Pressable style={styles.toggle} accessibilityRole="switch" aria-checked={value} accessibilityLabel={label} accessibilityHint={hint} onPress={() => onChange(!value)} {...spaceKey(() => onChange(!value))}>
      <View style={styles.toggleText}>
        <Text style={styles.body}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      {/* The row is the control: the switch only shows the state, so it neither takes taps nor speaks on its own. */}
      <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
        <Switch value={value} trackColor={{ true: colors.primary, false: colors.border }} />
      </View>
    </Pressable>
  );
}

export function ListItem({ title, detail, badge, onPress, accessibilityLabel }: { title: string; detail?: string; badge?: string; onPress: () => void; accessibilityLabel?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? [title, detail, badge].filter(Boolean).join(', ')} onPress={onPress} style={({ pressed }) => [styles.item, pressed && styles.dim]}>
      <View style={styles.itemText}>
        <Text style={styles.itemTitle}>{title}</Text>
        {detail ? <Text style={styles.muted}>{detail}</Text> : null}
      </View>
      {badge ? <Text style={styles.badge}>{badge}</Text> : null}
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 12, maxWidth: 760, width: '100%', alignSelf: 'center', paddingBottom: 32 },
  centered: { flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center', gap: 12, backgroundColor: colors.background },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  heading: { fontSize: 17, fontWeight: '600', color: colors.text },
  body: { fontSize: 15, color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  notice: { borderRadius: 8, padding: 10 },
  info: { backgroundColor: colors.infoBg },
  warn: { backgroundColor: colors.warnBg },
  warnText: { fontSize: 15, color: colors.warnText },
  error: { backgroundColor: colors.errorBg },
  empty: { padding: 24, alignItems: 'center', gap: 8 },
  button: { minHeight: MIN_TARGET, borderRadius: 8, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center' },
  compact: { paddingHorizontal: 12, minWidth: MIN_TARGET },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
  dangerButton: { backgroundColor: colors.danger },
  primaryText: { color: colors.primaryText, fontWeight: '600', fontSize: 15 },
  secondaryText: { color: colors.primary, fontWeight: '600', fontSize: 15 },
  dim: { opacity: 0.6 },
  field: { gap: 4 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  hint: { fontSize: 13, color: colors.muted },
  input: { minHeight: MIN_TARGET, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, fontSize: 16, color: colors.text, backgroundColor: colors.surface },
  multiline: { minHeight: 80, paddingVertical: 8, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
  fieldError: { fontSize: 13, color: colors.danger },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: MIN_TARGET, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', backgroundColor: colors.surface },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  toggle: { minHeight: MIN_TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  toggleText: { flex: 1, gap: 2 },
  item: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10 },
  itemText: { flex: 1, gap: 2 },
  itemTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  badge: { fontSize: 13, color: colors.muted, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
});
