// QA #410, m1 (P-53): Libre Franklin no trae cifras tabulares (`tnum`), así que `tabular-nums` en la sans no hace nada y
// las cifras de una columna o que cambian en vivo bailan. Las cifras solas, en columna o en vivo van en Caslon tabular:
// `t.money` lleva la serif, y ninguna pieza lo pone antes de otro estilo de letra que le quite la familia. Los estilos
// propios de las pantallas viejas no piden `tabular-nums` con una familia sans.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

/** `t.money` seguido, en el mismo arreglo de estilos, de otro estilo de letra (`t.algo`), que pondría su familia encima. */
function moneyOverridden(text: string): string[] {
  return [...text.matchAll(/\[[^\]]*\bt\.money\b[^\]]*\]/g)]
    .map((match) => match[0])
    .filter((styles) => /\bt\.money\b[^\]]*\bt\.(?!money\b)\w+/.test(styles));
}

/**
 * `t.money` en un `<Text>` que es una frase (QA #410 R2, M1): su contenido no es una sola expresión (`{deposit.amount}`)
 * sino texto propio, una plantilla o un `<Text>` anidado. Toda la frase pasaría a Caslon; el importe va en su propio
 * `<Text>` (`Amount`, `AmountText`).
 */
function moneyOnPhrase(text: string): string[] {
  return [...text.matchAll(/<Text\b[^>]*\bstyle=\{\[[^\]]*\bt\.money\b[^\]]*\]\}[^>]*>([\s\S]*?)<\/Text>/g)]
    .filter((match) => !/^\s*\{[\w.?!]+\}\s*$/.test(match[1] ?? ''))
    .map((match) => match[0].replace(/\s+/g, ' ').slice(0, 160));
}

/** Un objeto de estilo de una línea que pide `tabular-nums` con una familia sans de la app. */
function sansTabular(text: string): string[] {
  return text.split('\n').filter((line) => /tabular-nums/.test(line) && /fontFamily:\s*fontAssets\.sans\w*/.test(line));
}

describe('Cifras tabulares solo en la serif (P-53, QA #410 m1)', () => {
  const files = sources(ROOT);

  it('ninguna pieza pone otro estilo de letra después de `t.money`', () => {
    const found = files.flatMap((file) => moneyOverridden(readFileSync(file, 'utf8')).map((hit) => `${file.slice(ROOT.length + 1)}: ${hit}`));
    expect(found).toEqual([]);
  });

  it('`t.money` va solo en el `<Text>` de la cifra, nunca en una frase (QA #410 R2, M1)', () => {
    const found = files.flatMap((file) => moneyOnPhrase(readFileSync(file, 'utf8')).map((hit) => `${file.slice(ROOT.length + 1)}: ${hit}`));
    expect(found).toEqual([]);
  });

  it('ningún estilo propio pide `tabular-nums` en Libre Franklin (la hora de la agenda va en Caslon)', () => {
    const found = files.flatMap((file) => sansTabular(readFileSync(file, 'utf8')).map((hit) => `${file.slice(ROOT.length + 1)}: ${hit.trim()}`));
    expect(found).toEqual([]);
    expect(readFileSync(join(ROOT, 'OrdersScreen.tsx'), 'utf8')).toMatch(/agendaTime: \{[^}]*fontFamily: fontAssets\.serif[^}]*tabular-nums/);
  });

  it('casos negativos: las dos búsquedas ven la regresión', () => {
    expect(moneyOverridden('<Text style={[t.money, t.meta, { color }]}>')).toHaveLength(1);
    expect(moneyOverridden('<Text style={[t.rowTitle, t.money, styles.figure]}>')).toEqual([]);
    // La regresión de R2: `t.money` al final de los estilos de una frase.
    expect(moneyOnPhrase('<Text testID="linea-anticipo" style={[t.body, t.money, { color: c.meta }]}>\n  {`Anticipo (${p} %): `}<Text>{amount}</Text>\n</Text>')).toHaveLength(1);
    expect(moneyOnPhrase('<Text style={[t.meta, t.money, { color }]}>{note}</Text>')).toEqual([]);
    expect(moneyOnPhrase('<Text style={[t.meta, t.money, { color }]}>Falta {figure}</Text>')).toHaveLength(1);
    expect(moneyOnPhrase('<Text style={[t.money, { color: c.figure }]}>{children}</Text>')).toEqual([]);
    expect(sansTabular("  agendaTime: { fontFamily: fontAssets.sansSemibold, fontVariant: ['tabular-nums'] },")).toHaveLength(1);
  });
});
