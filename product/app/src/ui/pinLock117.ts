// Bloqueo con PIN local v1.17 (#548): lógica pura + almacenamiento del dispositivo.
// No cifra los datos del taller: solo guarda una prueba PBKDF2-SHA256 del PIN.
// Usa su propia clave porque el almacén de preferencias reescribe la suya con otra forma.
import { clearDeferredPaymentIntents117 } from '../order/deferredPayment117';

export const PIN_STORAGE_KEY = 'maca-device-pin-v1';
export const PIN_LOCKOUT_KEY = 'maca-device-pin-lockout-v1';
export const PIN_INACTIVITY_MS = 900000;
export const PIN_ITERATIONS = 100000;
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_FIRST_WAIT_MS = 30000;
export const PIN_MAX_WAIT_MS = 900000;
const SALT_BYTES = 16;
const PROOF_BYTES = 32;

export type PinCreateResult = { ok: true } | { ok: false; error: string };
type StoredPin = { salt: string; proof: string };
type StoredLockout = { attempts: number; round: number; until: number };

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    const triple = (a << 16) | ((b ?? 0) << 8) | (c ?? 0);
    out += B64.charAt((triple >> 18) & 63);
    out += B64.charAt((triple >> 12) & 63);
    out += b === undefined ? '=' : B64.charAt((triple >> 6) & 63);
    out += c === undefined ? '=' : B64.charAt(triple & 63);
  }
  return out;
}

function fromBase64(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(value) || value.length % 4 !== 0) return null;
  const clean = value.replace(/=+$/, '');
  const out: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const index = B64.indexOf(clean.charAt(i));
    if (index < 0) return null;
    buffer = (buffer << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

function storage(): Storage | null {
  try {
    const candidate = (globalThis as unknown as { localStorage?: Storage }).localStorage;
    return candidate ?? null;
  } catch {
    return null;
  }
}

function readStoredPin(): StoredPin | null {
  try {
    const store = storage();
    if (!store) return null;
    const raw = store.getItem(PIN_STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.salt !== 'string' || record.salt.length === 0) return null;
    if (typeof record.proof !== 'string' || record.proof.length === 0) return null;
    return { salt: record.salt, proof: record.proof };
  } catch {
    return null;
  }
}

function readLockout(): StoredLockout {
  try {
    const store = storage();
    if (!store) return { attempts: 0, round: 0, until: 0 };
    const raw = store.getItem(PIN_LOCKOUT_KEY);
    if (raw === null) return { attempts: 0, round: 0, until: 0 };
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { attempts: 0, round: 0, until: 0 };
    }
    const record = parsed as Record<string, unknown>;
    const attempts = typeof record.attempts === 'number' && Number.isSafeInteger(record.attempts) && record.attempts >= 0
      ? record.attempts : 0;
    const round = typeof record.round === 'number' && Number.isSafeInteger(record.round) && record.round >= 0
      ? record.round : 0;
    const until = typeof record.until === 'number' && Number.isFinite(record.until) && record.until > 0
      ? record.until : 0;
    return { attempts, round, until };
  } catch {
    return { attempts: 0, round: 0, until: 0 };
  }
}

function writeLockout(state: StoredLockout): void {
  try {
    const store = storage();
    if (!store) return;
    store.setItem(PIN_LOCKOUT_KEY, JSON.stringify(state));
  } catch {
    // Sin almacenamiento la espera no sobrevive a la recarga.
  }
}

function webCrypto(): Crypto | null {
  try {
    const candidate = (globalThis as unknown as { crypto?: Crypto }).crypto;
    if (!candidate || !candidate.subtle || typeof candidate.getRandomValues !== 'function') {
      return null;
    }
    return candidate;
  } catch {
    return null;
  }
}

async function deriveProof(pin: string, salt: Uint8Array, crypto: Crypto): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pin) as unknown as BufferSource,
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: PIN_ITERATIONS,
      hash: 'SHA-256',
    },
    key,
    PROOF_BYTES * 8,
  );
  return new Uint8Array(bits);
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

