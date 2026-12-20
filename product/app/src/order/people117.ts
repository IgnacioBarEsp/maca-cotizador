// Personas del taller v1.17 (#557): grupos, textos, permisos y acciones de cuenta (sin UI).
import { PERMISSIONS, type AccountEntry, type Permission, type Role } from '../../../shared/src/domain/accounts';

export type EstadoPersona117 = 'pendiente' | 'activa' | 'sin_acceso';

/** Compatible con AccountEntry de hoy y con el estado sin_acceso del parche de cuentas. */
export type Persona117 = Omit<AccountEntry, 'status'> & {
  status: EstadoPersona117;
  removedAt?: string | null;
};

export type GrupoPersonas117 = {
  porAprobar: Persona117[];
  conAcceso: Persona117[];
  sinAcceso: Persona117[];
};

export function agruparPersonas117(people: readonly Persona117[]): GrupoPersonas117 {
  const groups: GrupoPersonas117 = { porAprobar: [], conAcceso: [], sinAcceso: [] };
  for (const person of people) {
    if (person.status === 'pendiente') groups.porAprobar.push(person);
    else if (person.status === 'sin_acceso') groups.sinAcceso.push(person);
    else groups.conAcceso.push(person);
  }
  return groups;
}

export const ETIQUETAS_PERMISO117: Record<Permission, { title: string; help: string }> = {
  catalogo: {
    title: 'Editar catálogo, precios y reglas',
    help: 'Ramos, insumos, Mi página, promociones y ajustes.',
  },
  pedidos: {
    title: 'Gestionar pedidos y pagos',
    help: 'Apartar, cobrar, entregar, cancelar y canjear regalos.',
  },
};

export const DESCRIPCION_ADMINISTRADORA117 =
  'Puede gestionar el taller, aprobar solicitudes y cambiar permisos.';
export const DESCRIPCION_COLABORADORA117 =
  'Podrá cotizar, registrar clientes y consultar el taller, incluidos los costos.';
export const AYUDA_SUMAR_PERSONA117 =
  'La persona crea su cuenta desde la entrada y aparece en «Por aprobar» hasta que una administradora la aprueba.';

export function nombrePersona117(entry: Persona117): string {
  const name = (entry.name ?? '').trim();
  if (name !== '') return name;
  const email = (entry.email ?? '').trim();
  return email !== '' ? email : 'Cuenta sin nombre';
}

export function tituloPersona117(entry: Persona117, esPropia: boolean): string {
  return `${nombrePersona117(entry)}${esPropia ? ' · Tú' : ''}`;
}

export function tituloDetalle117(entry: Persona117): string {
  return entry.status === 'pendiente' ? `Aprobar a ${nombrePersona117(entry)}` : nombrePersona117(entry);
}

export function textoPermisos117(entry: Pick<Persona117, 'role' | 'permissions'>): string {
  if (entry.role === 'admin') return 'Administradora';
  if (entry.permissions.length === 0) return 'Solo cotizaciones y clientes';
  return PERMISSIONS.filter((permission) => entry.permissions.includes(permission))
    .map((permission) => ETIQUETAS_PERMISO117[permission].title)
    .join(' · ');
}

export function resumenEstado117(entry: Persona117): string {
  if (entry.status === 'pendiente') return 'Solicitud';
  if (entry.status === 'sin_acceso') return 'Sin acceso';
  return textoPermisos117(entry);
}

export function lineaPersona117(entry: Persona117): string {
  const email = (entry.email ?? '').trim();
  return `${email !== '' ? email : 'Sin correo'} · ${resumenEstado117(entry)}`;
}

export type ConfirmacionPersona117 = 'rechazar' | 'quitar';

export type AccionPersona117 =
  | { action: 'aprobar'; role: Role; permissions: Permission[] }
  | { action: 'cambiar'; role: Role; permissions: Permission[] }
  | { action: 'rechazar' }
  | { action: 'quitar' }
  | { action: 'devolver' };

export function permisosElegidos117(permissions: readonly Permission[]): Permission[] {
  return PERMISSIONS.filter((permission) => permissions.includes(permission));
}

export function etiquetaPrimaria117(status: EstadoPersona117): string {
  if (status === 'pendiente') return 'Aprobar acceso';
  if (status === 'sin_acceso') return 'Devolver acceso';
  return 'Guardar permisos';
}

