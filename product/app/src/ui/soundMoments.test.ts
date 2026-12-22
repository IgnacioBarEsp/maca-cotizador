import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = (dir: string, file: string) => readFileSync(join(__dirname, dir, file), 'utf8');
const sourceFiles = (dir: string) => readdirSync(join(__dirname, dir)).filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'));

describe('momentos con sonido (#116)', () => {
  it('suenan los logros elegidos y la campana de Avisos una vez al entrar con avisos (#651, P-134)', () => {
    const calls = ['.', '../shell'].flatMap((dir) => sourceFiles(dir).flatMap((file) =>
      [...source(dir, file).matchAll(/playSound\(([^)]*)\)/g)].map((match) => `${file}: ${match[1]}`)));
    expect(calls.sort()).toEqual([
      "CatalogScreen.tsx: 'petalo'",
      "DeliverScreen.tsx: 'agua'",
      "Notices117.web.tsx: 'petalo'",
      "OrderPayments.tsx: cue",
      "Preferences117.web.tsx: 'agua'",
      "QuoteShareScreen.tsx: 'firma'",
      "ReserveSteps.tsx: 'liston'",
      "SalePickScreen.tsx: 'petalo'",
      "StoreSale.tsx: 'liston'",
    ]);
    expect(source('.', 'Notices117.web.tsx').match(/playSound\(/g)).toHaveLength(1);
  });

  it('cada logro suena junto a la vibración de éxito que ya tenía', () => {
    expect(source('.', 'ReserveSteps.tsx')).toMatch(/successHaptic\(\);\n\s+playSound\('liston'\);/);
    expect(source('.', 'StoreSale.tsx')).toMatch(/successHaptic\(\);\n\s+playSound\('liston'\);/);
    expect(source('.', 'DeliverScreen.tsx')).toMatch(/successHaptic\(\);\n\s+playSound\('agua'\);/);
    expect(source('.', 'OrderPayments.tsx')).toMatch(/successHaptic\(\);\n\s+if \(cue\) playSound\(cue\);/);
    const share = source('.', 'QuoteShareScreen.tsx');
    expect(share).toMatch(/successHaptic\(\);\n\s+playSound\('firma'\);/);
    // The return of the share sheet tells nothing, so the pluck belongs to «Ya la mandé» alone, once it is written (P-06).
    expect(share.match(/playSound\(/g)).toHaveLength(1);
    expect(share).toMatch(/const sentElsewhere = [\s\S]*?changeStatus\('enviada', \{ at \}\)\) return;[^}]*successHaptic\(\);\n\s+playSound\('firma'\);/);
    expect(share.match(/successHaptic\(\)/g)).toHaveLength(2); // The other one is «Ya aceptó».
  });

  it('el pago elige moneda o monedas y la anulación no suena', () => {
    const payments = source('.', 'OrderPayments.tsx');
    expect(payments).toMatch(/savePayment\(deps, order\.id, \{[^}]*\}, undefined,\s+reviewedBalance \?\? \(excess > 0n \? balance : undefined\)\)\), paymentCue\(balance, cents\)\);/);
    expect(payments).toMatch(/run\(\(\) => api\.change\(\(deps\) => reversePayment\(deps, payment\)\)\)\}/);
  });

  it('tocar un ramo suena antes de abrirlo, sin vibrar', () => {
    expect(source('.', 'CatalogScreen.tsx')).toMatch(/onPress=\{\(\) => \{ playSound\('petalo'\); openRamo\(item\.id\); \}\}/);
    // «Venta en tienda» usa la misma cuadrícula y suena igual.
    expect(source('.', 'SalePickScreen.tsx')).toMatch(/onPress=\{\(\) => \{ playSound\('petalo'\); onPick\(model\); \}\}/);
  });
});
