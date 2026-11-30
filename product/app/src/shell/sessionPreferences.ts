import type { RecordStore } from '../../../shared/src/protocol/store';
import type { DevicePreferences } from '../platform/preferences-store';

export const LEGACY_REMINDERS_META = 'orderReminders';

type DeviceSession = { linkedCode: string | null; store: Pick<RecordStore, 'setMeta'> };

export async function saveSessionPreferences<Session extends DeviceSession>(
  patch: Partial<DevicePreferences>,
  device: { save(patch: Partial<DevicePreferences>): Promise<void> },
  current: Session | null,
  remindersSupported: boolean,
  updateReminders: (session: Session, enabled: boolean) => Promise<void>,
): Promise<void> {
  const { reminders, ...otherPreferences } = patch;
  if (reminders === undefined || !remindersSupported || !current?.linkedCode) {
    if (Object.keys(otherPreferences).length > 0) await device.save(otherPreferences);
    return;
  }
  // The previous app reads only this local flag. Clear it before saving the new opt-out.
  if (!reminders) await current.store.setMeta({ [LEGACY_REMINDERS_META]: 'no' });
  await device.save(patch);
  await updateReminders(current, reminders);
}
