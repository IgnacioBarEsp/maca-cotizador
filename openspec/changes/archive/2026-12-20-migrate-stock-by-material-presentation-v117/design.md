## Context

El recuento existente guarda el saldo absoluto y el momento en que se anotó. Las reservas y consumos se derivan de renglones congelados. Una unión actualiza el catálogo de ramos y la asociación de existencias por identidad sin modificar snapshots de cotización o pedido.

## Goals / Non-Goals

Una sola ficha y acceso a las dos compras con la unidad y el costo originales. Mantener saldo, historial y recuperación. La unión es explícita y previsualiza alcance. La preferencia local #614 controla la disposición visual.

## Decisions

Tomar como base el plan puro #613. Cada compra que cambia de ficha se identifica por ID de material, unidad y presentación. Resolver la presentación legada únicamente cuando su equivalencia se comprueba. Para historial de pedidos, conservar el renglón original y resolver su clave de inventario con un mapa de equivalencias. Mantener el orden de movimientos y las marcas ya aplicadas. Si una equivalencia pierde la compra o el costo, pedir revisar el dato antes de confirmar.

Al confirmar, el Worker valida sesión administrativa, taller, registros y revisiones de todas las dependencias. El lote escribe catálogo, referencias, asociación de existencias y recibo de operación de forma atómica. Reintentar devuelve el mismo resultado. La reversión valida revisiones actuales antes de restaurar los datos. Un cambio posterior exige una revisión del taller en lugar de sobreescribirlo.

Una presentación retirada conserva ID y costos históricos. Su recuperación usa el estado vigente y se comprueba con la guarda de revisión #611. Comparar las ubicaciones de la acción antes de codificar la interfaz y registrar la elección en la galería.

## Risks / Trade-offs

Temporada con distinta vigencia, paquetes de distinta unidad, saldos viejos sin equivalencia, cambios concurrentes y copias de seguridad anteriores. Probar estos estados con datos ficticios y conservar precios cobrados.

## Migration Plan

Hacer la lectura aditiva de registros legados. Validar copia y restauración del taller de ensayo antes de habilitar. Si se desactiva la unión, mantener lectores de las referencias y saldos ya guardados. Conservar evidencia de cada aplicación y su reversión.
