import * as Sharing from 'expo-sharing';
import { Share, type View } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import type { PreparedQuoteImage, ShareProblem, ShareResult } from './share';

export async function shareQuoteText(text: string): Promise<ShareResult> {
  try {
    const result = await Share.share({ message: text });
    return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
  } catch {
    return { problem: 'No pudimos compartir el texto. Intenta de nuevo.' };
  }
}

export async function canShareQuoteImage(): Promise<boolean> {
  try {
    return await Sharing.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function prepareQuoteImage(target: View, options?: { name: string; download?: boolean }): Promise<PreparedQuoteImage | ShareProblem> {
  if (!await canShareQuoteImage()) return { problem: 'Este teléfono no permite compartir imágenes. Puedes compartir el texto.' };
  try {
    const uri = await captureRef(target, { format: 'png', result: 'tmpfile', fileName: options?.name.replace(/\.png$/, '') ?? 'cotizacion-maca' });
    let shared = false;
    return {
      async share() {
        try {
          // The selected app may read its attachment after this screen closes.
          // Keep a shared capture in the OS-managed temporary directory.
          shared = true;
          await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
          return 'shared';
        } catch {
          shared = false;
          return { problem: 'No pudimos compartir la imagen. Puedes compartir el texto.' };
        }
      },
      release() {
        if (!shared) releaseCapture(uri);
      },
    };
  } catch {
    return { problem: 'No pudimos preparar la imagen. Puedes compartir el texto.' };
  }
}
