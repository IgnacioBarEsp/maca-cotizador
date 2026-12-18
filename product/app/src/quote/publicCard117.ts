import { IMAGE_MAX_BYTES, base64Bytes, sniffType } from '../catalog/images';

export interface Card117 {
  folio: string | null;
  expiry: string;
  percent: number;
  terms: string;
  how: 'En el mensaje' | 'En la tarjeta' | 'No incluir';
  options: readonly {
    name: string;
    size: string;
    description: string;
    priceCents: number;
    depositCents: number;
    image: string | null;
  }[];
}

const INVALID_IMAGE117 = Symbol('invalid-image');
type InvalidImage117 = typeof INVALID_IMAGE117;

function isoParts117(iso: string): readonly [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match === null) return null;
  const year = Number(match[1] ?? '');
  const month = Number(match[2] ?? '');
  const day = Number(match[3] ?? '');
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  return [year, month, day];
}

function daysInMonth117(year: number, month: number): number {
  if (month === 2) {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

function isCalendarDate117(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const parts = isoParts117(value);
  if (parts === null) return false;
  const [year, month, day] = parts;
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth117(year, month);
}

function isFolio117(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 4 &&
    value.length <= 32 &&
    /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(value)
  );
}

function normaliseImage117(value: unknown): string | null | InvalidImage117 {
  if (value === null) return null;
  if (typeof value !== 'string') return INVALID_IMAGE117;
  const m = /^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!m || m[0] !== value) return INVALID_IMAGE117;
  const [, kind, payload] = m;
  if (!kind || !payload) return INVALID_IMAGE117;
  if (payload.length % 4 !== 0 || base64Bytes(payload) > IMAGE_MAX_BYTES) return INVALID_IMAGE117;
  if (sniffType(payload) !== `image/${kind}`) return INVALID_IMAGE117;
  return value;
}

export function money117(cents: number): string {
  return (
    '$' +
    (cents / 100).toLocaleString('es-MX', {
      minimumFractionDigits: cents % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

export function date117(iso: string): string {
  const parts = isoParts117(iso);
  if (parts === null) return iso;
  const [year, month, day] = parts;
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function makeCard117(
  input: Omit<Card117, 'options'> & {
    options: readonly Omit<Card117['options'][number], 'depositCents'>[];
  },
): Card117 | null {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return null;

  let folio: string | null;
  if (input.folio === null) {
    folio = null;
  } else if (isFolio117(input.folio)) {
    folio = input.folio;
  } else {
    return null;
  }

  if (!isCalendarDate117(input.expiry)) return null;
  if (
    typeof input.percent !== 'number' ||
    !Number.isInteger(input.percent) ||
    input.percent < 0 ||
    input.percent > 100
  ) {
    return null;
  }
  if (typeof input.terms !== 'string') return null;
  if (
    input.how !== 'En el mensaje' &&
    input.how !== 'En la tarjeta' &&
    input.how !== 'No incluir'
  ) {
    return null;
  }
  if (!Array.isArray(input.options) || input.options.length < 1 || input.options.length > 2) {
    return null;
  }

  const options: Card117['options'][number][] = [];

  for (const raw of input.options) {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (
      typeof raw.name !== 'string' ||
      typeof raw.size !== 'string' ||
      typeof raw.description !== 'string'
    ) {
      return null;
    }
    if (
      typeof raw.priceCents !== 'number' ||
      !Number.isSafeInteger(raw.priceCents) ||
      raw.priceCents <= 0
    ) {
      return null;
    }

    const image = normaliseImage117(raw.image);
    if (image === INVALID_IMAGE117) return null;

    const depositCents = Number(
      (BigInt(raw.priceCents) * BigInt(input.percent) + 50n) / 100n,
    );
    if (!Number.isSafeInteger(depositCents) || depositCents < 0) return null;

    const name = raw.name.trim() === '' ? 'Ramo a medida' : raw.name;

    options.push({
      name,
      size: raw.size,
      description: raw.description,
      priceCents: raw.priceCents,
      depositCents,
      image,
    });
  }

  const card: Card117 = {
    folio,
    expiry: input.expiry,
    percent: input.percent,
    terms: input.terms,
    how: input.how,
    options,
  };
  return card;
}

export function publicText117(card: Card117): string {
  const blocks: string[] = ['MACA · Cotización'];

  if (card.folio !== null && card.folio !== '') blocks.push('Folio ' + card.folio);

  const multiple = card.options.length > 1;
  card.options.forEach((option, index) => {
    const title = [option.name.trim(), option.size.trim()]
      .filter((part) => part.length > 0)
      .join(' · ');
    let block = (multiple ? `Opción ${index + 1} · ` : '') + title;
    const description = option.description.trim();
    if (description !== '') block += '\n' + description;
    block += '\n' + money117(option.priceCents) + ' · Anticipo ' + money117(option.depositCents);
    blocks.push(block);
  });

  blocks.push('Válida hasta el ' + date117(card.expiry));

  if (card.how === 'En la tarjeta') blocks.push(card.terms.trim());

  return blocks.filter((block) => block.length > 0).join('\n\n');
}

export function caption117(card: Card117): string {
  const blocks: string[] = [];

  if (card.folio !== null && card.folio !== '') blocks.push('Folio ' + card.folio);

  if (card.how === 'En el mensaje') {
    blocks.push('Cómo comprar\n' + card.terms.trim());
  }

  return blocks.join('\n\n');
}
