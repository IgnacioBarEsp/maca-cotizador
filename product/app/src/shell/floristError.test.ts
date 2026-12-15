import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { floristError } from './floristError';
import { messageAfter, REFRESH_FAILED } from './session-action';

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
    expect(messageAfter({ ok: true, refreshed: false }, '')).toBe(REFRESH_FAILED);
  });

  it('fuera de pedidos, el mensaje de relectura fallida dice que el cambio sí se guardó (Fable, #402)', () => {
    // Fuera de pedidos y de la agenda no hay aviso fijo todavía (lote 6): el mensaje normal no deja que lo repita.
    expect(messageAfter({ ok: true, refreshed: false }, '')).toBe('Tu cambio se guardó, pero esta pantalla puede mostrar datos anteriores.');
    // Si la pantalla ya tenía otro mensaje, ese manda; el guardado no se presenta como fallo.
    expect(messageAfter({ ok: true, refreshed: false }, 'Revisa el anticipo.')).toBe('Revisa el anticipo.');
  });

  it('quitar un aviso se escribe en segundo plano y con su propio mensaje', () => {
    const session = readFileSync(join(__dirname, 'useSession.ts'), 'utf8');
    // Rejected changes, conflicts and, since the rerevisión 2 of 262b (m1), what a restore took, and since P-19 B its
    // «Ya lo capturé»: all with the tap's account.
    expect(session.match(/\{ dataScope, background: true, failure: NOTICE_FAILED \}/g)).toHaveLength(4);
  });
});

// Lote 1, punto 5: what Firebase says when entering or creating an account reached her as «No pude guardar este cambio».
describe('errores al entrar o crear cuenta (lote 1, punto 5)', () => {
  it.each([
    'Correo o contraseña incorrectos.',
    'Demasiados intentos. Espera unos minutos.',
    'No hay conexión. Revisa tu internet y vuelve a intentar.',
    'Esta cuenta está desactivada. Pide ayuda a quien administra tu taller.',
    'Revisa el correo.',
    'Ese correo ya tiene cuenta. Entra con tu contraseña.',
    'La contraseña necesita al menos 8 letras o números.',
  ])('dice tal cual %s', (message) => {
    expect(floristError(new Error(message))).toBe(message);
  });

  it('«Crear cuenta» nunca muestra el error crudo («Failed to fetch»)', () => {
    expect(floristError(new TypeError('Failed to fetch'), 'No pude crear tu cuenta.')).toBe('No pude crear tu cuenta.');
    const session = readFileSync(join(__dirname, 'useSession.ts'), 'utf8');
    expect(session).toContain("setMessage(floristError(error, 'No pude crear tu cuenta.'));");
    expect(session).not.toContain("error instanceof Error ? error.message : 'No pude crear tu cuenta.'");
  });

  it('el error se borra al escribir y al abrir o cerrar «Olvidé mi contraseña»', () => {
    const welcome = readFileSync(join(__dirname, 'FirstRunWelcome.tsx'), 'utf8');
    expect(welcome).toContain('onChangeText={(value) => { setEmail(value); setReset(null); clearError(); }}');
    expect(welcome).toContain('onChangeText={(value) => { setPassword(value); clearError(); }}');
    expect(welcome).toContain('onPress={() => { setForgot(true); clearError(); }}');
  });
});
