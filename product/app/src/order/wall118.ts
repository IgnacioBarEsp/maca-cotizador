// Proyección pura de la Agenda de pared F7 v1.18 (#656, P-134).
// Sin DOM, sin almacenes y sin escritores: solo organiza la semana y decide qué escritor existente de #648 toca.
import type { AgendaItem117 } from './orderTypes117';
import type { Rules117 } from './bookingRules117';
import type { EditDeliveryAction117 } from './orderTypes117';
import {
  assessEditDelivery117,
  editDeliveryAction117,
  editDeliveryRequest117,
  startEditDelivery117,
} from '../ui/editDelivery117';
import { localDate } from '../../../shared/src/domain/quote';

export const WALL_MIN_WIDTH_118 = 1180;
export const DESKTOP_BAR_MIN_WIDTH_118 = 851;
export const CLIENTS_SPLIT_MIN_WIDTH_118 = 1100;

/** Umbrales exactos del canon P-134, reutilizables por #657 cuando publique su API común. */
export const WALL_THRESHOLDS_118 = Object.freeze({
  cardDragStartPx: 6,
  touchVerticalCancel: true,
  wallPanStartPx: 10,
  edgeHoldMs: 700,
  edgeHotZonePx: 56,
  edgeScrollZonePx: 48,
  edgeScrollStepPx: 14,
  pullResistance: 0.35,
  pullFollow: 0.6,
  weekSwitchOverPx: 90,
  pullMaxPx: 170,
});

export type WallStateInfo118 = { word: string; step: number; legend: string };
export type WallStateCount118 = { word: string; step: number; count: number };

export function wallStateInfo118(state: string): WallStateInfo118 {
  if (state === 'cancelado') return { word: 'Cancelado', step: 5, legend: 'Cancelado' };
  if (state === 'entregado') return { word: 'Entregado', step: 4, legend: 'Entregado' };
  if (state === 'en_camino') return { word: 'En camino', step: 3, legend: 'En camino' };
  if (state === 'listo') return { word: 'Listo', step: 2, legend: 'Listo' };
  if (state === 'en_produccion') return { word: 'Armando', step: 1, legend: 'Armando' };
  return { word: 'Apartado', step: 0, legend: 'Apartado' };
}

export const WALL_LEGEND_118: readonly { word: string; step: number }[] = Object.freeze([
  { word: 'Apartado', step: 0 },
  { word: 'Armando', step: 1 },
  { word: 'Listo', step: 2 },
  { word: 'En camino', step: 3 },
  { word: 'Entregado', step: 4 },
  { word: 'Cancelado', step: 5 },
]);

export function isWallOrderHidden118(row: AgendaItem117): boolean {
  const order = row.order;
  if (order.archivedAt118) return true;
  if (order.binnedAt117) return true;
  return order.state === 'cancelado';
}

export function isWallOrderActive118(row: AgendaItem117): boolean {
  return row.order.state !== 'entregado' && row.order.state !== 'cancelado';
}

export function isWallRecordVisible118(row: AgendaItem117): boolean {
  return !isWallOrderHidden118(row);
}

export function addWallDays118(day: string, amount: number): string {
  const [y, m, d] = day.split('-');
  if (!y || !m || !d) return day;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d) + amount));
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function validWallDay118(day: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && addWallDays118(day, 0) === day;
}

/** El ancla nunca queda antes de hoy: navegar <7 se recorta a hoy. */
export function normalizeWallAnchor118(anchor: string, today: string): string {
  if (!validWallDay118(anchor) || !validWallDay118(today)) return today;
  return anchor < today ? today : anchor;
}

/** Navegación local ±7 días; nunca escribe ni permite una semana anterior a hoy. */
export function shiftWallWeek118(anchor: string, deltaWeeks: number, today: string): string {
  const start = normalizeWallAnchor118(anchor, today);
  const next = addWallDays118(start, deltaWeeks * 7);
  return normalizeWallAnchor118(next, today);
}

