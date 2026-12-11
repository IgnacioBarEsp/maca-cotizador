# Línea base

En `main` (`0d60ff6`), `Root.tsx` pregunta a la guarda de Catálogo antes de cambiar de pestaña (`canLeaveCurrentTab`). `CatalogScreen` solo le pasa esa guarda a la ficha del ramo (#168). La ficha del insumo y la carga desde Excel no la reciben, así que tocar otra pestaña con cambios sin guardar en un insumo, o con una lista revisada a medias, cambia de pestaña y pierde lo escrito sin avisar.

Dentro de la carga desde Excel, «‹ Catálogo» sale sin preguntar aunque haya una lista lista para cargar. La ficha del insumo ya preguntaba al volver con «‹ Catálogo» (#204).

Un recorrido en jsdom a 360 × 800 sobre `main` dio 2 PASS y 6 FAIL en los casos de pestaña de #264.
