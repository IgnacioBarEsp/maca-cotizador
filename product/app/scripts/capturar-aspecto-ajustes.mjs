// Parte «ajustes» de capturar-aspecto.mjs: cada fila de Ajustes y cada subnivel que se alcanza desde ella (fixture, D-031).
// Recorre los botones de cada pantalla, salvo los que borran, quitan o cierran sesión, y toma una captura de cada uno.
import { pasos } from './capturar-aspecto-pasos.mjs';

export default async function ajustes(env) {
  const { tab, failures, current, missing, settle } = env;
  const { go, cap, fresh, back } = pasos(env, 'ajustes', 400);
  const skip = /^(Regresar|Volver|Borrar|Quitar|Eliminar|Cerrar sesión|Restaurar|Descartar|Guardar|Entrar|Cancelar|Anular|Sí,|Confirmar|Liquidar|Deshacer|Entendido)/;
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
  await page.context().close();
  missing.push('- «Hola de nuevo» (pantalla de clave): solo existe tras activar «Máxima seguridad» con una clave; no se capturó.');
}
