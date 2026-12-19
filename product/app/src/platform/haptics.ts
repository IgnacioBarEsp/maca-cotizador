/** Web haptics: navigator.vibrate when the device and «Vibración» allow it. */
import { PREFERENCES_KEY, WEB_DEFAULT_PREFERENCES } from './preferences-store';

function webVibrationOn(): boolean {
  try {
    if (typeof localStorage === 'undefined') return WEB_DEFAULT_PREFERENCES.vibration;
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (raw === null) return WEB_DEFAULT_PREFERENCES.vibration;
    const value = JSON.parse(raw) as Record<string, unknown> | null;
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return WEB_DEFAULT_PREFERENCES.vibration;
    return typeof value.vibration === 'boolean' ? value.vibration : WEB_DEFAULT_PREFERENCES.vibration;
  } catch {
    return WEB_DEFAULT_PREFERENCES.vibration;
  }
}

function buzz(pattern: number | number[]): void {
  if (!webVibrationOn()) return;
  try {
    const target = typeof navigator === 'undefined' ? null : (navigator as Navigator & { vibrate?: (value: number | number[]) => boolean });
    if (target && typeof target.vibrate === 'function') target.vibrate(pattern);
  } catch {
    // Sin API de vibración se queda el feedback visual.
  }
}

export function selectionTick(): void {
  buzz(10);
}

export function successHaptic(): void {
  buzz([18, 40, 26]);
}
