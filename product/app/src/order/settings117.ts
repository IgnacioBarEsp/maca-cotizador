// Ajustes del taller v1.17 (#557): lógica pura de apariencia, entrada sin cuenta, modo de descuento y listas.
import type { Mode541, Stock541 } from '../../../shared/src/domain/shelf117';

export type Apariencia117 = 'Día' | 'Noche' | 'Como mi dispositivo';

export const APARIENCIAS117: readonly Apariencia117[] = ['Día', 'Noche', 'Como mi dispositivo'];
export const APARIENCIA_POR_DEFECTO117: Apariencia117 = 'Día';

export function esApariencia117(value: unknown): value is Apariencia117 {
  return value === 'Día' || value === 'Noche' || value === 'Como mi dispositivo';
}

/** Valor `appearance` del almacén de preferencias de #548, el mismo que pinta toda la web. */
export type AparienciaPrefs117 = 'day' | 'night' | 'device';

export function aparienciaDesdePrefs117(value: AparienciaPrefs117): Apariencia117 {
  if (value === 'night') return 'Noche';
  if (value === 'device') return 'Como mi dispositivo';
  return 'Día';
}

export function aparienciaAPrefs117(value: Apariencia117): AparienciaPrefs117 {
  if (value === 'Noche') return 'night';
  if (value === 'Como mi dispositivo') return 'device';
  return 'day';
}

/** Hasta 850 px la opción del dispositivo se llama «Como en este teléfono»; conserva el mismo valor. */
export function esTelefono117(width: number): boolean {
  return width <= 850;
}

export function etiquetaApariencia117(value: Apariencia117, telefono: boolean): string {
  if (value !== 'Como mi dispositivo') return value;
  return telefono ? 'Como en este teléfono' : 'Como en este dispositivo';
}

export const NOTA_INVITADO117 = 'Solo en este navegador. Sin cuenta se usa un espacio separado.';
export const NOTA_INVITADO_NO_DISPONIBLE117 = 'La entrada sin cuenta no está disponible en este despliegue.';

/** La preferencia local solo enciende la entrada sin cuenta si el despliegue ya la permite. */
export function estadoInvitado117(
  allowGuest: boolean,
  guestOn: boolean,
): { checked: boolean; disabled: boolean; nota: string } {
  if (!allowGuest) {
    return { checked: false, disabled: true, nota: NOTA_INVITADO_NO_DISPONIBLE117 };
  }
  return { checked: guestOn, disabled: false, nota: NOTA_INVITADO117 };
}

export const MODOS_DESCUENTO117: readonly Mode541[] = ['Al entregar', 'Al marcar listo', 'Manual'];
export const MODO_DESCUENTO_POR_DEFECTO117: Mode541 = 'Al entregar';
export const NOTA_RAMOS_LISTOS117 = 'Los ramos ya listos conservan su ajuste.';

export function esModoDescuento117(value: unknown): value is Mode541 {
  return value === 'Al entregar' || value === 'Al marcar listo' || value === 'Manual';
}

export function ayudaModoDescuento117(mode: Mode541): string {
  if (mode === 'Al entregar') {
    return 'Al marcar listo, se apartan los insumos. Se descuentan al confirmar la entrega o la recolección.';
  }
  if (mode === 'Al marcar listo') {
    return 'Al volver a preparación, se repone lo descontado.';
  }
  return 'Tú actualizas las cantidades en Compras.';
}

export function ayudaModoDescuentoCompleta117(mode: Mode541): string {
  return `${ayudaModoDescuento117(mode)} ${NOTA_RAMOS_LISTOS117}`;
}

/** Último modo por vigencia (el de mayor instante; en empate gana el que aparece después). */
export function modoDescuentoActual117(modes: readonly (readonly [number, Mode541])[]): Mode541 {
  let mode: Mode541 = MODO_DESCUENTO_POR_DEFECTO117;
  let bestTime = Number.NEGATIVE_INFINITY;
  for (const entry of modes) {
    const time = entry[0];
    const entryMode = entry[1];
    if (time >= bestTime) {
      bestTime = time;
      mode = entryMode;
    }
  }
  return mode;
}

