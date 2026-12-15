import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { deflateSync, inflateSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';
import { brokenWords, scaleEveryText, setTextSize } from './large-text.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const captureDir = process.env.MACA_RECEIPT_CAPTURE_DIR;
const temp = await realpath(tmpdir());
const folder = await mkdtemp(join(temp, 'maca-order-receipt-'));

async function customize(project) {
  // A locally generated 16 × 16 red WebP makes the photo and decode-error cases self-contained.
  await writeFile(join(project, 'public/fixture-bouquet.webp'),
    Buffer.from('UklGRhwAAABXRUJQVlA4TA8AAAAvD8ADAAcQ9Y/+ByKi/wEA', 'base64'));
  const fixturePath = join(project, 'scripts/fixtures/settings-routes.tsx');
  let fixture = await readFile(fixturePath, 'utf8');
  fixture = fixture.replace(
    `  store, newId, now: () => '2026-11-30T00:00:00Z', author: 'florista-ficticia',`,
    `  store, newId, now: () => new Date().toISOString(), author: 'florista-ficticia',`,
  );
  fixture = fixture.replace(
    `    const base64 = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));`,
    `    const base64 = flags.has('corrupt-photo') ? btoa('not-a-valid-webp-image') : btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));`,
  );
  fixture = fixture.replace(
    `  const orderQuote = await saveDraft(deps, { ...draft, title: 'Cotización de otro pedido' });
  const order = (id: string, folio: string, description: string): OrderRecord => ({
    id, folio, quoteId: orderQuote.id, clientId: null, modelId: null, origin: 'propio', description, itemsCents: 52000, shippingCents: 0,
    totalCents: 52000, state: 'confirmado', stateHistory: [], modality: 'recoleccion', deliveryDate: '2026-11-30', shiftId: null,
    deliveryTime: null, createdAt: deps.now(), createdBy: deps.author, pending: false, practice: false, lines: draft.lines,
    fields: {}, folioReview: false,
  });`,
    `  const missingKey = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
  const referenceKey = 'cccccccccccccccccccccccccccccccc';
  const consentQuote = await saveDraft(deps, { ...draft, clientId, title: 'Cotización con consentimiento' });
  const consentStored = (await store.getRecord('quote', consentQuote.id))!;
  await store.applyPullPage([{
    ...consentStored,
    revision: consentStored.revision + 1,
    seq: consentStored.seq + 1,
    fields: {
      ...consentStored.fields,
      status: 'aceptada',
      sentAt: deps.now(),
      acceptedAt: deps.now(),
      validUntil: '2099-12-31',
      shareDepositPercent: 50,
      shareImage: true,
      sharePhotoKey: flags.has('reference-only') ? null : flags.has('missing-photo') ? missingKey : photoKey ?? null,
    },
  }], {});
  const noConsentQuote = await saveDraft(deps, { ...draft, clientId, title: 'Cotización sin consentimiento' });
  const today = new Date();
  const todayDate = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  const order = (id: string, folio: string, description: string, quoteId: string, imageKeys?: string[], includePrivate = true): OrderRecord => ({
    id, folio, quoteId, clientId: null, modelId: null, origin: 'propio', description, itemsCents: 52000, shippingCents: 15000,
    totalCents: 67000, state: 'confirmado', stateHistory: [], modality: 'envio', deliveryDate: todayDate, shiftId: 'turno-ficticio',
    deliveryTime: null, createdAt: deps.now(), createdBy: deps.author, pending: false, practice: false,
    lines: includePrivate ? [{ type: 'ajuste', label: 'RECETA_CENTINELA', amountCents: 90324, applyFactor: false } as unknown as OrderRecord['lines'][number]] : draft.lines,
    fields: includePrivate ? {
      address: 'CALLE_CENTINELA_123',
      recipientPhone: '5559990000',
      addressRefs: 'REFERENCIA_CENTINELA',
      cardMessage: 'TARJETA_CENTINELA',
      notes: 'NOTAS_CENTINELA',
      receiverName: 'RECEPTORA_CENTINELA',
      ruleOverrides: JSON.stringify([{ rule: 'anticipo', reason: 'MOTIVO_CENTINELA', by: 'florista-ficticia', at: deps.now() }]),
      ...(imageKeys ? { imageKeys: JSON.stringify(imageKeys) } : {}),
    } : (imageKeys ? { imageKeys: JSON.stringify(imageKeys) } : {}),
    folioReview: false,
  });`,
  );
  fixture = fixture.replace(
    `  engine: new SyncEngine(store, transport, { deviceId: 'fixture', deviceCode: 'D1' }, newId),`,
    `  engine: new SyncEngine(store, transport, { deviceId: 'fixture', deviceCode: 'L0' }, newId),`,
  );
  fixture = fixture.replace(
    `  const orderData = { ...readOrders([]), orders: [order('other-order', 'D1-0001', 'Otro pedido'), order('target-order', 'D1-0002', 'Pedido seleccionado')] };`,
    `  const targetImages = flags.has('clean') ? undefined : [referenceKey];
  const targetQuoteId = flags.has('no-consent') ? noConsentQuote.id : consentQuote.id;
  const cleanOrder = flags.has('clean');
  const targetOrder = order('target-order', 'D1-0002', 'Ramo con foto y comprobante', targetQuoteId, targetImages, !cleanOrder);
  const otherOrder = order('other-order', 'D1-0001', 'Ramo sin foto permitida', noConsentQuote.id, targetImages, !cleanOrder);
  for (const item of [otherOrder, targetOrder]) {
    await store.applyPullPage([{
      entity: 'order', id: item.id, revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false,
      fields: {
        createdBy: item.createdBy, createdAt: item.createdAt, quoteId: item.quoteId, folio: item.folio,
        folioReview: item.folioReview, origin: item.origin, description: item.description,
        lines: JSON.stringify(item.lines), itemsCents: item.itemsCents, shippingCents: item.shippingCents,
        totalCents: item.totalCents, modality: item.modality, deliveryDate: item.deliveryDate,
        state: item.state, stateHistory: JSON.stringify(item.stateHistory), address: 'CALLE_CENTINELA_123', shiftId: item.shiftId, ...item.fields,
      },
    }], {});
  }
  const orderData = readOrders(await store.listRecords());`,
  );
  fixture = fixture.replace(
    `        const quoteData = await loadQuotes(store);
        setData((current) => current && { ...current, catalog, quoteData });`,
    `        const quoteData = await loadQuotes(store);
        const orderData = readOrders(await store.listRecords());
        setData((current) => current && { ...current, catalog, quoteData, orderData });`,
  );
  await writeFile(fixturePath, fixture);

  const sharePath = join(project, 'src/platform/share.ts');
  let share = await readFile(sharePath, 'utf8');
  share = share.replace(
    `export async function prepareQuoteImage(target: View, options?: { name: string }): Promise<PreparedQuoteImage | ShareProblem> {
  try {`,
    `export async function prepareQuoteImage(target: View, options?: { name: string }): Promise<PreparedQuoteImage | ShareProblem> {
  try {
    if ((typeof location !== 'undefined' && new URLSearchParams(location.search).has('failcapture')) || (globalThis as { __macaFailCapture?: boolean }).__macaFailCapture) throw new Error('capture disabled');`,
  );
  await writeFile(sharePath, share);
}

let server;
let browser;
let page;
const errors = [];
try {
  server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'settings-routes', wrapper: 'SettingsFixture', customize }));
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: edge, headless: true });
  page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(9000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.route(/^https?:/, (route) => route.request().url().startsWith(`${url}/`) ? route.continue() : route.abort());

  await page.addInitScript(() => {
    window.__shareCount = 0;
    window.__sharedBundles = [];
    let releaseShare = null;
    window.__holdShare = (hold) => {
      if (!hold && releaseShare) {
        const done = releaseShare;
        releaseShare = null;
        done();
      }
      window.__shouldHoldShare = hold;
    };
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data) => {
        window.__shareCount += 1;
        let pngHeader = null;
        let pngBase64 = '';
        let pngWidth = 0;
        let pngHeight = 0;
        let pixelSha256 = '';
        let fileSize = 0;
        let fileName = '';
        if (data?.files?.[0]) {
          const f = data.files[0];
          fileName = f.name;
          fileSize = f.size;
          const bytes = new Uint8Array(await f.arrayBuffer());
          pngHeader = Array.from(bytes.slice(0, 8));
          let raw = '';
          for (const b of bytes) raw += String.fromCharCode(b);
          pngBase64 = btoa(raw);
          const bmp = await createImageBitmap(f);
          pngWidth = bmp.width;
          pngHeight = bmp.height;
          const canvas = document.createElement('canvas');
          canvas.width = bmp.width;
          canvas.height = bmp.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(bmp, 0, 0);
          bmp.close?.();
          const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          const digest = await crypto.subtle.digest('SHA-256', rgba.buffer);
          pixelSha256 = Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('');
        }
        window.__sharedBundles.push({ text: data?.text ?? '', fileName, fileSize, pngHeader, pngBase64, pngWidth, pngHeight, pixelSha256 });
        if (window.__shouldHoldShare) {
          await new Promise((r) => { releaseShare = r; });
        }
      },
    });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
  });

  const inspectPngChunksAndSentinels = (pngBase64) => {
    const sentinelPattern = /CENTINELA|5559990000|90324/;
    const buf = Buffer.from(pngBase64, 'base64');
    assert.deepEqual(Array.from(buf.subarray(0, 8)), [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    let offset = 8;
    let width = 0;
    let height = 0;
    const idatParts = [];
    while (offset + 8 <= buf.length) {
      const length = buf.readUInt32BE(offset);
      const type = buf.toString('ascii', offset + 4, offset + 8);
      const data = buf.subarray(offset + 8, offset + 8 + length);
      if (type === 'IHDR') {
        width = data.readUInt32BE(0);
        height = data.readUInt32BE(4);
      } else if (type === 'tEXt') {
        assert.equal(sentinelPattern.test(data.toString('latin1')), false, 'Metadato tEXt contiene centinela');
      } else if (type === 'zTXt') {
        const nul = data.indexOf(0);
        const keyword = data.subarray(0, nul).toString('latin1');
        const text = inflateSync(data.subarray(nul + 2)).toString('latin1');
        assert.equal(sentinelPattern.test(keyword) || sentinelPattern.test(text), false, 'Metadato zTXt contiene centinela');
      } else if (type === 'iTXt') {
        const nul1 = data.indexOf(0);
        const compFlag = data[nul1 + 1] ?? 0;
        const nul2 = data.indexOf(0, nul1 + 3);
        const nul3 = data.indexOf(0, nul2 + 1);
        const header = data.subarray(0, nul3 + 1).toString('utf8');
        const rawText = data.subarray(nul3 + 1);
        const text = (compFlag === 1 ? inflateSync(rawText) : rawText).toString('utf8');
        assert.equal(sentinelPattern.test(header) || sentinelPattern.test(text), false, 'Metadato iTXt contiene centinela');
      } else if (type === 'IDAT') {
        idatParts.push(data);
      }
      offset += 12 + length;
      if (type === 'IEND') break;
    }
    assert(width > 200 && height > 200, `Dimensiones PNG inválidas: ${width}x${height}`);
    const inflated = inflateSync(Buffer.concat(idatParts));
    assert(inflated.length > width * height, 'IDAT descomprimido debe contener los píxeles del PNG');
    assert.equal(sentinelPattern.test(inflated.toString('latin1')), false);
    return { width, height };
  };

  // Autocomprobación negativa: un chunk zTXt o iTXt comprimido con centinela debe ser rechazado.
  {
    const chunk = (type, data) => {
      const head = Buffer.alloc(8);
      head.writeUInt32BE(data.length, 0);
      head.write(type, 4, 4, 'ascii');
      return Buffer.concat([head, data, Buffer.alloc(4)]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(250, 0);
    ihdr.writeUInt32BE(250, 4);
    const idat = chunk('IDAT', deflateSync(Buffer.alloc(250 * 250 + 1)));
    const iend = chunk('IEND', Buffer.alloc(0));
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ztxtBad = Buffer.concat([sig, chunk('IHDR', ihdr), chunk('zTXt', Buffer.concat([Buffer.from('Note\0\0', 'latin1'), deflateSync(Buffer.from('CALLE_CENTINELA_123'))])), idat, iend]);
    assert.throws(() => inspectPngChunksAndSentinels(ztxtBad.toString('base64')), /zTXt contiene centinela/);
    const itxtBad = Buffer.concat([sig, chunk('IHDR', ihdr), chunk('iTXt', Buffer.concat([Buffer.from('Note\0\x01\0es\0Note\0', 'utf8'), deflateSync(Buffer.from('5559990000'))])), idat, iend]);
    assert.throws(() => inspectPngChunksAndSentinels(itxtBad.toString('base64')), /iTXt contiene centinela/);
  }

  const tab = (name) => page.getByRole('tab', { name, exact: true });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true });
  const checkbox = () => page.getByRole('checkbox', { name: 'Incluir la foto del ramo', exact: true });
  const capture = async (name) => {
    if (!captureDir) return;
    await mkdir(captureDir, { recursive: true });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.screenshot({ path: join(captureDir, name + '.png'), animations: 'disabled' });
  };
  const waitShareReady = async (expectedLabel = 'Compartir') => {
    await button(expectedLabel).waitFor();
    await page.waitForFunction((label) => {
      const el = [...document.querySelectorAll('[role=button]')].find((b) => b.textContent?.includes(label));
      return Boolean(el && el.getAttribute('aria-disabled') !== 'true' && !el.disabled);
    }, expectedLabel);
  };

  // 1. Casilla oculta cuando no hay consentimiento (D1-0001) y compartir genera PNG sin la foto no autorizada ni centinelas.
  await page.goto(url + '/?photo');
  await tab('Pedidos').click();
  await page.getByRole('button', { name: /D1-0001/ }).click();
  await button('Comprobante del pedido').click();
  await text('Comprobante del pedido').waitFor();
  assert.equal(await checkbox().count(), 0, 'No debe mostrar casilla de foto sin consentimiento');
  await waitShareReady('Compartir');
  await button('Compartir').click();
  await page.waitForFunction(() => window.__sharedBundles.length === 1);
  const noConsentBundle = (await page.evaluate(() => window.__sharedBundles))[0];
  inspectPngChunksAndSentinels(noConsentBundle.pngBase64);
  assert.equal(/CENTINELA|5559990000|90324/.test(noConsentBundle.text), false);
  await page.evaluate(() => { window.__sharedBundles = []; window.__shareCount = 0; });
  await button('Regresar a Pedido').click();
  await button('Regresar a Pedidos').click();

  // 2. Comprobante con permiso y llave válida (D1-0002): reposo desmarcado por defecto + pie fijo sin tapar total/saldo.
  await page.getByRole('button', { name: /D1-0002/ }).click();
  await button('Comprobante del pedido').click();
  await text('Comprobante del pedido').waitFor();
  assert.equal(await checkbox().getAttribute('aria-checked'), 'false');
  assert.equal(await page.getByLabel('Foto elegida para el comprobante').count(), 0);
  assert.equal(await text('Folio del pedido').count(), 0);
  await waitShareReady('Compartir');
  // An order with shipping shows what the bouquet and the shipping add up to before the total (#281, P-15).
  const sum = (await page.getByTestId('receipt-card').innerText()).replace(/\s+/g, ' ');
  assert.match(sum, /Ramo \$520\.00 Envío \$150\.00 Total \$670\.00/, 'Ramo y Envío suman el total');
  assert.equal(/CENTINELA/.test(sum), false, 'la dirección del envío no sale en el comprobante');
  await capture('comprobante-reposo');

  // 3. Activar casilla por Espacio y clic -> muestra foto; luego capturar a 360x800 y 320x560 con escala normal y aumentada.
  await checkbox().focus();
  await page.keyboard.press(' ');
  assert.equal(await checkbox().getAttribute('aria-checked'), 'true');
  await page.keyboard.press(' ');
  assert.equal(await checkbox().getAttribute('aria-checked'), 'false');
  await checkbox().click();
  assert.equal(await checkbox().getAttribute('aria-checked'), 'true');
  await page.getByLabel('Foto elegida para el comprobante').waitFor();
  await waitShareReady('Compartir');
  await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
  await capture('comprobante-foto');

  await page.setViewportSize({ width: 320, height: 560 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  const btn320 = await button('Compartir').boundingBox();
  const checkboxBox320 = await checkbox().boundingBox();
  assert(btn320 && btn320.height >= 48 && btn320.y + btn320.height <= 560);
  assert(checkboxBox320 && checkboxBox320.height >= 48);
  await page.evaluate(() => {
    const scrollers = [...document.querySelectorAll('div')].filter((d) => d.scrollHeight > d.clientHeight);
    for (const s of scrollers) s.scrollTop = s.scrollHeight;
  });
  await page.waitForTimeout(40);
  const btnAfterScroll = await button('Compartir').boundingBox();
  const saldoBox = await text('Saldo · $670.00').boundingBox();
  assert(btnAfterScroll && saldoBox && saldoBox.y + saldoBox.height <= btnAfterScroll.y + 1, 'El pie fijo no debe tapar el saldo al final del desplazamiento');
  await capture('comprobante-320');

  // Fuente base HTML aumentada en web (las tipografías de la app usan px y el escalado dinámico nativo se difiere al lote Android): conserva ancho y posición del pie.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.evaluate(() => { document.documentElement.style.fontSize = '20px'; });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 360), true);
  await page.evaluate(() => {
    const scrollers = [...document.querySelectorAll('div')].filter((d) => d.scrollHeight > d.clientHeight);
    for (const s of scrollers) s.scrollTop = s.scrollHeight;
  });
  await page.waitForTimeout(30);
  const btnAfterZoom = await button('Compartir').boundingBox();
  const saldoAfterZoom = await text('Saldo · $670.00').boundingBox();
  assert(btnAfterZoom && saldoAfterZoom && saldoAfterZoom.y + saldoAfterZoom.height <= btnAfterZoom.y + 1);
  await page.evaluate(() => { document.documentElement.style.fontSize = ''; });

  // Text at 200 % with every px size scaled, as on the phone, in a page of its own (the scaling would also grow the
  // PNG this walkthrough measures): Ramo, Envío and Total keep each amount whole (#281).
  const shared = page;
  const large = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
  await scaleEveryText(large);
  page = await large.newPage();
  await page.goto(url + '/?photo');
  await tab('Pedidos').click();
  await page.getByRole('button', { name: /D1-0002/ }).click();
  await button('Comprobante del pedido').click();
  await text('Comprobante del pedido').waitFor();
  await setTextSize(page, 200);
  assert.deepEqual(await brokenWords(page, '[data-testid=receipt-card]'), [], 'comprobante al 200 %');
  await capture('comprobante-200');
  // At the end of the scroll the fixed footer still leaves the balance in view (review of #281).
  await page.evaluate(() => { for (const d of document.querySelectorAll('div')) if (d.scrollHeight > d.clientHeight) d.scrollTop = d.scrollHeight; });
  await page.waitForTimeout(40);
  const share200 = await button('Compartir').boundingBox();
  const saldo200 = await text('Saldo · $670.00').boundingBox();
  assert(share200 && saldo200 && saldo200.y + saldo200.height <= share200.y + 1, 'el pie no tapa el saldo al 200 %');
  await capture('comprobante-200-fin');
  await large.close();
  page = shared;

  // 4. Alternancias rápidas (incluyendo dos clics en un mismo tick y repeat de Espacio ignorado), inspección de PNG/privacidad y doble toque.
  await page.evaluate(() => {
    const box = document.querySelector('[role=checkbox]');
    box?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true }));
    box?.click();
    box?.click();
  });
  await page.waitForTimeout(30);
  await waitShareReady('Compartir');
  await checkbox().click();
  await checkbox().click();
  await checkbox().click();
  assert.equal(await checkbox().getAttribute('aria-checked'), 'false');
  await waitShareReady('Compartir');

  const cardText = await page.getByTestId('receipt-card').innerText();
  assert.equal(/CENTINELA|5559990000/.test(cardText), false, 'La tarjeta capturable nunca debe contener datos privados centinela');

  await page.evaluate(() => window.__holdShare(true));
  await button('Compartir').click();
  await button('Compartir').click({ force: true }).catch(() => {});
  await page.evaluate(() => window.__holdShare(false));
  await page.waitForTimeout(50);
  assert.equal(await page.evaluate(() => window.__shareCount), 1, 'Doble toque rápido no debe compartir dos veces');
  const bundles = await page.evaluate(() => window.__sharedBundles);
  assert.equal(bundles.length, 1);
  assert.equal(bundles[0].fileName, 'comprobante-maca.png');
  assert(bundles[0].fileSize > 100);
  assert.deepEqual(bundles[0].pngHeader, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'El archivo compartido debe ser un PNG real');
  const sentinelPngDims = inspectPngChunksAndSentinels(bundles[0].pngBase64);
  assert.equal(bundles[0].pngWidth, sentinelPngDims.width);
  assert.equal(bundles[0].pngHeight, sentinelPngDims.height);
  assert.equal(/CENTINELA|5559990000|90324/.test(bundles[0].text), false);

  // Comparar pixel a pixel (SHA-256 RGBA) los PNG de D1-0001 y D1-0002 con centinelas/foto no consentida contra el mismo comprobante limpio (?photo&clean).
  await page.goto(url + '/?photo&clean');
  await tab('Pedidos').click();
  await page.getByRole('button', { name: /D1-0001/ }).click();
  await button('Comprobante del pedido').click();
  await waitShareReady('Compartir');
  await button('Compartir').click();
  await page.waitForFunction(() => window.__sharedBundles.length === 1);
  const cleanD1 = (await page.evaluate(() => window.__sharedBundles))[0];
  assert.equal(cleanD1.pngWidth, noConsentBundle.pngWidth);
  assert.equal(cleanD1.pngHeight, noConsentBundle.pngHeight);
  assert.equal(cleanD1.pixelSha256, noConsentBundle.pixelSha256, 'El PNG sin permiso debe coincidir píxel a píxel con el pedido limpio');
  await page.evaluate(() => { window.__sharedBundles = []; window.__shareCount = 0; });
  await button('Regresar a Pedido').click();
  await button('Regresar a Pedidos').click();
  await page.getByRole('button', { name: /D1-0002/ }).click();
  await button('Comprobante del pedido').click();
  await waitShareReady('Compartir');
  await button('Compartir').click();
  await page.waitForFunction(() => window.__sharedBundles.length === 1);
  const cleanD2 = (await page.evaluate(() => window.__sharedBundles))[0];
  assert.equal(cleanD2.pngWidth, bundles[0].pngWidth);
  assert.equal(cleanD2.pngHeight, bundles[0].pngHeight);
  assert.equal(cleanD2.pixelSha256, bundles[0].pixelSha256, 'El PNG con datos centinela debe coincidir píxel a píxel con el comprobante sin datos privados');

  // Volver a /?photo para continuar pruebas de pago sobre D1-0002.
  await page.goto(url + '/?photo');
  await tab('Pedidos').click();
  await page.getByRole('button', { name: /D1-0002/ }).click();
  await button('Comprobante del pedido').click();
  await waitShareReady('Compartir');

  // 5. Regresar a Pedido, anotar abono de $200.00 y reabrir comprobante -> saldo actualizado a $320.00.
  await button('Regresar a Pedido').click();
  await button('Anotar pago').click();
  await page.getByRole('textbox', { name: 'Importe del pago' }).fill('200');
  await button('Guardar pago').click();
  await text(/^Pago de \$[\d,]+\.\d{2} anotado · /).waitFor();
  await button('Comprobante del pedido').click();
  await text('Pagado · $200.00').waitFor();
  await text('Saldo · $470.00').waitFor();

  // 6. Recuperación ante error de decodificación <img> vuelve a comprobante usable sin foto.
  await page.goto(url + '/?photo&corrupt-photo');
  await tab('Pedidos').click();
  await page.getByRole('button', { name: /D1-0002/ }).click();
  await button('Comprobante del pedido').click();
  await checkbox().click();
  await text('No pude abrir esa foto.').waitFor();
  assert.equal(await checkbox().getAttribute('aria-checked'), 'false');
  await waitShareReady('Compartir');

  // 7. URI faltante / rechazada recupera a comprobante usable sin foto.
  await page.goto(url + '/?photo&missing-photo');
  await tab('Pedidos').click();
  await page.getByRole('button', { name: /D1-0002/ }).click();
  await button('Comprobante del pedido').click();
  await checkbox().click();
  await text('No pude abrir esa foto.').waitFor();
  assert.equal(await checkbox().getAttribute('aria-checked'), 'false');
  await waitShareReady('Compartir');

  // 8. Con consentimiento y solo fotos de referencia, el comprobante se comparte sin foto.
  await page.goto(url + '/?photo&reference-only');
  await tab('Pedidos').click();
  await page.getByRole('button', { name: /D1-0002/ }).click();
  await button('Comprobante del pedido').click();
  await waitShareReady('Compartir');
  assert.equal(await page.getByRole('checkbox').count(), 0);
  await button('Compartir').click();
  await page.waitForFunction(() => window.__sharedBundles.length === 1);
  const referenceOnly = (await page.evaluate(() => window.__sharedBundles))[0];
  assert.equal(referenceOnly.pixelSha256, cleanD2.pixelSha256, 'Una foto de referencia no cambia el comprobante');

  // 9. Fallo de captura PNG cambia a «Compartir texto» habilitado en el pie fijo.
  await page.goto(url + '/?photo&failcapture');
  await tab('Pedidos').click();
  await page.getByRole('button', { name: /D1-0002/ }).click();
  await button('Comprobante del pedido').click();
  await text('No pude preparar la imagen.').waitFor();
  await waitShareReady('Compartir texto');
  const txtBtnBox = await button('Compartir texto').boundingBox();
  assert(txtBtnBox && txtBtnBox.height >= 48);

  assert.deepEqual(errors, []);
  console.log('PASS Comprobante del pedido en Edge (#173): pie fijo sin tapar total/saldo a 360x800 y 320x560, casilla oculta sin permiso y desmarcada por defecto, Espacio/clic, error <img> y URI faltante recuperables, doble toque y fallback a Compartir texto.');
} catch (error) {
  console.error('BODY:', await page?.locator('body').innerText().catch(() => ''));
  console.error('ERRORS:', errors);
  throw error;
} finally {
  try {
    await browser?.close();
    await server?.close();
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
