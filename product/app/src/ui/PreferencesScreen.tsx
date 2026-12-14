import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { DevicePreferences } from '../platform/preferences-store';
import { soundsSupported } from '../platform/sounds';
import { usesPassphrase } from '../platform/store';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Notice, Screen, Title, Toggle, useBack } from './kit';
import { MaxSecuritySheet } from './MaxSecuritySheet';
import { BowRule } from './OrderKit';
import { SpecialDates } from './SpecialDates';
import { color, space } from './theme';

export function PreferencesScreen({ api, active = true, onDone }: { api: SessionApi; active?: boolean; onDone: () => void }) {
  const { vibration, sounds, reminders, motion } = api.preferences;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const writing = useRef(false);
  // P-30: on the web the switch opens a short sheet for the key; on the phone the system lock confirms the change.
  const [securitySheet, setSecuritySheet] = useState<boolean | null>(null);
  const [securityError, setSecurityError] = useState('');
  useBack(onDone, api.phase === 'lista' && securitySheet === null);

  function changeSecurity(on: boolean) {
    setSecurityError('');
    if (usesPassphrase) setSecuritySheet(on);
    else void api.setMaxSecurity(on).catch((error: unknown) => setSecurityError(error instanceof Error ? error.message : 'No se pudo cambiar.'));
  }

  async function save(patch: Partial<DevicePreferences>) {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    setError(false);
    try {
      await api.savePhonePreferences(patch);
    } catch {
      setError(true);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  const reminderHint = !api.remindersSupported ? 'Solo en la app del teléfono'
    : !api.remindersAvailable ? 'Entra con tu cuenta para recibirlos'
    : 'Antes del próximo turno';
  return (
    <View style={styles.flex}>
      <BackBar label="Ajustes" onPress={onDone} />
      <Screen>
        <Title>Preferencias</Title>
        <BowRule />
        <View style={styles.rows}>
          <Toggle label="Vibración" hint="Respuesta suave al tocar botones" value={vibration} disabled={saving}
            onChange={(value) => void save({ vibration: value })} />
          <Toggle label="Sonidos" hint={soundsSupported ? 'Ramos, envíos, pagos y entregas' : 'Solo en la app del teléfono'}
            value={soundsSupported && sounds} disabled={saving || !soundsSupported} unavailable={!soundsSupported}
            onChange={(value) => void save({ sounds: value })} />
          <Toggle label="Avisos de pedidos" hint={reminderHint} value={api.remindersAvailable && reminders} disabled={saving || !api.remindersAvailable} unavailable={!api.remindersAvailable}
            onChange={(value) => void save({ reminders: value })} />
          <Toggle label="Reducir movimiento" accessibilityLabel="Reducir movimiento"
            hint={motion === 'reducido' ? 'Menos animaciones en toda la app' : 'Igual que el teléfono'} value={motion === 'reducido'} disabled={saving}
            onChange={(value) => void save({ motion: value ? 'reducido' : 'sistema' })} />
          <Toggle label="Máxima seguridad" value={api.maxSecurity} disabled={securitySheet !== null}
            hint={api.maxSecurity
              ? (usesPassphrase ? 'Clave al abrir y tras 5 minutos sin uso' : 'Huella o PIN al abrir y tras 5 minutos fuera')
              : 'Quien abra MACA aquí ve todo lo que guardas'}
            onChange={changeSecurity} />
        </View>
        {securityError !== '' && <Notice tone="error">{securityError}</Notice>}
        {error && <Notice tone="error">No se guardó la preferencia. Inténtalo otra vez.</Notice>}
        {reminders && api.reminderStatus === 'denied' && <Notice>Permite los avisos de MACA en los ajustes del teléfono para recibirlos.</Notice>}
        {api.reminderStatus === 'error' && <Notice>No pude actualizar los avisos. Revisa tus pedidos en la agenda.</Notice>}
        {/* P-21: the special dates live with the phone's other options, folded inside «Preferencias». */}
        <View style={styles.divider}>
          <SpecialDates api={api} active={active} />
        </View>
      </Screen>
      {securitySheet !== null && (
        <MaxSecuritySheet turningOn={securitySheet} onClose={() => setSecuritySheet(null)}
          onSubmit={(passphrase) => api.setMaxSecurity(securitySheet, passphrase)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  rows: { gap: space.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
});
