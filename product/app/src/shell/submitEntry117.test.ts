import { describe, expect, it, vi } from 'vitest';
import { submitEntry117 } from './submitEntry117';

type Attempt = {
  mode: 'login' | 'create' | 'forgot';
  email: string;
  password?: string;
  name?: string;
};

type EntryOptions = {
  onEntryFailure?: (message: string) => void;
  onPending?: () => void;
};

const EMAIL = 'entry.117@example.test';
const CREATE_EMAIL = 'create.117@example.test';
const PASSWORD = 'Synthetic-Credential-117';
const NAME = 'Synthetic Name 117';

const makeApi = () => ({
  busy: false,
  link: vi.fn(
    async (
      _email: string,
      _password: string,
      _options?: EntryOptions,
    ): Promise<boolean> => true,
  ),
  register: vi.fn(
    async (
      _name: string,
      _email: string,
      _password: string,
      _options?: EntryOptions,
    ): Promise<boolean> => true,
  ),
  sendPasswordReset: vi.fn(
    async (
      _email: string,
    ): Promise<{ ok: boolean; message: string }> => ({
      ok: true,
      message: 'Recovery message.',
    }),
  ),
  finishWelcome: vi.fn(async (): Promise<void> => {}),
});

const expectSame = (actual: unknown, expected: unknown): void => {
  expect(actual === expected).toBe(true);
};

const leaks = (
  message: string,
  values: Array<string | undefined>,
): boolean =>
  values.some(
    (value) =>
      typeof value === 'string' &&
      value.length > 0 &&
      message.includes(value),
  );

