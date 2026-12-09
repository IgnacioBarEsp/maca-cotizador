## 1. Estado y hora

- [x] 1.1 En `luz-de-tarde.js`, poner la fase Madrugada dentro de Noche, guardar la elección manual (luz y fase) y calcular la hora solar de Zamora (NOAA). Probar con fechas fijas el 5 de diciembre: 12:00 da Día, 17:00 Atardecer, 18:45 Noche y 03:00 Madrugada.
- [x] 1.2 Retrasar el atributo en `applyAtmosphereAttr`: aplicar la luz por `aplicar(luz, ms)` en cada límite del cielo (300 ms la tinta, 1600 ms Día ↔ Atardecer); sin el módulo, como en #142. Hacer que `theme-color` siga a la luz y a la fase.
- [x] 1.3 Agregar el script de primera pintura en `index.html`. Evidencia: la captura del primer cuadro con `?ambiente=noche` y con la elección guardada sale en Noche. Evidencia (8 dic): el atributo, la fase y `theme-color` se ponen antes de que existan `header` y `main`, en tres casos: `?ambiente=noche`, Noche guardada y Madrugada guardada.

## 2. Viaje del cielo

- [x] 2.1 Crear `luz-cielo.js` y `luz-cielo.css`: línea de tiempo T, astro en arco con Resplandor, cielo de espectro, cielo B en reposo, reparto por color y regreso de Noche a Atardecer.
- [x] 2.2 Hacer que las sombras de la casa, el arco de la portada, los marcos de los ramos y las franjas del catálogo sigan a T.
- [x] 2.3 Cubrir las interrupciones, la pestaña oculta y el movimiento reducido (cambio de una vez). Agregar el modo ligero. Evidencia (8 dic): con movimiento reducido llega a Noche en 60 ms o menos y sin cruce; con la pestaña oculta a media travesía termina en Noche en 150 ms; en modo ligero no hay pétalos, brisa ni estrellas animadas.

## 3. Motivos y paletas

- [x] 3.1 Llevar las capas de cada luz a Catálogo, Cómo pedir, Reseñas, Redes y Nosotras (P1-A). Dejar los pétalos solo en Día, con cinco formas, color y brisa moderada, y la ráfaga de la primera música con el motivo de cada luz. Hecho (8 dic): capas por luz en las 5 vistas y pétalos solo en Día (8 en escritorio, 5 en celular). Cerrado (10 dic) con la landing aprobada (Ignacio, 10 dic: «todas las desiciones de diseño ya quedaron aprobadas […] ya la landing está lista para producción, ya probé con el S21 y ya había aprobado los diseños»): los pétalos quedan con sus formas actuales y Nosotras va sin pétalos. La spec y el diseño se ajustaron a lo aprobado.
- [x] 3.2 Poner las lianas de Atardecer en Cómo pedir, con una flor por paso y el enredo sobre el pie, y los pétalos de Día que se juntan sobre el pie. Desvío (6 dic): Ignacio pidió apagar las lianas porque chocaban con las ramas de los costados. La regla quedó comentada. Decidido (10 dic): no vuelven. Con la landing aprobada, la spec y el diseño se ajustaron: en Cómo pedir, Atardecer usa las ramas de `ramas-tarde.js`.
- [x] 3.3 Aplicar Día azul, Atardecer rosa con el tinte hacia Durazno y el encabezado sin banda, con el logo por luz. Revisar `emblemSpin` y `data-chroma`. Evidencia (8 dic): encabezado transparente sin borde ni sombra en las 4 luces; cielo y `theme-color` medidos por luz; `emblemSpin` solo durante la cortina; `data-chroma` respetado.

## 4. Madrugada y toques

- [x] 4.1 Poner el Zzz en el grupo de sonido: 48 px, `aria-pressed`, oculto fuera de Noche. Mostrar la píldora con el cielo de Madrugada y el guiño de la frase 3 una vez por visita. Evidencia (8 dic): 48 × 48, oculto en Día y Atardecer; con Enter cambia `aria-pressed` y queda un solo radio marcado; el susurro sale una vez por visita.
- [x] 4.2 Agregar los toques de Ráfaga en los espacios vacíos: a lo más 6 motivos, al menos 0,28 s entre ráfagas y nada sobre contenido. Evidencia (8 dic): 6 motivos por ráfaga; un toque a los 150 ms se ignora y otro a los 450 ms sí suelta; a los 1,3 s no quedan nodos.

