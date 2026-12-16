// Avisos (#416, 5.2 y 5.3): lo que este teléfono avisa, cómo suena y se mueve, y si pide clave al abrir. Las fechas
// fuertes son un solo interruptor; la lista está detrás de su renglón. Nada de esto sale del teléfono.
import { useRef, useState } from 'react';
import { View } from 'react-native';
import type { DevicePreferences } from '../platform/preferences-store';
import { soundsSupported } from '../platform/sounds';
import { usesPassphrase } from '../platform/store';
import type { SessionApi } from '../shell/useSession';
import { MaxSecuritySheet } from './MaxSecuritySheet';
import { SettingsGroup, SettingsPage } from './SettingsPage';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SystemSwitch } from './system/Switch';

const PHONE_ONLY = 'Solo en la app del teléfono';

export function PreferencesScreen({ api, backLabel, onBack, onOpenDates }: { api: SessionApi; backLabel: string; onBack: () => void; onOpenDates: () => void }) {
  const { vibration, sounds, reminders, motion } = api.preferences;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const writing = useRef(false);
  // P-30: en la web el interruptor abre una hoja corta para la clave; en el teléfono confirma su propio bloqueo.
  const [security, setSecurity] = useState({ open: false, turningOn: false });
  const datesOn = api.specialDatesSupported && api.specialDates.enabled;
  const blocked = (reminders && api.reminderStatus === 'denied') || (datesOn && api.specialDateReminderStatus === 'denied');

  async function write(action: () => Promise<unknown>, failed: string) {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    setError('');
    try {
      await action();
    } catch (reason) {
      setError(failed || (reason instanceof Error ? reason.message : 'No se pudo cambiar.'));
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }
  const save = (patch: Partial<DevicePreferences>) => void write(() => api.savePhonePreferences(patch), 'No se guardó el cambio. Inténtalo otra vez.');

  function changeSecurity(on: boolean) {
    if (usesPassphrase) setSecurity({ open: true, turningOn: on });
    else void write(() => api.setMaxSecurity(on), '');
  }

  return (
    <SettingsPage title="Avisos" backLabel={backLabel} onBack={onBack}>
      {error !== '' ? <Notice tone="terracota" text={error} /> : null}
      {blocked ? <Notice tone="ocre" text="Tu teléfono no deja que MACA avise. Permítelo en los ajustes del teléfono." /> : null}
      {api.reminderStatus === 'error' ? <Notice tone="terracota" text="No pude preparar los avisos. Revisa tus pedidos en Pedidos." /> : null}
      <View>
        <SystemSwitch label="Avisos de pedidos" value={api.remindersAvailable && reminders} disabled={saving || !api.remindersAvailable}
          hint={!api.remindersSupported ? PHONE_ONLY : !api.remindersAvailable ? 'Entra con tu cuenta para recibirlos' : 'Antes del próximo turno'} onChange={(value) => save({ reminders: value })} />
        <SystemSwitch label="Avisarme antes de fechas fuertes" value={datesOn} disabled={saving || !api.specialDatesSupported}
          hint={api.specialDatesSupported ? 'Una semana antes de cada una' : PHONE_ONLY} onChange={(value) => void write(() => api.toggleSpecialDates(value), 'No se guardó el cambio. Inténtalo otra vez.')} />
        {datesOn ? <ListRow title="Tus fechas" meta={api.specialDates.review ? 'Revísalas: no pude leerlas todas' : `${api.specialDates.dates.filter(({ off }) => !off).length} con aviso`} onPress={onOpenDates} /> : null}
      </View>
      <SettingsGroup title="Sonido y movimiento">
        <SystemSwitch label="Vibración" hint="Respuesta suave al tocar botones" value={vibration} disabled={saving} onChange={(value) => save({ vibration: value })} />
        <SystemSwitch label="Sonidos" hint={soundsSupported ? 'Ramos, envíos, pagos y entregas' : PHONE_ONLY} value={soundsSupported && sounds} disabled={saving || !soundsSupported} onChange={(value) => save({ sounds: value })} />
        <SystemSwitch label="Reducir movimiento" hint={motion === 'reducido' ? 'Menos animaciones en toda la app' : 'Igual que el teléfono'} value={motion === 'reducido'} disabled={saving}
          onChange={(value) => save({ motion: value ? 'reducido' : 'sistema' })} />
      </SettingsGroup>
      <SettingsGroup title="Seguridad">
        <SystemSwitch label="Máxima seguridad" value={api.maxSecurity} disabled={saving}
          hint={api.maxSecurity ? (usesPassphrase ? 'Clave al abrir y tras 5 minutos sin uso' : 'Huella o PIN al abrir y tras 5 minutos fuera') : 'Quien abra MACA aquí ve todo lo que guardas'}
          onChange={changeSecurity} />
      </SettingsGroup>
      <MaxSecuritySheet open={security.open} turningOn={security.turningOn} onClose={() => setSecurity((now) => ({ ...now, open: false }))}
        onSubmit={(passphrase) => api.setMaxSecurity(security.turningOn, passphrase)} />
    </SettingsPage>
  );
}
