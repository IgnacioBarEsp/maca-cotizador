import { describe, expect, it } from 'vitest';
import { workshopStoreName117 } from './store';

describe('workshopStoreName117', () => {
  it('preserves the default store name when workshop is undefined', () => {
    expect(workshopStoreName117(undefined)).toBe('maca');
  });

  it('is deterministic for valid workshop ids', () => {
    const first = workshopStoreName117('taller-a');
    const second = workshopStoreName117('taller-a');

    expect(first).toBe(second);
  });

  it('returns different store names across distinct ids', () => {
    expect(workshopStoreName117('x')).not.toBe(workshopStoreName117('y'));
    expect(workshopStoreName117('taller-a')).not.toBe(workshopStoreName117('taller-b'));
  });

  it('does not collide between raw store names and keyring -llave suffixes', () => {
    expect(workshopStoreName117('x')).not.toBe(workshopStoreName117('x-llave'));
    expect(workshopStoreName117('taller-a')).not.toBe(
      workshopStoreName117('taller-a-llave'),
    );
  });

  it.each([
    '',
    '-taller',
    'Taller',
    'taller_a',
    'taller.a',
    'taller a',
    'taller/uno',
    'tallér',
    'a'.repeat(65),
  ])('fails closed for invalid workshop id %j', (invalid) => {
    expect(() => workshopStoreName117(invalid)).toThrow(
      'Identificador de taller no válido: no se usarán datos.',
    );
  });
});
