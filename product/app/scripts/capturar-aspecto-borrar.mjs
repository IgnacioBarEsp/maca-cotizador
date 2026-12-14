// Parte «borrar» de capturar-aspecto.mjs: antes, confirmación, después y aviso con «Deshacer» al borrar o descartar
// una clienta, una cotización, un pedido, un pago, un precio, un ramo y un insumo (fixture, D-031).
import { pasos } from './capturar-aspecto-pasos.mjs';

export default async function borrar(env) {
  const { tab } = env;
  const { go, cap, fresh, back } = pasos(env, 'borrar', 300);
  const close = (page) => page.context().close();
  const confirmAndAfter = async (page, key, confirm, after) => {
    await cap(page, `${key}-3-confirmar`, `${after.title}: la confirmación`, after.confirmWindow);
    await cap(page, `${key}-4-despues`, `${after.title}: después de confirmar, con su aviso «Deshacer» si lo hay`, confirm);
  };

  // Ramo: ficha › ⋮ › Borrar ramo › Sí, borrar.
  let page = await fresh();
  await tab(page, 'Catálogo');
  await cap(page, 'ramo-1-antes', 'Borrar un ramo: el catálogo antes');
  await cap(page, 'ramo-2-ficha', 'Borrar un ramo: la ficha de «Ramo Luna»', () => go(page, /^Ramo Luna/, 800));
  await cap(page, 'ramo-3-confirmar', 'Borrar un ramo: la confirmación «¿Borrar el ramo?»', async () => { await go(page, 'Ofrecer o borrar el ramo'); await go(page, /^Borrar ramo/); });
  await cap(page, 'ramo-4-despues', 'Borrar un ramo: el catálogo después (con «Deshacer» si lo hay)', () => go(page, /^Sí, borrar/, 1000));
  await close(page);

  // Insumo.
  page = await fresh('?presupuesto&especial');
  await tab(page, 'Catálogo');
  await cap(page, 'insumo-1-antes', 'Borrar un insumo: la lista de insumos antes', () => go(page, 'Insumos'));
  await cap(page, 'insumo-2-ficha', 'Borrar un insumo: la ficha de «Rosa ficticia»', () => go(page, /^Lisianthus ficticio/, 800));
  await cap(page, 'insumo-3-confirmar', 'Borrar un insumo: la confirmación', async () => { await go(page, 'Más detalles'); await go(page, /^Borrar$/); });
  await cap(page, 'insumo-4-despues', 'Borrar un insumo: después', () => go(page, /^Sí, borrar/, 1000));
  await close(page);

  // Clienta: la ficha no ofrece borrar (F-10); solo se corrige.
  page = await fresh();
  await tab(page, 'Clientes');
  await cap(page, 'clienta-1-lista', 'Clientas: la lista; la app no ofrece borrar una clienta');
  await cap(page, 'clienta-2-ficha', 'Clientas: su ficha, sin acción de borrar', () => go(page, /^Florista ficticia/, 800));
  await close(page);
  env.missing.push('- Borrar una clienta: no existe. La ficha solo edita nombre, canal, teléfono y notas; una ficha a medias no se guarda («Cancelar» en la hoja).');

  // Cotización: descartar un borrador al salir con cambios.
  page = await fresh();
  await cap(page, 'cotizacion-1-lista', 'Descartar una cotización: la lista antes', () => go(page, 'Ver cotizaciones'));
  await cap(page, 'cotizacion-2-borrador', 'Descartar una cotización: el borrador abierto', () => go(page, /^Cotización de prueba/, 800));
  await cap(page, 'cotizacion-3-confirmar', 'Descartar una cotización: al salir con cambios pregunta «¿Descartar este borrador?»', async () => { await go(page, /^Agregar uno de/); await back(page); });
  await cap(page, 'cotizacion-4-despues', 'Descartar una cotización: después de «Descartar»', () => go(page, /^Descartar/, 1000));
  await close(page);

  // Quitar una flor de la cotización y «Deshacer» (Ramo especial, con varias flores).
  page = await fresh('?presupuesto&especial');
  await cap(page, 'flor-1-antes', 'Quitar una flor: Ramo especial con varias flores', () => go(page, 'Ramo especial'));
  await cap(page, 'flor-2-editor', 'Quitar una flor: el editor con la receta', async () => { await go(page, /^Agregar uno de Lisianthus/); await go(page, /^Agregar uno de Eucalipto/); await go(page, 'Seguir', 800); });
  await cap(page, 'flor-3-quitada', 'Quitar una flor: «Quitaste …» con «Deshacer»', () => go(page, /^Quitar Eucalipto/, 700));
  await cap(page, 'flor-4-deshacer', 'Quitar una flor: después de «Deshacer»', () => go(page, /^Deshacer/, 700));
  await close(page);

  // Pedido: cancelar.
  page = await fresh();
  await tab(page, 'Pedidos');
  await cap(page, 'pedido-1-antes', 'Cancelar un pedido: la agenda antes');
  await cap(page, 'pedido-2-detalle', 'Cancelar un pedido: el detalle', () => go(page, /^Ver pedido D1-0002, /, 800));
  await cap(page, 'pedido-3-confirmar', 'Cancelar un pedido: la hoja «Cancelar pedido»', () => go(page, /^Cancelar pedido/));
  await cap(page, 'pedido-4-despues', 'Cancelar un pedido: después de «Confirmar cancelación»', async () => { await go(page, /^(Ninguno|Reembolso)/).catch(() => undefined); await go(page, /^Confirmar cancelación/, 1000); });
  await close(page);

  // Pago: anular desde el historial.
  page = await fresh();
  await tab(page, 'Pedidos');
  await cap(page, 'pago-1-detalle', 'Anular un pago: el detalle con sus pagos', () => go(page, /^Ver pedido D1-0002, /, 800));
  await cap(page, 'pago-2-historial', 'Anular un pago: «Historial de pagos»', () => async () => { await go(page, 'Anotar pago'); if (!(await page.getByRole('button', { name: 'Anular pago', exact: true }).first().isVisible())) await go(page, 'Historial de pagos'); });
  await cap(page, 'pago-3-confirmar', 'Anular un pago: «Anular pago» pide confirmar', () => go(page, /^Anular pago/));
  await cap(page, 'pago-4-despues', 'Anular un pago: después de «Confirmar anulación»', () => go(page, /^Confirmar anulación/, 1000));
  await close(page);

  // Precio: quitar uno y «Deshacer».
  page = await fresh();
  await cap(page, 'precio-1-antes', 'Quitar un precio: Precios antes', async () => { await tab(page, 'Ajustes'); await go(page, /^Precios y descuentos/); });
  await cap(page, 'precio-2-quitar', 'Quitar un precio: la fila abierta para editar', () => go(page, /^Seleccionar Al 67/));
  await cap(page, 'precio-3-quitado', 'Quitar un precio: «Quitar» deja la línea con «Deshacer»', () => go(page, /^Quitar/, 700));
  await cap(page, 'precio-4-descartar', 'Precios: «Descartar cambios» deja «Deshacer» en su lugar', () => go(page, /^Descartar cambios/, 700));
  await cap(page, 'precio-5-deshacer', 'Precios: después de «Deshacer» los cambios vuelven', () => go(page, 'Deshacer', 700));
  await close(page);
}
