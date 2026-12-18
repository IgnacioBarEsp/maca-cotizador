import type { Extra545 } from './additions117';
import { normalizeExtras545 } from './additions117';

export type Booking117 = {
  version: string;
  option: string;
  answeredAt: string;
  job: string;
  buyer: string;
  channel: 'WhatsApp' | 'Instagram' | 'Mostrador' | 'Teléfono';
  zone: string;
  shift: string;
  driver: string;
  surprise: boolean;
  paidAt: string | null;
  reason: string;
  receivedBy?: string;
  extras?: Extra545[];
};

const CONTROL_RE = /[\u0000-\u001F\u007F-\u009F]/;
const UTC_INSTANT_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z$/;

const MAX_VERSION = 96;
const MAX_OPTION = 128;
const MAX_JOB = 60;
const MIN_BUYER = 1;
const MAX_BUYER = 120;
const MAX_TEXT = 120;
const MAX_REASON = 200;

function cleanText(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  if (CONTROL_RE.test(raw)) {
    return null;
  }
  const trimmed = raw.trim();
  if (CONTROL_RE.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function boundedText(raw: unknown, min: number, max: number): string | null {
  const value = cleanText(raw);
  if (value === null) {
    return null;
  }
  if (value.length < min || value.length > max) {
    return null;
  }
  return value;
}

function isUtcInstant(value: string): boolean {
  const match = UTC_INSTANT_RE.exec(value);
  if (match === null) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  if (month < 1 || month > 12) {
    return false;
  }
  if (hour < 0 || hour > 23) {
    return false;
  }
  if (minute < 0 || minute > 59) {
    return false;
  }
  if (second < 0 || second > 59) {
    return false;
  }

  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const monthDays = [
    31,
    leap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  const maxDay = monthDays[month - 1];
  if (maxDay === undefined || day < 1 || day > maxDay) {
    return false;
  }

  return true;
}

function isChannel(value: unknown): value is Booking117['channel'] {
  return (
    value === 'WhatsApp' ||
    value === 'Instagram' ||
    value === 'Mostrador' ||
    value === 'Teléfono'
  );
}

function normalizeBooking117(raw: unknown): Booking117 | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;

  const version = boundedText(record.version, 1, MAX_VERSION);
  if (version === null) {
    return null;
  }

  const option = boundedText(record.option, 1, MAX_OPTION);
  if (option === null) {
    return null;
  }

  const answeredAt = cleanText(record.answeredAt);
  if (answeredAt === null || !isUtcInstant(answeredAt)) {
    return null;
  }

  const job = boundedText(record.job, 0, MAX_JOB);
  if (job === null) {
    return null;
  }

  const buyer = boundedText(record.buyer, MIN_BUYER, MAX_BUYER);
  if (buyer === null) {
    return null;
  }

  const channel = record.channel;
  if (!isChannel(channel)) {
    return null;
  }

  const zone = boundedText(record.zone, 0, MAX_TEXT);
  if (zone === null) {
    return null;
  }

  const shift = boundedText(record.shift, 0, MAX_TEXT);
  if (shift === null) {
    return null;
  }

  const driver = boundedText(record.driver, 0, MAX_TEXT);
  if (driver === null) {
    return null;
  }

  const surprise = record.surprise;
  if (typeof surprise !== 'boolean') {
    return null;
  }

  const paidRaw = record.paidAt;
  let paidAt: string | null;
  if (paidRaw === null) {
    paidAt = null;
  } else {
    const paidText = cleanText(paidRaw);
    if (paidText === null || !isUtcInstant(paidText)) {
      return null;
    }
    paidAt = paidText;
  }

  const reason = boundedText(record.reason, 0, MAX_REASON);
  if (reason === null) {
    return null;
  }

  let receivedBy: string | undefined;
  if (record.receivedBy !== undefined) {
    if (paidAt === null) {
      return null;
    }
    const normalizedReceivedBy = boundedText(record.receivedBy, 0, 120);
    if (normalizedReceivedBy === null) {
      return null;
    }
    receivedBy = normalizedReceivedBy;
  }
  let extras: Extra545[] | undefined;
  if (record.extras !== undefined) {
    const normalizedExtras = normalizeExtras545(record.extras);
    if (normalizedExtras === null || normalizedExtras.length === 0) {
      return null;
    }
    extras = normalizedExtras;
  }
  return {
    version,
    option,
    answeredAt,
    job,
    buyer,
    channel,
    zone,
    shift,
    driver,
    surprise,
    paidAt,
    reason,
    ...(receivedBy === undefined ? {} : { receivedBy }),
    ...(extras === undefined ? {} : { extras }),
  };
}

export function encodeBooking117(b: Booking117): string | null {
  const normalized = normalizeBooking117(b);
  if (normalized === null) {
    return null;
  }
  return JSON.stringify(normalized);
}

export function readBooking117(raw: unknown): Booking117 | null {
  if (typeof raw !== 'string') {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  const normalized = normalizeBooking117(parsed);
  if (normalized === null) {
    return null;
  }

  const canonical = encodeBooking117(normalized);
  if (canonical === null || canonical !== raw) {
    return null;
  }

  return normalized;
}
