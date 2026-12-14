import { color } from './theme';

/** The line under a B-R2 field: red with an error, ink with the focus (2 px), gray-blue at rest (3.14:1 on cream). */
export function fieldLineLook(focused: boolean, error: boolean): { borderBottomColor: string; borderBottomWidth: number; paddingBottom: number } {
  // The width grows by 1 px with the focus and the padding gives it back, so the text does not move.
  const width = focused ? 2 : 1;
  return { borderBottomColor: error ? color.danger : focused ? color.ink : color.fieldLine, borderBottomWidth: width, paddingBottom: 2 - width };
}
