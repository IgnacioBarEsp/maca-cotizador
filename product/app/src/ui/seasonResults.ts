import { localDate } from '../../../shared/src/domain/quote';
import {
  readSeasonReport, seasonDates, seasonOrderGroup,
  type Season, type SeasonOrder, type SeasonOrderGroup, type SeasonQuote,
} from '../../../shared/src/domain/season-report';
import { formatMoney } from '../catalog/format';
import { formatSpecialDate, readSpecialDay } from '../specialDates/dates';

/** P-27 C2 (#66): what «Resultados» says, without React, so every state is tested in words. */

export type SeasonKind = Season['kind'];

export const SEASON_KINDS: readonly SeasonKind[] = ['san-valentin', 'dia-de-las-madres', 'otra'];

export const SEASON_NAMES: Record<SeasonKind, string> = {
  'san-valentin': 'San Valentín',
  'dia-de-las-madres': 'Día de las Madres',
  otra: 'Otras fechas',
};

export const GROUP_NAMES: Record<SeasonOrderGroup, string> = {
  porApartar: 'Por apartar',
  apartados: 'Apartados',
  // The house word for en_produccion, listo and en_camino together is «Armando» (vocabulary.test.ts), not «En preparación».
  enPreparacion: 'Armando',
  entregados: 'Entregados',
  cancelados: 'Cancelados',
};

const GROUPS = Object.keys(GROUP_NAMES) as SeasonOrderGroup[];

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/**
 * The season that started most recently: Día de las Madres from May to January (in January, last year's),
 * San Valentín from February to April.
 */
export function defaultSeason(today: Date): Season {
  const month = Number(localDate(today).slice(5, 7));
  return month >= 2 && month < 5 ? { kind: 'san-valentin' } : { kind: 'dia-de-las-madres' };
}

/** «Entregas del 1 al 16 de febrero», with the year when the range is outside the current year. */
export function seasonDatesLine(start: string, end: string, today: Date): string {
  const [y1, m1, d1] = start.split('-').map(Number) as [number, number, number];
  const [y2, m2, d2] = end.split('-').map(Number) as [number, number, number];
  const from = formatSpecialDate(m1, d1);
  const to = formatSpecialDate(m2, d2);
  if (y1 !== y2) return `Entregas del ${from} de ${y1} al ${to} de ${y2}`;
  const year = y2 === Number(localDate(today).slice(0, 4)) ? '' : ` de ${y2}`;
  if (start === end) return `Entregas del ${from}${year}`;
  return `Entregas del ${m1 === m2 ? d1 : from} al ${to}${year}`;
}

export interface SeasonRow {
  group: SeasonOrderGroup;
  label: string;
  count?: number;
  accessibilityLabel: string;
}

export interface SeasonResultsView {
  name: string;
  dates: string;
  empty: boolean;
  sold: string;
  soldAmount: string;
  soldCount: string;
  rows: SeasonRow[];
  quotes: { text: string; accessibilityLabel: string };
}

export function seasonResultsView(
  orders: readonly SeasonOrder[], quotes: readonly SeasonQuote[], season: Season, today: Date,
): SeasonResultsView {
  const report = readSeasonReport(orders, quotes, season, today);
  const rows = GROUPS.filter((group) => report.ordersByState[group] > 0).map((group) => {
    const count = report.ordersByState[group];
    if (group === 'porApartar') {
      const label = `Además, ${formatMoney(report.toReserveCents)} en ${count} por apartar`;
      return { group, label, accessibilityLabel: `${label}, ver ${count === 1 ? 'pedido' : 'pedidos'}` };
    }
    return { group, label: GROUP_NAMES[group], count, accessibilityLabel: `${GROUP_NAMES[group]}, ${plural(count, 'pedido', 'pedidos')}, ver` };
  });
  const { sent, accepted, acceptancePercent } = report.quotes;
  const fraction = `${accepted} de ${sent} ${sent === 1 ? 'enviada' : 'enviadas'}`;
  const none = 'Ninguna cotización enviada en estas fechas.';
  const quoteLine = sent === 0 ? { text: none, accessibilityLabel: none }
    : acceptancePercent === null ? { text: fraction, accessibilityLabel: fraction }
      : { text: `${fraction} · ${acceptancePercent} %`, accessibilityLabel: `${fraction}, ${acceptancePercent} %` };
  return {
    name: SEASON_NAMES[season.kind],
    dates: seasonDatesLine(report.start, report.end, today),
    empty: rows.length === 0,
    sold: `${formatMoney(report.soldCents)} · ${plural(report.soldOrders, 'pedido', 'pedidos')}`,
    soldAmount: formatMoney(report.soldCents),
    soldCount: plural(report.soldOrders, 'pedido', 'pedidos'),
    rows,
    quotes: quoteLine,
  };
}

/** The orders behind one row, in delivery order: the same season, group and practice rule as the count. */
export function seasonOrdersOf<T extends SeasonOrder>(orders: readonly T[], season: Season, today: Date, group: SeasonOrderGroup): T[] {
  const { start, end } = seasonDates(season, today);
  return orders
    .filter((order) => !order.practice && order.deliveryDate >= start && order.deliveryDate <= end && seasonOrderGroup(order.state) === group)
    .sort((left, right) => left.deliveryDate.localeCompare(right.deliveryDate));
}

/**
 * «Otra»: two written days («20 de diciembre», «6 de enero»). The range is the latest one that already started:
 * «Entregas desde» is this year or, if that day has not come yet, last year; «Hasta» before it crosses into the next year.
 */
export function readOtherSeason(fromText: string, toText: string, today: Date): Season | { problem: string; at: 'from' | 'to' } {
  const now = localDate(today);
  const year = Number(now.slice(0, 4));
  const from = readSpecialDay(fromText);
  if ('problem' in from) return { problem: from.problem, at: 'from' };
  const to = readSpecialDay(toText);
  if ('problem' in to) return { problem: to.problem, at: 'to' };
  const iso = (y: number, { month, day }: { month: number; day: number }) => `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const startYear = iso(year, from) <= now ? year : year - 1;
  const start = iso(startYear, from);
  const sameYearEnd = iso(startYear, to);
  return { kind: 'otra', start, end: sameYearEnd >= start ? sameYearEnd : iso(startYear + 1, to) };
}
