// Helpers v1.18 de Apartar (#648): seis canales del alta, hora escrita en 24 horas y mapeo compatible
// con el registro booking117 de v1.17. No cambia el contrato de clientas ni de cotizaciones.
import type { ClientChannel } from '../../../shared/src/domain/quote';
import type { Booking117 } from '../../../shared/src/domain/booking-fields117';
import { completePhone } from '../quote/phone';

export type BookingClientChannel118 = Extract<ClientChannel, 'whatsapp' | 'instagram' | 'facebook' | 'visita' | 'telefono' | 'otro'>;

export const BOOKING_CHANNELS_118: readonly {
  value: BookingClientChannel118;
  label: string;
  booking: Booking117['channel'];
  requiresPhone: boolean;
}[] = [
  { value: 'whatsapp', label: 'WhatsApp', booking: 'WhatsApp', requiresPhone: true },
  { value: 'instagram', label: 'Instagram', booking: 'Instagram', requiresPhone: false },
  { value: 'facebook', label: 'Facebook', booking: 'Mostrador', requiresPhone: false },
  { value: 'visita', label: 'Mostrador', booking: 'Mostrador', requiresPhone: false },
  { value: 'telefono', label: 'Teléfono', booking: 'Teléfono', requiresPhone: true },
  { value: 'otro', label: 'Otro', booking: 'Mostrador', requiresPhone: false },
];

const LABELS_118: Record<string, string> = Object.fromEntries(BOOKING_CHANNELS_118.map((entry) => [entry.value, entry.label]));

export function bookingChannelForClientChannel118(channel: string | null | undefined): Booking117['channel'] {
  const hit = BOOKING_CHANNELS_118.find((entry) => entry.value === channel);
  if (hit) return hit.booking;
  if (channel === 'plataforma') return 'Mostrador';
  if (channel === 'WhatsApp') return 'WhatsApp';
  if (channel === 'Instagram') return 'Instagram';
  if (channel === 'Mostrador') return 'Mostrador';
  if (channel === 'Teléfono' || channel === 'Telefono') return 'Teléfono';
  return 'Mostrador';
}

export function clientChannelFromBooking118(channel: string | null | undefined): BookingClientChannel118 {
  if (channel === 'WhatsApp') return 'whatsapp';
  if (channel === 'Instagram') return 'instagram';
  if (channel === 'Teléfono' || channel === 'Telefono') return 'telefono';
  return 'visita';
}

export function clientChannelLabel118(channel: string | null | undefined): string {
  return LABELS_118[channel ?? ''] ?? 'Mostrador';
}

export function clientPhoneRequired118(channel: string | null | undefined): boolean {
  return channel === 'whatsapp' || channel === 'telefono';
}

export type HourParse118 =
  | { ok: true; value: string | null; minutes: number | null }
  | { ok: false; error: string };

export const HOUR_MIN_118 = 7 * 60;
export const HOUR_MAX_118 = 21 * 60;

/** Hora acordada en 24 h: vacía, 16:00, 16, 1630, 9:30, 930; también acepta 4 pm si se escribe así. */
export function parseHour118(raw: string | null | undefined): HourParse118 {
  const text = String(raw ?? '').replace(/\u00a0/g, ' ').trim().toLowerCase();
  if (text === '') return { ok: true, value: null, minutes: null };
  if (text === 'medio dia' || text === 'medio día' || text === 'mediodía') {
    return { ok: true, value: '12:00', minutes: 12 * 60 };
  }
  const flat = /^(\d{3,4})\s*(a\.?\s*m\.?|p\.?\s*m\.?)?$/.exec(text);
  const match = flat
    ? [text, flat[1]!.slice(0, -2), flat[1]!.slice(-2), flat[2] ?? ''] as const
    : (() => {
        const m = /^(\d{1,2})(?:(?:\s*[:.,h]\s*|\s+)(\d{2}))?\s*(?:h|hrs?)?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?$/.exec(text);
        return m ? [text, m[1]!, m[2] ?? '', m[3] ?? ''] as const : null;
      })();
  if (!match) {
    return {
      ok: false,
      error: 'Escribe la hora en formato de 24 horas; por ejemplo, 16:00 para las 4 de la tarde (de 7:00 a 21:00).',
    };
  }
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const suffix = match[3] ? match[3].replace(/\s|\./g, '').charAt(0) : '';
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute > 59) {
    return { ok: false, error: 'Escribe la hora en formato de 24 horas; por ejemplo, 16:00 para las 4 de la tarde (de 7:00 a 21:00).' };
  }
  if (suffix) {
    if (hour < 1 || hour > 12) {
      return { ok: false, error: 'Escribe la hora en formato de 24 horas; por ejemplo, 16:00 para las 4 de la tarde (de 7:00 a 21:00).' };
    }
    hour = (hour % 12) + (suffix === 'p' ? 12 : 0);
  } else if (hour > 23) {
    return { ok: false, error: 'Escribe la hora en formato de 24 horas; por ejemplo, 16:00 para las 4 de la tarde (de 7:00 a 21:00).' };
  }
  const minutes = hour * 60 + minute;
  if (minutes < HOUR_MIN_118 || minutes > HOUR_MAX_118) {
    return { ok: false, error: 'Esa hora queda fuera del horario: de 7:00 a 21:00.' };
  }
  return { ok: true, value: formatHour118(minutes), minutes };
}

export function formatHour118(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function hourMinutes118(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = parseHour118(value);
  return parsed.ok ? parsed.minutes : null;
}

export function newClientError118(input: { name: string; phone: string; channel: string }): string {
  if (!input.name.trim()) return 'Escribe el nombre.';
  if (input.name.trim().length > 120) return 'El nombre es demasiado largo.';
  const phone = input.phone.trim();
  if (clientPhoneRequired118(input.channel) && !phone) {
    return `Escribe el teléfono: es obligatorio por ${clientChannelLabel118(input.channel)}.`;
  }
  if (phone && !completePhone(phone)) return 'Revisa el teléfono: faltan o sobran dígitos.';
  return '';
}

export function calendarMonth118(day: string): string {
  return /^\d{4}-\d{2}/.test(day) ? day.slice(0, 7) : new Date().toISOString().slice(0, 7);
}

export function shiftMonth118(month: string, delta: number): string {
  const date = new Date(Number(month.slice(0, 4)) || 1970, (Number(month.slice(5, 7)) || 1) - 1 + delta, 1, 12);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function monthDays118(month: string): { key: string; day: number }[] {
  const year = Number(month.slice(0, 4)) || 1970;
  const monthIndex = (Number(month.slice(5, 7)) || 1) - 1;
  const last = new Date(year, monthIndex + 1, 0, 12).getDate();
  return Array.from({ length: last }, (_, index) => ({
    key: `${month}-${String(index + 1).padStart(2, '0')}`,
    day: index + 1,
  }));
}
