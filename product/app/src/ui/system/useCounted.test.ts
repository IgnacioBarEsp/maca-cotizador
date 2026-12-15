import { describe, expect, it } from 'vitest';
import { countedAt } from './useCounted';

describe('precio que cuenta (#416, 5.4)', () => {
  it('sale de la cifra anterior, avanza sin pasarse y termina exacto', () => {
    expect(countedAt(54000, 78000, 0, 200)).toBe(54000);
    const middle = countedAt(54000, 78000, 100, 200);
    expect(middle).toBeGreaterThan(54000);
    expect(middle).toBeLessThan(78000);
    expect(Number.isInteger(middle)).toBe(true);
    expect(countedAt(54000, 78000, 200, 200)).toBe(78000);
    expect(countedAt(78000, 54000, 999, 200)).toBe(54000);
  });
});