/** La acción destructiva que ofrece el detalle (su texto literal vive en el JSX de People117.web.tsx). */
export function accionSecundaria117(status: EstadoPersona117): ConfirmacionPersona117 | null {
  if (status === 'pendiente') return 'rechazar';
  if (status === 'activa') return 'quitar';
  return null;
}

export function preguntaConfirmacion117(kind: ConfirmacionPersona117, entry: Persona117): string {
  return kind === 'rechazar'
    ? `¿Rechazar a ${nombrePersona117(entry)}?`
    : `¿Quitar acceso a ${nombrePersona117(entry)}?`;
}

/**
 * Quitar conserva la fila sin_acceso y por eso ofrece devolverla; a los 90 días se olvida. Rechazar olvida la
 * solicitud en el acto y no ofrece «Podrás devolverle el acceso.».
 */
export function consecuenciaConfirmacion117(kind: ConfirmacionPersona117, entry: Persona117): string {
  const identification = (entry.email ?? '').trim() || nombrePersona117(entry);
  const base = `${identification} ya no podrá entrar. Las cotizaciones, los clientes y los pedidos se conservan.`;
  return kind === 'quitar'
    ? `${base} Podrás devolverle el acceso. Si no se lo devuelves en 90 días, se olvida su cuenta.`
    : base;
}

export function accionPrimaria117(entry: Persona117, permissions: readonly Permission[]): AccionPersona117 {
  if (entry.status === 'pendiente') {
    return { action: 'aprobar', role: 'colaboradora', permissions: permisosElegidos117(permissions) };
  }
  if (entry.status === 'sin_acceso') return { action: 'devolver' };
  return {
    action: 'cambiar',
    role: entry.role,
    permissions: entry.role === 'admin' ? [] : permisosElegidos117(permissions),
  };
}

export function avisoAccion117(action: AccionPersona117['action'], name: string): string {
  if (action === 'quitar') return `Sin acceso · ${name}`;
  if (action === 'rechazar') return `Solicitud rechazada · ${name}`;
  if (action === 'devolver') return `Acceso devuelto · ${name}`;
  return `Permisos guardados · ${name}`;
}

/**
 * Nunca se ofrecen acciones sobre la propia cuenta ni sobre una administradora con acceso. A una
 * administradora en «Sin acceso» otra administradora sí puede devolverle el acceso.
 */
export function mostrarAcciones117(entry: Persona117, meUid: string | null): boolean {
  return entry.uid !== meUid && (entry.role !== 'admin' || entry.status === 'sin_acceso');
}

/** Los permisos se pueden editar al aprobar o guardar; al devolver acceso se conservan los anteriores. */
export function permisosEditables117(entry: Persona117, meUid: string | null): boolean {
  return mostrarAcciones117(entry, meUid) && entry.status !== 'sin_acceso';
}

/** Causa escrita cuando los controles de permisos quedan apagados. */
export function causaPermisosApagados117(entry: Persona117, meUid: string | null): string | null {
  if (entry.status === 'sin_acceso') return 'Devuelve el acceso para cambiar los permisos.';
  if (entry.uid === meUid) return 'No puedes cambiar tus propios permisos.';
  if (entry.role === 'admin') return 'Solo una administradora puede cambiar los permisos.';
  return null;
}

export const SIN_ACCESO_TITULO117 = 'Sin acceso';
export const SIN_ACCESO_TEXTO117 =
  'Tu cuenta de este taller no tiene acceso. Pide a una administradora que te devuelva el acceso.';
export type RespuestaCuenta117 = { error?: unknown; account?: unknown; message?: unknown };

export function esSinAcceso117(body: RespuestaCuenta117 | null | undefined): boolean {
  return body?.error === 'not_allowed' && body?.account === 'sin_acceso';
}

export function estadoDeErrorCuenta117(body: RespuestaCuenta117 | null | undefined): 'sin_acceso' | 'pendiente' | 'otro' {
  if (body?.error !== 'not_allowed') return 'otro';
  if (body.account === 'sin_acceso') return 'sin_acceso';
  if (body.account === 'pending') return 'pendiente';
  return 'otro';
}

export const AVISO_CUENTA_CAMBIO117 = 'La cuenta cambió en otra pantalla. Se actualizó la lista.';

/** Una cuenta decidida antes en otro teléfono responde not_found («ya no está»). */
export function esConflictoCuenta117(error: unknown): boolean {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return /ya no est[aá]/i.test(message) && /cuenta|solicitud/i.test(message);
}