## 5. Evidencia

- [x] 5.1 Extender `qa-luz-de-tarde.mjs`: Falta (8 dic): la cobertura existe, pero repartida entre `qa-regresiones-r10` y la sonda privada `tareas-195`. Faltan las 14 interrupciones y llevarla a `qa-luz-de-tarde.mjs`. Hecho (10 dic): las 14 interrupciones (7 casos por radio y por toque a 1280, y por radio a 390) ya están en `qa-luz-de-tarde.mjs`; 21 de 21 PASS, sin errores («Cierre del red team: correcciones y QA (10 dic, sesión principal)»).
  - motivos por página y pétalos solo de Día;
  - el Zzz con teclado y exactamente un radio marcado;
  - la hora solar;
  - las 14 interrupciones;
  - movimiento reducido;
  - primera pintura.
  Correrlo a 1280 y 390 sin errores de consola.
- [x] 5.2 Medir el contraste cuadro por cuadro en cada viaje y en reposo, a 390 × 844, en Inicio y Reseñas. Evidencia (8 dic): WARN. En reposo y en los viajes sin Noche pasa (6,4:1 o más). En los viajes con Noche, el h1 y el lead bajan del umbral durante 0,1 a 0,6 s mientras la tinta cruza; el mínimo es 1,0:1. Ignacio decide.
- [x] 5.3 Medir los cuadros lentos del viaje de Día a Noche con la CPU cuatro veces más lenta, contra la landing de #142. Evidencia (8 dic): con la CPU 4× más lenta, p95 de 20,8 ms frente a 74,9 ms de #142, y 13 cuadros de más de 50 ms frente a 22. El S21 sigue pendiente (WARN).
- [x] 5.4 Correr las QA existentes (`qa-como-pedir`, `qa-nosotras-taller`, `qa-rendimiento-maca --sonido`) y comparar capturas de la portada, el catálogo y Nosotras. Evidencia (8 dic): `qa-como-pedir --pruebas`, `qa-nosotras-taller` y `qa-rendimiento-maca --cortina --sonido` en PASS con 0 errores; capturas por luz de la portada, el catálogo y Nosotras.
- [x] 5.5 Hacer la prueba en frío (protocolo 08) de la portada en Día, Atardecer, Noche y Madrugada, y de Cómo pedir en Atardecer. Registrar el veredicto tal como salga. Evidencia (8 dic): portada PASA en frío en las 4 luces; primer vistazo PASA en Noche y Madrugada y FALLA en Día y Atardecer (el WhatsApp relleno va antes del texto; decide Ignacio). Cómo pedir en Atardecer: FALLA con la decisión 23; con la decisión 24, PASA y PASA. La primera corrida, mal configurada (velo de primera visita), se registró aparte.
- [x] 5.6 Pedir la revisión adversarial de código y diseño a Codex. Corregir todo Blocker y Major. Falta (8 dic): la revisión de dos mitades del 8 dic (kimi, porque Codex no tenía cuota) cubrió solo el grupo 8. Hecho (10 dic): con el acuerdo de Ignacio, una sesión de Claude en contexto limpio hizo el red team de dos mitades sobre todo el cambio y encontró 0 Blocker y 2 Major. RT-C01 está corregido; Ignacio aceptó RT-C02 («Revisión adversarial de dos mitades (red team, 10 dic)» y «Cierre del red team: correcciones y QA (10 dic, sesión principal)»).
- [x] 5.7 Pedir la revisión de Ignacio en la landing local y medir en el S21. Registrar las dos en `evidence.md`. Hecho (6–8 dic): Ignacio revisó la landing local en varias rondas (ronda 8, grupo 8 y decisión 24). Hecho (S21): la sonda por adb del 10 dic midió Luz C, Shhh B y Letras C con toques reales del sistema y 0 errores («Prueba en el S21 de Luz C, Shhh B, Letras C y el arreglo de gestos»), e Ignacio probó la pasada de producción en el S21 («Aceptación de los FALLA viejos y prueba en el S21»).

