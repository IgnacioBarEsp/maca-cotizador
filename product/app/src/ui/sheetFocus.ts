// Adónde va el foco cuando una hoja termina de irse (lote 4). En la web la ventana de la hoja devuelve el foco a quien la
// abrió al desmontarse, así que la pantalla lo pide otra vez desde `SystemSheet.onClosed` (R-07 del editor). El destino
// solo se recuerda si de verdad había una hoja abierta: si no, nadie lo limpia y un foco viejo salta después a otra
// parte (QA R3 del #404, m1: «Seguir editando» mandaba el foco a una cantidad corregida antes).
export interface SheetFocusMemory<T> {
  /** Se cierra una hoja (o se pide un foco sin hoja): recuerda el destino solo si había una abierta. */
  closing(target: T | null, sheetOpen: boolean): void;
  /** La hoja ya se fue: el destino pendiente, una sola vez. */
  closed(): T | null;
  /** Otra salida (como «Seguir editando») ya decidió el foco: se olvida el pendiente. */
  forget(): void;
}

export function sheetFocusMemory<T>(): SheetFocusMemory<T> {
  let pending: T | null = null;
  return {
    closing(target, sheetOpen) { pending = sheetOpen ? target : null; },
    closed() { const target = pending; pending = null; return target; },
    forget() { pending = null; },
  };
}
