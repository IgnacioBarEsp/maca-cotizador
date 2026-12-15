// Reglas de texto de Fable (lote 7, R2) sobre el código de los componentes:
// 1. Ningún texto se limita con `maxFontSizeMultiplier` (ni `cappedSize`) por debajo de 2, salvo la etiqueta de la barra,
//    que sí lleva tope, y el importe héroe: una cifra que no se puede partir (excepción medida, ver P-45). La etiqueta del
//    botón lleno llega a 32/38 a × 2 (1.88 y 1.73), no a 34/44 (P-53, ESPECIFICACION §2.7; QA #411, m1).
// 2. Ninguna palabra se parte a la fuerza («Restaur-ar», «Guardad-o»): sin `wordBreak`, `break-all` ni guiones automáticos;
//    el texto se envuelve por palabra. Las capturas de Edge lo comprueban en pantalla con `brokenWords`.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const here = join(__dirname);
const sources = readdirSync(here).filter((name) => name.endsWith('.tsx')).map((name) => ({ name, code: readFileSync(join(here, name), 'utf8') }));

/** Cada tope escrito: el archivo y el nombre o número que se usa como multiplicador. */
export function textCaps(code: string): string[] {
  const caps: string[] = [];
  for (const match of code.matchAll(/maxFontSizeMultiplier=\{([^}]+)\}/g)) caps.push((match[1] ?? '').trim());
  for (const match of code.matchAll(/cappedSize\(\s*[\d.]+\s*,\s*([^)]+)\)/g)) caps.push((match[1] ?? '').trim());
  return caps;
}

const ALLOWED: Record<string, string[]> = {
  'NavBar.tsx': ['NAV_LABEL_MAX_SCALE'],
  'AmountField.tsx': ['TITLE_MAX_SCALE'],
  // El número del día y su cuenta: siete columnas de 48 no dan para más; el lector dice el día completo.
  'CalendarPicker.tsx': ['1.3', '1'],
  'Vitrina.tsx': ['TITLE_MAX_SCALE'],
  'Button.tsx': ['BUTTON_LABEL_MAX_SCALE', 'BUTTON_LINE_MAX_SCALE'],
};

describe('reglas de texto de Fable (lote 7, R2)', () => {
  it('el detector encuentra los topes (caso positivo y negativo)', () => {
    expect(textCaps('<Text maxFontSizeMultiplier={1.2} style={{ fontSize: cappedSize(13, ONE) }} />')).toEqual(['1.2', 'ONE']);
    expect(textCaps('<Text maxFontSizeMultiplier={2} />')).toEqual(['2']);
    expect(textCaps('<Text style={t.body} />')).toEqual([]);
  });

  it('ningún texto lleva tope bajo 2 fuera de la barra y del importe héroe', () => {
    const wrong: string[] = [];
    for (const { name, code } of sources) {
      for (const cap of textCaps(code)) {
        const numeric = Number(cap);
        if (Number.isFinite(numeric) && numeric >= 2) continue;
        if (!(ALLOWED[name] ?? []).includes(cap)) wrong.push(`${name}: ${cap}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('nada parte palabras a la fuerza: sin wordBreak, break-all ni guiones automáticos', () => {
    const wrong = sources.filter(({ code }) => /wordBreak|word-break|break-all|overflowWrap|overflow-wrap|hyphens|adjustsFontSizeToFit/.test(code)).map(({ name }) => name);
    expect(wrong).toEqual([]);
  });
});
