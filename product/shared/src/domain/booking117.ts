import type { Fields } from '../protocol/types';
import type { Origin117 } from './paired-quote117';
import { readSentFields117 } from './sent-fields117';
import { editorPrice117 } from './editor-price117';
import { readBooking117 } from './booking-fields117';
import { extrasCents545 } from './additions117';

const DEFAULT_NAME117 = 'Ramo a medida';
const DEFAULT_CHANNEL117 = 'WhatsApp';

type AgreedOrder117 = {
  snapshot: Fields;
  folio: string | null;
  version: string;
  option: string;
  answeredAt: string;
  name: string;
  size: string;
  job: string;
  channel: string;
  photoKey: string | null;
  percent: number;
};

const text117 = (value: unknown, fallback: string): string =>
  typeof value === 'string' && value.length > 0 ? value : fallback;

export function agreedOrder117(fields: Fields, owner: Origin117): AgreedOrder117 | null {
  const sent = readSentFields117(fields, owner);
  if (!sent) return null;

  const { pair, answer, confirmation } = sent;
  if (!answer || answer.kind !== 'accepted') return null;
  if (answer.version !== confirmation.version) return null;

  const option = answer.option;
  const part = pair.parts.find((p) => p.id === option);
  if (!part) return null;

  const selection = confirmation.options.find((o) => o.option === option);
  if (!selection) return null;

  const rawLines = part.recipe.rows.map((r) => r.line);
  const price = editorPrice117(
    rawLines,
    pair.factors,
    pair.budget,
    part.intent,
    part.status,
  );
  if (!price || !price.canAccept || typeof price.priceCents !== 'number') return null;

  const name =
    pair.details?.names.find((n) => n.option === part.id)?.name || DEFAULT_NAME117;

  const strippedLines = rawLines.map((line) => {
    const { note: _note, presentationMissing: _presentationMissing, ...rest } = line;
    void _note;
    void _presentationMissing;
    return rest;
  });

  const photoKey =
    typeof part.photoKey === 'string' && part.photoKey.length > 0 ? part.photoKey : null;

  const snapshot: Fields = {
    description: name,
    lines: JSON.stringify(strippedLines),
    clientId: typeof fields.clientId === 'string' ? fields.clientId : null,
    modelId: part.model,
    variantId: part.size,
    imageKeys: JSON.stringify(photoKey ? [photoKey] : []),
    imageNotes: '{}',
    itemsCents: price.priceCents,
  };

  return {
    snapshot,
    folio: confirmation.folio,
    version: confirmation.version,
    option,
    answeredAt: answer.at,
    name,
    size: selection.size,
    job: typeof pair.details?.job === 'string' ? pair.details.job : '',
    channel: text117(pair.details?.channel, DEFAULT_CHANNEL117),
    photoKey,
    percent: confirmation.percent,
  };
}

export function matchesAgreed117(
  order: Fields,
  agreed: NonNullable<ReturnType<typeof agreedOrder117>>,
): boolean {
  const booking = readBooking117(order.booking117);
  if (!booking) return false;
  if (order.origin !== 'propio') return false;

  if (
    booking.version !== agreed.version ||
    booking.option !== agreed.option ||
    booking.answeredAt !== agreed.answeredAt
  ) {
    return false;
  }

  const extraExtras = booking.extras;
  let expectedItemsCents: number | undefined;
  if (extraExtras !== undefined) {
    const originalItemsCents = (agreed.snapshot as Record<string, unknown>).itemsCents;
    if (
      typeof originalItemsCents !== 'number' ||
      !Number.isSafeInteger(originalItemsCents) ||
      originalItemsCents < 0
    ) {
      return false;
    }
    const additionalCents = extrasCents545(extraExtras, originalItemsCents);
    if (!Number.isSafeInteger(additionalCents) || additionalCents < 0) {
      return false;
    }
    const sum = originalItemsCents + additionalCents;
    if (!Number.isSafeInteger(sum) || sum < 0) {
      return false;
    }
    expectedItemsCents = sum;
  }

  if (
    Object.entries(agreed.snapshot).some(([key, value]) => {
      if (key === 'itemsCents' && extraExtras !== undefined) {
        return (order as Record<string, unknown>).itemsCents !== expectedItemsCents;
      }
      return ((order as Record<string, unknown>)[key] ?? null) !== value;
    })
  ) return false;

  if (agreed.folio !== null && order.folio !== agreed.folio) {
    return false;
  }

  return true;
}
