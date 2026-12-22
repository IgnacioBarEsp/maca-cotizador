// Ayuda y recorrido v1.17 (#562): UI web fiel a refs/ayuda-v117.txt y E-562.
// Las rutas, datos y el port de vaciado local llegan por props; la UI no navega ni toca cuentas.
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import appConfig from '../../app.json';
import { runContractSuite, type ContractResult } from '../../../shared/src/protocol/contract';
import { openScratchStore, storageLine } from '../platform/store';
import { helpStyle117 } from './helpStyle117';
import { helpV118Style } from './helpV118Style';
import { useKit118Surface } from './kit118Surface';
import { purchaseStyle117 } from './purchaseStyle117';

export type Help117Settings = {
  /** Porcentaje de anticipo configurado en Ajustes. Null/undefined si el taller aún no lo tiene. */
  depositPercent?: number | null;
  /** Días de anticipación configurados en Ajustes. Null/undefined si el taller aún no lo tiene. */
  advanceDays?: number | null;
  /** Días para retirar datos de entrega configurados en Ajustes. Null/undefined si el taller aún no lo tiene. */
  retentionDays?: number | null;
};

export type Help117Quote = {
  /** Días que abarca la semana desde hoy. Null/undefined si no hay configuración real. */
  weekDays?: number | null;
  /** Días hacia atrás de Ventas por temporada. Null/undefined si no hay configuración real. */
  seasonDays?: number | null;
  /** Turnos reales del taller, si vienen con el contexto de la cotización. */
  shifts?: unknown;
};

export type Help117Preferences = {
  /** En mostrador se supone pago completo. */
  counterFullPayment: boolean;
  /** En mostrador se supone recolección inmediata. */
  counterImmediatePickup: boolean;
  /** En plataforma se anota por separado lo recibido. */
  platformSeparateReceived: boolean;
  /** Texto grande real de Preferencias (prefs.large). */
  large?: boolean;
};

/** Contexto real del taller para los supuestos de operación (turnos y temporadas). */
export type Help117Context = {
  shifts?: unknown;
  season?: unknown;
  seasons?: unknown;
  zones?: unknown;
  guestSummary?: string;
};

export type Help117FocusTarget =
  | 'back'
  | 'tour'
  | 'welcome'
  | 'price'
  | 'preferences'
  | 'startQuote'
  | 'saveCheck'
  | 'eraseGuest';

export type Help117Props = {
  onBack(): void;
  /** Recorrido real de las cuatro pestañas, paso a paso. */
  onReplayTour?: () => void;
  /** Bienvenida real de la app (`replayWelcome`). */
  onReplayWelcome?: () => void;
  /** Recorrido real de precio (P-39) con regreso a Ayuda. */
  onReplayPrice?: () => void;
  /** Alias legado del recorrido de precio; se conserva solo si el llamador aún no migró. */
  onReplayQuote?: () => void;
  /** Legado de #565: Mi página queda informativa y no tiene recorrido. */
  onReplayPage?: () => void;
  onStartQuote?: () => void;
  onPreferences?: () => void;
  settings: Help117Settings;
  quote: Help117Quote;
  preferences: Help117Preferences;
  /** Turnos reales del taller, ya sea del contexto o de `setting`. */
  shifts?: unknown;
  /** Temporadas reales del taller, si el contexto las conoce. */
  season?: unknown;
  seasons?: unknown;
  /** Contexto adicional real; nunca sustituye un dato ausente por un número fijo. */
  context?: Help117Context;
  /** Foco al montar: al volver de un recorrido se enfoca el botón que lo abrió. */
  initialFocus?: Help117FocusTarget;
  /** true solo al entrar sin cuenta; con false (cuenta) se oculta y bloquea el vaciado. */
  guest: boolean;
  /** El port local autoriza el vaciado; false lo revoca aunque exista callback. */
  guestEraseAuthorized?: boolean;
  /** Port de vaciado local. Solo se invoca si guest es true y el port está autorizado. */
  onEraseGuestSpace?: () => void | Promise<void>;
  /** Resumen real de lo que se borrará sin cuenta (P-40), si el shell lo conoce. */
  guestEraseSummary?: string;
  /** Última actualización real del espacio invitado, si el shell la conoce. */
  guestUpdatedAt?: string;
};

const APP_VERSION = appConfig.expo.version;

type UnknownRecord = Record<string, unknown>;

