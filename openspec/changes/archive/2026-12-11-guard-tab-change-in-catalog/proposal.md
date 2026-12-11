## Why

[#264](https://github.com/IgnacioBarEsp/maca-cotizador/issues/264): tocar otra pestaña mientras se edita un insumo o se carga una lista desde Excel pierde el trabajo sin avisar. La ficha del ramo ya pregunta desde #168; el insumo y la carga deben hacer lo mismo.

## What Changes

- `CatalogScreen` pasa la guarda de pestaña a la ficha del insumo y a la carga desde Excel, como ya hacía con la del ramo. `Root.tsx` no cambia.
- La ficha del insumo con cambios abre la ventana que ya tenía para «‹ Catálogo», con «Descartar cambios» en rojo y «Seguir editando». «Descartar cambios» sigue a la pestaña tocada.
- La carga desde Excel con filas listas para cargar, o con una lista que se está pegando, abre la ventana de la casa desde «‹ Catálogo»: «¿Salir sin cargar la lista?», «Descartar la carga» en rojo y «Seguir con la carga». Lo hace al tocar otra pestaña y al tocar «‹ Catálogo».
- Sin nada que perder, la pestaña cambia y «‹ Catálogo» sale sin preguntar. Eso incluye la carga que falló, «Corrige el archivo en Excel» y el catálogo rechazado.
- Mientras se guarda o se carga, el toque de pestaña se ignora, como en el ramo.
- Delta de `product-experience`: el requisito de las salidas sin guardar suma la pestaña en el insumo y la salida de la carga desde Excel.

## Capabilities

### Modified Capabilities

- `product-experience` actualiza «Notices, sections, states and unsaved exits keep the house look».

## Impact

`product/app/src/ui/CatalogScreen.tsx`, `InsumoScreen.tsx`, `ImportScreen.tsx`, el nuevo `tabLeave.ts`, `flows/registry.ts`, pruebas y documentación. No cambian datos guardados, esquema ni Worker. Revertir el PR basta como rollback.
