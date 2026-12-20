## Context

La campana de P-130 abre Avisos desde la cabecera. En la línea base usa las fechas especiales, y el contador de vencidos queda en cero.

## Goals / Non-Goals

Conservar la pantalla Avisos del HTML v1.17. Conectar resumen del día, pedidos vencidos y de mañana, apartados, cobros, borradores, fechas y solicitudes según permiso. Dejar las simulaciones de aviso telefónico fuera de la app web.

## Decisions

Una lista derivada del estado de sesión alimenta la pantalla y la campana. Reutilizar los filtros de Agenda, el saldo real y la detección de borradores desactualizados. El destino se valida al tocar el aviso. Para solicitudes, usar la lectura ya autorizada de Personas. Invalidar la lista al retirar permisos o cambiar de sesión.

La diseñó Ignacio en el HTML elegido. La fila abre el dato con un toque. Descartar y recuperar solo afecta a la lista de Avisos. El navegador guarda identificadores y su versión por cuenta y taller. Los avisos que dejan de aplicar desaparecen y los cambios relevantes generan otra versión. Conservar el aviso si no se pudo guardar el descarte.

## Risks / Trade-offs

Evitar que cambie el conteo entre el encabezado y la lista, que el resumen diario caduque tarde, y que una respuesta atrasada reponga avisos de otra cuenta. El descarte se aplica en el mismo navegador.

## Migration Plan

Sin migración. La reversión vuelve a la campana de fechas. Los pedidos, cotizaciones, cobros y clientes conservan los mismos datos.
