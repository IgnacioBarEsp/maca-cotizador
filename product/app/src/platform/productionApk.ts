export type ApkResult =
  | { status: 'available'; version: string; url: string; file: string; sha256: string }
  | { status: 'none' | 'error' | 'cancelled' };

interface Version {
  major: number;
  minor: number;
  patch: number;
  text: string;
}

type ReleaseRecord = Record<string, unknown>;

interface Candidate {
  version: Version;
  release: ReleaseRecord;
}

interface ActiveRun {
  promise: Promise<ApkResult>;
  controller: AbortController;
  resolve: (result: ApkResult) => void;
  settled: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
}

const TIMEOUT_MS = 12000;
const MAX_PAGES = 10;
const PAGE_SIZE = 100;
const RELEASES_BASE = 'https://api.github.com/repos/IgnacioBarEsp/maca-cotizador/releases';
const DOWNLOAD_BASE = 'https://github.com/IgnacioBarEsp/maca-cotizador/releases/download';
const TAG_PREFIX = 'produccion-v';
const NOTES_HEADER =
  'APK de PRODUCCIÓN arm64 firmado y verificado. Usa los servicios de producción de MACA.';
const TAGGED_VERSION = /^produccion-v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const PLAIN_VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function isRecord(value: unknown): value is ReleaseRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUnknownArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

function isLowerHex(value: string, length: number): boolean {
  return value.length === length && /^[0-9a-f]+$/.test(value);
}

function parseVersion(value: string, tagged: boolean): Version | null {
  const match = (tagged ? TAGGED_VERSION : PLAIN_VERSION).exec(value);
  if (match === null) return null;
  const [whole, majorText, minorText, patchText] = match;
  if (
    whole === undefined ||
    majorText === undefined ||
    minorText === undefined ||
    patchText === undefined ||
    whole.length !== value.length
  ) {
    return null;
  }
  const major = Number(majorText);
  const minor = Number(minorText);
  const patch = Number(patchText);
  if (
    !Number.isSafeInteger(major) ||
    !Number.isSafeInteger(minor) ||
    !Number.isSafeInteger(patch)
  ) {
    return null;
  }
  return { major, minor, patch, text: `${major}.${minor}.${patch}` };
}

function compareVersions(a: Version, b: Version): number {
  if (a.major !== b.major) return a.major < b.major ? -1 : 1;
  if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1;
  if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1;
  return 0;
}

function isValidPublishedAt(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?Z$/.exec(value);
  if (match === null) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) return false;
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day && date.getUTCHours() === hour && date.getUTCMinutes() === minute && date.getUTCSeconds() === second;
}

function isEligibleRelease(release: ReleaseRecord): boolean {
  return release.draft !== true && release.prerelease !== true;
}

function isValidAsset(asset: ReleaseRecord, fileName: string, expectedUrl: string): boolean {
  if (asset.name !== fileName) return false;
  if (asset.state !== 'uploaded') return false;
  const size = asset.size;
  if (typeof size !== 'number' || !Number.isSafeInteger(size) || size <= 0) return false;
  const uploader = asset.uploader;
  if (!isRecord(uploader) || uploader.login !== 'github-actions[bot]') return false;
  return asset.browser_download_url === expectedUrl;
}

function bodyMatches(body: string, version: string, digestHex: string, targetCommitish?: unknown): boolean {
  let normalized = body.replace(/\r\n/g, '\n');
  if (normalized.endsWith('\n')) normalized = normalized.slice(0, -1);
  const lines = normalized.split('\n');
  if (lines.length !== 5) return false;
  const [header, blank, versionLine, commitLine, digestLine] = lines;
  if (header !== NOTES_HEADER || blank !== '') return false;
  if (versionLine !== `Versión: v${version}`) return false;
  if (commitLine === undefined || !commitLine.startsWith('Commit: ')) return false;
  const commit = commitLine.slice('Commit: '.length);
  if (!isLowerHex(commit, 40)) return false;
  if (
    typeof targetCommitish === 'string' &&
    /^[0-9a-fA-F]{40}$/.test(targetCommitish) &&
    targetCommitish.toLowerCase() !== commit
  ) {
    return false;
  }
  return digestLine === `SHA-256: ${digestHex}`;
}

function validateWinner(release: ReleaseRecord, version: Version): ApkResult {
  if (release.draft !== false || release.prerelease !== false || !isValidPublishedAt(release.published_at)) {
    return { status: 'error' };
  }
  const versionText = version.text;
  const tag = `${TAG_PREFIX}${versionText}`;
  const apkFile = `MACA-${tag}-arm64.apk`;
  const shaFile = `${apkFile}.sha256`;
  const apkUrl = `${DOWNLOAD_BASE}/${tag}/${apkFile}`;
  const shaUrl = `${DOWNLOAD_BASE}/${tag}/${shaFile}`;

  const assets = release.assets;
  if (!isUnknownArray(assets)) return { status: 'error' };

  let apkAsset: ReleaseRecord | null = null;
  let shaAsset: ReleaseRecord | null = null;
  let apkCount = 0;
  let shaCount = 0;

  for (const rawAsset of assets) {
    if (!isRecord(rawAsset)) return { status: 'error' };
    const name = rawAsset.name;
    if (typeof name !== 'string') return { status: 'error' };
    if (name === apkFile) {
      apkCount += 1;
      apkAsset = rawAsset;
    } else if (name === shaFile) {
      shaCount += 1;
      shaAsset = rawAsset;
    }
  }

  if (apkCount !== 1 || shaCount !== 1) return { status: 'error' };
  if (apkAsset === null || shaAsset === null) return { status: 'error' };
  if (!isValidAsset(apkAsset, apkFile, apkUrl)) return { status: 'error' };
  if (shaAsset.size !== 67 + apkFile.length || !isValidAsset(shaAsset, shaFile, shaUrl)) return { status: 'error' };

  const digest = apkAsset.digest;
  if (typeof digest !== 'string' || !digest.startsWith('sha256:')) {
    return { status: 'error' };
  }
  const digestHex = digest.slice('sha256:'.length);
  if (!isLowerHex(digestHex, 64)) return { status: 'error' };

  const body = release.body;
  if (typeof body !== 'string' || !bodyMatches(body, versionText, digestHex, release.target_commitish)) {
    return { status: 'error' };
  }

  return {
    status: 'available',
    version: versionText,
    url: apkUrl,
    file: apkFile,
    sha256: digestHex,
  };
}

