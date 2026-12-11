import * as SecureStore from 'expo-secure-store';
import { AppState, Platform, Share, type View } from 'react-native';
import NativeShare from 'react-native-share';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import type { PreparedQuoteImage, ShareProblem, ShareResult } from './share-result';

const SHARE_FILES = 'maca.share.cache';
const READ_GRACE_MS = 5 * 60_000;
const SHEET_OPENS_MS = 1500;
type Cache = Record<string, number>;
const live = new Set<string>();
let cacheWork = Promise.resolve();

function changeCache(change: (paths: Cache) => void): Promise<void> {
  const next = cacheWork.then(async () => {
    const paths: Cache = JSON.parse(await SecureStore.getItemAsync(SHARE_FILES) ?? '{}');
    change(paths);
    if (Object.keys(paths).length) await SecureStore.setItemAsync(SHARE_FILES, JSON.stringify(paths));
    else await SecureStore.deleteItemAsync(SHARE_FILES);
  });
  cacheWork = next.catch(() => {});
  return next;
}

export function cleanShareCache(force = false): Promise<void> {
  return changeCache((paths) => {
    for (const [uri, expires] of Object.entries(paths)) {
      if (!force && (live.has(uri) || expires > Date.now())) continue;
      releaseCapture(uri);
      live.delete(uri);
      delete paths[uri];
    }
  });
}

function forgetCapture(uri: string): void {
  live.delete(uri);
  releaseCapture(uri);
  void changeCache((paths) => { delete paths[uri]; }).catch(() => {});
}

/**
 * Android never says what happened in the share sheet: the text sheet always answers «shared», and react-native-share
 * 12.3.1 answers CANCELED even after an app was chosen (its receiver is not in the manifest, so the notice of the chosen
 * app never arrives). Only a sheet that could not open is a failure. iOS does report a dismissal.
 */
const tellsDismissal = () => Platform.OS !== 'android';

/** Runs `task` when the Android share sheet covers the app, which is the last moment before the phone may close it. */
export function onShareSheetOpen(task: () => void): () => void {
  if (tellsDismissal()) return () => {};
  const subscription = AppState.addEventListener('change', (state) => { if (state !== 'active') task(); });
  return () => subscription.remove();
}

/** The text sheet of Android answers as soon as it opens; this waits until the florist is back. */
function watchReturn(): { back: () => Promise<void>; stop: () => void } {
  let left = false;
  let returned = false;
  let check = () => {};
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') returned = left;
    else left = true;
    check();
  });
  return {
    back: () => new Promise((resolve) => {
      const timer = setTimeout(() => { if (!left) resolve(); }, SHEET_OPENS_MS);
      check = () => {
        if (!returned) return;
        clearTimeout(timer);
        resolve();
      };
      check();
    }),
    stop: () => subscription.remove(),
  };
}

export async function shareQuoteText(text: string): Promise<ShareResult> {
  const trip = tellsDismissal() ? null : watchReturn();
  try {
    const result = await Share.share({ message: text });
    if (trip) {
      await trip.back();
      return 'unknown';
    }
    return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
  } catch {
    return { problem: 'No pudimos compartir el texto. Intenta de nuevo.' };
  } finally {
    trip?.stop();
  }
}

export async function prepareQuoteImage(target: View, options?: { name: string }): Promise<PreparedQuoteImage | ShareProblem> {
  const capture = async () => {
    const uri = await captureRef(target, { format: 'png', result: 'tmpfile', fileName: options?.name.replace(/\.png$/, '') ?? 'cotizacion-maca' });
    try {
      await changeCache((paths) => { paths[uri] = Date.now() + READ_GRACE_MS; });
      live.add(uri);
      return uri;
    } catch (error) {
      releaseCapture(uri);
      throw error;
    }
  };
  try {
    let prepared: string | null = await capture();
    return {
      async share(text) {
        let uri: string | null = null;
        // The other app may still be reading the file, unless the sheet failed or surely was dismissed.
        let opened = false;
        let capturing = false;
        try {
          if (!prepared) {
            capturing = true;
            uri = await capture();
            capturing = false;
          } else {
            uri = prepared;
            prepared = null;
          }
          const outgoing = uri;
          await changeCache((paths) => { paths[outgoing] = Date.now() + READ_GRACE_MS; });
          const reply = await NativeShare.open({ url: outgoing, type: 'image/png', message: text, failOnCancel: false, useInternalStorage: true });
          if (tellsDismissal() && (!reply.success || reply.dismissedAction)) return 'cancelled';
          opened = true;
          await changeCache((paths) => { paths[outgoing] = Date.now() + READ_GRACE_MS; });
          return tellsDismissal() ? 'shared' : 'unknown';
        } catch {
          return opened
            ? (tellsDismissal() ? 'shared' : 'unknown')
            : { problem: capturing ? 'No pudimos preparar la imagen. Puedes compartir el texto.' : 'No pudimos compartir la imagen. Intenta de nuevo.' };
        } finally {
          if (uri && !opened) forgetCapture(uri);
          if (uri && opened) {
            live.delete(uri);
            setTimeout(() => { void cleanShareCache().catch(() => {}); }, READ_GRACE_MS);
          }
        }
      },
      release() {
        if (prepared) forgetCapture(prepared);
        prepared = null;
      },
    };
  } catch {
    return { problem: 'No pudimos preparar la imagen. Puedes compartir el texto.' };
  }
}
