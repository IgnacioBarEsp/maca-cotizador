const WORKSHOP_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const DOMAIN_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;
const WHITESPACE_PATTERN = /\s/;

function isWorkshop(workshop: string | undefined): workshop is string {
  return typeof workshop === 'string' && WORKSHOP_PATTERN.test(workshop);
}

function isCanonicalHttpsOrigin(origin: string | undefined): origin is string {
  if (typeof origin !== 'string' || !origin.startsWith('https://')) {
    return false;
  }

  const host = origin.slice('https://'.length);
  if (host.length === 0 || host.length > 253) {
    return false;
  }

  const labels = host.split('.');
  if (labels.length < 2) {
    return false;
  }

  for (const label of labels) {
    if (!DOMAIN_LABEL_PATTERN.test(label)) {
      return false;
    }
  }

  const last = labels[labels.length - 1];
  return last !== undefined && /[a-z]/.test(last);
}

function isKey(key: string | undefined): key is string {
  return typeof key === 'string' && key.trim().length > 0 && !WHITESPACE_PATTERN.test(key);
}

export function needsWorkshopCheck(
  nativeId: string | null | undefined,
  workshop: string | undefined,
): boolean {
  return (
    (typeof nativeId === 'string' && nativeId.startsWith('com.residencia.maca.w')) ||
    workshop !== undefined
  );
}

export async function matchesWorkshopInstall(
  nativeId: string | null | undefined,
  workshop: string | undefined,
  origin: string | undefined,
  key: string | undefined,
  sha256: (value: string) => Promise<string>,
): Promise<boolean> {
  if (
    typeof nativeId !== 'string' ||
    !isWorkshop(workshop) ||
    !isCanonicalHttpsOrigin(origin) ||
    !isKey(key)
  ) {
    return false;
  }

  try {
    const digest = await sha256(JSON.stringify([workshop, origin, key]));
    if (typeof digest !== 'string' || !SHA256_PATTERN.test(digest)) {
      return false;
    }

    return nativeId === `com.residencia.maca.w${digest.slice(0, 32)}`;
  } catch {
    return false;
  }
}
