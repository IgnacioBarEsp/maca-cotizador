export type Annual547 = {
  id: string;
  name: string;
  m: number;
  d: number;
  lead: number;
  on: boolean;
  custom: boolean;
};

export type Peak547 = {
  id: string;
  name: string;
  from: string;
  to: string;
};

export type Promo547 = Peak547 & { pct: string };

export type Dates547 = {
  enabled: boolean;
  annual: Annual547[];
  peaks: Peak547[];
  promos: Promo547[];
};

const MAX_BYTES = 16 * 1024;
const MAX_NAME = 60;
const MAX_ID = 80;
const MAX_CUSTOM = 30;
const MAX_PEAKS = 60;
const MAX_PROMOS = 60;

export const FIXED_ANNUAL_IDS_547 = [
  'valentin',
  'marzo',
  'madres',
  'graduacion',
  'septiembre',
  'muertos',
  'hombre',
  'navidad',
] as const;

export type FixedAnnualId547 = (typeof FIXED_ANNUAL_IDS_547)[number];

const FIXED_ANNUAL_ID_SET: ReadonlySet<string> = new Set<string>(FIXED_ANNUAL_IDS_547);
const UNSAFE_KEYS: ReadonlySet<string> = new Set<string>(['__proto__', 'constructor', 'prototype']);

const SAFE_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const DAY_RE = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;
const PCT_RE = /^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,6})?$/;

const MONTH_DAYS: readonly number[] = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const ANNUAL_KEYS = ['id', 'name', 'm', 'd', 'lead', 'on', 'custom'] as const;
const PEAK_KEYS = ['id', 'name', 'from', 'to'] as const;
const PROMO_KEYS = ['id', 'name', 'from', 'to', 'pct'] as const;
const DATES_KEYS = ['enabled', 'annual', 'peaks', 'promos'] as const;

const annualBase: readonly (readonly [string, string, number, number])[] = [
  ['valentin', 'San Valentín', 2, 14],
  ['marzo', 'Flores amarillas · marzo', 3, 21],
  ['madres', 'Día de las Madres', 5, 10],
  ['graduacion', 'Graduaciones', 6, 15],
  ['septiembre', 'Flores amarillas · septiembre', 9, 21],
  ['muertos', 'Día de Muertos', 11, 2],
  ['hombre', 'Día Internacional del Hombre', 11, 19],
  ['navidad', 'Navidad', 12, 25],
];

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function exactKeys(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Reflect.ownKeys(obj);
  if (own.length !== keys.length) return false;
  for (const key of own) {
    if (typeof key !== 'string' || !keys.includes(key)) return false;
  }
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) return false;
  }
  return true;
}

function hasAsciiControl(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x80) {
      bytes += 1;
    } else if (code < 0x800) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < value.length ? value.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i++;
      } else {
        bytes += 3;
      }
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(month: number, leap: boolean): number {
  if (month === 2) return leap ? 29 : 28;
  const days = MONTH_DAYS[month];
  return days === undefined ? 0 : days;
}

function cleanName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (hasAsciiControl(value)) return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_NAME) return null;
  return trimmed;
}

function isSafeId(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length < 1 || value.length > MAX_ID) return false;
  if (!SAFE_ID_RE.test(value)) return false;
  return !UNSAFE_KEYS.has(value);
}

function validPct(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!PCT_RE.test(value)) return false;
  const num = Number(value);
  return num > 0 && num < 100;
}

export function validDay547(s: string): boolean {
  if (typeof s !== 'string') return false;
  const match = DAY_RE.exec(s);
  if (match === null) return false;
  const yearText = match[1];
  const monthText = match[2];
  const dayText = match[3];
  if (yearText === undefined || monthText === undefined || dayText === undefined) return false;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth(month, isLeapYear(year));
}

export function defaultDates547(): Dates547 {
  return {
    enabled: false,
    annual: annualBase.map(([id, name, m, d]) => ({
      id,
      name,
      m,
      d,
      lead: 7,
      on: true,
      custom: false,
    })),
    peaks: [],
    promos: [],
  };
}

function parseAnnualEntry(value: unknown): Annual547 | null {
  if (!isRecord(value) || !exactKeys(value, ANNUAL_KEYS)) return null;
  const id = value['id'];
  if (!isSafeId(id)) return null;
  const name = cleanName(value['name']);
  if (name === null) return null;
  const m = value['m'];
  if (typeof m !== 'number' || !Number.isInteger(m) || m < 1 || m > 12) return null;
  const d = value['d'];
  if (typeof d !== 'number' || !Number.isInteger(d) || d < 1 || d > daysInMonth(m, true)) return null;
  const lead = value['lead'];
  if (typeof lead !== 'number' || !Number.isInteger(lead) || lead < 0 || lead > 365) return null;
  const on = value['on'];
  if (typeof on !== 'boolean') return null;
  const custom = value['custom'];
  if (typeof custom !== 'boolean') return null;
  return { id, name, m, d, lead, on, custom };
}

