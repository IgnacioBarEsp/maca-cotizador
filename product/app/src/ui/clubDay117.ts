/** A shop day (YYYY-MM-DD) as v1.17 writes it in the Club: «21 dic 2026». Noon keeps the day in any time zone. */
export function clubDay117(day: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return 'Sin fecha';
  const date = new Date(`${day}T12:00:00`);
  if (Number.isNaN(date.getTime())) return 'Sin fecha';
  return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
}
