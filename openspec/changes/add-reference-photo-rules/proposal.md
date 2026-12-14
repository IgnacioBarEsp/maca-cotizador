## Why

D-022 pide adjuntar imágenes de referencia a la cotización y pasarlas al pedido, pero no hay reglas compartidas: ni el límite, ni la nota, ni cuándo se borran, ni que no salgan en lo compartido. Sin ellas, la app y el Worker las decidirían cada uno por su lado.

Issue: [#92](https://github.com/IgnacioBarEsp/maca-cotizador/issues/92). Diseño de la pantalla: P-26 A2, en un change posterior.

## What Changes

- `reference-photos.ts` (hecho, con pruebas): límite de 3 con etiqueta «N de 3»; nota opcional de hasta 80 caracteres y texto alternativo; `photosToPurge` devuelve las claves vencidas sin uso restante; `shareablePayload` elige campos explícitos y deja fuera las fotos.
- `imageNotes` en el contrato compartido y en el Worker. Las notas pasan de la cotización aceptada al pedido y se anonimizan con sus fotos bajo la política de retención vigente.

## Supuestos (MACA puede corregirlos)

- Retención: se borran 30 días después de la entrega, o al vencer o cancelar la cotización.
- Una foto que pasó al pedido no se purga con la cotización.

## Non-goals

- Montar el componente de fotos de referencia en la app.
- Cambiar los plazos de borrado antes de que Ignacio o MACA decida el calendario.
- Resolver la contradicción sobre compartir con consentimiento (ver `design.md`).

## Capabilities

### New Capabilities

- `reference-photos`: reglas de las fotos de referencia de cotizaciones y pedidos.

## Impact

`product/shared` y `product/server` validan un campo opcional en el JSON sincronizado. Se conservan los esquemas físicos de almacenamiento. El [diseño](design.md#rollback) describe la reversión antes y después de habilitar escrituras de notas.
