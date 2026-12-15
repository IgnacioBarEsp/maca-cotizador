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

  it('la pantalla muestra el límite debajo de lo que puede', () => {
    expect(source('DeviceScreen.tsx')).toMatch(/rightsLine\(api\.account\)\}<\/Body>\}\s*\{api\.account && limitsLine\(api\.account\) !== '' && <Body>\{limitsLine\(api\.account\)\}<\/Body>\}/);
  });
});

describe('«Iniciar sesión» y «Crear cuenta», una tarea por pantalla (Orquestador M2, #292)', () => {
  const device = source('DeviceScreen.tsx');

  it('una sola línea de ayuda, la de la tarea abierta', () => {
    expect(device).not.toContain('<Notice tone="warn">Todavía no entras con tu cuenta');
    expect(device).toContain("{!linked && !prompt && <Body muted>{mode === 'crear' ? ACCESS_HELP.crear : ACCESS_HELP.entrar(localWork)}</Body>}");
    // Ronda 3: two lines at 360 px, and no «Sin cuenta» heading above the switch.
    expect(ACCESS_HELP.crear).toBe('Una administradora aprueba tu cuenta y elige qué puedes cambiar.');
    expect(device).not.toContain('<Heading>Sin cuenta</Heading>');
    expect(device.match(/ACCESS_HELP\.crear/g)).toHaveLength(1);
    expect(ACCESS_HELP.entrar('')).toMatch(/^Sin cuenta, lo que guardes se queda solo en este teléfono/);
    // P-40 ronda 2 (Gemini M-2): the data in her words, without «cambio».
    expect(ACCESS_HELP.entrar('1 clienta')).toBe('En este teléfono, sin cuenta: 1 clienta.');
    expect(ACCESS_HELP.entrar('2 cotizaciones y 1 clienta')).not.toMatch(/cambio/);
  });

  it('con un formulario abierto no aparecen «Personas» ni «Borrar mi cuenta»; el guardado vive en su propia vista (#174)', () => {
    expect(device).toContain('const formOpen = showSignIn || showSignUp;');
    expect(device).not.toContain('<Heading>Este teléfono</Heading>');
    expect(device).toMatch(/\{savingView && \(\s*<View style=\{styles\.section\}>\s*<Text style=\{\[type\.strong, saving\.tone === 'warn' && styles\.warn\]\}/);
    expect(device).toContain("{isAdmin && !prompt && !formOpen && (");
    expect(device).toMatch(/\{accountView && linked && !prompt && !formOpen && \(\s*<View style=\{\[styles\.section, styles\.apart\]\}>\s*<Heading>Borrar mi cuenta<\/Heading>/);
  });

  it('el aviso va debajo del botón que lo produjo, no arriba', () => {
    expect(device).toContain('{!(accountView && formOpen) && showMessage && <Notice tone="error">{api.message}</Notice>}');
    for (const button of ["'Entrar con mi cuenta'} onPress", "'Crear cuenta y pedir acceso'} onPress"]) {
      const at = device.indexOf(button);
      const after = device.slice(at, at + 500);
      // P-40: «Entrar con mi cuenta» sits in the View that anchors its window; the notices still follow it.
      expect(after).toMatch(/\/>\s*(?:<\/View>\s*)?\{showMessage && <Notice tone="error">\{api\.message\}<\/Notice>\}\s*\{api\.accountNote !== '' && <Notice>\{api\.accountNote\}<\/Notice>\}/);
    }
    // After sending the request she stays on «Crear cuenta», so «Listo…» sits under the button that sent it.
    expect(device).not.toContain("setMode('entrar');");
  });

  it('la cabecera es opaca y lo que se desplaza queda recortado debajo de ella (ronda 3)', () => {
    expect(device).toContain('header: { backgroundColor: color.cream, zIndex: 2 },');
    expect(device).toContain("body: { flex: 1, overflow: 'hidden', zIndex: 0 },");
    expect(device).toMatch(/<View style=\{styles\.header\}>\s*<BackBar label="Ajustes" onPress=\{onDone\} \/>\s*<\/View>\s*\{\/\*[^*]*\*\/\}\s*<View style=\{styles\.body\}>\s*<Screen>/);
  });

  it('el formulario guarda su altura mayor: volver a «Iniciar sesión» no acorta la página ni mueve el título (ronda 3)', () => {
    expect(device).toMatch(/\{formOpen && \(\s*<View style=\{\[styles\.account, \{ minHeight: formHeight \}\]\}/);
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

  it('«Correo sin confirmar» es un aviso antes de «Aprobar»', () => {
    const people = source('PeopleSection.tsx');
    expect(people).toContain('{!entry.emailVerified && <Notice tone="warn">{PEOPLE_COPY.unverified}</Notice>}');
    expect(people.indexOf('PEOPLE_COPY.unverified}</Notice>')).toBeLessThan(people.indexOf('label={`${PEOPLE_COPY.approve} a'));
  });
});
