import { extrasCents545 } from '../../../shared/src/domain/additions117';
import type { Extra545 } from '../../../shared/src/domain/additions117';

export function splitItems545(
  itemsCents: number,
  description: string,
  size: string,
  extras: readonly Extra545[],
): { label: string; price: number; kind: 'original' | 'same' | 'model' | 'detail'; free: boolean }[] {
  if (!Number.isSafeInteger(itemsCents) || itemsCents < 0) {
    throw new Error('Invalid items total');
  }

  const extrasOnly = extrasCents545(extras, 0);
  if (!Number.isSafeInteger(extrasOnly) || extrasOnly < 0) {
    throw new Error('Invalid extras total');
  }

  let sameCount = 0;
  for (const extra of extras) {
    if (extra.kind === 'same') {
      sameCount += 1;
    }
  }

  const remaining = itemsCents - extrasOnly;
  if (!Number.isSafeInteger(remaining)) {
    throw new Error('Invalid remaining total');
  }

  const base = remaining / (1 + sameCount);
  if (!Number.isSafeInteger(base) || base < 0) {
    throw new Error('Invalid base');
  }

  const trimmedDescription = description.trim();
  const originalName = trimmedDescription.length > 0 ? trimmedDescription : 'Ramo a medida';
  const originalLabel = [originalName, size].filter(Boolean).join(' · ');

  const lines: { label: string; price: number; kind: 'original' | 'same' | 'model' | 'detail'; free: boolean }[] = [
    { label: originalLabel, price: base, kind: 'original', free: false },
  ];

  for (const extra of extras) {
    if (extra.kind === 'same') {
      lines.push({ label: originalLabel, price: base, kind: 'same', free: false });
      continue;
    }

    if (extra.kind === 'model') {
      if (!Number.isSafeInteger(extra.price) || extra.price < 0) {
        throw new Error('Invalid model price');
      }
      lines.push({
        label: [extra.name, extra.size].filter(Boolean).join(' · '),
        price: extra.price,
        kind: 'model',
        free: false,
      });
      continue;
    }

    const extended = extra.qty * extra.price;
    if (!Number.isSafeInteger(extended) || extended < 0) {
      throw new Error('Invalid detail price');
    }
    lines.push({
      label: `${extra.qty} × ${extra.name}`,
      price: extended,
      kind: 'detail',
      free: extra.free,
    });
  }

  return lines;
}
