## Why

El historial de cotizaciones (`QuoteLists`) y la agenda de pedidos (`OrdersScreen`) filtran con `PaperSegments`, esconden cuatro estados poco usados bajo «Otros estados», muestran eyebrows en la agenda («Pedidos», folio, turno y conteo del día) y limitan la búsqueda al estado o día elegido. La alternativa A aprobada el 1 de diciembre de 2026 con las correcciones de la crítica externa convierte el título en el selector del filtro, amplía la búsqueda a toda la lista, agrega «Próximos días» a la agenda y quita segmentos, tarjetas y eyebrows.

Issue de origen [#167](https://github.com/IgnacioBarEsp/maca-cotizador/issues/167).

## What Changes

- Convertir el título en el filtro en el lugar en el historial («Por responder ⌄», con los 7 estados desplegados como filas con check de tinta y «Todas las cotizaciones» como nombre de lista) y en la agenda («Hoy ⌄», con Hoy, Mañana, Próximos días y Cancelados).
- Ampliar la búsqueda («Clienta o ramo») para buscar en todos los estados o días sin salir del filtro elegido, mostrando el estado o el día en cada fila que no coincida con el filtro activo (y el estado en la segunda línea cuando el filtro es «Todas las cotizaciones»).
- Mostrar el día de hoy completo sin recortar filas, colocar precios y saldos de lista en tinta sin recuadros ni tarjetas, quitar `PaperSegments`, `Eyebrow` y «Otros estados», y usar estados vacíos de una frase.
- Medir el filtrado global en memoria con 500 registros ficticios y cubrir el contrato visual en `designContract.test.ts` con controles negativos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-quoting` adopta el título como selector de los siete estados del historial y la búsqueda global con precios en tinta.
- `product-orders` adopta el título como selector de la agenda (incluyendo «Próximos días») y la búsqueda global sin eyebrows ni tarjetas.

## Impact

Superficies declaradas de documentación e interfaz (`product/app/src/quote/history.ts`, `product/app/src/order/agenda.ts`, `product/app/src/ui/QuoteLists.tsx`, `product/app/src/ui/OrdersScreen.tsx`, pruebas unitarias, contrato visual y recorrido en Edge). No altera `product/shared`, el modelo de datos, el Worker ni D1.

La evidencia se registra en [E-025](../../../../docs/residencia/evidence/E-025-list-title-filters.md). El retroceso consiste en revertir el PR sin migraciones ni cambios de sincronización.
