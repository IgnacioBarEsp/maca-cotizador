## 1. Propuesta (esta rama)

- [x] 1.1 Ubicar cómo la landing lee los ramos, dónde se calcula el precio de venta y qué límites tiene el Worker ([base](brownfield-baseline.md)).
- [x] 1.2 Diseño con dos variantes del cálculo, dos de interfaz por pantalla y recomendación ([diseño](design.md)); filas P-16 y L-04 en la galería como «prototipo».
- [x] 1.3 `npm run openspec:validate` y `npm run project-os:check` en la rama.
- [ ] 1.4 Issue con la historia original de Ignacio y su número en `readiness.json` y en la revisión de residencia.
- [ ] 1.5 `npm run sdd:ready:propose -- --issue <número>` (usa GraphQL; correr en la PC de Ignacio).
- [ ] 1.6 Respuesta de MACA a las tres [preguntas](design.md#preguntas-para-maca).
- [ ] 1.7 Capturas a 360 × 800 de P-16 A/B y L-04 A/B con datos ficticios, crítica externa y elección.

## 2. Cambio (después de la elección)

- [ ] 2.1 `landing-prices.ts` en `shared`: proyección pública, redondeo y «desde», con prueba centinela (CA-NOT-01).
- [ ] 2.2 Diccionario: `landingSlug` y `landingPrice` opcionales en `model`, con pruebas de registros viejos sin ellos.
- [ ] 2.3 Worker: recálculo al final del push que toca el catálogo, marca `pendiente`, cron diario, `LANDING_PRICES=off` y escritura solo si cambia.
- [ ] 2.4 Pages: `functions/precios.json.js` con KV `LANDING_PUBLIC`, caché de 60 s y respuesta vacía ante cualquier error.
- [ ] 2.5 Landing: `app.js` pide `/precios.json`, ignora listas de más de 3 días, pinta L-04 y vuelve a pedir al regresar a la pestaña después de 5 min.
- [ ] 2.6 App: interruptor, vista previa y hoja de ramos de la página en `RamoScreen.tsx` (P-16).
- [ ] 2.7 `ramos.json`, `landing/README.md`, runbook de despliegue (#234) y flujo F-11.

## 3. Comprobación

- [ ] 3.1 Pruebas de `shared`, `server` y `app`; `node landing/qa-paquete.mjs landing`.
- [ ] 3.2 Prueba de punta a punta con datos ficticios: cambiar un insumo y ver la cifra nueva en la landing local.
- [ ] 3.3 Revisión adversarial de código y diseño en contexto limpio.
- [ ] 3.4 `npm run sdd:ready:archive -- --change show-catalog-prices-on-landing --run-local`.
