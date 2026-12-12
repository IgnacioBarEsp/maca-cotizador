import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const session = readFileSync(join(__dirname, 'useSession.ts'), 'utf8');

describe('reintento de turnos y zonas que quedó pendiente (re-revisión 4 de #95, Q1)', () => {
  it('la sincronización reaplica también cuando no llega un conflicto nuevo pero quedó un reintento pendiente', () => {
    // Una pasada que paró (la lista se movió bajo el candado, el motor se retiró) deja el conflicto y su entrada en el
    // meta; la siguiente sincronización no trae conflictos nuevos, así que sin esta condición nadie lo reintentaba.
    expect(session).toMatch(/if \(result\.conflicts > 0 \|\| \(retriedDelivery = await hasDeliveryRetries\(current\.store\)/);
    expect(session).toContain('rebaseDeliveryConflicts(current, localDate(new Date()))');
  });

  it('la pasada que reintentó por un pendiente no cuenta como «sin cambios» (re-revisión de Q1, m-2)', () => {
    expect(session).toMatch(/retriedDelivery = await hasDeliveryRetries\(current\.store\)/);
    expect(session).toContain('ordersBefore, ordersAfter, photos, retriedDelivery })');
  });
});
