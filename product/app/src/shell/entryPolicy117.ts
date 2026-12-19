export type EntryPolicy117 = {
  allowGuest: boolean;
};

export const GUEST_KEY117 = 'maca-entrada-sin-cuenta-117';
const WORKSHOP_PATTERN_117 = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** Preferencia de este navegador: solo enciende la entrada sin cuenta si el despliegue ya la permite. */
export function readGuestPreference117(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(GUEST_KEY117) === '1';
  } catch {
    return false;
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
  return policy !== null && policy.allowGuest && readGuestPreference117();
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
  guestPreference: boolean = readGuestPreference117(),
): boolean {
  return (
    policy !== null &&
    (welcomeOpen || (!linked && !(policy.allowGuest && guestPreference)))
  );
}
