import type { ShareResult } from '../platform/share-result';
import type { QuoteRecord } from './repository';

/**
 * Shares a draft and leaves it «Por responder» unless the platform is sure that nothing was sent (P-06).
 *
 * Where the sheet tells nothing (Android), waiting for its return would only risk the write: the phone may close the app
 * behind WhatsApp. There `onSheetOpen` calls back while the sheet is opening and the state is written then.
 */
export async function sendDraft({ share, onSheetOpen, write, undo }: {
  share: () => Promise<ShareResult>;
  onSheetOpen: (task: () => void) => () => void;
  write: () => Promise<QuoteRecord | null>;
  undo: (written: QuoteRecord) => Promise<unknown>;
}): Promise<{ result: ShareResult; quote: QuoteRecord | null }> {
  let early: Promise<QuoteRecord | null> | null = null;
  const stop = onSheetOpen(() => { early ??= write().catch(() => null); });
  let result: ShareResult;
  try {
    result = await share();
  } finally {
    stop();
  }
  const written = await (early as Promise<QuoteRecord | null> | null);
  if (typeof result === 'object' || result === 'cancelled') {
    if (written) await undo(written);
    return { result, quote: null };
  }
  return { result, quote: written ?? await write() };
}
