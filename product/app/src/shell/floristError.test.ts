import { describe, expect, it } from 'vitest';
import { floristError } from './floristError';

describe('mensajes de recuperación', () => {
  it.each(['Duplicate operation id ficticio', 'outbox', 'No pude leer el outbox', 'EXPO_PUBLIC_FIREBASE_API_KEY', 'database is locked'])('traduce %s', (message) => {
    expect(floristError(new Error(message))).toBe('No pude guardar este cambio. Vuelve a intentarlo.');
  });

  it('conserva las indicaciones que la florista puede seguir', () => {
    expect(floristError(new Error('Revisa la fecha antes de guardar.'))).toBe('Revisa la fecha antes de guardar.');
  });
});