export function modoDesdeStock117(stock: Stock541 | null | undefined): Mode541 {
  return stock ? modoDescuentoActual117(stock.modes) : MODO_DESCUENTO_POR_DEFECTO117;
}

export type ListaTaller117 = 'models' | 'stock' | 'clients';
export const LISTAS_TALLER117: readonly ListaTaller117[] = ['models', 'stock', 'clients'];

export const NOMBRES_LISTA117: Record<ListaTaller117, string> = {
  models: 'Ramos',
  stock: 'Flores e insumos',
  clients: 'Clientes',
};

export type ModoLista117 = 'clear' | 'recover';
export const PALABRA_LISTA117: Record<ModoLista117, string> = {
  clear: 'BORRAR',
  recover: 'RECUPERAR',
};

export const CONSERVA_LISTAS117 = 'Se conservan los pedidos, los cobros y las cotizaciones.';

export function subtituloLista117(count: number): string {
  return `${count} en la lista · Gestionar y recuperar`;
}

export function conteoActualLista117(count: number): string {
  return `${count} en la lista actual`;
}

export function textoAntesDespues117(list: ListaTaller117, now: number, after: number): string {
  return `${NOMBRES_LISTA117[list]} · ${now} ahora → ${after} después`;
}

/** «Después» al recuperar es la lista actual más los registros recuperados (borro 30, creo 2, recupero → 32). */
export function despuesLista117(mode: ModoLista117, current: number, recovered: number | null | undefined): number {
  if (mode === 'clear') return 0;
  const base = Number.isFinite(current) ? Math.max(0, Math.trunc(current)) : 0;
  const rows = Number.isFinite(recovered) ? Math.max(0, Math.trunc(recovered ?? 0)) : 0;
  return base + rows;
}

export function normalizarConfirmacion117(text: string): string {
  return text.trim().toUpperCase();
}

export function confirmacionListaValida117(mode: ModoLista117, text: string): boolean {
  return normalizarConfirmacion117(text) === PALABRA_LISTA117[mode];
}

export function efectoLista117(list: ListaTaller117, mode: ModoLista117): string {
  if (list === 'models') {
    return mode === 'clear'
      ? 'También dejarán de verse en Mi página.'
      : 'Mi página recuperará la visibilidad anterior de los ramos.';
  }
  if (list === 'stock') {
    return mode === 'clear'
      ? 'Las recetas sin insumos activos quedan en pausa. Las existencias se conservan.'
      : 'Las recetas vuelven a contar con los insumos recuperados. Las existencias se conservan.';
  }
  return 'Las fichas vinculadas al historial se conservan en sus pedidos y cotizaciones.';
}

/** Lo que de verdad hace cada confirmación; sustituye a «Guardaremos la lista actual para deshacer». */
export function aclaracionConfirmacionLista117(mode: ModoLista117): string {
  return mode === 'clear'
    ? 'Los registros pasan a la Papelera. Podrás recuperar este lote mientras siga allí.'
    : 'Solo vuelven a la lista los registros del último lote que sigan en la Papelera.';
}

export function textoCopiaLista117(rows: number, atLabel: string): string {
  return `${rows} ${rows === 1 ? 'registro' : 'registros'} · ${atLabel}`;
}

export const NOTA_MODO_BLOQUEADO117 =
  'Solo una administradora o quien tiene permiso de catálogo puede cambiar esto.';
export const AVISO_MODO_GUARDADO117 = 'Modo de descuento guardado.';

