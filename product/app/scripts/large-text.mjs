// Large-text checks shared by the Edge walkthroughs (#190). The browser's text-size preference is simulated with the
// root font size, which is what rem text follows; the checks find words split across two lines and text that spills
// out of the screen.

// The phone scales every text, also the sizes the app writes in px, which the browser's preference leaves as they are. Call
// this on a context before opening its pages: each px font size and line height then follows setTextSize too (P-07, #256).
// It is a simulation in Edge: it grows sizes the way Android does with fontScale and keeps the caps written with min().
export async function scaleEveryText(context) {
  await context.addInitScript(() => {
    const scaled = 'calc($1 * var(--maca-text-scale, 1))';
    const insert = CSSStyleSheet.prototype.insertRule;
    CSSStyleSheet.prototype.insertRule = function insertScaled(rule, index) {
      return insert.call(this, rule.replace(/((?:font-size|line-height):\s*)([\d.]+px)/g, (_, name, size) => name + scaled.replace('$1', size)), index);
    };
    const grow = (node) => {
      for (const name of ['fontSize', 'lineHeight']) {
        if (/^[\d.]+px$/.test(node.style?.[name] ?? '')) node.style[name] = scaled.replace('$1', node.style[name]);
      }
    };
    new MutationObserver((changes) => {
      for (const { type, target, addedNodes } of changes) {
        if (type === 'attributes') grow(target);
        for (const node of addedNodes) if (node.nodeType === 1) { grow(node); node.querySelectorAll('[style]').forEach(grow); }
      }
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
  });
}

export async function setTextSize(page, percent) {
  await page.evaluate((value) => {
    let style = document.getElementById('maca-text-size');
    if (!style) {
      style = document.createElement('style');
      style.id = 'maca-text-size';
      document.head.appendChild(style);
    }
    style.textContent = value === 100 ? '' : `html { font-size: ${value}%; --maca-text-scale: ${value / 100}; }`;
  }, percent);
  await page.waitForFunction((value) => Math.abs(parseFloat(getComputedStyle(document.documentElement).fontSize) - 16 * value / 100) < 0.5, percent);
  // Let the shared text-scale probe report the new size and the screen lay out again.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

// Every visible word under the root that the browser drew on more than one line, or whose box crosses the right edge
// of the window. Returns «word (reason)» strings; an empty list means no word broke.
// `silent` also reads what the screen draws and TalkBack skips, such as the figures of a ruler.
export async function brokenWords(page, selector = 'body', { silent = false, slides = false } = {}) {
  return page.evaluate(([rootSelector, all, sliding]) => {
    // With `slides`, a word inside a row that slides sideways (overflow-x) may sit past the edge: it is reached by sliding.
    const inSlider = (el) => { for (let up = el; up; up = up.parentElement) { const o = getComputedStyle(up).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
    const root = document.querySelector(rootSelector);
    if (!root) throw new Error(`Falta ${rootSelector}`);
    const found = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      if (!element || (!all && element.closest('[aria-hidden="true"]')) || element.getClientRects().length === 0) continue;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      // Screen-reader-only text clipped to 0 has a real Range rect but is never drawn on screen.
      let clipped = false;
      for (let up = element; up; up = up.parentElement) {
        const clip = getComputedStyle(up).clip;
        if (clip === 'rect(0px, 0px, 0px, 0px)' || clip === 'rect(0, 0, 0, 0)') { clipped = true; break; }
      }
      if (clipped) continue;
      for (const match of node.textContent.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
        if (rects.length === 0) continue;
        const lines = new Set(rects.map((rect) => Math.round(rect.top)));
        if (lines.size > 1) found.push(`${match[0]} (partida en ${lines.size} líneas)`);
        else if (Math.max(...rects.map((rect) => rect.right)) > innerWidth + 1 && !(sliding && inSlider(element))) found.push(`${match[0]} (se sale de la pantalla)`);
      }
    }
    return found;
  }, [selector, silent, slides]);
}

// The box of the first visible element whose own text is exactly `text`.
export async function textBox(page, text) {
  return page.evaluate((wanted) => {
    const element = [...document.querySelectorAll('div,span')].find((node) => node.textContent === wanted
      && [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent === wanted)
      && node.getClientRects().length > 0);
    if (!element) return null;
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height, fontSize: parseFloat(getComputedStyle(element).fontSize) };
  }, text);
}
