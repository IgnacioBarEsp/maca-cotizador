# Línea base (brownfield)

- **Flores e insumos:** la app los importa desde CSV o celdas pegadas (`catalog-import.ts`, «Cargar mi lista de Excel»), con reporte por línea (CA-CAT-07).
- **Ramos:** se crean uno por uno en «Ramo». No hay carga de recetas ni de fotos en lote.
- **Fotos:** `images.ts` las guarda cifradas en el teléfono y las sube a KV después de cada sincronización correcta (#110).
- **Datos reales:** el catálogo de MACA está en la carpeta privada (fichas, hoja de cotizar y listado), sin normalizar. D-019 frena los datos personales, no el catálogo.
- **Fuera de esta línea base:** el servidor, el protocolo y el modelo de datos no cambian.
