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

export type OpcionesEspera118 = {
  timeout?: number;
  vivo?: () => boolean;
};

export type OpcionesSelector118 = OpcionesEspera118 & {
  raiz?: () => ParentNode | null;
  filtro?: (el: HTMLElement) => boolean;
  alActivar?: (el: HTMLElement) => void;
};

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

/**
 * Observa el documento hasta que `buscar` devuelva un control visible y habilitado; entonces lo activa una sola vez.
 * Se limpia solo al activar, al vencer el timeout o si `vivo` deja de ser cierto. Devuelve un cancelador.
 */
export function cuandoAparezca118(
  buscar: () => HTMLElement | null,
  activar: (el: HTMLElement) => void,
  opciones: number | OpcionesEspera118 = {},
): () => void {
  const opts = typeof opciones === 'number' ? { timeout: opciones } : opciones;
  const timeout = opts.timeout ?? 15_000;
  const deadline = Date.now() + timeout;
  let terminado = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let observer: MutationObserver | undefined;

  const limpiar = (): void => {
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
    observer?.disconnect();
    observer = undefined;
  };
  const vivo = (): boolean => {
    if (terminado) return false;
    if (typeof opts.vivo === 'function' && !opts.vivo()) return false;
    if (typeof document !== 'undefined' && gestosBloqueados118(document)) return false;
    return true;
  };
  const intentar = (): boolean => {
    if (terminado) return true;
    if (!vivo()) { terminado = true; limpiar(); return true; }
    let el: HTMLElement | null = null;
    try { el = buscar(); } catch { el = null; }
    if (visibleParaGestos118(el) && !estaDeshabilitado118(el)) {
      terminado = true;
      limpiar();
      activar(el);
      return true;
    }
    if (Date.now() >= deadline) { terminado = true; limpiar(); return true; }
    return false;
  };

  if (intentar()) return limpiar;
  timer = setInterval(intentar, 50);
  const Observer = (globalThis as { MutationObserver?: typeof MutationObserver }).MutationObserver;
  if (Observer && typeof document !== 'undefined') {
    observer = new Observer(() => { intentar(); });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'hidden', 'inert', 'aria-hidden', 'open', 'class'],
    });
  }
  return limpiar;
}

export function activarSelector118(selector: string, opciones: OpcionesSelector118 = {}): () => void {
  const { raiz, filtro, alActivar, ...espera } = opciones;
  return cuandoAparezca118(
    () => {
      const root = raiz ? raiz() : document;
      if (!root) return null;
      const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector));
      return nodes.find((node) => (!filtro || filtro(node))) ?? null;
    },
    (el) => {
      if (alActivar) alActivar(el);
      else el.click();
    },
    espera,
  );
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

/** Abre una hoja/detalle existente y activa un control visible dentro de ella cuando esté listo. */
export function abrirYActivar118(
  abrir: () => void,
  selector: string,
  opciones: OpcionesSelector118 = {},
): void {
  abrir();
  activarSelector118(selector, opciones);
}

export function abrirDetallePedido118(open: (id: string) => void, orderId: string, selector?: string): void {
  open(orderId);
  if (!selector) return;
  activarSelector118(selector, {
    raiz: () => document.querySelector('[data-testid="order-detail"]'),
    timeout: 15_000,
  });
}

export function botonConTexto118(raiz: ParentNode, texto: string): HTMLButtonElement | null {
  const wanted = texto.toLocaleLowerCase('es-MX');
  return Array.from(raiz.querySelectorAll<HTMLButtonElement>('button')).find((button) => {
    const content = (button.textContent ?? '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('es-MX');
    return content === wanted || content.includes(wanted);
  }) ?? null;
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

/** Abre la cotización (editor o respuesta existente) y entra a su flujo visible de compartir. */
export function abrirCompartirCotizacion118(id: string, onPick: (id: string) => void): void {
  onPick(id);
  activarSelector118('[data-testid="editor-preview"], [data-testid="answer-share"]', { timeout: 20_000 });
}

/** Abre el flujo de compartir y copia el mensaje para WhatsApp desde el diálogo existente. */
export function copiarMensajeCotizacion118(id: string, onPick: (id: string) => void): void {
  onPick(id);
  activarSelector118('[data-testid="editor-preview"], [data-testid="answer-share"]', { timeout: 15_000 });
  cuandoAparezca118(
    () => {
      const dialog = document.querySelector<HTMLElement>('[data-testid="review-dialog"]');
      if (!dialog) return null;
      const button = botonConTexto118(dialog, 'Copiar mensaje');
      if (button) {
        const details = button.closest('details');
        if (details && !details.open) details.open = true;
      }
      return button;
    },
    (el) => el.click(),
    { timeout: 20_000 },
  );
}

/** Abre la cotización en el editor y entra a «Guardar como ramo nuevo» desde el menú existente. */
export function guardarRamoNuevoCotizacion118(id: string, onPick: (id: string) => void): void {
  onPick(id);
  activarSelector118('[data-testid="editor-menu"]', { timeout: 15_000 });
  activarSelector118('[data-testid="quote-menu-save-model-117"]', { timeout: 15_000 });
}
