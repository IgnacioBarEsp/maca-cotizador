Originating issue: [#110](https://github.com/IgnacioBarEsp/maca-cotizador/issues/110), que también cierra [#42](https://github.com/IgnacioBarEsp/maca-cotizador/issues/42).

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Crear #110 con la Historia Original, la enriquecida y el bloque de readiness; agregarlo al Project y reabrir #42. Gate de propose: 13 PASS y 0 FAIL (26 nov 2026).
- [x] 1.2 Generar los recursos de marca a partir del logo de MACA: marca sin fondo, icono, icono adaptable, monocromo, splash y favicon.

## 2. Servidor

- [x] 2.1 Endpoint de fotos: `PUT` y `GET /api/v1/images/:key` en KV, con credencial, 400 KB como máximo, solo JPEG, WebP o PNG, y una llave que no se sobrescribe. Pruebas: 6 de 6, con casos negativos.

## 3. App

- [x] 3.1 Sistema de diseño B: `theme.ts`, letras incluidas, `art.tsx` (iconos y flores del deck) y `kit.tsx` (componentes, movimiento y accesibilidad).
- [x] 3.2 Navegación Cotizar, Catálogo y Más; barra de marca con estado de guardado; entrada con clave secreta y bloqueo con la marca.
- [x] 3.3 Catálogo: ramos con foto y precio al 100 %; «¿Qué lleva este ramo?» con − y +; tamaños; flores e insumos agrupados; «Mis precios», «Cargar mi lista de Excel» y «Este teléfono y tu cuenta».
- [x] 3.4 Fotos: compresión, guardado cifrado, cola de subida tras cada sincronización y descarga en el otro dispositivo. Pruebas: 9 de 9.
- [x] 3.5 Lenguaje de florería en todos los mensajes y prueba de vocabulario, con un caso negativo. Después de la revisión: app 97/97, server 88/88, shared 47/47; tipos sin errores.

## 4. Documentación

- [x] 4.1 Versionar el plan de experiencia con la dirección B y su calendario; registrar D-045 y D-046. Evidencia: `docs/residencia/ux/05-plan-de-experiencia-maca.md` y `03-decisions.md`.
- [x] 4.2 Evidencia E-014: capturas con datos ficticios junto a la dirección B, revisión de accesibilidad, licencias de las dependencias nuevas y diferencias justificadas. Recapturadas tras la revisión; auditoría de 83 controles en 9 pantallas.
- [x] 4.3 Actualizar la historia, el backlog y los índices, y revisar las seis guías. Evidencia: `residency-state-review.json` (cuatro actualizadas, dos sin cambios).

## 5. Calidad y cierre

- [x] 5.1 Revisión adversarial independiente, técnica y con mirada de florista; corregir sus Blockers y Majors.
  - Primera pasada (26 nov): 0 Blockers, 6 Majors, Minors y 2 preguntas. Todos los Majors y la mayoría de los Minors se corrigieron (E-014, sección final).
  - Re-verificación: M1–M6 resueltos, 0 Blockers o Majors nuevos; sus Minors principales también se corrigieron.
- [x] 5.2 Validar: pruebas de shared, server y app; exportación web; OpenSpec estricto; `residency:state:check`; sync, opsx y doctor. Capturar la deuda y pasar el gate de archivo sin FAIL.
  - 26 nov: shared 47/47, server 88/88, app 97/97, tipos limpios; exportación web PASS; OpenSpec estricto válido; `residency:state:check` PASS; `project-os:check` PASS; doctor sin FAIL (2 WARN esperables: árbol con cambios y sync de GitHub fuera del doctor).
  - Deuda capturada (2 menores); gate de deuda PASS.

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar y redactar el Purpose de la spec nueva;
- commits por rutas explícitas;
- PR que cierre #110 y #42, CI y merge.