async function resolveLatest(
  run: ActiveRun,
  installed: Version,
  request: typeof fetch,
): Promise<ApkResult> {
  let best: Candidate | null = null;
  let duplicateBest = false;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    if (run.settled) return { status: 'cancelled' };

    const url = `${RELEASES_BASE}?per_page=${PAGE_SIZE}&page=${page}`;
    const response = await request(url, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      ...(process.env.EXPO_OS === 'android' || process.env.EXPO_OS === 'ios' ? { headers: { 'Cache-Control': 'no-cache, no-store' } } : {}),
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: run.controller.signal,
    });

    if (run.settled) return { status: 'cancelled' };
    if (response.redirected || !response.ok || (typeof response.url === 'string' && response.url.length > 0 && response.url !== url)) return { status: 'error' };

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return { status: 'error' };
    }

    if (run.settled) return { status: 'cancelled' };
    if (!isUnknownArray(payload)) return { status: 'error' };
    const releases = payload;
    if (response.status !== 200) return { status: 'error' };
    if (releases.length > PAGE_SIZE) return { status: 'error' };
    if (page === MAX_PAGES && releases.length === PAGE_SIZE) return { status: 'error' };
    const link = response.headers.get('link');
    if (releases.length < PAGE_SIZE && link !== null && (link.includes('rel=next') || link.includes('rel="next"'))) return { status: 'error' };

    for (const item of releases) {
      if (!isRecord(item)) return { status: 'error' };
      const tagName = item.tag_name;
      if (typeof tagName !== 'string') return { status: 'error' };

      const version = parseVersion(tagName, true);
      if (version === null) continue;
      if (!isEligibleRelease(item)) continue;
      if (compareVersions(version, installed) < 0) continue;

      if (best === null) {
        best = { version, release: item };
        duplicateBest = false;
        continue;
      }

      const comparison = compareVersions(version, best.version);
      if (comparison > 0) {
        best = { version, release: item };
        duplicateBest = false;
      } else if (comparison === 0) {
        duplicateBest = true;
      }
    }

    if (releases.length < PAGE_SIZE) break;
  }

  if (run.settled) return { status: 'cancelled' };
  if (best === null) return { status: 'none' };
  if (duplicateBest) return { status: 'error' };
  return validateWinner(best.release, best.version);
}

export function createApkLookup(
  installed: string,
  request: typeof fetch = fetch,
): { lookup(): Promise<ApkResult>; cancel(): void } {
  const installedVersion = parseVersion(installed, false);
  let current: ActiveRun | null = null;

  const abort = (run: ActiveRun): void => {
    try {
      run.controller.abort();
    } catch {}
  };

  const settle = (run: ActiveRun, result: ApkResult): void => {
    if (run.settled) return;
    run.settled = true;
    if (run.timer !== undefined) {
      clearTimeout(run.timer);
      run.timer = undefined;
    }
    if (current === run) current = null;
    run.resolve(result);
  };

  const begin = (): ActiveRun => {
    let resolvePromise: (result: ApkResult) => void = () => {};
    const promise = new Promise<ApkResult>((resolve) => {
      resolvePromise = resolve;
    });
    const controller = new AbortController();
    const run: ActiveRun = {
      promise,
      controller,
      resolve: resolvePromise,
      settled: false,
      timer: undefined,
    };
    current = run;
    run.timer = setTimeout(() => {
      if (current !== run || run.settled) return;
      settle(run, { status: 'error' });
      abort(run);
    }, TIMEOUT_MS);
    return run;
  };

  const execute = async (run: ActiveRun, version: Version): Promise<void> => {
    try {
      const result = await resolveLatest(run, version, request);
      if (current === run && !run.settled) settle(run, result);
    } catch {
      if (current === run && !run.settled) settle(run, { status: 'error' });
    }
  };

  const lookup = (): Promise<ApkResult> => {
    if (current !== null) return current.promise;
    const run = begin();
    if (installedVersion === null) {
      void Promise.resolve().then(() => {
        if (current === run && !run.settled) settle(run, { status: 'error' });
      });
    } else {
      void execute(run, installedVersion);
    }
    return run.promise;
  };

  const cancel = (): void => {
    const run = current;
    if (run === null) return;
    settle(run, { status: 'cancelled' });
    abort(run);
  };

  return { lookup, cancel };
}