function normalizeHelpKey117(key: string): string {
  return key.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cleanHelpText117(value: unknown): string {
  if (typeof value === 'string') return value.replace(/\s+/g, ' ').trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function parseMaybeJson117(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (trimmed.length < 2 || !((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}')))) return value;
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return value;
  }
}

function lookupHelpKey117(record: UnknownRecord, keys: readonly string[]): unknown {
  const normalized = new Map<string, unknown>();
  for (const [key, value] of Object.entries(record)) {
    const name = normalizeHelpKey117(key);
    if (!normalized.has(name)) normalized.set(name, value);
  }
  for (const key of keys) {
    const value = normalized.get(normalizeHelpKey117(key));
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
}

function pickHelpText117(record: UnknownRecord, keys: readonly string[]): string {
  return cleanHelpText117(lookupHelpKey117(record, keys));
}

function pushUniqueText117(out: string[], seen: Set<string>, value: unknown): void {
  const text = cleanHelpText117(value);
  if (!text) return;
  const key = text.toLocaleLowerCase('es');
  if (seen.has(key)) return;
  seen.add(key);
  out.push(text);
}

function isShiftKey117(key: string): boolean {
  const name = normalizeHelpKey117(key);
  return name === 'shift' || name === 'shifts' || name === 'turno' || name === 'turnos'
    || name === 'horario' || name === 'horarios' || name === 'franja' || name === 'franjas'
    || name.includes('turnosentrega') || name.includes('deliveryshift') || name.includes('shifts117')
    || name.includes('horariostaller') || name.includes('defaultshift') || name.includes('turnopredeterminado');
}

function shiftEntryText117(record: UnknownRecord): string {
  const label = pickHelpText117(record, ['label', 'name', 'title', 'nombre', 'etiqueta', 'shift', 'turno', 'franja', 'descripcion', 'description']);
  const idText = pickHelpText117(record, ['id', 'key', 'code']);
  const safeId = idText && !/^[0-9a-f-]{16,}$/i.test(idText) && !/^\d+$/.test(idText) ? idText : '';
  const shownLabel = label || safeId;
  const start = pickHelpText117(record, ['start', 'startTime', 'startsAt', 'from', 'desde', 'hora', 'time', 'horaInicio', 'hora_inicio', 'inicio', 'begin', 'at', 'hour']);
  const end = pickHelpText117(record, ['end', 'endTime', 'endsAt', 'to', 'hasta', 'horaFin', 'hora_fin', 'fin', 'until', 'hourEnd']);
  const range = start && end ? `${start}–${end}` : start || end;
  const capacity = pickHelpText117(record, ['capacity', 'cupo', 'capacidad', 'limit', 'limite', 'max', 'maxOrders']);
  const daysValue = lookupHelpKey117(record, ['days', 'dias', 'weekdays', 'diasSemana']);
  const days = typeof daysValue === 'string' ? cleanHelpText117(daysValue) : Array.isArray(daysValue) ? daysValue.map(cleanHelpText117).filter(Boolean).join(', ') : '';
  let line = shownLabel && range ? `${shownLabel}: ${range}` : shownLabel || range;
  if (days) line = line ? `${line} · ${days}` : days;
  if (capacity) line = line ? `${line} · cupo ${capacity}` : `Cupo ${capacity}`;
  return line;
}

function hasShiftEntryShape117(record: UnknownRecord): boolean {
  return ['label', 'name', 'title', 'nombre', 'etiqueta', 'start', 'startTime', 'from', 'desde', 'hora', 'time', 'end', 'endTime', 'to', 'hasta', 'horaFin', 'capacidad', 'capacity', 'cupo', 'shift', 'turno']
    .some((key) => {
      const value = lookupHelpKey117(record, [key]);
      if (value === undefined) return false;
      if ((key === 'shift' || key === 'turno') && typeof value === 'object' && value !== null) return false;
      return true;
    });
}

function humanKey117(key: string): string {
  const clean = key.replace(/[_-]+/g, ' ').trim();
  return clean ? clean.charAt(0).toLocaleUpperCase('es') + clean.slice(1) : key;
}

function visitDirectShifts117(input: unknown, out: string[], seen: Set<string>, visited: Set<unknown>, depth = 0): void {
  if (input === null || input === undefined || depth > 5) return;
  if (typeof input === 'string') {
    const parsed = parseMaybeJson117(input);
    if (parsed !== input) {
      if (typeof parsed === 'object' && parsed !== null) visitDirectShifts117(parsed, out, seen, visited, depth + 1);
      return;
    }
    pushUniqueText117(out, seen, input);
    return;
  }
  if (typeof input === 'number') {
    if (Number.isFinite(input)) pushUniqueText117(out, seen, input);
    return;
  }
  if (typeof input !== 'object' || visited.has(input)) return;
  visited.add(input);
  if (Array.isArray(input)) {
    for (const item of input) visitDirectShifts117(item, out, seen, visited, depth + 1);
    return;
  }
  const record = input as UnknownRecord;
  if (hasShiftEntryShape117(record)) {
    const line = shiftEntryText117(record);
    if (line) pushUniqueText117(out, seen, line);
    return;
  }
  let handledWrapper = false;
  for (const [key, value] of Object.entries(record)) {
    if (isShiftKey117(key)) {
      handledWrapper = true;
      visitDirectShifts117(value, out, seen, visited, depth + 1);
    }
  }
  if (handledWrapper) return;
  // Un mapa de turnos { manana: '08:30', tarde: '16:00' } también es contexto real.
  const entries = Object.entries(record);
  if (entries.length > 0 && entries.length <= 16) {
    for (const [key, value] of entries) {
      if (typeof value === 'string' || typeof value === 'number') {
        const text = cleanHelpText117(value);
        if (text) pushUniqueText117(out, seen, `${humanKey117(key)}: ${text}`);
      } else if (value && typeof value === 'object' && !Array.isArray(value)) {
        const line = shiftEntryText117(value as UnknownRecord);
        if (line) pushUniqueText117(out, seen, `${humanKey117(key)}: ${line}`);
      }
    }
  }
}

function collectShiftKeys117(input: unknown, out: string[], seen: Set<string>, visited: Set<unknown>, depth = 0): void {
  if (input === null || input === undefined || depth > 5) return;
  const parsed = parseMaybeJson117(input);
  if (parsed !== input) {
    collectShiftKeys117(parsed, out, seen, visited, depth + 1);
    return;
  }
  if (typeof input !== 'object' || visited.has(input)) return;
  visited.add(input);
  if (Array.isArray(input)) {
    for (const item of input) collectShiftKeys117(item, out, seen, visited, depth + 1);
    return;
  }
  for (const [key, value] of Object.entries(input as UnknownRecord)) {
    if (isShiftKey117(key)) {
      visitDirectShifts117(value, out, seen, new Set<unknown>(), depth + 1);
    } else if (value && typeof value === 'object') {
      collectShiftKeys117(value, out, seen, visited, depth + 1);
    }
  }
}

/** Turnos reales recibidos directamente (de `orderData.shifts` o de props). */
export function formatHelpShifts117(...sources: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const source of sources) visitDirectShifts117(source, out, seen, new Set<unknown>());
  return out;
}

/** Busca turnos reales dentro de contenedores de `setting` o reglas, sin inventar valores. */
export function findHelpShifts117(...containers: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const container of containers) collectShiftKeys117(container, out, seen, new Set<unknown>());
  return out;
}

function seasonEntryText117(record: UnknownRecord): string {
  const label = pickHelpText117(record, ['label', 'name', 'title', 'nombre', 'etiqueta', 'temporada', 'season', 'id']);
  const safeLabel = label && !/^[0-9a-f-]{16,}$/i.test(label) && !/^\d+$/.test(label) ? label : '';
  const start = pickHelpText117(record, ['start', 'startDate', 'startsAt', 'from', 'desde', 'inicio', 'fechaInicio', 'dateFrom']);
  const end = pickHelpText117(record, ['end', 'endDate', 'endsAt', 'to', 'hasta', 'fin', 'fechaFin', 'dateTo']);
  const range = start && end ? `${start}–${end}` : start ? `desde ${start}` : end ? `hasta ${end}` : '';
  if (safeLabel && range) return `${safeLabel}: ${range}`;
  return safeLabel || range;
}

function visitDirectSeasons117(input: unknown, out: string[], seen: Set<string>, visited: Set<unknown>, depth = 0): void {
  if (input === null || input === undefined || depth > 5) return;
  if (typeof input === 'string') {
    const parsed = parseMaybeJson117(input);
    if (parsed !== input) {
      visitDirectSeasons117(parsed, out, seen, visited, depth + 1);
      return;
    }
    pushUniqueText117(out, seen, input);
    return;
  }
  if (typeof input !== 'object' || visited.has(input)) return;
  visited.add(input);
  if (Array.isArray(input)) {
    for (const item of input) visitDirectSeasons117(item, out, seen, visited, depth + 1);
    return;
  }
  const record = input as UnknownRecord;
  const entry = seasonEntryText117(record);
  if (entry) {
    pushUniqueText117(out, seen, entry);
    return;
  }
  for (const [key, value] of Object.entries(record)) {
    const name = normalizeHelpKey117(key);
    const valueIsObject = typeof value === 'object' && value !== null;
    if (name.includes('season') || name.includes('temporada') || name === 'items' || name === 'periods' || name === 'ranges') {
      if (valueIsObject || typeof value === 'string') {
        visitDirectSeasons117(value, out, seen, visited, depth + 1);
      }
    }
  }
}

function collectSeasonKeys117(input: unknown, out: string[], seen: Set<string>, visited: Set<unknown>, depth = 0): void {
  if (input === null || input === undefined || depth > 5) return;
  const parsed = parseMaybeJson117(input);
  if (parsed !== input) {
    collectSeasonKeys117(parsed, out, seen, visited, depth + 1);
    return;
  }
  if (typeof input !== 'object' || visited.has(input)) return;
  visited.add(input);
  if (Array.isArray(input)) {
    for (const item of input) collectSeasonKeys117(item, out, seen, visited, depth + 1);
    return;
  }
  for (const [key, value] of Object.entries(input as UnknownRecord)) {
    const name = normalizeHelpKey117(key);
    if ((name.includes('season') || name.includes('temporada')) && !name.includes('day') && !name.includes('dia') && !name.includes('window') && !name.includes('rango')) {
      visitDirectSeasons117(value, out, seen, new Set<unknown>(), depth + 1);
    } else if (value && typeof value === 'object') {
      collectSeasonKeys117(value, out, seen, visited, depth + 1);
    }
  }
}

/** Temporadas reales recibidas directamente por contexto. */
export function formatHelpSeasons117(...sources: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const source of sources) visitDirectSeasons117(source, out, seen, new Set<unknown>());
  return out;
}

/** Busca temporadas con nombre/rango dentro de `setting` o reglas. */
export function findHelpSeasons117(...containers: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const container of containers) collectSeasonKeys117(container, out, seen, new Set<unknown>());
  return out;
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value).replace('.', ',');
}