function parseRange(value: Record<string, unknown>): { from: string; to: string } | null {
  const from = value['from'];
  const to = value['to'];
  if (typeof from !== 'string' || typeof to !== 'string') return null;
  if (!validDay547(from) || !validDay547(to)) return null;
  if (from > to) return null;
  return { from, to };
}

function parsePeakEntry(value: unknown): Peak547 | null {
  if (!isRecord(value) || !exactKeys(value, PEAK_KEYS)) return null;
  const id = value['id'];
  if (!isSafeId(id)) return null;
  const name = cleanName(value['name']);
  if (name === null) return null;
  const range = parseRange(value);
  if (range === null) return null;
  return { id, name, from: range.from, to: range.to };
}

function parsePromoEntry(value: unknown): Promo547 | null {
  if (!isRecord(value) || !exactKeys(value, PROMO_KEYS)) return null;
  const id = value['id'];
  if (!isSafeId(id)) return null;
  const name = cleanName(value['name']);
  if (name === null) return null;
  const range = parseRange(value);
  if (range === null) return null;
  const pct = value['pct'];
  if (!validPct(pct)) return null;
  return { id, name, from: range.from, to: range.to, pct };
}

function parseAnnual(value: unknown): Annual547[] | null {
  if (!Array.isArray(value)) return null;
  if (value.length < FIXED_ANNUAL_IDS_547.length || value.length > FIXED_ANNUAL_IDS_547.length + MAX_CUSTOM) {
    return null;
  }
  const out: Annual547[] = [];
  const ids = new Set<string>();
  const fixedSeen = new Set<string>();
  let customCount = 0;
  for (let i = 0; i < value.length; i++) {
    const entry = parseAnnualEntry(value[i]);
    if (entry === null) return null;
    if (ids.has(entry.id)) return null;
    ids.add(entry.id);
    const isFixed = FIXED_ANNUAL_ID_SET.has(entry.id);
    if (isFixed) {
      if (entry.custom) return null;
      fixedSeen.add(entry.id);
    } else {
      if (!entry.custom) return null;
      customCount++;
      if (customCount > MAX_CUSTOM) return null;
    }
    out.push(entry);
  }
  if (fixedSeen.size !== FIXED_ANNUAL_IDS_547.length) return null;
  return out;
}

function parsePeaks(value: unknown): Peak547[] | null {
  if (!Array.isArray(value) || value.length > MAX_PEAKS) return null;
  const out: Peak547[] = [];
  const ids = new Set<string>();
  for (let i = 0; i < value.length; i++) {
    const entry = parsePeakEntry(value[i]);
    if (entry === null) return null;
    if (ids.has(entry.id)) return null;
    ids.add(entry.id);
    out.push(entry);
  }
  return out;
}

function parsePromos(value: unknown): Promo547[] | null {
  if (!Array.isArray(value) || value.length > MAX_PROMOS) return null;
  const out: Promo547[] = [];
  const ids = new Set<string>();
  for (let i = 0; i < value.length; i++) {
    const entry = parsePromoEntry(value[i]);
    if (entry === null) return null;
    if (ids.has(entry.id)) return null;
    ids.add(entry.id);
    out.push(entry);
  }
  return out;
}

function parseDates547(value: unknown): Dates547 | null {
  if (!isRecord(value) || !exactKeys(value, DATES_KEYS)) return null;
  const enabled = value['enabled'];
  if (typeof enabled !== 'boolean') return null;
  const annual = parseAnnual(value['annual']);
  if (annual === null) return null;
  const peaks = parsePeaks(value['peaks']);
  if (peaks === null) return null;
  const promos = parsePromos(value['promos']);
  if (promos === null) return null;
  return { enabled, annual, peaks, promos };
}

export function readDates547(raw: unknown): Dates547 | null {
  if (raw === undefined) return defaultDates547();
  if (typeof raw !== 'string') return null;
  if (utf8ByteLength(raw) > MAX_BYTES) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  return parseDates547(parsed);
}

export function encodeDates547(value: Dates547): string {
  const canonical = parseDates547(value);
  if (canonical === null) throw new Error('invalid dates117');
  const encoded = JSON.stringify(canonical);
  if (utf8ByteLength(encoded) > MAX_BYTES) throw new Error('dates117 exceeds 16KiB');
  return encoded;
}
