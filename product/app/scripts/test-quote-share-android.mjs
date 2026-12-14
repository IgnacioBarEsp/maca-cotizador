// P-06 (#253): the quote card with the real share.native.ts, in Edge. react-native-share is replaced by a sheet that
// answers what version 12.3.1 answers on Android: CANCELED, also after WhatsApp was chosen. It checks that the quote is
// written when the sheet covers the app, that it stays «Por responder», that the image is not deleted at once and that no sound celebrates an unknown return.
// It is not a phone: the real sheet, WhatsApp and Android closing the app belong to the S21 batch (#254).
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const { chromium } = await import(process.env.MACA_PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.MACA_PLAYWRIGHT_MODULE)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');

async function androidShare(project) {
  const source = await readFile(join(project, 'src/platform/share.native.ts'), 'utf8');
  const imports = [
    "import * as SecureStore from 'expo-secure-store';\n",
    "import { AppState, Platform, Share, type View } from 'react-native';\n",
    "import NativeShare from 'react-native-share';\n",
    "import { captureRef, releaseCapture } from 'react-native-view-shot';\n",
  ];
  for (const line of imports) assert.ok(source.includes(line), line);
  await writeFile(join(project, 'src/platform/share.ts'), [
    "import { AppState, type View } from 'react-native';",
    'const phone = globalThis as any;',
    'phone.released = []; phone.sheets = [];',
    'const kept = new Map<string, string>();',
    'const SecureStore = { getItemAsync: async (key: string) => kept.get(key) ?? null, setItemAsync: async (key: string, value: string) => { kept.set(key, value); }, deleteItemAsync: async (key: string) => { kept.delete(key); } };',
    "const open = (kind: string) => new Promise<any>((answer, fail) => { phone.sheets.push(kind); phone.answerSheet = answer; phone.failSheet = () => fail(new Error('not_available')); });",
    "const NativeShare = { open: (_options: object) => open('imagen') };",
    "const Share = { dismissedAction: 'dismissedAction', share: async (_content: object) => { phone.sheets.push('texto'); return { action: 'sharedAction' }; } };",
    "const captureRef = async (_target: View, _options: object) => { if (phone.captureFails) throw new Error('sin imagen'); return 'file:///cache/' + Math.random() + '.png'; };",
    'const releaseCapture = (uri: string) => { phone.released.push(uri); };',
    imports.reduce((text, line) => text.replace(line, ''), source).replaceAll('Platform.OS', "('android' as string)"), // Metro writes 'web' there.
  ].join('\n'));
  const cues = await readFile(join(project, 'src/platform/sounds.ts'), 'utf8');
  assert.ok(cues.includes('export function playSound('));
  await writeFile(join(project, 'src/platform/sounds.ts'), [
    "export { paymentCue, type SoundCue } from './sound-cues';",
    'export const soundsSupported = true;',
    'const played: string[] = (globalThis as any).sounds = [];',
    'export function playSound(cue: string): void { played.push(cue); }',
  ].join('\n'));
  await writeFile(join(project, 'src/platform/haptics.ts'),
    'const felt: string[] = (globalThis as any).haptics = [];\nexport function successHaptic(): void { felt.push(\'logro\'); }\n');
}

