import { encodeDates547, validDay547 } from '../../../shared/src/domain/dates117';
import type { Annual547, Dates547 } from '../../../shared/src/domain/dates117';
import type { Calendar547 } from './dateStore117';

const MONTHS_547: readonly string[] = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre'
];

function pad2_547(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function isLeap547(y: number): boolean {
  return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
}

function daysInMonth547(y: number, m: number): number {
  switch (m) {
    case 2:
      return isLeap547(y) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    case 1:
    case 3:
    case 5:
    case 7:
    case 8:
    case 10:
    case 12:
      return 31;
    default:
      return 0;
  }
}

function stamp547(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${pad2_547(m)}-${pad2_547(d)}`;
}

function parseDayParts547(day: string): { y: number; m: number; d: number } | null {
  if (!validDay547(day)) return null;
  const y = Number(day.slice(0, 4));
  const m = Number(day.slice(5, 7));
  const d = Number(day.slice(8, 10));
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (m < 1 || m > 12) return null;
  if (d < 1 || d > daysInMonth547(y, m)) return null;
  return { y, m, d };
}

function daysFromCivil547(y: number, m: number, d: number): number {
  const yy = y - (m <= 2 ? 1 : 0);
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function civilFromDays547(z: number): { y: number; m: number; d: number } {
  const zz = z + 719468;
  const era = Math.floor(zz / 146097);
  const doe = zz - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365
  );
  let y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp + (mp < 10 ? 3 : -9);
  y += m <= 2 ? 1 : 0;
  return { y, m, d };
}

function addDays547(day: string, delta: number): string {
  const parts = parseDayParts547(day);
  if (!parts) return day;
  const shifted = civilFromDays547(daysFromCivil547(parts.y, parts.m, parts.d) + delta);
  return stamp547(shifted.y, shifted.m, shifted.d);
}

function nextOccurrence547(t: Annual547, today: string): string {
  const parts = parseDayParts547(today);
  if (!parts) return '';
  if (!Number.isInteger(t.m) || !Number.isInteger(t.d)) return '';
  if (t.m < 1 || t.m > 12 || t.d < 1 || t.d > 31) return '';

  let y = parts.y;
  let d = Math.min(t.d, daysInMonth547(y, t.m));
  let candidate = stamp547(y, t.m, d);
  if (candidate < today) {
    y += 1;
    d = Math.min(t.d, daysInMonth547(y, t.m));
    candidate = stamp547(y, t.m, d);
  }
  return candidate;
}

function leadDays547(t: Annual547): number {
  return Number.isInteger(t.lead) && t.lead >= 0 && t.lead <= 365 ? t.lead : 7;
}

function errorMessage547(error: unknown): string {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  if (/size/i.test(message)) return 'Reduce la cantidad de fechas y promociones.';
  return 'Revisa el nombre, las fechas y el descuento, si aplica.';
}

export function parseAnnual547(s: string): { m: number; d: number } | null {
  const match = s.trim().toLowerCase().match(/^(\d{1,2})(?:\s*\/\s*|\s+(?:de\s+)?)(\d{1,2}|[a-z]+)$/);
  if (!match) return null;

  const dayToken = match[1];
  const monthToken = match[2];
  if (!dayToken || !monthToken) return null;

  const d = Number(dayToken);
  let m: number;

  if (/^\d+$/.test(monthToken)) {
    m = Number(monthToken);
  } else {
    m = MONTHS_547.findIndex((name) => name === monthToken || name.slice(0, 3) === monthToken) + 1;
  }

  if (!Number.isInteger(d) || !Number.isInteger(m)) return null;
  if (m < 1 || m > 12) return null;
  if (d < 1 || d > daysInMonth547(2024, m)) return null;

  return { m, d };
}

export function annualList547(dates: Dates547, today: string): (Annual547 & { next: string })[] {
  return dates.annual
    .map((t) => ({ ...t, next: nextOccurrence547(t, today) }))
    .sort((a, b) => a.next.localeCompare(b.next));
}

export function alerts547(
  dates: Dates547,
  today: string
): { id: string; title: string; detail: string }[] {
  const alerts: { id: string; title: string; detail: string }[] = [];
  if (dates.enabled) {
    for (const t of annualList547(dates, today)) {
      if (!t.on || !t.next) continue;
      const limit = addDays547(today, leadDays547(t));
      if (t.next <= limit) {
        const isToday = t.next === today;
        alerts.push({
          id: `annual${t.id}${t.next}${isToday ? 'today' : ''}`,
          title: `${isToday ? 'Hoy · ' : 'Se acerca '}${t.name}`,
          detail: pretty547(t.next)
        });
      }
    }
  }

  for (const peak of dates.peaks) {
    if (!parseDayParts547(peak.from) || !parseDayParts547(peak.to)) continue;
    if (peak.from > peak.to) continue;

    const windowStart = addDays547(peak.from, -7);
    if (today < windowStart || today > peak.to) continue;

    const active = today >= peak.from && today <= peak.to;
    alerts.push({
      id: `peak${peak.id}${peak.from}${active ? 'today' : ''}`,
      title: `${active ? 'Hoy · ' : 'Se acerca '}${peak.name}`,
      detail: `${pretty547(peak.from)} al ${pretty547(peak.to)}`
    });
  }

  return alerts;
}

export function pretty547(day: string): string {
  const parts = parseDayParts547(day);
  if (!parts) return day;
  const month = MONTHS_547[parts.m - 1] ?? '';
  return `${parts.d} de ${month} de ${parts.y}`;
}

export function lead547(n: number): string {
  if (!n) return 'Ese día';
  if (n === 1) return '1 día antes';
  return `${n} días antes`;
}

export function calendarError547(next: Calendar547): string | null {
  try {
    encodeDates547(next.dates);
  } catch (error: unknown) {
    return errorMessage547(error);
  }

  const closed = next.closed;
  if (!Array.isArray(closed)) return 'Revisa los días sin envío.';
  if (closed.length > 60) return 'Solo puedes agregar hasta 60 días sin envío.';

  const seen = new Set<string>();
  for (const value of closed) {
    if (typeof value !== 'string' || !validDay547(value)) {
      return `Día sin envío inválido: ${String(value)}. Usa el formato AAAA-MM-DD.`;
    }
    if (seen.has(value)) {
      return `El día sin envío ${pretty547(value)} está repetido.`;
    }
    seen.add(value);
  }

  return null;
}
