import type { View } from 'react-native';
import type { PreparedQuoteImage, ShareProblem, ShareResult } from './share-result';

const PNG = 'image/png';
const IMAGE_NAME = 'cotizacion-maca.png';
const CAPTURE_FAILED = { problem: 'No pudimos preparar la imagen. Puedes compartir el texto.' };

function cancelled(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export async function shareQuoteText(text: string): Promise<ShareResult> {
  try {
    const data = { text };
    if (typeof navigator.share === 'function' && navigator.canShare?.(data) !== false) {
      await navigator.share(data);
      return 'shared';
    }
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch (error) {
    return cancelled(error) ? 'cancelled' : { problem: 'No pudimos compartir el texto. Intenta de nuevo.' };
  }
}

/** The browser tells when its sheet was closed (`AbortError`), so there is nothing to write before it returns. */
export function onShareSheetOpen(_task: () => void): () => void {
  return () => {};
}

/** Prepare the file before the press so the browser can share it on that user gesture. */
export async function prepareQuoteImage(target: View, options?: { name: string }): Promise<PreparedQuoteImage | ShareProblem> {
  try {
    const { captureRef } = await import('react-native-view-shot');
    const data = await captureRef(target, { format: 'png', result: 'base64' });
    // Decode locally so the content security policy can keep data: out of connect-src.
    const bytes = Uint8Array.from(atob(data), (character) => character.charCodeAt(0));
    const file = new File([bytes], options?.name ?? IMAGE_NAME, { type: PNG });
    let url: string | undefined;
    let released = false;
    return {
      async share(text) {
        try {
          if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
            await navigator.share({ files: [file], text });
            return 'shared';
          }
        } catch (error) {
          if (cancelled(error)) return 'cancelled';
        }
        const result = await shareQuoteText(text);
        if (result === 'cancelled') return result;
        url ??= URL.createObjectURL(file);
        const created = url;
        const link = document.createElement('a');
        link.href = created;
        link.download = file.name;
        link.click();
        if (released) {
          url = undefined;
          setTimeout(() => URL.revokeObjectURL(created), 0);
        }
        if (result === 'copied') return 'downloaded-and-copied';
        if (typeof result === 'object') return { problem: 'Guardamos la imagen. No pudimos compartir el texto. Intenta de nuevo.' };
        return 'downloaded';
      },
      release() {
        released = true;
        if (url) {
          URL.revokeObjectURL(url);
          url = undefined;
        }
      },
    };
  } catch {
    return CAPTURE_FAILED;
  }
}

export async function cleanShareCache(_force = false): Promise<void> {}
