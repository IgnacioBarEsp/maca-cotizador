function isAbort117(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && (error as { name?: unknown }).name === 'AbortError';
}

export async function offerCard117(blob: Blob, caption: string): Promise<'shared' | 'cancelled' | 'manual' | 'failed'> {
  if (typeof navigator.canShare !== 'function' || typeof navigator.share !== 'function') return 'manual';
  const file = new File([blob], 'cotizacion.png', { type: 'image/png' });
  const data: ShareData = { files: [file] };
  if (caption.trim().length > 0) data.text = caption;
  let allowed = false;
  try { allowed = navigator.canShare(data); } catch { return 'failed'; }
  if (!allowed) return 'manual';
  let shared: Promise<void>;
  try { shared = navigator.share(data); } catch (error) { return isAbort117(error) ? 'cancelled' : 'failed'; }
  try { await shared; return 'shared'; } catch (error) { return isAbort117(error) ? 'cancelled' : 'failed'; }
}

export function downloadCard117(blob: Blob): boolean {
  let url: string | null = null;
  let anchor: HTMLAnchorElement | null = null;
  try {
    url = URL.createObjectURL(blob);
    anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'cotizacion.png';
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    return true;
  } catch {
    return false;
  } finally {
    anchor?.remove();
    if (url !== null) {
      const created = url;
      setTimeout(() => { try { URL.revokeObjectURL(created); } catch {} }, 1000);
    }
  }
}

export async function copyCardText117(element: HTMLElement): Promise<boolean> {
  const text = element.textContent ?? '';
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (!element.isConnected) return false;
    try {
      const selection = window.getSelection();
      if (selection === null) return false;
      const range = document.createRange();
      range.selectNodeContents(element);
      selection.removeAllRanges();
      selection.addRange(range);
      return false;
    } catch {
      return false;
    }
  }
}

export async function printCard117(blob: Blob, alt: string, current: () => boolean): Promise<boolean> {
  if (!current()) return false;
  let frame: HTMLIFrameElement | null = null;
  let url: string | null = null;
  let timer: number | null = null;
  let cleaned = false;
  const cleanup = (): void => {
    if (cleaned) return;
    cleaned = true;
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
    if (url !== null) {
      try { URL.revokeObjectURL(url); } catch {}
      url = null;
    }
    if (frame !== null) {
      frame.remove();
      frame = null;
    }
  };
  try {
    frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.position = 'fixed';
    frame.style.left = '-10000px';
    frame.style.top = '0';
    frame.style.width = '1024px';
    frame.style.height = '768px';
    frame.style.border = '0';
    frame.style.visibility = 'visible';
    frame.style.pointerEvents = 'none';
    document.body.appendChild(frame);
    const win = frame.contentWindow;
    const doc = frame.contentDocument;
    const body = doc?.body ?? null;
    if (!win || !doc || !body) {
      cleanup();
      return false;
    }
    body.replaceChildren();
    body.style.margin = '0';
    const img = doc.createElement('img');
    img.alt = alt;
    img.style.display = 'block';
    img.style.width = 'auto';
    img.style.height = 'auto';
    img.style.maxWidth = '100%';
    img.style.maxHeight = '100vh';
    img.style.margin = '0 auto';
    const objectUrl = URL.createObjectURL(blob);
    url = objectUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('No se pudo cargar la tarjeta.'));
      img.src = objectUrl;
      body.appendChild(img);
    });
    if (!current()) {
      cleanup();
      return false;
    }
    win.addEventListener('afterprint', cleanup, { once: true });
    win.focus();
    win.print();
    if (!cleaned) timer = window.setTimeout(cleanup, 60000);
    return true;
  } catch {
    cleanup();
    return false;
  }
}
