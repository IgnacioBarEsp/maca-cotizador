import { describe, expect, it } from 'vitest';
import { authorLabel, percentDifference, phoneForDisplay, theUnit, unbrokenFolio } from './labels';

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

describe('folio que no se parte (#288)', () => {
  it('mete un WORD JOINER tras el guion sin cambiar las letras ni las cifras', () => {
    expect(unbrokenFolio('D1-0001')).toBe('D1-\u20600001');
    expect(unbrokenFolio('Pedido D4-0142-B se borra')).toBe('Pedido D4-\u20600142-B se borra');
    // Un folio con sufijo conserva el sufijo y no se toca dos veces.
    expect(unbrokenFolio('D1-\u20600001')).toBe('D1-\u20600001');
    expect(unbrokenFolio('sin folio')).toBe('sin folio');
  });
});

describe('distancia al precio completo (#353)', () => {
  it('dice cuánto baja o sube un precio en porcentaje y nada en el 100 % o en un nombre', () => {
    const base = { multiplier: '2.6' };
    expect(percentDifference({ label: '69 %', multiplier: '1.8' }, base)).toBe('\u221231\u00a0%');
    expect(percentDifference({ label: 'al 67 %', multiplier: '1.75' }, base)).toBe('\u221233\u00a0%');
    expect(percentDifference({ label: '120 %', multiplier: '3.12' }, base)).toBe('+20\u00a0%');
    expect(percentDifference({ label: '100 %', multiplier: '2.6' }, base)).toBeNull();
    expect(percentDifference({ label: 'Mayoreo', multiplier: '1.8' }, base)).toBeNull();
  });

  it('calcula la distancia con los factores y no con la etiqueta guardada (V5)', () => {
    // A saved name that no longer says its percentage is explained, never contradicted (revisión D).
    expect(percentDifference({ label: 'Al 69 %', multiplier: '1.80' }, { multiplier: '2.70' })).toBe('\u221233\u00a0%, es el 67\u00a0%');
    expect(percentDifference({ label: 'Al 68 %', multiplier: '1.768' }, { multiplier: '2.55' })).toBe('\u221231\u00a0%, es el 69\u00a0%');
    expect(percentDifference({ label: 'Al 69,2 %', multiplier: '1.8' }, { multiplier: '2.6' })).toBe('\u221231\u00a0%');
    expect(percentDifference({ label: 'Al 69 %', multiplier: '1.80' }, undefined)).toBeNull();
  });
});
