import { describe, expect, it } from 'vitest';
import { beyondPreview, previewRows } from './longList';

describe('D11', () => {
  it.each([3, 4, 5, 9, 10])('mantiene las primeras filas y deja desplegar las %i en orden', (size) => {
    const rows = Array.from({ length: size }, (_, index) => ({ id: String(index) }));
    expect(previewRows(rows, false)).toEqual({ rows: size > 4 ? rows.slice(0, 3) : rows, collapsed: size > 4 });
    expect(previewRows(rows, true)).toEqual({ rows, collapsed: false });
    expect(beyondPreview(rows, rows.at(-1)!.id)).toBe(size > 4);
    expect(beyondPreview(rows, '0')).toBe(false);
    expect(beyondPreview(rows, 'missing')).toBe(false);
  });
});
