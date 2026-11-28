import { describe, expect, it, vi } from 'vitest';
import { selectionTick, successHaptic } from './haptics';

vi.mock('expo-haptics', () => {
  throw new Error('La web no debe cargar el módulo de hápticos');
});

describe('hápticos en web', () => {
  it('permite dar feedback visual sin cargar ni llamar al módulo de hápticos', () => {
    expect(selectionTick()).toBeUndefined();
    expect(successHaptic()).toBeUndefined();
  });
});
