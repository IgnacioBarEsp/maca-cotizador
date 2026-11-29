## Context

El borrador ya guarda el desglose de sus referencias. Las fotos de catálogo viven en KV y sus enlaces en registros D1. El dispositivo conserva una copia cifrada de las fotos que toma.

## Goals / Non-Goals

Resolver las cuatro deudas de #128 y registrar los gates de QA comprobables. Pedidos y las cuentas definitivas quedan fuera del cambio.

## Decisions

- Comparar los factores guardados en el borrador con los actuales de «Mis precios», en el mismo orden que usa el cálculo. Aplicar el cambio solo al tocar «Usar los precios de hoy». Conservar el precio escrito a mano.
- Mantener una animación de entrada por montaje y el mismo valor animado al cambiar el texto. La salida del teléfono parte de la opacidad y la posición actuales. En la web el aviso se quita de inmediato. Respetar la preferencia de movimiento reducido.
- Recordar los rechazos definitivos de fotos en el almacenamiento cifrado. Mostrar el aviso junto a la foto actual, con las acciones existentes para reemplazarla.
- Un barrido de KV por páginas aplica siete días desde que observa una llave sin referencias. Antes de borrar, D1 verifica de nuevo y retira la llave de forma atómica. Las referencias nuevas a una llave retirada quedan bloqueadas. Conservar claves con metadatos desconocidos y referencias de ramos, fotos de cotización y fotos compartidas. Una falla de KV conserva el retiro para reintentar.

## Risks / Trade-offs

El retiro conserva una fila por llave retirada para proteger las referencias concurrentes y los dispositivos fuera de línea. El barrido puede desactivarse en el Worker. Para recuperar una foto retirada, vuelve a guardarla con una llave nueva desde la copia del dispositivo.
