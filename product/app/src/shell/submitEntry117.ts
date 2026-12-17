import type { EntryAttempt, EntryResult } from '../ui/Entry117';
import type { SessionApi } from './useSession';

const LOGIN_ERROR = 'No se pudo iniciar sesión.';
const CREATE_ERROR = 'No pude crear tu cuenta.';
const RECOVERY_ERROR = 'No se pudo enviar la solicitud de recuperación.';
const FALLBACK_ERROR = 'No se pudo completar la solicitud.';

const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const TECHNICAL_COMPOUND_ERROR = /\b[A-Z][A-Za-z0-9_]*(?:Error|Exception)\b/;
const TECHNICAL_PATTERN = new RegExp(
  [
    '\\b(?:TypeError|ReferenceError|SyntaxError|RangeError|EvalError|URIError|AggregateError|KeyError|NetworkError|DOMException)\\b',
    '\\b(?:Error|Exception)\\s*:',
    '\\b(?:ECONNREFUSED|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|EHOSTUNREACH|EPIPE|SQLSTATE|SQLITE|FATAL|PANIC|ENOENT|EACCES|ERR_[A-Z0-9_]+)\\b',
    '\\b(?:Internal Server Error|Bad Gateway|Service Unavailable|Gateway Timeout|Network request failed|Failed to fetch|fetch failed|Cannot read propert(?:y|ies)|is not a function|is not defined|Unexpected token|Permission denied)\\b',
    '\\bHTTP\\s*\\d{3}\\b',
    '\\b[45]\\d{2}\\b',
    'node_modules|node:internal',
    '\\bat\\s+(?:async\\s+)?[A-Za-z0-9_$.<>]+\\s*\\(',
    '\\.(?:js|ts):\\d+',
    '\\b(?:undefined|NaN|null)\\b',
    '\\b(?:stack|trace|console|JSON|timeout|timed out|network|database|sql|server)\\b',
  ].join('|'),
  'i',
);

function generalErrorFor(mode: EntryAttempt['mode']): string {
  switch (mode) {
    case 'login':
      return LOGIN_ERROR;
    case 'create':
      return CREATE_ERROR;
    case 'forgot':
      return RECOVERY_ERROR;
    default:
      return FALLBACK_ERROR;
  }
}

function safeMessage(
  message: string,
  email: string,
  password?: string,
): string | undefined {
  if (typeof message !== 'string') {
    return undefined;
  }

  if (message.trim().length === 0 || message.length > 300) {
    return undefined;
  }

  const lowerMessage = message.toLowerCase();

  if (email.length > 0 && lowerMessage.includes(email.toLowerCase())) {
    return undefined;
  }

  const trimmedEmail = email.trim();
  if (
    trimmedEmail.length > 0 &&
    lowerMessage.includes(trimmedEmail.toLowerCase())
  ) {
    return undefined;
  }

  if (EMAIL_PATTERN.test(message)) {
    return undefined;
  }

  if (
    typeof password === 'string' &&
    password.length > 0 &&
    message.includes(password)
  ) {
    return undefined;
  }

  if (
    lowerMessage.includes('key') ||
    lowerMessage.includes('token') ||
    lowerMessage.includes('secret') ||
    lowerMessage.includes('bearer')
  ) {
    return undefined;
  }

  if (/[\u0000-\u001f\u007f]/.test(message)) {
    return undefined;
  }

  if (/[{}\[\]]/.test(message)) {
    return undefined;
  }

  if (/https?:\/\//i.test(message)) {
    return undefined;
  }

  if (message.includes('\\')) {
    return undefined;
  }

  if (/\b[a-z][a-z0-9_]*\s*=\s*\S/i.test(message)) {
    return undefined;
  }

  if (/\b[A-Za-z0-9_-]{32,}\b/.test(message)) {
    return undefined;
  }

  if (
    TECHNICAL_COMPOUND_ERROR.test(message) ||
    TECHNICAL_PATTERN.test(message)
  ) {
    return undefined;
  }

  return message;
}

export async function submitEntry117(
  api: Pick<
    SessionApi,
    'link' | 'register' | 'sendPasswordReset' | 'finishWelcome' | 'busy'
  >,
  attempt: EntryAttempt,
): Promise<EntryResult> {
  const mode = attempt.mode;
  const generalError = generalErrorFor(mode);

  if (api.busy) {
    return { kind: 'error', message: generalError };
  }

  switch (mode) {
    case 'login': {
      const email = attempt.email;
      const password = attempt.password;

      if (typeof email !== 'string' || email.trim().length === 0) {
        return { kind: 'error', message: LOGIN_ERROR };
      }

      if (typeof password !== 'string' || password.length === 0) {
        return { kind: 'error', message: LOGIN_ERROR };
      }

      try {
        let failureMessage: string | undefined;

        const onEntryFailure = (message: string): void => {
          failureMessage = safeMessage(message, email, password);
        };

        const linked = await api.link(email, password, { onEntryFailure });

        if (linked !== true) {
          return {
            kind: 'error',
            message: failureMessage ?? LOGIN_ERROR,
          };
        }

        await api.finishWelcome();
        return { kind: 'notice', message: '' };
      } catch {
        return { kind: 'error', message: LOGIN_ERROR };
      }
    }

    case 'create': {
      const email = attempt.email;
      const name = attempt.name;
      const password = attempt.password;

      if (typeof email !== 'string' || email.trim().length === 0) {
        return { kind: 'error', message: CREATE_ERROR };
      }

      if (typeof name !== 'string' || name.trim().length === 0) {
        return { kind: 'error', message: CREATE_ERROR };
      }

      if (typeof password !== 'string' || password.length === 0) {
        return { kind: 'error', message: CREATE_ERROR };
      }

      try {
        let failureMessage: string | undefined;
        let pending = false;

        const onEntryFailure = (message: string): void => {
          failureMessage = safeMessage(message, email, password);
        };

        const onPending = (): void => {
          pending = true;
        };

        const linked = await api.register(name, email, password, {
          onEntryFailure,
          onPending,
        });

        if (pending && linked === true) {
          return { kind: 'requested' };
        }

        if (linked !== true) {
          return {
            kind: 'error',
            message: failureMessage ?? CREATE_ERROR,
          };
        }

        await api.finishWelcome();
        return { kind: 'notice', message: '' };
      } catch {
        return { kind: 'error', message: CREATE_ERROR };
      }
    }

    case 'forgot': {
      const email = attempt.email;

      if (typeof email !== 'string' || email.trim().length === 0) {
        return { kind: 'error', message: RECOVERY_ERROR };
      }

      try {
        const resetResult = await api.sendPasswordReset(email);
        const safe = safeMessage(resetResult.message, email);

        if (resetResult.ok === true) {
          return { kind: 'notice', message: safe ?? '' };
        }

        return { kind: 'error', message: safe ?? RECOVERY_ERROR };
      } catch {
        return { kind: 'error', message: RECOVERY_ERROR };
      }
    }

    default:
      return { kind: 'error', message: FALLBACK_ERROR };
  }
}