test('Android contesta CANCELED aunque se elija WhatsApp (P-06) en Edge', { timeout: 300_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-quote-share-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, { fixture: 'quote-editor', wrapper: 'QuoteEditorFixture', photo, customize: androidShare }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(9000);
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) problems.push(message.text()); });
    const url = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name, exact: true });
    const heading = (name) => page.getByRole('heading', { name, exact: true });
    const ready = (name) => page.waitForFunction((label) => {
      const control = document.querySelector('[aria-label="' + label + '"]');
      return Boolean(control && control.getAttribute('aria-disabled') !== 'true');
    }, name);
    const last = () => page.evaluate(async () => (await globalThis.editorState()).quotes[0]);
    const until = (status) => page.waitForFunction((wanted) => globalThis.editorQuotes[0]?.status === wanted, status);
    /** The sheet, WhatsApp or another app in front, as Android pauses the activity. */
    const covered = (hidden) => page.evaluate((away) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => away ? 'hidden' : 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    const openCard = async (captureFails = false) => {
      await page.goto(url);
      await page.evaluate((fails) => { globalThis.captureFails = fails; }, captureFails);
      await page.getByRole('tab', { name: 'Cotizar', exact: true }).click();
      await page.getByRole('button', { name: /^Desde un ramo/ }).click();
      await page.getByRole('button', { name: /Ramo de rosas de muestra/ }).click();
      await button('Ver la cotización para enviar').click();
      await button('Lía Ficticia, Nueva').click();
      await heading('Lista para enviar').waitFor();
      await ready(captureFails ? 'Enviar texto' : 'Enviar');
      await page.evaluate(() => { globalThis.sounds.length = 0; }); // The page of the bouquet card.
    };
    const celebrated = () => page.evaluate(() => [...globalThis.sounds, ...globalThis.haptics]);
    const settle = () => page.waitForTimeout(450); // STEP_SETTLE_MS plus a margin.
    const canceled = { success: false, message: 'CANCELED', dismissedAction: true };

    await suite.test('con imagen: queda por responder desde que abre la hoja y la imagen sigue viva', async () => {
      await openCard();
      await button('Enviar').click();
      await page.waitForFunction(() => globalThis.sheets.length === 1);
      assert.equal((await last()).status, 'borrador');
      const before = await page.evaluate(() => globalThis.released.length);
      await covered(true);
      await until('enviada');
      await covered(false);
      await page.evaluate((reply) => globalThis.answerSheet(reply), canceled);
      await heading('Por responder').waitFor();
      await page.getByText('Quedó por responder.', { exact: true }).waitFor();
      assert.equal(await page.getByText(/No se envió/).count(), 0);
      assert.equal(await page.evaluate(() => globalThis.released.length), before);
      // The return tells nothing, so nothing celebrates it (#116, P-06).
      assert.deepEqual(await celebrated(), []);
      await ready('No la mandé');
      await settle();
      await button('No la mandé').click();
      await heading('Lista para enviar').waitFor();
      assert.equal((await last()).status, 'borrador');
    });

    await suite.test('con la hoja abierta ya está escrito, antes de que Android pueda cerrar la app', async () => {
      await openCard();
      await button('Enviar').click();
      await page.waitForFunction(() => globalThis.sheets.length === 1);
      await covered(true);
      await until('enviada');
      // The sheet never answers. The state that survives the closed app is already written.
      const quote = await last();
      assert.ok(quote.sentAt && quote.validUntil);
      await covered(false);
    });

    await suite.test('sin imagen: espera el regreso y tampoco afirma nada', async () => {
      await openCard(true);
      await button('Enviar texto').click();
      await page.waitForFunction(() => globalThis.sheets.includes('texto'));
      await covered(true);
      await until('enviada');
      assert.equal(await page.getByText('Quedó por responder.', { exact: true }).count(), 0);
      await covered(false);
      await page.getByText('Quedó por responder.', { exact: true }).waitFor();
      await button('No la mandé').waitFor();
      assert.deepEqual(await celebrated(), []);
    });

    await suite.test('el logro suena solo cuando ella dice «Ya la mandé»', async () => {
      await openCard();
      await button('Ya la mandé').click();
      await heading('Por responder').waitFor();
      assert.deepEqual(await celebrated(), ['firma', 'logro']);
    });

    await suite.test('la hoja no abrió: sigue lista y sin escribir', async () => {
      await openCard();
      await button('Enviar').click();
      await page.waitForFunction(() => globalThis.sheets.length === 1);
      await page.evaluate(() => globalThis.failSheet());
      await page.getByText('No pudimos compartir la imagen. Intenta de nuevo.', { exact: true }).waitFor();
      await heading('Lista para enviar').waitFor();
      assert.equal((await last()).status, 'borrador');
    });

    await suite.test('la hoja falla después de anotarla y no se pudo deshacer: lo dice y ofrece «No la mandé»', async () => {
      await openCard();
      await button('Enviar').click();
      await page.waitForFunction(() => globalThis.sheets.length === 1);
      await covered(true);
      await until('enviada');
      await covered(false);
      await page.evaluate(() => { globalThis.failNextQuoteEditorChange(); globalThis.failSheet(); });
      await page.getByText('No pudimos compartir la imagen. Intenta de nuevo.', { exact: true }).waitFor();
      await heading('Por responder').waitFor();
      assert.equal((await last()).status, 'enviada');
      await ready('No la mandé');
      await settle();
      await button('No la mandé').click();
      await heading('Lista para enviar').waitFor();
      assert.equal((await last()).status, 'borrador');
    });

    assert.deepEqual([...new Set(problems)], []);
  } finally {
    await browser?.close();
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});
