## Why

El dominio de #48 calcula el monto usando una receta multiplicada, ordena por cercanía al precio base y muestra el cobro de la última cotización aceptada. #474 admite recetas propias por tamaño. El HTML v1.17 ordena por sugerencia descendente, limita la cercanía a tres opciones si ninguna cabe y diferencia lo que falta al mínimo de lo que cuesta abrir a la referencia normal.

## What Changes

- Calcular opciones de presupuesto de v1.17 sobre recetas propias y heredadas con el contrato puro de #474. Distinguir referencia normal, mínimo, sugerencia y diferencia.
- Probar importes, orden, cercanía, costo pendiente, temporada y última venta por tamaño, tomando solo importes del taller activo recibidos del anfitrión.

## Capabilities

### Modified Capabilities

- `product-quoting` define elegibilidad, orden y faltante para el presupuesto de v1.17.

## Impact

[#478](https://github.com/IgnacioBarEsp/maca-cotizador/issues/478). Dominio compartido y pruebas sintéticas. Sugerir por debajo de la regla normal, comparar importes redondeados en distinto orden, usar la última consulta como venta o confundir tamaño con opción de cotización. Se excluyen las siguientes acciones. Cambiar la pantalla actual, escribir o migrar presupuestos, ofrecer promociones sin selección, cargar el catálogo real o activar una ruta de producción.