function finiteNumber117(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function advancePhrase(days: number): string {
  return days === 1 ? 'un día de anticipación' : `${formatNumber(days)} días de anticipación`;
}

function weekPhrase(days: number): string {
  if (days === 7) return 'siete días desde hoy';
  if (days === 1) return 'un día desde hoy';
  return `${formatNumber(days)} días desde hoy`;
}

function joinWithY117(items: readonly string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0]!;
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]!}`;
}

function zoneLabels117(...sources: unknown[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const visit = (input: unknown, depth = 0): void => {
    if (input === null || input === undefined || depth > 4) return;
    if (typeof input === 'string') {
      const parsed = parseMaybeJson117(input);
      if (parsed !== input) visit(parsed, depth + 1);
      else pushUniqueText117(out, seen, input);
      return;
    }
    if (Array.isArray(input)) {
      for (const item of input) visit(item, depth + 1);
      return;
    }
    if (typeof input === 'object') {
      const record = input as UnknownRecord;
      const label = pickHelpText117(record, ['label', 'name', 'title', 'nombre', 'etiqueta', 'zona', 'zone']);
      if (label) pushUniqueText117(out, seen, label);
      else for (const value of Object.values(record)) if (value && typeof value === 'object') visit(value, depth + 1);
    }
  };
  for (const source of sources) visit(source);
  return out;
}

/** Párrafos reales de «Supuestos de operación»: datos del taller o ausencia honesta, nunca rellenos fijos. */
export function helpAssumptions117(
  props: Pick<Help117Props, 'settings' | 'quote' | 'preferences' | 'shifts' | 'season' | 'seasons' | 'context'>,
): string[] {
  const paragraphs: string[] = [];
  const shifts = Array.from(new Set(formatHelpShifts117(
    props.shifts,
    props.context?.shifts,
    props.quote?.shifts,
  )));
  if (shifts.length > 0) {
    paragraphs.push(`Los turnos configurados del taller son: ${joinWithY117(shifts)}. Revisa los turnos y las zonas antes de apartar.`);
  } else {
    paragraphs.push('Este taller todavía no tiene turnos configurados.');
  }
  const zones = zoneLabels117(props.context?.zones);
  if (zones.length > 0) paragraphs.push(`Las zonas configuradas son: ${joinWithY117(zones)}.`);

  const depositPercent = finiteNumber117(props.settings?.depositPercent);
  const advanceDays = finiteNumber117(props.settings?.advanceDays);
  const retentionDays = finiteNumber117(props.settings?.retentionDays);
  if (depositPercent !== null && advanceDays !== null && retentionDays !== null) {
    paragraphs.push(`El taller empieza con ${formatNumber(depositPercent)} % de anticipo, ${advancePhrase(advanceDays)} y ${formatNumber(retentionDays)} días para retirar datos de entrega.`);
    paragraphs.push('Puedes editar esas reglas.');
  } else {
    paragraphs.push(depositPercent !== null
      ? `El taller empieza con ${formatNumber(depositPercent)} % de anticipo.`
      : 'El porcentaje de anticipo no está configurado en este taller.');
    paragraphs.push(advanceDays !== null
      ? `El taller pide ${advancePhrase(advanceDays)}.`
      : 'Los días de anticipación no están configurados en este taller.');
    paragraphs.push(retentionDays !== null
      ? `Hay ${formatNumber(retentionDays)} días para retirar datos de entrega.`
      : 'Los días para retirar datos de entrega no están configurados en este taller.');
    if (depositPercent !== null || advanceDays !== null || retentionDays !== null) paragraphs.push('Puedes editar las reglas que estén configuradas.');
  }

  const weekDays = finiteNumber117(props.quote?.weekDays);
  const seasonDays = finiteNumber117(props.quote?.seasonDays);
  const seasons = Array.from(new Set(formatHelpSeasons117(
    props.season,
    props.seasons,
    props.context?.season,
    props.context?.seasons,
  )));
  paragraphs.push(weekDays !== null
    ? `La semana son ${weekPhrase(weekDays)}.`
    : 'La duración de la semana no está configurada en este taller.');
  paragraphs.push(seasonDays !== null
    ? `Ventas por temporada usa la fecha de entrega y abre con los últimos ${formatNumber(seasonDays)} días y hoy.`
    : 'La ventana de días de Ventas por temporada no está configurada en este taller.');
  if (seasons.length > 0) paragraphs.push(`Temporadas configuradas: ${joinWithY117(seasons)}.`);

  paragraphs.push('La compra excluye ramos listos.');
  const counterFullPayment = props.preferences?.counterFullPayment === true;
  const counterImmediatePickup = props.preferences?.counterImmediatePickup === true;
  const platformSeparateReceived = props.preferences?.platformSeparateReceived === true;
  paragraphs.push(`En mostrador ${counterFullPayment ? 'supuse pago completo' : 'no supuse pago completo'} y ${counterImmediatePickup ? 'recolección inmediata' : 'recolección programada'}.`);
  paragraphs.push(platformSeparateReceived ? 'En plataforma se anota por separado lo recibido.' : 'En plataforma lo recibido no se anota por separado.');
  return paragraphs;
}

export type HelpTopic = {
  id: string;
  title: string;
  short: string;
  paragraphs: readonly string[];
};

/** Diez temas P-134: respuesta breve de hasta 40 palabras y texto completo v1.17. */
export function helpTopics(props: Help117Props): HelpTopic[] {
  return [
    {
      id: 'ramo-entrega',
      title: 'Del ramo a la entrega',
      short: 'Elige un ramo, comparte la cotización desde Revisar mensaje y, tras «Ya la envié», elige la opción aceptada y aparta con el anticipo sugerido. En Agenda anotas el saldo y quién lo recibió.',
      paragraphs: [
        'Elige un ramo, ajusta una cantidad y añade otra opción.',
        'En Revisar mensaje, elige la foto y dónde incluir «Cómo comprar». Toca Compartir y elige WhatsApp.',
        'Cuando confirmes con «Ya la envié», búscala en Cotizar, Por responder.',
        'Elige la opción aceptada y aparta para mañana. Usa el anticipo sugerido y busca el folio en Agenda.',
        'Anota el saldo, prepara el ramo y confirma quién lo recibió. Reabre el comprobante.',
      ],
    },
    {
      id: 'mi-pagina',
      title: 'Mi página',
      short: 'Mi página reúne tus ramos, fotos, reseñas y publicaciones. Se edita desde Más; la vista previa es local y no publica nada.',
      paragraphs: [
        'Mi página reúne los ramos visibles, la vitrina, las fotos, las reseñas y las publicaciones del taller.',
        'Se edita desde Más, en «Mi página». La vista previa es local, muestra el borrador dentro de Mi página y no publica cambios.',
        'Los cambios de una sección se guardan con su botón y se conservan al volver.',
      ],
    },
    {
      id: 'donde-esta-cada-cosa',
      title: 'Dónde está cada cosa',
      short: 'Cotizar: fotos, presupuesto y receta. Agenda: entregas, pagos, comprobantes y compras. Clientes: historial y notas. En Más: Compras, Flores e insumos, Administrar ramos (recetas), Mi página, Reglas y precios, Avisos, Ajustes y Ayuda.',
      paragraphs: [
        'Cotizar abre las fotos, el presupuesto y la receta en blanco. Mis cotizaciones conserva versiones enviadas y borradores. Agenda reúne entregas, pagos, comprobantes y compras.',
        'Busca por folio, nombre del encargo, ramo, cliente, teléfono o fecha (día/mes/año). En Todos puedes filtrar por cobrar, entregados y atrasados.',
        'En Más, el grupo «El taller» reúne Compras, Flores e insumos y Administrar ramos (recetas y tamaños). En Compras puedes marcar insumos y abrir el desglose. Clientes guarda historial y notas. En Tu tienda y tus ventas están Mi página, Fechas y promociones, Ventas por temporada y Reglas y precios; Avisos está en Pedidos y cotizaciones. En Ajustes están la apariencia, la Agenda, el sonido, el PIN y el modo de descontar flores e insumos. Volver conserva la búsqueda.',
      ],
    },
    {
      id: 'por-que-cambia-la-pantalla',
      title: 'Por qué cambia la pantalla',
      short: 'Cada vista se ordena para su tarea: fotos en cuadrícula para reconocer el diseño, la agenda por turno, la receta con cantidades y precios alineados. La vista del cliente omite costos y notas internas.',
      paragraphs: [
        'Las fotos en cuadrícula ayudan a reconocer el diseño. La agenda usa filas ordenadas por turno para comparar domicilios y saldos. La receta alinea cantidades y precios.',
        'En teléfono, la acción principal queda abajo y a la derecha. La vista del cliente omite costos y notas internas.',
      ],
    },
    {
      id: 'precios-de-referencia',
      title: 'Precios de referencia',
      short: 'Los precios de referencia se cambian en Reglas y precios. Al ajustar la receta, el precio sugerido se actualiza y puedes volver a la sugerencia.',
      paragraphs: [
        'Revisa los precios de referencia y sus nombres en Reglas y precios. Cuando cambias la receta se actualiza el precio sugerido. Si eliges otro importe puedes volver a usar la sugerencia.',
      ],
    },
    {
      id: 'lectura-y-controles',
      title: 'Lectura y controles',
      short: 'La serifa y el azul son de MACA; el dorado acompaña avisos y opciones. Las etiquetas dicen qué cambió aun sin color. Tab avanza, Enter o espacio activan y Escape cierra. El texto grande está en Ajustes.',
      paragraphs: [
        'Los encabezados con serifa y el azul identifican MACA. El dorado acompaña avisos y opciones de presupuesto. Las etiquetas dicen qué cambió incluso sin color.',
        'Los controles principales miden al menos 56 px de alto y los secundarios, 48 px.',
        'Se usa Tab para avanzar, Enter o espacio para activar botones y Escape para cerrar o volver. Prueba el texto grande desde Ajustes, en «Cómo se ve».',
      ],
    },
    {
      id: 'supuestos-de-operacion',
      title: 'Supuestos de operación',
      short: 'El taller empieza con 50 % de anticipo, un día de anticipación y 30 días para retirar datos de entrega; puedes editar esas reglas. Ventas por temporada usa la fecha de entrega y abre con los últimos 30 días.',
      paragraphs: helpAssumptions117(props),
    },
    {
      id: 'primera-visita-regreso',
      title: 'Primera visita y regreso',
      short: 'Toca una foto para crear un borrador. En Mis cotizaciones retomas un presupuesto, aunque el apartado quedara a medias. Para cambiar el precio de una opción ya enviada, haz una copia. «Simular envío» ensaya sin salir.',
      paragraphs: [
        'En tu primera visita, la bienvenida presenta MACA. Puedes iniciar sesión, crear una cuenta o seguir sin cuenta si el taller lo permite. Sin cuenta, lo que hagas se queda en este navegador.',
        'Cuando vuelvas, entra con tu cuenta para recuperar lo tuyo o sigue sin cuenta en este teléfono. Si ya había trabajo sin cuenta y entras con una cuenta, MACA pregunta antes de llevarlo, dejarlo pendiente o borrarlo: nada se borra sin tu elección.',
        'Desde Volver a ver puedes recorrer el taller, ver otra vez la bienvenida o repasar cómo sale el precio. Cada recorrido tiene su Volver y no cambia los datos del taller.',
      ],
    },
    {
      id: 'alcance-de-la-demo',
      title: 'Alcance de la demo',
      short: 'La app no contacta al banco, la plataforma, Instagram ni WhatsApp. Mi página es una vista previa local y el historial vive en este navegador. Puedes reiniciar los datos en Pruebas sin cuenta, al entrar sin cuenta.',
      paragraphs: [
        'La app no contacta al banco, la plataforma, Instagram ni WhatsApp. Mi página es una vista previa local y el historial vive en este navegador.',
        'Puedes reiniciar los datos en Pruebas sin cuenta, al entrar sin cuenta.',
      ],
    },
    {
      id: 'trabajar-sin-internet',
      title: 'Trabajar sin internet',
      short: 'Lo que guardas se queda en este teléfono y se envía a tu cuenta cuando vuelve internet. En Ajustes ves cuántos cambios faltan por enviar.',
      paragraphs: [
        'Lo que guardas se queda en este teléfono y se envía a tu cuenta cuando vuelve internet.',
        'En Ajustes ves cuántos cambios faltan por enviar y puedes tocar «Guardar todo ahora» cuando haya conexión.',
        'El diagnóstico de esta pantalla revisa que todo guarde bien y solo muestra el detalle técnico si algo falla.',
      ],
    },
  ];
}

type HelpReplayStep117 = { title: string; body: string };

const HELP_REPLAY_STEPS117: Readonly<Record<'tour' | 'price', readonly HelpReplayStep117[]>> = {
  tour: [
    { title: 'Cotizar', body: 'Aquí empiezas: elige un ramo de tu catálogo, uno desde cero o por monto. Tus cotizaciones quedan abajo, en Mis cotizaciones.' },
    { title: 'Agenda', body: 'Cada pedido apartado, en su día y del color de su estado. Desliza un pedido para avanzarlo; tócalo para cobrar o entregar.' },
    { title: 'Clientes', body: 'Busca por nombre o teléfono. En su ficha ves lo que tiene en curso, su Club Florece y cómo contactarla.' },
    { title: 'Más', body: 'Todo lo del taller: Mis cotizaciones, Avisos, Compras, Flores e insumos, Administrar ramos, Mi página, Reglas y precios, Ajustes y esta Ayuda.' },
  ],
  price: [
    { title: 'La receta', body: 'Elige un ramo, ajusta una cantidad y añade otra opción. Cada flor e insumo suma su costo.' },
    { title: 'Las referencias', body: 'Revisa los precios de referencia y sus nombres en Reglas y precios. Cuando cambias la receta se actualiza el precio sugerido.' },
    { title: 'El precio final', body: 'Si eliges otro importe puedes volver a usar la sugerencia. La compra excluye ramos listos.' },
    { title: 'Al apartar', body: 'Al apartar un pedido, el anticipo y la anticipación salen de las reglas reales del taller.' },
  ],
};

export type HelpReplay117Props = {
  kind: 'tour' | 'price';
  step: number;
  onStep(next: number): void;
  onBack(): void;
};

/** Panel del recorrido real: las pantallas se cambian desde el shell; aquí solo se guía y se vuelve a Ayuda. */
export function HelpReplay117({ kind, step, onStep, onBack }: HelpReplay117Props) {
  const steps = HELP_REPLAY_STEPS117[kind];
  const total = steps.length;
  const current = Math.max(0, Math.min(total - 1, Number.isFinite(step) ? Math.trunc(step) : 0));
  const item = steps[current]!;
  const title = kind === 'tour' ? 'Recorrer el taller' : 'Cómo sale el precio';
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true });
  }, [current]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onBack();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onBack]);

  return (
    <div
      className="buy117 help562 helpReplay117"
      data-testid="help-replay-panel"
      data-kind={kind}
      data-step={current}
    >
      <style>{`${purchaseStyle117}\n${helpStyle117}`}</style>
      <section
        ref={cardRef}
        className="helpReplayCard"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-replay-panel-title"
        tabIndex={-1}
      >
        <small className="helpReplayMeta" data-testid="help-replay-step">Paso {current + 1} de {total} · {item.title}</small>
        <h2 id="help-replay-panel-title">{title}</h2>
        <p>{item.body}</p>
        <div className="helpReplayActions">
          <button type="button" className="btn light" data-testid="help-replay-back" onClick={onBack}>Volver a Ayuda</button>
          {current > 0 ? (
            <button type="button" className="btn light" data-testid="help-replay-prev" onClick={() => onStep(current - 1)}>Anterior</button>
          ) : null}
          <button
            type="button"
            className="btn"
            data-testid="help-replay-next"
            onClick={() => {
              if (current >= total - 1) onBack();
              else onStep(current + 1);
            }}
          >
            {current >= total - 1 ? 'Terminar' : 'Siguiente'}
          </button>
        </div>
      </section>
    </div>
  );
}

export function Help117(props: Help117Props) {
  useKit118Surface();
  const topics = helpTopics(props);
  const [topicIndex, setTopicIndex] = useState<number | null>(null);
  const [topicFull, setTopicFull] = useState(false);
  const [confirmErase, setConfirmErase] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [eraseError, setEraseError] = useState('');
  const [erased, setErased] = useState(false);
  const [checks, setChecks] = useState<ContractResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);
  const tourRef = useRef<HTMLButtonElement>(null);
  const welcomeRef = useRef<HTMLButtonElement>(null);
  const priceRef = useRef<HTMLButtonElement>(null);
  const preferencesRef = useRef<HTMLButtonElement>(null);
  const startQuoteRef = useRef<HTMLButtonElement>(null);
  const saveCheckRef = useRef<HTMLButtonElement>(null);
  const eraseGuestRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const topicDialogRef = useRef<HTMLDialogElement>(null);
  const topicOpenerRef = useRef<HTMLButtonElement | null>(null);
  const topicAnswerRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const erasingRef = useRef(false);
  const reviewing = useRef(false);
  const alive = useRef(true);
  const guest = props.guest;
  const canErase = guest && props.guestEraseAuthorized !== false && typeof props.onEraseGuestSpace === 'function';
  const large = props.preferences.large === true;
  const wrong = checks?.filter((result) => !result.ok) ?? [];
  const onReplayPrice = props.onReplayPrice ?? props.onReplayQuote;
  const guestSummary = (props.guestEraseSummary ?? props.context?.guestSummary ?? '').trim();

  async function review() {
    if (reviewing.current) return;
    reviewing.current = true;
    setRunning(true);
    setProblem(false);
    setChecks(null);
    const disposers: Array<() => Promise<void>> = [];
    try {
      const results = await runContractSuite(async () => {
        const scratch = await openScratchStore();
        disposers.push(scratch.dispose);
        return scratch.store;
      });
      if (alive.current) setChecks(results);
    } catch {
      if (alive.current) setProblem(true);
    } finally {
      for (const dispose of disposers) await dispose().catch(() => undefined);
      reviewing.current = false;
      if (alive.current) setRunning(false);
    }
  }

  useEffect(() => {
    alive.current = true;
    const targets: Record<Help117FocusTarget, HTMLButtonElement | null> = {
      back: backRef.current,
      tour: tourRef.current,
      welcome: welcomeRef.current,
      price: priceRef.current,
      preferences: preferencesRef.current,
      startQuote: startQuoteRef.current,
      saveCheck: saveCheckRef.current,
      eraseGuest: eraseGuestRef.current,
    };
    const wanted = targets[props.initialFocus ?? 'back'];
    const target = wanted && !wanted.disabled ? wanted : backRef.current;
    target?.focus({ preventScroll: true });
    return () => {
      alive.current = false;
    };
    // Solo al montar o si el shell pide otro foco de regreso.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.initialFocus]);

  useEffect(() => {
    if (!canErase && confirmErase) {
      setConfirmErase(false);
      setEraseError('');
      setErasing(false);
      erasingRef.current = false;
    }
  }, [canErase, confirmErase]);

  useEffect(() => {
    if (!confirmErase) {
      if (restoreFocus.current) {
        restoreFocus.current = false;
        (triggerRef.current ?? eraseGuestRef.current)?.focus();
      }
      return;
    }
    cancelRef.current?.focus();
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (erasingRef.current) return;
      restoreFocus.current = true;
      setEraseError('');
      setConfirmErase(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmErase]);

  useEffect(() => {
    if (topicIndex === null) return;
    const dialog = topicDialogRef.current;
    const opener = topicOpenerRef.current;
    if (dialog && !dialog.open) {
      try {
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
      } catch {
        dialog.setAttribute('open', '');
      }
    }
    dialog?.querySelector<HTMLButtonElement>('[data-testid="help-topic-close"]')?.focus({ preventScroll: true });
    return () => {
      if (dialog?.open) {
        try {
          if (typeof dialog.close === 'function') dialog.close();
          else dialog.removeAttribute('open');
        } catch {
          dialog.removeAttribute('open');
        }
      }
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [topicIndex]);

  useEffect(() => {
    if (confirmErase || topicIndex !== null) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      props.onBack();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmErase, topicIndex, props.onBack]);

  function openTopic(index: number, opener: HTMLButtonElement) {
    topicOpenerRef.current = opener;
    setTopicFull(false);
    setTopicIndex(index);
  }

  function closeTopic() {
    setTopicIndex(null);
    setTopicFull(false);
  }

  function askErase() {
    if (!canErase || erasingRef.current) return;
    setErased(false);
    setEraseError('');
    setConfirmErase(true);
  }

  function cancelErase() {
    if (erasingRef.current) return;
    restoreFocus.current = true;
    setEraseError('');
    setConfirmErase(false);
  }

  async function confirmEraseNow() {
    const action = props.onEraseGuestSpace;
    if (erasingRef.current || !props.guest || props.guestEraseAuthorized === false || typeof action !== 'function') return;
    erasingRef.current = true;
    setErasing(true);
    setEraseError('');
    try {
      await action();
      if (!alive.current) return;
      restoreFocus.current = true;
      setConfirmErase(false);
      setErased(true);
    } catch (error) {
      if (!alive.current) return;
      setEraseError(error instanceof Error && error.message.trim() !== '' ? error.message.trim() : 'No pude vaciar el espacio. Vuelve a intentarlo.');
    } finally {
      erasingRef.current = false;
      if (alive.current) setErasing(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Escape' || confirmErase || event.defaultPrevented) return;
    event.preventDefault();
    props.onBack();
  }

  return (
    <div
      className="buy117 help562 k118"
      data-workshop-screen="Help117"
      data-testid="help-page"
      data-large={large ? 'true' : 'false'}
      onKeyDown={handleKeyDown}
    >
      <style>{`${purchaseStyle117}\n${helpStyle117}\n${helpV118Style}`}</style>
      <main className="wrap">
        <header className="head">
          <button ref={backRef} type="button" className="link back" data-testid="help-back" onClick={props.onBack}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 12H4m7-7-7 7 7 7" />
            </svg>
            Volver
          </button>
          <h1 data-testid="help-title">Ayuda y recorrido</h1>
        </header>

        <section className="panel stack" data-testid="help-replay" aria-labelledby="help-replay-title">
          <h2 id="help-replay-title">Volver a ver</h2>
          <div className="helpRoutes">
            <button
              ref={tourRef}
              type="button"
              className="btn light helpRoute"
              data-testid="help-replay-tour"
              aria-label="Recorrer el taller"
              disabled={!props.onReplayTour}
              onClick={() => props.onReplayTour?.()}
            >
              <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 13l11-4 14 4 11-4v27l-11 4-14-4-11 4z" fill="#f6ecd2" /><path d="M17 9v27M31 13v27" /><path d="M10 30c4-1 5-7 10-6s6 6 11 3 5-8 8-9" stroke="#b3412e" strokeDasharray="2.5 3" /><path d="M36 16l4 4M40 16l-4 4" stroke="#b3412e" /></svg>
              <span>Recorrer el taller</span>
              <small>Las cuatro pestañas, paso a paso</small>
            </button>
            <button
              ref={welcomeRef}
              type="button"
              className="btn light helpRoute"
              data-testid="help-replay-welcome"
              aria-label="Bienvenida"
              disabled={!props.onReplayWelcome}
              onClick={() => props.onReplayWelcome?.()}
            >
              <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="10" y="6" width="27" height="36" rx="3" fill="#d2a86a" /><path d="M14 6v36" strokeDasharray="2 2.5" /><rect x="17" y="13" width="15" height="8" rx="1.5" fill="#fffdf7" /><path d="M20 17h9" /><rect x="33" y="5" width="4" height="38" rx="1" fill="#2f4766" stroke="#2f4766" /></svg>
              <span>Bienvenida</span>
              <small>Cómo entrar y recuperar lo tuyo</small>
            </button>
            <button
              ref={priceRef}
              type="button"
              className="btn light helpRoute"
              data-testid="help-replay-price"
              aria-label="Cómo sale el precio"
              disabled={!onReplayPrice}
              onClick={() => onReplayPrice?.()}
            >
              <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14 6c3 6-1 9 2 12" stroke="#a88458" /><path d="M9 18l9-6h20v28H18l-9-6z" fill="#f3dfbf" /><circle cx="15" cy="24" r="2" /><path d="M29 21.5c-1.5-1.5-6-1.5-6 1.5s6 1.5 6 4.5-4.5 3-6 1.5M26 19v14" /></svg>
              <span data-testid="help-replay-quote">Cómo sale el precio</span>
              <small>Recetas, referencias y precio final</small>
            </button>
          </div>
        </section>

        <div className="panel stack helpMain" data-testid="help-main">
          <section className="stack" aria-labelledby="help-questions-title">
            <h2 id="help-questions-title" className="k-helpHeading">Preguntas</h2>
            <p className="k-helpSub">Toca una hojita para leer su respuesta.</p>
            <div className="stack helpTopics" data-testid="help-topics">
              {topics.map((topic, index) => (
                <button
                  key={topic.id}
                  type="button"
                  className="k-helpTopic"
                  data-testid={`help-topic-${topic.id}`}
                  aria-label={`${topic.title}. Leer la respuesta`}
                  onClick={(event) => openTopic(index, event.currentTarget)}
                >
                  <span className="k-helpCirc" aria-hidden="true">
                    <svg viewBox="0 0 56 50"><path d="M40 6C27 1 8 6 6 22s14 25 29 22 17-15 13-26C45 9 36 5 26 7" /></svg>
                    <b>?</b>
                  </span>
                  <span className="k-helpQ">{topic.title}</span>
                </button>
              ))}
            </div>
          </section>
          <section className="stack helpStorage" data-testid="help-storage" aria-labelledby="help-storage-title">
            <h2 id="help-storage-title">Lo que guardas</h2>
            <p>{storageLine}</p>
            <button
              ref={saveCheckRef}
              type="button"
              className="btn light helpCheck"
              data-testid="help-save-check"
              disabled={running}
              aria-busy={running ? 'true' : undefined}
              onClick={() => void review()}
            >
              {running ? 'Revisando…' : 'Revisar que todo guarde bien'}
            </button>
            {problem ? (
              <p className="helpError" role="alert" data-testid="help-save-problem">
                No pude hacer la revisión. Vuelve a intentarlo.
              </p>
            ) : null}
            {checks && wrong.length === 0 ? (
              <p className="helpStatus" role="status" data-testid="help-save-status">Todo guarda bien.</p>
            ) : null}
            {wrong.length > 0 ? (
              <div className="stack" data-testid="help-save-error">
                <p className="helpError" role="alert">Algo no guarda bien. Manda una captura de esta pantalla a quien te ayuda con MACA.</p>
                {wrong.map((result) => (
                  <p key={result.name} className="helpMeta">{result.name}: {result.error}</p>
                ))}
              </div>
            ) : null}
          </section>
          {guest ? (
            <details className="panel stack helpGuest" id="exercise115" data-testid="help-guest">
              <summary><span>Pruebas sin cuenta</span></summary>
              <div className="stack helpGuestBody">
                <div className="panel stack">
                  <h2>Pruebas en este teléfono</h2>
                  {props.guestUpdatedAt ? (
                    <p className="helpMeta" data-testid="help-guest-updated">
                      <span>Última actualización:</span> {props.guestUpdatedAt}
                    </p>
                  ) : null}
                  {canErase ? (
                    confirmErase ? (
                      <div
                        className="helpConfirm"
                        role="alertdialog"
                        aria-labelledby="help-erase-title"
                        aria-describedby="help-erase-desc"
                        data-testid="help-erase-confirm"
                      >
                        <h2 id="help-erase-title">¿Vaciar el espacio sin cuenta?</h2>
                        <p id="help-erase-desc">
                          Se borrarán solo los datos locales de invitado guardados en este navegador{guestSummary ? `: ${guestSummary}` : ''}. Esta acción no se puede deshacer y no afecta ninguna cuenta.
                        </p>
                        {eraseError ? <p className="helpError" role="alert">{eraseError}</p> : null}
                        <div className="helpConfirmActions">
                          <button
                            ref={cancelRef}
                            type="button"
                            className="btn light"
                            data-testid="help-erase-cancel"
                            onClick={cancelErase}
                            disabled={erasing}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            className="btn helpDangerSolid"
                            data-testid="help-erase-confirm-button"
                            onClick={() => void confirmEraseNow()}
                            disabled={erasing}
                            aria-busy={erasing ? 'true' : undefined}
                          >
                            {erasing ? 'Vaciando…' : 'Sí, vaciar el espacio sin cuenta'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {erased ? (
                          <p className="helpStatus" role="status" data-testid="help-erase-status">
                            Espacio sin cuenta vaciado en este teléfono.
                          </p>
                        ) : null}
                        <button
                          ref={triggerRef}
                          type="button"
                          className="btn light helpDanger"
                          data-testid="help-erase-guest"
                          aria-haspopup="dialog"
                          onClick={askErase}
                        >
                          Vaciar el espacio sin cuenta
                        </button>
                      </>
                    )
                  ) : (
                    <p className="helpMeta">El vaciado local no está disponible en este teléfono.</p>
                  )}
                </div>
              </div>
            </details>
          ) : null}
          <div className="helpActions">
            <button
              ref={startQuoteRef}
              type="button"
              className="btn helpPrimary"
              data-testid="help-start-quote"
              disabled={!props.onStartQuote}
              onClick={() => props.onStartQuote?.()}
            >
              Empezar a cotizar
            </button>
            <button
              ref={preferencesRef}
              type="button"
              className="link helpPreferences"
              data-testid="help-preferences"
              disabled={!props.onPreferences}
              onClick={() => props.onPreferences?.()}
            >
              Preferencias
            </button>
          </div>
        </div>

        <footer className="helpVersion" data-testid="help-version">Versión {APP_VERSION} · Web</footer>
      </main>
      {topicIndex !== null && topics[topicIndex] ? (
        <dialog
          ref={topicDialogRef}
          className="k-helpTopicDialog"
          aria-labelledby="help-topic-dialog-title"
          onCancel={(event) => { event.preventDefault(); closeTopic(); }}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            closeTopic();
          }}
        >
          <div className="k-helpTopicBody">
            <h2 id="help-topic-dialog-title">
              <span className="k-helpCirc" aria-hidden="true">
                <svg viewBox="0 0 56 50"><path d="M40 6C27 1 8 6 6 22s14 25 29 22 17-15 13-26C45 9 36 5 26 7" /></svg>
                <b>?</b>
              </span>
              <span>{topics[topicIndex]!.title}</span>
            </h2>
            <div ref={topicAnswerRef} className="k-helpAnswer" tabIndex={-1} aria-live="polite" data-testid="help-topic-answer">
              {topicFull ? (
                topics[topicIndex]!.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
              ) : (
                <p>{topics[topicIndex]!.short}</p>
              )}
            </div>
            <div className="k-helpMore">
              {!topicFull && topics[topicIndex]!.paragraphs.join(' ') !== topics[topicIndex]!.short ? (
                <button
                  type="button"
                  className="link"
                  data-testid="help-topic-full"
                  onClick={() => {
                    setTopicFull(true);
                    if (typeof requestAnimationFrame === 'function') {
                      requestAnimationFrame(() => topicAnswerRef.current?.focus({ preventScroll: true }));
                    }
                  }}
                >
                  Leer la respuesta completa
                </button>
              ) : null}
              <button
                type="button"
                className="btn light"
                data-testid="help-topic-close"
                onClick={closeTopic}
              >
                Volver a Ayuda
              </button>
            </div>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}
