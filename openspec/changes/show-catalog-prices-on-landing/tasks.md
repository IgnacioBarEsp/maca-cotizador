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
- [x] 1.10b Ajustes de Orquestador: dos entregas, P-17 A con grupo solo con ramos encendidos, botón solo en «Fijos», aviso de qué precios se quedan, ramo nuevo en «Fijos» y 3 días sin borrar el congelado; tercera estructura C comparada.
- [ ] 1.11 Capturas y crítica externa de P-16, P-17 y L-04 (Orquestador, después de #222).

## 2. Entrega 1 (después de 1.5, 1.6, 1.8, 1.9 y 1.11)

Interruptor por ramo (P-16 A), modo de la tienda, «Actualizar precios», temporada automática y L-04 A.

- [ ] 2.1 `landing-prices.ts` en `shared`: `publicBasePrice` (factor base, menor tamaño, temporada, motivos de «inseguro»), redondeo y proyección; `RamoScreen.tsx` la usa en lugar de `bouquetPriceForSize` y del cálculo en línea.
- [ ] 2.2 `floral-calendar.ts` en `shared` con las 7 fechas de fábrica; `DEFAULT_SPECIAL_DATES` de la app la importa; pruebas de la ventana: unión sin huecos entre ventanas que se tocan o se enciman, cruce de año y recordatorios editados que no cambian la temporada.
- [ ] 2.3 Prueba de igualdad: catálogo ficticio, centavos de la app (`modelCost`) y del Worker idénticos antes de redondear, en cada ramo y tamaño, con y sin temporada.
- [ ] 2.4 Pruebas de privacidad: esquema cerrado `{version, entorno, generado, comprobado, ramos: {slug: {desde}}}` y centinela en costos, factores, receta, insumos, tamaños, ids internos, notas y `createdBy` (CA-NOT-01).
- [ ] 2.5 Diccionario: `landingSlug` y `landingPrice` en `model` y `landingPriceMode` en `setting`, opcionales, con pruebas de registros viejos sin ellos.
- [ ] 2.6 Worker, cron: `*/5`, marca pendiente derivada de `MAX(seq)` frente a `seqPublicado`, temporada del calendario fijo, `comprobado` cada 12 h, `LANDING_PRICES=off`, `ENTORNO` y escritura solo si cambia; prueba de que `sync.ts` no cambia y de que una falla del recálculo no toca la sincronización.
- [ ] 2.7 Worker, modo «Fijos»: congelado en `meta`, paso de «Al día» a «Fijos» con lo que la página muestra, ramo nuevo con su precio del momento, apagado que se aplica solo, temporada que no mueve lo congelado, y 3 días medidos desde `comprobado` sin borrar el congelado.
- [ ] 2.8 Worker, `POST /api/v1/landing/actualizar`: credencial, solo en «Fijos», una vez por minuto y sin devolver cifras; pruebas de autorización y de que una falla no toca la sincronización.
- [ ] 2.9 Pages: `functions/precios.json.js` con KV `LANDING_PUBLIC`, caché de 60 s, respuesta vacía ante cualquier error y ante `entorno` distinto de `produccion`.
- [ ] 2.10 Landing: `app.js` pide `/precios.json` con `no-store`, ignora `comprobado` de más de 3 días y listas que no sean de producción, pinta L-04 con «El envío va aparte» y vuelve a pedir al regresar a la pestaña después de 5 min; prueba de que el mensaje de WhatsApp no lleva cifra.
- [ ] 2.11 App, P-16: interruptor apagado de fábrica, hoja de confirmación del ramo (sin ligar por nombre), vista previa, aviso de ramo ya ligado y aviso de ramo nuevo en «Fijos».
- [ ] 2.12 App, P-17 A: grupo «Mi página» solo con algún ramo encendido; modo con el aviso de qué precios se quedan; «Actualizar precios» y su fecha solo en «Fijos»; avisos de 30 días y de temporada.
- [ ] 2.13 `ramos.json`, `landing/README.md`, runbook de despliegue (#234: dos namespaces y enlaces por entorno) y flujo F-11.

## 2b. Entrega 2 (sin fecha)

- [ ] 2b.1 Diccionario: `landingFixedCents` en `model` y `landingSeason` en `setting`, opcionales.
- [ ] 2b.2 Cálculo y Worker: el precio fijo gana en los dos modos; `landingSeason: ocultar` deja la lista sin ramos en la ventana; pruebas de esquema y centinela con los campos nuevos.
- [ ] 2b.3 App: precio fijo en la hoja de P-16 con aviso si es menor que el de la ficha; opciones de temporada en P-17.

## 3. Comprobación

- [ ] 3.1 Pruebas de `shared`, `server` y `app`; `node landing/qa-paquete.mjs landing`.
- [ ] 3.2 Prueba de punta a punta con datos ficticios: cambiar un insumo y ver la cifra nueva en la landing local; apagar un ramo y medir cuánto tarda en desaparecer.
- [ ] 3.5 Infra: validar configuración, vista previa del despliegue, `/health`, ensayo de apagado (`LANDING_PRICES=off` y borrar la llave) y prueba de humo en QA.
- [ ] 3.3 Revisión adversarial de código y diseño en contexto limpio.
- [ ] 3.4 `npm run sdd:ready:archive -- --change show-catalog-prices-on-landing --run-local`.
