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
