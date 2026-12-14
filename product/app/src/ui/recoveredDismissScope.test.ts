// Re-revisión 2 de 262b, m1: «Borrar …» de lo perdido al restaurar se escribe al salir de «Tu cuenta» (P-18), con la
// cuenta del toque. Desde D-056 la lista es de cada cuenta: si en la misma pantalla entra otra cuenta, el borrado diferido
// no debe caer en la lista de la cuenta que entró. La prueba con la sesión montada está en shell/useSession.test.ts.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const screen = readFileSync(join(__dirname, 'DeviceScreen.tsx'), 'utf8');
const session = readFileSync(join(__dirname, '../shell/useSession.ts'), 'utf8');

describe('D-056: el «Borrar» diferido de lo perdido solo toca la lista de la cuenta del toque', () => {
  it('la pantalla pasa la cuenta del toque, como en los demás avisos', () => {
    expect(screen).toMatch(/api\.dismissRecovered\(row\.entity, row\.id, dataScope\)/);
  });

  it('la sesión no escribe en otra cuenta', () => {
    expect(session).toMatch(/dismissRecovered: \(entity: EntityName, id: string, dataScope\?: string\) =>\s*run\(\(current\) => current\.engine\.withRecoveredList\(\(\) => dismissRecovered\(current\.store, entity, id\)\), \{ dataScope,/);
  });
});
