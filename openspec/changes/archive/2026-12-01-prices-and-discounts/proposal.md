Issue de origen: [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121). Proyecto Residencia MACA 2026. Plan de referencia: [cotizador y piloto](../../../docs/residencia/05-backlog-and-hours.md).

## Why

«Precios y descuentos» debe explicar cómo se obtiene el precio de un ramo y permitir cambiarlo con una vista previa. Las etiquetas históricas «100/80/75 %» nombran factores independientes en el Excel. Ignacio aprobó la tabla E1 con los factores del Excel y una regla para ajustar el precio elegido.

## What Changes

- Ajustes muestra costo, precio completo y factor base. «Precios y descuentos» muestra la fórmula editable de un ramo del catálogo, el importe y la ganancia de cada precio, y un aviso visible si queda debajo del costo.
- Cada fila muestra «costo ×» y sus importes. La app usa factores independientes y conserva el campo porcentual del protocolo al editar.
- La lista E1 permite editar el nombre en la fila elegida y ajustar su factor con la regla. Las promociones existentes muestran un moño. G1 calcula un porcentaje del completo y agrega una fila ordenada por factor.
- Con base × 2.6 y $200 de costo sujeto al factor, «Al 69 %» da $360 con el mismo factor histórico. Las cotizaciones nuevas usan sus factores propios, los borradores conservan su snapshot con aviso y las enviadas quedan congeladas.
- **BREAKING**. Tras el corte del protocolo, los clientes anteriores reciben una respuesta de actualización requerida en push y pull y conservan sus operaciones pendientes. El Worker nuevo se despliega antes de la app.
- La tesis incorpora una comparación al centavo entre la app con factores independientes y una copia privada del Excel con el mismo ramo ficticio.

## Issues: in and out

| Issue | Alcance | Entrega |
|---|---|---|
| [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121) | Entra | Precios, tabla E1, marca interna, contrato de datos y evidencia contra Excel. |
| [#126](https://github.com/IgnacioBarEsp/maca-cotizador/issues/126) | Dependencia cerrada | Proporciona Ajustes, Preferencias y la ruta a «Precios y descuentos». |
| [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135) | Fuera | Control de promoción, fechas y avisos, leyenda y ahorro en la tarjeta del cliente. |

Quedan fuera los precios automáticos por fecha, los descuentos automáticos y los cambios a las fórmulas del libro original.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience` incorpora la vista previa, la selección en línea y la regla. La portada de Ajustes muestra un ejemplo de costo y precio.
- `product-quoting` calcula las nuevas referencias con factores independientes, define el efecto sobre borradores y exige la comparación directa con el mismo ramo ficticio.
- `product-data-model` versiona la configuración y su transición, incluida la compatibilidad de ida y vuelta y la procedencia del modo en las referencias del borrador.

## Impact

- Superficies declaradas en #121: `documentation`, `ui`, `backend-api` y `data-migration-sync`. El trabajo afecta app, dominio compartido y Worker, con datos JSON existentes y sin dependencias nuevas ni costos de licencia.
- Evidencia prevista en `docs/residencia/evidence/E-020-prices-and-discounts.md`: pruebas de dominio, app, Worker y convergencia, capturas comparadas en Galaxy S21 y Edge, ensayo de migración y recuperación, comparación con el Excel y revisión independiente.
- Los precios históricos 80/75 conservan los factores de la hoja. El cambio mantiene el modo y porcentaje históricos en el contrato de sincronización. La [recuperación técnica](design.md#d8-recuperación-y-evidencia) protege también el outbox y los snapshots.
