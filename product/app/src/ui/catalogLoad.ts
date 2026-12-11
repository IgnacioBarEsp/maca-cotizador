// Lo que Catálogo dice y ordena después de una carga desde Excel (P-04 A, #245). Funciones puras, sin interfaz.

/** Lo que entró en la última carga va primero, en el orden de la hoja; lo demás conserva el orden de la búsqueda. */
export function newFirst<T extends { id: string }>(items: T[], newIds: readonly string[]): T[] {
  if (newIds.length === 0) return items;
  const order = new Map(newIds.map((id, index) => [id, index]));
  const fresh = items.filter((item) => order.has(item.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  return [...fresh, ...items.filter((item) => !order.has(item.id))];
}

/** «Cargaste 11 de precios-diciembre.csv»: la línea que encabeza lo nuevo. */
export function loadHeadline(count: number, sourceLabel: string): string {
  return sourceLabel === 'Lista pegada' ? `Cargaste ${count} de tu lista pegada` : `Cargaste ${count} de ${sourceLabel}`;
}

/** «Gerbera quedó fuera: falta el precio.»; sin nombre en la hoja, la fila. */
export function skippedLine(entry: { line: number; name: string | null; reason: string }): string {
  const reason = entry.reason.charAt(0).toLowerCase() + entry.reason.slice(1);
  return `${entry.name ?? `La fila ${entry.line}`} quedó fuera: ${reason}`;
}

/** Lo que dice Catálogo tras «Deshacer»: cuántas salieron y cuáles quedaron como no disponibles por estar en un ramo. */
export function undoNotice(removed: number, deactivated: string[]): string {
  const gone = removed === 1 ? 'Quitaste 1 flor o insumo de esa carga.' : `Quitaste ${removed} flores e insumos de esa carga.`;
  if (deactivated.length === 0) return gone;
  const names = deactivated.map((name) => `«${name}»`).join(', ');
  return `${gone} ${names} ya ${deactivated.length === 1 ? 'está' : 'están'} en un ramo: ${deactivated.length === 1 ? 'quedó' : 'quedaron'} como no disponible.`;
}
