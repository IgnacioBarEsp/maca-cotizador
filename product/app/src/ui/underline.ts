/** One native underline segment: where it starts, how wide it is and its top, in the text's own box. */
export type UnderlineLine = { x: number; top: number; width: number };

/**
 * Where the native underline goes on each line of an edited-in-place value: 3 px under the baseline (A-07, D5 of #208).
 * Android and iOS ignore `textDecorationColor` (M1 of the #208 review), so native draws the 1 px `clientEditable` line
 * itself. The line height's extra leading is split above and below the glyphs, so the baseline sits at
 * `y + (height + ascender − descender) / 2`.
 */
export function underlineLines(lines: readonly { x: number; y: number; width: number; height: number; ascender: number; descender: number }[]): UnderlineLine[] {
  return lines.map(({ x, y, width, height, ascender, descender }) => ({
    x, width, top: Math.round(y + (height + ascender - Math.abs(descender)) / 2 + 3),
  }));
}
