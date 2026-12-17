import { afterEach, expect, it, vi } from 'vitest';
import { createApkLookup } from './productionApk';

type Asset = {
  name?: string;
  state?: string;
  size?: number;
  browser_download_url?: string;
  digest?: string;
  uploader?: { login?: string };
  [key: string]: unknown;
};

type Release = {
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string | null;
  tag_name?: string;
  body?: string;
  assets?: Asset[];
  [key: string]: unknown;
};

type Call = { url: string; init: RequestInit | undefined };
type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
};

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 12; i += 1) await Promise.resolve();
};

const REPO = 'IgnacioBarEsp/maca-cotizador';
const API_BASE = `https://api.github.com/repos/${REPO}/releases?per_page=100&page=`;
const DOWNLOAD_BASE = `https://github.com/${REPO}/releases/download`;
const SHA = 'a'.repeat(64);
const COMMIT = 'b'.repeat(40);
const UPLOADER = 'github-actions[bot]';
const NEXT = '2.0.0';

const tag = (v: string): string => `produccion-v${v}`;
const apkFile = (v: string): string => `MACA-produccion-v${v}-arm64.apk`;
const sidecarFile = (v: string): string => `${apkFile(v)}.sha256`;
const download = (v: string, file: string): string => `${DOWNLOAD_BASE}/${tag(v)}/${file}`;

function notes(v: string, commit = COMMIT, sha = SHA): string {
  return `APK de PRODUCCIÓN arm64 firmado y verificado. Usa los servicios de producción de MACA.\n\nVersión: v${v}\nCommit: ${commit}\nSHA-256: ${sha}`;
}

function apkAsset(v: string, o: Partial<Asset> = {}): Asset {
  const name = apkFile(v);
  return {
    name,
    state: 'uploaded',
    size: 1024,
    browser_download_url: download(v, name),
    digest: `sha256:${SHA}`,
    uploader: { login: UPLOADER },
    ...o,
  };
}

function shaAsset(v: string, o: Partial<Asset> = {}): Asset {
  const name = sidecarFile(v);
  return {
    name,
    state: 'uploaded',
    size: 67 + apkFile(v).length,
    browser_download_url: download(v, name),
    uploader: { login: UPLOADER },
    ...o,
  };
}

function release(v: string, o: Partial<Release> = {}): Release {
  return {
    draft: false,
    prerelease: false,
    published_at: '2026-01-02T03:04:05Z',
    tag_name: tag(v),
    body: notes(v),
    assets: [apkAsset(v), shaAsset(v)],
    ...o,
  };
}

function filler(i: number): Release {
  return {
    draft: false,
    prerelease: false,
    published_at: '2026-01-01T00:00:00Z',
    tag_name: `otro-${i}`,
    body: 'x',
    assets: [],
  };
}

function available(v: string) {
  const file = apkFile(v);
  return { status: 'available' as const, version: v, url: download(v, file), file, sha256: SHA };
}

const jsonResponse = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });

