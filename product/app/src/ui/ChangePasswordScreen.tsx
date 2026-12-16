// Cambiar contraseña (#416, 5.2; #174, P-25): tres campos con «Ver», el error debajo del suyo y el botón al pie. Al
// terminar regresa a Cuenta con el aviso.
import { useRef, useState } from 'react';
import { Platform, type TextInput } from 'react-native';
import { useBack } from './back';
import { createSubmitGuard, passwordFormErrors, runOnce, type PasswordChange } from './passwordForm';
import { SettingsPage } from './SettingsPage';
import { SystemButton } from './system/Button';
import { CredentialField } from './system/CredentialField';
import { Notice } from './system/Notice';
import { useToast } from './system/Toast';

function offline(): boolean {
  return Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function ChangePasswordScreen({ onChange, backLabel, onBack }: {
  onChange: (current: string, next: string) => Promise<PasswordChange>;
  backLabel: string;
  onBack: () => void;
}) {
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [errors, setErrors] = useState<{ current?: string; next?: string; repeat?: string }>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const refs = { current: useRef<TextInput>(null), next: useRef<TextInput>(null), repeat: useRef<TextInput>(null) };
  // In a ref, not in state: a second tap or Enter arrives before the re-render that disables the button (NUBE-174B, m1).
  const guard = useRef(createSubmitGuard()).current;
  // Mientras guarda, «Atrás» de Android no se lleva la pantalla: todavía falta saber si cambió.
  useBack(() => undefined, saving);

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
      toast.show({ text: 'Cambiaste tu contraseña.' });
      onBack();
    } else if (result.field) {
      setErrors({ [result.field]: result.message });
      refs[result.field].current?.focus();
    } else {
      setFormError(result.message);
    }
  };

  return (
    <SettingsPage title="Cambiar contraseña" backLabel={backLabel} onBack={() => { if (!saving) onBack(); }}
      footer={<SystemButton label="Cambiar contraseña" busy={saving} busyLabel="Guardando…" onPress={() => void submit()} />}>
      <CredentialField label="Contraseña actual" kind="contrasena" value={current} onChangeText={edit('current', setCurrent)} error={errors.current} inputRef={refs.current} editable={!saving}
        onSubmit={() => refs.next.current?.focus()} />
      <CredentialField label="Contraseña nueva" kind="contrasena-nueva" value={next} onChangeText={edit('next', setNext)} error={errors.next} inputRef={refs.next} editable={!saving}
        onSubmit={() => refs.repeat.current?.focus()} />
      <CredentialField label="Repite la contraseña nueva" kind="contrasena-nueva" value={repeat} onChangeText={edit('repeat', setRepeat)} error={errors.repeat} inputRef={refs.repeat} editable={!saving} last
        onSubmit={() => void submit()} />
      {formError !== '' ? <Notice tone="terracota" text={formError} /> : null}
    </SettingsPage>
  );
}
