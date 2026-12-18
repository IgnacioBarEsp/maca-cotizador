export type Answer117 = Readonly<{
  version: string;
  option: string;
  kind: 'accepted' | 'declined';
  at: string;
}>;

function isAnswerKind(value: unknown): value is Answer117['kind'] {
  return value === 'accepted' || value === 'declined';
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function optionAllowed(
  option: string,
  options: readonly { option: string }[],
): boolean {
  for (const entry of options) {
    if (entry !== null && typeof entry === 'object' && entry.option === option) {
      return true;
    }
  }
  return false;
}

export function readAnswer117(
  raw: unknown,
  version: string,
  options: readonly { option: string }[],
  sentAt: string,
): Answer117 | null | undefined {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') return undefined;
  if (typeof version !== 'string' || typeof sentAt !== 'string') return undefined;
  if (!Array.isArray(options)) return undefined;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }

  if (!isPlainRecord(parsed)) return undefined;

  const keys = Object.keys(parsed);
  if (
    keys.length !== 4 ||
    keys[0] !== 'version' ||
    keys[1] !== 'option' ||
    keys[2] !== 'kind' ||
    keys[3] !== 'at'
  ) {
    return undefined;
  }

  let canonical: string;
  try {
    canonical = JSON.stringify(parsed);
  } catch {
    return undefined;
  }
  if (canonical !== raw) return undefined;

  const answerVersion = parsed.version;
  const answerOption = parsed.option;
  const answerKind = parsed.kind;
  const answerAt = parsed.at;

  if (
    typeof answerVersion !== 'string' ||
    typeof answerOption !== 'string' ||
    !isAnswerKind(answerKind) ||
    typeof answerAt !== 'string'
  ) {
    return undefined;
  }

  if (answerVersion !== version) return undefined;
  if (!optionAllowed(answerOption, options)) return undefined;

  const sentTime = Date.parse(sentAt);
  if (!Number.isFinite(sentTime)) return undefined;

  const atDate = new Date(answerAt);
  const atTime = atDate.getTime();
  if (!Number.isFinite(atTime)) return undefined;

  let canonicalAt: string;
  try {
    canonicalAt = atDate.toISOString();
  } catch {
    return undefined;
  }

  if (canonicalAt !== answerAt) return undefined;
  if (atTime < sentTime) return undefined;

  const result: Answer117 = Object.freeze({
    version: answerVersion,
    option: answerOption,
    kind: answerKind,
    at: answerAt,
  });

  return result;
}

export function answerTransition117(
  before: Answer117 | null,
  after: Answer117 | null,
): boolean {
  if (after === null) {
    return before !== null && typeof before === 'object';
  }
  if (typeof after !== 'object') return false;

  if (before === null) {
    return isAnswerKind(after.kind);
  }
  if (typeof before !== 'object') return false;

  if (before.kind !== 'accepted' || after.kind !== 'accepted') return false;

  if (
    typeof before.version !== 'string' ||
    typeof after.version !== 'string' ||
    typeof before.option !== 'string' ||
    typeof after.option !== 'string'
  ) {
    return false;
  }

  return before.version === after.version && before.option !== after.option;
}
