import { describe, expect, it } from 'vitest';
import {
  can, cleanName, DEFAULT_PERMISSIONS, FULL_RIGHTS, parsePermissions, permissionFor, SIN_ACCESO_TTL_MS, type AccountAction,
} from '../src/domain/accounts';

describe('cuentas y permisos (P-21)', () => {
  it('cotizar y registrar clientas no piden permiso; catálogo y pedidos sí', () => {
    expect(permissionFor('quote')).toBeNull();
    expect(permissionFor('client')).toBeNull();
    expect(permissionFor('material')).toBe('catalogo');
    expect(permissionFor('setting')).toBe('catalogo');
    expect(permissionFor('model')).toBe('catalogo');
    expect(permissionFor('order')).toBe('pedidos');
    expect(permissionFor('payment')).toBe('pedidos');
    expect(permissionFor('redemption')).toBe('pedidos');
  });

  it('una colaboradora nueva no tiene permisos; una administradora los tiene todos', () => {
    const nueva = { role: 'colaboradora' as const, permissions: DEFAULT_PERMISSIONS };
    expect(can(nueva, 'catalogo')).toBe(false);
    expect(can(nueva, 'pedidos')).toBe(false);
    expect(can(nueva, null)).toBe(true);
    expect(can(FULL_RIGHTS, 'pedidos')).toBe(true);
    expect(can({ role: 'admin', permissions: [] }, 'catalogo')).toBe(true);
  });

  it('lee permisos guardados y descarta lo desconocido', () => {
    expect(parsePermissions('["pedidos","catalogo","pedidos","todo"]')).toEqual(['catalogo', 'pedidos']);
    expect(parsePermissions('no es json')).toEqual([]);
    expect(parsePermissions({ catalogo: true })).toEqual([]);
    expect(parsePermissions(null)).toEqual([]);
  });

  it('limpia el nombre de una solicitud', () => {
    expect(cleanName('  Ana   Ficticia ')).toBe('Ana Ficticia');
    expect(cleanName('')).toBeNull();
    expect(cleanName('x'.repeat(61))).toBeNull();
    expect(cleanName('Ana\u0007')).toBeNull();
    expect(cleanName(42)).toBeNull();
  });
});

describe('cuentas · sin_acceso y devolver (#557)', () => {
  it('conserva 90 días y acepta devolver en AccountAction', () => {
    expect(SIN_ACCESO_TTL_MS).toBe(90 * 24 * 60 * 60 * 1000);
    const action: AccountAction = { action: 'devolver' };
    expect(action.action).toBe('devolver');
  });
});
