## 1. Propuesta (esta rama)

- [x] 1.1 Ubicar cómo la landing lee los ramos, dónde se calcula el precio de venta y qué límites tiene el Worker ([base](brownfield-baseline.md)).
- [x] 1.2 Diseño con dos variantes del cálculo, dos de interfaz por pantalla y recomendación ([diseño](design.md)); filas P-16 y L-04 en la galería como «prototipo».
- [x] 1.3 `npm run openspec:validate` y `npm run project-os:check` en la rama.
- [x] 1.4 Issue #274 con la historia original de Ignacio; su número en `readiness.json` y en la revisión de residencia.
- [ ] 1.5 `npm run sdd:ready:propose -- --issue 274` (usa GraphQL; correr en la PC de Ignacio).
- [ ] 1.6 Respuesta de MACA a las tres [preguntas](design.md#preguntas-para-maca).
- [x] 1.7 Elección: variante 1 y P-16 A por Orquestador (#274); L-04 A por delegación.
- [ ] 1.8 Capturas a 360 × 800 de P-16 y L-04 con datos ficticios y crítica externa (Orquestador).
- [ ] 1.9 #222 en `main`; #256 y #268 fusionados. Hasta entonces, sin código.
- [x] 1.10 Idea de Ignacio del 11 dic: modos «Al día» y «Fijos», «Actualizar precios», precio fijo por ramo y temporada ocultable en el diseño; P-17 A por delegación.
- [ ] 1.11 Capturas y crítica externa de P-17 (Orquestador).

## 2. Cambio (después de 1.5, 1.6, 1.8, 1.9 y 1.11)

- [ ] 2.1 `landing-prices.ts` en `shared`: `publicBasePrice` (factor base, menor tamaño, temporada, motivos de «inseguro»), redondeo y proyección; `RamoScreen.tsx` la usa en lugar de `bouquetPriceForSize` y del cálculo en línea.
- [ ] 2.1b `floral-calendar.ts` en `shared` con las 7 fechas de fábrica; `DEFAULT_SPECIAL_DATES` de la app la importa; pruebas de la ventana: unión sin huecos entre ventanas que se tocan o se enciman, cruce de año y recordatorios editados que no cambian la temporada.
- [ ] 2.2 Prueba de igualdad: catálogo ficticio, centavos de la app (`modelCost`) y del Worker idénticos antes de redondear, en cada ramo y tamaño, con y sin temporada.
- [ ] 2.3 Pruebas de privacidad: esquema cerrado `{version, entorno, generado, comprobado, ramos: {slug: {desde}}}` y centinela en costos, factores, receta, insumos, tamaños, ids internos, notas y `createdBy` (CA-NOT-01).
- [ ] 2.4 Diccionario: `landingSlug` y `landingPrice` opcionales en `model`, con pruebas de registros viejos sin ellos.
- [ ] 2.5 Worker: cron `*/5`, marca pendiente derivada de `MAX(seq)` frente a `seqPublicado`, temporada desde el calendario floral fijo de `shared`, `comprobado` cada 12 h, `LANDING_PRICES=off`, `ENTORNO` y escritura solo si cambia; prueba de que `sync.ts` no cambia y de que una falla del recálculo no toca la sincronización.
- [ ] 2.6 Pages: `functions/precios.json.js` con KV `LANDING_PUBLIC`, caché de 60 s, respuesta vacía ante cualquier error y ante `entorno` distinto de `produccion`.
- [ ] 2.7 Landing: `app.js` pide `/precios.json` con `no-store`, ignora `comprobado` de más de 3 días y listas que no sean de producción, pinta L-04 con «El envío va aparte» y vuelve a pedir al regresar a la pestaña después de 5 min; prueba de que el mensaje de WhatsApp no lleva cifra.
- [ ] 2.8 App: interruptor apagado de fábrica, hoja de confirmación del ramo (sin ligar por nombre), vista previa y aviso de ramo ya ligado en `RamoScreen.tsx` (P-16).
- [ ] 2.10 Diccionario: `landingFixedCents` en `model`, `landingPriceMode` y `landingSeason` en `setting`; el cálculo usa el precio fijo cuando existe.
- [ ] 2.11 Worker: modo `guardado` con congelado en `meta`, apagado que se aplica solo en los dos modos, temporada `ocultar`, y `POST /api/v1/landing/actualizar` con credencial, una vez por minuto y sin devolver cifras; pruebas de autorización y de que una falla no toca la sincronización.
- [ ] 2.12 App: P-17 en Precios y descuentos (modo, temporada, botón, última actualización) y precio fijo con aviso si es menor que el de la ficha en la hoja de P-16.
- [ ] 2.9 `ramos.json`, `landing/README.md`, runbook de despliegue (#234: dos namespaces y enlaces por entorno) y flujo F-11.

## 3. Comprobación

- [ ] 3.1 Pruebas de `shared`, `server` y `app`; `node landing/qa-paquete.mjs landing`.
- [ ] 3.2 Prueba de punta a punta con datos ficticios: cambiar un insumo y ver la cifra nueva en la landing local; apagar un ramo y medir cuánto tarda en desaparecer.
- [ ] 3.5 Infra: validar configuración, vista previa del despliegue, `/health`, ensayo de apagado (`LANDING_PRICES=off` y borrar la llave) y prueba de humo en QA.
- [ ] 3.3 Revisión adversarial de código y diseño en contexto limpio.
- [ ] 3.4 `npm run sdd:ready:archive -- --change show-catalog-prices-on-landing --run-local`.
