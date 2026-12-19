import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Port117 } from '../quote/saveEditor117';
import { saveWorkspace117 } from '../quote/saveWorkspace117';
import { commitForSession117 } from './guardQuote117';
import type { WriteGuard117, WriteSession117 } from './writeLive117';

vi.mock('../quote/saveWorkspace117', () => ({ saveWorkspace117: vi.fn() }));

type SaveArgs = Parameters<typeof saveWorkspace117>;
type Supplied = SaveArgs[0];
type Shown = SaveArgs[1];
type Current = SaveArgs[2];
type Base = SaveArgs[3];
type Api = Parameters<typeof commitForSession117>[0];

const saved = vi.mocked(saveWorkspace117);
const deps = { store: {}, engine: {}, author: {} } as unknown as Port117['deps'];
const shown = { ctx: {} } as unknown as Shown;
const currentDoc = {} as unknown as Current;
const base = {} as unknown as Base;
const session: WriteSession117 = { store: deps.store, engine: deps.engine, author: deps.author, dataScope: 'lab-scope' };

let currentSession: WriteSession117 | null;
let canWrite = true;
let blocked = false;

function guard(): WriteGuard117 {
  return {
    start: session,
    current: () => currentSession,
    can: () => canWrite,
    blocked: () => blocked,
  };
}

function apiFor(workDeps: Port117['deps'] = deps) {
  const change = vi.fn(
    async <T,>(work: (d: Port117['deps']) => Promise<T>, scope?: string): Promise<T | null> => {
      if (scope !== undefined && scope !== session.dataScope) throw new Error('otra sesión');
      return work(workDeps);
    },
  );
  return { api: { change } as unknown as Api, change };
}

const portFor = (current: () => boolean) => ({ deps, current }) as unknown as Port117;

beforeEach(() => {
  vi.clearAllMocks();
  canWrite = true;
  blocked = false;
  currentSession = session;
});

describe('commitForSession117', () => {
  it('returns null before api.change when the stable guard is not live', async () => {
    const { api, change } = apiFor();
    const port = portFor(() => false);
    currentSession = null;
    const run = commitForSession117(api, guard(), port);
    await expect(run(port as unknown as Supplied, shown, currentDoc, base)).resolves.toBeNull();
    expect(change).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
  });

  it('writes across a ctx refresh: saveWorkspace receives the live deps without depending on port.current(ctx)', async () => {
    const { api, change } = apiFor();
    const port = portFor(() => false);
    const run = commitForSession117(api, guard(), port);
    await run(port as unknown as Supplied, shown, currentDoc, base);
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.calls[0]?.[1]).toBe('lab-scope');
    expect(saved).toHaveBeenCalledTimes(1);
    expect(saved.mock.calls[0]?.[0].deps).toBe(deps);
    expect(saved.mock.calls[0]?.[0].current({} as never)).toBe(true);
  });

  it('rejects when the guard permission or phase is retired before queueing', async () => {
    const { api, change } = apiFor();
    const port = portFor(() => true);
    const run = commitForSession117(api, guard(), port);
    canWrite = false;
    await expect(run(port as unknown as Supplied, shown, currentDoc, base)).resolves.toBeNull();
    canWrite = true;
    blocked = true;
    await expect(run(port as unknown as Supplied, shown, currentDoc, base)).resolves.toBeNull();
    expect(change).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
  });

  it('returns null without writing when the current session changes inside api.change', async () => {
    const { api, change } = apiFor();
    const port = portFor(() => true);
    const run = commitForSession117(api, guard(), port);
    change.mockImplementationOnce(async <T,>(work: (d: Port117['deps']) => Promise<T>) => {
      currentSession = { ...session, dataScope: 'otra' };
      return work(deps);
    });
    await expect(run(port as unknown as Supplied, shown, currentDoc, base)).resolves.toBeNull();
    expect(change).toHaveBeenCalledTimes(1);
    expect(saved).not.toHaveBeenCalled();
  });
});
