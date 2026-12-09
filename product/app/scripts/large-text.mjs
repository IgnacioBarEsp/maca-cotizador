// Large-text checks shared by the Edge walkthroughs (#190). The browser's text-size preference is simulated with the
// root font size, which is what rem text follows; the checks find words split across two lines and text that spills
// out of the screen.

export async function setTextSize(page, percent) {
  await page.evaluate((value) => {
    let style = document.getElementById('maca-text-size');
    if (!style) {
      style = document.createElement('style');
      style.id = 'maca-text-size';
      document.head.appendChild(style);
    }
    style.textContent = value === 100 ? '' : `html { font-size: ${value}%; }`;
  }, percent);
  await page.waitForFunction((value) => Math.abs(parseFloat(getComputedStyle(document.documentElement).fontSize) - 16 * value / 100) < 0.5, percent);
  // Let the shared text-scale probe report the new size and the screen lay out again.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

// Every visible word under the root that the browser drew on more than one line, or whose box crosses the right edge
// of the window. Returns «word (reason)» strings; an empty list means no word broke.
export async function brokenWords(page, selector = 'body') {
  return page.evaluate((rootSelector) => {
    const root = document.querySelector(rootSelector);
    if (!root) throw new Error(`Falta ${rootSelector}`);
    const found = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      if (!element || element.closest('[aria-hidden="true"]') || element.getClientRects().length === 0) continue;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      for (const match of node.textContent.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
        if (rects.length === 0) continue;
        const lines = new Set(rects.map((rect) => Math.round(rect.top)));
        if (lines.size > 1) found.push(`${match[0]} (partida en ${lines.size} líneas)`);
        else if (Math.max(...rects.map((rect) => rect.right)) > innerWidth + 1) found.push(`${match[0]} (se sale de la pantalla)`);
      }
    }
    return found;
  }, selector);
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
