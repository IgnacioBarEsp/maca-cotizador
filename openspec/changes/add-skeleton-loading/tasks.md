## 1. Base

- [x] 1.1 Ubicar el texto raro de Redes, el catálogo vacío y las esperas reales de la app ([base](brownfield-baseline.md)).

## 2. Cambio

- [x] 2.1 Landing: esqueleto, estado listo y error en las tarjetas de Redes (L-03).
- [x] 2.2 Landing: tarjetas de esqueleto en el catálogo, ocultas sin JavaScript; versiones `?v=20261211l03`.
- [x] 2.3 App: `SkeletonBlock`, `useSkeletonDelay` y `photoView`; `Photo` y `PhotoPicker` con `pending` (P-14).
- [x] 2.4 App: catálogo, «Desde un ramo», cotización, detalle del pedido y fichas de ramo e insumo pasan la espera.

## 3. Comprobación

- [x] 3.1 `npx tsc --noEmit` y `npm test` en `product/app`; pruebas nuevas en `skeletonState.test.ts`.
- [x] 3.2 `node landing/qa-paquete.mjs landing`: mismo resultado que en `main` (las tres fallas son fotos no versionadas).
- [ ] 3.3 Capturas a 360 × 800 de L-03 y P-14 y medición de la espera de fotos en un teléfono.
- [ ] 3.4 Crítica externa y revisión adversarial de código y diseño en contexto limpio.
- [x] 3.5 Issue [#269](https://github.com/IgnacioBarEsp/maca-cotizador/issues/269) en `readiness.json`, la revisión de residencia, la galería y E-068.
- [x] 3.7 Corregir la revisión de `ae12aaf` (0 Blocker, 5 Major, 4 Minor): enlace al perfil fijo, altura por formato,
  iframe fuera del teclado, plazo de la foto sobre la descarga completa, catálogo sin esperar modelos y con topes, un
  solo anuncio, sin hueco sin JavaScript, plazo en pausa con la pestaña oculta, pulso solo tras 1 s.
- [x] 3.8 Traer `main` `5332fde` con una fusión normal y corregir la revisión de `e4d9d8e` (0 Blocker, 2 Major, 6 Minor):
  una sola salida por tarjeta (Ignacio), anuncio y ocupado solo con tarjetas cuyo plazo arrancó, aviso cuando todo
  falla, `embed.js` sin esperar la lista y con reintento, tope a `publicaciones.json`, 3D en un diálogo ya abierto.
- [ ] 3.6 `npm run sdd:ready:archive` tras capturas, crítica externa y revisión adversarial.
