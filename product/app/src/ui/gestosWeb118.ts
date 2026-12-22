// Motor único de gestos web v1.18 (#657, P-134). Un solo oyente por documento; las listas registran
// acciones que ya existen como botón o menú visible. No escribe dominio, no conoce pedidos ni cotizaciones.
// Protección AppLock/PIN: el menú/bandeja viven en un host común protegido ([data-gestos-host]) o se
// cancelan/cierran de inmediato si el host queda inerte, oculto, desconectado o bloqueado.
// API mínima para #656: obtenerGestorGestos118(), registrarFilaGestos118(), abrirMenu(),
// cancelarGestoActivo(), suspenderGestos118(), reanudarGestos118(), GESTOS_118, esMovimientoReducido118(),
// enfocarAlternativa118(), anunciarGestos118().

export type TonoGestos118 = 'oro' | 'rojo' | 'verde' | 'tinta' | 'azul' | 'lila' | 'papel';

export type IconoGestos118 =
  | 'mas' | 'cobrar' | 'archivar' | 'entrega' | 'compartir' | 'sacar' | 'receta'
  | 'comprobante' | 'copiar' | 'cancelar' | 'reactivar' | 'abrir' | 'editar'
  | 'favorito' | 'check' | 'calendario';

export type AccionGestos118 = {
  t: string;
  ico?: IconoGestos118;
  tono?: TonoGestos118;
  /** Color validado (token var(--...) o hex corto/largo); cualquier otro valor se ignora. */
  color?: string;
  /** Si true, al soltar a la derecha se revela la acción en bandeja en vez de ejecutarla. */
  boton?: boolean;
  /** Última barrera antes de ejecutar: fila conectada/alcance/permiso. Debe devolver false para abortar. */
  puede?: (el: HTMLElement) => boolean;
  run: (el: HTMLElement) => void;
};

export type MenuGestos118 = {
  t?: string;
  s?: string;
  items: AccionGestos118[];
};

export type FilaGestos118 = {
  id?: string;
  sel: string;
  raiz?: ParentNode;
  puede?: (el: HTMLElement) => boolean;
  izq?: (el: HTMLElement) => AccionGestos118[];
  der?: (el: HTMLElement) => AccionGestos118 | null;
  menu?: (el: HTMLElement) => MenuGestos118 | null;
};

export type OpcionesGestos118 = {
  doc?: Document;
  win?: Window;
  /** Host protegido común (preferido: [data-gestos-host] dentro del shell/AppLock). */
  host?: HTMLElement | (() => HTMLElement | null) | null;
  vibrar?: (tipo: 'sel' | 'tap') => void;
  sonar?: (evento: 'abre') => void;
};

export const GESTOS_118 = Object.freeze({
  /** Decisión accesible: reserva de borde para gestos del sistema; no es una cifra literal de P-134. */
  BORDE_SISTEMA_PX: 20,
  PRESION_MS: 120,
  PULSACION_MS: 500,
  MOVIMIENTO_CANCELA_PX: 7,
  INICIO_DX_PX: 9,
  INICIO_RATIO: 1.3,
  SCROLL_DY_PX: 10,
  ACCION_ANCHO_PX: 76,
  BANDEJA_AIRE_PX: 12,
  BANDEJA_APERTURA_RATIO: 0.45,
  BANDEJA_VELOCIDAD: -0.35,
  BANDEJA_VELOCIDAD_MIN_PX: 28,
  BANDEJA_RESISTENCIA: 0.25,
  DER_BASE_PX: 110,
  DER_RATIO: 0.3,
  DER_VELOCIDAD: 0.5,
  DER_VELOCIDAD_MIN_PX: 48,
  DER_RESISTENCIA: 0.3,
  DER_LIMITE_RATIO: 0.55,
  CLIC_SUPRESION_MS: 450,
  POPOVER_MARGEN_PX: 8,
  POPOVER_MIN_ANCHO_PX: 232,
  POPOVER_MAX_ANCHO_PX: 300,
  FINO_MIN_ANCHO_PX: 851,
  TOUCH_ACTION: 'pan-y pinch-zoom',
} as const);

const TONOS: readonly TonoGestos118[] = ['oro', 'rojo', 'verde', 'tinta', 'azul', 'lila', 'papel'];

/** Iconos de lista fija: nunca se interpreta HTML/SVG crudo de una acción. */
export const ICONOS_GESTOS_118: Readonly<Record<IconoGestos118, readonly string[]>> = Object.freeze({
  mas: ['M5.5 12h.01', 'M12 12h.01', 'M18.5 12h.01'],
  cobrar: ['M3 7h18v10H3z', 'M7 12h.01', 'M17 12h.01'],
  archivar: ['M4 5h16v4H4z', 'M6 9v10h12V9', 'M10 13h4'],
  entrega: ['M4 6h16v14H4z', 'M8 3v4', 'M16 3v4', 'M4 11h16'],
  compartir: ['M12 16V4', 'm8 8 4-4 4 4', 'M5 14v5h14v-5'],
  sacar: ['M12 17V5', 'm8 13 4 4 4-4', 'M5 4h14'],
  receta: ['M12 6c2-3 6-2 6 2 0 4-6 9-6 9S6 12 6 8c0-4 4-5 6-2Z'],
  comprobante: ['M6 3h12v18l-3-2-3 2-3-2-3 2V3Z', 'M9 8h6', 'M9 12h6'],
  copiar: ['M9 9h10v11H9z', 'M5 15V4h10'],
  cancelar: ['m6 6 12 12', 'm18 6-12 12'],
  reactivar: ['M5 12a7 7 0 1 0 2-5', 'M5 4v4h4'],
  abrir: ['M5 12h14', 'm13 8 4 4-4 4'],
  editar: ['M4 20h4L19 9l-4-4L4 16v4Z', 'm13 7 4 4'],
  favorito: ['M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10Z'],
  check: ['m5 12 4 4L19 6'],
  calendario: ['M4 6h16v14H4z', 'M8 3v4', 'M16 3v4', 'M4 11h16'],
});

export function tonoValido118(valor: unknown): TonoGestos118 {
  return typeof valor === 'string' && (TONOS as readonly string[]).includes(valor) ? valor as TonoGestos118 : 'tinta';
}

export function colorSeguro118(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const clean = valor.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(clean) || /^var\(--[a-zA-Z0-9-]{1,64}\)$/.test(clean)) return clean;
  return null;
}

export type DecisionMovimiento118 = 'espera' | 'izq' | 'der' | 'cancela' | 'ignora';

export function superaCancelacionScroll118(dx: number, dy: number): boolean {
  return Math.abs(dy) > GESTOS_118.SCROLL_DY_PX && Math.abs(dy) > Math.abs(dx);
}

export function iniciaHorizontal118(dx: number, dy: number): boolean {
  return Math.abs(dx) > GESTOS_118.INICIO_DX_PX && Math.abs(dx) > Math.abs(dy) * GESTOS_118.INICIO_RATIO;
}

