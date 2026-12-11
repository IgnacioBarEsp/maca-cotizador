import { describe, expect, it } from 'vitest';
import { saveStatus, syncStateName } from './saveStatus';

const base = { linked: true, state: 'synced' as const, pending: 0, notices: 0 };

describe('estado de guardado de la barra de marca (revisión M3)', () => {
  it('todo al día dice «Todo guardado»', () => {
    expect(saveStatus(base)).toEqual({ label: 'Todo guardado', tone: 'ok', needsAction: false });
  });

  it('con la sesión vencida no dice «Todo guardado» aunque no haya pendientes', () => {
    const status = saveStatus({ ...base, state: 'needs_password' });
    expect(status.label).toBe('Escribe otra vez tu contraseña');
    expect(status.needsAction).toBe(true);
  });

  it('un cambio rechazado o un conflicto se avisa y lleva a revisarlo', () => {
    expect(saveStatus({ ...base, notices: 2 })).toMatchObject({ label: '2 avisos por revisar', needsAction: true });
  });

  it('distingue «sin internet» de «guardando» cuando hay pendientes', () => {
    expect(saveStatus({ ...base, state: 'offline', pending: 3 }).label).toBe('3 por enviar al tener internet');
    expect(saveStatus({ ...base, pending: 1 }).label).toBe('Guardando 1 cambio…');
  });

  it('sin cuenta dice que se guarda solo aquí, también en una computadora', () => {
    expect(saveStatus({ ...base, linked: false }).label).toBe('Guardado solo aquí');
    expect(saveStatus({ ...base, linked: false, state: null }).needsAction).toBe(false);
  });

  it('cuando la sesión fue revocada y ya se limpió linkedCode conserva el aviso accionable (#171)', () => {
    expect(saveStatus({ ...base, linked: false, state: 'revoked' })).toEqual({
      label: 'Entra otra vez con tu cuenta',
      tone: 'warn',
      needsAction: true,
    });
  });

  it('rerevisión 2 de 262b, m5: si solo la cuenta salió del allowlist no pide volver a entrar con ella', () => {
    const status = saveStatus({ ...base, linked: false, state: 'revoked', revoked: 'account' });
    expect(status).toEqual({ label: 'Tu cuenta ya no tiene acceso', tone: 'warn', needsAction: true });
    // A revoked phone keeps its words: signing in again is what it needs.
    expect(saveStatus({ ...base, linked: false, state: 'revoked', revoked: 'device' }).label).toBe('Entra otra vez con tu cuenta');
    expect(syncStateName({ state: 'revoked', revoked: 'account' })).toBe('tu cuenta ya no tiene acceso a MACA');
    expect(syncStateName({ state: 'revoked', revoked: 'device' })).toBe('este teléfono se desconectó de la cuenta');
    expect(syncStateName({ state: 'revoked' })).toBe('este teléfono se desconectó de la cuenta');
    expect(syncStateName({ state: 'offline' })).toBe('sin internet; se envía solo cuando vuelva');
  });
});
