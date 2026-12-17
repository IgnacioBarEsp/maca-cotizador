export type EntryPolicy117 = {
  allowGuest: boolean;
};

const WORKSHOP_PATTERN_117 = /^[a-z0-9][a-z0-9-]{0,63}$/;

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
): boolean {
  return (
    policy !== null &&
    (welcomeOpen || (!linked && !policy.allowGuest))
  );
}
