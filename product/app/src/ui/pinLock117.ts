// Bloqueo con PIN local v1.17 (#548): lógica pura + almacenamiento del dispositivo.
// No cifra los datos del taller: solo guarda una prueba PBKDF2-SHA256 del PIN.
// Usa su propia clave porque el almacén de preferencias reescribe la suya con otra forma.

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
  getAttribute?(name: string): string | null;
  setAttribute?(name: string, value: string): unknown;
};

type ShellNodeLike = {
  setAttribute(name: string, value: string): unknown;
  removeAttribute(name: string): unknown;
  contains?(other: unknown): boolean;
  querySelector?(selector: string): unknown;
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

/** Enfoca el título enfocable de la pantalla actual dentro del shell. */
export function focusShellTitle117(shell: ShellNodeLike | null): void {
  if (!shell || typeof shell.querySelector !== 'function') return;
  let title: FocusNodeLike | null = null;
  try {
    title = shell.querySelector('h1, [role="heading"]') as FocusNodeLike | null;
  } catch {
    title = null;
  }
  if (!title || typeof title.focus !== 'function') return;
  try {
    if (title.getAttribute?.('tabindex') == null) title.setAttribute?.('tabindex', '-1');
  } catch {
    // Sin atributos igual se intenta enfocar.
  }
  try {
    title.focus({ preventScroll: true });
  } catch {
    try {
      title.focus();
    } catch {
      // El título pudo desaparecer.
    }
  }
}

/**
 * Devuelve el foco tras quitar inert: al elemento guardado si sigue conectado o al título actual.
 * Reintenta en el siguiente frame para vencer a limpiezas tardías del diálogo (WebKit).
 */
export function restoreShellFocus117(
  shell: ShellNodeLike | null,
  saved: unknown,
  schedule?: ((callback: () => void) => unknown) | null,
): void {
  if (!shell) return;
  const run = (): void => {
    const candidate = saved as FocusNodeLike | null;
    if (candidate && candidate.isConnected !== false && typeof candidate.focus === 'function') {
      try {
        candidate.focus({ preventScroll: true });
        return;
      } catch {
        try {
          candidate.focus();
          return;
        } catch {
          // Si ya no acepta foco, cae al título de la pantalla actual.
        }
      }
    }
    focusShellTitle117(shell);
  };
  run();
  const scheduleFocus = schedule !== undefined
    ? schedule
    : typeof requestAnimationFrame === 'function'
      ? (callback: () => void) => requestAnimationFrame(callback)
      : null;
  if (!scheduleFocus) return;
  try {
    scheduleFocus(run);
  } catch {
    // Sin frame disponible queda el foco síncrono.
  }
}
