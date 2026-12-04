import * as Clipboard from 'expo-clipboard';
import * as SecureStore from 'expo-secure-store';
import { Platform, Share, type View } from 'react-native';
import NativeShare from 'react-native-share';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import type { PreparedQuoteImage, ShareProblem, ShareResult } from './share-result';

const SHARE_FILES = 'maca.share.cache';
const READ_GRACE_MS = 5 * 60_000;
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

export async function shareQuoteText(text: string): Promise<ShareResult> {
  try {
    const result = await Share.share({ message: text });
    return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
  } catch {
    return { problem: 'No pudimos compartir el texto. Intenta de nuevo.' };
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
        let chosen = false;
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
          if (!reply.success || reply.dismissedAction) return 'cancelled';
          chosen = true;
          await changeCache((paths) => { paths[outgoing] = Date.now() + READ_GRACE_MS; });
          // Android reports the chosen activity, without saying whether it read the caption.
          if (Platform.OS === 'android' && !/^com\.whatsapp(?:\.w4b)?[./]/i.test(reply.message ?? '')) {
            if (await Clipboard.setStringAsync(text)) return 'image-and-copied';
          }
          return 'shared';
        } catch {
          return chosen
            ? 'shared'
            : { problem: capturing ? 'No pudimos preparar la imagen. Puedes compartir el texto.' : 'No pudimos compartir la imagen. Intenta de nuevo.' };
        } finally {
          if (uri && !chosen) forgetCapture(uri);
          if (uri && chosen) {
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
