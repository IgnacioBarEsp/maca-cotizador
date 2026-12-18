## Context

Más muestra Ventas por temporada sin conectar el resumen de v1.17 con los pedidos reales del taller. F-19 aborda la consulta anterior de temporadas. #66 abarca medición y entrevistas también y conserva su propio alcance.

## Goals / Non-Goals

Desde Más se elige un periodo y aparecen los pedidos correspondientes por fecha de entrega. Las cifras respetan centavos, anulaciones, filtros, envíos y cancelaciones. Los ramos se ordenan por frecuencia e importe. Las fechas inválidas y la ausencia de pedidos muestran el aviso del HTML. Cambiar de sesión oculta el resumen anterior y no se escriben datos al consultar. Queda fuera lo siguiente. Medición física de #66, entrevistas, publicación de datos de negocio y contabilidad externa.

## Decisions

Leer los pedidos y los cobros visibles del contexto activo. Filtrar ambos extremos del intervalo por fecha de entrega local. El inicio replica day(-30) hasta hoy, mientras que los tres atajos usan el día de hoy y los N menos uno días anteriores. Calcular por pedido el total, el pago vigente y el pendiente. Agrupar los ramos por nombre y separar los cargos no atribuibles a ellos. Mantener la consulta en memoria y ocultarla al cambiar de sesión.

## Risks / Trade-offs

Mostrar un saldo de otro taller o contar un pago dos veces. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar la variante de taller sin tocar cobros ni pedidos. Comparar con los pedidos del periodo y conservar sus registros originales.
