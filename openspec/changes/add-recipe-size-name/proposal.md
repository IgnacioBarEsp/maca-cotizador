## Why

Ignacio pidió en #351 que al crear un ramo se elija su tamaño. P-33 dibujó el selector, pero el ramo no guardaba el nombre del tamaño de la receta: la ficha lo llamaba «Normal» y solo los tamaños extra tenían nombre.

Issue: [#359](https://github.com/IgnacioBarEsp/maca-cotizador/issues/359). Viene de [#351](https://github.com/IgnacioBarEsp/maca-cotizador/issues/351) (P-33).

## What Changes

- `dictionary.ts`: `model.sizeName`, texto corto opcional. El Worker lo valida con la misma regla, así que acepta el campo y rechaza uno vacío o largo.
- `catalog.ts` (`Model.sizeName`) y `catalog/repository.ts`: leer, comparar y escribir el nombre; vacío se guarda como `null`.
- `RamoScreen.tsx`: «Tamaño de la receta» con Chico, Mediano y Grande; el elegido va en dorado con su check y se quita tocándolo otra vez. Una palabra que ya usa otro tamaño queda apagada. La fila de la receta dice el nombre en lugar de «Normal».
- `10-flujos.md`, `flows/registry.ts` y la galería (P-38).

## Non-goals

- Mostrar el nombre en Cotizar o en la cotización enviada.
- Un nombre libre («Otro») para el tamaño de la receta.
- Migrar ramos existentes: siguen sin nombre.

## Capabilities

### Modified Capabilities

- `product-catalog`: el ramo guarda el nombre opcional del tamaño de su receta.

## Impact

Sin migración de D1: los campos del registro viajan como JSON y el campo es opcional. Un teléfono con la versión anterior valida con su diccionario y rechaza editar un ramo que ya tenga `sizeName` (`bad_fields:sizeName:desconocido`) hasta actualizarse; los ramos sin nombre siguen iguales. Sin dependencias nuevas. Rollback: revertir el PR antes de publicar el APK; si ya hay ramos con nombre, dejar la regla del diccionario y quitar solo la pantalla.
