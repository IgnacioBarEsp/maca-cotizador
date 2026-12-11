# Línea base

En `main` (`1213419`), `HomeScreen.tsx` pregunta «¿Qué cotizamos hoy?» desde #208, pero la spec viva y `test-quote-entry.mjs` piden «¿Qué vamos a cotizar hoy?». El change `app-soul-foundations` no llevó delta de `product-experience`.

Seis recorridos leen `landing/assets/fotos/demo-rosas-pastel.webp`, que se movió a `docs/residencia/landing-archivo/assets/fotos/`, así que fallan antes de abrir Edge. Al corregir la ruta aparecen esperas atrasadas en tres de ellos y en `test-quote-entry`. `test-quote-editor` no depende de esa ruta y falla por un regreso que cambió en #238.

El [PR #248](https://github.com/IgnacioBarEsp/maca-cotizador/pull/248) corrige la foto en los recorridos de Catálogo y en `test-quote-entry`.
