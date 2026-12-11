// MACA_PLAYWRIGHT_MODULE may point to a local Playwright entry point.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const captures = process.env.MACA_CLIENT_CAPTURE_DIR;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const photo = resolve(import.meta.dirname, '../../../docs/residencia/landing-archivo/assets/fotos/demo-rosas-pastel.webp');

// The leaked data and the version without an underline exist only in the sandbox bundle.
async function customizeClientAudit(project) {
  const path = join(project, 'src/ui/ClientRelationships.tsx');
  const original = await readFile(path, 'utf8');
  const list = '<View style={styles.list}>';
  const profile = '<View>\n      {name}';
  assert.ok(original.includes(list) && original.includes(profile));
  const helper = [
    'function workshopLabel(values: { total: number; balance: number; reference: string; situation: string }) {',
    "  return '$' + (values.total / 100) + ' Saldo $' + (values.balance / 100) + ' ' + values.reference + ' ' + values.situation;",
    '}',
    'function FixtureLeak() {',
    "  const mode = new URLSearchParams(location.search).get('leak');",
    '  if (mode === "literal-price") return <Text>$520</Text>;',
    '  if (mode === "literal-state") return <Text>Confirmado</Text>;',
    '  if (mode === "helper") return <Text>{workshopLabel((globalThis as any).clientFixtureAmounts)}</Text>;',
    '  return null;',
    '}',
  ].join('\n');
  const example = original.replace(list, list + '\n      <FixtureLeak />')
    .replace(profile, '<View>\n      <FixtureLeak />\n      {name}');
  await writeFile(path, example + '\n' + helper + '\n');
  // The house underline of a value edited in place lives in the kit and is drawn with text-decoration (A-07, #208).
  const kitPath = join(project, 'src/ui/kit.tsx');
  const kit = await readFile(kitPath, 'utf8');
  const underline = "textDecorationLine: 'underline', textDecorationColor: color.clientEditable,";
  assert.ok(kit.includes(underline));
  await writeFile(kitPath, kit.replace(underline,
    "textDecorationLine: new URLSearchParams(location.search).has('solo-lapiz') ? 'none' : 'underline', textDecorationColor: color.clientEditable,"));
  const backPath = join(project, 'src/ui/back.tsx');
  const back = await readFile(backPath, 'utf8');
  assert.ok(back.includes("BackHandler.addEventListener('hardwareBackPress',"));
  await writeFile(backPath, back.replace("BackHandler.addEventListener('hardwareBackPress',", 'fixtureBack(') + [
    '',
    'const backListeners: Array<() => boolean> = [];',
    'function fixtureBack(handler: () => boolean) {',
    '  backListeners.push(handler);',
    '  return { remove: () => backListeners.splice(backListeners.indexOf(handler), 1) };',
    '}',
    '(globalThis as any).clientHardwareBack = () => [...backListeners].reverse().some((handler) => handler());',
    '',
  ].join('\n'));
}

const privateClientData = /\$\s*\d|\b(?:folio|saldo|borrador|enviada|aceptada|rechazada|cancelada|confirmado|entregado|cancelado)\b|\b[A-Z]\d+-\d{4}\b/iu;

