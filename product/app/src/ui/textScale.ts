// Text scale shared by Android and the web (#190). Native reads the system font scale. The web reads how big 1 rem is,
// because only rem text follows the browser's text-size preference.
import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

// From 150 % text, rows that put a photo or a label beside text stack them, so no word breaks (#166, #190).
export const LARGE_TEXT = 1.5;
// Text that must stay on one line and can be long, the tab names and the quote price, grows at most to 1.2× (#190,
// alternative A). At 320 px a five-digit price still fits inside the gold total.
export const ONE_LINE_MAX_SCALE = 1.2;
// The title of a screen, the largest text of all (28 px), grows to 36 px: more would cut its words at 320 px (#256).
export const TITLE_MAX_SCALE = 1.3;

// Text that must stay on one line grows with the system or browser text only up to maxScale. Native pairs it with
// maxFontSizeMultiplier on the Text; on the web, CSS min() applies the same cap to the rem size.
export function cappedSize(size: number, maxScale: number): number {
  return Platform.OS === 'web' ? (`min(${size / 16}rem, ${size * maxScale}px)` as unknown as number) : size;
}

/** What a web size written by `cappedSize` or `scalableSize` measures now; a number is already in pixels. */
export function pixelsOf(size: number | string, scale: number): number {
  if (typeof size === 'number') return size;
  const [rem, most] = (size.match(/[\d.]+/g) ?? []).map(Number);
  return Math.min((rem ?? 0) * 16 * scale, most ?? Infinity);
}

export function readRootScale(root: { fontSize: string } | null): number {
  const size = root ? Number.parseFloat(root.fontSize) : Number.NaN;
  return Number.isFinite(size) && size > 0 ? size / 16 : 1;
}

let webScale: number | null = null;
let probe: HTMLElement | null = null;
let onResize = false;
const listeners = new Set<() => void>();

function measureWebScale(): number {
  return readRootScale(typeof document === 'undefined' ? null : getComputedStyle(document.documentElement));
}

function webScaleSnapshot(): number {
  webScale ??= measureWebScale();
  return webScale;
}

function remeasure(): void {
  const next = measureWebScale();
  if (next === webScale) return;
  webScale = next;
  for (const notify of listeners) notify();
}

// One hidden 1 rem probe for the whole page: its width changes when the browser's text size changes. Without
// ResizeObserver, a window resize re-measures instead. A probe that left the page is put back.
function subscribeWebScale(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof document !== 'undefined' && document.body) {
    if (!probe && typeof ResizeObserver !== 'undefined') {
      probe = document.createElement('div');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;width:1rem;height:0;overflow:hidden';
      new ResizeObserver(remeasure).observe(probe);
    }
    if (probe && !probe.isConnected) document.body.appendChild(probe);
    if (!probe && !onResize) {
      window.addEventListener('resize', remeasure);
      onResize = true;
    }
  }
  remeasure();
  return () => {
    listeners.delete(listener);
  };
}

export function useTextScale(): number {
  const { fontScale } = useWindowDimensions();
  const web = useSyncExternalStore(subscribeWebScale, webScaleSnapshot, () => 1);
  return Platform.OS === 'web' ? web : fontScale;
}
