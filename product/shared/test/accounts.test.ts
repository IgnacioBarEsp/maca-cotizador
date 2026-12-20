import { describe, expect, it } from 'vitest';
import { SIN_ACCESO_TTL_MS, type AccountAction } from '../src/domain/accounts';

describe('cuentas · sin_acceso y devolver (#557)', () => {
  it('conserva 90 días y acepta devolver en AccountAction', () => {
    expect(SIN_ACCESO_TTL_MS).toBe(90 * 24 * 60 * 60 * 1000);
    const action: AccountAction = { action: 'devolver' };
    expect(action.action).toBe('devolver');
  });
});
