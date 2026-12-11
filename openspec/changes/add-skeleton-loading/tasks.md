## 1. Base

- [x] 1.1 Ubicar el texto raro de Redes, el catálogo vacío y las esperas reales de la app ([base](brownfield-baseline.md)).

## 2. Cambio

- [x] 2.1 Landing: esqueleto, estado listo y error con enlace al perfil en las tarjetas de Redes (L-03).
- [x] 2.2 Landing: tarjetas de esqueleto en el catálogo, ocultas sin JavaScript; versiones `?v=20261211l03`.
- [x] 2.3 App: `SkeletonBlock`, `useSkeletonDelay` y `photoView`; `Photo` y `PhotoPicker` con `pending` (P-14).
- [x] 2.4 App: catálogo, «Desde un ramo», cotización, detalle del pedido y fichas de ramo e insumo pasan la espera.

## 3. Comprobación

- [x] 3.1 `npx tsc --noEmit` y `npm test` en `product/app`; pruebas nuevas en `skeletonState.test.ts`.
- [x] 3.2 `node landing/qa-paquete.mjs landing`: mismo resultado que en `main` (las tres fallas son fotos no versionadas).
- [ ] 3.3 Capturas a 360 × 800 de L-03 y P-14 y medición de la espera de fotos en un teléfono.
- [ ] 3.4 Crítica externa y revisión adversarial de código y diseño en contexto limpio.
- [ ] 3.5 Abrir el issue, completar `readiness.json`, galería y E-068, y `npm run sdd:ready:archive`.
