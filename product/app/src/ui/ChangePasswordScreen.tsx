// «Cambiar contraseña» (#174, B-R2, P-25): a full view inside «Cuenta», not a sheet, because the keyboard and the
// errors of three fields do not fit a short sheet at 360 × 800 (local exception to rule 9, recorded in P-25). Each field
// has its own «Mostrar»; errors sit under their field; «Guardando…» while it works; a plain confirmation at the end.
// NUBE-174D: «‹ Cuenta» on top, so the way back shows at 200 % without scrolling; fields drawn as a line on cream (B-R2);
// no fixed help under «Contraseña nueva» (its rule comes as its error), so the action stays close; «Guardando…» stays solid.
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, View, type TextInput } from 'react-native';
import { createSubmitGuard, passwordFormErrors, runOnce, type PasswordChange } from './passwordForm';
import { useBack } from './back';
import { ActionRow, ActionRows, BackBar, Body, Button, Field, Notice, scalableSize, Screen, Title } from './kit';
import { color, space, type } from './theme';

function offline(): boolean {
  return Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false;
}

function announce(node: View | Text | null) {
  if (!node) return;
  (node as unknown as { focus?: () => void }).focus?.();
  if (Platform.OS !== 'web') {
    const tag = findNodeHandle(node);
    if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
  }
}

export function ChangePasswordScreen({ onChange, onDone }: {
  onChange: (current: string, next: string) => Promise<PasswordChange>;
  onDone: () => void;
}) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [errors, setErrors] = useState<{ current?: string; next?: string; repeat?: string }>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const refs = { current: useRef<TextInput>(null), next: useRef<TextInput>(null), repeat: useRef<TextInput>(null) };
  const confirmation = useRef<View>(null);
  const heading = useRef<Text>(null);
  // In a ref, not in state: a second tap or Enter arrives before the re-render that disables the button (NUBE-174B, m1).
  const guard = useRef(createSubmitGuard()).current;
  const leave = () => { if (!saving) onDone(); };
  useBack(leave);
  // Opening the view moves focus to its title, so a screen reader starts at «Cambiar contraseña» (NUBE-174B, m3).
  useEffect(() => {
    const frame = requestAnimationFrame(() => announce(heading.current));
    return () => cancelAnimationFrame(frame);
  }, []);

  const edit = (field: 'current' | 'next' | 'repeat', set: (value: string) => void) => (value: string) => {
    set(value);
    setFormError('');
    setErrors((now) => (field === 'next' ? { ...now, next: undefined, repeat: undefined } : { ...now, [field]: undefined }));
  };

  const submit = () => runOnce(guard, send);

  const send = async () => {
    setFormError('');
    const found = passwordFormErrors(current, next, repeat);
    setErrors(found);
    const first = (['current', 'next', 'repeat'] as const).find((field) => found[field]);
    if (first) {
      refs[first].current?.focus();
      return;
    }
    if (offline()) {
      setFormError('Sin conexión. Vuelve a intentarlo cuando tengas internet.');
      return;
    }
    setSaving(true);
    const result = await onChange(current, next).catch((): PasswordChange => ({ ok: false, message: 'No pude cambiar tu contraseña. Tu contraseña anterior sigue igual.' }));
    setSaving(false);
    if (result.ok) {
      setCurrent('');
      setNext('');
      setRepeat('');
      setErrors({});
      setDone(true);
      requestAnimationFrame(() => announce(confirmation.current));
      return;
    }
    if (result.field) {
      setErrors({ [result.field]: result.message });
      refs[result.field].current?.focus();
    } else {
      setFormError(result.message);
    }
  };

  return (
    <View style={styles.flex}>
      {/* Same as «Cuenta»: the way back sits on its own cream, and the form scrolls clipped under it. */}
      <View style={styles.header}>
        <BackBar label="Cuenta" onPress={leave} />
      </View>
      <View style={styles.body}>
      <Screen>
        <Title focusRef={heading}>Cambiar contraseña</Title>
        {done ? (
          <View style={styles.block}>
            <View ref={confirmation} tabIndex={-1} accessible accessibilityRole="header" accessibilityLiveRegion="polite">
              <Text style={styles.done}>Contraseña cambiada.</Text>
            </View>
            <Body muted>Usa la nueva la próxima vez que entres con tu cuenta. Este teléfono sigue guardando como antes.</Body>
            <ActionRows>
              <ActionRow tone="blue" label="Volver a Cuenta" onPress={onDone} />
            </ActionRows>
          </View>
        ) : (
          <View style={styles.block}>
            <Field label="Contraseña actual" value={current} onChangeText={edit('current', setCurrent)} secureTextEntry reveal line autoComplete="current-password"
              autoCapitalize="none" error={errors.current} inputRef={refs.current} editable={!saving} />
            <Field label="Contraseña nueva" value={next} onChangeText={edit('next', setNext)} secureTextEntry reveal line
              autoComplete="new-password" autoCapitalize="none" error={errors.next} inputRef={refs.next} editable={!saving} />
            <Field label="Repite la contraseña nueva" value={repeat} onChangeText={edit('repeat', setRepeat)} secureTextEntry reveal line autoComplete="new-password"
              autoCapitalize="none" error={errors.repeat} inputRef={refs.repeat} editable={!saving} onSubmitEditing={() => void submit()} />
            {/* The live region exists before the message appears, so a screen reader announces it. */}
            <View accessibilityLiveRegion="polite" aria-live="polite">
              {formError !== '' && <Notice tone="error">{formError}</Notice>}
            </View>
            <Button label={saving ? 'Guardando…' : 'Cambiar contraseña'} onPress={() => void submit()} busy={saving} />
            <ActionRows>
              <ActionRow label="Cancelar" disabled={saving} onPress={onDone} />
            </ActionRows>
          </View>
        )}
      </Screen>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  header: { backgroundColor: color.cream, zIndex: 2 },
  body: { flex: 1, overflow: 'hidden', zIndex: 0 },
  block: { gap: space.md },
  done: { ...type.heading, fontSize: scalableSize(type.heading.fontSize), lineHeight: scalableSize(type.heading.lineHeight) },
});