export async function createPin117(pin: string, repeat: string): Promise<PinCreateResult> {
  if (!/^[0-9]{4}$/.test(pin)) {
    return { ok: false, error: 'Escribe cuatro dígitos.' };
  }
  if (pin !== repeat) {
    return { ok: false, error: 'Los dos PIN deben coincidir.' };
  }
  const crypto = webCrypto();
  if (!crypto) {
    return { ok: false, error: 'No se pudo crear el PIN en este navegador.' };
  }

  let saltBytes: Uint8Array<ArrayBuffer>;
  let proofBytes: Uint8Array;
  try {
    saltBytes = new Uint8Array(new ArrayBuffer(SALT_BYTES));
    crypto.getRandomValues(saltBytes);
    proofBytes = await deriveProof(pin, saltBytes, crypto);
  } catch {
    return { ok: false, error: 'No se pudo crear el PIN en este navegador.' };
  }

  try {
    const store = storage();
    if (!store) throw new Error('storage unavailable');
    const record: StoredPin = {
      salt: toBase64(saltBytes),
      proof: toBase64(proofBytes),
    };
    store.setItem(PIN_STORAGE_KEY, JSON.stringify(record));
  } catch {
    return { ok: false, error: 'No se guardó el PIN. Revisa el espacio disponible.' };
  }
  return { ok: true };
}

export async function verifyPin117(value: string): Promise<boolean> {
  if (!/^[0-9]{4}$/.test(value)) return false;
  const record = readStoredPin();
  if (record === null) return false;

  const crypto = webCrypto();
  if (!crypto) throw new Error('No se pudo comprobar el PIN en este navegador.');
  const salt = fromBase64(record.salt);
  const expected = fromBase64(record.proof);
  if (salt === null || expected === null) {
    throw new Error('No se pudo comprobar el PIN en este navegador.');
  }

  const actual = await deriveProof(value, salt, crypto);
  return sameBytes(actual, expected);
}

export function clearPinLockout117(): void {
  try {
    const store = storage();
    if (!store) return;
    store.removeItem(PIN_LOCKOUT_KEY);
  } catch {
    // Sin almacenamiento no hay espera persistida que borrar.
  }
}

export function clearPin117(): void {
  try {
    const store = storage();
    if (!store) return;
    store.removeItem(PIN_STORAGE_KEY);
  } catch {
    // Sin almacenamiento no hay PIN persistido que borrar.
  }
  clearPinLockout117();
}

export function hasPin117(): boolean {
  return readStoredPin() !== null;
}

/** Milisegundos que faltan para poder volver a intentar el PIN (0 si no hay espera). */
export function pinLockoutRemaining117(nowMs: number): number {
  const state = readLockout();
  if (!Number.isFinite(nowMs) || state.until <= nowMs) return 0;
  return state.until - nowMs;
}

/** Registra un PIN incorrecto. Tras 5 intentos abre una espera que se duplica en cada tanda. */
export function recordPinFailure117(nowMs: number): { remainingMs: number; attempts: number } {
  const state = readLockout();
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  if (state.until > now) {
    return { remainingMs: state.until - now, attempts: 0 };
  }
  const attempts = state.attempts + 1;
  if (attempts >= PIN_MAX_ATTEMPTS) {
    const waitMs = Math.min(PIN_FIRST_WAIT_MS * 2 ** state.round, PIN_MAX_WAIT_MS);
    writeLockout({ attempts: 0, round: state.round + 1, until: now + waitMs });
    return { remainingMs: waitMs, attempts: 0 };
  }
  writeLockout({ attempts, round: state.round, until: 0 });
  return { remainingMs: 0, attempts };
}

/** Un PIN correcto limpia los intentos y la espera acumulada. */
export function resetPinAttempts117(): void {
  clearPinLockout117();
}

