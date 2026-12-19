import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Regresión: un hook después de un return temprano rompe la web con «Rendered more hooks» (React #310)
// cuando la sesión pasa de cargando a lista. Las pruebas montadas empiezan con la sesión lista y no lo ven.
describe('ConnectedQuote117: orden de hooks', () => {
  it('no llama hooks después del primer return temprano del componente', () => {
    const source = readFileSync(fileURLToPath(new URL('./ConnectedQuote117.tsx', import.meta.url)), 'utf8');
    const lines = source.split('\n');
    const start = lines.findIndex(line => /^export (default )?function ConnectedQuote117\b/.test(line));
    expect(start).toBeGreaterThanOrEqual(0);
    const end = lines.findIndex((line, index) => index > start && line.startsWith('}'));
    const body = lines.slice(start + 1, end);
    const firstReturn = body.findIndex(line => /^ {2}(if \(.*\) return\b|return\b)/.test(line));
    expect(firstReturn).toBeGreaterThan(0);
    const lateHooks = body
      .slice(firstReturn)
      .map((line, index) => ({ line, at: start + 2 + firstReturn + index }))
      .filter(({ line }) => /^ {2}(const|let) [^=]+= use[A-Z]\w*\(|^ {2}use[A-Z]\w*\(/.test(line));
    expect(lateHooks).toEqual([]);
  });
});
