## Why

La auditoría de F-11 en [10 Flujos](../../../../docs/residencia/ux/10-flujos.md) encontró que cargar el Excel son tres pasos para una decisión y que el resultado no se ve. [#245](https://github.com/IgnacioBarEsp/maca-cotizador/issues/245) lleva P-04 al plan de rediseño [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127). Se eligió por delegación la variante A con los ajustes de la ronda 2.

## What Changes

- «Cargar desde Excel» abre el selector del sistema desde Catálogo; la pantalla llega con el plan: la cifra protagonista, las filas por corregir con su nombre y «Así se van a cargar», con un único botón de contorno en el pie. Sin cinta ni pasos.
- Si se cancela el selector, la misma pantalla ofrece elegir otro archivo, el catálogo completo o pegar celdas; lo pegado se revisa con «Revisar la lista».
- Al cargar, Catálogo pasa a Insumos con lo nuevo primero y marcado «Nuevo», «Deshacer» sobre lo nuevo y «Agregar» en cada fila que quedó fuera, que abre la ficha del insumo con el nombre puesto y el precio enfocado.
- «Nuevo» y «Deshacer» duran hasta salir de Catálogo o la siguiente carga. «Deshacer» quita solo lo de esa carga que sigue igual a la hoja; lo editado después o ya usado en un ramo se queda como está y el aviso lo nombra.
- En la ficha del ramo, «Cotizar este ramo ›» va junto al precio con «te cuesta»; con cambios dice «Guardar y cotizar ›». «Guardar ramo» queda en el pie solo con cambios.
- Una fila sin precio dice «falta el precio».

## Capabilities

### Modified Capabilities

- `product-catalog` actualiza la carga desde Excel, lo que deja en el catálogo y dónde vive cotizar en la ficha del ramo.

## Impact

Interfaz, un mensaje del dominio de importación y documentación. `ImportScreen.tsx`, `CatalogScreen.tsx`, `catalogLoad.ts`, `RamoScreen.tsx`, `InsumoScreen.tsx`, `importMaterialsWithIds` y `undoImport` en `catalog/repository.ts`, el registro de flujos, sus pruebas y dos recorridos en Edge. No cambian el formato del CSV, el paquete del catálogo, el Worker ni el esquema. El riesgo principal era que «Deshacer» quitara algo editado después de cargar; ahora solo quita lo que sigue igual a la hoja y nunca desactiva. Revertir el commit devuelve la carga de tres pasos.
