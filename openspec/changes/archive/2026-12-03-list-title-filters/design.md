## Context

Según `RONDA1-FILTROS-Y-RAMO.md` y [#167](https://github.com/IgnacioBarEsp/maca-cotizador/issues/167), Ignacio aprobó el 1 de diciembre de 2026 la alternativa A para el historial de cotizaciones (`QuoteHistoryScreen`) y la agenda de pedidos (`OrdersScreen`), junto con las correcciones de la crítica externa. Paso 0: cambiar solo el placeholder de búsqueda o un rótulo no basta porque `PaperSegments`, los eyebrows y «Otros estados» fragmentan la vista y ocultan estados y días al buscar.

## Goals / Non-Goals

 Ambas listas usan el título como selector en el lugar (filas `PaperRow plain` con check de tinta) y la búsqueda «Clienta o ramo» recorre toda la lista en memoria sin abrir otra pantalla ni alterar la navegación a `QuoteShareScreen`, `OrderDetail` o «Venta en tienda». No se cambia `BouquetPicker`, `QuoteList`, el modelo de cotizaciones o pedidos, ni `product/shared`.

## Decisions

- **D1. El título es el filtro.** El historial abre en `enviada` («Por responder») y despliega los 7 estados en el lugar (`Todas las cotizaciones`, `Por responder`, `Aceptadas`, `Rechazadas`, `Vencidas`, `Canceladas`, `Borradores`), eliminando `QUICK_FILTERS`, `OTHER_FILTERS` y «Otros estados». La agenda abre en `hoy` («Hoy») y despliega `Hoy`, `Mañana`, `Próximos días` (`deliveryDate > mañana` y no cancelado) y `Cancelados`.
- **D2. Búsqueda global y contexto por fila.** Con búsqueda vacía se respeta el filtro elegido; con búsqueda no vacía se busca en todos los estados o días (manteniendo coincidencia sin acentos, por folio o sufijo `-B`, ramo o clienta). Cada fila que no pertenezca al filtro elegido (o en «Todas las cotizaciones» / «Próximos días») muestra su estado o día en la segunda línea.
- **D3. Jerarquía editorial y tinta.** Precios y saldos en las filas de lista van en `color.ink` sin `Card`, `AmountPanel`, `Tag` ni `Eyebrow`, reservando `BrandBar` como único momento dorado en Pedidos. La agenda muestra el día completo sin recortes. Los estados vacíos usan una sola frase sin tarjetas ni dibujos.

## Risks / Trade-offs

- Retirar `Convertir en pedido` y `Ver pedido` de las tarjetas del historial concentra esa transición en la vista de cotización (`QuoteShareScreen`), donde ambas acciones ya existen; esto evita repetir tarjetas pesadas y mantiene todas las acciones alcanzables.
- Evaluar la búsqueda sobre todos los registros en memoria se verifica con una prueba de 500 cotizaciones y 500 pedidos para acotar latencia.
