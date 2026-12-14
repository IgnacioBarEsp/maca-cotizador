import assert from 'node:assert/strict';
import { mkdir, mkdtemp, realpath, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTextSize } from './large-text.mjs';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_EXCEL_CAPTURE_DIR;
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-excel-xlsx-'));

// .xlsx mínimo (zip sin compresión, método 0), sin dependencias.
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function zipStore(files) {
  const enc = new TextEncoder();
  const local = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const nameBytes = enc.encode(name);
    const data = enc.encode(content);
    const crc = crc32(data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6);
    head.writeUInt32LE(crc, 14); head.writeUInt32LE(data.length, 18); head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(nameBytes.length, 26);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(20, 4); dir.writeUInt16LE(20, 6); dir.writeUInt16LE(0x0800, 8);
    dir.writeUInt32LE(crc, 16); dir.writeUInt32LE(data.length, 20); dir.writeUInt32LE(data.length, 24);
    dir.writeUInt16LE(nameBytes.length, 28); dir.writeUInt32LE(offset, 42);
    local.push(head, nameBytes, data);
    central.push(dir, nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralBytes = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(centralBytes.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, centralBytes, end]);
}
function buildXlsx(rows) {
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const cell = (v, r, c) => {
    const ref = `${String.fromCharCode(65 + c)}${r + 1}`;
    return typeof v === 'number' ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`;
  };
  const body = rows.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => cell(v, r, c)).join('')}</row>`).join('');
  return zipStore({
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Hoja1" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="${main}"><sheetData>${body}</sheetData></worksheet>`,
  });
}
const xlsx = buildXlsx([
  ['Flor', 'Tipo', 'Precio', 'Precio mayoreo', 'Unidad', 'Color'],
  ['Rosa ficticia', 'flor', 50, 40, 'tallo', 'Rosa'],
  ['Clavel ficticio', 'flor', 30, 25, 'tallo', 'Blanco'],
]);
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

let server;
let browser;
const errors = [];
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', photo }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  if (captureDir) await mkdir(captureDir, { recursive: true });

  for (const [width, percent] of [[360, 100], [360, 200], [1280, 100], [1280, 200]]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());
    await page.addInitScript(() => {
      const nativeCreateElement = document.createElement.bind(document);
      window.__macaNextFile = null;
      document.createElement = function (tagName, options) {
        const el = nativeCreateElement(tagName, options);
        if (String(tagName).toLowerCase() === 'input') {
          const nativeClick = el.click.bind(el);
          el.click = function () {
            const item = window.__macaNextFile;
            if (!item) return nativeClick();
            window.__macaNextFile = null;
            const bytes = new Uint8Array(item.bytes);
            const fakeFile = { name: item.name, type: item.type, size: bytes.length, arrayBuffer: async () => bytes.buffer, text: async () => new TextDecoder().decode(bytes) };
            Object.defineProperty(el, 'files', { value: [fakeFile], configurable: true });
            queueMicrotask(() => { el.onchange?.(new Event('change')); });
          };
        }
        return el;
      };
    });
    await page.goto(url + '/?photo');
    await setTextSize(page, percent);
    await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();
    await page.evaluate(([bytes, type]) => { window.__macaNextFile = { name: 'insumos-ficticios.xlsx', type, bytes }; }, [[...xlsx], XLSX_MIME]);
    await page.getByRole('button', { name: 'Cargar desde Excel', exact: true }).click();
    await page.getByText('Usé:', { exact: true }).waitFor({ timeout: 8000 }).catch(async (e) => { console.error('BODY:', await page.locator('body').innerText()); throw e; });
    assert.equal(await page.getByRole('button', { name: 'Cargar 2 flores e insumos', exact: true }).isDisabled(), false);
    const body = await page.locator('body').innerText();
    assert.match(body, /Flor\s*→/);
    assert.match(body, /Precio\s*→/);
    assert.match(body, /Dejé fuera:/);
    const left = body.slice(body.indexOf('Dejé fuera:'));
    assert.match(left, /Precio mayoreo:\s*\S+/);
    assert.doesNotMatch(left, /[a-záéíóú]+_[a-záéíóú_]+/i, 'El motivo no debe mostrar identificadores internos.');
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    if (captureDir) await page.screenshot({ path: join(captureDir, `xlsx-preview-${width}-${percent}.png`), fullPage: true });
    const culprits = sw > cw ? await page.evaluate(() => [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).slice(0, 6).map((el) => `${el.tagName}[${el.getAttribute('role') ?? ''}] "${(el.innerText ?? '').slice(0, 40)}" right=${Math.round(el.getBoundingClientRect().right)}`)) : [];
    assert(sw <= cw, `Desborde horizontal a ${width}px, texto ${percent}%: scrollWidth ${sw} > clientWidth ${cw}; ${culprits.join(' | ')}`);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS Vista previa de .xlsx en Edge (#261, P-23 B): «Usé:» y «Dejé fuera:» sin identificadores internos, botón habilitado y sin desborde a 360 y 1280, texto 100 y 200 %.');
} finally {
  try {
    await browser?.close();
    if (server) await new Promise((done) => server.close(done));
  } finally {
    const actual = await realpath(folder);
    assert.equal(dirname(actual), temp);
    assert.match(basename(actual), /^maca-excel-xlsx-/);
    await unlink(join(actual, 'product', 'app', 'node_modules')).catch((error) => { if (error.code !== 'ENOENT') throw error; });
    await rm(actual, { recursive: true, force: true });
  }
}
