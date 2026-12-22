// QA enfocada #651 en Edge real, con datos ficticios y sin capturas versionadas:
// PIN crear/quitar y guardas, contraste de los seis estilos Día/Noche, estados de Reglas/Avisos/Limpieza
// y cambio de sesión/taller. Usa ariaSnapshot y teclado como evidencia de accesibilidad.
// Uso local desde product/app:
//   MACA_PLAYWRIGHT_MODULE=<ruta a playwright/index.mjs> node --test scripts/test-651-ajustes-faltantes.mjs
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { buildRouteFixture, serveRouteFixture } from './web-route-fixture.mjs';

const playwright = process.env.MACA_PLAYWRIGHT_MODULE;
const { chromium } = await import(playwright ? pathToFileURL(resolve(playwright)).href : 'playwright');
const edge = process.env.MACA_EDGE_BINARY ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PIN_KEY = 'maca-device-pin-v1';
const PREFERENCES_KEY = 'maca-device-preferences-v1';
const STYLES = {
  corcho: { bg: '#c29466', paper: '#fff8df', ink: '#2e2a22' },
  pizarra: { bg: '#27352e', paper: '#33423a', ink: '#f2efe6' },
  kraft: { bg: '#caa877', paper: '#fff6e4', ink: '#31261b' },
  libreta: { bg: '#fbf7ee', paper: '#fffdf8', ink: '#183551' },
  casillas: { bg: '#f1ebdf', paper: '#fffdf8', ink: '#183551' },
  foto: { bg: '#f1ebdf', paper: '#fffdf8', ink: '#183551' },
};

