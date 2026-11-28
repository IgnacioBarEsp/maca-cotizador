import { expect, it } from 'vitest';
import { textInputTarget } from './theme';

it('mantiene un mínimo tocable de 48 en los campos de edición del kit', () => {
  expect(textInputTarget.minHeight).toBeGreaterThanOrEqual(48);
});
