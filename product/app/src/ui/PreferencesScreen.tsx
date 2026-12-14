import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { DevicePreferences } from '../platform/preferences-store';
import { soundsSupported } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Notice, Screen, Title, Toggle, useBack } from './kit';
import { BowRule } from './OrderKit';
import { SpecialDates } from './SpecialDates';
import { color, space } from './theme';

export function PreferencesScreen({ api, active = true, onDone }: { api: SessionApi; active?: boolean; onDone: () => void }) {
  const { vibration, sounds, reminders, motion } = api.preferences;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const writing = useRef(false);
  useBack(onDone, api.phase === 'lista');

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
            value={soundsSupported && sounds} disabled={saving || !soundsSupported}
            onChange={(value) => void save({ sounds: value })} />
          <Toggle label="Avisos de pedidos" hint={reminderHint} value={api.remindersAvailable && reminders} disabled={saving || !api.remindersAvailable}
            onChange={(value) => void save({ reminders: value })} />
          <Toggle label="Reducir movimiento" accessibilityLabel="Reducir movimiento"
            hint={motion === 'reducido' ? 'Menos animaciones en toda la app' : 'Igual que el teléfono'} value={motion === 'reducido'} disabled={saving}
            onChange={(value) => void save({ motion: value ? 'reducido' : 'sistema' })} />
        </View>
        {error && <Notice tone="error">No se guardó la preferencia. Inténtalo otra vez.</Notice>}
        {reminders && api.reminderStatus === 'denied' && <Notice>Permite los avisos de MACA en los ajustes del teléfono para recibirlos.</Notice>}
        {api.reminderStatus === 'error' && <Notice>No pude actualizar los avisos. Revisa tus pedidos en la agenda.</Notice>}
        {/* P-21: the special dates live with the phone's other options, folded inside «Preferencias». */}
        <View style={styles.divider}>
          <SpecialDates api={api} active={active} />
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  rows: { gap: space.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
});