export function wallDays118(anchor: string, today: string): string[] {
  const start = normalizeWallAnchor118(anchor, today);
  return Array.from({ length: 7 }, (_, index) => addWallDays118(start, index));
}

function turnMinutes118(turn: string): number {
  const match = /^(\d{1,2}):(\d{2})/.exec(turn.trim());
  if (!match) return 24 * 60 + 1;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 24 * 60 + 1;
  if (hours === 0 && minutes === 0) return 24 * 60;
  return hours * 60 + minutes;
}

function sortWallRows118(rows: readonly AgendaItem117[], late = false): AgendaItem117[] {
  return rows.slice().sort((a, b) => {
    if (late) {
      const byDay = a.order.deliveryDate.localeCompare(b.order.deliveryDate);
      if (byDay !== 0) return byDay;
    }
    const doneA = a.order.state === 'entregado' ? 1 : 0;
    const doneB = b.order.state === 'entregado' ? 1 : 0;
    if (doneA !== doneB) return doneA - doneB;
    const turnA = turnMinutes118(a.turn || a.order.deliveryTime || '');
    const turnB = turnMinutes118(b.turn || b.order.deliveryTime || '');
    if (turnA !== turnB) return turnA - turnB;
    return a.order.folio.localeCompare(b.order.folio, 'es');
  });
}

export type WallDay118 = {
  key: string;
  day: string;
  isLate: boolean;
  isToday: boolean;
  rows: AgendaItem117[];
  count: number;
  states: WallStateCount118[];
  balanceDue: number;
  empty: boolean;
};

export type WallBoard118 = {
  anchor: string;
  isToday: boolean;
  late: WallDay118 | null;
  days: WallDay118[];
  empty: boolean;
  totalRows: number;
};

function dayColumn118(key: string, day: string, input: readonly AgendaItem117[], flags: { late?: boolean; today?: boolean } = {}): WallDay118 {
  const rows = sortWallRows118(input, flags.late === true);
  const counts = new Map<number, WallStateCount118>();
  for (const row of rows) {
    if (row.order.state === 'cancelado') continue;
    const info = wallStateInfo118(row.order.state);
    const existing = counts.get(info.step);
    if (existing) existing.count += 1;
    else counts.set(info.step, { word: info.word, step: info.step, count: 1 });
  }
  const states = Array.from(counts.values()).sort((a, b) => a.step - b.step);
  const balanceDue = rows.reduce((sum, row) => sum + (row.order.state === 'cancelado' ? 0 : Math.max(0, row.balance)), 0);
  return {
    key,
    day,
    isLate: flags.late === true,
    isToday: flags.today === true,
    rows,
    count: rows.length,
    states: rows.length >= 2 ? states : [],
    balanceDue,
    empty: rows.length === 0,
  };
}

/**
 * Construye la pared: siete días consecutivos desde el ancla; la columna Atrasados solo existe cuando el ancla es hoy
 * y contiene pedidos activos vencidos. Los cancelados, archivados y enviados a Papelera no se pintan.
 */
export function buildWall118(rows: readonly AgendaItem117[], today: string, anchor: string): WallBoard118 {
  const start = normalizeWallAnchor118(anchor, today);
  const isToday = start === today;
  const visible = rows.filter(isWallRecordVisible118);
  const lateRows = isToday
    ? visible.filter((row) => row.order.deliveryDate < today && isWallOrderActive118(row))
    : [];
  const late = lateRows.length > 0
    ? dayColumn118('late', '', lateRows, { late: true })
    : null;
  const days = wallDays118(start, today).map((day) =>
    dayColumn118(day, day, visible.filter((row) => row.order.deliveryDate === day), { today: day === today }));
  const totalRows = (late?.rows.length ?? 0) + days.reduce((sum, column) => sum + column.rows.length, 0);
  return { anchor: start, isToday, late, days, empty: totalRows === 0, totalRows };
}

