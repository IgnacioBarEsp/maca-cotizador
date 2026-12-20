import type { EntityName } from '../protocol/types';

/**
 * Accounts of the shop (P-21, change account-roles). Access itself is still the allowlist: an account in it can link a
 * device. `accounts` adds who each one is, her role and what she may change. An allowlisted account with no row is a
 * founder added by the operator (`alta-cuenta`): she is an administrator.
 */
export const ROLES = ['admin', 'colaboradora'] as const;
export type Role = (typeof ROLES)[number];

/**
 * What an administrator may grant to a collaborator. Quoting and clients are always allowed: they are the daily work.
 * The permissions gate writes, not reads: every account of the shop reads the same data (costs included).
 */
export const PERMISSIONS = ['catalogo', 'pedidos'] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Safe default for someone new: she quotes and keeps clients; catalog, prices and orders wait for an administrator. */
export const DEFAULT_PERMISSIONS: readonly Permission[] = [];

export const PERMISSION_LABELS: Record<Permission, { title: string; detail: string }> = {
  catalogo: { title: 'Catálogo, precios y reglas', detail: 'Ramos, insumos, precios, envíos y reglas' },
  pedidos: { title: 'Pedidos y pagos', detail: 'Apartar, cobrar, entregar y cancelar' },
};

export const ROLE_LABELS: Record<Role, string> = { admin: 'Administradora', colaboradora: 'Colaboradora' };

export interface AccountRights {
  role: Role;
  permissions: readonly Permission[];
}

/** Full rights: an administrator, a founder without row, and the phone's local mode with fictitious data. */
export const FULL_RIGHTS: AccountRights = { role: 'admin', permissions: PERMISSIONS };

const ENTITY_PERMISSION: Record<EntityName, Permission | null> = {
  setting: 'catalogo',
  material: 'catalogo',
  model: 'catalogo',
  client: null,
  quote: null,
  order: 'pedidos',
  payment: 'pedidos',
  redemption: 'pedidos',
};

/** The permission a write of this entity needs, or null when every account may write it. */
export function permissionFor(entity: EntityName): Permission | null {
  return ENTITY_PERMISSION[entity] ?? null;
}

export function can(rights: AccountRights, permission: Permission | null): boolean {
  return permission === null || rights.role === 'admin' || rights.permissions.includes(permission);
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

/** Known permissions only, each once, in the canonical order; anything else reads as no permission. */
export function parsePermissions(value: unknown): Permission[] {
  let list: unknown = value;
  if (typeof value === 'string') {
    try {
      list = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return PERMISSIONS.filter((permission) => list.includes(permission));
}

/** A name for the request: 1 to 60 characters after trimming, no control characters. Null when it does not fit. */
export function cleanName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.replace(/\s+/g, ' ').trim();
  // eslint-disable-next-line no-control-regex
  if (name.length === 0 || name.length > 60 || /[\u0000-\u001f\u007f]/.test(name)) return null;
  return name;
}

/** Pending requests older than this are forgotten: name and e-mail are personal data (privacy review). */
export const PENDING_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Most pending requests at once, so a public link cannot fill the list. */
export const PENDING_LIMIT = 20;
/** A removed account stays in «Sin acceso» for 90 days to be given access back; then it is forgotten. */
export const SIN_ACCESO_TTL_MS = 90 * 24 * 60 * 60 * 1000;

/** One account as an administrator sees it in «Personas». */
export interface AccountEntry {
  uid: string;
  name: string | null;
  email: string | null;
  emailVerified: boolean;
  role: Role;
  status: 'pendiente' | 'activa' | 'sin_acceso';
  permissions: Permission[];
  requestedAt: string | null;
  /** Instant the account was removed, only for `sin_acceso`; kept until it is given back or forgotten. */
  removedAt?: string | null;
}

/** GET /api/v1/account: the account of this device. `pending` only for administrators. */
export interface MyAccount extends AccountRights {
  uid: string;
  name: string | null;
  permissions: Permission[];
  pending?: number;
}

export type AccountAction =
  | { action: 'aprobar'; role: Role; permissions: Permission[] }
  | { action: 'rechazar' }
  | { action: 'cambiar'; role: Role; permissions: Permission[] }
  | { action: 'quitar' }
  | { action: 'devolver' };
