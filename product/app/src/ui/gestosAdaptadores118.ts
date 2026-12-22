// Adaptadores y utilidades DOM para las filas reales del taller (#657).
// No escribe dominio ni crea UI: activa controles/hojas existentes y espera a que aparezcan tras abrir una fila.
import {
  anunciarGestos118,
  enfocarNodoGestos118,
  esMovimientoReducido118,
  esPunteroPrimario118,
  esTeclaCancelacion118,
  gestosBloqueados118,
  suprimirClicGestos118,
} from './gestosWeb118';
import type { WallGestureBridge118 } from './wallInteraction118';

export { gestosBloqueados118 };

export type OpcionesPuentePared118 = {
  doc?: Document;
  win?: Window;
  /** Bloqueo local/contexto (AppLock/PIN) además de las marcas del DOM. */
  bloqueado?: () => boolean;
};

/**
 * Puente único de la pared F7 (#656) sobre el contrato E0 (#657): puntero primario, Escape,
 * movimiento reducido, foco, anuncio y supresión de clic salen del mismo motor. PIN/AppLock
 * corta gestos, foco y anuncios; Escape sigue disponible para cancelar.
 */
export function crearPuentePared118(opciones: OpcionesPuentePared118 = {}): WallGestureBridge118 {
  const docActual = (): Document | null => opciones.doc ?? (typeof document !== 'undefined' ? document : null);
  const winActual = (): Window | null => opciones.win ?? (typeof window !== 'undefined' ? window : null);
  const bloqueado = (): boolean => {
    try {
      if (opciones.bloqueado?.()) return true;
    } catch {
      return true;
    }
    return gestosBloqueados118(docActual());
  };
  return {
    isPrimaryPointer: (event) => !bloqueado() && esPunteroPrimario118(event),
    isCancelKey: (event) => esTeclaCancelacion118(event),
    prefersReducedMotion: () => esMovimientoReducido118(docActual() ?? undefined, winActual() ?? undefined),
    focus: (node) => {
      if (bloqueado()) return;
      enfocarNodoGestos118(node);
    },
    announce: (message) => {
      if (bloqueado()) return;
      const doc = docActual();
      if (doc) anunciarGestos118(doc, message);
    },
    suppressNextClick: () => {
      if (bloqueado()) return;
      const doc = docActual();
      if (doc) suprimirClicGestos118(doc);
    },
  };
}

/** El DOM real de navegador (no documentos falsos de pruebas montadas) es necesario para registrar gestos. */
export function hayDomGestos118(): boolean {
  return typeof document !== 'undefined' && typeof window !== 'undefined'
    && typeof document.getElementById === 'function'
    && typeof document.createElement === 'function'
    && typeof document.querySelectorAll === 'function'
    && typeof window.addEventListener === 'function';
}

/** Bloqueo de app/PIN o shell inerte: los adaptadores no disparan acciones sobre una pantalla protegida. */
export function visibleParaGestos118(el: HTMLElement | null): el is HTMLElement {
  if (!el || !el.isConnected) return false;
  if (el.closest('[inert],[hidden],[aria-hidden="true"]')) return false;
  if (el.closest('[data-testid="pin-lock"][open]')) return false;
  return true;
}

export function estaDeshabilitado118(el: HTMLElement): boolean {
  return (el as HTMLButtonElement).disabled === true
    || el.getAttribute('aria-disabled') === 'true'
    || el.hasAttribute('disabled');
}

/** Busca un botón hermano dentro del contenedor inmediato de la fila (sin subir a otras filas). */
export function controlHermano118(el: HTMLElement, selector: string): HTMLButtonElement | null {
  let parent = el.parentElement;
  for (let depth = 0; depth < 2 && parent; depth += 1) {
    const found = parent.querySelector<HTMLButtonElement>(selector);
    if (found && found !== el) return found;
    parent = parent.parentElement;
  }
  return null;
}

export function activarControlHermano118(el: HTMLElement, selector: string): boolean {
  const control = controlHermano118(el, selector);
  if (!control || estaDeshabilitado118(control) || control.closest('[inert],[hidden],[aria-hidden="true"]')) return false;
  control.click();
  return true;
}

export async function copiarFolioPedido118(folio: string): Promise<void> {
  let ok = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(folio);
      ok = true;
    }
  } catch {
    ok = false;
  }
  anunciarGestos118(document, ok ? `Folio ${folio} copiado.` : `No se pudo copiar el folio ${folio}.`);
}
