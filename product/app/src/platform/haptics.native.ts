import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export function selectionTick(): void {
  const effect = Platform.OS === 'android'
    ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Frequent_Tick)
    : Haptics.selectionAsync();
  void effect.catch(() => undefined);
}

export function successHaptic(): void {
  const effect = Platform.OS === 'android'
    ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
    : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  void effect.catch(() => undefined);
}
