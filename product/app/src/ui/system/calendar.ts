// Cuentas del calendario (#416), sin React: fechas `AAAA-MM-DD` del taller, semanas de lunes a domingo.
import { addDays } from '../../../../shared/src/domain/quote';

export const WEEKDAYS = [['L', 'lunes'], ['M', 'martes'], ['M', 'miércoles'], ['J', 'jueves'], ['V', 'viernes'], ['S', 'sábado'], ['D', 'domingo']] as const;

export const monthOf = (date: string): string => date.slice(0, 7);

export function moveMonth(month: string, by: number): string {
  const [year, number] = month.split('-').map(Number) as [number, number];
  const index = year * 12 + number - 1 + by;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** Las semanas de un mes; los huecos de antes del 1 y después del último día son `null`. */
export function monthWeeks(month: string): Array<Array<string | null>> {
  const [year, number] = month.split('-').map(Number) as [number, number];
  const total = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const cells: Array<string | null> = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= total; day += 1) cells.push(`${month}-${String(day).padStart(2, '0')}`);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

const inUtc = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-MX', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));

/** «Diciembre 2026». */
export function monthTitle(month: string): string {
  const name = inUtc(`${month}-01`, { month: 'long' });
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${month.slice(0, 4)}`;
}

/** «Sábado 19 de diciembre». */
export function dayTitle(date: string): string {
  const name = inUtc(date, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export interface DayFacts { count: number; noDelivery: boolean; today: boolean }

/** Lo que oye el lector: «Sábado 19 de diciembre, hoy, 3 pedidos, sin envío». */
export function daySpoken(date: string, { count, noDelivery, today }: DayFacts): string {
  return [dayTitle(date), today ? 'hoy' : null, count > 0 ? `${count} ${count === 1 ? 'pedido' : 'pedidos'}` : null, noDelivery ? 'sin envío' : null].filter(Boolean).join(', ');
}

export type QuickDay = 'hoy' | 'ayer' | 'otro';

/** Qué ficha va marcada para una fecha ya elegida. */
export function quickDayOf(date: string, today: string): QuickDay {
  return date === today ? 'hoy' : date === addDays(today, -1) ? 'ayer' : 'otro';
}