export function pinWaitText117(ms: number): string {
  const totalSeconds = Math.max(1, Math.ceil(ms / 1000));
  if (totalSeconds < 60) return `${totalSeconds} s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds === 0 ? `${minutes} min` : `${minutes} min ${seconds} s`;
}

/**
 * Salida «Olvidé mi PIN»: solo borra el PIN si cerrar sesión terminó bien.
 * Si falla o lanza, el PIN y el bloqueo siguen intactos.
 */
export async function signOutThenClearPin117(signOut: () => Promise<boolean>): Promise<boolean> {
  try {
    const ok = await signOut();
    if (!ok) return false;
    clearDeferredPaymentIntents117();
    clearPin117();
    return true;
  } catch {
    return false;
  }
}

/**
 * true si hay PIN y la app debe bloquearse:
 * - al abrir la app (sin marca de última actividad),
 * - tras 15 minutos completos sin actividad (900000 ms).
 * Sin PIN nunca bloquea.
 */
export function shouldLock117(lastActiveMs: number | null | undefined, nowMs: number): boolean {
  if (!hasPin117()) return false;
  if (typeof lastActiveMs !== 'number' || !Number.isFinite(lastActiveMs)) return true;
  if (!Number.isFinite(nowMs)) return true;
  return nowMs - lastActiveMs >= PIN_INACTIVITY_MS;
}

type InertTarget = {
  setAttribute(name: string, value: string): unknown;
  removeAttribute(name: string): unknown;
} | null;

/** Defensa doble mientras el PIN bloquea: el shell deja de aceptar foco, clics y lectura. */
export function applyShellInert117(node: InertTarget, inert: boolean): void {
  if (!node) return;
  if (inert) {
    node.setAttribute('inert', '');
    node.setAttribute('aria-hidden', 'true');
  } else {
    node.removeAttribute('inert');
    node.removeAttribute('aria-hidden');
  }
}

type FocusNodeLike = {
  focus(options?: { preventScroll?: boolean }): void;
  isConnected?: boolean;
  hidden?: boolean;
  disabled?: boolean;
  getAttribute?(name: string): string | null;
  setAttribute?(name: string, value: string): unknown;
  removeAttribute?(name: string): unknown;
  addEventListener?(type: string, listener: () => void, options?: unknown): unknown;
  removeEventListener?(type: string, listener: () => void, options?: unknown): unknown;
  closest?(selector: string): unknown;
  querySelector?(selector: string): unknown;
  querySelectorAll?(selector: string): unknown;
  ownerDocument?: {
    querySelector?(selector: string): unknown;
    querySelectorAll?(selector: string): ArrayLike<unknown>;
    defaultView?: { getComputedStyle?(node: unknown): { display?: string; visibility?: string; opacity?: string } } | null;
  } | null;
};

type ShellNodeLike = {
  setAttribute(name: string, value: string): unknown;
  removeAttribute(name: string): unknown;
  contains?(other: unknown): boolean;
  querySelector?(selector: string): unknown;
  querySelectorAll?(selector: string): unknown;
  focus?(options?: { preventScroll?: boolean }): void;
  isConnected?: boolean;
  getAttribute?(name: string): string | null;
  ownerDocument?: FocusNodeLike['ownerDocument'];
};

/** Guarda el foco solo si está dentro del shell, antes de aplicar inert. */
export function saveShellFocus117(shell: ShellNodeLike | null, active: unknown): FocusNodeLike | null {
  if (!shell || !active || active === shell) return null;
  const candidate = active as FocusNodeLike;
  if (typeof candidate.focus !== 'function') return null;
  try {
    return typeof shell.contains === 'function' && shell.contains(active) ? candidate : null;
  } catch {
    return null;
  }
}

const temporaryTabIndex117 = new WeakMap<object, () => void>();

function isVisibleFocus117(node: FocusNodeLike): boolean {
  if (node.isConnected === false || typeof node.focus !== 'function') return false;
  if (node.hidden === true || node.disabled === true) return false;
  try {
    if (node.getAttribute?.('hidden') != null) return false;
    if (node.getAttribute?.('aria-hidden') === 'true') return false;
    if (node.getAttribute?.('inert') != null) return false;
  } catch {
    return false;
  }
  try {
    if (typeof node.closest === 'function' && node.closest('[hidden], [inert], [aria-hidden="true"]') !== null) {
      return false;
    }
  } catch {
    // Sin selector cercano se decide con los atributos propios.
  }
  try {
    const view = node.ownerDocument?.defaultView;
    if (view && typeof view.getComputedStyle === 'function') {
      const style = view.getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' || style.opacity === '0') {
        return false;
      }
    }
  } catch {
    // Sin estilos computados se confía en la conexión y los atributos.
  }
  return true;
}

function focusNode117(node: FocusNodeLike, temporaryTabIndex: boolean): boolean {
  if (!isVisibleFocus117(node)) return false;
  let added = false;
  try {
    if (temporaryTabIndex && node.getAttribute?.('tabindex') == null) {
      node.setAttribute?.('tabindex', '-1');
      added = node.getAttribute?.('tabindex') === '-1';
    }
  } catch {
    added = false;
  }
  if (added && typeof node.addEventListener === 'function') {
    const clear = (): void => {
      temporaryTabIndex117.delete(node as object);
      try {
        if (node.getAttribute?.('tabindex') === '-1') node.removeAttribute?.('tabindex');
      } catch {
        // El nodo pudo desaparecer.
      }
      try {
        node.removeEventListener?.('blur', clear);
      } catch {
        // Sin listener que quitar.
      }
    };
    temporaryTabIndex117.set(node as object, clear);
    try {
      node.addEventListener('blur', clear, { once: true });
    } catch {
      // Si no admite listener, se limpia al siguiente intento o al desaparecer.
    }
  }
  try {
    node.focus({ preventScroll: true });
    return true;
  } catch {
    try {
      node.focus();
      return true;
    } catch {
      if (added) {
        try {
          node.removeAttribute?.('tabindex');
        } catch {
          // El nodo pudo desaparecer.
        }
      }
      return false;
    }
  }
}

function activeScreen117(shell: ShellNodeLike): FocusNodeLike | null {
  try {
    if (typeof shell.querySelectorAll === 'function') {
      const list = shell.querySelectorAll('[data-workshop-screen]') as { length?: number; [index: number]: unknown } | null;
      if (list && typeof list.length === 'number' && list.length > 0) {
        return list[list.length - 1] as FocusNodeLike;
      }
    }
  } catch {
    // Sigue con las búsquedas simples.
  }
  try {
    if (typeof shell.querySelector === 'function') {
      const screen = shell.querySelector('[data-workshop-screen]') as FocusNodeLike | null;
      if (screen) return screen;
      const content = shell.querySelector('[data-testid="workshop-content"]') as FocusNodeLike | null;
      if (content) return content;
    }
  } catch {
    // Cae al propio shell.
  }
  return shell as unknown as FocusNodeLike;
}

function firstHeading117(screen: FocusNodeLike): FocusNodeLike | null {
  const selector = 'h1, h2, [role="heading"]';
  try {
    if (typeof screen.querySelectorAll === 'function') {
      const list = screen.querySelectorAll(selector) as { length?: number; [index: number]: unknown } | null;
      if (list && typeof list.length === 'number') {
        for (let index = 0; index < list.length; index += 1) {
          const candidate = list[index] as FocusNodeLike;
          if (isVisibleFocus117(candidate)) return candidate;
        }
        return null;
      }
    }
  } catch {
    // Prueba la búsqueda simple.
  }
  try {
    const one = typeof screen.querySelector === 'function'
      ? screen.querySelector(selector) as FocusNodeLike | null
      : null;
    if (one && isVisibleFocus117(one)) return one;
  } catch {
    // Sin título disponible.
  }
  return null;
}

/** Enfoca el título de la pantalla activa o su propia raíz, sin dejar tabindex temporal al perder el foco. */
export function focusShellTitle117(shell: ShellNodeLike | null): void {
  if (!shell) return;
  const screen = activeScreen117(shell);
  if (!screen) return;
  const heading = firstHeading117(screen);
  if (heading && focusNode117(heading, true)) return;
  focusNode117(screen, true);
}

function modalDialogOpen117(shell: ShellNodeLike): boolean {
  try {
    const doc: { querySelectorAll?(selector: string): ArrayLike<unknown> } | null =
      shell.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
    if (!doc || typeof doc.querySelectorAll !== 'function') return false;
    // Solo cuentan los diálogos fuera del taller (el del PIN). Un diálogo del taller abierto al bloquear
    // (recibo, extras, clienta…) sigue abierto al desbloquear y no debe frenar la devolución del foco.
    const open = Array.from(doc.querySelectorAll('dialog[open]'));
    return open.some((dialog) => !(typeof shell.contains === 'function' && shell.contains(dialog)));
  } catch {
    return false;
  }
}

/**
 * Devuelve el foco tras quitar inert: al elemento guardado si sigue conectado y visible, al título
 * de la pantalla activa o a la raíz de la pantalla. Espera a que el diálogo deje de estar abierto y
 * verifica durante 2 frames para vencer a limpiezas tardías (WebKit).
 */
export function restoreShellFocus117(
  shell: ShellNodeLike | null,
  saved: unknown,
  schedule?: ((callback: () => void) => unknown) | null,
): void {
  if (!shell) return;
  const run = (): void => {
    const candidate = saved as FocusNodeLike | null;
    if (candidate && isVisibleFocus117(candidate) && focusNode117(candidate, false)) return;
    focusShellTitle117(shell);
  };
  const scheduleFocus = schedule !== undefined
    ? schedule
    : typeof requestAnimationFrame === 'function'
      ? (callback: () => void) => requestAnimationFrame(callback)
      : null;
  let verifyFrames = scheduleFocus ? 2 : 0;
  let waitFrames = scheduleFocus ? 60 : 0;
  const attempt = (): void => {
    if (scheduleFocus && modalDialogOpen117(shell)) {
      if (waitFrames > 0) {
        waitFrames -= 1;
        try {
          scheduleFocus(attempt);
          return;
        } catch {
          // Sin frame disponible: devuelve el foco ya.
        }
      }
      // Espera agotada: el foco vuelve igual para no quedar en body.
      run();
      return;
    }
    run();
    if (scheduleFocus && verifyFrames > 0) {
      verifyFrames -= 1;
      try {
        scheduleFocus(attempt);
      } catch {
        // Sin frame disponible queda el foco síncrono.
      }
    }
  };
  attempt();
}
