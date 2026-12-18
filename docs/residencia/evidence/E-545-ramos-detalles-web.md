# Ramos y detalles de un pedido · #545

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/545) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Ventas](E-543-ventas-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-111. Ramos y detalles de v1.17 dentro de Apartar. |
| Huecos | Los adicionales quedan junto al envío con el total a la vista. |
| Alcance | Se añade un ramo desde una hoja o se anota un detalle. Quitar permite deshacer. |
| Símbolo | El signo de añadir y la cruz de retirar acompañan al texto o al nombre accesible. |
| Familia | Respetar tipografía, enlaces, botones y hoja de la reserva. |

F-06. Referencias del HTML `additions`, `extraBouquet`, `extraDialog`, `saveExtra`, `bookingTotal`, `allOps` y `salesSummary`. Elegir otro igual desde el formulario requiere dos toques. Para un detalle se abre la hoja, se indica la cantidad y el precio o se marca como regalo, y se guarda. Quitar permite recuperar la partida antes de confirmar.

## Resultado

- Quitar y deshacer la copia del ramo restableció el importe antes de apartar.
- Un solo pedido con envío sumó $34.71 en WebKit y el pedido con otro modelo sin envío sumó $44.10 en Edge.
- Se rechazaron cantidades inválidas y desgloses inconsistentes con el ramo acordado.
- Compras contó seis rosas en móvil y ocho en escritorio, más tres zinnias, y Ventas contó una sola venta con los ramos por separado.
- Los pedidos sin adicionales conservaron sus importes y cantidades.

Dos ramos de $15.60, dos detalles de $1.25 y uno de regalo sumaron $33.70. Se probó envío de $1.01 en móvil y otro modelo de $10.40 en escritorio. El recorrido incluyó anticipo, anulación, liquidación, recarga, preparación y entrega. El recuento de 99 se deshizo. El recibo identifica los conceptos sin mostrar los costos de preparación.

## Control

Validación del desglose al reservar en el dispositivo y en el Worker. La comprobación de catálogo incluye precio y composición del modelo. Los detalles vinculados usan insumos sin factor. El historial se limita al taller activo. Se corrigieron la preselección de precio de un detalle al cambiar de nombre, las pruebas de factores, el foco de la casilla de regalo y el recuento de acciones con Deshacer en F-06. Revisión independiente de código y diseño sin hallazgos mayores pendientes.

Aplicación 2388 y 63 de scripts. Dominio 569. Worker D1 348. Tipos correctos en los tres paquetes. Aviso recurrente de cancelación de workerd durante la suite de interrupciones, sin casos fallidos. Scripts de distribución del servidor reservados a Linux en CI por la incompatibilidad de Bash y firma en Windows.

Paquete web exportado, datos sintéticos, almacenamiento real y transporte de ensayo. Edge 1366 × 850, WebKit 390 × 844 y texto al 200 % a 360 × 800. Capturas locales 545-shots-edge4, 545-shots-webkit4 y 545-shots-zoom4. WebKit ignoró interactive-widget. Edge agotó una espera al volver a la interfaz previa en la tercera compilación. Pasó al repetir con el mismo paquete y de nuevo con la cuarta compilación. Prueba física y auditoría extensa aplazadas. Producción pendiente.

## Recuperación

Si difieren recibo y pedido, desactivar la creación de adicionales y conservar el lector. Conciliar por folio la instantánea confirmada, saldo y materiales. No volver a cobrar ni eliminar conceptos ya confirmados. Se ensayaron la retirada y restauración antes de confirmar, la recarga posterior y la vuelta a la interfaz previa. Ver [límites](../descartadas.md).
