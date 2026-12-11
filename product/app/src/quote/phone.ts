// What counts as a complete phone (#250, review M2). `normalizePhone` gives any text its E.164 form; this says whether
// that form can belong to somebody, so a half-written number never identifies, creates or calls anyone.
import { normalizePhone } from '../../../shared/src/protocol/types';

/**
 * Without the direction marks and empty characters that come with a number copied from WhatsApp or a contact card. A
 * country code between parentheses, «(+1) 415…», loses them: the «+» has to be what starts the number.
 */
export function visibleText(value: string): string {
  return value.replace(/[\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, '').trim().replace(/^\(\s*(\+\d{1,4})\s*\)/, '$1 ');
}

/** Only digits and the signs people write between them, with any dash that a paste can bring. */
export function looksLikePhone(value: string): boolean {
  return /^[+\d().\s\u2010-\u2015\u2212-]+$/.test(visibleText(value));
}

/**
 * The E.164 phone, or null when it is not complete. Mexico: ten digits that start with 2 to 9, alone or after 52, 521,
 * +52 or +521. Any other country needs its «+» and keeps the rule of the stored data: 8 to 15 digits.
 */
export function completePhone(value: string): string | null {
  const text = visibleText(value);
  const phone = normalizePhone(text);
  const mexican = /^\+52[2-9]\d{9}$/.test(phone);
  if (mexican) return phone;
  return text.startsWith('+') && !phone.startsWith('+52') && /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}
