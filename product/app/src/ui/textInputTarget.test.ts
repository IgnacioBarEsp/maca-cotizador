import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { textInputTarget } from './theme';

it('mantiene un mínimo tocable de 48 en los campos de edición del kit', () => {
  expect(textInputTarget.minHeight).toBeGreaterThanOrEqual(48);
});

it.each(['input', 'stepValue', 'searchInput'])('aplica el mínimo al estilo editable %s', (name) => {
  const kitSource = readFileSync(join(__dirname, 'kit.tsx'), 'utf8');
  const style = new RegExp(`^\\s*${name}:\\s*\\{([^}]*)\\}`, 'm').exec(kitSource)?.[1];
  expect(style).toContain('...textInputTarget');
  expect(style).not.toMatch(/\b(?:height|minHeight)\s*:/);
});