function controlledJson(body: Promise<unknown>): Response {
  const response = new Response('{}', {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
  response.json = () => body;
  return response;
}

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

function stubFetch(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
) {
  const calls: Call[] = [];
  const request: typeof fetch = async (
    input: RequestInfo | URL,
    init?: Parameters<typeof fetch>[1],
  ) => {
    const url = urlOf(input);
    calls.push({ url, init });
    return handler(url, init);
  };
  return { request, calls };
}

function signalOf(call: Call): AbortSignal {
  const signal = call.init?.signal;
  if (!(signal instanceof AbortSignal)) throw new Error('missing abort signal');
  return signal;
}

function expectRequest(call: Call, page: number): void {
  expect(call.url).toBe(`${API_BASE}${page}`);
  expect(call.init).toBeDefined();
  const init = call.init;
  if (!init) throw new Error('missing request init');
  expect(init.method ?? 'GET').toBe('GET');
  expect(init.credentials).toBe('omit');
  expect(init.cache).toBe('no-store');
  expect(init.redirect).toBe('error');
  expect(init.referrerPolicy).toBe('no-referrer');
  expect(signalOf(call)).toBeInstanceOf(AbortSignal);
  const headers = new Headers(init.headers);
  expect(headers.get('authorization')).toBeNull();
}

const invalidWinning: Array<[string, (r: Release) => void]> = [
  [
    'missing draft',
    (r) => {
      delete (r as Partial<Release>).draft;
    },
  ],
  [
    'published_at not-a-date',
    (r) => {
      r.published_at = 'not-a-date';
    },
  ],
  [
    'published_at invalid calendar date',
    (r) => {
      r.published_at = '2026-02-30T03:04:05Z';
    },
  ],
  [
    'published_at null',
    (r) => {
      r.published_at = null;
    },
  ],
  [
    'target_commitish contradicts notes COMMIT',
    (r) => {
      r.target_commitish = 'c'.repeat(40);
    },
  ],
  [
    '1 byte sidecar',
    (r) => {
      r.assets![1]!.size = 1;
    },
  ],
  [
    'forged APK url',
    (r) => {
      r.assets = [
        apkAsset(NEXT, { browser_download_url: 'https://evil.invalid/apk' }),
        shaAsset(NEXT),
      ];
    },
  ],
  [
    'forged sidecar url',
    (r) => {
      r.assets = [
        apkAsset(NEXT),
        shaAsset(NEXT, { browser_download_url: 'https://evil.invalid/sha' }),
      ];
    },
  ],
  [
    'missing sidecar',
    (r) => {
      r.assets = [apkAsset(NEXT)];
    },
  ],
  [
    'missing APK',
    (r) => {
      r.assets = [shaAsset(NEXT)];
    },
  ],
  [
    'wrong APK uploader',
    (r) => {
      r.assets = [apkAsset(NEXT, { uploader: { login: 'attacker' } }), shaAsset(NEXT)];
    },
  ],
  [
    'wrong sidecar uploader',
    (r) => {
      r.assets = [apkAsset(NEXT), shaAsset(NEXT, { uploader: { login: 'attacker' } })];
    },
  ],
  [
    'duplicate APK asset',
    (r) => {
      r.assets = [apkAsset(NEXT), apkAsset(NEXT), shaAsset(NEXT)];
    },
  ],
  [
    'duplicate sidecar asset',
    (r) => {
      r.assets = [apkAsset(NEXT), shaAsset(NEXT), shaAsset(NEXT)];
    },
  ],
  [
    'bad digest case',
    (r) => {
      r.assets = [apkAsset(NEXT, { digest: `sha256:${SHA.toUpperCase()}` }), shaAsset(NEXT)];
    },
  ],
  [
    'missing digest',
    (r) => {
      const a = apkAsset(NEXT);
      delete a.digest;
      r.assets = [a, shaAsset(NEXT)];
    },
  ],
  [
    'APK not uploaded',
    (r) => {
      r.assets = [apkAsset(NEXT, { state: 'starter' }), shaAsset(NEXT)];
    },
  ],
  [
    'sidecar not uploaded',
    (r) => {
      r.assets = [apkAsset(NEXT), shaAsset(NEXT, { state: 'starter' })];
    },
  ],
  [
    'APK zero size',
    (r) => {
      r.assets = [apkAsset(NEXT, { size: 0 }), shaAsset(NEXT)];
    },
  ],
  [
    'sidecar unsafe size',
    (r) => {
      r.assets = [apkAsset(NEXT), shaAsset(NEXT, { size: Number.MAX_SAFE_INTEGER + 1 })];
    },
  ],
  [
    'extra notes text',
    (r) => {
      r.body = `${notes(NEXT)}\nextra`;
    },
  ],
  [
    'wrong notes version',
    (r) => {
      r.body = notes('2.0.1');
    },
  ],
  [
    'invalid notes commit',
    (r) => {
      r.body = notes(NEXT, COMMIT.toUpperCase());
    },
  ],
  [
    'notes sha mismatch',
    (r) => {
      r.body = notes(NEXT, COMMIT, 'c'.repeat(64));
    },
  ],
];

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('is cold until tap and returns direct available result with exact options and CRLF/final-newline notes', async () => {
  const v = '1.4.2';
  const unrelated: Asset = {
    name: `${apkFile(v)}.sig`,
    state: 'starter',
    size: 0,
    browser_download_url: 'https://example.invalid/unrelated',
    uploader: { login: 'someone' },
  };
  const rel = release(v, {
    body: `${notes(v).replace(/\n/g, '\r\n')}\r\n`,
    assets: [apkAsset(v), unrelated, shaAsset(v)],
  });
  const { request, calls } = stubFetch(() => jsonResponse([rel]));
  const api = createApkLookup('1.4.1', request);
  expect(calls).toHaveLength(0);
  await expect(api.lookup()).resolves.toEqual(available(v));
  expect(calls).toHaveLength(1);
  expectRequest(calls[0]!, 1);
});

it('fetches pages sequentially, uses numeric page numbers, and compares versions numerically', async () => {
  const p1 = deferred<unknown>();
  const p2 = deferred<unknown>();
  const page1 = [...Array.from({ length: 99 }, (_, i) => filler(i)), release('1.9.9')];
  const page2 = [release('1.10.0')];
  let index = 0;
  const responses = [controlledJson(p1.promise), controlledJson(p2.promise)];
  const { request, calls } = stubFetch(() => responses[index++]!);
  const api = createApkLookup('1.0.0', request);
  const result = api.lookup();
  await flush();
  expect(calls.map((c) => c.url)).toEqual([`${API_BASE}1`]);
  p1.resolve(page1);
  await flush();
  expect(calls.map((c) => c.url)).toEqual([`${API_BASE}1`, `${API_BASE}2`]);
  p2.resolve(page2);
  await expect(result).resolves.toEqual(available('1.10.0'));
  expect(calls).toHaveLength(2);
});

it('ignores previews, drafts, and unrelated/noncanonical tags', async () => {
  const list: Release[] = [
    release('9.0.0', { prerelease: true }),
    release('9.1.0', { draft: true }),
    release('9.2.0', { tag_name: 'v9.2.0' }),
    release('9.5.0', { tag_name: 'produccion-v09.5.0' }),
    release('1.5.0'),
  ];
  const { request } = stubFetch(() => jsonResponse(list));
  await expect(createApkLookup('1.0.0', request).lookup()).resolves.toEqual(available('1.5.0'));
});

it.each(['1.2', '1.2.3.4', '01.2.3', '-1.0.0', '9007199254740992.0.0'])(
  'errors without fetching for malformed installed %s',
  async (installed: string) => {
    const { request, calls } = stubFetch(() => {
      throw new Error('fetch must not run');
    });
    await expect(createApkLookup(installed, request).lookup()).resolves.toEqual({
      status: 'error',
    });
    expect(calls).toHaveLength(0);
  },
);

it('fails closed on partial release pages', async () => {
  const responses = [
    new Response(JSON.stringify([release(NEXT)]), {
      status: 206,
      headers: { 'content-type': 'application/json' },
    }),
    new Response(JSON.stringify([release(NEXT)]), {
      status: 200,
      headers: {
        'content-type': 'application/json',
        link: '<https://api.github.com/repositories/1/releases?page=2>; rel="next"',
      },
    }),
  ];
  for (const response of responses) {
    const { request } = stubFetch(() => response);
    await expect(createApkLookup(NEXT, request).lookup()).resolves.toEqual({ status: 'error' });
  }
});
it('sends no-cache header only on native', async () => {
  for (const os of ['android', 'ios', 'web'] as const) {
    vi.stubEnv('EXPO_OS', os);
    try {
      const { request, calls } = stubFetch(() => jsonResponse([release(NEXT)]));
      await expect(createApkLookup(NEXT, request).lookup()).resolves.toEqual(available(NEXT));
      const headers = new Headers(calls[0]?.init?.headers);
      expect(headers.get('cache-control')).toBe(os === 'web' ? null : 'no-cache, no-store');
    } finally {
      vi.unstubAllEnvs();
    }
  }
});
it('returns none when eligible releases are older than installed', async () => {
  const { request } = stubFetch(() => jsonResponse([release('1.9.9')]));
  await expect(createApkLookup('2.0.0', request).lookup()).resolves.toEqual({ status: 'none' });
});

it('errors on malformed JSON and non-array bodies', async () => {
  const factories: Array<() => Response> = [
    () => new Response('{', { status: 200 }),
    () => jsonResponse({}),
  ];
  for (const make of factories) {
    const { request, calls } = stubFetch(() => make());
    await expect(createApkLookup('1.0.0', request).lookup()).resolves.toEqual({
      status: 'error',
    });
    expect(calls).toHaveLength(1);
  }
});

it('errors on more than 100 items without paginating', async () => {
  const list = Array.from({ length: 101 }, (_, i) => filler(i));
  const { request, calls } = stubFetch(() => jsonResponse(list));
  await expect(createApkLookup('1.0.0', request).lookup()).resolves.toEqual({ status: 'error' });
  expect(calls).toHaveLength(1);
});

it('errors when page 10 is still full and stops after page 10', async () => {
  const full = Array.from({ length: 100 }, (_, i) => filler(i));
  const { request, calls } = stubFetch(() => jsonResponse(full));
  await expect(createApkLookup('1.0.0', request).lookup()).resolves.toEqual({ status: 'error' });
  expect(calls).toHaveLength(10);
  expect(calls[9]!.url).toBe(`${API_BASE}10`);
});

it('resolves error without throwing or logging on HTTP, redirect, and network failures', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const handlers: Array<() => Response | Promise<Response>> = [
    () => new Response('{}', { status: 500 }),
    () => new Response(null, { status: 302, headers: { location: 'https://example.invalid/' } }),
    () => Promise.reject(new TypeError('network')),
  ];
  for (const handler of handlers) {
    const { request } = stubFetch(handler);
    await expect(createApkLookup('1.0.0', request).lookup()).resolves.toEqual({
      status: 'error',
    });
  }
  expect(log).not.toHaveBeenCalled();
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
});

it('errors on ambiguous duplicate winner but permits duplicates below a unique winner', async () => {
  const dup = stubFetch(() => jsonResponse([release('2.0.0'), release('2.0.0'), release('1.1.0')]));
  await expect(createApkLookup('1.0.0', dup.request).lookup()).resolves.toEqual({
    status: 'error',
  });
  const unique = stubFetch(() =>
    jsonResponse([release('2.0.0'), release('1.1.0'), release('1.1.0')]),
  );
  await expect(createApkLookup('1.0.0', unique.request).lookup()).resolves.toEqual(
    available('2.0.0'),
  );
});

it.each(invalidWinning)(
  'errors without fallback when newest has %s',
  async (_label: string, mutate: (r: Release) => void) => {
    const newest = release(NEXT);
    mutate(newest);
    const { request, calls } = stubFetch(() => jsonResponse([newest, release('1.1.0')]));
    await expect(createApkLookup('1.0.0', request).lookup()).resolves.toEqual({
      status: 'error',
    });
    expect(calls).toHaveLength(1);
  },
);

it('times out the total 12000ms even when fetch ignores abort, aborts, and clears the timer', async () => {
  vi.useFakeTimers();
  const { request, calls } = stubFetch(() => new Promise<Response>(() => {}));
  const api = createApkLookup('1.0.0', request);
  const p = api.lookup();
  let settled = false;
  void p.then(
    () => {
      settled = true;
    },
    () => {
      settled = true;
    },
  );
  await flush();
  expect(calls).toHaveLength(1);
  const signal = signalOf(calls[0]!);
  await vi.advanceTimersByTimeAsync(11_999);
  expect(settled).toBe(false);
  expect(signal.aborted).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  await expect(p).resolves.toEqual({ status: 'error' });
  expect(signal.aborted).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

it('includes a hanging response.json() in the 12000ms total timeout', async () => {
  vi.useFakeTimers();
  const hanging = new Promise<never>(() => {});
  const { request, calls } = stubFetch(() => controlledJson(hanging));
  const api = createApkLookup('1.0.0', request);
  const p = api.lookup();
  let settled = false;
  void p.then(
    () => {
      settled = true;
    },
    () => {
      settled = true;
    },
  );
  await flush();
  expect(calls).toHaveLength(1);
  const signal = signalOf(calls[0]!);
  await vi.advanceTimersByTimeAsync(11_999);
  expect(settled).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  await expect(p).resolves.toEqual({ status: 'error' });
  expect(signal.aborted).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

it('shares one in-flight Promise for concurrent lookups and starts fresh after completion', async () => {
  const body = deferred<unknown>();
  let n = 0;
  const { request, calls } = stubFetch(() =>
    ++n === 1 ? controlledJson(body.promise) : jsonResponse([release('1.2.0')]),
  );
  const api = createApkLookup('1.0.0', request);
  const a = api.lookup();
  const b = api.lookup();
  expect(b).toBe(a);
  await flush();
  expect(calls).toHaveLength(1);
  body.resolve([release('1.2.0')]);
  await expect(a).resolves.toEqual(available('1.2.0'));
  const c = api.lookup();
  const d = api.lookup();
  expect(d).toBe(c);
  expect(c).not.toBe(a);
  await expect(c).resolves.toEqual(available('1.2.0'));
  expect(calls).toHaveLength(2);
});

it('cancel aborts the request, settles immediately even if fetch ignores abort, and clears timers', async () => {
  vi.useFakeTimers();
  const { request, calls } = stubFetch(() => new Promise<Response>(() => {}));
  const api = createApkLookup('1.0.0', request);
  const a = api.lookup();
  const b = api.lookup();
  expect(b).toBe(a);
  await flush();
  expect(calls).toHaveLength(1);
  const signal = signalOf(calls[0]!);
  expect(signal.aborted).toBe(false);
  api.cancel();
  expect(signal.aborted).toBe(true);
  await expect(a).resolves.toEqual({ status: 'cancelled' });
  expect(vi.getTimerCount()).toBe(0);
});

it('allows immediate retry after cancel and ignores stale fulfillment/cross-abort', async () => {
  vi.useFakeTimers();
  const d1 = deferred<Response>();
  const d2 = deferred<Response>();
  let n = 0;
  const { request, calls } = stubFetch(() => (++n === 1 ? d1.promise : d2.promise));
  const api = createApkLookup('1.0.0', request);
  const a = api.lookup();
  await flush();
  expect(calls).toHaveLength(1);
  api.cancel();
  const b = api.lookup();
  expect(b).not.toBe(a);
  await expect(a).resolves.toEqual({ status: 'cancelled' });
  await flush();
  expect(calls).toHaveLength(2);
  const s1 = signalOf(calls[0]!);
  const s2 = signalOf(calls[1]!);
  expect(s1.aborted).toBe(true);
  expect(s2.aborted).toBe(false);
  let settled = false;
  void b.then(
    () => {
      settled = true;
    },
    () => {
      settled = true;
    },
  );
  d1.resolve(controlledJson(Promise.resolve([release('9.9.9')])));
  await flush();
  expect(s2.aborted).toBe(false);
  expect(settled).toBe(false);
  d2.resolve(controlledJson(Promise.resolve([release('1.2.0')])));
  await expect(b).resolves.toEqual(available('1.2.0'));
  expect(s2.aborted).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});

it('ignores a stale rejection after immediate retry', async () => {
  vi.useFakeTimers();
  const d1 = deferred<Response>();
  const d2 = deferred<Response>();
  let n = 0;
  const { request, calls } = stubFetch(() => (++n === 1 ? d1.promise : d2.promise));
  const api = createApkLookup('1.0.0', request);
  const a = api.lookup();
  await flush();
  expect(calls).toHaveLength(1);
  api.cancel();
  const b = api.lookup();
  await expect(a).resolves.toEqual({ status: 'cancelled' });
  await flush();
  expect(calls).toHaveLength(2);
  let settled = false;
  void b.then(
    () => {
      settled = true;
    },
    () => {
      settled = true;
    },
  );
  d1.reject(new TypeError('stale network'));
  await flush();
  expect(settled).toBe(false);
  d2.resolve(controlledJson(Promise.resolve([release('1.2.0')])));
  await expect(b).resolves.toEqual(available('1.2.0'));
  expect(signalOf(calls[1]!).aborted).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});
