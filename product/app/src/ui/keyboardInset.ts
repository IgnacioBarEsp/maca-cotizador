import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * What the keyboard covers of the window on the web. Chrome and Edge shrink the page (`interactive-widget` in
 * index.html) and this is 0; Safari on iPhone only shrinks the visual viewport, so a sheet at the foot would stay behind
 * the keyboard. On the phone it is always 0: `KeyboardRoom` (sheet.tsx) lifts the sheet there.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const viewport = Platform.OS === 'web' ? window.visualViewport : null;
    if (!viewport) return;
    // A pinch zoom also shrinks the visual viewport; only a page at its own scale has a keyboard under it.
    const measure = () => setInset(viewport.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop)));
    measure();
    viewport.addEventListener('resize', measure);
    viewport.addEventListener('scroll', measure);
    return () => {
      viewport.removeEventListener('resize', measure);
      viewport.removeEventListener('scroll', measure);
    };
  }, []);
  return inset;
}
