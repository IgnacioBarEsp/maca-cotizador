// Parte «humo» de capturar-aspecto.mjs: la prueba de humo del piloto del lote 1 (especificación de Fable, sección 6).
// Cotizar Ramo Luna, enviarla, aceptarla, apartar con el anticipo sugerido, cobrar el resto, entregar, abrir el
// comprobante y revisar «Guardado y avisos» con y sin red. Cada cifra se comprueba en pantalla, no solo se fotografía.
// Solo corre si se pide: MACA_ASPECTO_SOLO=humo.
import { pasos } from './capturar-aspecto-pasos.mjs';

export default async function humo(env) {
  const { tab, failures } = env;
  const { go, cap, fresh } = pasos(env, 'humo', 600);
  const close = (page) => page.context().close();
  /** Sale de hojas y detalles hasta que se ve la barra inferior, y toca la pestaña: sin reiniciar la sesión. */
  const dock = async (page, name) => {
    for (let step = 0; step < 4 && !(await page.getByRole('tab', { name, exact: true }).isVisible().catch(() => false)); step += 1) {
      // Primero lo que está encima (la hoja), después el regreso del detalle.
      for (const name of [/^Volver al pedido$/, /^Regresar a Pedido$/, /^Regresar a Pedidos$/, /^Regresar/]) {
        const back = page.getByRole('button', { name }).filter({ visible: true }).last();
        if (await back.count()) { await back.click({ timeout: 3000 }).catch(() => undefined); break; }
      }
      await page.waitForTimeout(400);
    }
    await tab(page, name);
  };
  const figures = [];
  // Astra R2 (Q): MACA_HUMO_FALSO=1 espera un centavo de más en el cobro, para demostrar que una cifra falsa hace fallar la corrida.
  const falso = process.env.MACA_HUMO_FALSO === '1' ? 1 : 0;
  /** Lee el texto visible y anota si la cifra está; si no está, el paso falla y queda en el informe. */
  /** Astra R2, 14: an assertion reads only the text it is about (a sheet, a row, a notice), never the whole page. */
  const exactly = (step, actual, wanted) => {
    const found = actual === wanted;
    figures.push(`- ${found ? 'PASS' : 'FAIL'} · ${step}: «${actual}»${found ? '' : ` (se esperaba «${wanted}»)`}`);
    if (!found) failures.push(`humo/${step}: «${actual}» en vez de «${wanted}»`);
  };
  const expect = async (page, step, pattern) => {
    const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const found = pattern.test(text);
    figures.push(`- ${found ? 'PASS' : 'FAIL'} · ${step}: ${pattern}`);
    if (!found) failures.push(`humo/${step}: no aparece ${pattern}`);
  };

  // Lote 1, veredicto de Fable: toda la prueba va con la cuenta de Ana Ficticia, como el piloto, para que el pedido y
  // «Guardado y avisos» hablen de la misma sesión.
  let page = await fresh('?presupuesto&cuenta=admin');
  let total = '';
  await cap(page, 'cotizar-ramo-luna', 'Humo 1: cotizar Ramo Luna desde un ramo', async () => { await go(page, 'Desde un ramo'); await go(page, /^Ramo Luna/, 900); });
  const price = await page.getByRole('textbox', { name: 'Tu precio final, lo que vas a cobrar' }).inputValue().catch(() => '');
  total = price;
  const cents = Math.round(Number(total.replace(/,/g, '')) * 100);
  const money = (value) => '$' + (value / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const exact = (value) => money(value).replace(/[$.,]/g, (c) => '\\' + c);
  const half = Math.round(cents / 2); // El anticipo de la fixture es 50 %.
  figures.push(`- Total ${money(cents)}, anticipo sugerido ${money(half)}, resto ${money(cents - half)}`);
  figures.push(`- Precio de la cotización en el editor: $${price}`);
  await expect(page, 'editor con formato único', /\$?\d{1,3}(,\d{3})*\.\d{2}/);
  await cap(page, 'para-la-clienta', 'Humo 2: elegir la clienta', async () => { await go(page, /^Elige a la clienta|^Para/); await go(page, /^Florista ficticia/); });
  await cap(page, 'tarjeta', 'Humo 3: la tarjeta para enviar', () => go(page, 'Ver la cotización para enviar', 900));
  await expect(page, 'tarjeta con el total', new RegExp('\\$' + total.replace(/[.,]/g, (c) => '\\' + c)));
  await cap(page, 'enviada', 'Humo 4: «Ya la mandé»', async () => { await go(page, /^Ya la mand/); await go(page, /^Sí, la mandé/).catch(() => undefined); });
  await cap(page, 'aceptada', 'Humo 5: «Ya aceptó»', () => go(page, /^Ya aceptó/, 700));
  await cap(page, 'apartar', 'Humo 6: «Apartar el pedido», el anticipo sugerido con su cifra', () => go(page, /^Apartar el pedido/, 900));
  await expect(page, 'apartar sugiere exactamente la mitad', new RegExp('Sugerido ' + exact(half)));
  await cap(page, 'apartar-fecha-y-anticipo', 'Humo 7: fecha y anticipo sugerido', async () => {
    await page.getByRole('textbox', { name: /^Fecha de entrega/ }).first().fill('2026-12-16');
    await go(page, /^Anticipo/);
    await go(page, /^Usar anticipo de/);
  });
  await cap(page, 'pedido', 'Humo 8: «Confirmar pedido», el detalle', () => go(page, /^Confirmar pedido/, 1200));
  await expect(page, 'detalle: folio y la mitad pagada', new RegExp('D1-0001[\\s\\S]*Pagado ' + exact(half) + ' de ' + exact(cents)));
  await cap(page, 'cobrar', 'Humo 9: «Anotar pago» con «Falta» arriba', () => go(page, 'Anotar pago'));
  await expect(page, 'la hoja dice cuánto falta', new RegExp('Falta ' + exact(cents - half)));
  await expect(page, 'con el anticipo cubierto no se ofrece otro', /^(?![\s\S]*(Anticipo sugerido|Completar anticipo))/);
  await cap(page, 'cobrar-liquidar', 'Humo 10: «Liquidar restante» con su cifra', () => go(page, /^Liquidar restante/));
  // R2 de Fable, punto 5: doble toque y Enter repetido mientras dice «Registrando…» anotan un solo pago.
  await cap(page, 'cobrado', 'Humo 11: «Guardar pago» con doble toque y Enter repetido, el saldo en cero', async () => {
    const save = page.getByRole('button', { name: 'Guardar pago' }).filter({ visible: true }).last();
    await save.focus();
    await save.dblclick();
    await page.keyboard.press('Enter').catch(() => undefined);
    await page.keyboard.press('Enter').catch(() => undefined);
    await page.waitForTimeout(1200);
  });
  exactly('mensaje del cobro con saldo cero', await page.getByText(/^Pago de .* anotado/).first().innerText().catch(() => ''),
    `Pago de ${money(cents - half + falso)} anotado · Saldo $0.00`);
  await expect(page, 'saldo pagado', new RegExp('Saldo \\$0\\.00 Pagado ' + exact(cents) + ' de ' + exact(cents)));
  await expect(page, 'con red, el cobro ya está en la cuenta', /^(?![\s\S]*Por guardar en tu cuenta)/);
  await expect(page, 'el pago que anotó ella dice «tú»', /Lo anotaste tú/);
  await cap(page, 'historial', 'Humo 12: el historial con los dos pagos', () => go(page, 'Ver pagos'));
  {
    const live = await page.getByRole('button', { name: 'Anular pago' }).filter({ visible: true }).count();
    figures.push(`- ${live === 2 ? 'PASS' : 'FAIL'} · doble toque y Enter: ${live} pagos en el historial (se esperan 2, anticipo y resto)`);
    if (live !== 2) failures.push(`humo/doble-toque: ${live} pagos en el historial`);
  }
  {
    // Solo las filas del historial de la hoja: «Efectivo · $390.00», una por pago.
    const sheet = await page.getByText('Historial de pagos').locator('xpath=ancestor::*[.//*[text()="Volver al pedido"]][1]').innerText().catch(() => '');
    const rows = [...sheet.split('Historial de pagos').pop().matchAll(/^[A-Za-zÁÉÍÓÚáéíóúñ ]+ · (\$[\d,]+\.\d{2})$/gm)].map((match) => match[1]).sort();
    exactly('historial: anticipo y resto, nada más', rows.join(' + '), [money(half), money(cents - half)].sort().join(' + '));
  }

  // Guardado y avisos con la vista abierta: con red dice «Guardado»; al perder la red cambia sin salir de la pantalla.
  await cap(page, 'guardado-con-red', 'Humo 13: Guardado y avisos con red, después de cobrar', async () => { await dock(page, 'Ajustes'); await go(page, /^Guardado y avisos/); });
  await expect(page, 'con red dice Guardado y nada pendiente', /Guardado y avisos\s+Guardado( · |\s)[\s\S]*No hay nada pendiente/);
  const timeBefore = ((await page.locator('body').innerText()).match(/Guardado · ([^\n]+)/) ?? [])[1] ?? '';
  await expect(page, 'con red no dice Sin conexión', /^(?![\s\S]*(Sin conexión|solo aquí|Comprobando))/);
  await page.context().setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await cap(page, 'sin-red-vista-abierta', 'Humo 14: se va la red con la vista abierta', () => page.waitForTimeout(500));
  // Fable (Major 6): sin red y sin nada por enviar dice «Sin conexión» a secas, nunca «Guardado», y la línea explica qué pasa.
  if (/Guardado y avisos\s+Guardado\b/.test(await page.locator('body').innerText())) throw new Error('sin red todavía dice «Guardado»');
  await expect(page, 'sin red, la vista abierta lo dice abajo',
    /Guardado y avisos\s+Sin conexión\s[\s\S]*Todo lo anterior ya está en la cuenta\. Lo nuevo se guardará en este teléfono hasta que vuelva la red\./);

  // Sin red: armar, listo y entregar quedan solo en este teléfono.
  await cap(page, 'agenda', 'Humo 15: la agenda, Próximos, con el pedido cobrado', async () => {
    await dock(page, 'Pedidos'); await go(page, /^Filtrar pedidos/); await go(page, /^Próximos/, 700);
  });
  // R2 de Fable, punto 2: la fixture ya trae una Ramo Luna aceptada a $750.00 (settings-routes.tsx, «presupuesto»); la de
  // esta prueba ya tiene pedido, así que queda una sola sin pedido.
  await expect(page, 'una sola aceptada sin pedido, la de la fixture', /1 cotización aceptada sin pedido/);
  {
    const row = await page.getByRole('button', { name: /^Ver pedido D1-0001, / }).first().getAttribute('aria-label').catch(() => '');
    exactly('agenda: la fila de D1-0001 dice Pagado', /, Pagado$/.test(row ?? '') ? 'Pagado' : row ?? '', 'Pagado');
  }
  {
    const card = await page.getByRole('button', { name: /^Ver pedido D1-0001/ }).count();
    figures.push(`- ${card ? 'PASS' : 'FAIL'} · agenda: la tarjeta se llama «Ver pedido D1-0001»`);
    if (!card) failures.push('humo/agenda: falta la tarjeta D1-0001');
  }
  await cap(page, 'entregar', 'Humo 16: sin red, armar, listo y «Marcar entregado»', async () => {
    await go(page, /^Ver pedido D1-0001/, 900);
    for (const step of ['Empezar a armar', /^Marcar listo/]) await go(page, step, 1000);
    await go(page, /^Marcar entreg/, 700);
  });
  await cap(page, 'entregado', 'Humo 17: «Confirmar entrega» sin red', () => go(page, /^Confirmar entrega/, 1200));
  // «Por guardar en tu cuenta» marca solo el pedido que nunca llegó a la cuenta (seq 0); este ya llegó al cobrar con red,
  // así que lo que falta enviar lo cuenta Ajustes (Humo 19), no el detalle.
  await expect(page, 'la entrega que hizo ella dice «tú»', /Lo cambiaste tú/);
  await cap(page, 'comprobante', 'Humo 18: el comprobante', () => go(page, /^Ver comprobante/, 1200));
  await expect(page, 'comprobante: folio, total, pagado y sin saldo', new RegExp('D1-0001[\\s\\S]*Total ' + exact(cents) + '[\\s\\S]*Pagado · ' + exact(cents) + '\\s+Pagado ✓'));
  await cap(page, 'guardado-sin-red', 'Humo 19: Ajustes sin red, con lo que falta enviar', async () => { await dock(page, 'Ajustes'); });
  // Armar, listo y entregar: tres cambios sin enviar, contados en la fila de «Guardado y avisos».
  exactly('sin red cuenta lo que falta', await page.getByRole('button', { name: /^Guardado y avisos\. / }).first().getAttribute('aria-label').catch(() => ''),
    'Guardado y avisos. Sin conexión · 3 solo aquí');

  // Vuelve la red: «Guardar todo ahora» lo manda y el indicador lo dice.
  await page.context().setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await cap(page, 'guardado-de-vuelta', 'Humo 20: vuelve la red y «Guardar todo ahora»', async () => { await go(page, /^Guardado y avisos/); await go(page, 'Guardar todo ahora', 1000); });
  await expect(page, 'de vuelta dice Guardado y nada pendiente', /Guardado y avisos\s+Guardado( · |\s)[\s\S]*No hay nada pendiente/);
  await expect(page, 'de vuelta no cuenta pendientes', /^(?![\s\S]*(Sin conexión|solo aquí))/);
  {
    const timeAfter = ((await page.locator('body').innerText()).match(/Guardado · ([^\n]+)/) ?? [])[1] ?? '';
    const moved = timeBefore !== '' && timeAfter !== '' && timeAfter !== timeBefore;
    figures.push(`- ${moved ? 'PASS' : 'FAIL'} · la hora de «Guardado» se movió: ${timeBefore} → ${timeAfter}`);
    if (!moved) failures.push(`humo/hora: ${timeBefore} → ${timeAfter}`);
  }
  await cap(page, 'ficha', 'Humo 21: la ficha de la clienta con el pedido', async () => { await dock(page, 'Clientes'); await go(page, /^Florista ficticia/, 900); });
  // La fila de esta cotización dice «Pedido» y sumó su d'tallito (entregada y pagada); la otra Luna de la fixture sigue aceptada.
  await expect(page, 'ficha: la cotización ya es pedido y sumó al Club', /Ramo Luna\s+\d+ de \w+ · sumó 1 d'tallito\s+Pedido/);
  await expect(page, 'ficha: el Club cuenta uno', /1 de 8 d'tallitos/);
  await close(page);

  env.index.push('', '### Cifras de la prueba de humo', '', ...figures);
}
