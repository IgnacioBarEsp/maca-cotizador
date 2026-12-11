// Lo que Catálogo dice y ordena después de una carga desde Excel (P-04 A, #245). Funciones puras, sin interfaz.

/** Lo que entró en la última carga va primero, en el orden de la hoja; lo demás conserva el orden de la búsqueda. */
export function newFirst<T extends { id: string }>(items: T[], newIds: readonly string[]): T[] {
  if (newIds.length === 0) return items;
  const order = new Map(newIds.map((id, index) => [id, index]));
  const fresh = items.filter((item) => order.has(item.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  return [...fresh, ...items.filter((item) => !order.has(item.id))];
}

/**
 * «Cargaste 11 de precios-diciembre.csv»: la línea que encabeza lo nuevo. El nombre del archivo no se parte en sus
 * guiones (un WORD JOINER tras cada uno) y va pegado a «de»; si no cabe entero, baja completo a la línea siguiente
 * (revisión Minor 4). Solo un nombre más ancho que la línea se corta, por el ajuste del navegador.
 */
export function loadHeadline(count: number, sourceLabel: string): string {
  if (sourceLabel === 'Lista pegada') return `Cargaste ${count} de tu lista pegada`;
  return `Cargaste ${count} de\u00a0${sourceLabel.replace(/([-‐_])/g, '$1\u2060')}`;
}

/** «Gerbera quedó fuera: falta el precio.»; sin nombre en la hoja, la fila. */
export function skippedLine(entry: { line: number; name: string | null; reason: string }): string {
  const reason = entry.reason.charAt(0).toLowerCase() + entry.reason.slice(1);
  return `${entry.name ?? `La fila ${entry.line}`} quedó fuera: ${reason}`;
}

/**
 * Lo que dice Catálogo tras «Deshacer»: cuántas salieron y cuáles se quedaron porque cambiaron desde la carga o ya
 * están en un ramo (revisión M1: deshacer nunca borra lo que la florista escribió después).
 */
export function undoNotice(removed: number, kept: string[]): string {
  const gone = removed === 0
    ? 'No se quitó nada de esa carga.'
    : removed === 1 ? 'Quitaste 1 flor o insumo de esa carga.' : `Quitaste ${removed} flores e insumos de esa carga.`;
  if (kept.length === 0) return gone;
  const quoted = kept.map((name) => `«${name}»`);
  const names = quoted.length === 1 ? quoted[0] : `${quoted.slice(0, -1).join(', ')} y ${quoted[quoted.length - 1]}`;
  return kept.length === 1
    ? `${gone} ${names} se quedó: cambió desde la carga o ya está en un ramo.`
    : `${gone} ${names} se quedaron: cambiaron desde la carga o ya están en un ramo.`;
}
