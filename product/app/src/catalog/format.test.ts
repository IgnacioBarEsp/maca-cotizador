import { describe, expect, it } from 'vitest';
import {
  amountOnBlur, formatMoney, formatShopDate, formatShopDateTime, formatShopTime, keepTogether, moneyInput, parseCount, parseMoney, parseMultiplier,
  parseQuantity, parseShopDate, parseQuoteQuantity, shopDateText, stepQuantity,
} from './format';

describe('formato de dinero y cantidades', () => {
  it('convierte pesos escritos a centavos sin punto flotante', () => {
    expect(parseMoney('250')).toBe(25000);
    expect(parseMoney('0.5')).toBe(50);
    expect(parseMoney('$1,250.50')).toBe(125050);
    expect(parseMoney('0.29')).toBe(29);
    expect(parseMoney('12.345')).toBeNull();
    expect(parseMoney('-5')).toBeNull();
    expect(parseMoney('')).toBeNull();
  });

  it('muestra centavos como pesos', () => {
    expect(formatMoney(125050)).toBe('$1,250.50');
    expect(formatMoney(5)).toBe('$0.05');
    expect(formatMoney(-30000)).toBe('-$300.00');
    expect(formatMoney(-18_014_398_509_481_981n)).toBe('-$180,143,985,094,819.81');
    expect(moneyInput(null)).toBe('');
  });

  it('lote 1, E2: el campo de importe usa el mismo formato que el resto y se relee igual', () => {
    expect(moneyInput(125050)).toBe('1,250.50');
    expect(moneyInput(104000)).toBe('1,040.00');
    expect(moneyInput(5)).toBe('0.05');
    for (const cents of [0, 5, 99_999, 104_000, 999_999_999]) expect(parseMoney(moneyInput(cents))).toBe(cents);
  });

  it('solo admite un anticipo entero de 0 a 100 inclusive', () => {
    expect(['0', '35', '100'].map((text) => parseCount(text, 100, 0))).toEqual([0, 35, 100]);
    for (const text of ['', '-1', '101', '50.5', '1e2']) {
      expect(parseCount(text, 100, 0)).toBeNull();
    }
  });

  it('acepta cantidades positivas de hasta 3 decimales y multiplicadores de hasta 4', () => {
    expect(parseQuantity('0.500')).toBe('0.5');
    expect(parseQuantity('03')).toBe('3');
    expect(parseQuantity('1,5')).toBe('1.5');
    expect(parseQuantity('0')).toBeNull();
    expect(parseQuantity('1.2345')).toBeNull();
    expect(parseQuoteQuantity('0.6666500')).toBe('0.66665');
    expect(parseQuoteQuantity('0.0002')).toBe('0.0002');
    expect(parseQuoteQuantity('0')).toBeNull();
    expect(parseQuoteQuantity('1.12345678')).toBeNull();
    expect(stepQuantity('0.66665', 0.5, 1)).toBe('1.16665');
    expect(stepQuantity('1.16665', 0.5, -1)).toBe('0.66665');
    expect(stepQuantity('0.0002', 0.5, 1)).toBe('0.5002');
    expect(stepQuantity('0.0002', 0.5, -1)).toBeNull();
    expect(stepQuantity('999999999', 1, 1)).toBeNull();
    // Revisión nube #49, M1: lo que se está escribiendo («.5», «5.») cuenta como se ve, y + no lo cambia por 1.
    expect(stepQuantity('.5', 1, 1)).toBe('1.5');
    expect(stepQuantity('5.', 1, -1)).toBe('4');
    expect(parseMultiplier('1.75')).toBe('1.75');
    expect(parseMultiplier('2.60')).toBe('2.6');
    expect(parseMultiplier('0.0')).toBeNull();
    expect(parseCount('10')).toBe(10);
    expect(parseCount('0')).toBeNull();
    expect(parseCount('2.5')).toBeNull();
  });
});

