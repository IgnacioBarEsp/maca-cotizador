// Parte «completar» de capturar-aspecto.mjs: carga real, búsquedas sin resultados, hoja de calcular porcentaje, tutorial de Precios
// y los cuadros de movimiento con «Reducir movimiento» apagado (fixture, D-031).
import { pasos } from './capturar-aspecto-pasos.mjs';

export default async function completar(env) {
  const { browser, shot, frame, attempt, serveRouteFixture, realWeb, phone, tab, missing, failures, current } = env;
  const { go, cap, fresh } = pasos(env, 'completar', 500);

  // Carga real: el almacenamiento tarda en abrir y la app dice «Abriendo MACA…».
  await attempt('28', async () => {
    const server = await serveRouteFixture(await realWeb());
    const context = await browser.newContext({ viewport: phone, colorScheme: 'light', hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await context.addInitScript(() => {
      const descriptor = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess');
      Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get: descriptor.get,
        set(handler) { descriptor.set.call(this, handler && (this instanceof IDBOpenDBRequest ? function delayed(event) { setTimeout(() => handler.call(this, event), 5000); } : handler)); } });
    });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForTimeout(2500);
    const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await frame(page, '28-carga-almacenamiento-lento', 'Arranque con el almacenamiento tardando 5 s: lo que se ve mientras abre');
    if (!/Abriendo MACA/.test(text)) failures.push(`${current.part}/28: no apareció «Abriendo MACA…» (se ve: ${text.slice(0, 60)})`);
    await context.close();
    server.close();
  });

  // Búsquedas sin resultados.
  let page = await fresh();
  await cap(page, 'busqueda-catalogo', 'Catálogo: búsqueda sin resultados', async () => { await tab(page, 'Catálogo'); await page.getByLabel('Buscar ramo, flor o insumo', { exact: true }).fill('zzzz'); });
  await tab(page, 'Clientes');
  await cap(page, 'busqueda-clientas', 'Clientas: búsqueda sin resultados, con la fila «+» de lo buscado', () => page.getByRole('searchbox', { name: 'Buscar por nombre o teléfono' }).or(page.getByRole('textbox', { name: 'Buscar por nombre o teléfono' })).first().fill('zzzz'));
  await tab(page, 'Pedidos');
  await cap(page, 'busqueda-pedidos', 'Pedidos: búsqueda sin resultados', () => page.getByRole('searchbox').or(page.getByRole('textbox')).first().fill('zzzz'));
  await page.context().close();

  // Hoja de calcular porcentaje y tutorial de Precios.
  page = await fresh('?presupuesto&tutorial');
  await tab(page, 'Ajustes');
  await go(page, /^Precios y descuentos/, 800);
  await cap(page, 'precios-tutorial-entrada', 'Precios: al entrar, sin aviso (el tutorial espera a que se toque un precio)');
  await cap(page, 'precios-tutorial-linea', 'Precios: al tocar un precio, la línea del tutorial con «Entendido»', () => go(page, /^Seleccionar /));
  await cap(page, 'precios-tutorial-entendido', 'Precios: después de «Entendido»', async () => { await page.getByRole('slider').first().focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500); await go(page, 'Entendido'); });
  await cap(page, 'precios-calcular', 'Precios: la hoja «Calcular porcentaje»', () => go(page, 'Calcular porcentaje'));
  await page.context().close();

  // Movimiento: «Reducir movimiento» apagado, tres cuadros por interacción.
  // El reloj de la página se controla con Playwright: cada cuadro avanza un tiempo exacto del movimiento (rAF y temporizadores).
  const live = async (query = '?presupuesto') => {
    const context = await browser.newContext({ viewport: phone, colorScheme: 'light', reducedMotion: 'no-preference', hasTouch: true, isMobile: true });
    await context.route(/^https?:/, (route) => route.request().url().startsWith(`http://127.0.0.1:${env.server.address().port}/`) ? route.continue() : route.abort());
    const p = await context.newPage();
    p.setDefaultTimeout(15_000);
    await p.clock.install({ time: new Date('2026-11-30T18:00:00Z') });
    await p.goto(`http://127.0.0.1:${env.server.address().port}/${query}`);
    await p.getByRole('tab', { name: 'Cotizar', exact: true }).waitFor({ timeout: 40_000 });
    return p;
  };
  const frames = async (p, name, label, trigger) => {
    try {
      await p.clock.pauseAt(new Date((await p.evaluate(() => Date.now())) + 50));
      await trigger();
      await p.clock.runFor(30);
      await frame(p, `${name}-1-inicio`, `${label}: cuadro al inicio (30 ms)`);
      await p.clock.runFor(120);
      await frame(p, `${name}-2-mitad`, `${label}: cuadro a la mitad (150 ms)`);
      await p.clock.runFor(1200);
      await frame(p, `${name}-3-final`, `${label}: cuadro al final (1,35 s)`);
    } catch (error) { failures.push(`${current.part}/${name}: ${String(error.message).split('\n')[0].slice(0, 100)}`); }
    await p.clock.resume().catch(() => undefined);
  };
  page = await live();
  await tab(page, 'Clientes');
  await frames(page, '60-mov-abrir-hoja', 'Abrir la hoja «Agregar clienta»', () => go(page, 'Agregar clienta', 0));
  await page.keyboard.press('Escape');
  await tab(page, 'Pedidos');
  await go(page, /^Ver pedido D1-0002, /, 900);
  await frames(page, '63-mov-marcar-entregado', 'Marcar entregado: se abre la hoja de entrega', () => go(page, /^Marcar entreg/, 0));
  await frames(page, '64-mov-entregar-con-saldo', 'Entregar con saldo pendiente: el pedido pasa a entregado', async () => { await page.getByRole('textbox', { name: /^Quién recibió/ }).first().fill('Destinataria ficticia'); await go(page, /^Entregar con saldo pendiente/, 0); });
  await page.context().close();
  page = await live('?presupuesto&tutorial');
  await go(page, /^Precios y descuentos/, 900).catch(() => undefined);
  await go(page, /^Seleccionar /, 700).catch(() => undefined);
  await page.getByRole('slider').first().focus().catch(() => undefined);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(500);
  await frames(page, '66-mov-celebracion', 'Celebración al terminar el tutorial de Precios (barrido y moño)', () => go(page, 'Entendido', 0));
  await page.context().close();
  missing.push('- Estado de carga de pantalla con esqueleto: no existe; lo único que se ve mientras abre es «Abriendo MACA…» (28).');
}