export function canMoveDelivery118(row: AgendaItem117): boolean {
  return !row.blocked
    && !row.reloading
    && row.order.state !== 'cancelado'
    && row.order.state !== 'entregado'
    && isWallOrderActive118(row);
}

export function canCancelWall118(row: AgendaItem117): boolean {
  return canMoveDelivery118(row);
}

export function canArchiveWall118(row: AgendaItem117): boolean {
  return !row.blocked && !row.reloading && row.order.state === 'entregado';
}

export type WallDeliveryPlan118 =
  | { ok: true; action: EditDeliveryAction117; day: string }
  | { ok: false; reason: string };

/**
 * Reglas de entrega de #648 para un cambio de solo día desde la pared. Cualquier aviso de regla exige el editor
 * existente (con motivo), nunca se salta la guarda. Devuelve el mismo payload `editDelivery` con `baseRevision`.
 */
export function planWallDelivery118(
  row: AgendaItem117,
  day: string,
  today: string,
  rules: Rules117 | null,
  nowISO: string,
  options: { reason?: string; restorePast?: { originalDate: string } } = {},
): WallDeliveryPlan118 {
  if (validWallDay118(row.order.deliveryDate) && day === row.order.deliveryDate) {
    return { ok: false, reason: '' };
  }
  if (row.order.state === 'cancelado' || row.order.state === 'entregado') {
    return { ok: false, reason: 'Este pedido ya está cerrado.' };
  }
  if (row.blocked) return { ok: false, reason: 'Este pedido está bloqueado.' };
  if (row.reloading) return { ok: false, reason: 'Espera a que termine de guardarse este pedido.' };
  if (!validWallDay118(day)) return { ok: false, reason: 'Elige un día válido.' };
  const restoringOriginal = options.restorePast !== undefined && options.restorePast.originalDate === day;
  if (day < today && !restoringOriginal) return { ok: false, reason: 'Ese día ya pasó.' };
  if (rules === null) {
    return { ok: false, reason: 'No se pudieron leer las reglas de entrega. Inténtalo de nuevo.' };
  }
  try {
    const base = startEditDelivery117(row, rules);
    const reason = (options.reason ?? '').replace(/[\u0000-\u001F\u007F]+/g, ' ').trim();
    const form = { ...base, day, reason };
    const assessment = assessEditDelivery117(form, rules, nowISO);
    if (assessment.warnings.length > 0 && reason === '') {
      return {
        ok: false,
        reason: `${assessment.warnings[0]} Cambia la entrega desde el pedido para escribir una excepción.`,
      };
    }
    if (assessment.error) return { ok: false, reason: assessment.error };
    const request = editDeliveryRequest117(row, form, assessment);
    return { ok: true, action: editDeliveryAction117(request), day };
  } catch (cause) {
    return {
      ok: false,
      reason: cause instanceof Error && cause.message ? cause.message : 'No se pudo preparar el cambio de entrega.',
    };
  }
}

export type WallUndoReceipt118 = {
  ackOpId?: string;
  expectedDate: string;
  expectedRevision?: number;
};

export type WallCurrentReceipt118 = {
  date: string;
  revision?: number;
  lastOpId: string | null;
  deleted?: boolean;
};

/**
 * CAS exacto de Deshacer: mismo recibo (`lastOpId` = `ackOpId` cuando lo hubo, aun si el registro está vacío),
 * misma fecha efectiva y misma revisión. Sin `ackOpId`, exige `expectedRevision` numérica; si falta el recibo,
 * falla cerrado aunque la fecha coincida.
 */
export function checkWallUndoReceipt118(receipt: WallUndoReceipt118, current: WallCurrentReceipt118): boolean {
  if (current.deleted === true) return false;
  if (current.date !== receipt.expectedDate) return false;
  const hasAck = typeof receipt.ackOpId === 'string' && receipt.ackOpId.length > 0;
  if (hasAck) {
    if (current.lastOpId !== receipt.ackOpId) return false;
  } else if (typeof receipt.expectedRevision !== 'number') {
    return false;
  }
  if (receipt.expectedRevision !== undefined && current.revision !== receipt.expectedRevision) return false;
  return true;
}

