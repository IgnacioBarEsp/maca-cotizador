## Why
La landing ya lee «Mi página», pero no todo lo que publica el taller cabe en ella: la portada solo puede ocultar ramos, el mazo de reseñas y sus contadores suponen 15 y las publicaciones salen sin su vista previa ([#690](https://github.com/IgnacioBarEsp/maca-cotizador/issues/690)).

## What Changes
- La portada toma los tres ramos que elige el taller.
- El mazo de reseñas, su cajón y los contadores usan el número real de reseñas.
- Las publicaciones de Instagram y Facebook usan la vista previa oficial; las de TikTok, la foto que sube el taller. El blog va en su sección.
- Las fotos de Nosotras, de los ramos y de las publicaciones entran al marco que ya existe.
- La función de Pages reenvía además los modelos 3D que sube el taller, con las mismas reglas que las fotos.

## Capabilities
### New Capabilities
Ninguna.
### Modified Capabilities
- `public-florist-showcase`: qué muestra la landing cuando el taller publica cada grupo y cuando no lo ha hecho.

## Impact
Superficies: ui, backend-api y documentation. Archivos: `landing/pagina-datos.js`, `app.js`, `landings.js`, `landings-vistas.js`, sus hojas de estilo, `index.html` y `functions/datos/[[ruta]].js`; pruebas en `product/shared/test/`. Dependencias: ninguna. Riesgos: un dato inesperado que deje un hueco y una foto que descuadre un marco. Rollback: revertir el PR y volver en Pages a `5bebab4f`. No incluye cambiar marcos, colores, textos fijos ni la CSP.
