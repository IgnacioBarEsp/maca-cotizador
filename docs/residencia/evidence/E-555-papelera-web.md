# Papelera · #555

19 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/555) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [SDD](../../../openspec/changes/connect-workshop-bin-web-v117/design.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-121. Papelera, hoja «Mover a la papelera» y aviso con Deshacer de v1.17: réplica del HTML v1.17, elegida por Ignacio (v1.17 único diseño). Los textos vienen literales del SDD. |
| Huecos | La hoja abre con el foco en «Conservar ficha», «Conservar ramo» o «Conservar insumo»; el enlace rojo «Mover a la papelera» queda debajo, como acción secundaria. |
| Alcance | Mover clientes, ramos e insumos a la papelera con Deshacer; Más › Papelera con filtros, búsqueda «Nombre o folio», tres vacíos, Recuperar y Reactivar pedido cancelado. Sin vaciar ni borrar para siempre. |
| Símbolo | Filtros como chips con `aria-pressed`; la acción de cada fila es un botón con su nombre accesible («Recuperar …», «Reactivar pedido …»). |
| Familia | Papel, tipografía, enlaces y contraste de las pantallas web v1.17 (`answerStyle117`, `clientStyle117`); el rojo #a53235 del enlace es el de «Quitar» en Ramos. |

F-25. Más › «Papelera» (fila `bin`, ahora con `hasBin: true`) abre `Bin555`. En la ficha de un cliente (Clientes), de un ramo (Administrar ramos) o de un insumo (Flores e insumos), «Mover a la papelera» abre `MoveToBin555`.

## Resultado

- Mover escribe solo `binnedAt117` sobre la revisión leída (`baseRevision`); el servidor rechaza la operación con otros campos (`bad_fields:binnedAt117:solo`), sin revisión (`missing_revision`) o con revisión obsoleta (`stale_revision`).
- Un registro en la papelera no se edita: cualquier otra escritura responde `en_papelera`. Sale de Clientes y de los selectores de Cotizar y Apartar; ramos e insumos se leen como inactivos, así que salen de Administrar ramos, del catálogo de Cotizar, de Flores e insumos y de los selectores de recetas y Compras.
- Pedidos y cotizaciones siguen nombrando al cliente en la papelera (`readQuotes` lo conserva con `binnedAt117`). El servidor rechaza una cotización o un pedido nuevos con un cliente en la papelera (`bad_fields:clientId:papelera`, y `CLIENT_ACTIVE_117` ampliado); lo ya escrito no cambia.
- Recuperar lo acepta el servidor solo de una administradora o, como Deshacer, del mismo teléfono que movió el registro sobre esa revisión; otra cuenta recibe `forbidden` y la pantalla dice «Pide a una administradora que recupere el registro.».
- Antes de recuperar se busca un duplicado activo (cliente por teléfono normalizado o, sin teléfono, por nombre; ramo o insumo por nombre). Con duplicado no se escribe y aparece «Ya existe «…». La copia sigue en la papelera.». El servidor repite el teléfono en la misma escritura: de dos sesiones que recuperan copias del mismo teléfono entra una y la otra queda en la papelera (`duplicate_active`).
- Reactivar un pedido cancelado lo devuelve al estado que dejó según `stateHistory`, con una entrada nueva; solo administradora y sin `anonymizedAt` (`anonymized`). La confirmación nombra el reembolso o crédito del cierre y no toca pagos. Con los datos de entrega retirados la fila dice «Se retiraron los datos de entrega por privacidad.» y no ofrece reactivar.
- Vacíos: «La papelera está vacía.», «No hay registros de este tipo.» y «Sin resultados para esa búsqueda.». La búsqueda ignora mayúsculas y acentos y mira nombre, folio y destinatario.

## Control

Servidor, `product/server/test/bin555.test.ts` (12 pruebas): mover sobre la revisión leída y solo con `binnedAt117`, registro en la papelera sin editar, Deshacer de quien movió y `forbidden` de otra colaboradora, Deshacer sobre revisión obsoleta, administradora que recupera, duplicado activo, dos sesiones con el mismo teléfono, cotización nueva rechazada con la anterior intacta, y reactivar (estado anterior, otro estado, colaboradora, datos retirados). Compartido, `product/shared/test/bin555.test.ts`: estado de vuelta, diccionario con la entrada de reactivación, `binnedAt117` y duplicados. App, `product/app/src/catalog/bin555.test.ts` (mover y Deshacer, sesión cambiada, duplicado, referencias, búsqueda y vacíos, reactivar, datos retirados) y `product/app/src/ui/Bin555.test.ts` (pantalla montada: vacíos, filtros, búsqueda, duplicado, colaboradora sin acciones, pedido retirado, reactivar con reembolso, y la hoja con sus textos). El contrato de flujos declara F-25 y la pantalla `Bin555`; la galería registra P-121.

`tsc --noEmit` limpio en app, shared y server; `vitest run` en verde: app 2656, shared 632, server 375 (más las pruebas `node --test` de app y server).

## Pendiente

- 3.1: probar una versión anterior de la app contra registros con `binnedAt117` (su diccionario rechaza el campo como desconocido). La Papelera debe publicarse con la versión mínima que ya lo conoce.
- 3.2: recorrido en WebKit móvil, al 200 % y en Edge contra el HTML v1.17 con datos ficticios; el HTML v1.17 no está en el repositorio y no se comparó píxel a píxel.
- 4.1: revisión independiente de código y diseño.
- Sin migración de esquema; la reversión es desactivar la fila `bin` y la hoja: los registros con `binnedAt117` siguen ocultos y una administradora los recupera con otra escritura.
