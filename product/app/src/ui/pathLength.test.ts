import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pathLength } from './pathLength';

const orderKit = readFileSync(join(__dirname, 'OrderKit.tsx'), 'utf8');

describe('largo del trazo de los dibujos de la casa (#208, D9)', () => {
  it('mide rectas, curvas y subtrazos cerrados', () => {
    expect(pathLength('M 0,0 H 10 V 10 H 0 Z')).toBeCloseTo(40, 6);
    expect(pathLength('M 0,0 L 3,4 M 10,10 L 10,15')).toBeCloseTo(10, 6);
    expect(pathLength('M 0,0 C 0,0 10,0 10,0')).toBeCloseTo(10, 3);
    expect(pathLength('M 0,0 Q 5,0 10,0')).toBeCloseTo(10, 3);
    expect(pathLength('M 0,0 C 0,10 10,10 10,0 S 20,-10 20,0')).toBeCloseTo(2 * pathLength('M 0,0 C 0,10 10,10 10,0'), 3);
  });

  it('mide una curva de verdad: el cuarto de círculo de radio 100 mide π·100/2', () => {
    const c = 0.5522847498 * 100;
    expect(pathLength(`M 100,0 C 100,${c} ${c},100 0,100`)).toBeCloseTo(Math.PI * 50, 1);
  });

  it('rechaza un comando que la casa no usa', () => {
    expect(() => pathLength('M 0,0 A 5,5 0 0 1 10,0')).toThrow(/comando/);
  });

  it('el moño es el rediseñado, con nudo, lazos y colas, y se dibuja con su largo real', () => {
    const bow = /\bbow: '([^']+)'/.exec(orderKit)?.[1] ?? '';
    expect(bow.startsWith('M 29.6,24.2 Q 32,22.8 34.4,24.2')).toBe(true);
    expect(bow.match(/M /g)).toHaveLength(7);
    const length = pathLength(bow);
    // The same total the chosen prototype gets from getTotalLength(), so drawing it in ends with the bow complete.
    expect(length).toBeCloseTo(282.56, 1);
    expect(orderKit).not.toMatch(/\b170\b/);
    expect(orderKit).toContain('strokeDasharray={[length, length]}');
    expect(orderKit).toContain('Math.ceil(pathLength(d))');
  });
});