## 6. Regresiones posteriores a la auditoría (7 dic 2026)

- [x] 6.1 Restaurar los destellos de color de la cortina de Madrugada y corregir el viaje Atardecer ↔ Noche sin flash blanco, también en modo ligero. Evidencia: paleta computada, muestras de color durante el viaje completo y ausencia de saltos. Evidencia (8 dic): `qa-regresiones-r10` en modo normal y una copia con `ligero=1`: destellos, paleta y viaje sin blanco en PASS. En modo ligero la cortina va hasta 80 ms atrás del cielo, por diseño (WARN).
- [x] 6.2 Reducir los controles 3D con puntero grueso, dejar WhatsApp visible en el primer encuadre y mejorar rieles y visor de reseñas móvil sin cambiar su contenido. Evidencia: geometría y acciones a 360 × 800 y 390 × 844. Evidencia (8 dic): `qa-regresiones-r10` en PASS a 360 × 800 y 390 × 844 (controles 3D, CTA del ramo, reseña en el primer encuadre).
- [x] 6.3 Investigar y prototipar 2–3 alternativas sanitizadas para Nosotras móvil con dibujo ligado al scroll; Ignacio elige antes de integrar. Separar la corrección de solapamientos y comprobar también escritorio y movimiento reducido. Hecho (8 dic): 0 solapes a 390 en 6 puntos del recorrido. Cerrado sin prototipos (10 dic): Ignacio aprobó Nosotras como está, con la landing lista para producción. El dibujo ligado al scroll queda fuera de este cambio.
- [x] 6.4 Anclar el susurro de Madrugada al Zzz, hacerlo breve, con fundido, descarte al interactuar y oculto para lectores de pantalla. Falla (8 dic): es breve, tiene fundido, se descarta al tocar y está oculto al lector. Pero a 390 tapa el logo en lugar de quedar junto al Zzz. Pasa a la tanda 2 como K-16. Cerrada con K-16 C (8 dic, grupo 9): en escritorio queda a 10 px bajo el Zzz y en celular va centrado, 14 px sobre el dock, como eligió Ignacio. A 390 no tapa el logo; sigue breve, se quita al tocar y está oculto al lector.
- [x] 6.5 Bajar el hold lunar a 600 ms. Evidencia negativa: 350 ms no activa; positiva: a 850 ms la luna ya se separó y al soltar entra Madrugada (el diseño confirma al soltar; evidencia del 8 dic).
- [x] 6.6 Reanudar los pétalos al volver a Día tras recorrer vistas, pistas y ambientes, sin duplicados ni animaciones huérfanas. Evidencia (8 dic): `qa-regresiones-r10` en PASS: 5 nodos, caída y giro reanudados, sin duplicados.
- [x] 6.7 Acotar las letras a 6 s, hacer su limpieza robusta y ampliar los huecos a márgenes junto a texto y superficies transparentes sin tapar controles. Prototipar alternativa móvil solo si sigue haciendo falta una superficie nueva. Evidencia (8 dic): 6 s como máximo y limpieza robusta. Además se arregló un choque intermitente con el mazo de Reseñas (las letras vuelven a medir los obstáculos cada 250 ms): `qa-letras-madrugada` pasa 4 de 4.
- [x] 6.8 Decidir las ráfagas por el punto tocado: permitir aire junto a texto y contenedores transparentes; seguir ignorando controles, medios físicos y chrome. Añadir casos positivos y negativos a QA. Evidencia (8 dic): `qa-regresiones-r10` en PASS: el texto no bloquea la ráfaga, un botón sí la bloquea y con movimiento reducido no hay toques.
- [x] 6.9 Registrar evidencia de las regresiones, correr las sondas existentes y la nueva, revisar código y diseño con una revisión adversarial de dos mitades y dejar la validación física del S21 como pendiente manual explícita. Falta (8 dic): la evidencia y las sondas ya están; falta la revisión de dos mitades de este grupo. Hecho (10 dic): la cubre el red team de dos mitades de 5.6.

## 7. Cierre