describe('cifras enteras y una sola forma de fecha (#208)', () => {
  const nbsp = '\u00A0';
  const now = new Date('2026-12-09T18:00:00Z');

  it('une la cifra con su unidad y con la palabra que la presenta', () => {
    expect(keepTogether('Lo vendes en $351 · ganas $101.25')).toBe(`Lo vendes en${nbsp}$351 · ganas${nbsp}$101.25`);
    expect(keepTogether('$100 · 10 tallos')).toBe(`$100 · 10${nbsp}tallos`);
    expect(keepTogether('Rosa roja · $200 por 10')).toBe(`Rosa roja · $200${nbsp}por${nbsp}10`);
    expect(keepTogether('¿Qué cotizamos hoy?')).toBe(`¿Qué cotizamos${nbsp}hoy?`);
    expect(keepTogether('Al 67 %')).toBe(`Al${nbsp}67${nbsp}%`);
    expect(keepTogether('Te cuesta $200, lo vendes en $500')).toBe(`Te cuesta $200, lo vendes${nbsp}en${nbsp}$500`);
  });

  it('nunca une más de tres palabras', () => {
    const joined = keepTogether('Rosa roja · $200 por 10 tallos');
    for (const run of joined.split(' ')) expect(run.split(nbsp).length).toBeLessThanOrEqual(3);
    expect(keepTogether('palabra')).toBe('palabra');
  });

  it('escribe la fecha como «8 de diciembre», con el año solo si no es el actual', () => {
    expect(formatShopDate('2026-12-08', now)).toBe('8 de diciembre');
    expect(formatShopDate('2025-01-03', now)).toBe('3 de enero de 2025');
    expect(formatShopDate(new Date('2026-12-09T05:17:00Z'), now)).toBe('8 de diciembre');
    expect(formatShopDate('mañana', now)).toBe('mañana');
    expect(formatShopDate('2026-13-08', now)).toBe('2026-13-08');
  });

  it('lee la fecha como la escribe la florista y guarda ISO', () => {
    expect(parseShopDate('8 de diciembre', now)).toBe('2026-12-08');
    expect(parseShopDate('8 dic', now)).toBe('2026-12-08');
    expect(parseShopDate('  8 de  Diciembre de 2025 ', now)).toBe('2025-12-08');
    expect(parseShopDate('8/12', now)).toBe('2026-12-08');
    expect(parseShopDate('3 de enero', now)).toBe('2027-01-03');
    expect(parseShopDate('28 de noviembre', now)).toBe('2026-11-28');
    expect(parseShopDate('2026-12-08', now)).toBe('2026-12-08');
    expect(parseShopDate('31 de febrero', now)).toBeNull();
    expect(parseShopDate('mañana', now)).toBeNull();
    expect(parseShopDate('2026-02-30', now)).toBeNull();
    expect(parseShopDate(formatShopDate('2027-03-01', now), now)).toBe('2027-03-01');
  });

  it('en un campo de hoy en adelante, una fecha sin año a más de un mes atrás es la siguiente (MI-1)', () => {
    const december = new Date('2026-12-10T18:00:00Z');
    expect(parseShopDate('15 de junio', december)).toBe('2026-06-15');
    expect(parseShopDate('15 de junio', december, true)).toBe('2027-06-15');
    expect(parseShopDate('9 de junio', december, true)).toBe('2027-06-09');
    expect(parseShopDate('3 de enero', december, true)).toBe('2027-01-03');
    expect(parseShopDate('10 de diciembre', december, true)).toBe('2026-12-10');
    // Yesterday and the last month stay in the past, so the field still refuses them instead of moving a year ahead.
    expect(parseShopDate('9 de diciembre', december, true)).toBe('2026-12-09');
    expect(parseShopDate('15 de noviembre', december, true)).toBe('2026-11-15');
    expect(parseShopDate('15 de junio de 2026', december, true)).toBe('2026-06-15');
    for (const iso of ['2027-06-15', '2026-06-15', '2026-12-09', '2027-01-03']) {
      const once = shopDateText(iso, december, true);
      expect(parseShopDate(once, december, true)).toBe(iso);
      expect(shopDateText(parseShopDate(once, december, true)!, december, true)).toBe(once);
    }
    expect(shopDateText('2026-06-15', december, true)).toBe('15 de junio de 2026');
  });

  it('el texto del campo de fecha se lee de vuelta como la misma fecha, también tras salir dos veces', () => {
    const january = new Date('2027-01-05T18:00:00Z');
    // In January, a December delivery of the same year would read back as last December without its year.
    for (const [iso, clock] of [['2027-12-20', january], ['2026-12-20', january], ['2026-01-08', new Date('2026-11-30T18:00:00Z')],
      ['2027-01-03', now], ['2026-12-08', now], ['2025-12-08', now]] as const) {
      const once = shopDateText(iso, clock);
      expect(parseShopDate(once, clock)).toBe(iso);
      const twice = shopDateText(parseShopDate(once, clock)!, clock);
      expect(twice).toBe(once);
    }
    expect(shopDateText('2027-12-20', january)).toBe('20 de diciembre de 2027');
    expect(shopDateText('2026-12-20', january)).toBe('20 de diciembre de 2026');
    expect(shopDateText('2026-01-08', new Date('2026-11-30T18:00:00Z'))).toBe('8 de enero de 2026');
    expect(shopDateText('2027-01-03', now)).toBe('3 de enero de 2027');
    expect(shopDateText('8 de', now)).toBe('8 de');
    expect(shopDateText('', now)).toBe('');
  });

  it('escribe la hora del taller como «11:17 p. m.»', () => {
    expect(formatShopTime('2026-12-09T05:17:00Z')).toBe(`11:17${nbsp}p.${nbsp}m.`);
    expect(formatShopTime(new Date('2026-12-09T18:05:00Z'))).toBe(`12:05${nbsp}p.${nbsp}m.`);
    expect(formatShopTime('2026-12-09T06:30:00Z')).toBe(`12:30${nbsp}a.${nbsp}m.`);
    expect(formatShopTime('no es fecha')).toBe('');
    expect(formatShopDateTime('2026-12-09T05:17:00Z', now)).toBe(`8 de diciembre · 11:17${nbsp}p.${nbsp}m.`);
  });
});

describe('importe al salir del campo (lote 1, Major 13 de Astra)', () => {
  it('toma el formato único si se entiende, y deja lo que no se entiende para que se marque', () => {
    expect(amountOnBlur('1040')).toBe('1,040.00');
    expect(amountOnBlur('1,040.5')).toBe('1,040.50');
    expect(amountOnBlur('480.00')).toBe('480.00');
    expect(amountOnBlur('')).toBe('');
    expect(amountOnBlur('abc')).toBe('abc');
  });

  it('no une dos importes pegados juntos: se quedan como se escribieron para que se marquen (K)', () => {
    expect(amountOnBlur('$4 $8')).toBe('$4 $8');
    expect(amountOnBlur('$12 $35')).toBe('$12 $35');
    expect(parseMoney('$4 $8')).toBeNull();
    expect(amountOnBlur('$ 1040')).toBe('1,040.00');
  });
});
