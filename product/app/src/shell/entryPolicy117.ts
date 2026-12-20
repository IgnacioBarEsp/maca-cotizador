import { syncStateName } from '../ui/saveStatus';

export type EntryPolicy117 = {
  allowGuest: boolean;
};

export const GUEST_KEY117 = 'maca-entrada-sin-cuenta-117';
const WORKSHOP_PATTERN_117 = /^[a-z0-9][a-z0-9-]{0,63}$/;

/**
 * Preferencia guardada de este navegador. `null` means there is no explicit preference yet, so the deployment value
 * decides; only a stored value overrides it.
 */
export function readGuestPreference117(): boolean | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const stored = localStorage.getItem(GUEST_KEY117);
    if (stored === null) return null;
    return stored === '1';
  } catch {
    return null;
  }
}

export function writeGuestPreference117(on: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(GUEST_KEY117, on ? '1' : '0');
  } catch {
    // La preferencia del navegador no bloquea los ajustes si no deja escribirla.
  }
}

export function guestAccess117(policy: EntryPolicy117 | null): boolean {
  if (policy === null || !policy.allowGuest) return false;
  const preference = readGuestPreference117();
  return preference ?? policy.allowGuest;
}

export function entryPolicy117(
  workshop: string | undefined,
  target: string | undefined,
  guest: string | undefined,
): EntryPolicy117 | null {
  if (
    workshop === undefined ||
    target === undefined ||
    workshop !== target ||
    !WORKSHOP_PATTERN_117.test(workshop)
  ) {
    return null;
  }

  return {
    allowGuest: guest === workshop,
  };
}

export function needsEntry117(
  policy: EntryPolicy117 | null,
  welcomeOpen: boolean,
  linked: boolean,
  guestPreference: boolean | null = readGuestPreference117(),
): boolean {
  if (policy === null) return false;
  const allowsGuest = policy.allowGuest && (guestPreference ?? policy.allowGuest);
  return welcomeOpen || (!linked && !allowsGuest);
}

/** #594: a linked account that cannot reach v1.17 now, and why. The entry v1.17 shows it, never the previous app (#416). */
export type HeldEntry117 = 'needs_password' | 'update_required' | 'revoked';

type EntrySession117 = { linkedCode: string | null; hasCredential?: () => boolean } | null | undefined;
type EntryReport117 = { state: string; revoked?: 'device' | 'account' | null } | null | undefined;

/** The same words the session says when the sync answers `update_required` (useSession). */
export const UPDATE_REQUIRED_117 = 'Hay una versión nueva de MACA: actualiza la app para seguir guardando en tu cuenta.';

const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

/**
 * With the policy on, a linked account whose password expired, whose phone was disconnected, whose app is too old or
 * whose credential is missing goes to the entry v1.17. Without the policy nothing changes (the laboratory app).
 */
export function heldEntry117(
  policy: EntryPolicy117 | null,
  session: EntrySession117,
  report: EntryReport117,
): HeldEntry117 | null {
  if (policy === null || !session?.linkedCode) return null;
  if (report?.state === 'revoked') return 'revoked';
  if (report?.state === 'update_required') return 'update_required';
  if (report?.state === 'needs_password' || session.hasCredential?.() !== true) return 'needs_password';
  return null;
}

/**
 * With the policy v1.17 on, the entry v1.17 shows on the first run and without an account, and also (#594) when the
 * linked account cannot reach v1.17: password to type again, phone disconnected, app to update or no credential.
 * Never the previous app (#416). Without the policy this is false and the laboratory app does not change.
 */
export function showsEntry117(
  policy: EntryPolicy117 | null,
  view: { session: EntrySession117; report: EntryReport117; welcomeOpen: boolean },
): boolean {
  if (policy === null || !view.session) return false;
  return needsEntry117(policy, view.welcomeOpen, Boolean(view.session.linkedCode)) || heldEntry117(policy, view.session, view.report) !== null;
}

/**
 * The note of the entry v1.17 for that state, made of the words «Guardado» already says (saveStatus). Without an account
 * only a disconnection is still true; an older report of the account says nothing (savingDetail).
 */
export function entryNotice117(
  policy: EntryPolicy117 | null,
  session: EntrySession117,
  report: EntryReport117,
): string | undefined {
  if (policy === null || !session) return undefined;
  const held = heldEntry117(policy, session, report) ?? (report?.state === 'revoked' ? 'revoked' : null);
  if (held === 'needs_password') return `${capital(syncStateName({ state: 'needs_password' }))}. Lo pendiente se conserva.`;
  if (held === 'update_required') return UPDATE_REQUIRED_117;
  if (held === 'revoked') {
    const revoked = report?.revoked ?? null;
    const name = `${capital(syncStateName({ state: 'revoked', revoked }))}.`;
    return revoked === 'account' ? name : `${name} Entra otra vez con tu cuenta.`;
  }
  return undefined;
}
