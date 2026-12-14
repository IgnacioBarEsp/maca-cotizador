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
  entrar: (pending: number) => (pending > 0
    ? (pending === 1 ? 'Un cambio está solo en este teléfono; al entrar, se reemplaza con lo de la cuenta.'
      : `${pending} cambios están solo en este teléfono; al entrar, se reemplazan con lo de la cuenta.`)
    : 'Sin cuenta, lo que guardes se queda solo en este teléfono; al entrar, se reemplaza con lo de la cuenta.'),
  // Two lines at 360 px (ronda 3): «Listo…» under the button already says she waits until she is approved.
  crear: 'Una administradora aprueba tu cuenta y elige qué puedes cambiar.',
} as const;
