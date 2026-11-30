Issue de origen: [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121). Proyecto Residencia MACA 2026. Plan de referencia: [cotizador y piloto](../../../docs/residencia/05-backlog-and-hours.md).

## Why

«Precios y descuentos» debe explicar cómo se obtiene el precio de un ramo y permitir cambiarlo con una vista previa. Las etiquetas históricas «100/80/75 %» nombran factores independientes en el Excel. Ignacio aprobó dos formas de calcular para que el taller pueda usar porcentajes del completo o reproducir los precios de la hoja.

## What Changes

- Ajustes muestra costo, precio completo y factor base. «Precios y descuentos» muestra la fórmula editable de un ramo del catálogo, el importe y la ganancia de cada precio, y un aviso visible si queda debajo del costo.
- La fila «Forma de calcular», al pie de esa pantalla, ofrece «Como en tu Excel» (por defecto) y «Porcentajes corregidos». La elección se sincroniza para todo el taller. Cada precio conserva su porcentaje y su factor propio al cambiar de modo.
- La lista v3.1 permite editar nombre y factor en la fila con vista previa en vivo. Los nombres porcentuales usan un factor derivado en el modo corregido. Las promociones existentes muestran un moño.
- Con base × 2.6 y $200 de costo sujeto al factor, «Al 80 %» da $416 en el modo actualizado y $360 en el de antes. Las cotizaciones nuevas usan el cálculo activo, los borradores conservan su snapshot con aviso y las enviadas quedan congeladas.
- **BREAKING**. Tras el corte del protocolo, los clientes anteriores reciben una respuesta de actualización requerida en push y pull y conservan sus operaciones pendientes. El Worker nuevo se despliega antes de la app.
- La tesis incorpora una comparación al centavo entre la app en el modo de antes y una copia privada del Excel con el mismo ramo ficticio.

## Issues: in and out

| Issue | Alcance | Entrega |
|---|---|---|
| [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121) | Entra | Precios, dos modos, marca interna, contrato de datos y evidencia contra Excel. |
| [#126](https://github.com/IgnacioBarEsp/maca-cotizador/issues/126) | Dependencia cerrada | Proporciona Ajustes, Preferencias y la ruta a «Precios y descuentos». |
| [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135) | Fuera | Control de promoción, fechas y avisos, leyenda y ahorro en la tarjeta del cliente. |

Quedan fuera los precios automáticos por fecha, los descuentos automáticos y los cambios a las fórmulas del libro original.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience` incorpora la vista previa, la edición en línea y la fila del modo. La portada de Ajustes muestra un ejemplo de costo y precio.
- `product-quoting` selecciona las referencias del modo activo, define el efecto sobre borradores y exige la comparación directa con el mismo ramo ficticio.
- `product-data-model` versiona la configuración y su transición, incluida la compatibilidad de ida y vuelta y la procedencia del modo en las referencias del borrador.

## Impact

- Superficies declaradas en #121: `documentation`, `ui`, `backend-api` y `data-migration-sync`. El trabajo afecta app, dominio compartido y Worker, con datos JSON existentes y sin dependencias nuevas ni costos de licencia.
- Evidencia prevista en `docs/residencia/evidence/E-020-prices-and-discounts.md`: pruebas de dominio, app, Worker y convergencia, capturas comparadas en Galaxy S21 y Edge, ensayo de migración y recuperación, comparación con el Excel y revisión independiente.
- Los precios históricos 80/75 conservan sus importes por defecto. «Forma de calcular» y la nota de versión muestran el efecto de elegir «Porcentajes corregidos». Para revertir el efecto sobre precios, se elige ese modo manteniendo la versión que protege los datos. La [recuperación técnica](design.md#d8-recuperación-y-evidencia) protege también el outbox y los snapshots.
