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
  quoteMarks118: null,
  quoteDiscount118: null,
  orderMarks118: 'pedidos',
  retentionPolicy118: null,
  retentionAction118: null,
  retentionAudit118: null,
  order: 'pedidos',
  payment: 'pedidos',
  redemption: 'pedidos',
  calendarMeta118: 'catalogo',
  pageMeta118: 'catalogo',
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

/** Own profile limits (#562): name on the profile screen, bio, and JPEG photo. */
export const PROFILE_NAME_MAX = 36;
export const PROFILE_BIO_MAX = 140;
export const PROFILE_PHOTO_SIZE = 240;
export const PROFILE_PHOTO_MAX_BYTES = 30 * 1024;
/** Canonical stored/returned photo: a JPEG data URL with this exact prefix (never raw base64 or another MIME). */
export const PROFILE_PHOTO_PREFIX = 'data:image/jpeg;base64,';

/** Normalized display name for the profile: 1 to 36 characters after collapsing spaces and trimming. */
export function cleanProfileName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.replace(/\s+/g, ' ').trim();
  // eslint-disable-next-line no-control-regex
  if (name.length === 0 || name.length > PROFILE_NAME_MAX || /[\u0000-\u001f\u007f]/.test(name)) return null;
  return name;
}

/** Canonical key for profile-name uniqueness: spaces collapsed, Unicode composed and case-folded. */
export function profileNameKey(name: string): string {
  return name.normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('es');
}

/** Optional bio: trimmed, empty becomes null; over 140 characters or control characters are rejected. */
export function cleanBio(value: unknown): { ok: true; value: string | null } | { ok: false } {
  if (value === null || value === undefined) return { ok: true, value: null };
  if (typeof value !== 'string') return { ok: false };
  const bio = value.replace(/\r\n?/g, '\n').trim();
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(bio) || bio.length > PROFILE_BIO_MAX) return { ok: false };
  return { ok: true, value: bio.length === 0 ? null : bio };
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
  /** Own profile (#562): visible to its owner and to administrators of the shop. */
  bio?: string | null;
  photo?: string | null;
}

/** DTO strict of POST /api/v1/account/profile: only name, bio and photo. */
export interface AccountProfileInput {
  name: string;
  bio: string;
  photo: string | null;
}

/** GET /api/v1/account: the account of this device. `pending` only for administrators. */
export interface MyAccount extends AccountRights {
  uid: string;
  name: string | null;
  permissions: Permission[];
  pending?: number;
  bio?: string | null;
  photo?: string | null;
}

export type AccountAction =
  | { action: 'aprobar'; role: Role; permissions: Permission[] }
  | { action: 'rechazar' }
  | { action: 'cambiar'; role: Role; permissions: Permission[] }
  | { action: 'quitar' }
  | { action: 'devolver' };
