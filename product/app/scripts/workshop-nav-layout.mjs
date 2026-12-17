import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
export async function checkWorkshopLayout(page, origin, hasMedia, captureDir) {
  if (captureDir) await mkdir(captureDir, { recursive: true });
  const q = (id) => page.getByTestId(id);
  const tabIds = ['tab-home', 'tab-agenda', 'tab-clients', 'tab-more'];
  const defs = {
    header: 'workshop-header', brand: 'workshop-brand', alerts: 'workshop-alerts', account: 'workshop-account', nav: 'workshop-nav',
    'tab-home': 'tab-home', 'tab-agenda': 'tab-agenda', 'tab-clients': 'tab-clients', 'tab-more': 'tab-more',
    sprig: 'workshop-sprig', 'more-title': 'more-title', 'more-supply': 'more-supply',
  };
  const rectOf = async (id) => q(id).first().evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  const measure = async () => { const o = {}; for (const [k, id] of Object.entries(defs)) o[k] = await rectOf(id); return o; };
  const cases = [320, 360, 850, 851, 911, 912, 1024, 1160].map(w => [w, 1]).concat([[320, 2], [1024, 2]]);
  for (const [width, scale] of cases) {
    const height = width === 320 || width === 360 ? 800 : 900;
    for (const theme of ['light', 'dark']) {
      await page.setViewportSize({ width, height });
      const u = new URL(origin); u.search = new URLSearchParams({ still: '1', scale: String(scale), media: hasMedia ? '1' : '0', night: theme === 'dark' ? '1' : '0' }).toString();
      await page.goto(u.href, { waitUntil: 'domcontentloaded' });
      await q('workshop-header').waitFor({ state: 'visible' }); await q('more-body').waitFor({ state: 'visible' });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.waitForTimeout(400);
      for (const [k, id] of Object.entries(defs)) assert.equal(await q(id).count(), 1, `expected exactly one ${id} (${k}) at ${width}/${scale}/${theme}`);
      assert.equal(await q('workshop-content').count(), 1, 'expected exactly one workshop-content');
      const brand = q('workshop-brand'), alerts = q('workshop-alerts'), account = q('workshop-account'), nav = q('workshop-nav');
      assert.equal(await brand.getAttribute('aria-label'), 'MACA · Ir a Cotizar', 'brand aria-label');
      assert.equal(await account.getAttribute('aria-label'), 'Mi cuenta · Sin sesión', 'account aria-label');
      assert.ok(await alerts.getAttribute('aria-label'), 'alerts aria-label');
      for (const id of tabIds) {
        const t = q(id), sel = await t.getAttribute('aria-current');
        assert.equal(await t.getAttribute('role'), 'button', `${id} role`);
        assert.ok(await t.getAttribute('aria-label'), `${id} aria-label`);
        assert.equal(sel === 'page', id === 'tab-more', `${id} current state ${sel}`);
      }
      const rects = await measure();
      const ov = await page.evaluate(() => ({ d: document.documentElement.scrollWidth, b: document.body.scrollWidth, w: document.documentElement.clientWidth }));
      assert.ok(ov.d <= ov.w + 1 && ov.b <= ov.w + 1, `horizontal overflow ${JSON.stringify(ov)} at ${width}/${scale}/${theme}`);
      const keys = ['brand', 'alerts', 'account', ...tabIds];
      for (const k of keys) {
        const b = rects[k], c = await q(defs[k]).evaluate(el => ({ sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight }));
        assert.ok(b.width >= 47.99 && b.height >= 47.99, `${k} target below 48: ${JSON.stringify(b)}`);
        assert.ok(b.x >= -0.5 && b.y >= -0.5 && b.x + b.width <= width + 0.5 && b.y + b.height <= height + 0.5, `${k} outside viewport: ${JSON.stringify(b)}`);
        assert.ok(c.sw <= c.cw + 1 && c.sh <= c.ch + 1, `${k} clipped text: ${JSON.stringify(c)}`);
      }
      for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
        const a = rects[keys[i]], b = rects[keys[j]];
        assert.ok(!(a.x < b.x + b.width - 0.5 && a.x + a.width > b.x + 0.5 && a.y < b.y + b.height - 0.5 && a.y + a.height > b.y + 0.5), `${keys[i]} overlaps ${keys[j]} at ${width}/${scale}/${theme}`);
      }
      if (scale === 1) {
        const expected = width <= 850 ? 69 : width <= 911 ? 149 : 85;
        assert.ok(Math.abs(rects.header.height - expected) <= 1, `header height ${rects.header.height}, expected ${expected} at ${width}/${theme}`);
        if (width <= 850) {
          assert.equal(await nav.evaluate(el => el.closest('[data-testid="workshop-content"]')), null, 'mobile nav must not be inside workshop-content');
          assert.ok(Math.abs(rects.nav.height - 72) <= 1, `mobile nav height ${rects.nav.height}`);
          assert.ok(Math.abs(rects.nav.y + rects.nav.height - height) <= 1, `mobile nav not at bottom: ${JSON.stringify(rects.nav)}`);
          const ws = tabIds.map(id => rects[id].width), hs = tabIds.map(id => rects[id].height);
          assert.ok(Math.max(...ws) - Math.min(...ws) <= 1 && Math.max(...hs) - Math.min(...hs) <= 1, 'mobile nav buttons unequal');
        } else assert.ok(rects.nav.x >= rects.header.x - 1 && rects.nav.y >= rects.header.y - 1 && rects.nav.x + rects.nav.width <= rects.header.x + rects.header.width + 1 && rects.nav.y + rects.nav.height <= rects.header.y + rects.header.height + 1, 'desktop nav not inside header');
      }
      if (scale === 2 && width === 320) {
        const group = (vals) => { const g = []; for (const v of [...vals].sort((a, b) => a - b)) { const h = g.find(x => Math.abs(x.v - v) <= 2); if (h) h.n += 1; else g.push({ v, n: 1 }); } return g; };
        const rows = group(tabIds.map(id => rects[id].y)), cols = group(tabIds.map(id => rects[id].x));
        assert.equal(rows.length, 2, `expected 2 tab rows, got ${JSON.stringify(rows)}`);
        assert.equal(cols.length, 2, `expected 2 tab cols, got ${JSON.stringify(cols)}`);
        assert.ok(rows.every(x => x.n === 2) && cols.every(x => x.n === 2), `expected 2x2 tabs, rows=${JSON.stringify(rows)} cols=${JSON.stringify(cols)}`);
      }
      const bi = await brand.evaluate(el => {
        const br = el.getBoundingClientRect(), masks = [...el.querySelectorAll('*')].map(n => { const s = getComputedStyle(n), r = n.getBoundingClientRect(); return { ok: ([s.maskImage, s.webkitMaskImage].find(v => v && v !== 'none') || 'none') !== 'none' && r.width > 0 && r.height > 0, w: r.width, p: n.parentElement }; });
        const info = (n) => { if (!n) return null; const s = getComputedStyle(n), r = n.getBoundingClientRect(), pad = (parseFloat(s.paddingLeft) || 0) + (parseFloat(s.paddingRight) || 0); return { hidden: s.overflowX === 'hidden' && s.overflowY === 'hidden', h: r.height, contentW: n.clientWidth - pad }; };
        const mask = masks.find(x => x.ok && x.p && x.p !== el && el.contains(x.p)), wrap = mask ? info(mask.p) : null, ratio = br.width * 0.332;
        return { mask: masks.some(x => x.ok), maskFull: masks.some(x => x.ok && Math.abs(x.w - br.width) <= 1), wrapClip: !!wrap && wrap.hidden && Math.abs(wrap.h - ratio) <= 1 && Math.abs(br.width - wrap.contentW) <= 1, brandW: br.width, ratio };
      });
      assert.ok(bi.mask, 'brand descendant maskImage must not be none');
      assert.ok(bi.maskFull, `brand mask descendant not full width: ${bi.brandW}`);
      assert.ok(bi.wrapClip, `brand clip container must be overflow hidden with height ~${bi.ratio}`);
      const shot = `workshop-${width}-s${scale}-${theme}`;
      if (captureDir) await page.screenshot({ path: join(captureDir, `${shot}-before.png`) });
      await q('more-body').evaluate(el => { for (let n = el; n; n = n.parentElement) n.scrollTop = n.scrollHeight; window.scrollTo(0, document.documentElement.scrollHeight); });
      await page.waitForTimeout(120);
      const apk = page.getByRole('button', { name: 'Descargar APK para Android', exact: true });
      await apk.waitFor({ state: 'visible' });
      const b = await apk.evaluate(el => {
        const r = el.getBoundingClientRect(), c = document.querySelector('[data-testid="workshop-content"]').getBoundingClientRect(), navR = document.querySelector('[data-testid="workshop-nav"]')?.getBoundingClientRect();
        const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + r.width / 2, r.bottom - 3], [r.left + 3, r.top + r.height / 2], [r.right - 3, r.top + r.height / 2]];
        const covered = pts.some(([x, y]) => { if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return true; const t = document.elementFromPoint(x, y); return !t || !(t === el || el.contains(t)); });
        const footers = [...document.querySelectorAll('footer,[role="contentinfo"],[data-testid*="footer" i]')].filter(f => !f.contains(el)).map(f => f.getBoundingClientRect()); if (navR) footers.push(navR);
        const overlap = footers.some(f => f.width > 0 && f.height > 0 && r.left < f.right - 0.5 && r.right > f.left + 0.5 && r.top < f.bottom - 0.5 && r.bottom > f.top + 0.5);
        return { r: { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, c: { left: c.left, top: c.top, right: c.right, bottom: c.bottom }, covered, overlap, vw: innerWidth, vh: innerHeight };
      });
      assert.ok(b.r.left >= b.c.left - 0.5 && b.r.right <= b.c.right + 0.5 && b.r.top >= b.c.top - 0.5 && b.r.bottom <= b.c.bottom + 0.5, `APK button outside workshop-content ${JSON.stringify(b)}`);
      assert.ok(b.r.left >= -0.5 && b.r.top >= -0.5 && b.r.right <= b.vw + 0.5 && b.r.bottom <= b.vh + 0.5, `APK button not entirely visible ${JSON.stringify(b)}`);
      assert.ok(!b.covered, `APK button covered ${JSON.stringify(b)}`);
      assert.ok(!b.overlap, `APK button covered by footer/nav ${JSON.stringify(b)}`);
      const after = await measure();
      assert.ok(Math.abs(after.nav.y - rects.nav.y) <= 0.5 && Math.abs(after.nav.height - rects.nav.height) <= 0.5, `nav moved after scroll at ${width}/${theme}/${scale}: ${JSON.stringify({ before: rects.nav, after: after.nav })}`);
      assert.ok(Math.abs(after.header.y - rects.header.y) <= 0.5 && Math.abs(after.header.height - rects.header.height) <= 0.5, `header moved after scroll at ${width}/${theme}/${scale}: ${JSON.stringify({ before: rects.header, after: after.header })}`);
      if (captureDir) {
        await page.screenshot({ path: join(captureDir, `${shot}-after.png`) });
        await writeFile(join(captureDir, `${shot}-rects.json`), JSON.stringify({ width, height, scale, theme, media: hasMedia, rects, after }, null, 2));
      }
    }
  }
}
