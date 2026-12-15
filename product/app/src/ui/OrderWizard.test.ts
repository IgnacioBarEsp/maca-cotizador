// Revisión Astra, M13: el costo del envío toma el formato único al salir del campo, como el importe recibido.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const wizard = readFileSync(join(__dirname, 'OrderWizard.tsx'), 'utf8');

describe('costo del envío al salir del campo (M13)', () => {
  it('el campo «Costo del envío» da formato con amountOnBlur al salir', () => {
    const field = /<OrderWrite plainLabel label="Costo del envío"[\s\S]*?\/>/.exec(wizard)?.[0] ?? '';
    expect(field).not.toBe('');
    expect(field).toMatch(/onBlur=\{\(\) => \{ if \(amountOnBlur\(shipping\) !== shipping\) setShipping\(amountOnBlur\(shipping\)\); \}\}/);
  });
});