describe('submitEntry117', () => {
  it('finishes once after login and never sends local-work flags', async () => {
    const api = makeApi();

    const result = await submitEntry117(api, {
      mode: 'login',
      email: EMAIL,
      password: PASSWORD,
    });

    expect(api.link).toHaveBeenCalledTimes(1);
    const call = api.link.mock.calls[0];
    expect(call).toBeDefined();
    expectSame(call?.[0], EMAIL);
    expectSame(call?.[1], PASSWORD);

    const options = call?.[2];
    expect(options).toBeDefined();
    expect(options).not.toHaveProperty('discardLocal');
    expect(options).not.toHaveProperty('keepUnsent');
    expect(options).not.toHaveProperty('carryLocal');

    expect(api.finishWelcome).toHaveBeenCalledTimes(1);
    expect(api.register).not.toHaveBeenCalled();
    expect(api.sendPasswordReset).not.toHaveBeenCalled();
    expect(result.kind).toBe('notice');
  });

  it('returns the captured safe error on local-work conflict without finishing', async () => {
    const api = makeApi();
    const conflict = 'Local unsent work must be handled first.';

    api.link.mockImplementation(async (_email, _password, options) => {
      options?.onEntryFailure?.(conflict);
      return false;
    });

    const result = await submitEntry117(api, {
      mode: 'login',
      email: EMAIL,
      password: PASSWORD,
    });

    expect(result).toEqual({ kind: 'error', message: conflict });
    expect(api.finishWelcome).not.toHaveBeenCalled();
    expect(api.register).not.toHaveBeenCalled();
  });

  it('returns requested for pending registration without finishing', async () => {
    const api = makeApi();

    api.register.mockImplementation(
      async (_name, _email, _password, options) => {
        options?.onPending?.();
        return true;
      },
    );

    const result = await submitEntry117(api, {
      mode: 'create',
      name: NAME,
      email: CREATE_EMAIL,
      password: PASSWORD,
    });

    const call = api.register.mock.calls[0];
    expect(call).toBeDefined();
    expectSame(call?.[0], NAME);
    expectSame(call?.[1], CREATE_EMAIL);
    expectSame(call?.[2], PASSWORD);

    const options = call?.[3];
    expect(typeof options?.onPending).toBe('function');
    expect(typeof options?.onEntryFailure).toBe('function');

    expect(result).toEqual({ kind: 'requested' });
    expect(api.finishWelcome).not.toHaveBeenCalled();
    expect(api.link).not.toHaveBeenCalled();
  });

  it('finishes an active registration that completes without pending', async () => {
    const api = makeApi();

    const result = await submitEntry117(api, {
      mode: 'create',
      name: NAME,
      email: CREATE_EMAIL,
      password: PASSWORD,
    });

    expect(api.register).toHaveBeenCalledTimes(1);
    expect(api.finishWelcome).toHaveBeenCalledTimes(1);
    expect(api.link).not.toHaveBeenCalled();
    expect(result.kind).toBe('notice');
  });

  it('returns a safe error when login is denied', async () => {
    const api = makeApi();
    api.link.mockResolvedValue(false);

    const result = await submitEntry117(api, {
      mode: 'login',
      email: EMAIL,
      password: PASSWORD,
    });

    expect(result.kind).toBe('error');
    const message = result.kind === 'error' ? result.message : '';
    expect(message.length).toBeGreaterThan(0);
    expect(leaks(message, [EMAIL, PASSWORD])).toBe(false);
    expect(api.finishWelcome).not.toHaveBeenCalled();
  });

  it('catches thrown entry errors without echoing credentials', async () => {
    const api = makeApi();
    api.register.mockRejectedValue(
      new Error(`Denied ${NAME} ${CREATE_EMAIL} ${PASSWORD}`),
    );

    const result = await submitEntry117(api, {
      mode: 'create',
      name: NAME,
      email: CREATE_EMAIL,
      password: PASSWORD,
    });

    expect(result.kind).toBe('error');
    const message = result.kind === 'error' ? result.message : '';
    expect(message.length).toBeGreaterThan(0);
    expect(leaks(message, [NAME, CREATE_EMAIL, PASSWORD])).toBe(false);
    expect(api.finishWelcome).not.toHaveBeenCalled();
  });

  it('routes recovery using only the email and no entry methods', async () => {
    const api = makeApi();
    api.sendPasswordReset.mockResolvedValue({
      ok: true,
      message: 'Check your inbox.',
    });

    const result = await submitEntry117(api, {
      mode: 'forgot',
      email: EMAIL,
      password: PASSWORD,
      name: NAME,
    });

    expect(api.sendPasswordReset).toHaveBeenCalledTimes(1);
    const call = api.sendPasswordReset.mock.calls[0];
    expect(call).toBeDefined();
    expect(call?.length).toBe(1);
    expectSame(call?.[0], EMAIL);

    expect(api.link).not.toHaveBeenCalled();
    expect(api.register).not.toHaveBeenCalled();
    expect(api.finishWelcome).not.toHaveBeenCalled();
    expect(result).toEqual({ kind: 'notice', message: 'Check your inbox.' });
  });

  it('surfaces recovery failure as an error without entry calls', async () => {
    const api = makeApi();
    api.sendPasswordReset.mockResolvedValue({
      ok: false,
      message: 'No account found.',
    });

    const result = await submitEntry117(api, {
      mode: 'forgot',
      email: EMAIL,
    });

    expect(result).toEqual({ kind: 'error', message: 'No account found.' });
    expect(api.link).not.toHaveBeenCalled();
    expect(api.register).not.toHaveBeenCalled();
    expect(api.finishWelcome).not.toHaveBeenCalled();
  });

  it('returns an error and calls nothing while busy', async () => {
    const attempts: Attempt[] = [
      { mode: 'login', email: EMAIL, password: PASSWORD },
      {
        mode: 'create',
        name: NAME,
        email: CREATE_EMAIL,
        password: PASSWORD,
      },
      { mode: 'forgot', email: EMAIL },
    ];

    for (const attempt of attempts) {
      const api = makeApi();
      api.busy = true;

      const result = await submitEntry117(api, attempt);

      expect(result.kind).toBe('error');
      expect(api.link).not.toHaveBeenCalled();
      expect(api.register).not.toHaveBeenCalled();
      expect(api.sendPasswordReset).not.toHaveBeenCalled();
      expect(api.finishWelcome).not.toHaveBeenCalled();
    }
  });

  it('returns errors and makes no calls when credentials are missing', async () => {
    const attempts: Attempt[] = [
      { mode: 'login', email: EMAIL },
      { mode: 'login', email: '', password: PASSWORD },
      { mode: 'create', email: CREATE_EMAIL, password: PASSWORD },
      { mode: 'create', name: NAME, email: CREATE_EMAIL },
      { mode: 'create', name: NAME, email: '', password: PASSWORD },
      { mode: 'forgot', email: '' },
    ];

    for (const attempt of attempts) {
      const api = makeApi();

      const result = await submitEntry117(api, attempt);

      expect(result.kind).toBe('error');
      expect(api.link).not.toHaveBeenCalled();
      expect(api.register).not.toHaveBeenCalled();
      expect(api.sendPasswordReset).not.toHaveBeenCalled();
      expect(api.finishWelcome).not.toHaveBeenCalled();
    }
  });
});
