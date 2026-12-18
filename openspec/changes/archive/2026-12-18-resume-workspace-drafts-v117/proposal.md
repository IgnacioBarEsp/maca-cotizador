## Why

El recorrido de Cotizar ya entrega el borrador y el escritor lo recupera en una sesión del taller. Falta conectar «Guardar y salir» y «Mis cotizaciones» para retomar la propuesta con sus dos opciones en el diseño v1.17.

## What Changes

- Guardar y salir desde Cotizar. Leer los borradores v1.17 del taller en Mis cotizaciones con búsqueda, filtros, retomado y regreso. Mantener la identidad de la sesión y la revisión protegida. Conectar el resumen de borradores de Inicio.
- Usar el escritor existente y el almacén real de laboratorio sin activar la ruta de producción. Comparar el recorrido en Edge con la referencia aprobada.

## Capabilities

### Modified Capabilities

- `product-experience` · Guardar y retomar desde Mis cotizaciones.

## Impact

[#512](https://github.com/IgnacioBarEsp/maca-cotizador/issues/512). El anfitrión enlaza la composición v1.17 con su adaptador de guardado y la lista de borradores privados. No se altera el servicio ni el esquema. Activación pública, cambiar el protocolo o los permisos del escritor, inventar propuestas, enviar cotizaciones, cargar fotos o clientes, apartar, aceptar o cobrar pedidos. Las filas de estados posteriores llegarán con sus respectivos flujos.