export function decidirMovimiento118(
  fase: 'espera' | 'desliza' | 'menu',
  dx: number,
  dy: number,
  permiteIzq: boolean,
  permiteDer: boolean,
): DecisionMovimiento118 {
  if (fase !== 'espera') return 'ignora';
  if (superaCancelacionScroll118(dx, dy)) return 'cancela';
  if (!iniciaHorizontal118(dx, dy)) return 'espera';
  if (dx < 0) return permiteIzq ? 'izq' : 'cancela';
  return permiteDer ? 'der' : 'cancela';
}

export function limiteBandeja118(cantidad: number): number {
  return Math.max(0, cantidad) * GESTOS_118.ACCION_ANCHO_PX + GESTOS_118.BANDEJA_AIRE_PX;
}

export function resistenciaIzquierda118(x: number, limite: number): number {
  if (x > 0) return 0;
  const exceso = -x - limite;
  return exceso > 0 ? -(limite + exceso * GESTOS_118.BANDEJA_RESISTENCIA) : x;
}

export function resistenciaDerecha118(x: number, ancho: number): number {
  if (x < 0) return 0;
  const limite = ancho * GESTOS_118.DER_LIMITE_RATIO;
  return x > limite ? limite + (x - limite) * GESTOS_118.DER_RESISTENCIA : x;
}

export function debeAbrirIzquierda118(x: number, velocidad: number, cantidad: number): boolean {
  const limite = limiteBandeja118(cantidad);
  return -x > limite * GESTOS_118.BANDEJA_APERTURA_RATIO
    || (velocidad < GESTOS_118.BANDEJA_VELOCIDAD && -x > GESTOS_118.BANDEJA_VELOCIDAD_MIN_PX);
}

export function umbralDerecha118(ancho: number): number {
  return Math.min(GESTOS_118.DER_BASE_PX, ancho * GESTOS_118.DER_RATIO);
}

export function debeEjecutarDerecha118(x: number, velocidad: number, ancho: number): boolean {
  return x > umbralDerecha118(ancho)
    || (velocidad > GESTOS_118.DER_VELOCIDAD && x > GESTOS_118.DER_VELOCIDAD_MIN_PX);
}

export function ignorarClic118(callarHasta: number, ahora: number): boolean {
  return ahora - callarHasta < GESTOS_118.CLIC_SUPRESION_MS;
}

/** Un único criterio de puntero primario compartido por el motor y el puente de pared (#656). */
export function esPunteroPrimario118(event: { isPrimary?: boolean; button?: number }): boolean {
  return event.isPrimary !== false && (event.button === undefined || event.button === 0);
}

/** Escape es la única tecla de cancelación del contrato común. */
export function esTeclaCancelacion118(event: { key?: string }): boolean {
  return event.key === 'Escape';
}

/** Bloqueo de app/PIN (Root o PIN local) o diálogo modal de PIN abierto. */
export function gestosBloqueados118(doc?: Document | null): boolean {
  const actual = doc ?? (typeof document !== 'undefined' ? document : null);
  if (!actual || typeof actual.querySelector !== 'function') return true;
  try {
    if (actual.querySelector('[data-app-lock="locked"]') || actual.querySelector('[data-maca-lock="locked"]')) return true;
    const pin = actual.querySelector<HTMLElement>('[data-testid="pin-lock"],[data-testid="pin-lock"][open]');
    if (pin && (pin.hasAttribute?.('open') || (pin as HTMLElement & { open?: boolean }).open === true)) return true;
    return false;
  } catch {
    return true;
  }
}

const clicsSuprimidos118 = new WeakMap<Document, number>();

/** Supresión del clic síntoma compartida con la pared: el motor ignora ese clic durante 450 ms. */
export function suprimirClicGestos118(doc: Document, ahora = Date.now()): void {
  clicsSuprimidos118.set(doc, ahora);
}

export function clicSuprimidoGestos118(doc: Document, ahora = Date.now()): boolean {
  const hasta = clicsSuprimidos118.get(doc) ?? 0;
  return ignorarClic118(hasta, ahora);
}

