export type ShareProblem = { problem: string };
/** `unknown`: the share sheet opened and the florist is back, but the platform cannot tell whether she chose an app (Android). */
export type ShareResult = 'shared' | 'unknown' | 'copied' | 'cancelled' | 'downloaded' | 'downloaded-and-copied' | ShareProblem;

export interface PreparedQuoteImage {
  share(text: string): Promise<ShareResult>;
  release(): void;
}

export function shareFeedback(result: ShareResult): string {
  if (typeof result === 'object') return result.problem;
  if (result === 'copied') return 'El texto quedó copiado; pégalo en el chat';
  if (result === 'downloaded-and-copied') return 'Guardamos la imagen. El texto quedó copiado; pégalo en el chat';
  if (result === 'downloaded') return 'Guardamos la imagen para que puedas adjuntarla.';
  return '';
}