test('Clientes en Edge a 360 × 800', { timeout: 180_000 }, async (suite) => {
  const folder = await mkdtemp(join(tmpdir(), 'maca-client-relationships-'));
  let server;
  let browser;
  try {
    server = await serveRouteFixture(await buildRouteFixture(folder, {
      fixture: 'client-relationships', wrapper: 'ClientRelationshipsFixture', photo, customize: customizeClientAudit,
    }));
    browser = await chromium.launch({ executablePath: edge, headless: true });
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      globalThis.externalShares = [];
      window.open = () => { globalThis.externalShares.push('window.open'); return null; };
      Object.defineProperty(navigator, 'share', { configurable: true, value: async () => globalThis.externalShares.push('navigator.share') });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => globalThis.externalShares.push('clipboard') } });
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    const warnings = new Set();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
      if (message.type() === 'warning') warnings.add(message.text());
    });
    const url = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name, exact: true });
    const text = (value) => page.getByText(value, { exact: true }).filter({ visible: true });
    const lia = button('Lía Ficticia, 6 pedidos, Clienta de casa');
    const name = button('Editar nombre, Lía Ficticia');
    const note = button('Editar nota, Prefiere peonías blancas');
    const clientsTab = page.getByRole('tab', { name: 'Clientes', exact: true });
    const clientsBack = button('Regresar a Clientes');
    const newQuote = button('Cotizar');
    const quoteState = () => page.evaluate(() => globalThis.quoteState());
    const clientState = () => page.evaluate(() => globalThis.clientState());
    const search = page.getByRole('searchbox', { name: 'Buscar por nombre o teléfono' })
      .or(page.getByRole('textbox', { name: 'Buscar por nombre o teléfono' }));
    const canalWhatsApp = button('Editar canal, Te contacta por WhatsApp');
    const fieldBox = (label) => page.getByRole('textbox', { name: label, exact: true });
    const pencil = (within) => within.locator('svg:has(path[d^="M4 16l-1 5"])');
    const bow = (within) => within.locator('svg:has(path[d^="M 29.6,24.2 Q 32,22.8"])');
    const channelWindow = page.getByTestId('client-channel-window');
    const openClients = async (reading = '') => {
      await page.goto(url + reading);
      await clientsTab.click();
    };
    async function capture(file) {
      if (!captures) return;
      const dir = resolve(captures);
      await mkdir(dir, { recursive: true });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.screenshot({ path: join(dir, file + '.png'), animations: 'disabled' });
    }
    async function target(locator) {
      const box = await locator.boundingBox();
      assert.ok(box && box.width >= 48 && box.height >= 48, JSON.stringify(box));
    }
    // A known defect stays visible: it prints KNOWN-FAIL with the measure, and fails the run once the app meets 48 px,
    // so that its issue puts target(field) back here.
    async function knownSmallTarget(locator, field, issue) {
      const box = await locator.boundingBox();
      assert.ok(box && box.width >= 48, JSON.stringify(box));
      assert.ok(box.height < 48, `${field} ya mide ${box.height} px: cambia knownSmallTarget por target y cierra ese punto de ${issue}`);
      console.log(`KNOWN-FAIL ${field}: el campo al escribir mide ${box.height} px de alto y debe medir al menos 48 (${issue}, P-05)`);
    }
    async function focus(label) {
      const field = fieldBox(label);
      await field.waitFor();
      await page.waitForFunction((name) => document.activeElement?.getAttribute('aria-label') === name, label);
      return field;
    }
    async function assertNoForm() {
      assert.equal(await page.getByRole('heading', { name: /^(Nueva|Editar) ficha$/ }).count(), 0);
      assert.equal(await button('Guardar ficha').count(), 0);
    }
    async function assertClientContent() {
      assert.doesNotMatch(await page.locator('body').innerText(), privateClientData);
    }

    async function textGeometry(locator) {
      return locator.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(node);
        const fragments = [...range.getClientRects()];
        return {
          height: box.height,
          lineHeight: parseFloat(getComputedStyle(node).lineHeight) || fragments[0]?.height,
          lines: new Set(fragments.map(({ top }) => top)).size,
          contained: fragments.every((rect) => rect.left >= box.left - 1 && rect.right <= box.right + 1),
        };
      });
    }

    async function assertOneLine(datum, expected) {
      assert.equal(await datum.innerText(), expected);
      const { height, lineHeight, lines, contained } = await textGeometry(datum);
      assert.ok(height > 0 && Math.abs(height - lineHeight) <= 1 && lines === 1 && contained, expected);
    }

    await suite.test('lista con búsqueda, relación, alta y objetivos de 48 px', async () => {
      await openClients();
      await lia.waitFor();
      await button('Ada Ficticia, 3 pedidos').waitFor();
      await button('Cora Ficticia, 1 pedido').waitFor();
      await button('Pía Ficticia, 2 cotizaciones').waitFor();
      await button('Nora Ficticia, 1 cotización').waitFor();
      await button('Vera Ficticia, Nueva').waitFor();
      await target(search);
      await target(lia);
      await target(button('Agregar clienta'));
      const add = await button('Agregar clienta').boundingBox();
      assert.ok(add.x + add.width <= 360 && add.x >= 250 && add.y < 100);
      await assertClientContent();
      assert.ok(await lia.getByText('Lía Ficticia').evaluate((node) => getComputedStyle(node).fontFamily.includes('LibreCaslonText')));
      assert.equal(await button('Agregar clienta').locator('svg path').getAttribute('stroke'), '#5E6873');
      assert.equal(await bow(lia).count(), 1);
      for (const other of ['Ada Ficticia, 3 pedidos', 'Vera Ficticia, Nueva']) {
        assert.equal(await bow(button(other)).count(), 0);
      }
      await capture('edge-lista-d12-plus-gris');
      await search.fill('LIA');
      assert.equal(await button('Ada Ficticia, 3 pedidos').count(), 0);
      await lia.waitFor();
      await search.fill('(555) 000-0001');
      await lia.waitFor();
      await search.fill('');
      const before = await clientState();
      await button('Agregar clienta').click();
      const blank = await focus('Nombre');
      assert.equal(await blank.inputValue(), '');
      let y = (await blank.boundingBox()).y;
      for (const [example, control] of [['Te contacta por', 'Te contacta por'], ['Teléfono', 'Editar teléfono'], ['Nota', 'Agregar nota']]) {
        const placeholder = button(control);
        assert.equal(await placeholder.isEnabled(), false);
        assert.ok(await placeholder.getByText(example, { exact: true }).evaluate((node) => getComputedStyle(node).textDecorationLine === 'underline'));
        await target(placeholder);
        const position = (await placeholder.boundingBox()).y;
        assert.ok(position > y);
        y = position;
      }
      await assertNoForm();
      assert.equal(await pencil(page).count(), 4);
      await capture('edge-ficha-d12-nueva-vacia');
      await clientsBack.click();
      await lia.waitFor();
      assert.deepEqual(await clientState(), before);
    });

    await suite.test('ficha 5 de 8, edición enfocada e historial con retorno', async () => {
      await lia.press('Enter');
      await name.waitFor();
      await canalWhatsApp.waitFor();
      await text('· desde marzo').waitFor();
      await text('Clienta de casa').waitFor();
      await page.getByText(/5 de 8 cotizaciones se volvieron pedido/).waitFor();
      await assertClientContent();
      const ribbon = page.locator('[aria-hidden=true]').filter({ visible: true }).evaluateAll((nodes) =>
        nodes.find((node) => node.firstElementChild?.style.width === '62.5%')?.firstElementChild?.style.width);
      assert.equal(await ribbon, '62.5%');
      assert.equal(await button('Editar ficha').count(), 0);
      for (const locator of [clientsBack, name, note, canalWhatsApp, button('Editar teléfono, 55 5000 0001'), button('Escribir'), button('Llamar'), newQuote]) await target(locator);
      assert.ok(await note.getByText('Prefiere peonías blancas').evaluate((node) => getComputedStyle(node).textDecorationLine === 'underline'
        && getComputedStyle(node).textDecorationColor === 'rgb(125, 138, 150)'));
      const order = button('Peonías de papel, 30 de noviembre, Pedido');
      const quote = button('Tulipanes de muestra, 2 de noviembre, Cotización');
      for (const row of [order, quote]) await target(row);
      assert.equal(await button('Peonías de papel, 30 de noviembre, Cotización').count(), 0);
      assert.equal(await page.getByRole('button', { name: /Ver .*ramos|Nueva cotización/ }).count(), 0);
      const actions = await Promise.all([button('Escribir'), button('Llamar'), newQuote].map((action) => action.boundingBox()));
      assert.ok(actions.every((action, index) => action.y === actions[0].y && action.y + action.height < 729
        && (index === 0 || action.x >= actions[index - 1].x + actions[index - 1].width)));
      assert.equal(await bow(page).count(), 1);
      await button('Tulipanes de papel, 11 de abril, Pedido').waitFor();
      await order.click();
      await text('Lía Ficticia · D1-0001').waitFor();
      await clientsBack.click();
      await name.waitFor();
      await quote.click();
      await clientsBack.waitFor();
      await clientsBack.click();
      await name.waitFor();
      await clientsBack.click();
      await lia.click();
      const serif = await name.getByText('Lía Ficticia').evaluate((node) => getComputedStyle(node).font);
      const resting = await name.boundingBox();
      await pencil(name).click();
      const nameBox = await focus('Nombre');
      await assertNoForm();
      assert.equal(await nameBox.evaluate((node) => getComputedStyle(node).font), serif);
      assert.equal(await nameBox.evaluate((node) => getComputedStyle(node).outlineStyle), 'none');
      assert.equal(await nameBox.evaluate((node) => getComputedStyle(node).borderBottomColor), 'rgb(125, 138, 150)');
      // Since #208 the field is as tall as its text plus the 3 px to the line; the row around it stays put (A-07).
      const writing = await nameBox.locator('..').boundingBox();
      assert.equal(writing.y, resting.y);
      assert.equal(writing.height, resting.height);
      await knownSmallTarget(nameBox, 'Nombre', '#250');
      await capture('edge-ficha-nombre-en-edicion');
      const before = await clientState();
      await nameBox.fill(' ');
      await nameBox.press('Enter');
      await name.waitFor();
      assert.deepEqual(await clientState(), before);
      await name.click();
      await nameBox.fill('Lía de prueba');
      await nameBox.press('Enter');
      const editedName = button('Editar nombre, Lía de prueba');
      await editedName.click();
      await nameBox.fill('Lía Ficticia');
      await nameBox.press('Tab');
      await name.waitFor();
      await pencil(note).click();
      const noteBox = await focus('Nota');
      await knownSmallTarget(noteBox, 'Nota', '#250');
      await assertNoForm();
      await noteBox.fill('Peonías los viernes');
      await noteBox.press('Tab');
      await button('Editar nota, Peonías los viernes').click();
      await noteBox.fill('');
      await noteBox.press('Enter');
      await button('Agregar nota').waitFor();
      assert.equal((await clientState()).find(({ name }) => name === 'Lía Ficticia').notes, null);
      await name.waitFor();
    });

    await suite.test('cotización preasignada, cancelación y regreso sin escritura', async () => {
      const before = await quoteState();
      await newQuote.click();
      await text('Desde un ramo').waitFor();
      await clientsBack.click();
      await name.waitFor();
      assert.deepEqual(await quoteState(), before);
      await newQuote.click();
      await page.getByRole('button', { name: /Ramo de muestra/ }).click();
      await text('Ajustar la cotización').waitFor();
      const assigned = button('Para, Lía Ficticia');
      await assigned.evaluate((row) => row.scrollIntoView({ block: 'end', inline: 'nearest' }));
      await capture('edge-cotizacion-preasignada');
      assert.equal(await page.getByText('¿Para quién es?', { exact: true }).count(), 0);
      await assigned.click();
      await search.waitFor();
      await lia.waitFor();
      await assigned.click();
      await clientsBack.click();
      await name.waitFor();
      assert.deepEqual(await quoteState(), before);

      await newQuote.click();
      await page.getByRole('button', { name: /Ramo de muestra/ }).click();
      await button('Nombre del ramo en la tarjeta, Ramo de muestra').click();
      await fieldBox('Nombre del ramo en la tarjeta').fill('Ramo asignado de prueba');
      await clientsBack.click();
      await button('Guardar borrador').click();
      await name.waitFor();
      const after = await quoteState();
      const draft = after.find(({ id }) => !before.some((previous) => previous.id === id));
      assert.equal(after.length, before.length + 1);
      assert.equal(draft?.status, 'borrador');
      assert.equal(draft?.clientId, await page.evaluate(() => globalThis.liaId));
    });

    await suite.test('sin teléfono y con lectura parcial solo aparecen cifras justificadas', async () => {
      for (const reading of ['', 'known', 'unknown', 'references', 'lines']) {
        await openClients(reading ? '?read=' + reading : '');
        const known = reading === 'known' || reading === 'references';
        const warning = known ? 'Cifras incompletas' : 'Algunas cifras pueden estar incompletas';
        if (reading && !known) await text(warning).waitFor();
        const row = known ? 'Vera Ficticia, Cifras incompletas' : reading ? 'Vera Ficticia' : 'Vera Ficticia, Nueva';
        await button(row).click();
        assert.equal(await button('Escribir').isDisabled(), true);
        assert.equal(await button('Llamar').isDisabled(), true);
        await button('Agregar nota').waitFor();
        await text(reading ? warning : 'Todavía no hay cotizaciones enviadas').waitFor();
        if (reading) {
          assert.equal(await text('Todavía no hay cotizaciones enviadas').count(), 0);
          assert.equal(await text('Nueva').count(), 0);
        }
        assert.doesNotMatch(await page.locator('body').innerText(), /0 de 0|NaN/);
      }
    });

    await suite.test('conserva la validación, el teléfono, el canal y el aviso de ficha duplicada', async () => {
      await openClients();
      await button('Vera Ficticia, Nueva').click();
      const before = await clientState();
      await pencil(button('Editar teléfono')).click();
      const phone = await focus('Teléfono');
      await knownSmallTarget(phone, 'Teléfono', '#250');
      assert.equal(await phone.getAttribute('inputmode'), 'tel');
      await phone.fill('12');
      await phone.press('Enter');
      await text('Revisa el número o deja el campo vacío.').waitFor();
      assert.equal(await phone.inputValue(), '12');
      await phone.fill('(555) 000-0001');
      await phone.press('Enter');
      await text('Ese teléfono ya está en la ficha de Lía Ficticia.').waitFor();
      await assertNoForm();
      assert.deepEqual(await clientState(), before);
      await button('Usar esa ficha').click();
      await name.waitFor();
      await clientsBack.click();
      await button('Vera Ficticia, Nueva').click();
      await button('Editar teléfono').click();
      await phone.fill('(555) 000-0002');
      await phone.press('Tab');
      await button('Editar teléfono, 55 5000 0002').waitFor();
      assert.equal(await button('Escribir').isEnabled(), true);
      await button('Editar teléfono, 55 5000 0002').click();
      assert.equal(await (await focus('Teléfono')).inputValue(), '+525550000002');
      await phone.fill('');
      await phone.press('Enter');
      await button('Editar teléfono').waitFor();
      assert.equal((await clientState()).find(({ name }) => name === 'Vera Ficticia').phone, null);
    });

    await suite.test('D12 abre una ventana pequeña de seis canales y guarda un solo campo con C-02', async () => {
      await openClients();
      await lia.click();
      await target(canalWhatsApp);
      await pencil(canalWhatsApp).click();
      await page.getByRole('dialog', { name: 'Canal de contacto' }).waitFor();
      const window = await channelWindow.boundingBox();
      assert.ok(window && window.width > 200 && window.width <= 280 && window.height < 400);
      assert.equal(await name.isVisible(), true);
      const options = channelWindow.getByRole('radio');
      const option = (name) => channelWindow.getByRole('radio', { name, exact: true });
      const whatsapp = option('WhatsApp');
      const instagram = option('Instagram');
      assert.equal(await options.count(), 6);
      assert.equal(await whatsapp.getAttribute('aria-checked'), 'true');
      assert.equal(await whatsapp.locator('svg path').getAttribute('stroke'), '#2E4A63');
      for (const row of await options.all()) await target(row);
      await assertNoForm();
      await capture('edge-ficha-d12-ventana-canal');
      const operations = () => page.evaluate(() => globalThis.clientOperations());
      const before = (await operations()).length;
      await instagram.press('Space');
      await channelWindow.waitFor({ state: 'hidden' });
      const updated = button('Editar canal, Te contacta por Instagram');
      await updated.waitFor();
      assert.deepEqual((await operations()).slice(before).map(({ fields }) => fields), [{ channel: 'instagram' }]);
      assert.equal((await clientState()).find(({ name }) => name === 'Lía Ficticia').channel, 'instagram');

      await updated.click();
      assert.equal(await instagram.getAttribute('aria-checked'), 'true');
      await page.evaluate(() => globalThis.clientFromOtherPhone('channel', 'facebook'));
      await option('Otro').click();
      await channelWindow.getByText('La ficha cambió mientras la editabas. Revisa los datos actuales.').waitFor();
      assert.equal(await option('Facebook').getAttribute('aria-checked'), 'true');
      assert.equal((await operations()).length, before + 1);
      await page.keyboard.press('Escape');
      await channelWindow.waitFor({ state: 'hidden' });
      await button('Editar canal, Te contacta por Facebook').waitFor();
    });

    await suite.test('el + de Clientes crea una ficha en el lugar solo al confirmar el nombre', async () => {
      await openClients();
      const before = await clientState();
      await button('Agregar clienta').click();
      const input = await focus('Nombre');
      await input.fill('Alma Ficticia Nueva');
      assert.deepEqual(await clientState(), before);
      await input.press('Enter');
      await button('Editar nombre, Alma Ficticia Nueva').waitFor();
      await button('Editar teléfono').waitFor();
      await button('Agregar nota').waitFor();
      await assertNoForm();
      const after = await clientState();
      assert.equal(after.length, before.length + 1);
      const created = after.find(({ name }) => name === 'Alma Ficticia Nueva');
      assert.equal(created.phone, null);
      await button('Editar canal, Te contacta por WhatsApp').click();
      await page.getByRole('radio', { name: 'Instagram', exact: true }).click();
      await button('Editar canal, Te contacta por Instagram').waitFor();
      await button('Editar teléfono').click();
      await (await focus('Teléfono')).fill('55 5000 0049');
      await fieldBox('Teléfono').press('Enter');
      await button('Editar teléfono, 55 5000 0049').waitFor();
      await button('Agregar nota').click();
      await (await focus('Nota')).fill('Nota ficticia del alta');
      await fieldBox('Nota').press('Enter');
      await button('Editar nota, Nota ficticia del alta').waitFor();
      const complete = await clientState();
      assert.equal(complete.length, after.length);
      assert.deepEqual(complete.find(({ id }) => id === created.id), { ...created, channel: 'instagram', phone: '+525550000049', notes: 'Nota ficticia del alta' });
    });

    await suite.test('D12 compara el mismo lápiz de tinta con y sin subrayado solo en la fixture', async () => {
      for (const underlined of [true, false]) {
        await openClients(underlined ? '' : '?solo-lapiz');
        await lia.click();
        await name.waitFor();
        const phone = button('Editar teléfono, 55 5000 0001');
        for (const [control, label] of [[name, 'Lía Ficticia'], [canalWhatsApp, 'Te contacta por WhatsApp'],
          [phone, '55 5000 0001'], [note, 'Prefiere peonías blancas']]) {
          const icon = pencil(control);
          assert.equal(await icon.count(), 1);
          assert.equal(await icon.getAttribute('width'), '14');
          assert.equal(await icon.locator('path').first().getAttribute('stroke'), '#2E4A63');
          const line = await control.getByText(label, { exact: true }).evaluate((node) => {
            const style = getComputedStyle(node);
            return [style.textDecorationLine, style.textDecorationColor];
          });
          assert.deepEqual(line, [underlined ? 'underline' : 'none', 'rgb(125, 138, 150)']);
        }
        await capture(underlined ? 'edge-ficha-d12-subrayado-lapiz' : 'edge-ficha-d12-solo-lapiz');
      }
    });

    await suite.test('D12 reserva el moño y el dorado para Clienta de casa', async () => {
      for (const [row, level, ink, count] of [
        [lia, 'Clienta de casa', 'rgb(117, 91, 0)', 1],
        [button('Ada Ficticia, 3 pedidos'), 'Frecuente', 'rgb(94, 104, 115)', 0],
        [button('Vera Ficticia, Nueva'), 'Nueva', 'rgb(94, 104, 115)', 0],
      ]) {
        await openClients();
        await row.click();
        const badge = text(level);
        await badge.waitFor();
        assert.equal(await badge.evaluate((node) => getComputedStyle(node).color), ink);
        assert.equal(await bow(page).count(), count);
      }
    });

    await suite.test('D12 muestra todo el historial y mantiene el alta junto al título con 30 clientas', async () => {
      for (const size of [3, 4, 5, 9, 10]) {
        await openClients('?history=' + size);
        await page.getByRole('button', { name: /^Lía Ficticia,/ }).click();
        await name.waitFor();
        const rows = page.getByRole('button', { name: /, (Pedido|Cotización)$/ });
        assert.equal(await rows.count(), size);
        assert.equal(await page.getByRole('button', { name: /Ver .*ramos/ }).count(), 0);
        await rows.last().scrollIntoViewIfNeeded();
        assert.equal(await rows.last().isVisible(), true);
      }
      await openClients('?many');
      const clients = page.getByRole('button', { name: /Ficticia,/ });
      assert.equal(await clients.count(), 30);
      const add = button('Agregar clienta');
      await target(add);
      assert.ok((await add.boundingBox()).y < 100);
      await clients.last().scrollIntoViewIfNeeded();
      assert.equal(await clients.count(), 30);
      await page.getByRole('textbox', { name: 'Buscar por nombre o teléfono' })
        .or(page.getByRole('searchbox', { name: 'Buscar por nombre o teléfono' })).fill('Zeta 23');
      await button('Zeta 23 Ficticia, Nueva').waitFor();
    });

    await suite.test('S-01 reserva una línea para el dato junto a nombres y títulos largos', async () => {
      const longName = 'Clienta Ficticia de Nombre Muy Largo';
      const longTitle = 'Ramo ficticio de rosas blancas para un aniversario de muestra';
      await openClients('?long-name');
      const row = button(longName + ', 2 cotizaciones');
      await row.waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const nameGeometry = await textGeometry(row.getByText(longName, { exact: true }));
      assert.equal(nameGeometry.lines, 2);
      assert.equal(nameGeometry.height, nameGeometry.lineHeight * 2);
      await assertOneLine(row.getByText('2 cotizaciones', { exact: true }), '2 cotizaciones');
      await capture('edge-s01-nombre-largo');
      await row.click();
      const movement = button(longTitle + ', 29 de noviembre, Cotización');
      await movement.waitFor();
      assert.ok((await textGeometry(movement.getByText(longTitle, { exact: true }))).lines >= 2);
      await assertOneLine(movement.getByText('Cotización', { exact: true }), 'Cotización');
      await capture('edge-s01-historial-largo');
    });

    await suite.test('C-02 conserva el borrador y muestra el cambio recibido sin pisarlo', async () => {
      for (const [field, label, control] of [['name', 'Nombre', name], ['notes', 'Nota', note]]) {
        await openClients();
        await lia.click();
        await control.click();
        await (await focus(label)).fill('Dato local ficticio');
        await page.evaluate(([key, value]) => globalThis.clientFromOtherPhone(key, value), [field, 'Dato remoto ficticio']);
        await fieldBox(label).press('Enter');
        await text('La ficha cambió mientras la editabas. Revisa los datos actuales.').waitFor();
        assert.equal(await fieldBox(label).inputValue(), 'Dato local ficticio');
        const liaId = await page.evaluate(() => globalThis.liaId);
        assert.equal((await clientState()).find(({ id }) => id === liaId)[field], 'Dato remoto ficticio');
        await assertNoForm();
        await fieldBox(label).press('Escape');
        await button((field === 'name' ? 'Editar nombre, ' : 'Editar nota, ') + 'Dato remoto ficticio').waitFor();
      }
      await openClients();
      await lia.click();
      await name.click();
      const input = await focus('Nombre');
      await input.fill('Lía de prueba');
      await page.evaluate(() => globalThis.clientFromOtherPhone('notes', 'Nota remota ficticia'));
      await input.press('Enter');
      await button('Editar nombre, Lía de prueba').waitFor();
      await button('Editar nota, Nota remota ficticia').waitFor();
    });

    await suite.test('D-01 vuelve solo si el guardado de la ficha termina bien', async () => {
      const conflict = 'La ficha cambió mientras la editabas. Revisa los datos actuales.';
      await openClients();
      await lia.click();
      await name.click();
      await (await focus('Nombre')).fill('Nombre local ficticio');
      await page.evaluate(() => globalThis.clientFromOtherPhone('name', 'Nombre de la socia'));
      await clientsBack.click();
      await text(conflict).waitFor();
      assert.equal(await fieldBox('Nombre').inputValue(), 'Nombre local ficticio');

      for (const save of [false, true]) {
        await openClients();
        await lia.click();
        await name.click();
        const input = await focus('Nombre');
        await input.fill('Nombre local ficticio');
        await page.evaluate((ok) => globalThis.holdNextClientChange(ok), save);
        await input.blur();
        await page.waitForFunction(() => globalThis.clientChangeStarted);
        assert.equal(await page.evaluate(() => globalThis.clientHardwareBack()), true);
        assert.equal(await clientsBack.isVisible(), true);
        assert.equal(await input.inputValue(), 'Nombre local ficticio');
        await page.evaluate(() => globalThis.releaseClientChange());
        if (save) await button('Nombre local ficticio, 6 pedidos, Clienta de casa').waitFor();
        else {
          await text('No se guardó la ficha.').waitFor();
          assert.equal(await input.inputValue(), 'Nombre local ficticio');
          await clientsBack.evaluate((node) => node.click());
          assert.equal(await input.inputValue(), 'Nombre local ficticio');
          assert.equal(await name.count(), 0);
        }
      }
    });

    await suite.test('D-02 cierra el campo una sola vez al activar otro control, antes o después de blur', async () => {
      for (const blur of [false, true]) {
        await openClients();
        await lia.click();
        await name.click();
        const input = await focus('Nombre');
        await input.fill('Nombre local ficticio');
        const next = blur ? note : canalWhatsApp;
        const operations = () => page.evaluate(() => globalThis.clientOperations());
        const before = (await operations()).length;
        await page.evaluate(() => globalThis.holdNextClientChange(true));
        if (blur) await input.blur();
        await next.evaluate((node) => node.click());
        await page.waitForFunction(() => globalThis.clientChangeStarted);
        assert.equal(await input.inputValue(), 'Nombre local ficticio');
        assert.equal(await page.getByRole('radio').count(), 0);
        assert.equal(await fieldBox('Nota').count(), 0);
        await page.evaluate(() => globalThis.releaseClientChange());
        if (blur) await focus('Nota');
        else await page.getByRole('radio', { name: 'Instagram' }).waitFor();
        const writes = (await operations()).slice(before);
        assert.equal(writes.length, 1);
        assert.deepEqual(writes[0].fields, { name: 'Nombre local ficticio' });
      }

      await openClients();
      await lia.click();
      await name.click();
      const input = await focus('Nombre');
      await input.fill('Borrador ficticio');
      await page.evaluate(() => globalThis.holdNextClientChange(false));
      await input.blur();
      await page.waitForFunction(() => globalThis.clientChangeStarted);
      await page.evaluate(() => globalThis.releaseClientChange());
      await text('No se guardó la ficha.').waitFor();
      await note.evaluate((node) => node.click());
      assert.equal(await input.inputValue(), 'Borrador ficticio');
      assert.equal(await fieldBox('Nota').count(), 0);
      await input.press('Enter');
      await button('Editar nombre, Borrador ficticio').waitFor();
    });

    await suite.test('D-04 el foco de teclado conserva su lugar y el siguiente Tab avanza', async () => {
      await openClients();
      await lia.click();
      await name.press('Enter');
      const input = await focus('Nombre');
      await input.fill('Nombre local ficticio');
      await input.press('Enter');
      const saved = button('Editar nombre, Nombre local ficticio');
      await saved.waitFor();
      assert.equal(await saved.evaluate((node) => node === document.activeElement), true);
      await page.keyboard.press('Tab');
      assert.equal(await canalWhatsApp.evaluate((node) => node === document.activeElement), true);
      await page.keyboard.press('Enter');
      await page.getByRole('radio', { name: 'Instagram' }).press('Space');
      const channel = button('Editar canal, Te contacta por Instagram');
      await channel.waitFor();
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Editar canal, Te contacta por Instagram');
      await page.keyboard.press('Tab');
      assert.equal(await button('Editar teléfono, 55 5000 0001').evaluate((node) => node === document.activeElement), true);
      const history = page.getByRole('button', { name: /, (Pedido|Cotización)$/ });
      assert.equal(await history.count(), 9);
      await history.first().focus();
      await page.keyboard.press('Tab');
      assert.equal(await history.nth(1).evaluate((node) => node === document.activeElement), true);
    });

    await suite.test('C-04 rechaza importes, saldos, folios y estados en la lista y la ficha', async () => {
      for (const mutant of ['literal-price', 'literal-state', 'helper']) {
        await openClients('?leak=' + mutant);
        await lia.waitFor();
        await assert.rejects(assertClientContent, { code: 'ERR_ASSERTION' });
        await lia.click();
        await name.waitFor();
        await assert.rejects(assertClientContent, { code: 'ERR_ASSERTION' });
      }
    });

    async function prepareForLia() {
      await button('Ver tarjeta').click();
      await text('Para Lía Ficticia').waitFor();
      await button('Compartir').waitFor();
      assert.equal(await text('¿Para quién es?').count(), 0);
      assert.deepEqual(await page.evaluate(() => globalThis.externalShares), []);
    }

    await suite.test('C-05 desde Cotizar en la ficha prepara directamente la revisión de Lía', async () => {
      await openClients();
      await lia.click();
      await newQuote.click();
      await page.getByRole('button', { name: /Ramo de muestra/ }).click();
      await prepareForLia();
    });

    await suite.test('C-05 desde Cotizar permite cancelar el selector o elegir a Lía antes de revisar', async () => {
      await page.goto(url);
      await page.getByRole('button', { name: /^Desde un ramo/ }).click();
      await page.getByRole('button', { name: /Ramo de muestra/ }).click();
      const before = await quoteState();
      await button('Ver tarjeta').click();
      await search.waitFor();
      await button('Para, Sin asignar').click();
      assert.deepEqual(await quoteState(), before);
      assert.deepEqual(await page.evaluate(() => globalThis.externalShares), []);
      await button('Ver tarjeta').click();
      await lia.click();
      await text('Para Lía Ficticia').waitFor();
      await button('Compartir').waitFor();
      assert.deepEqual(await page.evaluate(() => globalThis.externalShares), []);
    });

    await suite.test('el selector crea y asigna el nombre escrito desde una fila con +', async () => {
      await page.goto(url);
      await page.getByRole('button', { name: /^Desde un ramo/ }).click();
      await page.getByRole('button', { name: /Ramo de muestra/ }).click();
      await button('Ver tarjeta').click();
      await search.waitFor();
      const before = await clientState();
      await search.fill('  LIA FICTICIA ');
      await lia.waitFor();
      assert.equal(await page.getByRole('button', { name: /^Agregar «/ }).count(), 0);
      await search.fill('(555) 000-0001');
      await lia.waitFor();
      assert.equal(await page.getByRole('button', { name: /^Agregar «/ }).count(), 0);
      await search.fill('Ágata Ficticia');
      const add = button('Agregar «Ágata Ficticia»');
      await add.waitFor();
      await target(add);
      await assertNoForm();
      await capture('edge-selector-alta-en-linea');
      assert.deepEqual(await clientState(), before);
      await add.press('Enter');
      await text('Para Ágata Ficticia').waitFor();
      await assertNoForm();
      const after = await clientState();
      const created = after.find(({ name }) => name === 'Ágata Ficticia');
      assert.equal(after.length, before.length + 1);
      assert.ok((await quoteState()).some(({ clientId }) => clientId === created.id));
      assert.deepEqual(await page.evaluate(() => globalThis.externalShares), []);
    });

    await suite.test('D-03 el selector ofrece la ficha recibida justo antes del alta', async () => {
      await page.goto(url);
      await page.getByRole('button', { name: /^Desde un ramo/ }).click();
      await page.getByRole('button', { name: /Ramo de muestra/ }).click();
      await button('Ver tarjeta').click();
      await search.fill('Ágata  Carrera');
      const add = button('Agregar «Ágata  Carrera»');
      await add.waitFor();
      const before = await clientState();
      const id = await page.evaluate(() => globalThis.clientAppearsOnWrite('Agata Carrera'));
      await add.evaluate((node) => node.click());
      const existing = button('Agata Carrera, Nueva');
      await existing.waitFor();
      await search.waitFor();
      assert.equal(await add.count(), 0);
      assert.equal((await clientState()).length, before.length + 1);
      assert.equal((await quoteState()).some(({ clientId }) => clientId === id), false);
      await existing.click();
      await text('Para Agata Carrera').waitFor();
      assert.ok((await quoteState()).some(({ clientId }) => clientId === id));
    });

    for (const warning of warnings) suite.diagnostic('Aviso de Edge: ' + warning);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
    // mkdtemp owns this single child of the system's temporary directory.
    if (dirname(folder) === resolve(tmpdir())) await rm(folder, { recursive: true, force: true });
  }
});
