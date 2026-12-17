# Línea base

En aa21c78a y en la base de pruebas 0a9d9915 la landing expone un catálogo y recursos propios. La especificación describe navegación y medios. Falta una prueba aislada que verifique la frontera de una revisión confirmada sin conectar el taller ni cambiar el sitio.

- `openspec/specs/public-florist-showcase/spec.md`
- `landing/README.md`
- `product/shared/package.json`

La prueba modela el catálogo, no la página completa. La integración exigirá comprobar por separado el renderizador público, textos, orden de secciones, Blog, Redes, reseñas y recursos en la URL autorizada.
