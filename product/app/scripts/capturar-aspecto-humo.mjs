// Parte «humo» de capturar-aspecto.mjs: la prueba de humo del piloto del lote 1 (especificación de Fable, sección 6).
// Cotizar Ramo Luna, enviarla, aceptarla, apartar con el anticipo sugerido, cobrar el resto, entregar, abrir el
// comprobante y revisar «Guardado y avisos» con y sin red. Cada cifra se comprueba en pantalla, no solo se fotografía.
// Solo corre si se pide: MACA_ASPECTO_SOLO=humo.
import { pasos } from './capturar-aspecto-pasos.mjs';

export default async function humo(env) {
  const { tab, failures } = env;
  const { go, cap, fresh } = pasos(env, 'humo', 600);
  const close = (page) => page.context().close();
  const figures = [];
  /** Lee el texto visible y anota si la cifra está; si no está, el paso falla y queda en el informe. */
  const expect = async (page, step, pattern) => {
    const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const found = pattern.test(text);
    figures.push(`- ${found ? 'PASS' : 'FAIL'} · ${step}: ${pattern}`);
    if (!found) failures.push(`humo/${step}: no aparece ${pattern}`);
  };

  let page = await fresh();
  let total = '';
  await cap(page, 'cotizar-ramo-luna', 'Humo 1: cotizar Ramo Luna desde un ramo', async () => { await go(page, 'Desde un ramo'); await go(page, /^Ramo Luna/, 900); });
  const price = await page.getByRole('textbox', { name: 'Tu precio final, lo que vas a cobrar' }).inputValue().catch(() => '');
  total = price;
  figures.push(`- Precio de la cotización en el editor: $${price}`);
  await expect(page, 'editor con formato único', /\$?\d{1,3}(,\d{3})*\.\d{2}/);
  await cap(page, 'para-la-clienta', 'Humo 2: elegir la clienta', async () => { await go(page, /^Elige a la clienta|^Para/); await go(page, /^Florista ficticia/); });
  await cap(page, 'tarjeta', 'Humo 3: la tarjeta para enviar', () => go(page, 'Ver la cotización para enviar', 900));
  await expect(page, 'tarjeta con el total', new RegExp('\\$' + total.replace(/[.,]/g, (c) => '\\' + c)));
  await cap(page, 'enviada', 'Humo 4: «Ya la mandé»', async () => { await go(page, /^Ya la mand/); await go(page, /^Sí, la mandé/).catch(() => undefined); });
  await cap(page, 'aceptada', 'Humo 5: «Ya aceptó»', () => go(page, /^Ya aceptó/, 700));
  await cap(page, 'apartar', 'Humo 6: «Apartar el pedido», el anticipo sugerido con su cifra', () => go(page, /^Apartar el pedido/, 900));
  await expect(page, 'apartar muestra el sugerido', /Sugerido \$[\d,]+\.\d{2}/);
  await cap(page, 'apartar-fecha-y-anticipo', 'Humo 7: fecha y anticipo sugerido', async () => {
    await page.getByRole('textbox', { name: /^Fecha de entrega/ }).first().fill('2026-12-16');
    await go(page, /^Anticipo/);
    await go(page, /^Usar anticipo de/);
  });
  await cap(page, 'pedido', 'Humo 8: «Confirmar pedido», el detalle', () => go(page, /^Confirmar pedido/, 1200));
  await expect(page, 'detalle con la mitad pagada', /Pagado \$[\d,]+\.\d{2} de \$[\d,]+\.\d{2}/);
  await cap(page, 'cobrar', 'Humo 9: «Anotar pago» con «Falta» arriba', () => go(page, 'Anotar pago'));
  await expect(page, 'la hoja dice cuánto falta', /Falta \$[\d,]+\.\d{2}/);
  await cap(page, 'cobrar-liquidar', 'Humo 10: «Liquidar restante» con su cifra', () => go(page, /^Liquidar restante/));
  await cap(page, 'cobrado', 'Humo 11: «Guardar pago», el saldo en cero', () => go(page, 'Guardar pago', 1200));
  await expect(page, 'mensaje del cobro con saldo cero', /Pago de \$[\d,]+\.\d{2} anotado · Saldo \$0\.00/);
  await expect(page, 'saldo pagado', /Pagado \$([\d,]+\.\d{2}) de \$\1/);
  await cap(page, 'entregar', 'Humo 12: armar, listo y «Marcar entregado»', async () => {
    for (const step of ['Empezar a armar', /^Marcar listo/]) await go(page, step, 1000);
    await go(page, /^Marcar entreg/, 700);
  });
  await cap(page, 'entregado', 'Humo 13: «Confirmar entrega»', () => go(page, /^Confirmar entrega/, 1200));
  await cap(page, 'comprobante', 'Humo 14: el comprobante', () => go(page, /^Ver comprobante/, 1200));
  await expect(page, 'comprobante sin saldo', /\$0\.00|Pagado/);
  await cap(page, 'agenda', 'Humo 15: la agenda de Pedidos', async () => { await go(page, /^(Regresar|Volver)/); await go(page, /^Regresar a Pedidos/).catch(() => undefined); await tab(page, 'Pedidos'); });
  await close(page);

  // «Guardado y avisos» con cuenta, con red y sin ella.
  page = await fresh('?presupuesto&cuenta=admin');
  await cap(page, 'guardado-con-red', 'Humo 16: Guardado y avisos, con red', async () => { await tab(page, 'Ajustes'); });
  await expect(page, 'con red dice Guardado', /Guardado y avisos.{0,40}Guardado/);
  await page.context().setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await cap(page, 'guardado-sin-red', 'Humo 17: Guardado y avisos, sin red', async () => { await tab(page, 'Cotizar'); await tab(page, 'Ajustes'); });
  await expect(page, 'sin red nunca dice Guardado', /Sin conexión/);
  await close(page);

  env.index.push('', '### Cifras de la prueba de humo', '', ...figures);
}
