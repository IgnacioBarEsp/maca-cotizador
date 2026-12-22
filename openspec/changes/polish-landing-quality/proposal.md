## Why
Ignacio pidió corregir lo que PageSpeed y la prueba de resultados enriquecidos de Google todavía señalan, hacer satisfactorio el 3D con el dedo y arreglar un título encimado en Nosotras ([#663](https://github.com/IgnacioBarEsp/maca-cotizador/issues/663)).

## What Changes
- El ramo abierto en 3D usa toda la tarjeta en el celular y una columna de unos 800 px en escritorio. Un dedo gira en los dos sentidos, dos dedos acercan, doble toque acerca o regresa, y «atrás» vuelve a la foto. Un toque en el ramo de la vitrina lo abre así.
- En Nosotras, el título de «El taller» queda bajo la línea de pestañas en cualquier alto de pantalla.
- La página lleva solo los estilos que pinta en reposo; la hoja completa llega con el primer gesto. Los apartados viajan en `landings-vistas.js`, que se pide después.
- CSP con `strict-dynamic` y Trusted Types, HSTS con precarga y COOP.
- Logotipo y fotos al tamaño en que se ven, sin animaciones invisibles ni lecturas que fuercen el acomodo.
- Datos para Google con `priceRange` y nombres distintos para enlaces con destinos distintos.

## Capabilities
### New Capabilities
- `landing-3d-interaction`: cómo se gira, se acerca y se sale de un ramo en 3D.
### Modified Capabilities
- `landing-loading-states`: la hoja completa llega con el primer gesto y los apartados se piden aparte.
- `landing-public-discovery`: datos del negocio con rango de precio en texto.

## Impact
Superficies: ui, infra-deploy y documentation. Archivos de `landing/`; la app no cambia. Dependencias: ninguna nueva. Riesgos: un estilo que falte antes del primer gesto, un recurso que la CSP bloquee o un gesto que choque con el del sistema. Rollback: volver a publicar `da68d896` en Pages y revertir el PR. No incluye cambios de textos, sonidos, precios, horarios ni Mi página conectada.
