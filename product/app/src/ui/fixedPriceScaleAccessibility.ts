export function fixedPriceScaleAccessibilityValue(
  platform: string, min: number, max: number, value: number, format: (value: number) => string,
) {
  const text = format(value);
  // Android publishes an integer range. Keep the decimal as the spoken value.
  return platform === 'android'
    ? { min, max, now: Math.round(value), text }
    : { min: Number(format(min)), max: Number(format(max)), now: Number(text), text };
}
