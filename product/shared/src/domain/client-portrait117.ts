// #636: canonical client portrait and Instagram handle stored inside the client record.
// The portrait is a small inline JPEG; it never becomes a public URL or a storage key.

export const CLIENT_PORTRAIT_PREFIX = 'data:image/jpeg;base64,';
/** Maximum size of the decoded JPEG bytes. */
export const CLIENT_PORTRAIT_MAX_DECODED_BYTES = 12 * 1024;
export const CLIENT_PORTRAIT_MAX_BYTES = CLIENT_PORTRAIT_MAX_DECODED_BYTES;
export const CLIENT_PORTRAIT_MAX_BASE64_LENGTH = Math.ceil(CLIENT_PORTRAIT_MAX_DECODED_BYTES / 3) * 4;
export const CLIENT_PORTRAIT_MAX_DATA_URL_LENGTH = CLIENT_PORTRAIT_PREFIX.length + CLIENT_PORTRAIT_MAX_BASE64_LENGTH;

export const INSTAGRAM_HANDLE_MIN_LENGTH = 1;
export const INSTAGRAM_HANDLE_MAX_LENGTH = 30;
export const INSTAGRAM_HANDLE_MAX = INSTAGRAM_HANDLE_MAX_LENGTH;
export const INSTAGRAM_HANDLE_PATTERN = /^[a-z0-9_.]{1,30}$/;

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const BASE64_DECODE = new Int16Array(128).fill(-1);
for (let index = 0; index < BASE64_ALPHABET.length; index += 1) {
  BASE64_DECODE[BASE64_ALPHABET.charCodeAt(index)] = index;
}

function decodeCanonicalBase64(payload: string): Uint8Array | null {
  if (payload.length === 0 || payload.length % 4 !== 0 || !BASE64_PATTERN.test(payload)) return null;
  const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
  const length = (payload.length / 4) * 3 - padding;
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (let index = 0; index < payload.length; index += 4) {
    const a = BASE64_DECODE[payload.charCodeAt(index)] ?? -1;
    const b = BASE64_DECODE[payload.charCodeAt(index + 1)] ?? -1;
    const c = payload.charCodeAt(index + 2) === 61 ? 0 : (BASE64_DECODE[payload.charCodeAt(index + 2)] ?? -1);
    const d = payload.charCodeAt(index + 3) === 61 ? 0 : (BASE64_DECODE[payload.charCodeAt(index + 3)] ?? -1);
    if (a < 0 || b < 0 || c < 0 || d < 0) return null;
    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    if (offset < length) bytes[offset++] = (triple >> 16) & 0xff;
    if (offset < length) bytes[offset++] = (triple >> 8) & 0xff;
    if (offset < length) bytes[offset++] = triple & 0xff;
  }
  return offset === length ? bytes : null;
}

function encodeCanonicalBase64(bytes: Uint8Array): string {
  let encoded = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index] ?? 0;
    const second = index + 1 < bytes.length ? (bytes[index + 1] ?? 0) : 0;
    const third = index + 2 < bytes.length ? (bytes[index + 2] ?? 0) : 0;
    encoded += BASE64_ALPHABET.charAt(first >> 2);
    encoded += BASE64_ALPHABET.charAt(((first & 3) << 4) | (second >> 4));
    encoded += index + 1 < bytes.length
      ? BASE64_ALPHABET.charAt(((second & 15) << 2) | (third >> 6))
      : '=';
    encoded += index + 2 < bytes.length ? BASE64_ALPHABET.charAt(third & 63) : '=';
  }
  return encoded;
}

function hasJpegBoundaries(bytes: Uint8Array): boolean {
  return bytes.length >= 4
    && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
}

/**
 * Canonical inline JPEG portrait: exact data URL prefix, strict base64 without whitespace, decoded size at most
 * 12 KiB, canonical padding (the payload equals its re-encoding), and JPEG start/end markers. Null otherwise.
 */
export function parseClientPortrait117(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith(CLIENT_PORTRAIT_PREFIX)) return null;
  if (value.length > CLIENT_PORTRAIT_MAX_DATA_URL_LENGTH) return null;
  const payload = value.slice(CLIENT_PORTRAIT_PREFIX.length);
  if (payload.length === 0 || payload.length > CLIENT_PORTRAIT_MAX_BASE64_LENGTH) return null;
  const bytes = decodeCanonicalBase64(payload);
  if (!bytes || bytes.length === 0 || bytes.length > CLIENT_PORTRAIT_MAX_DECODED_BYTES) return null;
  if (encodeCanonicalBase64(bytes) !== payload) return null;
  return hasJpegBoundaries(bytes) ? value : null;
}

export function isClientPortrait117(value: unknown): value is string {
  return parseClientPortrait117(value) !== null;
}

export const readClientPortrait117 = parseClientPortrait117;

/** Canonical Instagram handle: 1 to 30 lowercase letters, digits, underscores or periods. */
export function instagramHandle117(value: unknown): value is string {
  return typeof value === 'string' && INSTAGRAM_HANDLE_PATTERN.test(value);
}

export function parseInstagramHandle117(value: unknown): string | null {
  return instagramHandle117(value) ? value : null;
}

export const readInstagramHandle117 = parseInstagramHandle117;
