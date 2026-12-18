import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { acquireSingleTabLock } from './web-platform';

type NavigationEntry = { type: string };
type LockLike = object;
type LockCallback = (lock: LockLike | null) => Promise<void> | undefined;
type LockOptions = { ifAvailable?: boolean };
type LockRequest = (name: string, options: LockOptions, callback: LockCallback) => Promise<unknown>;

const LOCK_NAME = 'maca-pestana-activa';
const heldLock: LockLike = {};

let requestMock: Mock<LockRequest>;
let getEntriesMock: Mock<(type: string) => NavigationEntry[]>;

function expectRequestsNeverSteal(): void {
  expect(requestMock).toHaveBeenCalled();
  for (const [name, options] of requestMock.mock.calls) {
    expect(name).toBe(LOCK_NAME);
    expect(options).toEqual({ ifAvailable: true });
  }
}

function mockLockAvailability(sequence: readonly boolean[]): Array<Promise<void> | undefined> {
  const remaining = [...sequence];
  const results: Array<Promise<void> | undefined> = [];
  requestMock.mockImplementation((_name, _options, callback) => {
    const available = remaining.shift() ?? false;
    const result = callback(available ? heldLock : null);
    results.push(result);
    return Promise.resolve(result);
  });
  return results;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  requestMock = vi.fn<LockRequest>();
  getEntriesMock = vi.fn<(type: string) => NavigationEntry[]>().mockReturnValue([{ type: 'navigate' }]);
  const actualPerformance = globalThis.performance;
  vi.stubGlobal('navigator', { locks: { request: requestMock } });
  vi.stubGlobal('performance', {
    getEntriesByType: getEntriesMock,
    now: () => actualPerformance.now(),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('acquireSingleTabLock', () => {
  it('keeps working when the lock API is unavailable', () => {
    vi.stubGlobal('navigator', {});
    const onResult = vi.fn<(acquired: boolean) => void>();

    acquireSingleTabLock(onResult);

    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(true);
    expect(requestMock).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps working when navigator.locks.request is unavailable', () => {
    vi.stubGlobal('navigator', { locks: {} });
    const onResult = vi.fn<(acquired: boolean) => void>();

    acquireSingleTabLock(onResult);

    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(true);
    expect(requestMock).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('on reload retries a null lock once after 100ms and then holds the acquired lock', async () => {
    getEntriesMock.mockReturnValue([{ type: 'reload' }]);
    const callbackResults = mockLockAvailability([false, true]);
    const onResult = vi.fn<(acquired: boolean) => void>();

    acquireSingleTabLock(onResult);

    expect(requestMock).toHaveBeenCalledTimes(1);
    expect(onResult).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);
    expect(callbackResults[0]).toBeUndefined();

    vi.advanceTimersByTime(99);
    expect(requestMock).toHaveBeenCalledTimes(1);
    expect(onResult).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(requestMock).toHaveBeenCalledTimes(2);
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(true);
    expect(vi.getTimerCount()).toBe(0);

    const heldResult = callbackResults[1];
    expect(heldResult).toBeInstanceOf(Promise);
    let settled = false;
    void heldResult?.then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      },
    );

    await Promise.resolve();
    vi.advanceTimersByTime(10_000);
    await Promise.resolve();

    expect(settled).toBe(false);
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(requestMock).toHaveBeenCalledTimes(2);
    expectRequestsNeverSteal();
  });

  it('reports false immediately once when another tab holds the lock on navigate', () => {
    getEntriesMock.mockReturnValue([{ type: 'navigate' }]);
    mockLockAvailability([]);
    const onResult = vi.fn<(acquired: boolean) => void>();

    acquireSingleTabLock(onResult);

    expect(requestMock).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(false);
    expect(vi.getTimerCount()).toBe(0);

    vi.advanceTimersByTime(1_000);
    expect(requestMock).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledTimes(1);
    expectRequestsNeverSteal();
  });

  it('reports false once after six total attempts when reload stays busy', () => {
    getEntriesMock.mockReturnValue([{ type: 'reload' }]);
    mockLockAvailability([]);
    const onResult = vi.fn<(acquired: boolean) => void>();

    acquireSingleTabLock(onResult);

    expect(requestMock).toHaveBeenCalledTimes(1);
    expect(onResult).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);

    for (let attempt = 2; attempt <= 6; attempt += 1) {
      vi.advanceTimersByTime(100);
      expect(requestMock).toHaveBeenCalledTimes(attempt);
      if (attempt < 6) {
        expect(onResult).not.toHaveBeenCalled();
        expect(vi.getTimerCount()).toBe(1);
      }
    }

    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(false);
    expect(vi.getTimerCount()).toBe(0);

    vi.advanceTimersByTime(1_000);
    expect(requestMock).toHaveBeenCalledTimes(6);
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(false);
    expectRequestsNeverSteal();
  });

  it('fails closed when the lock request rejects', async () => {
    getEntriesMock.mockReturnValue([{ type: 'reload' }]);
    requestMock.mockReturnValue(Promise.reject(new Error('lock denied')));
    const onResult = vi.fn<(acquired: boolean) => void>();

    acquireSingleTabLock(onResult);
    await Promise.resolve();
    await Promise.resolve();

    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(false);
    expect(requestMock).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);

    vi.advanceTimersByTime(1_000);
    await Promise.resolve();

    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(false);
    expect(requestMock).toHaveBeenCalledTimes(1);
    expectRequestsNeverSteal();
  });
});
