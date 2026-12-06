## 1. Estado y hora

- [x] 1.1 En `luz-de-tarde.js`, poner la fase Madrugada dentro de Noche, guardar la elección manual (luz y fase) y calcular la hora solar de Zamora (NOAA). Probar con fechas fijas el 5 de diciembre: 12:00 da Día, 17:00 Atardecer, 18:45 Noche y 03:00 Madrugada.
- [x] 1.2 Retrasar el atributo en `applyAtmosphereAttr`: aplicar la luz por `aplicar(luz, ms)` en cada límite del cielo (300 ms la tinta, 1600 ms Día ↔ Atardecer); sin el módulo, como en #142. Hacer que `theme-color` siga a la luz y a la fase.
- [ ] 1.3 Agregar el script de primera pintura en `index.html`. Evidencia: la captura del primer cuadro con `?ambiente=noche` y con la elección guardada sale en Noche.

## 2. Viaje del cielo

- [x] 2.1 Crear `luz-cielo.js` y `luz-cielo.css`: línea de tiempo T, astro en arco con Resplandor, cielo de espectro, cielo B en reposo, reparto por color y regreso de Noche a Atardecer.
- [x] 2.2 Hacer que las sombras de la casa, el arco de la portada, los marcos de los ramos y las franjas del catálogo sigan a T.
- [ ] 2.3 Cubrir las interrupciones, la pestaña oculta y el movimiento reducido (cambio de una vez). Agregar el modo ligero.

## 3. Motivos y paletas

- [ ] 3.1 Llevar las capas de cada luz a Catálogo, Cómo pedir, Reseñas, Redes y Nosotras (P1-A). Dejar los pétalos solo en Día, con cinco formas, color y brisa moderada, y la ráfaga de la primera música con el motivo de cada luz.
- [ ] 3.2 Poner las lianas de Atardecer en Cómo pedir, con una flor por paso y el enredo sobre el pie, y los pétalos de Día que se juntan sobre el pie.
- [ ] 3.3 Aplicar Día azul, Atardecer rosa con el tinte hacia Durazno y el encabezado sin banda, con el logo por luz. Revisar `emblemSpin` y `data-chroma`.

## 4. Madrugada y toques

- [ ] 4.1 Poner el Zzz en el grupo de sonido: 48 px, `aria-pressed`, oculto fuera de Noche. Mostrar la píldora con el cielo de Madrugada y el guiño de la frase 3 una vez por visita.
- [ ] 4.2 Agregar los toques de Ráfaga en los espacios vacíos: a lo más 6 motivos, al menos 0,28 s entre ráfagas y nada sobre contenido.

## 5. Evidencia

- [ ] 5.1 Extender `qa-luz-de-tarde.mjs`:
  - motivos por página y pétalos solo de Día;
  - el Zzz con teclado y exactamente un radio marcado;
  - la hora solar;
  - las 14 interrupciones;
  - movimiento reducido;
  - primera pintura.
  Correrlo a 1280 y 390 sin errores de consola.
- [ ] 5.2 Medir el contraste cuadro por cuadro en cada viaje y en reposo, a 390 × 844, en Inicio y Reseñas.
- [ ] 5.3 Medir los cuadros lentos del viaje de Día a Noche con la CPU cuatro veces más lenta, contra la landing de #142.
- [ ] 5.4 Correr las QA existentes (`qa-como-pedir`, `qa-nosotras-taller`, `qa-rendimiento-maca --sonido`) y comparar capturas de la portada, el catálogo y Nosotras.
- [ ] 5.5 Hacer la prueba en frío (protocolo 08) de la portada en Día, Atardecer, Noche y Madrugada, y de Cómo pedir en Atardecer. Registrar el veredicto tal como salga.
- [ ] 5.6 Pedir la revisión adversarial de código y diseño a Codex. Corregir todo Blocker y Major.
- [ ] 5.7 Pedir la revisión de Ignacio en la landing local y medir en el S21. Registrar las dos en `evidence.md`.

## 6. Cierre

- [ ] 6.1 Actualizar `landing/README.md` y las guías de residencia que apliquen (`residency-state-review.json`). Registrar el desvío de la persistencia de la luz.
- [ ] 6.2 Completar `readiness.json`, correr `npm run sdd:ready:archive -- --change extend-landing-lights-whole-page --run-local` y resolver cada FAIL.
- [ ] 6.3 Archivar con el OpenSpec local, ajustar los enlaces relativos a la nueva profundidad y abrir el PR. Ignacio aprueba la fusión.