function rgbOf(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (v.startsWith('#')) {
    const hex = v.length === 4 ? v.slice(1).split('').map((c) => c + c).join('') : v.slice(1);
    return [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (m) return m[1].split(',').slice(0, 3).map((n) => Number.parseFloat(n));
  throw new Error(`color no reconocido: ${value}`);
}
function contrast(a, b) {
  const lum = (rgb) => {
    const [r, g, bl] = rgb.map((n) => {
      const s = n / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [la, lb] = [lum(rgbOf(a)), lum(rgbOf(b))];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test('QA enfocada #651: PIN, contraste, estados y sesión/taller en Edge', { timeout: 360_000 }, async (suite) => {
  const dir = await mkdtemp(join(tmpdir(), 'maca-651-faltantes-'));
  let server;
  let browser;
  let origin;
  const errors = [];
  try {
    server = await serveRouteFixture(await buildRouteFixture(dir, {
      fixture: 'WorkshopPages118Fixture',
      wrapper: 'WorkshopPages118Fixture',
    }));
    origin = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({ executablePath: edge, headless: true });

    const open = async (query) => {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        reducedMotion: 'reduce',
        colorScheme: 'light',
        serviceWorkers: 'block',
      });
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') errors.push(`console ${message.type()} ${message.text()}`);
      });
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.continue();
        if (['data:', 'blob:', 'about:'].includes(url.protocol)) return route.continue();
        errors.push(`external ${url.origin}`);
        return route.abort();
      });
      await page.goto(origin + '/' + query, { waitUntil: 'domcontentloaded' });
      return { context, page };
    };

    await suite.test('PIN: crear con confirmación, error de coincidencia, bloquear ahora, quitar y guardas', async () => {
      const { context, page } = await open(`?page=settings&night=0&still=1`);
      try {
        await page.getByTestId('settings-page').waitFor();
        assert.equal(await page.getByTestId('pref-pin-on').getAttribute('aria-pressed'), 'false');
        assert.equal(await page.getByTestId('pref-lock-now').count(), 0);

        // Teclado abre el diálogo modal; ariaSnapshot comprueba su nombre y controles accesibles.
        await page.getByTestId('pref-pin-on').focus();
        await page.keyboard.press('Enter');
        await page.getByTestId('pin-create').waitFor();
        const dialogInfo = await page.getByTestId('pin-create').evaluate((node) => ({
          open: node instanceof HTMLDialogElement && node.open,
          modal: node instanceof HTMLDialogElement && node.matches(':modal'),
          focus: document.activeElement?.getAttribute('data-testid'),
        }));
        assert.deepEqual(dialogInfo, { open: true, modal: true, focus: 'pin-first' });
        const createSnapshot = await page.getByTestId('pin-create').ariaSnapshot();
        assert.match(createSnapshot, /dialog/i);
        assert.match(createSnapshot, /Crear PIN local/);
        assert.match(createSnapshot, /PIN de 4 d.gitos/);
        assert.match(createSnapshot, /Activar bloqueo/);
        assert.match(createSnapshot, /Volver/);

        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'pin-second');
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Escape');
        await page.getByTestId('pin-create').waitFor({ state: 'detached' });
        await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'pref-pin-on');

        // Reabre con teclado y comprueba la guarda de coincidencia sin escribir PIN.
        await page.keyboard.press('Enter');
        await page.getByTestId('pin-create').waitFor();
        await page.keyboard.type('1234');
        await page.keyboard.press('Tab');
        await page.keyboard.type('4321');
        await page.keyboard.press('Enter');
        await page.getByTestId('pin-create-error').filter({ hasText: 'Los dos PIN deben coincidir.' }).waitFor();
        assert.equal(await page.evaluate((key) => localStorage.getItem(key), PIN_KEY), null);
        assert.equal(await page.getByTestId('pref-pin-on').getAttribute('aria-pressed'), 'false');

        // Corrige el segundo PIN y guarda; no se escribe el PIN en claro.
        const second = page.getByTestId('pin-second');
        await second.focus();
        await page.keyboard.press('Control+A');
        await page.keyboard.type('1234');
        await page.keyboard.press('Enter');
        await page.getByTestId('pin-create').waitFor({ state: 'detached' });
        await page.getByTestId('pref-pin-on').waitFor();
        assert.equal(await page.getByTestId('pref-pin-on').getAttribute('aria-pressed'), 'true');
        assert.equal(await page.getByTestId('pref-pin-off').getAttribute('aria-pressed'), 'false');
        assert.match(await page.getByTestId('settings-saved118').innerText(), /PIN guardado en este tel.fono/);
        assert.equal(await page.getByTestId('pref-lock-now').count(), 1);
        const storedPin = await page.evaluate((key) => localStorage.getItem(key), PIN_KEY);
        assert.ok(storedPin && storedPin.trim().startsWith('{'));
        assert.equal(storedPin.includes('1234'), false, 'el PIN no se guarda en claro');
        assert.match(await page.getByTestId('pref-pin-on').ariaSnapshot(), /Con PIN/);

        // Guarda: con PIN activo, pulsar «Con PIN» no vuelve a abrir creación.
        await page.getByTestId('pref-pin-on').focus();
        await page.keyboard.press('Enter');
        await page.waitForTimeout(80);
        assert.equal(await page.getByTestId('pin-create').count(), 0);

        // «Bloquear ahora» se conecta al shell.
        await page.getByTestId('pref-lock-now').focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => (document.body.dataset.actions ?? '').split(',').includes('settings-lock'));

        // Quitar pide confirmación; cancelar conserva PIN y el foco no pierde el control.
        await page.getByTestId('pref-pin-off').focus();
        await page.keyboard.press('Enter');
        await page.getByTestId('pref-pin-remove').waitFor();
        const removeSnapshot = await page.getByRole('group', { name: 'Quitar bloqueo con PIN' }).ariaSnapshot();
        assert.match(removeSnapshot, /Quitar PIN/);
        assert.match(removeSnapshot, /Cancelar/);
        assert.equal(await page.getByTestId('pref-lock-now').count(), 1);
        await page.getByTestId('pref-pin-keep').focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-testid="pref-pin-remove"]') === null);
        assert.equal(await page.getByTestId('pref-pin-on').getAttribute('aria-pressed'), 'true');
        assert.ok(await page.evaluate((key) => localStorage.getItem(key), PIN_KEY));

        await page.getByTestId('pref-pin-off').click();
        await page.getByTestId('pref-pin-remove').waitFor();
        await page.getByTestId('pref-pin-remove').focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-testid="pref-pin-remove"]') === null);
        assert.equal(await page.getByTestId('pref-pin-off').getAttribute('aria-pressed'), 'true');
        assert.equal(await page.getByTestId('pref-pin-on').getAttribute('aria-pressed'), 'false');
        assert.equal(await page.getByTestId('pref-lock-now').count(), 0);
        assert.match(await page.getByTestId('settings-saved118').innerText(), /PIN quitado de este tel.fono/);
        assert.equal(await page.evaluate((key) => localStorage.getItem(key), PIN_KEY), null);
        assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').pin, PREFERENCES_KEY), false);
      } finally {
        await context.close();
      }
    });

    await suite.test('Contraste seis estilos en Día/Noche: tokens + colores renderizados', async () => {
      const { context, page } = await open(`?page=styles&night=0&still=1&style=corcho`);
      try {
        for (const night of [false, true]) {
          for (const [style, expected] of Object.entries(STYLES)) {
            await page.goto(origin + `/?page=styles&night=${night ? 1 : 0}&still=1&style=${style}`, { waitUntil: 'domcontentloaded' });
            await page.getByTestId('style-probe').waitFor();
            await page.waitForFunction(([wantStyle, wantNight]) =>
              document.documentElement.getAttribute('data-agenda-style') === wantStyle
              && document.documentElement.classList.contains('night') === wantNight, [style, night]);
            const measured = await page.evaluate(() => {
              const backgroundOf = (el) => {
                let current = el;
                while (current) {
                  const css = getComputedStyle(current);
                  if (css.backgroundColor && css.backgroundColor !== 'rgba(0, 0, 0, 0)') return css.backgroundColor;
                  if (css.backgroundImage && css.backgroundImage !== 'none') {
                    for (const match of css.backgroundImage.matchAll(/rgba?\(([^)]+)\)/g)) {
                      const parts = match[1].split(',').map((part) => part.trim());
                      if (parts.length < 4 || Number.parseFloat(parts[3]) > 0) return `rgb(${parts[0]}, ${parts[1]}, ${parts[2]})`;
                    }
                  }
                  current = current.parentElement;
                }
                return getComputedStyle(document.body).backgroundColor;
              };
              const sample = (selector) => {
                const el = document.querySelector(selector);
                if (!el) return null;
                return { fg: getComputedStyle(el).color, bg: backgroundOf(el) };
              };
              return {
                tokens: Object.fromEntries(['--k-ag-bg', '--k-ag-paper', '--k-ag-ink']
                  .map((name) => [name, getComputedStyle(document.documentElement).getPropertyValue(name).trim()])),
                board: sample('[data-testid="style-probe"] .agBoard'),
                order: sample('[data-testid="style-order"]'),
                texts: {
                  who: sample('.agWho strong'),
                  when: sample('.agWhen'),
                  pay: sample('.agPay b'),
                  addr: sample('.agAddr'),
                  folio: sample('.agFolio'),
                  state: sample('.agState'),
                  date: sample('.agDate'),
                },
              };
            });
            const label = `${night ? 'Noche' : 'Día'} ${style}`;
            assert.deepEqual(measured.tokens, {
              '--k-ag-bg': expected.bg,
              '--k-ag-paper': expected.paper,
              '--k-ag-ink': expected.ink,
            }, `${label}: tokens`);
            assert.ok(contrast(expected.ink, expected.paper) >= 4.5, `${label}: token tinta/papel`);
            assert.ok(contrast(expected.ink, expected.bg) >= 4.5, `${label}: token tinta/fondo`);
            assert.ok(measured.order, `${label}: orden renderizada`);
            assert.ok(measured.board, `${label}: tablero renderizado`);
            for (const [name, pair] of Object.entries(measured.texts)) {
              assert.ok(pair, `${label}: texto ${name}`);
              const ratio = contrast(pair.fg, pair.bg);
              assert.ok(ratio >= 4.5, `${label}: ${name} ${pair.fg} sobre ${pair.bg} = ${ratio.toFixed(2)}`);
            }
          }
        }
      } finally {
        await context.close();
      }
    });

    await suite.test('Reglas: estados, conflicto de rebase, guardado y cambio de sesión/taller', async () => {
      const { context, page } = await open(`?page=rules&still=1`);
      try {
        await page.getByTestId('rules-page').waitFor();
        const rulesSnapshot = await page.getByTestId('rules-page').ariaSnapshot();
        assert.match(rulesSnapshot, /heading "Reglas y precios"/);
        assert.match(rulesSnapshot, /heading "Para apartar"/);
        assert.match(rulesSnapshot, /heading "Entregas"/);
        assert.match(rulesSnapshot, /button "Guardar reglas"/);

        // Edita y simula otro teléfono: rebase conserva borrador, muestra conflicto y enfoca la elección.
        const advance = page.getByTestId('rules-advance');
        await advance.fill('60');
        await page.evaluate(() => globalThis.__macaFixture118.externalRules({ depositPercent: 70 }));
        await page.getByTestId('rules-conflict-advance').waitFor();
        assert.match(await page.getByTestId('rules-conflict-alert').innerText(), /1 cambio por elegir antes de guardar/);
        assert.equal(await page.getByTestId('rules-save').isDisabled(), true);
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'rules-conflict-advance');
        const conflictSnapshot = await page.getByTestId('rules-conflict-advance').ariaSnapshot();
        assert.match(conflictSnapshot, /El anticipo cambi. en otro tel.fono a 70 %/);
        assert.match(conflictSnapshot, /Conservar la otra/);
        assert.match(conflictSnapshot, /Usar la m.a/);
        await page.getByTestId('rules-theirs-advance').click();
        await page.waitForFunction(() => document.querySelector('[data-testid="rules-conflict-advance"]') === null);
        assert.equal(await advance.inputValue(), '70');
        await advance.fill('60');
        await page.getByTestId('rules-save').focus();
        await page.keyboard.press('Enter');
        await page.getByTestId('rules-saved').filter({ hasText: 'Reglas guardadas' }).waitFor();
        assert.equal(JSON.parse(await page.evaluate(() => document.body.dataset.rulesSaved ?? '{}')).patch.depositPercent, 60);

        // Cambio de sesión/taller: el shell cierra la pantalla y el borrador no pasa al otro ámbito.
        await advance.fill('65');
        await page.evaluate(() => globalThis.__macaFixture118.switchScope('taller-b:sesion-b'));
        await page.waitForFunction(() => document.querySelector('[data-testid="rules-advance"]')?.value === '60');
        assert.equal(await page.getByTestId('rules-conflict-alert').count(), 0);

        const errorCases = [
          ['error', 'No se pudieron guardar las reglas. Revisa tu conexión.'],
          ['conflict', 'No se guardaron las reglas. Otra persona cambió estos datos.'],
        ];
        for (const [scenario, message] of errorCases) {
          await page.goto(origin + `/?page=rules&rules=${scenario}&still=1`, { waitUntil: 'domcontentloaded' });
          await page.getByTestId('rules-page').waitFor();
          await page.getByTestId('rules-advance').fill('60');
          await page.getByTestId('rules-save').click();
          await page.getByTestId('rules-error').filter({ hasText: message }).waitFor();
          assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'rules-error');
          assert.equal(await page.evaluate(() => document.body.dataset.rulesSaved ?? ''), '');
        }
        await page.goto(origin + '/?page=rules&rules=saving&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('rules-page').waitFor();
        assert.equal(await page.getByTestId('rules-save').isDisabled(), true, 'guardando: guardar bloqueado');
        assert.equal(await page.getByTestId('rules-advance-plus').isDisabled(), true, 'guardando: pasos bloqueados');
        await page.goto(origin + '/?page=rules&readonly=1&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('rules-page').waitFor();
        assert.equal(await page.getByTestId('rules-advance').isDisabled(), true, 'solo lectura: campo bloqueado');
        assert.equal(await page.getByTestId('rules-save').isDisabled(), true, 'solo lectura: guardar bloqueado');
        assert.match(await page.getByTestId('rules-page').innerText(), /Solo lectura/);
      } finally {
        await context.close();
      }
    });

    await suite.test('Avisos: foco/teclado, vacío, errores y cambio de sesión/taller', async () => {
      const { context, page } = await open(`?page=notices&still=1&scope=taller-a:sesion-a`);
      try {
        await page.getByTestId('notices-page').waitFor();
        const snapshot = await page.getByTestId('notices-page').ariaSnapshot();
        assert.match(snapshot, /heading "Avisos"/);
        assert.match(snapshot, /button "Todo"/);
        assert.match(snapshot, /button "Pedidos"/);
        assert.equal(await page.getByTestId('notice-open').count(), 6);

        await page.getByTestId('notices-filter-pedidos').focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 2);

        // Descartar con teclado enfoca Deshacer; deshacer devuelve foco a la fila recuperada.
        const dismiss = page.locator('[aria-label="Descartar Rosa Medina"]');
        await dismiss.focus();
        await page.keyboard.press('Enter');
        await page.getByTestId('notices-undo-bar').waitFor();
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'notices-undo');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-testid="notices-undo-bar"]') === null);
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'notice-open');
        assert.match(await page.evaluate(() => document.activeElement?.textContent ?? ''), /Rosa Medina/);

        await page.getByTestId('notices-filter-all').click();
        await dismiss.focus();
        await page.keyboard.press('Enter');
        await page.getByTestId('notices-recover').waitFor();
        assert.ok(await page.evaluate(() => localStorage.getItem('fixture118:taller-a:sesion-a')));
        await page.getByTestId('notices-recover').focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 6);
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'notices-title');

        // Cambio de sesión/taller: no hereda descartes del ámbito anterior.
        await dismiss.focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 5);
        await page.evaluate(() => globalThis.__macaFixture118.switchScope('taller-b:sesion-b'));
        await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 6);
        assert.equal(await page.getByTestId('notices-recover').count(), 0);
        const lunaDismiss = page.locator('[aria-label="Descartar Ramo Luna"]');
        await lunaDismiss.focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 5);
        assert.ok(await page.evaluate(() => localStorage.getItem('fixture118:taller-b:sesion-b')));
        await page.evaluate(() => globalThis.__macaFixture118.switchScope('taller-a:sesion-a'));
        await page.waitForFunction(() => document.querySelectorAll('[data-testid="notices-page"] [data-testid="notice-open"]').length === 5);
        const visibleTitles = await page.locator('[data-testid="notice-open"]').allInnerTexts();
        assert.equal(visibleTitles.some((text) => text.includes('Rosa Medina')), false);
        assert.equal(visibleTitles.some((text) => text.includes('Ramo Luna')), true);

        await page.goto(origin + '/?page=notices&notices=empty&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('notices-empty').waitFor();
        const emptySnapshot = await page.getByTestId('notices-page').ariaSnapshot();
        assert.match(emptySnapshot, /Est.s al d.a\. La agenda sigue disponible/);
        assert.match(emptySnapshot, /button "Ir a Agenda"/);
        await page.getByTestId('notices-agenda').focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => (document.body.dataset.actions ?? '').split(',').includes('notices-agenda'));

        await page.goto(origin + '/?page=notices&notices=errors&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('notices-page').waitFor();
        await page.locator('[aria-label="Descartar Rosa Medina"]').click();
        await page.locator('[data-testid="notices-status"]').filter({ hasText: 'No se pudo guardar el descarte' }).waitFor();
        assert.equal(await page.getByTestId('notice-open').count(), 6);
        await page.getByTestId('notices-undo').click();
        await page.locator('[data-testid="notices-status"]').filter({ hasText: 'No se pudo deshacer' }).waitFor();
        await page.getByTestId('notices-recover').click();
        await page.locator('[data-testid="notices-status"]').filter({ hasText: 'No se pudieron recuperar' }).waitFor();
      } finally {
        await context.close();
      }
    });

    await suite.test('Limpieza: carga, error/reintento, pausa, inválida y respuesta obsoleta al cambiar sesión/taller', async () => {
      const { context, page } = await open('?page=settings&cleanup=loading&still=1');
      try {
        await page.getByTestId('cleanup-loading').waitFor();
        assert.match(await page.getByTestId('cleanup-loading').ariaSnapshot(), /Cargando estado de limpieza/);
        assert.equal(await page.getByTestId('cleanup-enable').count(), 0);
        await page.evaluate(() => globalThis.__macaFixture118.resolveCleanup());
        await page.getByTestId('cleanup-status').filter({ hasText: 'apagada' }).waitFor();

        await page.goto(origin + '/?page=settings&cleanup=error&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('cleanup-error').waitFor();
        assert.match(await page.getByTestId('cleanup-error').innerText(), /Sin conexión\. Revisa tu internet/);
        await page.getByTestId('cleanup-retry').focus();
        await page.keyboard.press('Enter');
        await page.getByTestId('cleanup-status').filter({ hasText: 'apagada' }).waitFor();
        assert.equal(await page.getByTestId('cleanup-error').count(), 0);

        await page.goto(origin + '/?page=settings&cleanup=paused&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('cleanup-status').filter({ hasText: 'en pausa por despliegue' }).waitFor();
        assert.equal(await page.getByTestId('cleanup-enable').count(), 0);
        assert.equal(await page.getByTestId('cleanup-disable').count(), 0);
        assert.equal(await page.getByTestId('cleanup-enable-confirm').count(), 0);
        assert.match(await page.getByTestId('cleanup-archive').innerText(), /7 d.as/);
        assert.match(await page.getByTestId('cleanup-status').ariaSnapshot(), /en pausa por despliegue/);

        await page.goto(origin + '/?page=settings&cleanup=requires_confirmation&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('cleanup-status').filter({ hasText: 'requiere confirmar de nuevo' }).waitFor();
        assert.equal(await page.getByTestId('cleanup-enable-confirm').count(), 0);
        assert.match(await page.getByTestId('cleanup-enable').innerText(), /Activar purga a 30 d.as/);

        await page.goto(origin + '/?page=settings&cleanup=invalid&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('cleanup-status').filter({ hasText: /no es v.lida/ }).waitFor();
        assert.match(await page.getByTestId('cleanup-enable').innerText(), /Restablecer y activar purga/);
        await page.getByTestId('cleanup-enable').click();
        await page.getByTestId('cleanup-enable-confirm').waitFor();
        await page.getByTestId('cleanup-cancel').click();
        assert.equal(await page.getByTestId('cleanup-enable-confirm').count(), 0);

        await page.goto(origin + '/?page=settings&readonly=1&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('cleanup118-readonly').waitFor();
        assert.match(await page.getByTestId('cleanup118-readonly').innerText(), /no se borra nada/i);
        assert.equal(await page.getByTestId('cleanup-enable').count(), 0);

        // Respuesta lenta del ámbito A no pisa el estado ya leído del ámbito B.
        await page.goto(origin + '/?page=settings&cleanup=loading&scopeB=active&still=1', { waitUntil: 'domcontentloaded' });
        await page.getByTestId('cleanup-loading').waitFor();
        await page.evaluate(() => globalThis.__macaFixture118.switchScope('taller-b:sesion-b'));
        await page.getByTestId('cleanup-status').filter({ hasText: 'Purga automática activa' }).waitFor();
        await page.evaluate(() => globalThis.__macaFixture118.resolveCleanup());
        await page.waitForTimeout(120);
        assert.match(await page.getByTestId('cleanup-status').innerText(), /Purga automática activa/);
        assert.equal(await page.getByTestId('cleanup-status').filter({ hasText: 'apagada' }).count(), 0);
      } finally {
        await context.close();
      }
    });

    assert.deepEqual(errors, [], `errores de consola/externos:\n${errors.join('\n')}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await new Promise((done) => { try { server.close(() => done()); server.closeAllConnections?.(); } catch { done(); } });
    await rm(dir, { recursive: true, force: true });
  }
});
