import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const session = readFileSync(join(__dirname, 'useSession.ts'), 'utf8');

describe('reintento de turnos y zonas que quedó pendiente (re-revisión 4 de #95, Q1)', () => {
  it('la sincronización reaplica también cuando no llega un conflicto nuevo pero quedó un reintento pendiente', () => {
    // Una pasada que paró (la lista se movió bajo el candado, el motor se retiró) deja el conflicto y su entrada en el
    // meta; la siguiente sincronización no trae conflictos nuevos, así que sin esta condición nadie lo reintentaba.
    expect(session).toMatch(/if \(result\.conflicts > 0 \|\| await hasDeliveryRetries\(current\.store\)/);
    expect(session).toContain('rebaseDeliveryConflicts(current, localDate(new Date()))');
  });
});