export type WallArchiveReceipt118 = { expectedArchivedAt: string; expectedRevision?: number };

export function checkWallArchiveUndo118(
  receipt: WallArchiveReceipt118,
  current: { archivedAt: unknown; revision?: number; deleted?: boolean } | null,
): boolean {
  if (current === null || current.deleted === true) return false;
  if (current.archivedAt !== receipt.expectedArchivedAt) return false;
  if (receipt.expectedRevision !== undefined && current.revision !== receipt.expectedRevision) return false;
  return true;
}

export type WallAdvancePlan118 =
  | { kind: 'blocked'; label: string }
  | { kind: 'closed'; label: string }
  | { kind: 'apply'; action: 'prepare' | 'ready' | 'route'; nextWord: string; label: string }
  | { kind: 'detail'; mode: 'pay' | 'settle' | 'deliver' | null; nextWord: string; label: string };

/**
 * Siguiente paso real de la comanda (#648): con saldo positivo abre el cobro existente; si no, prepara/aloja/expide
 * con `applyOrder117`, y la entrega siempre abre su flujo (nunca se marca entregado ni se cobra sola).
 */
export function wallAdvancePlan118(row: AgendaItem117): WallAdvancePlan118 {
  if (row.blocked) return { kind: 'blocked', label: 'Pedido bloqueado' };
  const state = row.order.state;
  if (state === 'cancelado' || state === 'entregado') return { kind: 'closed', label: 'Pedido cerrado' };
  const step = state === 'en_camino' ? 3 : state === 'listo' ? 2 : state === 'en_produccion' ? 1 : 0;
  const ship = row.order.modality === 'envio';
  if (state === 'pendiente_anticipo') {
    return { kind: 'detail', mode: row.balance > 0 ? 'pay' : null, nextWord: 'Confirmar', label: 'Confirmar en el pedido' };
  }
  if (row.balance > 0) {
    return {
      kind: 'detail',
      mode: step >= 2 ? 'settle' : 'pay',
      nextWord: step >= 2 ? 'Cobrar y entregar' : 'Cobrar',
      label: step >= 2 ? 'Cobrar y entregar' : 'Cobrar',
    };
  }
  if (step === 0) return { kind: 'apply', action: 'prepare', nextWord: 'Armando', label: 'Avanzar a Armando' };
  if (step === 1) return { kind: 'apply', action: 'ready', nextWord: 'Listo', label: 'Avanzar a Listo' };
  if (step === 2 && ship) return { kind: 'apply', action: 'route', nextWord: 'En camino', label: 'Avanzar a En camino' };
  return { kind: 'detail', mode: 'deliver', nextWord: 'Entregado', label: 'Entregar' };
}

/** Fecha local de hoy para la pared (misma fuente que el resto de la app). */
export function wallToday118(now: Date = new Date()): string {
  return localDate(now);
}

/** ¿Se pinta la pared? Ancho >= 1180 y sin búsqueda, filtro de estado ni fecha activos (#656). */
export function isWallMode118(width: number, query: string, mode: string, exact: string, defaultMode: string): boolean {
  return width >= WALL_MIN_WIDTH_118 && query.trim() === '' && mode === defaultMode && exact.trim() === '';
}

export function wallDayTitle118(day: string, today: string): string {
  if (day === today) return 'Hoy';
  if (day === addWallDays118(today, 1)) return 'Mañana';
  if (day === addWallDays118(today, -1)) return 'Ayer';
  const text = new Date(`${day}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long' });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function wallDayShort118(day: string): string {
  const date = new Date(`${day}T12:00:00`);
  const weekday = date.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '');
  const month = date.toLocaleDateString('es-MX', { month: 'short' }).replace('.', '');
  return `${weekday} ${date.getDate()} ${month}`;
}

export function wallLongDate118(day: string): string {
  const text = new Date(`${day}T12:00:00`).toLocaleDateString('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}