- [x] 7.1 Actualizar `landing/README.md` y las guías de residencia que apliquen (`residency-state-review.json`). Registrar el desvío de la persistencia de la luz. Hecho (10 dic): la sección «Luz de tarde» del README describe el control, la hora de Zamora, la luz guardada (el desvío de #195) y el enlace que manda. «Pendientes para publicar» suma las copias del celular y `Range`. `residency-state-review.json` ya revisó las seis guías; la 04 recibe el hito al archivar.
- [ ] 7.2 Completar `readiness.json`, correr `npm run sdd:ready:archive -- --change extend-landing-lights-whole-page --run-local` y resolver cada FAIL.
- [ ] 7.3 Archivar con el OpenSpec local, ajustar los enlaces relativos a la nueva profundidad y abrir el PR. Ignacio aprueba la fusión.


## 8. Pulido de craft (auditoría del 8 dic 2026)

- [x] 8.1 Movimiento reducido: Cómo pedir toma la superficie de cada luz y el encabezado queda sin banda (CR-01). Evidencia: contraste 0 fallas en Día y Atardecer con movimiento reducido.
- [x] 8.2 Velo de bienvenida y tinta de su frase por luz (CR-02). Evidencia: fondo y tinta medidos en las 4 luces.
- [x] 8.3 Encabezado a 360/375 sin choque en Noche y Madrugada, variante A (CR-07). Evidencia: 8 px de hueco a 360, 375 y 390; altura del encabezado igual en las 4 luces.
- [x] 8.4 Madrugada sin desborde horizontal en tablet (CR-08). Evidencia: `scrollWidth = innerWidth` en 6 viewports × 4 luces.
- [x] 8.5 Datos ciertos: «Mapa» en lugar del emoji, usuario de Instagram en minúsculas, técnica sin repetir y pie sin cortes (CR-12, CR-05, CR-10, CR-14).
- [x] 8.6 Entrada y salida del panel de sonido y salida del visor de reseñas (CR-03, CR-11). Evidencia: muestreo cuadro a cuadro, normal y reducido.
- [x] 8.7 Hover protegido y estado de presión en el reproductor; la marquesina ya no se pausa al tocarla (CR-06).
- [x] 8.8 h2 de Nosotras en inicio a la altura del h2 de sección (CR-09) y enlaces del índice de Nosotras de 48 px (CR-13).
- [x] 8.9 Un solo WhatsApp por cuadro, inicio de Cómo pedir con «Ver los cuatro pasos ↓» e ícono de música con dos corcheas (decisiones 21 y 22, delegadas por Ignacio). Evidencia: conteo por cuadro, prueba en frío y QA de Cómo pedir.
- [x] 8.10 Revisión adversarial de dos mitades (código y diseño) del grupo 8. Evidencia: tabla C-01…C-11 y D-01…D-09 en `evidence.md`; 7 Major: C-01, C-02 y D-04 corregidos y verificados con sonda; D-01 corregido en el registro; D-03 bajado a Minor con medición; D-02 (previo) y D-05 (fuera del contrato de la landing) rechazados con su razón.
- [x] 8.11 Revisión de Ignacio en la landing local: no aceptó el FALLA del primer vistazo de Cómo pedir (D-01). Se hizo la ronda 1 (A, B, C, D) y eligió B + A con el botón de C (decisión 23). Tras verla, el mismo 8 dic pidió volver a B · A sin botón (decisión 24). Evidencia: `evidence.md`, «Primer cuadro de Cómo pedir, ronda 1».
- [x] 8.12 Ignacio ve la versión elegida (B · A, decisión 24) en el S21. La eligió el 8 dic sobre la landing local («es lo mejor de momento»); la posible mejora sigue anotada para la tanda 2. Hecho (10 dic): Ignacio la vio en el S21 («si lo vi»).

## 9. Detalle fino de la tanda 2 (decisiones de Ignacio del 8 dic 2026)

Fuente: el informe privado de la tanda 2 (`docs/residencia/private/diseno/tanda-2-detalles/INFORME.md`, fase 4, olas 1,
2, 3 y 5). Ignacio pidió aplicarlo antes de seguir con la auditoría: «aplica todo a la landing ya y despues sigues con
la auditoria y las rondas».

- [x] 9.1 Ola 1:
  - K-01: filtros cortos en móvil (Todos, Redondo, Abierto) en una fila.
  - K-02: el dock legible.
  - K-03: el riel de la vitrina con chips de la casa y sin barra.
  - K-10: las flechas del mazo en SVG.
  - K-11: soltar sin saltos.
  - K-13: la viñeta de Atardecer con fundido.
  - K-14: las ramas sin microsalto al terminar de crecer.
- [x] 9.2 Ola 2:
  - T2-01: las flechas con el SVG de la casa.
  - T2-02: los botones de Redes de 48 px.
  - T2-03: sin tarjeta suelta en tablet.
- [x] 9.3 Ola 3:
  - K-04: «Cómo llegar», alternativa A, dorado.
  - K-05 C: «Dónde y cuándo» sin foto.
  - K-06 a K-09 C: la polaroid es el visor.
  - K-12 B: los filtros de Redes por tipo.
  - K-16 C: el susurro de Madrugada sobre el dock.
- [x] 9.4 Ola 5, con lo elegido por Ignacio:
  - K-17/18 B, K-19 C, K-20, K-21 C, K-22 B, K-23 B, K-24 A, K-25 A + C, K-26 A, K-27 A + C, K-28 D y K-29 B.
- [x] 9.5 K-30 G: portada ligera.
  - Menú sin cápsula con un punto bajo el activo, íconos sin círculo y filtro en pestañas.
  - Control de luz en arco: arrastrar, tocar y sostener la luna 1.5 s para Madrugada. El orbe viaja con el cielo y
    rueda, y el nombre se funde.
  - El panel Sonido y ambiente cambia en armonía. La fila Luz aparece solo por debajo de 520 px.
  - Viajes de 1.5 a 1.9 s.
- [x] 9.6 Z1 A y Z2 C:
  - El resumen «¿Cómo pedir?» sin cajas ni los enlaces repetidos.
  - El catálogo sin caja y con repisa, y el filtro con subrayado.
  - La alternativa «libre» (sin repisa) va en la configuración, documentada en el README.
- [x] 9.7 Evidencia de 9.1 a 9.6. Capturas, sondas, QA y prueba en frío ya están en `evidence.md`; faltan la crítica externa y la revisión adversarial:
  - capturas a 360, 768 y 1280 en las 4 luces, más las sondas del prototipo;
  - prueba en frío y crítica externa cuando LM Studio esté libre;
  - revisión adversarial de dos mitades.
  Hecho (10 dic): la prueba en frío del red team cubrió las cinco vistas a 360; Ignacio aceptó el FALLA de Reseñas. El red team de dos mitades sustituye a la crítica externa y a la revisión adversarial.
- [x] 9.8 Ignacio revisa en la landing local y en el S21. Después se rehace el recorrido para seguir la auditoría (Z3 a
  Z5). Hecho (10 dic): Ignacio revisó en la landing local y en el S21 y dio la landing por lista para producción. Con eso, el recorrido Z3–Z5 ya no hace falta.

## 10. Pasada de producción para el celular (10 dic)

- [x] 10.1 Medir la línea base en `360×800` con CPU 4× y perfilar carga, cambio de luz, cortina y scroll.
- [x] 10.2 Quitar la lectura forzada de `innerWidth` del cielo, el `:has()` del panel y dormir o diferir las ramas de Atardecer.
- [x] 10.3 Cambiar la luz con una sola transición de página en el celular (idea de Ignacio).
- [x] 10.4 Copias ligeras de los ramos 3D y de las canciones para el celular (`versiones_movil.py`).
- [x] 10.5 Huevo cantado de Madrugada y letras solo en computadora; cortina 12 % más corta en el celular; ramas de las orillas quietas y sin sombra.
- [x] 10.6 Reparar el hueco de «Lyla» y actualizar los README.
- [x] 10.7 Revisión de dos mitades de esta pasada (entra en 5.6 y 6.9). La prueba en el S21 ya está: Ignacio la hizo el 9 dic y notó «muchísimo» mejor rendimiento. Hecho (10 dic): el red team de 5.6 cubrió también esta pasada (móvil en Madrugada, versiones, rendimiento).