export function avisoLote117(list: ListaTaller117, mode: ModoLista117, recovered: number): string {
  if (mode === 'clear') return `${NOMBRES_LISTA117[list]} en la Papelera.`;
  const rows = Number.isFinite(recovered) ? Math.max(0, Math.trunc(recovered)) : 0;
  return `Lista recuperada · ${rows} ${rows === 1 ? 'registro' : 'registros'}`;
}

// Lotes de #557 sobre la Papelera de #555 (`binnedAt117` y `binBatch117`). El `batchId` sale de
// `createBinBatch117` (#555); la meta local guarda el último lote de cada lista por ese id y «Recuperar»
// solo toca los registros de ese lote que sigan en la Papelera. El host cuenta en el almacén local tras
// encolar, no en la respuesta del servidor.
export type RegistroLista117 = {
  id: string;
  deleted?: boolean;
  binnedAt117?: string | null;
  binBatch117?: string | null;
};

export type EscrituraLote117 = {
  id: string;
  fields: { binnedAt117: string | null; binBatch117: string | null };
};

export type LoteLista117 = { batchId: string; rows: number; at: string };
export type MetaLotes117 = Partial<Record<ListaTaller117, LoteLista117 | null>>;

export function registroActivo117(record: RegistroLista117): boolean {
  return record.deleted !== true && !record.binnedAt117;
}

export function contarActivos117(records: readonly RegistroLista117[]): number {
  let total = 0;
  for (const record of records) if (registroActivo117(record)) total += 1;
  return total;
}

export function crearBorradoLote117(
  records: readonly RegistroLista117[],
  batchId: string,
  at: string,
): { escrituras: EscrituraLote117[]; lote: LoteLista117 } {
  const active = records.filter(registroActivo117);
  return {
    escrituras: active.map((record) => ({
      id: record.id,
      fields: { binnedAt117: at, binBatch117: batchId },
    })),
    lote: { batchId, rows: active.length, at },
  };
}

export function guardarLoteMeta117(meta: MetaLotes117 | null | undefined, list: ListaTaller117, lote: LoteLista117): MetaLotes117 {
  return { ...(meta ?? {}), [list]: lote };
}

export function loteMeta117(meta: MetaLotes117 | null | undefined, list: ListaTaller117): LoteLista117 | null {
  return meta?.[list] ?? null;
}

/** Registros del último lote que siguen en la Papelera (no recuperados ni movidos por separado). */
export function recuperablesLote117(records: readonly RegistroLista117[], lote: LoteLista117 | null | undefined): RegistroLista117[] {
  if (!lote || lote.batchId === '') return [];
  return records.filter(
    (record) =>
      record.deleted !== true &&
      Boolean(record.binnedAt117) &&
      record.binBatch117 === lote.batchId &&
      record.binnedAt117 === lote.at,
  );
}

export function crearRecuperacionLote117(
  records: readonly RegistroLista117[],
  lote: LoteLista117 | null | undefined,
): { escrituras: EscrituraLote117[]; recuperados: number; despues: number } {
  const still = recuperablesLote117(records, lote);
  const active = contarActivos117(records);
  return {
    escrituras: still.map((record) => ({
      id: record.id,
      fields: { binnedAt117: null, binBatch117: null },
    })),
    recuperados: still.length,
    despues: despuesLista117('recover', active, still.length),
  };
}

export function aplicarEscriturasLote117(
  records: readonly RegistroLista117[],
  escrituras: readonly EscrituraLote117[],
): RegistroLista117[] {
  const byId = new Map(escrituras.map((write) => [write.id, write]));
  return records.map((record) => {
    const write = byId.get(record.id);
    return write ? { ...record, ...write.fields } : record;
  });
}

/** «Quedaron N»: el host cuenta en el almacén local tras encolar las escrituras que sí entraron. */
export function quedaronTrasEncolar117(
  records: readonly RegistroLista117[],
  encoladas: readonly EscrituraLote117[],
): number {
  return contarActivos117(aplicarEscriturasLote117(records, encoladas));
}
