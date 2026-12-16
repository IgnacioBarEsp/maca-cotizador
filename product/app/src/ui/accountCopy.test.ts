import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACCESS_HELP, limitsLine, rightsLine } from './accountCopy';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

describe('«Cuenta» dice lo que puede y lo que no (Orquestador M1, #292)', () => {
  it.each([
    [{ role: 'admin' as const, permissions: [] }, ''],
    [{ role: 'colaboradora' as const, permissions: [] }, 'Catálogo, precios y reglas, y pedidos y pagos los cambia una administradora.'],
    [{ role: 'colaboradora' as const, permissions: ['pedidos' as const] }, 'Catálogo, precios y reglas los cambia una administradora.'],
    [{ role: 'colaboradora' as const, permissions: ['catalogo' as const] }, 'Pedidos y pagos los cambia una administradora.'],
    [{ role: 'colaboradora' as const, permissions: ['catalogo' as const, 'pedidos' as const] }, 'Aprobar personas y cambiar permisos lo hace una administradora.'],
  ])('%o → %s', (rights, line) => {
    expect(limitsLine(rights)).toBe(line);
  });

  it('la línea de lo que puede sigue igual', () => {
    expect(rightsLine({ role: 'colaboradora', permissions: ['pedidos'] })).toBe('Colaboradora: cotiza, registra clientas y cambia pedidos y pagos.');
  });
});

// Que haya una tarea por pantalla, el aviso bajo su botón y el límite bajo lo que puede se prueba montado, en ajustesMounted.test.ts.
describe('«Iniciar sesión» y «Crear cuenta», una tarea por pantalla (Orquestador M2, #292)', () => {
  it('una sola línea de ayuda, la de la tarea abierta', () => {
    expect(ACCESS_HELP.crear).toBe('Una administradora aprueba tu cuenta y elige qué puedes cambiar.');
    expect(ACCESS_HELP.entrar('')).toMatch(/^Sin cuenta, lo que guardes se queda solo en este teléfono/);
    // P-40 ronda 2 (Gemini M-2): the data in her words, without «cambio».
    expect(ACCESS_HELP.entrar('1 clienta')).toBe('En este teléfono, sin cuenta: 1 clienta.');
    expect(ACCESS_HELP.entrar('2 cotizaciones y 1 clienta')).not.toMatch(/cambio/);
  });

  it('el formulario guarda su altura mayor: volver a «Iniciar sesión» no acorta la página ni mueve el título (ronda 3)', () => {
    const device = source('DeviceScreen.tsx');
    expect(device).toContain('<View style={[styles.form, { minHeight: formHeight }]}');
    expect(device).toContain('setFormHeight((known) => Math.max(known, tall))');
    expect(device).toMatch(/if \(!formOpen\) setFormHeight\(0\);/);
  });
});

describe('detalles de diseño (Orquestador m3, m4, #292)', () => {
  // P-53, tarea 3.6, sustituye a P-21: el contorno ya no existe; el apagado del lleno y del secundario es el del botón del
  // sistema, relleno tonal sin opacidad (B3), y el kit les pasa su causa.
  it('un botón apagado se lee: relleno tonal pleno, sin desvanecer, con su causa', () => {
    const kit = source('kit.tsx');
    expect(kit).not.toMatch(/OUTLINE_DISABLED|variant === 'outline'|outline: \{/);
    expect(kit).toMatch(/<SystemButton label=\{label\} onPress=\{onPress\} level=\{variant === 'filled' \? 'primario' : 'secundario'\} disabled=\{disabled\}\s*reason=\{reason\} busy=\{busy\} busyLabel=\{label\}/);
    expect(kit).toContain("disabled && !solidDisabled && styles.disabled");
  });

  it('los interruptores miden 48 px o más', () => {
    expect(source('kit.tsx')).toMatch(/^\s*toggle: \{[^}]*minHeight: TARGET/m);
    expect(source('theme.ts')).toContain('export const TARGET = 48;');
  });
});