export function esMovimientoReducido118(doc?: Document, win?: Window): boolean {
  const actualDoc = doc ?? (typeof document !== 'undefined' ? document : null);
  const actualWin = win ?? (typeof window !== 'undefined' ? window : null);
  try {
    if (actualWin?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  } catch { /* sin matchMedia */ }
  const root = actualDoc?.documentElement;
  try {
    return !!root && (
      root.classList?.contains('still') === true
      || root.getAttribute?.('data-motion') === 'reducido'
      || root.getAttribute?.('data-reduce-motion') === '1'
    );
  } catch {
    return false;
  }
}

/** Enfoque común con `preventScroll`; nunca lanza si el nodo ya no es enfocable. */
export function enfocarNodoGestos118(node: { focus?: (opciones?: { preventScroll?: boolean }) => void } | null | undefined): void {
  if (!node || typeof node.focus !== 'function') return;
  try {
    try { node.focus({ preventScroll: true }); } catch { node.focus(); }
  } catch { /* sin foco */ }
}

/** Foco alternativo cuando la fila desaparece o cambia: vecino enfocable o respaldo/título. */
export function enfocarAlternativa118(el: HTMLElement, fallback?: HTMLElement | null): HTMLElement | null {
  const doc = el.ownerDocument;
  const parent = el.parentElement;
  const selector = 'button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])';
  let target: HTMLElement | null = null;
  if (parent) {
    const all = Array.from(parent.querySelectorAll<HTMLElement>(selector));
    const valid = (node: HTMLElement) => node !== el && !node.hasAttribute('disabled')
      && node.getAttribute('aria-hidden') !== 'true' && !node.closest('[inert],[hidden]');
    const index = all.indexOf(el);
    target = (index > 0 ? all.slice(0, index).reverse().find(valid) : null)
      ?? (index >= 0 ? all.slice(index + 1).find(valid) : null)
      ?? all.find(valid)
      ?? null;
  }
  target = target ?? fallback ?? doc.querySelector<HTMLElement>('[data-gestos-foco-alternativo]')
    ?? doc.querySelector<HTMLElement>('h1,h2,[role="heading"]');
  target?.focus({ preventScroll: true });
  return target;
}

/** Anuncio vivo para acciones que eliminan o cambian la fila de origen. */
export function anunciarGestos118(doc: Document, texto: string): HTMLElement {
  const existente = typeof doc.querySelector === 'function'
    ? doc.querySelector<HTMLElement>('[data-gestos-anuncio]')
    : null;
  let region = existente;
  if (!region) {
    region = doc.createElement('div');
    region.setAttribute('data-gestos-anuncio', '1');
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    region.style.position = 'absolute';
    region.style.width = '1px';
    region.style.height = '1px';
    region.style.overflow = 'hidden';
    region.style.clipPath = 'inset(50%)';
    const host = doc.body ?? doc.documentElement;
    if (host && typeof host.appendChild === 'function') host.appendChild(region);
  }
  region.textContent = texto;
  return region;
}

type EstadoGesto118 = {
  el: HTMLElement;
  f: FilaGestos118;
  x0: number;
  y0: number;
  t0: number;
  id: number;
  fase: 'espera' | 'menu' | 'desliza';
  dx: number;
  lado?: 'izq' | 'der';
  w?: number;
  acts?: AccionGestos118[];
  b?: HTMLElement | null;
  lim?: number;
  x1?: number;
  tPrev?: number;
  v?: number;
  listo?: boolean;
  tm?: ReturnType<typeof setTimeout>;
  tp?: ReturnType<typeof setTimeout>;
};

type Abierta118 = { el: HTMLElement; f: FilaGestos118; b: HTMLElement; acts: AccionGestos118[] };
type MenuAbierto118 = { velo: HTMLElement; box: HTMLElement; el: HTMLElement; f: FilaGestos118; fin: (accion?: AccionGestos118 | null) => void };
type Pendiente118 = { timer: ReturnType<typeof setTimeout>; token: number; el: HTMLElement; f: FilaGestos118; act: AccionGestos118 };

const ESTILO_ID = 'gestos-118';
// Estilos mínimos con tokens del taller; sin copiar el bloque literal del prototipo.
const CSS_118 = `
.maca-g118-fila{touch-action:pan-y pinch-zoom;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.maca-g118-mueve{position:relative;z-index:1;will-change:translate}
.maca-g118-suelta{transition:translate 180ms var(--k-ease-out,cubic-bezier(.2,.8,.2,1))}
.maca-g118-presion{scale:.975}
.maca-g118-bandeja{position:absolute;z-index:0;display:flex;justify-content:flex-end;align-items:stretch;overflow:hidden;background:var(--k-rule,#e1d9ca)}
.maca-g118-bandeja.der{justify-content:flex-start;background:var(--k-green,#286048);color:var(--k-fillInk,#fff)}
.maca-g118-bandeja button{flex:none;width:76px;min-height:48px;border:0;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:600 12px/1.15 var(--k-sans,system-ui);color:var(--k-fillInk,#fff);background:var(--gs-c,var(--k-ink,#183551));cursor:pointer}
.maca-g118-bandeja .maca-g118-t-oro{background:var(--gs-c,var(--k-gold,#805110))}
.maca-g118-bandeja .maca-g118-t-rojo{background:var(--gs-c,var(--k-red,#972e31))}
.maca-g118-bandeja .maca-g118-t-verde{background:var(--gs-c,var(--k-green,#286048))}
.maca-g118-bandeja .maca-g118-t-azul{background:var(--gs-c,var(--k-link,#204766))}
.maca-g118-bandeja .maca-g118-t-lila{background:var(--gs-c,var(--k-link,#204766))}
.maca-g118-bandeja .maca-g118-t-papel{background:var(--gs-c,var(--k-raised,#fffdf8));color:var(--k-ink,#183551)}
.maca-g118-velo{position:fixed;inset:0;z-index:2147483000;background:var(--k-scrim,rgb(24 40 58/.42))}
.maca-g118-menu{position:fixed;z-index:2147483001;box-sizing:border-box;color:var(--k-ink,#183551);background:var(--k-raised,#fffdf8);font:400 16px/1.3 var(--k-sans,system-ui);box-shadow:var(--e-sheet,0 18px 40px -16px rgb(0 0 0/.45))}
.maca-g118-menu.hoja{left:0;right:0;bottom:0;max-height:80vh;overflow:auto;padding:8px 16px 16px;border-radius:24px 24px 0 0}
.maca-g118-menu.pop{min-width:232px;max-width:300px;max-height:calc(100vh - 16px);overflow:auto;padding:4px;border-radius:14px}
.maca-g118-menu h2{margin:4px 8px;font:400 20px/1.2 var(--k-serif,Georgia,serif)}
.maca-g118-menu p{margin:0 8px 8px;color:var(--k-dim,#516173);font-size:13px}
.maca-g118-it{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:0 8px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.maca-g118-menu.pop .maca-g118-it{min-height:48px}
.maca-g118-it.rojo{color:var(--k-red,#972e31)}
.maca-g118-it svg{color:var(--gs-ic,currentColor)}
.maca-g118-it:focus-visible,.maca-g118-bandeja button:focus-visible,.maca-g118-cancel:focus-visible{outline:2px solid var(--k-link,#204766);outline-offset:-2px}
.maca-g118-cancel{display:block;width:100%;min-height:48px;margin-top:8px;border:0;border-radius:14px;background:var(--k-hover,rgb(0 0 0/.05));color:inherit;font:600 16px/1 var(--k-sans,system-ui);cursor:pointer}
.maca-g118-menu.pop .maca-g118-cancel{display:none}
@media (prefers-reduced-motion:reduce){.maca-g118-bandeja,.maca-g118-menu,.maca-g118-velo{transition:none!important}}
html.still .maca-g118-bandeja,html.still .maca-g118-menu,html.still .maca-g118-velo{transition:none!important}
@media (forced-colors:active){.maca-g118-menu,.maca-g118-bandeja button{border:1px solid CanvasText}}
`;

function crearIcono118(doc: Document, nombre: IconoGestos118): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.7');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const paths = ICONOS_GESTOS_118[nombre] ?? [];
  for (const d of paths) {
    const path = doc.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

export class MotorGestos118 {
  readonly doc: Document;
  readonly win: Window;
  private filas: FilaGestos118[] = [];
  private g: EstadoGesto118 | null = null;
  private abierta: Abierta118 | null = null;
  private menuAbierto: MenuAbierto118 | null = null;
  private pendiente: Pendiente118 | null = null;
  private callar = 0;
  private suprimirToque = false;
  private token = 0;
  private suspendido = false;
  private observer: MutationObserver | null = null;
  private vigia: ReturnType<typeof setTimeout> | undefined;
  private destruido = false;
  private focoTimers = new Set<ReturnType<typeof setTimeout>>();
  private limpiezas = new Set<{ timer: ReturnType<typeof setTimeout>; fin: () => void }>();
  private focoTrasAccion: { el: HTMLElement; timer: ReturnType<typeof setTimeout> } | null = null;
  private hostOpcion: HTMLElement | (() => HTMLElement | null) | null;
  private readonly vibrar: (tipo: 'sel' | 'tap') => void;
  private readonly sonar: (evento: 'abre') => void;
  private readonly onPointerDown: (e: PointerEvent) => void;
  private readonly onPointerMove: (e: PointerEvent) => void;
  private readonly onPointerUp: (e: PointerEvent) => void;
  private readonly onPointerCancel: (e: PointerEvent) => void;
  private readonly onClick: (e: MouseEvent) => void;
  private readonly onScroll: () => void;
  private readonly onDragStart: (e: DragEvent) => void;
  private readonly onContextMenu: (e: MouseEvent) => void;
  private readonly onKeyDown: (e: KeyboardEvent) => void;
  private readonly onBlur: (e: FocusEvent) => void;
  private readonly onVisibility: () => void;
  private readonly onLostCapture: (e: PointerEvent) => void;
  private readonly onPopState: () => void;

  constructor(opciones: OpcionesGestos118 = {}) {
    this.doc = opciones.doc ?? document;
    this.win = opciones.win ?? window;
    this.hostOpcion = opciones.host ?? null;
    this.vibrar = opciones.vibrar ?? (() => undefined);
    this.sonar = opciones.sonar ?? (() => undefined);
    this.inyectarEstilo();

    this.onPointerDown = (e) => this.pointerDown(e);
    this.onPointerMove = (e) => this.pointerMove(e);
    this.onPointerUp = (e) => this.soltar(e);
    this.onPointerCancel = (e) => this.soltar(e);
    this.onClick = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const suprimido = ignorarClic118(this.callar, Date.now()) || clicSuprimidoGestos118(this.doc);
      if (target && suprimido && this.filaDe(target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    this.onScroll = () => {
      if (this.abierta) this.cierra();
      if (this.menuAbierto) this.cierraMenu();
    };
    this.onDragStart = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target && this.filaDe(target) && !target.closest('[draggable="true"]')) e.preventDefault();
    };
    this.onContextMenu = (e) => this.contextMenu(e);
    this.onKeyDown = (e) => this.keyDown(e);
    this.onBlur = (e) => {
      if (e.target === this.win || e.target === this.doc) this.cancelarTodo();
    };
    this.onVisibility = () => {
      if (this.doc.visibilityState === 'hidden') this.cancelarTodo();
    };
    this.onLostCapture = (e) => {
      if (this.g && e.pointerId === this.g.id) this.cancelarTodo();
    };
    this.onPopState = () => this.cancelarTodo();

    const w = this.win;
    w.addEventListener('pointerdown', this.onPointerDown, true);
    w.addEventListener('pointermove', this.onPointerMove, { capture: true, passive: false });
    w.addEventListener('pointerup', this.onPointerUp, true);
    w.addEventListener('pointercancel', this.onPointerCancel, true);
    w.addEventListener('lostpointercapture', this.onLostCapture, true);
    w.addEventListener('click', this.onClick, true);
    w.addEventListener('scroll', this.onScroll, true);
    w.addEventListener('dragstart', this.onDragStart, true);
    w.addEventListener('contextmenu', this.onContextMenu, true);
    w.addEventListener('keydown', this.onKeyDown, true);
    w.addEventListener('blur', this.onBlur, true);
    w.addEventListener('popstate', this.onPopState, true);
    this.doc.addEventListener('visibilitychange', this.onVisibility, true);

    const Observer = (this.win as unknown as { MutationObserver?: typeof MutationObserver }).MutationObserver;
    if (Observer) {
      this.observer = new Observer((records) => {
        const soloPropio = records.every((r) => r.type === 'attributes' && r.target instanceof Element
          && r.target.closest('[data-gestos-host]'));
        if (soloPropio) return;
        if (!this.hostActual()) { this.cancelarTodo(); return; }
        if (this.focoTrasAccion && !this.focoTrasAccion.el.isConnected) {
          const origen = this.focoTrasAccion.el;
          this.limpiarFocoTrasAccion();
          enfocarAlternativa118(origen);
        }
        if (!this.interaccionViva()) { this.cancelarTodo(); return; }
        this.programarMarca();
      });
      this.observer.observe(this.doc.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['inert', 'hidden', 'aria-hidden', 'data-app-lock', 'data-maca-lock'],
      });
    }
  }

  /** Registra una lista; reemplaza una entrada previa con el mismo id o selector/raíz para no duplicar manejadores. */
  registrarFila(spec: FilaGestos118): () => void {
    const key = spec.id ?? spec.sel;
    const same = (item: FilaGestos118) => (item.id ?? item.sel) === key
      || (item.sel === spec.sel && item.raiz === spec.raiz);
    this.filas = this.filas.filter((item) => !same(item));
    this.filas.push(spec);
    this.marcar();
    return () => {
      this.filas = this.filas.filter((item) => item !== spec);
      this.desmarcar(spec);
    };
  }

  registrarFilaGestos(spec: FilaGestos118): () => void {
    return this.registrarFila(spec);
  }

  filasRegistradas(): readonly FilaGestos118[] {
    return this.filas;
  }

  fijarHost(host: HTMLElement | (() => HTMLElement | null) | null): void {
    this.hostOpcion = host;
    this.cancelarTodo();
  }

  suspender(): void {
    this.suspendido = true;
    this.cancelarTodo();
  }

  reanudar(): void {
    this.suspendido = false;
  }

  /** Abre el menú del renglón para #656 o teclado; usa la misma instancia/oyentes. */
  abrirMenu(el: HTMLElement, punto: { x: number; y: number } = { x: el.getBoundingClientRect().left + 24, y: el.getBoundingClientRect().bottom - 8 }, teclado = true): boolean {
    if (!this.hostActual()) return false;
    const hit = this.filaDe(el, true);
    if (!hit) return false;
    this.abreMenu(hit.f, hit.el, punto, teclado);
    return true;
  }

  cerrar(): void {
    this.cierra(false);
    this.cierraMenu(false);
  }

  cancelarGestoActivo(): void {
    this.cancelarTodo();
  }

  destruir(): void {
    if (this.destruido) return;
    this.destruido = true;
    if (this.vigia) clearTimeout(this.vigia);
    this.cancelarTodo();
    this.cerrar();
    this.observer?.disconnect();
    this.observer = null;
    const w = this.win;
    w.removeEventListener('pointerdown', this.onPointerDown, true);
    w.removeEventListener('pointermove', this.onPointerMove, true);
    w.removeEventListener('pointerup', this.onPointerUp, true);
    w.removeEventListener('pointercancel', this.onPointerCancel, true);
    w.removeEventListener('lostpointercapture', this.onLostCapture, true);
    w.removeEventListener('click', this.onClick, true);
    w.removeEventListener('scroll', this.onScroll, true);
    w.removeEventListener('dragstart', this.onDragStart, true);
    w.removeEventListener('contextmenu', this.onContextMenu, true);
    w.removeEventListener('keydown', this.onKeyDown, true);
    w.removeEventListener('blur', this.onBlur, true);
    w.removeEventListener('popstate', this.onPopState, true);
    this.doc.removeEventListener('visibilitychange', this.onVisibility, true);
    for (const spec of [...this.filas]) this.desmarcar(spec);
    this.filas = [];
  }

  /** Host común protegido: [data-gestos-host] o inyección; nunca body (podría escapar de AppLock/PIN). */
  private hostActual(): HTMLElement | null {
    if (this.suspendido || this.destruido) return null;
    if (gestosBloqueados118(this.doc)) return null;
    let node: HTMLElement | null = null;
    if (typeof this.hostOpcion === 'function') node = this.hostOpcion();
    else if (this.hostOpcion) node = this.hostOpcion;
    else node = this.doc.querySelector<HTMLElement>('[data-gestos-host]');
    if (!node || !node.isConnected || !this.doc.contains(node)) return null;
    if (node.closest('[inert],[hidden],[aria-hidden="true"]')) return null;
    const modal = this.doc.querySelector<HTMLElement>(
      'dialog[open][aria-modal="true"],[role="dialog"][aria-modal="true"],[data-testid="pin-lock"][open]',
    );
    if (modal && !modal.contains(node)) return null;
    return node;
  }

  private filaViva(f: FilaGestos118, el: HTMLElement): boolean {
    if (!this.hostActual()) return false;
    if (!el.isConnected || !this.doc.contains(el)) return false;
    if (el.closest('[inert],[hidden],[aria-hidden="true"]')) return false;
    if (f.raiz && !f.raiz.contains(el)) return false;
    if (!el.matches(f.sel)) return false;
    try {
      if (f.puede && !f.puede(el)) return false;
    } catch { return false; }
    return true;
  }

  private interaccionViva(): boolean {
    if (this.g && !this.filaViva(this.g.f, this.g.el)) return false;
    if (this.pendiente && !this.accionPuede(this.pendiente.f, this.pendiente.el, this.pendiente.act)) return false;
    if (this.abierta && (!this.filaViva(this.abierta.f, this.abierta.el) || !this.abierta.b.isConnected)) return false;
    if (this.menuAbierto) {
      const host = this.hostActual();
      if (!host || !host.contains(this.menuAbierto.box) || !this.filaViva(this.menuAbierto.f, this.menuAbierto.el)) {
        return false;
      }
    }
    return true;
  }

  private programarFoco(fn: () => void, ms = 0): void {
    const timer = setTimeout(() => {
      this.focoTimers.delete(timer);
      if (!this.destruido) fn();
    }, ms);
    this.focoTimers.add(timer);
  }

  private limpiarFocos(): void {
    for (const timer of this.focoTimers) clearTimeout(timer);
    this.focoTimers.clear();
  }

  private limpiarFocoTrasAccion(): void {
    if (this.focoTrasAccion) clearTimeout(this.focoTrasAccion.timer);
    this.focoTrasAccion = null;
  }

  private armarFocoTrasAccion(el: HTMLElement): void {
    this.limpiarFocoTrasAccion();
    const timer = setTimeout(() => {
      if (this.focoTrasAccion?.timer === timer) this.focoTrasAccion = null;
    }, 2500);
    this.focoTrasAccion = { el, timer };
    this.programarFoco(() => {
      if (this.destruido) return;
      if (!el.isConnected) return;
      if (el.closest('[hidden],[inert],[aria-hidden="true"]')) return;
      if (this.doc.activeElement === this.doc.body) el.focus({ preventScroll: true });
    }, 0);
  }

  private programarLimpieza(fin: () => void, ms: number): void {
    const entry = {
      timer: setTimeout(() => {
        this.limpiezas.delete(entry);
        fin();
      }, ms),
      fin,
    };
    this.limpiezas.add(entry);
  }

  private ejecutarLimpiezas(): void {
    for (const entry of [...this.limpiezas]) {
      clearTimeout(entry.timer);
      this.limpiezas.delete(entry);
      entry.fin();
    }
  }

  private inyectarEstilo(): void {
    if (this.doc.getElementById(ESTILO_ID)) return;
    const style = this.doc.createElement('style');
    style.id = ESTILO_ID;
    style.textContent = CSS_118;
    (this.doc.head ?? this.doc.documentElement).appendChild(style);
  }

  private programarMarca(): void {
    if (this.vigia) clearTimeout(this.vigia);
    this.vigia = setTimeout(() => {
      if (!this.hostActual()) { this.cancelarTodo(); return; }
      this.marcar();
    }, 350);
  }

  private marcar(): void {
    for (const f of this.filas) {
      const root: ParentNode = f.raiz ?? this.doc;
      root.querySelectorAll<HTMLElement>(f.sel).forEach((el) => {
        el.classList.add('maca-g118-fila');
        if (f.menu && !el.hasAttribute('aria-keyshortcuts')) el.setAttribute('aria-keyshortcuts', 'Shift+F10');
      });
    }
  }

  private desmarcar(spec: FilaGestos118): void {
    const root: ParentNode = spec.raiz ?? this.doc;
    root.querySelectorAll<HTMLElement>(spec.sel).forEach((el) => {
      el.classList.remove('maca-g118-fila');
      if (spec.menu && el.getAttribute('aria-keyshortcuts') === 'Shift+F10') el.removeAttribute('aria-keyshortcuts');
    });
  }

  private filaDe(target: Element, incluirNoVisible = false): { el: HTMLElement; f: FilaGestos118 } | null {
    for (const f of this.filas) {
      const found = target.closest<HTMLElement>(f.sel);
      if (found && (!f.raiz || f.raiz.contains(found))) {
        if (incluirNoVisible || !found.closest('.maca-g118-bandeja')) return { el: found, f };
      }
    }
    return null;
  }

  private quiere(f: FilaGestos118, el: HTMLElement, lado: 'izq' | 'der' | 'menu'): boolean {
    if (lado === 'menu') return typeof f.menu === 'function';
    if (lado === 'izq') {
      const acts = f.izq?.(el);
      return !!f.izq && ((!!acts && acts.length > 0) || typeof f.menu === 'function');
    }
    return typeof f.der === 'function' && !!f.der(el);
  }

  private accionPuede(f: FilaGestos118, el: HTMLElement, act: AccionGestos118): boolean {
    if (!this.filaViva(f, el)) return false;
    try {
      if (act.puede && !act.puede(el)) return false;
    } catch { return false; }
    return true;
  }

  private ejecutarAhora(f: FilaGestos118, el: HTMLElement, act: AccionGestos118): boolean {
    if (!this.accionPuede(f, el, act)) return false;
    act.run(el);
    return true;
  }

  private cancelarPendiente(): void {
    if (this.pendiente) clearTimeout(this.pendiente.timer);
    this.pendiente = null;
    this.token += 1;
  }

  private programarDiferida(f: FilaGestos118, el: HTMLElement, act: AccionGestos118): void {
    this.cancelarPendiente();
    if (!this.accionPuede(f, el, act)) return;
    const token = this.token;
    const timer = setTimeout(() => {
      if (this.pendiente?.token === token) this.pendiente = null;
      if (token !== this.token) return;
      this.ejecutarAhora(f, el, act);
    }, esMovimientoReducido118(this.doc, this.win) ? 0 : 180);
    this.pendiente = { timer, token, el, f, act };
  }

  private cancelarTodo(): void {
    this.cancelarPendiente();
    this.limpiarFocos();
    this.limpiarFocoTrasAccion();
    this.suprimirToque = false;
    const g = this.g;
    this.g = null;
    if (g) {
      if (g.tm) clearTimeout(g.tm);
      if (g.tp) clearTimeout(g.tp);
      g.el.classList.remove('maca-g118-presion');
      if (g.fase === 'desliza' && g.b) this.limpia(g.el, g.b, false);
    }
    this.cerrarTodoInmediato();
    this.ejecutarLimpiezas();
  }

  private cerrarTodoInmediato(): void {
    this.cierra(false);
    this.cierraMenu(false);
  }

  private bandeja(el: HTMLElement, lado: 'izq' | 'der', acts: AccionGestos118[], f: FilaGestos118): HTMLElement | null {
    const parent = el.parentElement;
    if (!parent) return null;
    if (this.win.getComputedStyle(parent).position === 'static') {
      parent.dataset.gsPos = '1';
      parent.style.position = 'relative';
    }
    const b = this.doc.createElement('div');
    b.className = 'maca-g118-bandeja' + (lado === 'der' ? ' der' : '');
    b.setAttribute('role', 'group');
    b.setAttribute('aria-label', 'Acciones');
    const r = el.getBoundingClientRect();
    Object.assign(b.style, { left: '0px', top: '0px', width: `${r.width}px`, height: `${r.height}px` });
    const rad = this.win.getComputedStyle(el).borderRadius;
    if (rad && rad !== '0px') b.style.borderRadius = rad;
    if (lado === 'der') {
      const accion = acts[0];
      const seguro = colorSeguro118(accion?.color);
      if (seguro) b.style.setProperty('--gs-der', seguro);
      if (accion?.boton) {
        const btn = this.botonAccion(accion, 0);
        b.appendChild(btn);
      } else if (accion) {
        const span = this.doc.createElement('span');
        span.className = 'maca-g118-der-et';
        if (accion.ico) span.appendChild(crearIcono118(this.doc, accion.ico));
        const texto = this.doc.createElement('span');
        texto.textContent = accion.t;
        span.appendChild(texto);
        b.appendChild(span);
      }
    } else {
      acts.forEach((a, i) => b.appendChild(this.botonAccion(a, i)));
    }
    parent.appendChild(b);
    const o = b.getBoundingClientRect();
    b.style.left = `${r.left - o.left}px`;
    b.style.top = `${r.top - o.top}px`;
    void f;
    return b;
  }

  private botonAccion(accion: AccionGestos118, index: number): HTMLButtonElement {
    const btn = this.doc.createElement('button');
    btn.type = 'button';
    btn.dataset.gs = String(index);
    btn.className = `maca-g118-t-${tonoValido118(accion.tono)}`;
    const seguro = colorSeguro118(accion.color);
    if (seguro) btn.style.setProperty('--gs-c', seguro);
    if (accion.ico) btn.appendChild(crearIcono118(this.doc, accion.ico));
    const label = this.doc.createElement('span');
    label.textContent = accion.t;
    btn.appendChild(label);
    return btn;
  }

  private mover(el: HTMLElement, x: number): void {
    el.style.setProperty('translate', x ? `${x}px 0` : '');
  }

  private recortar(b: HTMLElement | null, lado: 'izq' | 'der', x: number, w: number): void {
    if (!b) return;
    const v = Math.max(0, Math.min(w, Math.abs(x)));
    b.style.clipPath = lado === 'der' ? `inset(0 ${w - v}px 0 0)` : `inset(0 0 0 ${w - v}px)`;
  }

  private limpia(el: HTMLElement, b: HTMLElement | null, suave: boolean): void {
    const fin = () => {
      if (b?.parentElement) {
        const p = b.parentElement;
        b.remove();
        if (p.dataset.gsPos) {
          p.style.position = '';
          delete p.dataset.gsPos;
        }
      }
      el.classList.remove('maca-g118-mueve', 'maca-g118-suelta');
      el.style.setProperty('translate', '');
    };
    if (suave && !esMovimientoReducido118(this.doc, this.win)) {
      el.classList.add('maca-g118-suelta');
      this.mover(el, 0);
      if (b) {
        b.style.transition = 'clip-path 240ms var(--ease-out,cubic-bezier(.2,.8,.2,1))';
        this.recortar(b, b.classList.contains('der') ? 'der' : 'izq', 0, el.offsetWidth);
      }
      this.programarLimpieza(fin, 250);
    } else fin();
  }

  public cierra(suave = true): void {
    if (!this.abierta) return;
    const a = this.abierta;
    this.abierta = null;
    this.limpia(a.el, a.b, suave);
  }

  private pointerDown(e: PointerEvent): void {
    this.suprimirToque = false;
    if (!this.hostActual()) {
      this.cancelarTodo();
      return;
    }
    this.cancelarPendiente();
    if (this.abierta && e.target instanceof Node && !this.abierta.b.contains(e.target) && !this.abierta.el.contains(e.target)) this.cierra();
    if (!esPunteroPrimario118(e) || this.g) return;
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    const hit = this.filaDe(target);
    if (!hit) return;
    const nested = target.closest('a,button,input,select,textarea,[contenteditable="true"],[contenteditable=""]');
    if (nested && nested !== hit.el) return;
    if (this.abierta && this.abierta.el === hit.el) {
      this.cierra();
      this.callar = Date.now();
      return;
    }
    if (e.pointerType !== 'mouse') {
      const edge = GESTOS_118.BORDE_SISTEMA_PX;
      if (e.clientX <= edge || e.clientX >= this.win.innerWidth - edge) return;
    }
    const g: EstadoGesto118 = {
      ...hit, x0: e.clientX, y0: e.clientY, t0: performance.now(), id: e.pointerId,
      fase: 'espera', dx: 0,
    };
    this.g = g;
    if (this.quiere(hit.f, hit.el, 'menu')) {
      g.tm = setTimeout(() => {
        if (!this.g || this.g !== g || g.fase !== 'espera') return;
        g.fase = 'menu';
        g.el.classList.remove('maca-g118-presion');
        this.callar = Date.now();
        this.vibrar('sel');
        this.abreMenu(g.f, g.el, { x: g.x0, y: g.y0 });
        this.g = null;
      }, GESTOS_118.PULSACION_MS);
      g.tp = setTimeout(() => {
        if (this.g === g && g.fase === 'espera') g.el.classList.add('maca-g118-presion');
      }, GESTOS_118.PRESION_MS);
    }
  }

  private pointerMove(e: PointerEvent): void {
    const g = this.g;
    if (!g || e.pointerId !== g.id) return;
    if (!this.hostActual()) { this.cancelarTodo(); return; }
    const dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;
    if (g.fase === 'espera') {
      if (Math.hypot(dx, dy) > GESTOS_118.MOVIMIENTO_CANCELA_PX) {
        if (g.tm) clearTimeout(g.tm);
        if (g.tp) clearTimeout(g.tp);
        g.el.classList.remove('maca-g118-presion');
      }
      const decision = decidirMovimiento118(g.fase, dx, dy, this.quiere(g.f, g.el, 'izq'), this.quiere(g.f, g.el, 'der'));
      if (decision === 'cancela') {
        this.g = null;
        // Un arrastre que el canon no permite (p. ej. derecha en Cotizaciones) tampoco es un toque normal.
        if (Math.abs(dx) > GESTOS_118.SCROLL_DY_PX || Math.abs(dy) > GESTOS_118.SCROLL_DY_PX) {
          this.callar = Date.now();
          this.suprimirToque = true;
        }
        return;
      }
      if (decision === 'espera' || decision === 'ignora') return;
      const lado = decision;
      g.lado = lado;
      g.fase = 'desliza';
      g.w = g.el.offsetWidth;
      g.x0 += dx > 0 ? GESTOS_118.INICIO_DX_PX : -GESTOS_118.INICIO_DX_PX;
      const derecha = lado === 'der' ? g.f.der?.(g.el) ?? null : null;
      const acts = lado === 'izq'
        ? this.conMas(g.f, g.el, g.f.izq?.(g.el) ?? [])
        : derecha ? [derecha] : null;
      if (!acts || acts.length === 0) {
        this.g = null;
        return;
      }
      g.acts = acts;
      g.b = this.bandeja(g.el, lado, acts, g.f);
      g.el.classList.add('maca-g118-mueve');
      g.lim = lado === 'izq' ? limiteBandeja118(acts.length) : g.w;
      g.x1 = dx;
      try { g.el.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
    }
    if (g.fase !== 'desliza') return;
    e.preventDefault();
    let x = dx;
    const izq = g.lado === 'izq';
    if (izq) x = resistenciaIzquierda118(x, g.lim ?? 0);
    else x = resistenciaDerecha118(x, g.w ?? 0);
    const ahora = performance.now();
    const prev = g.tPrev ?? g.t0;
    g.v = (dx - (g.x1 ?? dx)) / Math.max(1, ahora - prev);
    g.x1 = dx;
    g.tPrev = ahora;
    g.dx = x;
    this.mover(g.el, x);
    if (g.b) this.recortar(g.b, g.lado ?? 'izq', x, g.w ?? 0);
    if (!izq) {
      const ok = x > umbralDerecha118(g.w ?? 0);
      if (ok !== !!g.listo) {
        g.listo = ok;
        g.b?.classList.toggle('listo', ok);
        if (ok) this.vibrar('sel');
      }
    }
  }

  private soltar(e: PointerEvent): void {
    const g = this.g;
    if (!g || e.pointerId !== g.id) {
      if (!g && this.suprimirToque) {
        this.suprimirToque = false;
        const target = e.target instanceof Element ? e.target : null;
        if (target && this.filaDe(target)) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        }
      }
      return;
    }
    if (g.tm) clearTimeout(g.tm);
    if (g.tp) clearTimeout(g.tp);
    g.el.classList.remove('maca-g118-presion');
    if (g.fase !== 'desliza') {
      this.g = null;
      return;
    }
    this.callar = Date.now();
    const { el, f, b, lado, acts, w } = g;
    const x = g.dx;
    const v = g.v ?? 0;
    this.g = null;
    if (e.type === 'pointercancel' || !this.hostActual()) {
      this.cancelarPendiente();
      this.limpia(el, b ?? null, false);
      return;
    }
    const actionList = acts ?? [];
    if (lado === 'der') {
      const act = actionList[0];
      const ok = debeEjecutarDerecha118(x, v, w ?? 0) && !!act && this.accionPuede(f, el, act);
      if (ok && act?.boton && b) {
        const hijo = b.firstElementChild as HTMLElement | null;
        const bw = Math.min((w ?? 0) * 0.6, (hijo?.offsetWidth ?? 0) + 8);
        el.classList.add('maca-g118-suelta');
        this.mover(el, bw);
        b.style.transition = 'clip-path 240ms var(--ease-out,cubic-bezier(.2,.8,.2,1))';
        this.recortar(b, 'der', bw, w ?? 0);
        this.abre(el, f, b, [act!]);
        this.vibrar('sel');
      } else if (ok && act) {
        this.limpia(el, b ?? null, true);
        this.programarDiferida(f, el, act);
      } else {
        this.limpia(el, b ?? null, true);
      }
      return;
    }
    const lim = limiteBandeja118(actionList.length);
    if (debeAbrirIzquierda118(x, v, actionList.length) && b) {
      el.classList.add('maca-g118-suelta');
      this.mover(el, -lim);
      b.style.transition = 'clip-path 240ms var(--ease-out,cubic-bezier(.2,.8,.2,1))';
      this.recortar(b, 'izq', -lim, w ?? 0);
      this.abre(el, f, b, actionList);
      this.vibrar('sel');
    } else this.limpia(el, b ?? null, true);
  }

  private conMas(f: FilaGestos118, el: HTMLElement, acts: AccionGestos118[]): AccionGestos118[] {
    if (!f.menu) return acts;
    return [...acts, {
      t: 'Más', ico: 'mas', tono: 'papel', run: (x) => {
        const r = x.getBoundingClientRect();
        this.abreMenu(f, x, { x: r.right - 24, y: r.top + r.height / 2 });
      },
    }];
  }

  private abre(el: HTMLElement, f: FilaGestos118, b: HTMLElement, acts: AccionGestos118[]): void {
    this.abierta = { el, f, b, acts };
    b.addEventListener('click', (ev) => {
      const target = ev.target instanceof Element ? ev.target.closest<HTMLElement>('[data-gs]') : null;
      if (!target) return;
      ev.stopPropagation();
      ev.preventDefault();
      const act = acts[Number(target.dataset.gs)];
      this.cierra(false);
      this.vibrar('tap');
      if (!act) return;
      if (!this.ejecutarAhora(f, el, act)) return;
      this.armarFocoTrasAccion(el);
    });
    b.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        this.cierra(false);
        el.focus({ preventScroll: true });
      }
    });
  }

  private fino(): boolean {
    try {
      return !!this.win.matchMedia?.('(hover: hover) and (pointer: fine)').matches
        && this.win.innerWidth >= GESTOS_118.FINO_MIN_ANCHO_PX;
    } catch { return false; }
  }

  private abreMenu(f: FilaGestos118, el: HTMLElement, pt: { x: number; y: number }, teclado = false): void {
    const host = this.hostActual();
    if (!host) return;
    this.cierraMenu(false);
    this.cierra(false);
    const m = f.menu?.(el);
    if (!m || m.items.length === 0) return;
    this.sonar('abre');
    const pop = this.fino();
    const velo = this.doc.createElement('div');
    const box = this.doc.createElement('div');
    velo.className = 'maca-g118-velo';
    box.className = 'maca-g118-menu ' + (pop ? 'pop' : 'hoja');
    box.setAttribute('role', 'menu');
    box.setAttribute('aria-label', m.t || 'Acciones');
    if (m.t) {
      const h = this.doc.createElement('h2');
      h.textContent = m.t;
      box.appendChild(h);
    }
    if (m.s) {
      const p = this.doc.createElement('p');
      p.textContent = m.s;
      box.appendChild(p);
    }
    m.items.forEach((a, i) => {
      const btn = this.doc.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'menuitem');
      btn.className = 'maca-g118-it' + (a.tono === 'rojo' ? ' rojo' : '');
      btn.dataset.gs = String(i);
      const color = colorSeguro118(a.color);
      if (color) btn.style.setProperty('--gs-ic', color);
      if (a.ico) btn.appendChild(crearIcono118(this.doc, a.ico));
      const label = this.doc.createElement('span');
      label.textContent = a.t;
      btn.appendChild(label);
      box.appendChild(btn);
    });
    const cancel = this.doc.createElement('button');
    cancel.type = 'button';
    cancel.className = 'maca-g118-cancel';
    cancel.textContent = 'Cancelar';
    box.appendChild(cancel);
    host.append(velo, box);
    if (pop) {
      const r = box.getBoundingClientRect();
      const vw = this.win.innerWidth;
      const vh = this.win.innerHeight;
      let x = pt.x;
      let y = pt.y;
      let ox = 'left';
      let oy = 'top';
      if (x + r.width > vw - GESTOS_118.POPOVER_MARGEN_PX) {
        x = Math.max(GESTOS_118.POPOVER_MARGEN_PX, x - r.width);
        ox = 'right';
      }
      if (y + r.height > vh - GESTOS_118.POPOVER_MARGEN_PX) {
        y = Math.max(GESTOS_118.POPOVER_MARGEN_PX, y - r.height);
        oy = 'bottom';
      }
      Object.assign(box.style, { left: `${x}px`, top: `${y}px` });
      box.style.setProperty('--gs-o', `${oy} ${ox}`);
    }
    requestAnimationFrame(() => {
      velo.classList.add('on');
      box.classList.add('on');
    });
    const items = Array.from(box.querySelectorAll<HTMLButtonElement>('.maca-g118-it'));
    const fin = (accion: AccionGestos118 | null = null) => {
      this.cierraMenu(false);
      if (accion) {
        if (this.ejecutarAhora(f, el, accion)) {
          this.armarFocoTrasAccion(el);
        }
      } else {
        try { el.focus({ preventScroll: true }); } catch { /* sin foco */ }
      }
    };
    box.addEventListener('click', (ev) => {
      const target = ev.target instanceof Element ? ev.target.closest<HTMLElement>('.maca-g118-it') : null;
      if (target) {
        this.vibrar('tap');
        fin(m.items[Number(target.dataset.gs)] ?? null);
      } else if (ev.target instanceof Element && ev.target.closest('.maca-g118-cancel')) fin(null);
    });
    velo.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      fin(null);
    });
    box.addEventListener('keydown', (ev) => {
      const index = items.indexOf(this.doc.activeElement as HTMLButtonElement);
      if (ev.key === 'Escape') {
        ev.preventDefault();
        fin(null);
      } else if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        items[(index + 1) % items.length]?.focus();
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        items[(index - 1 + items.length) % items.length]?.focus();
      } else if (ev.key === 'Tab') {
        ev.preventDefault();
        items[(index + (ev.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
      }
    });
    this.menuAbierto = { velo, box, el, f, fin };
    this.programarFoco(() => {
      if (this.menuAbierto?.box !== box || !box.isConnected) return;
      (items[0] ?? box).focus({ preventScroll: true });
    }, teclado || pop ? 0 : 60);
  }

  private cierraMenu(suave = true): void {
    if (!this.menuAbierto) return;
    const { velo, box } = this.menuAbierto;
    this.menuAbierto = null;
    this.limpiarFocos();
    if (!suave || esMovimientoReducido118(this.doc, this.win)) {
      velo.remove();
      box.remove();
      return;
    }
    velo.classList.remove('on');
    box.classList.remove('on');
    this.programarLimpieza(() => {
      velo.remove();
      box.remove();
    }, box.classList.contains('hoja') ? 260 : 150);
  }

  private contextMenu(e: MouseEvent): void {
    if (!this.hostActual()) return;
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    const hit = this.filaDe(target);
    if (!hit || !this.quiere(hit.f, hit.el, 'menu')) return;
    e.preventDefault();
    if (this.g) {
      if (this.g.tm) clearTimeout(this.g.tm);
      if (this.g.tp) clearTimeout(this.g.tp);
      this.g.el.classList.remove('maca-g118-presion');
      this.g = null;
    }
    const pe = e as MouseEvent & { pointerType?: string };
    if (pe.pointerType === 'touch' || e.button !== 2) this.callar = Date.now();
    this.abreMenu(hit.f, hit.el, { x: e.clientX, y: e.clientY });
  }

  private keyDown(e: KeyboardEvent): void {
    if (!this.hostActual()) {
      if (this.g || this.abierta || this.menuAbierto || this.pendiente) this.cancelarTodo();
      return;
    }
    if (esTeclaCancelacion118(e)) {
      if (this.menuAbierto) {
        e.preventDefault();
        this.menuAbierto.fin(null);
        return;
      }
      if (this.g || this.pendiente) {
        e.preventDefault();
        this.cancelarTodo();
        return;
      }
      if (this.abierta) {
        const el = this.abierta.el;
        this.cierra(false);
        el.focus({ preventScroll: true });
        return;
      }
    }
    if (!(e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) return;
    const active = this.doc.activeElement;
    if (!(active instanceof Element)) return;
    const hit = this.filaDe(active);
    if (!hit || !this.quiere(hit.f, hit.el, 'menu')) return;
    e.preventDefault();
    const r = hit.el.getBoundingClientRect();
    this.abreMenu(hit.f, hit.el, { x: r.left + 24, y: r.bottom - 8 }, true);
  }
}

let singleton: { win: Window; doc: Document; motor: MotorGestos118 } | null = null;

/** Instancia única para la app y para #656: importar este módulo no añade oyentes hasta pedirla. */
export function obtenerGestorGestos118(
  doc: Document = document,
  win: Window = window,
  host?: HTMLElement | (() => HTMLElement | null) | null,
): MotorGestos118 {
  if (!singleton || singleton.doc !== doc || singleton.win !== win) {
    singleton?.motor.destruir();
    singleton = { doc, win, motor: new MotorGestos118({ doc, win, host: host ?? null }) };
  } else if (host !== undefined) {
    singleton.motor.fijarHost(host);
  }
  return singleton.motor;
}

/** Registro común acotado para #656 y pantallas: misma instancia y listeners únicos. */
export function registrarFilaGestos118(spec: FilaGestos118, doc?: Document, win?: Window): () => void {
  return obtenerGestorGestos118(doc, win).registrarFila(spec);
}

export function suspenderGestos118(): void {
  singleton?.motor.suspender();
}

export function reanudarGestos118(): void {
  singleton?.motor.reanudar();
}

export function destruirGestorGestos118(): void {
  singleton?.motor.destruir();
  singleton = null;
}
