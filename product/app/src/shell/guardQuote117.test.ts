import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Port117 } from '../quote/saveEditor117';
import { saveWorkspace117 } from '../quote/saveWorkspace117';
import { commitForSession117 } from './guardQuote117';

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

function apiFor(workDeps: Port117['deps']) {
  const change = vi.fn(
    async <T,>(work: (d: Port117['deps']) => Promise<T>, _scope?: string): Promise<T | null> => work(workDeps),
  );
  return { api: { change } as unknown as Api, change };
}

const portFor = (current: () => boolean) => ({ deps, current }) as unknown as Port117;
const badDeps = (key: 'store' | 'engine' | 'author') =>
  ({ ...deps, [key]: {} }) as unknown as Port117['deps'];

beforeEach(() => {
  vi.clearAllMocks();
});

describe('commitForSession117', () => {
  it('returns null before api.change when port.current is false', async () => {
    const { api, change } = apiFor(deps);
    const port = portFor(() => false);
    const run = commitForSession117(api, 'scope', port);
    await expect(run(port as unknown as Supplied, shown, currentDoc, base)).resolves.toBeNull();
    expect(change).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
  });

  it('returns null when canStart starts true then turns false before save', async () => {
    const { api, change } = apiFor(deps);
    const port = portFor(() => true);
    let calls = 0;
    const run = commitForSession117(api, 'scope', port, () => ++calls === 1);
    await expect(run(port as unknown as Supplied, shown, currentDoc, base)).resolves.toBeNull();
    expect(change).toHaveBeenCalledTimes(1);
    expect(saved).not.toHaveBeenCalled();
  });

  it('returns null when port.current turns false inside api.change', async () => {
    const { api, change } = apiFor(deps);
    let calls = 0;
    const port = portFor(() => ++calls === 1);
    const run = commitForSession117(api, 'scope', port);
    await expect(run(port as unknown as Supplied, shown, currentDoc, base)).resolves.toBeNull();
    expect(change).toHaveBeenCalledTimes(1);
    expect(saved).not.toHaveBeenCalled();
  });

  it.each(['store', 'engine', 'author'] as const)('returns null without writing when %s differs', async (key) => {
    const { api, change } = apiFor(badDeps(key));
    const port = portFor(() => true);
    const run = commitForSession117(api, 'scope', port);
    await expect(run(port as unknown as Supplied, shown, currentDoc, base)).resolves.toBeNull();
    expect(change).toHaveBeenCalledTimes(1);
    expect(saved).not.toHaveBeenCalled();
  });

  it('passes dataScope and writes once with the live deps', async () => {
    const { api, change } = apiFor(deps);
    const port = portFor(() => true);
    const run = commitForSession117(api, 'lab-scope', port);
    await run(port as unknown as Supplied, shown, currentDoc, base);
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.calls[0]?.[1]).toBe('lab-scope');
    expect(saved).toHaveBeenCalledTimes(1);
    expect(saved.mock.calls[0]?.[0].deps).toBe(deps);
  });
});
