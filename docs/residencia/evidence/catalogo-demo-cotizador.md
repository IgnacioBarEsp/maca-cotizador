# Catálogo ficticio para la prueba del cotizador

Catálogo de demostración del [issue #112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112). Los ramos, recetas y precios se inventaron para probar la app. Las descripciones de esta tabla se pueden compartir en una cotización de prueba.

1. En una instalación de prueba con el catálogo vacío, abre **Más → Cargar mi lista de Excel**. En la web, usa **Elegir archivo** para seleccionar el [CSV de flores e insumos](../../../product/shared/test/fixtures/catalogo-demo-cotizador.csv). En el teléfono, pega las celdas con sus encabezados en **Tu lista**. Pulsa **Revisar la lista** y confirma que haya 20 filas listas para cargar.
2. En **Catálogo → Ramos → Agregar un ramo**, crea cada receta con las cantidades de la tabla. Deja cada línea en su unidad inicial (tallos, pliegos, metros, piezas o varitas). Escribe la descripción en **Más opciones**. En **Rosas rojas y eucalipto**, crea también el tamaño «Grande» con valor 2.
3. Usa **Elegir de tus fotos** para cargar el WebP indicado y pulsa **Guardar ramo**. Conserva las imágenes y los manifiestos en la evidencia local.

| Ramo | Descripción pública | Receta | Foto |
|---|---|---|---|
| Rosas rojas y eucalipto | Dos docenas de rosas rojas con eucalipto y papel kraft. | 24 × Rosa roja + 4 × Eucalipto + 2 × Papel kraft + 1 × Listón satinado + 1 × Tarjeta de dedicatoria | `demo-rosas-rojas.webp` · semilla 201 |
| Rosas pastel y lisianthus | Rosas rosa pastel con lisianthus blanco y nube. | 10 × Rosa rosa + 6 × Lisianthus blanco + 3 × Nube blanca + 2 × Papel kraft + 1 × Listón satinado | `demo-rosas-pastel.webp` · semilla 202 |
| Girasoles y manzanilla | Girasoles con manzanilla blanca y espigas de trigo. | 5 × Girasol + 6 × Manzanilla blanca + 4 × Trigo seco + 2 × Papel kraft + 1 × Listón satinado | `demo-girasoles.webp` · semilla 203 |
| Rosas blancas y hortensia azul | Rosas blancas con hortensias azules y eucalipto. | 8 × Rosa blanca + 3 × Hortensia azul + 3 × Eucalipto + 2 × Papel kraft + 1 × Listón satinado | `demo-blanco-hortensia.webp` · semilla 204 |
| Tulipanes amarillos y ruscus | Tulipanes amarillos y ramas verdes de ruscus. | 8 × Tulipán amarillo + 5 × Ruscus + 2 × Papel kraft + 1 × Listón satinado | `demo-tulipanes.webp` · semilla 205 |
| Silvestre de lavanda | Lavanda, margaritas blancas y delphinium azul. | 8 × Lavanda + 6 × Margarita blanca + 4 × Delphinium azul + 2 × Papel kraft + 1 × Listón satinado | `demo-silvestres.webp` · semilla 206 |
| Gerberas coral y eucalipto | Gerberas color coral con hojas de eucalipto. | 7 × Gerbera coral + 4 × Eucalipto + 2 × Papel kraft + 1 × Listón satinado | `demo-gerberas-coral.webp` · semilla no registrada |
| Claveles durazno y nube | Claveles color durazno con nube blanca. | 12 × Clavel durazno + 4 × Nube blanca + 2 × Papel kraft + 1 × Listón satinado | `demo-claveles-durazno.webp` · semilla no registrada |

Las ocho fotos se generaron localmente en ComfyUI con el flujo `imagen-producto-flux` (FLUX.1 dev FP8). Las seis primeras conservan en su manifiesto el texto de generación, las semillas y la configuración de 1024 × 768 px, 20 pasos y guía 3.5. Las cantidades de la tabla se usan para la prueba de precios.
