// Parte «ajustes» de capturar-aspecto.mjs: cada fila de Ajustes y cada subnivel que se alcanza desde ella (fixture, D-031).
// Recorre los botones de cada pantalla, salvo los que borran, quitan o cierran sesión, y toma una captura de cada uno.
import { pasos } from './capturar-aspecto-pasos.mjs';

export default async function ajustes(env) {
  const { tab, failures, current, missing, settle } = env;
  const { go, cap, fresh, back } = pasos(env, 'ajustes', 400);
  const skip = /^(Regresar|Volver|Borrar|Quitar|Eliminar|Cerrar sesión|Restaurar|Descartar|Guardar|Entrar|Cancelar|Anular|Sí,|Confirmar|Liquidar|Deshacer|Entendido|Mañana|Tarde|Noche|Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo|Zona |Agregar|Mostrar|Seleccionar|Ana |Carla |Berta |Dora |Rechazar|Aprobar|Copiar|Calcular)/;
  const slug = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36);
  const rows = ['Precios y descuentos', 'Reglas de tus cotizaciones', 'Preferencias', 'Cuenta', 'Guardado y avisos', 'Ayuda'];
  const labelsOf = (page) => page.evaluate(() => [...document.querySelectorAll('[role=button],button')].filter((e) => e.getClientRects().length && e.closest('[role=tablist]') === null)
    .map((e) => (e.getAttribute('aria-label') || e.textContent || '').trim()).filter(Boolean));
  const root = async (page) => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await page.keyboard.press('Escape');
      if (await page.getByRole('button', { name: /^Precios y descuentos/ }).first().isVisible()) return;
      await page.evaluate(() => globalThis.backFixture());
      await settle(page);
    }
    await tab(page, 'Ajustes');
  };
  const page = await fresh('?presupuesto&cuenta=admin&turnos');
  await tab(page, 'Ajustes');
  await cap(page, '0-ajustes', 'Ajustes: la lista de secciones');
  for (const row of rows) {
    await root(page);
    await cap(page, `${slug(row)}`, `Ajustes › ${row}`, () => go(page, new RegExp('^' + row.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 800));
    const labels = [...new Set(await labelsOf(page))].filter((label) => !skip.test(label)).slice(0, 12);
    for (const label of labels) {
      await root(page);
      try {
        await page.getByRole('button', { name: new RegExp('^' + row.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first().click();
        await page.waitForTimeout(500);
      } catch { continue; }
      await cap(page, `${slug(row)}-${slug(label)}`, `Ajustes › ${row} › ${label.slice(0, 60)}`, async () => {
        await page.getByRole('button', { name: label, exact: true }).first().click();
        await page.waitForTimeout(800);
      });
      // Un nivel más: lo que se abre desde ese subnivel.
      const deeper = [...new Set(await labelsOf(page))].filter((text) => !skip.test(text) && !labels.includes(text)).slice(0, 5);
      for (const inner of deeper) {
        await cap(page, `${slug(row)}-${slug(label)}-${slug(inner)}`, `Ajustes › ${row} › ${label.slice(0, 40)} › ${inner.slice(0, 50)}`, async () => {
          await page.getByRole('button', { name: inner, exact: true }).first().click();
          await page.waitForTimeout(800);
        });
        await page.keyboard.press('Escape');
        await page.evaluate(() => globalThis.backFixture());
        await settle(page);
      }
    }
  }
  await root(page);
  await cap(page, 'preferencias-maxima-seguridad', 'Ajustes › Preferencias › «Máxima seguridad» (hoja de la clave)', async () => {
    await go(page, /^Preferencias/, 700);
    await go(page, /^Máxima seguridad/, 900);
  });
  // Subniveles que el recorrido automático no reabre bien: se abren a mano, cada uno desde una pantalla nueva.
  const deep = async (query, open, steps) => {
    const next = await fresh(query);
    try {
      await tab(next, 'Ajustes');
      await open(next);
      for (const [label, description, act] of steps) await cap(next, label, description, () => act(next));
    } finally { await next.context().close(); }
  };
  const esc = (p) => p.keyboard.press('Escape');
  await deep('?presupuesto', (p) => go(p, /^Precios y descuentos/, 700), [
    ['precios-fila-69', 'Precios: una fila elegida con su regla', (p) => go(p, /^Seleccionar Al 69/)],
    ['precios-agregar', 'Precios: «Agregar precio»', (p) => go(p, 'Agregar precio')],
    ['precios-calcular', 'Precios: «Calcular porcentaje»', async (p) => { await go(p, 'Descartar cambios').catch(() => undefined); await go(p, 'Calcular porcentaje'); }],
    ['precios-calcular-agregar', 'Precios: el resultado de calcular, «Agregar …»', (p) => go(p, /^Agregar .Al/)],
  ]);
  await deep('?turnos', async (p) => { await go(p, /^Reglas de tus cotizaciones/, 700); await go(p, /^Días y horas de envío/, 700); }, [
    ['turnos-martes', 'Días y horas de envío: el martes', (p) => go(p, /^Martes/)],
    ['turnos-sabado', 'Días y horas de envío: el sábado', async (p) => { await esc(p); await go(p, /^Sábado/); }],
    ['turnos-domingo', 'Días y horas de envío: el domingo', async (p) => { await esc(p); await go(p, /^Domingo/); }],
    ['turnos-lunes', 'Días y horas de envío: el lunes, con sus turnos', async (p) => { await esc(p); await go(p, /^Lunes/); }],
  ]);
  await deep('?turnos', async (p) => { await go(p, /^Reglas de tus cotizaciones/, 700); await go(p, /^Días y horas de envío/, 700); await go(p, /^Lunes/, 700); }, [
    ['turnos-copiar', 'Un día de envío: «Copiar a otros días»', (p) => go(p, /^Copiar a otros días/)],
  ]);
  await deep('?turnos', async (p) => { await go(p, /^Reglas de tus cotizaciones/, 700); await go(p, /^Días y horas de envío/, 700); await go(p, /^Lunes/, 700); }, [
    ['turnos-agregar', 'Un día de envío: «Agregar turno»', (p) => go(p, /^Agregar turno/)],
  ]);
  await deep('?turnos', async (p) => { await go(p, /^Reglas de tus cotizaciones/, 700); await go(p, /^Zonas de envío/, 700); }, [
    ['zonas-norte', 'Zonas de envío: una zona', (p) => go(p, /^Zona Norte/)],
    ['zonas-agregar', 'Zonas de envío: «Agregar zona»', async (p) => { await esc(p); await go(p, /^Agregar zona/); }],
  ]);
  await deep('?presupuesto&cuenta=admin', (p) => go(p, /^Cuenta/, 900), [
    ['cuenta-cambiar-contrasena', 'Cuenta: «Cambiar contraseña»', (p) => go(p, 'Cambiar contraseña')],
    ['cuenta-contrasena-mostrar', 'Cuenta: contraseña nueva a la vista', (p) => go(p, /^Mostrar/)],
  ]);
  await deep('?presupuesto&cuenta=admin', async (p) => { await go(p, /^Cuenta/, 900); await go(p, /^Personas del taller/, 900); }, [
    ['personas-ana', 'Personas del taller: una administradora', (p) => go(p, /^Ana Ficticia/)],
    ['personas-berta', 'Personas del taller: una colaboradora', async (p) => { await esc(p); await go(p, /^Berta Ficticia/); }],
    ['personas-dora', 'Personas del taller: una solicitud pendiente', async (p) => { await esc(p); await go(p, /^Dora Ficticia/); }],
  ]);
  await deep('?presupuesto&tutorial', async (p) => { await go(p, /^Ayuda/, 700); await go(p, 'Cómo sale el precio', 800); }, [
    ['ayuda-precio-seleccion', 'Ayuda › Cómo sale el precio: se toca un precio', (p) => go(p, /^Seleccionar /)],
    ['ayuda-precio-entendido', 'Ayuda › Cómo sale el precio: «Entendido»', async (p) => { await p.getByRole('slider').first().focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); await go(p, 'Entendido'); }],
  ]);
  await page.context().close();
  missing.push('- «Hola de nuevo» (pantalla de clave): solo existe tras activar «Máxima seguridad» con una clave; no se capturó.');
}
