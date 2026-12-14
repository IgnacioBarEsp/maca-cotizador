import { describe, expect, it } from 'vitest';
import { savingSummary, saveStatus, syncStateName } from './saveStatus';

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
    // NUBE-174E: a refused change left on a phone without an account still asks to be reviewed.
    expect(saveStatus({ ...base, linked: false, state: null, notices: 3 })).toMatchObject({ label: '3 avisos por revisar', needsAction: true });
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

describe('fila «Guardado y avisos» (#174, B-R2)', () => {
  const base = { linked: true, state: 'synced' as const, revoked: null, pending: 0, notices: 0, conflicts: 0, lastSyncAt: '2026-12-14T16:42:00Z', clock: () => '10:42' };
  it('dice los tres estados del prototipo: guardado con hora, sin conexión con lo que espera y conflicto', () => {
    expect(savingSummary(base)).toEqual({ label: 'Todo guardado · 10:42', tone: 'ok', needsAction: false });
    expect(savingSummary({ ...base, state: 'offline', pending: 2 })).toEqual({ label: 'Sin conexión · 2 en espera', tone: 'calm', needsAction: false });
    expect(savingSummary({ ...base, state: 'backoff', pending: 1 })).toMatchObject({ label: 'Sin respuesta · 1 en espera' });
    expect(savingSummary({ ...base, notices: 1, conflicts: 1 })).toEqual({ label: '1 cambio con conflicto', tone: 'warn', needsAction: true });
    expect(savingSummary({ ...base, notices: 3, conflicts: 3 })).toMatchObject({ label: '3 cambios con conflicto' });
  });
  it('sin hora, con otros avisos o sin cuenta usa las palabras de siempre', () => {
    expect(savingSummary({ ...base, lastSyncAt: null })).toMatchObject({ label: 'Todo guardado' });
    expect(savingSummary({ ...base, notices: 2, conflicts: 1 })).toMatchObject({ label: '2 avisos por revisar', tone: 'warn' });
    expect(savingSummary({ ...base, state: 'needs_password' })).toMatchObject({ label: 'Escribe otra vez tu contraseña', tone: 'warn' });
    expect(savingSummary({ ...base, linked: false })).toMatchObject({ label: 'Guardado solo aquí', tone: 'calm' });
    expect(savingSummary({ ...base, pending: 2 })).toMatchObject({ label: 'Guardando 2 cambios…' });
  });
  it('con un conflicto, la contraseña vencida, el teléfono desconectado o la actualización siguen pidiendo actuar', () => {
    const conflict = { ...base, notices: 1, conflicts: 1 };
    expect(savingSummary({ ...conflict, state: 'needs_password' })).toEqual({ label: 'Escribe otra vez tu contraseña', tone: 'warn', needsAction: true });
    expect(savingSummary({ ...conflict, state: 'revoked' })).toEqual({ label: 'Entra otra vez con tu cuenta', tone: 'warn', needsAction: true });
    expect(savingSummary({ ...conflict, state: 'revoked', revoked: 'account' })).toEqual({ label: 'Tu cuenta ya no tiene acceso', tone: 'warn', needsAction: true });
    expect(savingSummary({ ...conflict, state: 'update_required' })).toEqual({ label: 'Actualiza la app para seguir guardando', tone: 'warn', needsAction: true });
  });
});
