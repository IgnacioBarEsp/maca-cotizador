import type { View } from 'react-native';

export type ShareProblem = { problem: string };
export type ShareResult = 'shared' | 'copied' | 'cancelled' | ShareProblem;
export interface PreparedQuoteImage {
  share(): Promise<ShareResult>;
  release(): void;
}

const PNG = 'image/png';
const IMAGE_NAME = 'cotizacion-maca.png';
const FILES_UNAVAILABLE = { problem: 'Este navegador no permite compartir imágenes. Puedes compartir el texto.' };
const CAPTURE_FAILED = { problem: 'No pudimos preparar la imagen. Puedes compartir el texto.' };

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
    if (error instanceof Error && error.name === 'AbortError') return 'cancelled';
    return { problem: 'No pudimos compartir el texto. Intenta de nuevo.' };
  }
}

function canShareFile(file: File): boolean {
  return typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true;
}

export async function canShareQuoteImage(): Promise<boolean> {
  try {
    return typeof File === 'function' && canShareFile(new File([' '], IMAGE_NAME, { type: PNG }));
  } catch {
    return false;
  }
}

/** Prepare the file before the press so the share sheet can open on that user gesture. */
export async function prepareQuoteImage(target: View, options?: { name: string; download?: boolean }): Promise<PreparedQuoteImage | ShareProblem> {
  if (!options?.download && !await canShareQuoteImage()) return FILES_UNAVAILABLE;
  try {
    const { captureRef } = await import('react-native-view-shot');
    const data = await captureRef(target, { format: 'png', result: 'base64' });
    // Decode locally so the content security policy can keep data: out of connect-src.
    const bytes = Uint8Array.from(atob(data), (character) => character.charCodeAt(0));
    const file = new File([bytes], options?.name ?? IMAGE_NAME, { type: PNG });
    if (!canShareFile(file)) {
      if (!options?.download) return FILES_UNAVAILABLE;
      const url = URL.createObjectURL(file);
      return {
        async share() {
          const link = document.createElement('a');
          link.href = url;
          link.download = file.name;
          link.click();
          return 'shared';
        },
        release() { URL.revokeObjectURL(url); },
      };
    }
    return {
      async share() {
        try {
          await navigator.share({ files: [file] });
          return 'shared';
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') return 'cancelled';
          return { problem: 'No pudimos compartir la imagen. Puedes compartir el texto.' };
        }
      },
      release() {},
    };
  } catch {
    return CAPTURE_FAILED;
  }
}
