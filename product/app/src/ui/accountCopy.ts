// What «Cuenta» says about an account, kept apart from the screens so its words can be tested (P-21, Orquestador #292).
import { PERMISSION_LABELS, PERMISSIONS, type Permission, type Role } from '../../../shared/src/domain/accounts';

interface Rights { role: Role; permissions: Permission[] }

/** What a person may do, in the florist's words. */
export function rightsLine({ role, permissions }: Rights): string {
  if (role === 'admin') return 'Administradora: cambia todo y aprueba personas.';
  if (permissions.length === 0) return 'Colaboradora: cotiza y registra clientas.';
  return `Colaboradora: cotiza, registra clientas y cambia ${permissions.map((permission) => PERMISSION_LABELS[permission].title.toLowerCase()).join(' y ')}.`;
}

/** What a collaborator may not change, so «Cuenta» says the limit too (Orquestador M1, #292). Empty for administrators. */
export function limitsLine({ role, permissions }: Rights): string {
  if (role === 'admin') return '';
  const missing = PERMISSIONS.filter((permission) => !permissions.includes(permission)).map((permission) => PERMISSION_LABELS[permission].title);
  if (missing.length === 0) return 'Aprobar personas y cambiar permisos lo hace una administradora.';
  const [first, ...rest] = missing;
  const listed = [first, ...rest.map((title) => title.toLowerCase())].join(', y ');
  return `${listed} los cambia una administradora.`;
}

/** The one help line of each task (rule 8, Orquestador M2). */
export const ACCESS_HELP = {
  // P-40 ronda 2 (Gemini M-2): the data in her words, not «cambios»; what entering does is said by the window.
  entrar: (local: string) => (local !== ''
    ? `En este teléfono, sin cuenta: ${local}.`
    : 'Sin cuenta, lo que guardes se queda solo en este teléfono; al entrar, se reemplaza con lo de la cuenta.'),
  // Two lines at 360 px (ronda 3): «Listo…» under the button already says she waits until she is approved.
  crear: 'Una administradora aprueba tu cuenta y elige qué puedes cambiar.',
} as const;

/** P-40 (#374): the house window born from «Entrar con mi cuenta» on a phone with work done without an account. */
export const LOCAL_COPY = {
  label: (unsent: string) => `¿Entrar y borrar lo de este teléfono? Lo hecho sin cuenta (${unsent}) no pasa a tu cuenta.`,
  /** P-40 ronda 2 (Gemini M-1, revisión de código): the data is a visible line; the verbs stay short at 200 %. */
  note: (unsent: string) => `Lo de este teléfono no pasa a tu cuenta: ${unsent}.`,
  /** P-43 ronda 2 (Gemini M-3): the question heads the window; the count is already in the help line behind it. */
  carryLabel: (unsent: string) => `¿Qué hago con lo hecho sin cuenta? En este teléfono: ${unsent}.`,
  /** Gemini M-2: what goes and what is erased, each on its own line. */
  carryNote: (carried: string, left: string) =>
    ['¿Qué hago con lo hecho sin cuenta?', `Pasa a tu cuenta: ${carried}.`, ...(left ? [`No pasa y se borra aquí: ${left}.`] : [])].join('\n'),
  stay: 'Seguir sin cuenta',
  /** P-43 (#374, ronda B de P-40): her work goes to the account; prices stay out and the window says so. */
  carry: 'Llevarlo a mi cuenta',
  erase: 'Borrar de este teléfono y entrar',
} as const;

/**
 * P-53, remate de §2.7 (Fable): la causa escrita bajo «Crear cuenta y pedir acceso» apagado dice la condición real.
 * Con un campo vacío, los cuatro; con los cuatro llenos y la contraseña distinta, lo mismo que dice su campo.
 */
export function signUpCause(name: string, email: string, password: string, repeat: string): string {
  if (name.trim() === '' || email.trim() === '' || password === '' || repeat === '') return 'Llena los cuatro campos.';
  return 'No es igual a la contraseña.';
}
