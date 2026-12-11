# Línea base

En `main` (`a7ff7c3`), `DraftEditor` de `product/app/src/ui/QuoteFlow.tsx` muestra el precio final y «ganas», el motivo cuando el precio difiere y una fila «Precios de temporada · No». Los precios de la regla, el costo y «tu costo ×» solo aparecen al abrir esa fila, que además pide elegir entre precios habituales y de temporada. Junto al precio se repite «Precio de lista».

Cada línea de la receta abre con su nombre un panel con búsqueda; «Quitar … de esta cotización» queda al final del panel, después de la lista. «Quitaste X. Deshacer» aparece al final de la receta, lejos de la línea. El registro de flujos mide F-02 en 10 toques para el caso usual.

El cálculo de precios, las referencias, el autoguardado, la confirmación al salir, el tamaño, el motivo, la clienta y la vista previa no cambian. La medida oculta del precio se superponía al campo en web y recibía el toque.
