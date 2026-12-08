// Text scale shared by Android and the web (#190). Native reads the system font scale. The web reads how big 1 rem is,
// because only rem text follows the browser's text-size preference.
import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

// From 150 % text, rows that put a photo or a label beside text stack them, so no word breaks (#166, #190).
export const LARGE_TEXT = 1.5;
// The bottom tabs keep icon and name on one line: their names grow at most to 1.2× (#190, alternative A).
export const NAV_TEXT_MAX_SCALE = 1.2;

// Text that must stay on one line grows with the system or browser text only up to maxScale. Native pairs it with
// maxFontSizeMultiplier on the Text; on the web, CSS min() applies the same cap to the rem size.
export function cappedSize(size: number, maxScale: number): number {
  return Platform.OS === 'web' ? (`min(${size / 16}rem, ${size * maxScale}px)` as unknown as number) : size;
}

export function readRootScale(root: { fontSize: string } | null): number {
  const size = root ? Number.parseFloat(root.fontSize) : Number.NaN;
  return Number.isFinite(size) && size > 0 ? size / 16 : 1;
}

let webScale: number | null = null;
let probe: HTMLElement | null = null;
const listeners = new Set<() => void>();

function measureWebScale(): number {
  return readRootScale(typeof document === 'undefined' ? null : getComputedStyle(document.documentElement));
}

function webScaleSnapshot(): number {
  webScale ??= measureWebScale();
  return webScale;
}

// One hidden 1 rem probe for the whole page: its width changes when the browser's text size changes.
function subscribeWebScale(listener: () => void): () => void {
  listeners.add(listener);
  if (!probe && typeof document !== 'undefined' && typeof ResizeObserver !== 'undefined') {
    probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;width:1rem;height:0;overflow:hidden';
    document.body.appendChild(probe);
    new ResizeObserver(() => {
      const next = measureWebScale();
      if (next === webScale) return;
      webScale = next;
      for (const notify of listeners) notify();
    }).observe(probe);
  }
  return () => {
    listeners.delete(listener);
  };
}

export function useTextScale(): number {
  const { fontScale } = useWindowDimensions();
  const web = useSyncExternalStore(subscribeWebScale, webScaleSnapshot, () => 1);
  return Platform.OS === 'web' ? web : fontScale;
}
