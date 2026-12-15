// P-53, remate de §2.7 (Fable por delegación de Ignacio, 15 dic, noche): todo botón apagado lleva su causa debajo, y esa
// causa dice la condición real que lo apaga; «Marcar entregado» es el lleno B3; «Empezar uno aquí» es secundario con raya.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { signUpCause } from './accountCopy';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

/** El botón que lleva `label` y su prop `reason`, en el mismo elemento. */
function reasonOf(code: string, label: string): string | null {
  const at = code.indexOf(label);
  if (at < 0) return null;
  const start = code.lastIndexOf('<Button', at);
  const end = code.indexOf('/>', at);
  return /reason=\{([^}]*(?:\}[^}]*)*?)\}\s*$/m.exec(code.slice(start, end))?.[1] ?? null;
}

const CAUSES: Array<[file: string, label: string, condition: string, cause: string]> = [
  ['DeviceScreen.tsx', "'Entrar con mi cuenta'} onPress={() => void link()}", "email.trim() === '' || password === ''", "'Escribe tu correo y tu contraseña.'"],
  ['DeviceScreen.tsx', "'Crear cuenta y pedir acceso'} onPress={() => void register()}", 'signUpReady', 'signUpCause(name, email, password, repeat)'],
  ['NewClientSheet.tsx', "'Guardar clienta'}", '!draft.name.trim()', "'Escribe el nombre de la clienta.'"],
  ['MaxSecuritySheet.tsx', "'Activar' : 'Quitar la clave'}", 'ready', "'Escribe tu clave las dos veces.'"],
  ['DeliverySheets.tsx', 'equalizeLabel(chosen.length)}', 'chosen.length === 0', "'Elige al menos un día.'"],
];

describe('P-53 · remate de §2.7', () => {
  it('cada botón apagado del remate escribe su causa con la misma condición que lo apaga (caso negativo: sin reason)', () => {
    for (const [file, label, condition, cause] of CAUSES) {
      const reason = reasonOf(source(file), label);
      expect(reason, `${file}: ${label}`).not.toBeNull();
      expect(reason, file).toContain(condition);
      expect(reason, file).toContain(cause);
    }
    expect(reasonOf('<Button label="Guardar clienta" disabled />', 'Guardar clienta')).toBeNull();
  });

  it('«Crear cuenta y pedir acceso»: con un campo vacío, los cuatro; llenos y distintas, lo que dice su campo', () => {
    expect(signUpCause('', 'a@b.mx', 'x', 'x')).toBe('Llena los cuatro campos.');
    expect(signUpCause('Ana', 'a@b.mx', 'clave', '')).toBe('Llena los cuatro campos.');
    expect(signUpCause('Ana', 'a@b.mx', 'clave', 'otra')).toBe('No es igual a la contraseña.');
    expect(source('DeviceScreen.tsx')).toContain("'No es igual a la contraseña.'");
  });

  it('en la entrega, «Escribe quién recibió el ramo.» va debajo de «Confirmar entrega», no arriba', () => {
    const code = source('OrderOutcome.tsx');
    const hint = code.indexOf('nativeID={DELIVERY_HINT}');
    const button = code.lastIndexOf('label="Confirmar entrega" disabled={locked || missing !== null}');
    expect(button).toBeGreaterThan(0);
    expect(hint).toBeGreaterThan(button);
  });

  it('«Marcar entregado» es el lleno B3 y «Empezar uno aquí» el secundario con raya', () => {
    expect(source('OrderDetail.tsx')).toContain('<Button wrapLabel variant="filled" label={nextLabel}');
    expect(source('CatalogScreen.tsx')).toContain('<Button label="Empezar uno aquí" variant="ruled"');
    expect(source('CatalogScreen.tsx')).not.toContain('<TextAction label="Empezar uno aquí"');
  });

  it('la muestra del editor en la vitrina usa la regla del pie real: «Ganas» en salvia, no una etiqueta gris', () => {
    const vitrina = source('system/Vitrina.tsx');
    expect(vitrina).toContain('detail="Ganas $640.00" detailTone="salvia"');
    expect(vitrina).not.toContain('label="ganas $640.00"');
  });
});
