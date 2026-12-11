import { describe, expect, it } from 'vitest';
import { authorLabel, phoneForDisplay, theUnit } from './labels';

describe('quién hizo la cotización', () => {
  it('distingue a quien usa el teléfono, a la socia y lo hecho antes de entrar con la cuenta', () => {
    expect(authorLabel('uid-a', 'uid-a', 'local')).toBe('La hiciste tú');
    expect(authorLabel('uid-b', 'uid-a', 'local')).toBe('La hizo tu socia');
    expect(authorLabel('local', 'uid-a', 'local')).toBe('Hecha antes de entrar con tu cuenta');
    expect(authorLabel('local', 'local', 'local')).toBe('La hiciste tú');
  });
});

describe('teléfono legible', () => {
  it('agrupa los números de México por su clave de larga distancia y deja los demás como están', () => {
    expect(phoneForDisplay('+525550000001')).toBe('55 5000 0001');
    expect(phoneForDisplay('+523515550000')).toBe('351 555 0000');
    expect(phoneForDisplay('+14155550000')).toBe('+14155550000');
  });
});

describe('unidad con su artículo', () => {
  it('dice «la varita» y «la pieza», y «el» para las demás (regla 8)', () => {
    expect(theUnit('varita')).toBe('la varita');
    expect(theUnit('pieza')).toBe('la pieza');
    expect(['tallo', 'manojo', 'pliego', 'cuadro', 'metro', 'paquete'].map(theUnit)).toEqual(['el tallo', 'el manojo', 'el pliego', 'el cuadro', 'el metro', 'el paquete']);
  });
});
