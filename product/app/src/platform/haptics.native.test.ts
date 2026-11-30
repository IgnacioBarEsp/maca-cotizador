import { describe, expect, it, vi } from 'vitest';
import { selectionTick, successHaptic } from './haptics.native';

const mocks = vi.hoisted(() => ({ enabled: true, vibrate: vi.fn(async () => {}) }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('./preferences', () => ({ phonePreferences: { getSnapshot: () => ({ vibration: mocks.enabled }) } }));
vi.mock('expo-haptics', () => ({
  AndroidHaptics: { Segment_Frequent_Tick: 'tick', Confirm: 'confirm' },
  performAndroidHapticsAsync: mocks.vibrate,
}));

describe('preferencia de vibración nativa', () => {
  it('deja de vibrar al apagar y vuelve a hacerlo al encender', () => {
    mocks.enabled = false;
    selectionTick();
    successHaptic();
    expect(mocks.vibrate).not.toHaveBeenCalled();
    mocks.enabled = true;
    selectionTick();
    successHaptic();
    expect(mocks.vibrate.mock.calls).toEqual([['tick'], ['confirm']]);
  });
});
