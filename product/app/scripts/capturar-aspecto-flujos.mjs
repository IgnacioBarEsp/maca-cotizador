// Parte «flujos» de capturar-aspecto.mjs: un recorrido por cada flujo de src/flows/registry.ts (F-01 a F-19), con una captura por paso.
import { pasos } from './capturar-aspecto-pasos.mjs';

export default async function flujos(env) {
  const { tab, missing, failures } = env;
  const { go, type, cap, fresh, back } = pasos(env, 'flujo', 200);
  const close = (page) => page.context().close();

  // F-01 Cotizar desde un ramo, y F-02 ajustar la receta.
  let page = await fresh();
  await cap(page, 'f01-1-cotizar', 'F-01 paso 1: Cotizar', () => tab(page, 'Cotizar'));
  await cap(page, 'f01-2-desde-un-ramo', 'F-01 paso 2: Desde un ramo, la lista de ramos', () => go(page, 'Desde un ramo'));
  await cap(page, 'f01-3-editor', 'F-01 paso 3: Ajustar la cotización', () => go(page, /^Ramo Luna/));
  await cap(page, 'f02-1-mas-una-flor', 'F-02: «+» sube una flor y el precio cambia', () => go(page, /^Agregar uno de/));
  await cap(page, 'f02-2-precios-de-temporada', 'F-02: «Precios de temporada» encendido', () => go(page, 'Precios de temporada'));
  await cap(page, 'f01-4-para-la-clienta', 'F-01 paso 4: elegir a la clienta en «Para»', () => go(page, /^Elige a la clienta|^Para/));
  await cap(page, 'f01-5-clienta-elegida', 'F-01 paso 5: clienta elegida', () => go(page, /^Florista ficticia/));
  await cap(page, 'f01-6-tarjeta', 'F-01 paso 6: Lista para enviar (la tarjeta)', () => go(page, 'Ver la cotización para enviar', 900));
  await cap(page, 'f17-1-guardar-como-ramo', 'F-17: «Guardar como ramo nuevo» en la tarjeta', () => go(page, 'Guardar como ramo nuevo'));
  await cap(page, 'f05-1-ya-la-mande', 'F-05: «Ya la mandé»', async () => { await back(page); await go(page, /^Ya la mand/); });
  await close(page);

  // F-03 Ramo especial.
  page = await fresh('?presupuesto&especial');
  await cap(page, 'f03-1-ramo-especial', 'F-03 paso 1: Ramo especial, flores e insumos del catálogo', () => go(page, 'Ramo especial'));
  await cap(page, 'f03-2-buscar', 'F-03 paso 2: buscar una flor', () => page.getByPlaceholder('Busca una flor o insumo').fill('Lis')); // Lote 1, V13: el buscador, no la cantidad.
  await cap(page, 'f03-3-cantidad', 'F-03 paso 3: poner la cantidad', () => go(page, /^Agregar uno de/));
  // Lote 1, punto 8 (veredicto de Fable, 211): la cantidad escrita «2abc» se queda en «2»; las letras no entran.
  // Sin cap(): una toma extra con su propio número («212b») para no correr la numeración de las demás.
  try {
    const box = page.locator('input[aria-label^="Cantidad de "]').filter({ visible: true }).first();
    await box.click(); await box.press('Control+a'); await box.pressSequentially('2abc', { delay: 40 }); await page.waitForTimeout(300);
    const value = await box.inputValue();
    if (value !== '2') failures.push('flujos/212b: la cantidad aceptó letras: ' + value);
    await env.shot(page, '212b-flujo-f03-3b-cantidad-sin-letras', `F-03: escribir «2abc» en la cantidad deja «${value}»`);
  } catch (error) { failures.push('flujos/212b: ' + String(error.message).split('\n')[0]); }
  await cap(page, 'f03-4-seguir', 'F-03 paso 4: «Seguir», el editor al 100 %', () => go(page, 'Seguir', 800));
  await close(page);

  // F-04 Por presupuesto.
  page = await fresh();
  await cap(page, 'f04-1-monto-vacio', 'F-04 paso 1: Por presupuesto, el monto vacío', () => go(page, 'Por presupuesto'));
  await cap(page, 'f04-2-monto', 'F-04 paso 2: con un monto, los ramos que entran', () => page.getByRole('textbox').first().fill('1100'));
  await cap(page, 'f04-3-ninguno-entra', 'F-04 paso 3: un monto con el que ningún ramo entra', () => page.getByRole('textbox').first().fill('300'));
  await cap(page, 'f04-4-editor', 'F-04 paso 4: el editor con el monto', async () => { await page.getByRole('textbox').first().fill('1100'); await go(page, /^Ramo (Sol|Luna)/, 800); });
  await close(page);

  // F-05 Ver cotizaciones, F-17.
  page = await fresh();
  await cap(page, 'f05-2-ver-cotizaciones', 'F-05: Ver cotizaciones (Pendientes)', () => go(page, 'Ver cotizaciones'));
  await cap(page, 'f05-3-una-cotizacion', 'F-05: una cotización de la lista', () => go(page, /^(Ramo Luna|Cotización)/, 800));
  await cap(page, 'f05-4-aceptada', 'F-05: una cotización aceptada con «Apartar el pedido»', async () => { await back(page); await go(page, /^Filtrar cotizaciones/); await go(page, /^Aceptadas/); await go(page, /^(Ramo Luna|Cotización)/, 800); });
  await close(page);

  // F-06 Apartar el pedido, F-06b Venta en tienda.
  page = await fresh();
  await cap(page, 'f06-1-pedidos', 'F-06 paso 1: Pedidos con «Apartar un pedido»', () => tab(page, 'Pedidos'));
  await cap(page, 'f06-2-aceptadas', 'F-06 paso 2: cotizaciones aceptadas sin pedido', () => go(page, /^Apartar un pedido/));
  await cap(page, 'f06-3-cotizacion-aceptada', 'F-06 paso 3: la cotización aceptada con «Apartar el pedido»', () => go(page, /^(Ramo Luna|Cotización)/, 800));
  await cap(page, 'f06-4-formulario', 'F-06 paso 4: el formulario de apartar, fecha vacía', () => go(page, 'Apartar el pedido', 800));
  await cap(page, 'f06-5-fecha', 'F-06 paso 5: elegir la fecha', () => go(page, /^(Elige|Fecha|Hoy)/));
  await close(page);
  page = await fresh();
  await tab(page, 'Pedidos');
  await cap(page, 'f06b-1-venta-en-tienda', 'F-06b paso 1: Venta en tienda, los ramos', () => go(page, 'Venta en tienda'));
  await cap(page, 'f06b-2-venta', 'F-06b paso 2: la venta con total y forma de pago', () => go(page, /^Ramo /, 800));
  await close(page);

  // F-07 Cobrar, F-08 Agenda y detalle, F-09 entregar y comprobante, F-09b cancelar.
  page = await fresh();
  await cap(page, 'f08-1-agenda', 'F-08 paso 1: la agenda de Pedidos', () => tab(page, 'Pedidos'));
  await cap(page, 'f08-2-dias', 'F-08 paso 2: el título elige el día (Hoy, Mañana, Próximos, Cancelados)', () => go(page, /^Filtrar pedidos/));
  await cap(page, 'f08-3-detalle', 'F-08 paso 3: el detalle del pedido', async () => { await page.keyboard.press('Escape'); await go(page, /^Ver pedido D1-0002, /, 800); });
  await cap(page, 'f07-1-anotar-pago', 'F-07 paso 1: «Anotar pago»', () => go(page, 'Anotar pago'));
  await cap(page, 'f07-2-liquidar', 'F-07 paso 2: «Liquidar restante»', () => go(page, 'Liquidar restante'));
  await cap(page, 'f07-3-fecha-y-nota', 'F-07 paso 3: «Fecha y nota del pago»', () => go(page, /^Fecha y nota/));
  await cap(page, 'f07-4-guardado', 'F-07 paso 4: pago guardado, saldo al día', async () => { await go(page, 'Guardar pago', 900); });
  await cap(page, 'f09-1-historial', 'F-09: historial de pagos', async () => { await go(page, /^(Anotar pago|Ver pagos)/); if (!(await page.getByRole('button', { name: /^Anular pago/ }).first().isVisible())) await go(page, 'Historial de pagos'); });
  await cap(page, 'f09-2-marcar-entregado', 'F-09 paso 3: «Marcar entregado» abre la hoja', async () => { await page.keyboard.press('Escape'); await go(page, /^Marcar entreg/); });
  await cap(page, 'f09-3-hoja-cerrada', 'F-09: la hoja de entrega cerrada con Escape', async () => { await page.keyboard.press('Escape'); });
  await cap(page, 'f09b-1-cancelar-pedido', 'F-09b: «Cancelar pedido» abre su hoja', () => go(page, /^Cancelar pedido/));
  await close(page);
  page = await fresh();
  // Lote 1 (veredicto de Fable, 239): el comprobante se abre en la misma sesión después de cobrar, para que lea el pago.
  await cap(page, 'f09-4-comprobante', 'F-09: el comprobante del pedido, después de liquidar', async () => {
    await tab(page, 'Pedidos'); await go(page, /^Ver pedido D1-0002, /, 800);
    await go(page, 'Anotar pago'); await go(page, /^Liquidar restante/); await go(page, 'Guardar pago', 900);
    await go(page, /^Comprobante del pedido/, 900);
  });
  await close(page);

  // F-10 Clientas.
  page = await fresh();
  await cap(page, 'f10-1-lista', 'F-10 paso 1: Clientes', () => tab(page, 'Clientes'));
  await cap(page, 'f10-2-buscar', 'F-10 paso 2: buscar a alguien que no está', () => page.getByRole('searchbox', { name: 'Buscar por nombre o teléfono' }).or(page.getByRole('textbox', { name: 'Buscar por nombre o teléfono' })).first().fill('Lucía'));
  await cap(page, 'f10-3-agregar', 'F-10 paso 3: la fila «+» con lo buscado abre la hoja', () => go(page, /^(Agregar|Lucía)/));
  await cap(page, 'f10-4-guardada', 'F-10 paso 4: clienta guardada', async () => { await page.getByRole('textbox', { name: /^Nombre/ }).filter({ visible: true }).first().fill('Lucía Ficticia'); await go(page, 'Guardar clienta', 900); });
  await cap(page, 'f10-5-ficha', 'F-10 paso 5: la ficha', () => go(page, /^Lucía/, 800));
  await close(page);

  // F-11 Catálogo y F-11b.
  page = await fresh();
  await cap(page, 'f11-1-catalogo', 'F-11 paso 1: Catálogo, Ramos', () => tab(page, 'Catálogo'));
  await cap(page, 'f11-2-cargar-excel', 'F-11 paso 2: «Cargar desde Excel»', () => go(page, 'Cargar desde Excel'));
  await cap(page, 'f11-3-insumos', 'F-11 paso 3: Insumos', async () => { await back(page); await tab(page, 'Insumos'); });
  await cap(page, 'f11-4-ficha-insumo', 'F-11 paso 4: ficha del insumo', () => go(page, /^Rosa ficticia/, 800));
  await cap(page, 'f11-5-nuevo-insumo', 'F-11 paso 5: «Agregar flor o insumo» (ficha nueva)', async () => { await back(page); await go(page, 'Agregar flor o insumo', 800); });
  await cap(page, 'f11-6-nuevo-ramo', 'F-11 paso 6: «Agregar un ramo» (ficha nueva)', async () => { await back(page); await tab(page, 'Ramos'); await go(page, 'Agregar un ramo', 800); });
  await cap(page, 'f11b-1-ficha-ramo', 'F-11b paso 1: ficha del ramo con «Cotizar a partir de este ramo»', async () => { await back(page); await go(page, /^Ramo Luna/, 800); });
  await cap(page, 'f11b-2-editor', 'F-11b paso 2: el editor de la cotización', () => go(page, 'Cotizar a partir de este ramo', 800));
  await close(page);

  // F-12 Precios, F-14 Fechas especiales, F-15 Reglas, Preferencias y Ayuda.
  page = await fresh();
  await cap(page, 'f12-1-precios', 'F-12 paso 1: Ajustes › Precios y descuentos', async () => { await tab(page, 'Ajustes'); await go(page, /^Precios y descuentos/); });
  await cap(page, 'f12-2-agregar-precio', 'F-12 paso 2: «Agregar precio»', () => go(page, 'Agregar precio'));
  await cap(page, 'f12-3-calcular', 'F-12 paso 3: «Calcular porcentaje»', async () => { await back(page); await go(page, 'Calcular porcentaje'); });
  await cap(page, 'f15-1-reglas', 'F-15: Reglas de tus cotizaciones', async () => { await back(page).catch(() => undefined); await back(page).catch(() => undefined); await tab(page, 'Ajustes'); await go(page, /^Reglas de tus cotizaciones/); });
  await cap(page, 'f15-2-preferencias', 'F-15: Preferencias', async () => { await back(page); await go(page, /^Preferencias/); });
  await cap(page, 'f14-1-fechas', 'F-14 paso 1: Fechas especiales (al final de Preferencias)', () => go(page, /^Fechas especiales/));
  await cap(page, 'f14-2-agregar-fecha', 'F-14 paso 2: «Agregar fecha»', () => go(page, 'Agregar fecha'));
  await cap(page, 'f15-3-ayuda', 'F-15: Ayuda', async () => { await back(page).catch(() => undefined); await back(page).catch(() => undefined); await tab(page, 'Ajustes'); await go(page, 'Ayuda'); });
  await close(page);

  // F-18 Turnos, días sin envío y zonas.
  page = await fresh('?turnos');
  await cap(page, 'f18-1-reglas', 'F-18 paso 1: Reglas con «Días y horas de envío» y «Zonas de envío»', async () => { await tab(page, 'Ajustes'); await go(page, /^Reglas de tus cotizaciones/); });
  await cap(page, 'f18-2-dias-y-horas', 'F-18 paso 2: Días y horas de envío, la semana', () => go(page, /^Días y horas de envío/, 700));
  await cap(page, 'f18-3-turno', 'F-18 paso 3: un turno', () => go(page, /^(Mañana|Tarde)/));
  await cap(page, 'f18-4-zonas', 'F-18 paso 4: Zonas de envío', async () => { await page.keyboard.press('Escape'); await back(page); await go(page, /^Zonas de envío/, 700); });
  await close(page);

  // F-19 Resultados de la temporada; F-16 Recuperar.
  page = await fresh();
  await cap(page, 'f19-1-resultados', 'F-19: Resultados de la temporada', async () => { await tab(page, 'Pedidos'); await go(page, /^Resultados de/, 900); });
  await close(page);
  page = await fresh('?presupuesto&cuenta=admin&recuperado');
  await cap(page, 'f16-1-recuperado', 'F-16: «Se perdió al restaurar tu cuenta» (Cuenta)', async () => { await tab(page, 'Ajustes'); await go(page, /^Cuenta/, 800); });
  await close(page);
  missing.push('- F-03b Fotos de referencia: previsto, sin integración en la app (componente aislado; `ReferencePhotos`).');
  missing.push('- F-13 y F-13b: se capturan en la parte de acceso (100-117).');
}
