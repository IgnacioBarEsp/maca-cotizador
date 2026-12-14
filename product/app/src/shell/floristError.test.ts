import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { floristError } from './floristError';
import { messageAfter } from './session-action';

describe('mensajes de recuperación', () => {
  it.each(['Duplicate operation id ficticio', 'outbox', 'No pude leer el outbox', 'EXPO_PUBLIC_FIREBASE_API_KEY', 'database is locked'])('traduce %s', (message) => {
    expect(floristError(new Error(message))).toBe('No pude guardar este cambio. Vuelve a intentarlo.');
  });

  it('conserva las indicaciones que la florista puede seguir', () => {
    expect(floristError(new Error('Revisa la fecha antes de guardar.'))).toBe('Revisa la fecha antes de guardar.');
  });

  it.each([
    'Esa contraseña es de otra cuenta. No se borró nada.',
    'Ese correo es de otra cuenta. No se borró nada.',
    'Ese correo es de otra cuenta. No se cambió nada.',
    // Q1 de la rerevisión 262b: con el correo guardado, la cuenta detrás ya no es la misma.
    'Esa cuenta ya no es la que dejó esto aquí. No se cambió nada.',
    'Esa cuenta ya no es la que dejó esto aquí. No se borró nada.',
  ])('dice tal cual que lo apartado es de otra cuenta (#262): %s', (message) => {
    expect(floristError(new Error(message))).toBe(message);
  });
});

describe('lo que se escribe al salir de una pantalla (#256)', () => {
  it('no toca el mensaje de la pantalla nueva y, si falla, dice qué no se pudo', () => {
    const failure = 'No pude quitar ese aviso.';
    expect(messageAfter({ ok: true, refreshed: true }, 'Revisa el anticipo.', failure)).toBe('Revisa el anticipo.');
    expect(messageAfter({ ok: false, error: new Error('outbox') }, '', failure)).toBe(failure);
    expect(messageAfter({ ok: false, error: new Error('outbox') }, '')).toBe(floristError(new Error('outbox')));
    expect(messageAfter({ ok: true, refreshed: false }, '')).toContain('No pude actualizar');
  });

  it('quitar un aviso se escribe en segundo plano y con su propio mensaje', () => {
    const session = readFileSync(join(__dirname, 'useSession.ts'), 'utf8');
    // Rejected changes, conflicts and, since the rerevisión 2 of 262b (m1), what a restore took, and since P-19 B its
    // «Ya lo capturé»: all with the tap's account.
    expect(session.match(/\{ dataScope, background: true, failure: NOTICE_FAILED \}/g)).toHaveLength(4);
  });
});
