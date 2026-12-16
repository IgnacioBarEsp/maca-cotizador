// P-30 «Máxima seguridad»: la hoja corta de la web. Activarla pide la clave nueva dos veces; quitarla, la de ahora. Nada
// se borra: la llave de los datos sigue siendo la misma.
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInput } from 'react-native';
import { passphraseProblem } from '../storage/web-crypto';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { CredentialField } from './system/CredentialField';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { spacing } from './system/tokens';

export function MaxSecuritySheet({ open, turningOn, onSubmit, onClose }: {
  open: boolean;
  turningOn: boolean;
  /** Termina cuando la opción cambió; si no, lanza el mensaje para la florista. */
  onSubmit: (passphrase: string) => Promise<void>;
  onClose: () => void;
}) {
  const { c, t } = useSystem();
  const [secret, setSecret] = useState('');
  const [repeat, setRepeat] = useState('');
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const second = useRef<TextInput>(null);
  // Cada vez que se abre empieza vacía: una clave a medias no se queda escrita.
  useEffect(() => { if (open) { setSecret(''); setRepeat(''); setProblem(''); } }, [open]);
  const weakness = turningOn && secret !== '' ? passphraseProblem(secret) : null;
  const mismatch = turningOn && repeat !== '' && repeat !== secret ? 'Las dos no son iguales.' : null;
  const ready = secret !== '' && (!turningOn || (weakness === null && repeat === secret));

  async function submit() {
    if (!ready || saving) return;
    setSaving(true);
    setProblem('');
    try {
      await onSubmit(secret);
      onClose();
    } catch (error) {
      setProblem(error instanceof Error && error.message ? error.message : 'No se pudo cambiar. Inténtalo otra vez.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SystemSheet open={open} title={turningOn ? 'Activar máxima seguridad' : 'MACA abrirá sin clave'} onClose={onClose} dismissible={!saving}
      footer={<SystemButton label={turningOn ? 'Activar' : 'Quitar la clave'} busy={saving} busyLabel="Guardando…" disabled={!ready} onPress={() => void submit()} />}>
      <View style={styles.sheet}>
        <Text style={[t.body, { color: c.ink }]}>{turningOn
          ? 'MACA pedirá esta clave al abrir y tras 5 minutos sin uso. Si la olvidas, se borra lo de este navegador.'
          : 'Quien abra MACA aquí ve todo lo que guardas.'}</Text>
        <CredentialField label={turningOn ? 'Tu clave nueva' : 'Tu clave actual'} kind={turningOn ? 'contrasena-nueva' : 'contrasena'} value={secret} autoFocus editable={!saving} last={!turningOn}
          error={weakness} onSubmit={() => (turningOn ? second.current?.focus() : void submit())} onChangeText={(text) => { setSecret(text); setProblem(''); }} />
        {turningOn ? <CredentialField label="Escríbela otra vez" kind="contrasena-nueva" value={repeat} inputRef={second} editable={!saving} last error={mismatch} onSubmit={() => void submit()}
          onChangeText={(text) => { setRepeat(text); setProblem(''); }} /> : null}
        {problem !== '' ? <Notice tone="terracota" text={problem} /> : null}
      </View>
    </SystemSheet>
  );
}

const styles = StyleSheet.create({ sheet: { gap: spacing.s16, paddingBottom: spacing.s16 } });
